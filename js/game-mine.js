/* ============================================================
   探索撒巴萨城 · 扫雷
   ============================================================ */
(function (global) {
  "use strict";
  const YZ = global.YZ;
  const { util, storage, audio } = YZ;
  const KEY = "yz_mine_v1";
  const MINE_HEAD = "img/arena/bp.png";
  const LEECH_ART = "img/chess/art/arena-bp.png";
  const DIFFS = {
    small: { n: 9, mines: 10, label: "小遗迹", hint: "9 × 9 · 10 蛭虫" },
    normal: { n: 12, mines: 24, label: "撒巴萨街道", hint: "12 × 12 · 24 蛭虫" },
    large: { n: 16, mines: 48, label: "蛭虫巢穴", hint: "16 × 16 · 48 蛭虫" }
  };

  function cloneBest() {
    const s = storage.get(KEY, null);
    return s && typeof s === "object" ? s : {};
  }

  function mount(root, api) {
    document.body.classList.add("mine-mode");
    const best = cloneBest();
    const state = {
      diff: "small", n: 9, mineCount: 10,
      cells: [], mines: new Set(), flags: new Set(), opened: 0,
      started: false, over: false, won: false,
      time: 0, timer: 0, startAt: 0,
      paused: false, token: 0, pressTimer: 0
    };

    root.innerHTML =
      '<div class="mine-shell">' +
        '<header class="mine-head">' +
          '<div><p class="kicker">SABASA · MINEFIELD</p><h2>探索撒巴萨城</h2>' +
          '<p class="mine-sub">翻开石砖，避开蛭虫。右键或长按标记可疑位置。</p></div>' +
          '<div class="mine-diffs">' +
            Object.keys(DIFFS).map(k => '<button class="mine-diff' + (k === state.diff ? " active" : "") + '" data-diff="' + k + '" type="button">' + DIFFS[k].label + '</button>').join("") +
          '</div>' +
        '</header>' +
        '<div class="mine-hud">' +
          '<span class="mine-stat mines">蛭虫 <b id="mine-left">10</b></span>' +
          '<span class="mine-stat">时间 <b id="mine-time">00:00</b></span>' +
          '<span class="mine-stat" id="mine-best"></span>' +
          '<span class="spacer"></span>' +
          '<button class="mine-btn" id="mine-reset" type="button">重开</button>' +
          '<button class="mine-btn" id="mine-diff-btn" type="button">换难度</button>' +
        '</div>' +
        '<div class="mine-stage"><div class="mine-board" id="mine-board"></div></div>' +
        '<p class="mine-hint">第一次翻开一定安全。数字表示周围八格中的蛭虫数量；全部非雷格翻开即胜利。</p>' +
        '<div class="mine-overlay" id="mine-overlay" hidden></div>' +
      '</div>';

    const boardEl = root.querySelector("#mine-board");
    const leftEl = root.querySelector("#mine-left");
    const timeEl = root.querySelector("#mine-time");
    const bestEl = root.querySelector("#mine-best");
    const overlay = root.querySelector("#mine-overlay");

    const idx = (r, c) => r * state.n + c;
    const inBoard = (r, c) => r >= 0 && c >= 0 && r < state.n && c < state.n;
    const neighbors = i => {
      const r = Math.floor(i / state.n), c = i % state.n, out = [];
      for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
        if (!dr && !dc) continue;
        if (inBoard(r + dr, c + dc)) out.push(idx(r + dr, c + dc));
      }
      return out;
    };
    const fmt = sec => String(Math.floor(sec / 60)).padStart(2, "0") + ":" + String(sec % 60).padStart(2, "0");

    function reset() {
      clearInterval(state.timer); state.timer = 0;
      const d = DIFFS[state.diff];
      state.n = d.n; state.mineCount = d.mines;
      state.cells = new Array(state.n * state.n).fill(null).map(() => ({ mine: false, open: false, flag: false, near: 0 }));
      state.mines = new Set(); state.flags = new Set();
      state.opened = 0; state.started = false; state.over = false; state.won = false;
      state.time = 0; state.startAt = 0; state.paused = false; state.pressTimer = 0;
      overlay.hidden = true; overlay.innerHTML = "";
      root.querySelectorAll("[data-diff]").forEach(b => b.classList.toggle("active", b.dataset.diff === state.diff));
      renderBoard(); updateHud();
    }

    function seed(safeIndex) {
      const safe = new Set([safeIndex, ...neighbors(safeIndex)]);
      const pool = [];
      for (let i = 0; i < state.cells.length; i++) if (!safe.has(i)) pool.push(i);
      for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
      for (const i of pool.slice(0, state.mineCount)) { state.cells[i].mine = true; state.mines.add(i); }
      for (let i = 0; i < state.cells.length; i++) if (!state.cells[i].mine) state.cells[i].near = neighbors(i).filter(j => state.cells[j].mine).length;
      state.started = true; state.startAt = performance.now();
      state.timer = setInterval(() => {
        if (state.paused || state.over || !state.started) return;
        state.time = Math.floor((performance.now() - state.startAt) / 1000);
        timeEl.textContent = fmt(state.time);
      }, 250);
    }

    function renderBoard() {
      boardEl.style.gridTemplateColumns = "repeat(" + state.n + ", var(--mine-cell, 34px))";
      boardEl.style.setProperty("--mine-cell", state.n >= 16 ? "clamp(18px,2.8vw,31px)" : state.n >= 12 ? "clamp(21px,3.5vw,34px)" : "clamp(26px,4.2vw,40px)");
      boardEl.innerHTML = state.cells.map((c, i) => {
        const r = Math.floor(i / state.n), col = i % state.n;
        let cls = "mine-cell", inner = "";
        if (c.open) {
          cls += " open" + (c.near ? " n" + c.near : "");
          if (c.mine) { cls += " mine boom"; inner = '<img src="' + MINE_HEAD + '" alt="蛭虫">'; }
          else if (c.near) inner = String(c.near);
        } else if (c.flag) { cls += " flag"; inner = "⚑"; }
        return '<button class="' + cls + '" type="button" data-i="' + i + '" data-r="' + r + '" data-c="' + col + '" aria-label="第' + (r + 1) + '行第' + (col + 1) + '列">' + inner + '</button>';
      }).join("");
      boardEl.querySelectorAll("[data-i]").forEach(btn => {
        const i = Number(btn.dataset.i);
        btn.addEventListener("click", e => { e.preventDefault(); leftClick(i); });
        btn.addEventListener("contextmenu", e => { e.preventDefault(); toggleFlag(i); });
        btn.addEventListener("pointerdown", e => {
          if (e.pointerType === "mouse") return;
          clearTimeout(state.pressTimer);
          state.pressTimer = setTimeout(() => { toggleFlag(i); }, 480);
        });
        btn.addEventListener("pointerup", () => clearTimeout(state.pressTimer));
        btn.addEventListener("pointercancel", () => clearTimeout(state.pressTimer));
        btn.addEventListener("pointerleave", () => clearTimeout(state.pressTimer));
      });
    }

    function leftClick(i) {
      if (state.over || state.paused) return;
      const c = state.cells[i];
      if (!c || c.flag || c.open) return;
      if (!state.started) seed(i);
      audio.sfx("click");
      if (c.mine) { c.open = true; fail(i); return; }
      reveal(i); renderBoard(); updateHud(); checkWin();
    }

    function reveal(start) {
      const stack = [start], seen = new Set();
      while (stack.length) {
        const i = stack.pop();
        if (seen.has(i)) continue; seen.add(i);
        const c = state.cells[i];
        if (!c || c.open || c.flag || c.mine) continue;
        c.open = true; state.opened++;
        if (!c.near) for (const j of neighbors(i)) stack.push(j);
      }
    }

    function toggleFlag(i) {
      if (state.over || state.paused) return;
      const c = state.cells[i];
      if (!c || c.open) return;
      if (!state.started) seed(i);
      c.flag = !c.flag;
      if (c.flag) state.flags.add(i); else state.flags.delete(i);
      audio.sfx("capture"); renderBoard(); updateHud();
    }

    function updateHud() {
      leftEl.textContent = Math.max(0, state.mineCount - state.flags.size);
      timeEl.textContent = fmt(state.time);
      const b = best[state.diff];
      bestEl.textContent = b ? "最佳 " + fmt(b) : "尚无最佳";
    }

    function saveBest() {
      if (!state.won) return;
      if (!best[state.diff] || state.time < best[state.diff]) {
        best[state.diff] = state.time;
        storage.set(KEY, best);
        updateHud();
      }
    }

    function checkWin() {
      if (state.opened >= state.cells.length - state.mineCount) win();
    }

    function stopClock() {
      clearInterval(state.timer); state.timer = 0;
      if (state.started) state.time = Math.floor((performance.now() - state.startAt) / 1000);
    }

    function win() {
      state.over = true; state.won = true; stopClock(); saveBest(); audio.sfx("win");
      overlay.hidden = false;
      overlay.innerHTML =
        '<div class="mine-overlay-card"><p class="mine-overlay-kicker">AREA SECURED</p>' +
        '<h3>撒巴萨已安全！</h3><p class="mine-overlay-text">全部石砖已探明，蛭虫被清理干净。用时 ' + fmt(state.time) + '。</p>' +
        '<div class="mine-overlay-actions"><button class="mine-btn" data-mine-again type="button">再来一局</button>' +
        '<button class="mine-btn" data-mine-change type="button">换难度</button></div></div>';
      bindOverlay();
    }

    function fail(i) {
      state.over = true; state.won = false; stopClock(); audio.sfx("lose");
      for (const m of state.mines) state.cells[m].open = true;
      renderBoard(); updateHud();
      overlay.hidden = false;
      overlay.innerHTML =
        '<div class="mine-overlay-card fail"><p class="mine-overlay-kicker">DETECTED</p>' +
        '<img class="mine-overlay-art" src="' + LEECH_ART + '" alt="国际象棋的蛭虫">' +
        '<h3>蛭虫发现了你！</h3><p class="mine-overlay-text">你踩中了蛭虫的巢穴。撒巴萨没能安全。</p>' +
        '<div class="mine-overlay-actions"><button class="mine-btn" data-mine-again type="button">再试一次</button>' +
        '<button class="mine-btn" data-mine-change type="button">换难度</button></div></div>';
      bindOverlay();
    }

    function bindOverlay() {
      overlay.querySelectorAll("[data-mine-again]").forEach(b => b.addEventListener("click", reset));
      overlay.querySelectorAll("[data-mine-change]").forEach(b => b.addEventListener("click", () => {
        overlay.hidden = true;
        root.querySelector("#mine-diff-btn").click();
      }));
    }

    function showDiffPicker() {
      overlay.hidden = false;
      overlay.innerHTML =
        '<div class="mine-overlay-card"><p class="mine-overlay-kicker">SELECT SITE</p><h3>选择探索区域</h3>' +
        '<div class="mine-overlay-actions" style="flex-direction:column">' +
        Object.keys(DIFFS).map(k => '<button class="mine-btn" data-mine-diff="' + k + '" type="button" style="width:100%">' + DIFFS[k].label + " · " + DIFFS[k].hint + '</button>').join("") +
        '</div></div>';
      overlay.querySelectorAll("[data-mine-diff]").forEach(b => b.addEventListener("click", () => {
        state.diff = b.dataset.mineDiff; overlay.hidden = true; reset();
      }));
    }

    root.querySelectorAll("[data-diff]").forEach(b => b.addEventListener("click", () => {
      state.diff = b.dataset.diff; reset();
    }));
    root.querySelector("#mine-reset").addEventListener("click", reset);
    root.querySelector("#mine-diff-btn").addEventListener("click", showDiffPicker);
    reset();

    const handle = {
      destroy() {
        clearInterval(state.timer); clearTimeout(state.pressTimer); state.timer = 0; state.pressTimer = 0; state.over = true;
        document.body.classList.remove("mine-mode");
      },
      pause() {
        if (state.paused) return;
        state.paused = true; clearInterval(state.timer); state.timer = 0;
      },
      resume() {
        if (!state.paused) return;
        state.paused = false;
        if (state.started && !state.over) {
          state.startAt = performance.now() - state.time * 1000;
          state.timer = setInterval(() => {
            if (state.paused || state.over || !state.started) return;
            state.time = Math.floor((performance.now() - state.startAt) / 1000);
            timeEl.textContent = fmt(state.time);
          }, 250);
        }
      },
      restart() { reset(); },
      isOver() { return state.over; },
      escape() { return false; }
    };
    try {
      if (new URLSearchParams(location.search).has("debug")) handle._debug = { state, reset, seed, reveal, toggleFlag, win, fail };
    } catch (e) { /* ignore */ }
    return handle;
  }

  YZ.games.mine = {
    id: "mine",
    no: "07",
    kicker: "FIELD · MINESWEEPER",
    title: "探索撒巴萨城",
    subtitle: "翻开石砖，避开蛭虫",
    desc: "以撒巴萨为背景的扫雷。雷图是蛭虫头像，右键或长按标记，清理所有安全石砖即可凯旋。",
    emblem: '<span class="mine-card-emblem"><img src="img/mine/back.png" alt="探索撒巴萨城"></span>',
    mount,
    cardStat() {
      const s = storage.get(KEY, null) || {};
      const b = s.small || s.normal || s.large;
      return b ? "最佳 " + String(Math.floor(b / 60)).padStart(2, "0") + ":" + String(b % 60).padStart(2, "0") : "小 / 中 / 大 三档";
    }
  };
})(window);
