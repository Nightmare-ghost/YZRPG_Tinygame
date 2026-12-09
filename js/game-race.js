/* ============================================================
   祭典竞速 · FESTIVAL RUSH
   ============================================================ */
(function (global) {
  "use strict";
  const YZ = global.YZ;
  const { util, storage, audio } = YZ;
  const KEY = "yz_race_v1";
  const W = 960, H = 620;
  const TRACKS = {
    white: "dungeon_irias", black: "fieldm", ruka: "boss_chaosruka2",
    chaos: "singun_kessen_g", heinrich: "dungeon_tower2", sage: "dungeon_yousai", thrgod: "singun_kuroalice"
  };
  const STAGES = {
    festival: { name: "灯火祭典", rows: 5, cols: 7, step: 112, top: 110, peg: 17, swing: 0.32 },
    night: { name: "月下回廊", rows: 6, cols: 8, step: 104, top: 92, peg: 15, swing: 0.52 },
    ruins: { name: "旧城遗迹", rows: 4, cols: 6, step: 132, top: 132, peg: 22, swing: 0.18 }
  };
  const PRESETS = {
    mixed: { name: "全明星", hint: "所有势力随机 8 球", pick: ps => shuffle(ps.slice()).slice(0, 8) },
    goddess: { name: "女神祭", hint: "女神 / 鲁卡 / 海因里希", pick: ps => pickSide(ps, ["white", "red"]) },
    demon: { name: "魔王祭", hint: "邪神 / 卡奥斯 / 智者 / 第三神", pick: ps => pickSide(ps, ["black"]) },
    new: { name: "新势力", hint: "海因里希 / 智者同盟 / 第三神", pick: ps => shuffle(ps.filter(p => ["heinrich", "sage", "thrgod"].includes(p.chessFaction))).slice(0, 8) }
  };

  const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const pickSide = (ps, sides) => shuffle(ps.filter(p => sides.includes(p.side))).slice(0, 8);
  const trackFor = p => p.chessFaction ? (TRACKS[p.chessFaction] || "dungeon_irias") : (p.side === "red" ? "dungeon_irias" : "fieldm");
  const factionOf = p => p.chessFaction || (p.army || "").replace(/军$/, "") || (p.side === "red" ? "女神" : "邪神");

  function mount(root) {
    document.body.classList.add("race-mode");
    const roster = YZ.pieceDB.arenaRoster();
    const state = {
      stage: "festival", preset: "mixed", phase: "setup", paused: false, over: false,
      balls: [], pegs: [], raf: 0, last: 0, startAt: 0, elapsed: 0,
      finishOrder: [], winner: null, winnerTrack: "", token: 0
    };
    const headCache = {};
    const imgFor = src => {
      if (!src) return null;
      if (headCache[src]) return headCache[src];
      const im = new Image(); im.src = src; headCache[src] = im; return im;
    };

    root.innerHTML =
      '<div class="race-shell">' +
        '<header class="race-head"><div><p class="kicker">FESTIVAL RUSH · FACTION RACE</p><h2>祭典竞速</h2>' +
        '<p class="race-sub">八颗棋子从祭典高台落下，穿过灯火与障碍，最先抵达终点者胜。所有球数值完全相同，只比路线与运气。</p></div></header>' +
        '<div class="race-setup">' +
          '<label class="race-field"><span>关卡组合</span><select id="race-stage">' +
            Object.keys(STAGES).map(k => '<option value="' + k + '">' + STAGES[k].name + "</option>").join("") + '</select></label>' +
          '<label class="race-field"><span>参与成员</span><select id="race-preset">' +
            Object.keys(PRESETS).map(k => '<option value="' + k + '">' + PRESETS[k].name + " · " + PRESETS[k].hint + "</option>").join("") + '</select></label>' +
          '<div class="race-btns"><button class="race-btn primary" id="race-start" type="button">开始竞速</button>' +
            '<button class="race-btn" id="race-shuffle" type="button">换一批</button></div>' +
        '</div>' +
        '<div class="race-hud"><span>赛程 <b id="race-time">0.0s</b></span><span>到达 <b id="race-done">0 / 8</b></span><span id="race-note">选择关卡后开始</span></div>' +
        '<div class="race-stage"><canvas id="race-canvas" aria-label="祭典竞速比赛画面"></canvas>' +
          '<div class="race-overlay" id="race-overlay" hidden></div></div>' +
        '<p class="race-hint">所有参赛球使用相同重力、体积与弹性。终点线在画面最下方，触线顺序决定排名。</p>' +
      '</div>';

    const canvas = root.querySelector("#race-canvas");
    const ctx = canvas.getContext("2d");
    const stageSel = root.querySelector("#race-stage");
    const presetSel = root.querySelector("#race-preset");
    const overlay = root.querySelector("#race-overlay");
    const timeEl = root.querySelector("#race-time");
    const doneEl = root.querySelector("#race-done");
    const noteEl = root.querySelector("#race-note");

    function resize() {
      const box = canvas.parentElement.getBoundingClientRect();
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.max(1, Math.round(box.width * dpr));
      canvas.height = Math.max(1, Math.round(box.height * dpr));
      canvas.style.width = box.width + "px";
      canvas.style.height = box.height + "px";
      ctx.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0);
    }

    function makePegs(stageKey) {
      const st = STAGES[stageKey], pegs = [];
      for (let r = 0; r < st.rows; r++) {
        const y = st.top + r * st.step;
        const cols = st.cols - (r % 2 ? 1 : 0);
        const gap = W / (cols + 1);
        for (let c = 0; c < cols; c++) {
          const x = gap * (c + 1) + (r % 2 ? gap * .5 : 0);
          pegs.push({ x, y, r: st.peg + (st.swing ? Math.sin(r * 1.3 + c) * 2 : 0), stage: stageKey });
        }
      }
      return pegs;
    }

    function resetBalls() {
      const preset = PRESETS[state.preset] || PRESETS.mixed;
      const picked = preset.pick(roster);
      const n = picked.length || 8;
      state.balls = picked.map((p, i) => ({
        p, x: W * (i + 1) / (n + 1), y: -40 - i * 5, vx: (Math.random() - .5) * 90,
        vy: 0, r: 17, img: imgFor(p.head || ""), color: p.side === "red" ? "#f4c74e" : "#a97ae8",
        finished: false, rank: 0, time: 0, angle: Math.random() * Math.PI * 2
      }));
      state.pegs = makePegs(state.stage);
      state.finishOrder = []; state.winner = null; state.winnerTrack = ""; state.over = false;
      state.phase = "setup"; state.elapsed = 0; state.startAt = 0;
      overlay.hidden = true; overlay.innerHTML = "";
      timeEl.textContent = "0.0s"; doneEl.textContent = "0 / " + state.balls.length;
      noteEl.textContent = STAGES[state.stage].name + " · " + PRESETS[state.preset].name + " · 等待开始";
      draw();
    }

    function startRace() {
      if (!state.balls.length) resetBalls();
      state.phase = "racing"; state.over = false; state.paused = false;
      state.elapsed = 0; state.startAt = performance.now();
      state.balls.forEach((b, i) => {
        b.finished = false; b.rank = 0; b.time = 0;
        b.x = W * (i + 1) / (state.balls.length + 1);
        b.y = -40 - i * 6; b.vx = (Math.random() - .5) * 110; b.vy = 0;
      });
      overlay.hidden = true; overlay.innerHTML = "";
      noteEl.textContent = STAGES[state.stage].name + " · " + PRESETS[state.preset].name + " · 比赛进行中";
      audio.sfx("start");
      state.last = 0;
      cancelAnimationFrame(state.raf);
      state.raf = requestAnimationFrame(loop);
    }

    function loop(ts) {
      if (state.phase !== "racing" || state.paused) return;
      if (!state.last) state.last = ts;
      const dt = Math.min(.033, (ts - state.last) / 1000) || .016;
      state.last = ts;
      state.elapsed = (ts - state.startAt) / 1000;
      update(dt);
      draw();
      if (state.phase === "racing") state.raf = requestAnimationFrame(loop);
    }

    function update(dt) {
      const st = STAGES[state.stage];
      const t = state.elapsed;
      for (const b of state.balls) {
        if (b.finished) continue;
        b.vy += (520 + Math.max(0, t - 4) * 150) * dt;
        b.y += b.vy * dt;
        b.x += b.vx * dt;
        b.angle += dt * 3;
        if (b.x < b.r) { b.x = b.r; b.vx = Math.abs(b.vx) * .75; }
        if (b.x > W - b.r) { b.x = W - b.r; b.vx = -Math.abs(b.vx) * .75; }
        for (const peg of state.pegs) {
          const dx = b.x - peg.x, dy = b.y - peg.y, d = Math.hypot(dx, dy), min = b.r + peg.r;
          if (d < min && d > .001) {
            const nx = dx / d, ny = dy / d;
            b.x = peg.x + nx * (min + 1); b.y = peg.y + ny * (min + 1);
            const vn = b.vx * nx + b.vy * ny;
            if (vn < 0) {
              b.vx -= 2 * vn * nx * .68; b.vy -= 2 * vn * ny * .68;
              b.vx += (Math.random() - .5) * 65;
              b.vy = Math.max(90, Math.min(520, b.vy));
            }
          }
        }
        if (t > 5 && Math.random() < .02) b.vx += (Math.random() - .5) * 140;
        if (b.y > H - 44 && !b.finished) finishBall(b);
      }
      for (let i = 0; i < state.balls.length; i++) for (let j = i + 1; j < state.balls.length; j++) {
        const a = state.balls[i], c = state.balls[j];
        if (a.finished || c.finished) continue;
        const dx = c.x - a.x, dy = c.y - a.y, d = Math.hypot(dx, dy), min = a.r + c.r;
        if (d < min && d > .001) {
          const nx = dx / d, ny = dy / d, push = (min - d) / 2;
          a.x -= nx * push; a.y -= ny * push; c.x += nx * push; c.y += ny * push;
          const va = a.vx * nx + a.vy * ny, vc = c.vx * nx + c.vy * ny;
          if (va > vc) { a.vx -= (va - vc) * nx; a.vy -= (va - vc) * ny; c.vx += (va - vc) * nx; c.vy += (va - vc) * ny; }
        }
      }
      timeEl.textContent = Math.max(0, state.elapsed).toFixed(1) + "s";
      doneEl.textContent = state.finishOrder.length + " / " + state.balls.length;
      if (state.finishOrder.length === state.balls.length && !state.over) endRace();
      if (state.winner && !state.over && state.elapsed - state.winner.time > 3) {
        for (const b of state.balls) if (!b.finished) finishBall(b);
        endRace();
      }
      if (state.elapsed > 30 && !state.over) {
        for (const b of state.balls) if (!b.finished) finishBall(b);
        if (!state.over) endRace();
      }
    }

    function finishBall(b) {
      if (b.finished) return;
      b.finished = true; b.y = H - 44; b.vy = 0;
      b.time = Math.max(0, state.elapsed);
      state.finishOrder.push(b); b.rank = state.finishOrder.length;
      if (!state.winner) {
        state.winner = b; state.winnerTrack = trackFor(b.p);
        audio.playTrack(state.winnerTrack);
        audio.sfx("win");
      }
      if (state.finishOrder.length === state.balls.length) endRace();
    }

    function endRace() {
      if (state.over) return;
      state.over = true; state.phase = "result";
      state.raf = 0;
      noteEl.textContent = "比赛结束 · " + (state.winner ? (state.winner.p.displayName || state.winner.p.name) + " 获胜" : "无胜者");
      showResult();
    }

    function showResult() {
      if (!state.winner) return;
      const w = state.winner;
      const list = state.finishOrder.map((b, i) =>
        '<div class="race-result-row"><b>' + (i + 1) + '</b><img src="' + (b.p.head || "") + '" alt="">' +
        '<span>' + util.escapeHtml(b.p.displayName || b.p.name) + ' · ' + b.time.toFixed(2) + 's</span></div>'
      ).join("");
      overlay.hidden = false;
      overlay.innerHTML =
        '<div class="race-result"><p class="kicker">FESTIVAL CHAMPION</p>' +
        '<div class="race-champion"><img src="' + (w.p.head || "") + '" alt=""><div><h3>祭典冠军</h3>' +
        '<p class="race-result-name">' + util.escapeHtml(w.p.displayName || w.p.name) + '</p></div></div>' +
        '<p class="race-result-meta">' + util.escapeHtml(factionOf(w.p)) + ' · ' + w.time.toFixed(2) + 's · 冠军曲 ' + state.winnerTrack + '</p>' +
        '<div class="race-result-list">' + list + '</div>' +
        '<div class="race-result-actions"><button class="race-btn primary" data-race-again type="button">再来一场</button>' +
        '<button class="race-btn" data-race-new type="button">换一批球</button></div></div>';
      overlay.querySelector("[data-race-again]").addEventListener("click", startRace);
      overlay.querySelector("[data-race-new]").addEventListener("click", () => { resetBalls(); startRace(); });
    }

    function draw() {
      ctx.clearRect(0, 0, W, H);
      drawBackdrop();
      for (const p of state.pegs) {
        ctx.save(); ctx.shadowColor = "#ffcf72"; ctx.shadowBlur = 10;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(240,190,105,.85)"; ctx.fill();
        ctx.strokeStyle = "rgba(255,244,205,.85)"; ctx.lineWidth = 2; ctx.stroke();
        ctx.restore();
      }
      const order = state.finishOrder;
      for (const b of state.balls) {
        if (b.finished) continue;
        drawBall(b);
      }
      for (const b of order) drawBall(b, true);
      drawFinish();
    }

    function drawBackdrop() {
      const g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, "#351b1d"); g.addColorStop(.55, "#190d12"); g.addColorStop(1, "#0a0608");
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      for (let i = 0; i < 9; i++) {
        const x = (i + .5) * W / 9, y = 44 + (i % 3) * 20;
        ctx.fillStyle = "rgba(255,190,105,.18)"; ctx.beginPath(); ctx.arc(x, y, 5, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = "rgba(232,196,122,.13)"; ctx.beginPath(); ctx.moveTo(x, 14); ctx.lineTo(x, y); ctx.stroke();
      }
      ctx.fillStyle = "rgba(255,230,180,.06)";
      ctx.font = "700 13px 'Microsoft YaHei',sans-serif"; ctx.textAlign = "center";
      ctx.fillText("FESTIVAL RUSH", W / 2, 24);
    }

    function drawBall(b, finished) {
      ctx.save(); ctx.translate(b.x, b.y);
      ctx.shadowColor = b.color; ctx.shadowBlur = finished ? 22 : 12;
      ctx.beginPath(); ctx.arc(0, 0, b.r + 3, 0, Math.PI * 2); ctx.strokeStyle = b.color; ctx.lineWidth = 3; ctx.stroke();
      ctx.save(); ctx.beginPath(); ctx.arc(0, 0, b.r, 0, Math.PI * 2); ctx.clip();
      const im = b.img;
      if (im && im.complete && im.naturalWidth) ctx.drawImage(im, -b.r, -b.r, b.r * 2, b.r * 2);
      else { ctx.fillStyle = b.color; ctx.fillRect(-b.r, -b.r, b.r * 2, b.r * 2); }
      ctx.restore();
      ctx.shadowBlur = 0; ctx.fillStyle = "rgba(0,0,0,.5)"; ctx.font = "700 9px 'Microsoft YaHei',sans-serif"; ctx.textAlign = "center";
      const nm = String(b.p.displayName || b.p.name || "").replace(/[（(].*$/, "");
      ctx.fillText(nm.length > 7 ? nm.slice(0, 7) + "…" : nm, 0, b.r + 11);
      if (finished && b.rank) {
        ctx.fillStyle = "#ffe6a0"; ctx.font = "700 10px sans-serif"; ctx.fillText("#" + b.rank, 0, -b.r - 5);
      }
      ctx.restore();
    }

    function drawFinish() {
      ctx.save(); ctx.setLineDash([14, 10]); ctx.strokeStyle = "rgba(255,225,160,.55)"; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(0, H - 26); ctx.lineTo(W, H - 26); ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle = "rgba(255,230,170,.5)"; ctx.font = "700 10px 'Microsoft YaHei',sans-serif"; ctx.textAlign = "center";
      ctx.fillText("FINISH · 终点", W / 2, H - 9); ctx.restore();
    }

    stageSel.addEventListener("change", () => { state.stage = stageSel.value; if (state.phase !== "racing") resetBalls(); });
    presetSel.addEventListener("change", () => { state.preset = presetSel.value; if (state.phase !== "racing") resetBalls(); });
    root.querySelector("#race-start").addEventListener("click", startRace);
    root.querySelector("#race-shuffle").addEventListener("click", () => { resetBalls(); startRace(); });
    window.addEventListener("resize", resize);
    resize(); resetBalls();

    let paused = false;
    const handle = {
      destroy() {
        state.token++; cancelAnimationFrame(state.raf); state.raf = 0; state.paused = true;
        document.body.classList.remove("race-mode");
        window.removeEventListener("resize", resize);
      },
      pause() { if (state.phase === "racing") { state.paused = true; paused = true; cancelAnimationFrame(state.raf); state.raf = 0; } },
      resume() { if (state.phase === "racing" && paused) { paused = false; state.paused = false; state.last = 0; state.raf = requestAnimationFrame(loop); } },
      restart() { resetBalls(); startRace(); },
      isOver() { return state.phase === "result"; },
      escape() { return false; }
    };
    try { if (new URLSearchParams(location.search).has("debug")) handle._debug = { state, resetBalls, startRace, finishBall, endRace, draw }; } catch (e) { /* ignore */ }
    return handle;
  }

  YZ.games.race = {
    id: "race", no: "08", kicker: "FESTIVAL · FACTION RACE", title: "祭典竞速",
    subtitle: "八颗棋子，最先抵达终点者胜",
    desc: "从祭典高台落下的棋子球球，在灯火与障碍间弹跳竞速。所有球数值完全相同，终点只认速度与运气。",
    emblem: '<span class="race-card-emblem"><img src="img/ball/icon-5.png" alt="祭典竞速"></span>',
    mount,
    cardStat() { return "8 球 · 3 关卡 · 冠军曲"; }
  };
})(window);
