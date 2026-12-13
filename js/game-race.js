/* 祭典竞速 · 赛道布置与观赛 */
(function (global) {
  "use strict";
  const { raceEngine: engine, audio, util, storage, KEY, factions } = global.YZ;
  const { MAPS, W, H, START_H, SEG_H, STEP, COUNTDOWN, MAX_MAPS, clamp } = engine;
  const MAX_BALLS = 16;
  const nameOf = p => p.displayName || p.name || p.role || "选手";
  const escape = util.escapeHtml;
  const time = ms => (ms / 1000).toFixed(3) + " 秒";
  const pad = n => String(n).padStart(2, "0");
  const clock = ms => Math.floor(ms / 60000) + ":" + pad(Math.floor(ms / 1000) % 60) + "." + pad(Math.floor(ms / 10) % 100);
  const trackFor = p => {
    const faction = p.chessFaction ? factions.get("chess", p.chessFaction) : factions.get("cchess", p.side);
    return faction ? faction.track : "dungeon_irias";
  };
  function sample(list, n) {
    const a = list.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a.slice(0, n);
  }

  function mount(root, api = {}) {
    document.body.classList.add("race-mode");
    const roster = global.YZ.pieceDB.arenaRoster();
    const players = new Map(roster.map(p => [p.key, p]));
    const mapIds = MAPS.map((_, i) => i);
    const springMaps = [];
    const state = { phase: "setup", maps: [], selectedBalls: [], raf: 0, over: false };
    const $ = selector => root.querySelector(selector);
    const thumbs = MAPS.map((_, i) => `
      <button class="race-map-card" data-map="${i}" aria-label="地图 ${i + 1}">
        <canvas width="192" height="${192 * SEG_H / W}" data-thumb="${i}" aria-hidden="true"></canvas>
        <b hidden></b>
      </button>`).join("");
    const cards = roster.map(p => `
      <button class="race-ball-card" data-ball="${escape(p.key)}" title="${escape(nameOf(p))}">
        <img src="${escape(p.head)}" alt=""><span>${escape(nameOf(p))}</span><b hidden>✓</b>
      </button>`).join("");
    root.innerHTML = `
      <div class="race-shell">
        <div class="race-setup" id="race-setup" data-tab="maps">
          <div class="race-route">
            <div class="race-seal" aria-hidden="true">祭</div>
            <div class="race-route-title"><h3>本场路线</h3><small>用箭头调整顺序</small></div>
            <div id="race-map-selected"></div>
          </div>
          <nav class="race-tabs"><button data-tab="maps">关卡 <span></span></button><button data-tab="balls">选手 <span></span></button></nav>
          <section class="race-panel race-map-panel">
            <div class="race-panel-head"><h3>选择关卡 <b id="race-order"></b></h3>
              <div class="race-tools">
                <button data-map-random="3">随机 3</button><button data-map-random="5">随机 5</button>
                <button data-map-random="8">随机 8</button><button data-map-random="${MAX_MAPS}">随机 ${MAX_MAPS}</button>
                <button data-map-springs title="选中全部弹射关卡">弹射</button><button data-map-clear>清空</button>
              </div>
            </div>
            <div class="race-preview">
              <div class="race-legend"><span>加速垫</span><span>弹跳鼓</span><span>移动机关</span><span>传送门</span><span>弹床跃入同色门</span><span>风眼卷住一人，后来者加速</span></div>
            </div>
            <div id="race-map-list" class="race-grid">${thumbs}</div>
          </section>
          <section class="race-panel race-ball-panel">
            <div class="race-panel-head"><h3>参赛选手 <b id="race-count"></b></h3>
              <div class="race-tools"><button data-ball-random="8">随机 8</button>
                <button data-ball-random="16">随机 16</button><button data-ball-clear>清空</button></div>
            </div>
            <p class="race-tip">能力相同，每局重新抽取起跑位置和机关节奏。</p>
            <div id="race-ball-grid" class="race-grid">${cards}</div>
          </section>
          <footer class="race-footer">
            <span id="race-ready-note" aria-live="polite"></span>
            <button class="race-btn primary" id="race-start-setup">开始竞速</button>
          </footer>
        </div>
        <div class="race-play" id="race-play" hidden>
          <aside class="race-info">
            <div class="race-hud"><span id="race-map-label"></span><strong id="race-time"></strong>
              <span id="race-split"></span>
              <span>已冲线 <b id="race-done"></b></span></div>
            <div id="race-stages"></div>
            <div id="race-victor" hidden aria-live="polite"></div>
            <div class="race-controls">
              <button class="race-btn" id="race-speed"></button>
              <button class="race-btn" id="race-back">返回选图</button>
            </div>
          </aside>
          <div class="race-stage" id="race-stage">
            <canvas id="race-canvas" aria-label="祭典竞速赛道"></canvas>
          </div>
          <aside class="race-rank">
            <div class="race-panel-head"><h3 id="race-rank-title">实时排名</h3><button class="race-btn" id="race-follow">跟随领跑</button></div>
            <p class="race-tip">点击选手切换跟拍 · 条形长度表示进度</p>
            <div id="race-rank-list"></div>
          </aside>
          <div class="race-overlay" id="race-overlay" hidden></div>
        </div>
      </div>`;

    const setup = $("#race-setup"), play = $("#race-play"), overlay = $("#race-overlay");
    const route = $("#race-map-selected"), start = $("#race-start-setup");
    const mapButtons = Array.from(root.querySelectorAll("[data-map]"));
    const ballButtons = Array.from(root.querySelectorAll("[data-ball]"));
    const rank = $("#race-rank-list"), stage = $("#race-stage"), canvas = $("#race-canvas");
    const rankTitle = $("#race-rank-title");
    const ctx = canvas.getContext("2d"), speed = $("#race-speed"), follow = $("#race-follow");
    const hud = { title: $("#race-map-label"), time: $("#race-time"), split: $("#race-split"), done: $("#race-done"), victor: $("#race-victor") };
    const setupTrack = sample(MAPS, 1)[0].track;

    function refresh() {
      const n = state.maps.length, m = state.selectedBalls.length;
      mapButtons.forEach((btn, i) => {
        const pos = state.maps.indexOf(i);
        btn.setAttribute("aria-pressed", pos >= 0);
        btn.lastElementChild.hidden = pos < 0;
        btn.lastElementChild.textContent = pos + 1;
      });
      for (const btn of ballButtons) {
        const on = state.selectedBalls.includes(btn.dataset.ball);
        btn.setAttribute("aria-pressed", on);
        btn.lastElementChild.hidden = !on;
      }
      $("#race-order").textContent = $(".race-tabs [data-tab=maps] span").textContent = n + " / " + MAX_MAPS;
      $("#race-count").textContent = $(".race-tabs [data-tab=balls] span").textContent = m + " / 16";
      route.innerHTML = state.maps.map((mi, i) => `
        <div class="race-chip" style="--tint:${MAPS[mi].bg[0]};--tone:${MAPS[mi].accent}">
          <button data-move="${i}" data-dir="-1" aria-label="前移第 ${i + 1} 关" ${i ? "" : "disabled"}>‹</button>
          <button data-remove="${i}" title="移除第 ${i + 1} 关"><b>${pad(i + 1)}</b><canvas width="48" height="144"></canvas>×</button>
          <button data-move="${i}" data-dir="1" aria-label="后移第 ${i + 1} 关" ${i === n - 1 ? "disabled" : ""}>›</button>
        </div>`).join("") || `<small>挑选 3–${MAX_MAPS} 关</small>`;
      route.querySelectorAll("canvas").forEach((cv, i) => {
        cv.getContext("2d").drawImage(mapButtons[state.maps[i]].firstElementChild, 0, 0, cv.width, cv.height);
      });
      start.disabled = n < 3 || m < 3;
      $("#race-ready-note").textContent = start.disabled
        ? [n < 3 && "还需 " + (3 - n) + " 关", m < 3 && "还需 " + (3 - m) + " 名选手"].filter(Boolean).join(" · ")
        : n + " 关 · " + m + " 名选手 · 不限时";
    }

    function pickRandomMaps(n) { state.maps = sample(mapIds, Math.min(MAX_MAPS, n)); refresh(); route.scrollLeft = 0; }
    function pickRandomBalls(n) { state.selectedBalls = sample(roster, n).map(p => p.key); refresh(); }
    function toggle(list, key, limit) {
      const pos = list.indexOf(key);
      if (pos >= 0) list.splice(pos, 1);
      else if (list.length < limit) list.push(key);
      else { if (api.toast) api.toast("最多选择 " + limit + " 个"); return; }
      refresh();
      if (list === state.maps && pos < 0) route.scrollLeft = route.scrollWidth;
    }
    setup.addEventListener("click", event => {
      const btn = event.target.closest("button");
      if (!btn || btn === start) return;
      const d = btn.dataset;
      if ("tab" in d) setup.dataset.tab = d.tab;
      if ("map" in d) toggle(state.maps, +d.map, MAX_MAPS);
      if ("ball" in d) toggle(state.selectedBalls, d.ball, MAX_BALLS);
      if ("mapRandom" in d) pickRandomMaps(+d.mapRandom);
      if ("mapSprings" in d) {
        state.maps = springMaps.slice(0, MAX_MAPS);
        refresh();
        route.scrollLeft = 0;
        mapButtons[state.maps[0]].scrollIntoView({ block: "start" });
      }
      if ("ballRandom" in d) pickRandomBalls(+d.ballRandom);
      if ("mapClear" in d) pickRandomMaps(0);
      if ("ballClear" in d) pickRandomBalls(0);
      if ("remove" in d) { state.maps.splice(+d.remove, 1); refresh(); }
      if ("move" in d) {
        const i = +d.move, j = i + Number(d.dir);
        [state.maps[i], state.maps[j]] = [state.maps[j], state.maps[i]];
        refresh();
        route.children[j].scrollIntoView({ block: "nearest", inline: "nearest" });
        route.children[j].children[1].focus({ preventScroll: true });
      }
      audio.sfx("click");
    });

    const saved = storage.get(KEY.race, null);
    const valid = (a, max, check) => Array.isArray(a) && a.length >= 3 && a.length <= max &&
      new Set(a).size === a.length && a.every(check);
    const keys = MAPS.map(m => m.key);
    state.maps = valid(saved?.maps, MAX_MAPS, k => keys.includes(k))
      ? saved.maps.map(k => keys.indexOf(k)) : sample(mapIds, 3);
    state.selectedBalls = valid(saved?.balls, MAX_BALLS, k => players.has(k))
      ? saved.balls : sample(roster, 8).map(p => p.key);
    mapButtons.forEach((btn, i) => {
      const c = btn.firstElementChild.getContext("2d");
      c.setTransform(c.canvas.width / W, 0, 0, c.canvas.height / SEG_H, 0, 0);
      const objects = engine.mapObstacles(i, 0, true);
      if (objects.some(o => o.type === "spring")) springMaps.push(i);
      paintSection(c, MAPS[i], objects, 0, true);
    });
    $("[data-map-springs]").textContent = "弹射 " + springMaps.length;
    refresh();
    audio.playTrack(setupTrack);

    function startRace() {
      const picked = state.selectedBalls.map(k => players.get(k)).filter(Boolean);
      if (state.maps.length < 3 || picked.length < 3) return;
      cancelAnimationFrame(state.raf);
      storage.set(KEY.race, { maps: state.maps.map(i => MAPS[i].key), balls: state.selectedBalls });
      Object.assign(state, engine.create(state.maps, sample(picked, picked.length)), {
        paused: false, last: null, bank: 0, camera: 0, viewH: H, focus: null, speed: 1,
        leader: null, contender: null, leadSince: 0, mapIndex: -1, lastRank: -1, currentTrack: "", lastCount: 0
      });
      setup.hidden = true; overlay.hidden = true; play.hidden = false;
      overlay.replaceChildren();
      hud.victor.hidden = true;
      speed.textContent = "速度 ×1";
      $("#race-stages").innerHTML = state.maps.map((id, i) =>
        `<div style="--tone:${MAPS[id].accent};--tint:${MAPS[id].bg[0]}"><b>第 ${pad(i + 1)} 关</b><small></small></div>`
      ).join("");
      rank.replaceChildren();
      state.balls.forEach((b, i) => {
        const row = document.createElement("button");
        row.className = "race-rank-row";
        row.dataset.runner = i;
        row.title = nameOf(b.p);
        row.innerHTML = `<b></b><img src="${escape(b.p.head)}" alt=""><span>${escape(nameOf(b.p))}</span><em></em>`;
        rank.append(row);
        b.row = row;
        b.img = row.querySelector("img");
        b.color = "hsl(" + Math.round(i * 137.5 % 360) + ",68%,40%)";
        b.img.style.borderColor = b.color;
      });
      rank.scrollTop = rank.scrollLeft = 0;
      resize(); watch(0);
      audio.sfx("start");
      state.raf = requestAnimationFrame(loop);
    }

    function back() {
      cancelAnimationFrame(state.raf);
      state.phase = "setup"; state.paused = false; state.over = false;
      play.hidden = true; overlay.hidden = true; setup.hidden = false;
      audio.playTrack(setupTrack);
      start.focus({ preventScroll: true });
    }

    function resize() {
      if (play.hidden) return;
      if (!stage.clientHeight || !stage.clientWidth) return;
      // 横屏缩短可视纵深，保持赛道宽度、球半径和物理坐标不变。
      state.viewH = clamp(W * stage.clientHeight / stage.clientWidth, 390, H);
      const width = Math.min(stage.clientWidth, stage.clientHeight * W / state.viewH);
      state.labelSize = clamp(Math.ceil(12 * W / width), 14, 22);
      const dpr = Math.min(2, global.devicePixelRatio || 1);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(width * dpr * state.viewH / W);
      canvas.style.width = width + "px";
      canvas.style.height = width * state.viewH / W + "px";
      ctx.setTransform(canvas.width / W, 0, 0, canvas.height / state.viewH, 0, 0);
      draw();
    }

    function updateRank(sorted) {
      sorted.forEach((b, i) => {
        const row = b.row;
        row.style.order = i;
        row.style.setProperty("--progress", clamp((engine.progress(b) - START_H) / (state.total - START_H), 0, 1) * 100 + "%");
        row.firstElementChild.textContent = state.phase === "ring" ? "·" : i + 1;
        row.classList.toggle("winner", b.rank === 1 || (!state.winner && i === 0 && b.y >= START_H));
        row.classList.toggle("held", !!b.held);
        row.setAttribute("aria-pressed", b === state.focus);
        row.disabled = b.finished;
        row.lastElementChild.textContent = b.finished ? time(b.time) : b.flight
          ? b.flight.banked ? "反弹" : b.flight.tries > 1 ? "再起跳" : "弹射中" : b.held
          ? "卷入 " + (b.held.life * b.held.duration).toFixed(1) + "秒" : b.y < START_H
          ? "起点" : "第 " + (b.splits.length + 1) + " 关";
      });
      follow.setAttribute("aria-pressed", !state.focus);
      follow.textContent = state.focus ? "回到领跑" : "跟随领跑";
      const title = state.focus ? "跟拍 · " + nameOf(state.focus.p) : "实时排名";
      if (rankTitle.textContent !== title) rankTitle.textContent = title;
      const target = state.focus || sorted.find(b => !b.finished) || state.winner;
      $("#race-stages").querySelectorAll("small").forEach((label, i) => {
        if (target.splits[i]) label.textContent = time(target.splits[i]);
        else if (target.splits.length === i && target.y >= START_H) {
          const distance = engine.progress(target) - START_H - i * SEG_H;
          label.textContent = clamp(Math.floor(distance / SEG_H * 100), 0, 99) + "%";
        } else label.textContent = "—";
      });
      state.lastRank = state.elapsed;
    }

    function watch(dt) {
      const sorted = state.balls.slice().sort(engine.compare);
      if (state.focus?.finished) state.focus = null;
      const target = state.focus || sorted.find(b => !b.finished);
      const y = target ? target.y : state.total;
      const i = target ? target.splits.length : state.maps.length - 1;
      if (state.mapIndex !== i) {
        state.mapIndex = i;
        const nodes = $("#race-stages").children;
        for (let j = 0; j < nodes.length; j++) nodes[j].classList.toggle("current", j === i);
        nodes[i].scrollIntoView({ block: "nearest", inline: "nearest" });
      }
      const track = state.winner ? trackFor(state.winner.p) : MAPS[state.maps[i]].track;
      if (track !== state.currentTrack) {
        state.currentTrack = track; audio.playTrack(track);
      }
      const count = state.finishOrder.length;
      // 短暂弹跳只改变实时排名，稳定领跑后再播报。
      if (!count && sorted[0].y >= START_H) {
        if (state.contender !== sorted[0]) {
          state.contender = sorted[0];
          state.leadSince = state.elapsed;
        }
        if (state.leader !== state.contender && state.elapsed - state.leadSince >= 350) {
          hud.victor.textContent = (state.leader ? "反超领跑 · " : "率先领跑 · ") + nameOf(state.contender.p);
          hud.victor.hidden = false;
          state.leader = state.contender;
        }
      }
      if (!state.lastCount && count) {
        audio.sfx("win");
        hud.victor.textContent = "冠军 · " + nameOf(state.winner.p) + " · " + time(state.winner.time);
        hud.victor.hidden = false;
      }
      hud.done.textContent = count + " / " + state.balls.length;
      hud.time.textContent = clock(state.elapsed);
      const split = target ? state.elapsed - target.entered : state.winner.splits[i];
      hud.split.textContent = "本关 " + (split / 1000).toFixed(1) + " 秒";
      hud.title.textContent = state.phase === "ring" ? "抽签倒计时" : y < START_H ? "起跑区" :
        "第 " + (i + 1) + " 关 / 共 " + state.maps.length + " 关";
      if (state.lastRank < 0 || state.elapsed - state.lastRank >= 90 || count !== state.lastCount) updateRank(sorted);
      state.lastCount = count;
      const goal = state.phase === "ring" ? 0 : clamp(y - state.viewH * .48, 0, state.total + 110 - state.viewH);
      state.camera += (goal - state.camera) * (1 - Math.exp(-dt * 8));
      state.camera = clamp(state.camera, Math.max(0, y - state.viewH + 96), Math.max(0, y - 80));
      draw();
    }

    function loop(ts) {
      if (state.paused || state.over || state.phase === "setup") return;
      const dt = state.last === null ? 0 : Math.min(.15, (ts - state.last) / 1000) * state.speed;
      state.last = ts;
      state.bank += dt;
      while (state.bank >= STEP && !state.over) {
        engine.step(state);
        state.bank -= STEP;
      }
      watch(dt);
      if (state.over) showResult();
      else state.raf = requestAnimationFrame(loop);
    }

    function showResult() {
      const w = state.winner;
      const sorted = state.balls.slice().sort(engine.compare);
      overlay.innerHTML = `<section class="race-result" role="dialog" aria-label="比赛成绩">
        <div class="race-champion">
          ${w ? `<img src="${escape(w.p.fullArt || w.p.head)}" alt="">
            <div><small>祭典冠军</small><h2>${escape(nameOf(w.p))}</h2>
            <p>${escape(w.p.army || "")} · ${time(w.time)}</p></div>` : "<h2>本场无人完赛</h2>"}
        </div>
        <div class="race-result-head"><strong>最终成绩</strong>
          <span>${state.maps.length} 关 · 点击选手查看单关用时</span></div>
        <div class="race-result-list">${sorted.map(b => `
          <details><summary class="race-result-row"><b>${b.rank}</b><img src="${escape(b.p.head)}" alt="">
          <span>${escape(nameOf(b.p))}</span><em>${time(b.time)}</em></summary>
          <div class="race-splits">${b.splits.map((ms, j) =>
            `<div><span>第 ${pad(j + 1)} 关</span><b>${time(ms)}</b></div>`).join("")}</div></details>`).join("")}
        </div>
        <div class="race-result-actions"><button class="race-btn" data-race-back>更换阵容与赛道</button>
          <button class="race-btn primary" data-race-again>再来一场</button></div>
      </section>`;
      overlay.hidden = false;
      $("[data-race-again]").addEventListener("click", startRace);
      $("[data-race-back]").addEventListener("click", back);
      $("[data-race-again]").focus({ preventScroll: true });
    }

    start.addEventListener("click", startRace);
    $("#race-back").addEventListener("click", back);
    speed.addEventListener("click", () => {
      state.speed = state.speed === 1 ? 2 : 1;
      speed.textContent = "速度 ×" + state.speed;
    });
    rank.addEventListener("click", event => {
      const btn = event.target.closest("[data-runner]");
      if (!btn || state.over) return;
      const b = state.balls[+btn.dataset.runner];
      state.focus = b === state.focus ? null : b;
      state.lastRank = -1;
    });
    follow.addEventListener("click", () => { state.focus = null; state.lastRank = -1; });

    function draw() {
      const cam = state.camera, bottom = cam + state.viewH;
      ctx.save();
      ctx.translate(0, -cam);
      ctx.fillStyle = "#fff0d5"; ctx.fillRect(0, cam, W, H);
      if (cam < START_H) paintStart(ctx, state);
      const first = Math.max(0, Math.floor((cam - START_H) / SEG_H));
      const last = Math.min(state.maps.length, Math.ceil((bottom - START_H) / SEG_H));
      for (let i = first; i < last; i++) {
        const field = engine.stageAt(state, i);
        paintSection(ctx, MAPS[state.maps[i]], field.objects, field.top, false, i);
      }
      if (state.total <= bottom + 12) paintFinish(ctx, state.total);
      const visible = state.balls.filter(b => !b.finished && b.y > cam - 40 && b.y < bottom + 40);
      for (const b of visible) {
        if (b === state.focus) continue;
        // 滚筒内常有一整群球挤在一起，优先显示球面和被跟拍选手的名字。
        const crowded = visible.some(other => b !== other && Math.abs(b.x - other.x) < state.labelSize * 6 &&
          other.y > b.y - state.labelSize && other.y < b.y + 46 + state.labelSize);
        paintBall(ctx, b, false, crowded ? 0 : state.labelSize);
      }
      if (state.focus) paintBall(ctx, state.focus, true, state.labelSize + 3);
      ctx.restore();
    }

    const observer = global.ResizeObserver && new ResizeObserver(resize);
    if (observer) observer.observe(stage);
    global.addEventListener("resize", resize);
    const handle = {
      destroy() {
        cancelAnimationFrame(state.raf);
        observer?.disconnect();
        global.removeEventListener("resize", resize);
        document.body.classList.remove("race-mode");
      },
      pause() {
        if (state.phase === "ring" || state.phase === "racing") {
          state.paused = true; cancelAnimationFrame(state.raf);
        }
      },
      resume() {
        if (!state.paused) return;
        state.paused = false; state.last = null; state.raf = requestAnimationFrame(loop);
      },
      restart() {
        if (state.phase === "setup") { pickRandomMaps(3); pickRandomBalls(8); }
        else startRace();
      },
      isOver: () => state.over,
      escape: () => false
    };
    if (new URLSearchParams(location.search).has("debug")) {
      handle._debug = { state, MAPS, startRace, pickRandomMaps, pickRandomBalls, ...engine };
    }
    return handle;
  }


  const TAU = Math.PI * 2;
  function circle(c, x, y, r, fill, stroke, thickness = 2) {
    c.beginPath(); c.arc(x, y, r, 0, TAU);
    c.fillStyle = fill; c.fill();
    if (stroke) { c.lineWidth = thickness; c.strokeStyle = stroke; c.stroke(); }
  }
  function line(c, x, y, u, v, color, width) {
    c.strokeStyle = color; c.lineWidth = width;
    c.beginPath(); c.moveTo(x, y); c.lineTo(u, v); c.stroke();
  }

  // 弧线是路线提示。实心门是入口，浅色门是出口，亮起的出口当前生效。
  function paintArc(c, pad, mini) {
    const { goal, bank, y } = pad;
    const x = bank ? pad.x : clamp(2 * pad.x - goal.x, pad.left + 46, pad.right - 46);
    const wall = bank < 0 ? 16 : W - 16;
    const dx = (bank ? 2 * wall - goal.x : goal.x) - x;
    c.save();
    c.strokeStyle = goal.color + (mini ? "b0" : "78");
    c.lineWidth = mini ? 7 : 3.5;
    c.setLineDash(mini ? [13, 16] : [5, 11]);
    c.beginPath();
    for (let j = 0; j <= 36; j++) {
      const t = j / 36;
      let px = x + dx * t;
      if (bank && (px - wall) * bank > 0) px = 2 * wall - px;
      c.lineTo(px, y - 23 + (goal.y - y + 23) * t - 400 * pad.seconds ** 2 * t * (1 - t));
    }
    c.stroke(); c.setLineDash([]);
    if (bank) {
      line(c, wall, goal.y + 37, wall, y - 47, goal.color, 13);
      for (let h = goal.y + 58; h < y - 55; h += 32) line(c, wall, h, wall, h + 9, "#ffdc7c", 8);
    }
    c.restore();
  }

  function paintRelay(c, o, mini) {
    const { color, r } = o;
    if (o.range) {
      const mid = o.baseX - o.x;
      line(c, mid - o.range, 0, mid + o.range, 0, color + "72", 5);
      for (const side of [-1, 1]) circle(c, mid + side * o.range, 0, 5, color);
    }
    o.exits.forEach((p, index) => {
      const active = o.slot === index;
      c.save(); c.translate(p.x - o.x, p.y - o.y);
      c.globalAlpha = active || mini ? 1 : .48;
      circle(c, 0, 0, 28, "#fffbee", color, 5);
      if (active) circle(c, 0, 0, 33, null, "#ffb624", 4);
      c.rotate(-Math.atan2(p.vx, p.vy));
      for (const side of [-1, 1]) line(c, 0, 10, side * 12, -3, color, 6);
      c.restore();
    });
    circle(c, 0, 0, r + 3, "#fff9dd", color, 3);
    circle(c, 0, 0, r - 3, color);
    c.save(); c.rotate(o.phase);
    for (let j = 0; j < 3; j++) {
      c.rotate(TAU / 3);
      c.beginPath(); c.arc(0, 0, r - 10, .1, 1.7);
      c.strokeStyle = "#ffffff87"; c.lineWidth = 4; c.stroke();
    }
    c.restore();
    const dir = o.air ? -1 : 1;
    for (const side of [-1, 1]) line(c, 0, dir * 6, side * 10, -dir * 4, "#fff", 5);
    if (o.exits.length > 1) o.exits.forEach((p, j) => {
      circle(c, (j - (o.exits.length - 1) / 2) * 16, r, 6, j === o.slot ? "#ffca38" : "#fff", color, 2);
    });
  }

  function paintSection(c, m, objects, y, mini, i) {
    const g = c.createLinearGradient(0, y, 0, y + SEG_H);
    g.addColorStop(0, m.bg[0]); g.addColorStop(1, m.bg[1]);
    c.fillStyle = g;
    c.fillRect(0, y, W, SEG_H + 1);
    c.save();
    if (!mini) {
      c.strokeStyle = m.accent; c.lineWidth = 1.5; c.globalAlpha = .095;
      c.beginPath();
      for (let j = 0; j < (SEG_H - 76) / 40; j++) for (let x = j % 2 ? 0 : 40; x <= W; x += 80) {
        for (const r of [16, 24, 32]) {
          const cy = y + 76 + j * 40;
          c.moveTo(x - r, cy); c.arc(x, cy, r, Math.PI, TAU);
        }
      }
      c.stroke(); c.globalAlpha = 1;
      c.fillStyle = m.accent; c.textAlign = "center";
      c.font = "bold 19px Huayang,Microsoft YaHei,sans-serif";
      c.fillText("第 " + (i + 1) + " 关", W / 2, y + 33);
      for (const start of [20, 345]) line(c, start, y + 25, start + 115, y + 25, m.accent + "66", 2);
      c.fillStyle = m.accent + "55";
      for (const x of [0, W - 5]) c.fillRect(x, y, 5, SEG_H);
    }
    c.lineCap = c.lineJoin = "round";
    for (const o of objects) if (o.type === "spring") paintArc(c, o, mini);
    for (const o of objects) {
      c.save(); c.translate(o.x, o.y);
      const r = o.r, accent = m.accent;
      switch (o.type) {
        case "relay":
          paintRelay(c, o, mini);
          break;
        case "spring": {
          const h = (o.right - o.left) / 2, color = o.goal.color;
          line(c, 12 - h, 13, h - 12, 13, "#4a3254", 12);
          line(c, 12 - h, 0, h - 12, 0, color, 22);
          line(c, 10 - h, -8, h - 10, -8, "#ffcb48", 6);
          const n = Math.round(h / 20);
          for (let j = 0; j < n; j++) {
            const x = ((2 * j + 1) / n - 1) * h;
            for (const side of [-1, 1]) line(c, x + side * 8, 6, x + o.swingX * 4, -2, "#fff", 4);
          }
          for (const side of [-1, 1]) circle(c, side * (h - 9), 5, 7, "#ffbf36", "#6c402d");
          break;
        }
        case "vortex": {
          const armed = mini || o.armed;
          const ink = armed ? "#ac2259" : "#006969";
          circle(c, 0, 2, r + 1, "#4b1a382e");
          circle(c, 0, 0, r, armed ? "#ed5284" : "#0a998c", "#fff7d6", 3);
          circle(c, 0, 0, r - 6, ink);
          if (armed || o.life) {
            c.save(); c.rotate(o.angle);
            for (let j = 0; j < 3; j++) {
              c.rotate(TAU / 3);
              c.beginPath();
              c.moveTo(0, -25);
              c.bezierCurveTo(24, -20, 19, 5, 3, 5);
              c.quadraticCurveTo(16, -7, 0, -25);
              c.fillStyle = "#fff6d8"; c.fill();
            }
            c.restore();
          }
          if (o.life) {
            c.beginPath(); c.arc(0, 0, r - 3, -TAU / 4, TAU * (o.life - .25));
            c.strokeStyle = "#ffcb48"; c.lineWidth = 5; c.stroke();
          }
          if (!armed) {
            for (const k of o.life ? [r + 3] : [-9, 3]) {
              for (const side of [-1, 1]) line(c, side * 12, k, 0, k + 8, "#b9fff0", 5);
            }
          }
          break;
        }
        case "portal": {
          const dx = o.exitX - o.x, dy = o.exitY - o.y;
          c.setLineDash([6, 8]);
          line(c, 0, 0, dx, dy, "#774abb90", 3);
          c.setLineDash([]);
          circle(c, 0, 0, r, "#622dac", "#fff", 3);
          circle(c, 0, 0, r - 6, "#452068", "#d5adff", 3);
          circle(c, dx, dy, r, "#eddbff", "#774abb", 3);
          for (const side of [-1, 1]) {
            line(c, 0, 6, side * 10, -4, "#fff", 4);
            line(c, dx, dy + 6, dx + side * 10, dy - 4, "#7640b8", 4);
          }
          break;
        }
        case "rim":
          c.beginPath();
          c.arc(0, 0, o.radius, o.start - Math.PI / 2, o.end - Math.PI / 2, o.side < 0);
          c.strokeStyle = accent; c.lineWidth = 2 * r; c.stroke();
          c.strokeStyle = "#fff8de99"; c.lineWidth = 5; c.stroke();
          for (const a of [o.start, o.end]) {
            circle(c, Math.sin(a)*o.radius, -Math.cos(a)*o.radius, 7, "#fff3bc", accent);
          }
          break;
        case "hub":
          c.rotate(o.angle);
          circle(c, 0, 0, r, accent, "#fff2cc", 3);
          circle(c, 0, 0, .83*r, "#fff5ce24", "#fdda82", 2);
          for (let j = 0; j < 6; j++) {
            c.rotate(TAU / 6);
            c.beginPath(); c.ellipse(0, -.49*r, .12*r, .23*r, 0, 0, TAU);
            c.fillStyle = "#ffde85"; c.fill();
          }
          circle(c, 0, 0, .2*r, "#ffbe42", "#fffbe4");
          break;
        case "boost":
          circle(c, 0, 0, r, "#008b86", "#fff", 3);
          for (const k of [-6, 3]) {
            line(c, -9, k - 2, 0, k + 4, "#baffee", 5);
            line(c, 0, k + 4, 9, k - 2, "#baffee", 5);
          }
          break;
        case "rail": {
          const a = o.len;
          const active = o.swing || o.gate || o.pivot || o.spin;
          if (o.swing || o.pivot) {
            c.beginPath(); c.setLineDash([5, 7]); c.strokeStyle = "#99501888"; c.lineWidth = 3;
            if (o.pivot) {
              const mid = o.side > 0 ? o.pitchAngle : Math.PI - o.pitchAngle;
              c.arc(o.baseX - o.x, o.baseY - o.y, 2 * a, mid - o.arc, mid + o.arc);
            } else for (const angle of [0, Math.PI]) {
              c.moveTo(a * Math.cos(angle - o.swing), a * Math.sin(angle - o.swing));
              c.arc(0, 0, a, angle - o.swing, angle + o.swing);
            }
            c.stroke(); c.setLineDash([]);
          } else if (o.spin && !o.wheel) {
            c.setLineDash([6, 8]); circle(c, 0, 0, a, "#fff8cb38", "#a0592580", 2); c.setLineDash([]);
          }
          c.rotate(Math.atan2(o.uy, o.ux));
          line(c, -a, 3, a, 3, "#43293938", 17);
          line(c, -a, 0, a, 0, active ? "#995018" : accent, 16);
          line(c, -a, -2, a, -2, active ? "#ffb124" : "#ffffff60", 10);
          for (const x of [-a, a]) circle(c, x, 0, 4, "#fff7cd");
          if (active) circle(c, o.pivot || o.gate ? -a : 0, 0, 10, "#f5a119", "#fff4bc", 4);
          break;
        }
        case "gem":
          c.rotate(Math.PI / 4);
          c.fillStyle = accent; c.fillRect(-r / Math.SQRT2, -r / Math.SQRT2, r * Math.SQRT2, r * Math.SQRT2);
          c.fillStyle = "#ffffff64"; c.fillRect(-r * .5, -r * .5, r, r);
          c.fillStyle = "#ffffffae"; c.fillRect(-r * .22, -r * .22, r * .44, r * .44);
          break;
        case "slider":
          line(c, o.baseX - o.x - o.range, 0, o.baseX - o.x + o.range, 0, "#a5592777", 5);
          circle(c, 0, 0, r, "#ffb72b", "#975322", 3);
          for (const side of [-1, 1]) {
            line(c, side * 12, 0, side * 5, -7, "#784515", 4);
            line(c, side * 12, 0, side * 5, 7, "#784515", 4);
          }
          break;
        case "drum":
          circle(c, 0, 0, r, "#cb4333", "#fff4d8", 3);
          circle(c, 0, 0, r * .69, "#f96d46", "#ffdb90", 3);
          c.rotate(Math.PI / 4); c.fillStyle = "#ffefba"; c.fillRect(-6, -6, 12, 12);
          break;
        default:
          circle(c, 0, 2, r, accent, "#fff9ed", 2);
          circle(c, 0, -2, r * .74, "#ffffff50");
          circle(c, -4, -6, 4, "#fff9e6");
      }
      c.restore();
    }
    c.restore();
  }

  function paintStart(c, s) {
    c.save();
    c.fillStyle = "#fff2d6"; c.fillRect(0, 0, W, START_H);
    for (let i = 0; i < 9; i++) {
      const x = 32 + i * 52, y = 28 + 24 * Math.sin(Math.PI * i / 8);
      const color = i % 2 ? "#13877d" : "#ce4939";
      line(c, x, 0, x, y + 30, "#b98042", 3);
      c.fillStyle = color; c.beginPath(); c.ellipse(x, y, 15, 20, 0, 0, TAU); c.fill();
      for (const dy of [-13, 13]) line(c, x - 11, y + dy, x + 11, y + dy, "#ffce73", 3);
      line(c, x - 7, y - 7, x - 7, y + 6, "#ffffff82", 3);
    }
    c.textAlign = "center"; c.fillStyle = "#8a452c"; c.font = "bold 20px Huayang,Microsoft YaHei,sans-serif";
    if (s.phase === "ring") {
      c.fillText("祭 典 竞 速    ·    起 跑 区", W / 2, Math.min(393, s.viewH - 12));
      c.translate(W / 2, 214);
      for (const side of [-1, 1]) {
        c.beginPath(); c.ellipse(0, 0, 149 + side * 10, 107 + side * 10, 0, 0, TAU);
        c.strokeStyle = "#da9e51"; c.lineWidth = 3; c.stroke();
      }
      for (let i = 0; i < 48; i++) {
        const a = s.ringAngle + i * TAU / 48;
        circle(c, 149 * Math.cos(a), 107 * Math.sin(a), 4, i % 2 ? "#be5036" : "#eca520");
      }
      circle(c, 0, 0, 54, "#bd392b", "#ffc869", 6);
      c.fillStyle = "#fff7db"; c.font = "bold 64px Huayang,Georgia,serif";
      c.fillText(Math.ceil(COUNTDOWN - s.ringTime), 0, 21);
    }
    c.restore();
  }

  function paintBall(c, b, focus, fontSize) {
    c.save(); c.translate(b.x, b.y);
    if (b.flight) {
      const color = b.flight.pad.goal.color;
      line(c, 0, 0, -b.vx * .063, -b.vy * .063, color + "66", 13);
      line(c, 0, 0, -b.vx * .042, -b.vy * .042, "#fff5ab", 5);
      circle(c, 0, 0, 21, color + "30", color);
    } else if (b.held) {
      const angle = b.held.angle * 2;
      c.translate(7 * Math.cos(angle), 7 * Math.sin(angle));
    } else if (b.boostFlash || b.drumFlash || b.portalFlash) {
      const color = b.portalFlash ? "#7640b8" : b.boostFlash ? "#008b86" : "#e84923";
      line(c, 0, 0, -b.vx * .052, -b.vy * .052, color + "70", 14);
      circle(c, 0, 0, 22, color + "33", color);
    }
    circle(c, 0, 2, 18, "#39253655");
    circle(c, 0, 0, 17, "#fff9ed", focus ? "#ff420f" : b.color, focus ? 5 : 2.5);
    if (focus) circle(c, 0, 0, 23, "#fff0", "#fff", 3);
    c.save(); c.beginPath(); c.arc(0, 0, 15, 0, TAU); c.clip();
    if (b.img.complete && b.img.naturalWidth) c.drawImage(b.img, -15, -15, 30, 30);
    c.restore();
    if (!fontSize) { c.restore(); return; }
    const name = Array.from(nameOf(b.p).replace(/[（(].*$/, ""));
    const limit = focus ? 10 : 6;
    const label = name.length > limit ? name.slice(0, limit - 1).join("") + "…" : name.join("");
    c.font = "bold " + fontSize + "px Huayang,Microsoft YaHei,sans-serif";
    c.textAlign = "center"; c.lineJoin = "round";
    const w = c.measureText(label).width;
    const x = clamp(0, w / 2 - b.x + 8, W - b.x - w / 2 - 8);
    const y = (focus ? 27 : 20) + fontSize;
    c.lineWidth = 4; c.strokeStyle = "#fffdf2"; c.strokeText(label, x, y);
    c.fillStyle = focus ? "#a62311" : "#402a30"; c.fillText(label, x, y);
    c.restore();
  }

  function paintFinish(c, y) {
    c.save();
    c.fillStyle = "#273d47"; c.fillRect(0, y, W, 110);
    c.fillStyle = "#fff6db";
    for (let j = 0; j < 2; j++) for (let i = j; i < 40; i += 2) c.fillRect(i * 12, y + j * 12, 12, 12);
    c.textAlign = "center"; c.font = "bold 26px Huayang,Microsoft YaHei,sans-serif";
    c.fillText("终  点", W / 2, y + 68);
    c.restore();
  }

  global.YZ.games.race = {
    id: "race", no: "08", kicker: "FESTIVAL · MULTI-STAGE RACE", title: "祭典竞速",
    subtitle: `3–${MAX_MAPS} 关 · 随机机关 · 不限时`,
    desc: `从 ${MAPS.length} 张地图中选择 3–${MAX_MAPS} 关，安排 3–16 名选手自动竞速。踏上弹床跃入同色门，借顺风反超。率先冲线者夺冠，全员到达后结算。`,
    emblem: '<span class="race-card-emblem"><img src="img/race/icon.png?v=20261213-4" alt="祭典竞速"></span>',
    mount,
    cardStat() { return MAPS.length + " 张地图 · 最多 16 人"; }
  };
})(window);
