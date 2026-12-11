/* ============================================================
   祭典竞速 · FESTIVAL RUSH（多地图拼接版）
   ============================================================ */
(function (global) {
  "use strict";
  const YZ = global.YZ;
  const { util, audio } = YZ;
  const W = 480, H = 720, SEG_H = 560, START_H = 430;
  const MAX_BALLS = 16, MIN_MAPS = 3, MAX_MAPS = 10;
  const TRACKS = {
    white: "dungeon_irias", black: "fieldm", ruka: "boss_chaosruka2",
    chaos: "singun_kessen_g", heinrich: "dungeon_tower2", sage: "dungeon_yousai", thrgod: "singun_kuroalice"
  };
  const MAPS = [
    { key: "festival", name: "灯火祭典", track: "dungeon_irias", bg: ["#fff4d6", "#ffc98f"], accent: "#a95c2a", rows: 4, cols: 6, peg: 15 },
    { key: "moon", name: "月下回廊", track: "fieldm", bg: ["#eef2ff", "#c4d2ff"], accent: "#4a5c9e", rows: 5, cols: 7, peg: 14 },
    { key: "ruins", name: "旧城遗迹", track: "singun_kessen_g", bg: ["#f7e7c8", "#d2ae7f"], accent: "#7a5430", rows: 3, cols: 5, peg: 19 },
    { key: "leech", name: "蛭虫坑道", track: "boss_chaosruka2", bg: ["#ffe7e5", "#f2b4bc"], accent: "#8c2f3c", rows: 5, cols: 6, peg: 17 },
    { key: "market", name: "黄金市场", track: "ruka", bg: ["#fff7c9", "#ffda82"], accent: "#97631b", rows: 4, cols: 7, peg: 14 },
    { key: "harbor", name: "海风码头", track: "dungeon_tower2", bg: ["#e6fbff", "#ade3ed"], accent: "#2f7887", rows: 4, cols: 6, peg: 16 },
    { key: "star", name: "星降广场", track: "dungeon_yousai", bg: ["#f3eaff", "#d3bfff"], accent: "#6d4d9e", rows: 5, cols: 6, peg: 14 },
    { key: "altar", name: "第三神祭坛", track: "singun_kuroalice", bg: ["#f9ecff", "#e0c0ff"], accent: "#733c8d", rows: 4, cols: 6, peg: 17 },
    { key: "lava", name: "熔岩工坊", track: "boss_chaos5", bg: ["#ffe6d0", "#ffb68d"], accent: "#a64d27", rows: 5, cols: 7, peg: 14 },
    { key: "ice", name: "冰晶温室", track: "dungeon_irias", bg: ["#e9fcff", "#bdeeff"], accent: "#2b7b91", rows: 4, cols: 5, peg: 18 },
    { key: "colosseum", name: "蛮荒斗技场", track: "singun_kessen_g", bg: ["#f7ead0", "#d9bb92"], accent: "#77532a", rows: 5, cols: 7, peg: 15 },
    { key: "sky", name: "天空花园", track: "kioku1", bg: ["#e8fff7", "#bdeedf"], accent: "#2e7c68", rows: 4, cols: 6, peg: 16 },
    { key: "deep", name: "深海回廊", track: "fieldg2", bg: ["#e4f4ff", "#b1d9f4"], accent: "#2b5e88", rows: 5, cols: 6, peg: 14 },
    { key: "candy", name: "糖果街", track: "home_zyasin", bg: ["#fff0f7", "#ffc6df"], accent: "#995170", rows: 3, cols: 6, peg: 19 },
    { key: "tower", name: "终夜钟楼", track: "demiurugosu2", bg: ["#f8f1df", "#ddcba8"], accent: "#6d5730", rows: 5, cols: 5, peg: 16 },
    { key: "desert", name: "沙漠集市", track: "home_zyasin", bg: ["#fff4d3", "#ffd59e"], accent: "#8a5a20", rows: 4, cols: 6, peg: 14 },
    { key: "bridge", name: "花火大桥", track: "dungeon_irias", bg: ["#ffeef4", "#ffc7dc"], accent: "#9b3e5f", rows: 5, cols: 7, peg: 13 },
    { key: "academy", name: "黑月学园", track: "dungeon_yousai", bg: ["#edf3ff", "#c3d6ff"], accent: "#3a568f", rows: 4, cols: 5, peg: 18 },
    { key: "clock", name: "黄金钟楼", track: "fieldg2", bg: ["#fff8db", "#e5cf8c"], accent: "#80611c", rows: 6, cols: 6, peg: 13 },
    { key: "abyss", name: "深渊棋盘", track: "singun_kuroalice", bg: ["#f4ecff", "#d2bdf3"], accent: "#5d3d78", rows: 5, cols: 6, peg: 15 },
    { key: "dawn", name: "晨曦庭院", track: "dungeon_irias", bg: ["#fff9e8", "#ffe2b8"], accent: "#9c6a30", rows: 4, cols: 6, peg: 15 },
    { key: "goldfish", name: "金鱼灯笼街", track: "home_zyasin", bg: ["#fff0ea", "#ffc4b5"], accent: "#a34a36", rows: 5, cols: 6, peg: 14 },
    { key: "snow", name: "雪夜车站", track: "fieldm", bg: ["#f2f7ff", "#c8dcf2"], accent: "#466488", rows: 4, cols: 5, peg: 18 },
    { key: "coral", name: "珊瑚剧场", track: "dungeon_tower2", bg: ["#eafff9", "#bdeade"], accent: "#2e7c75", rows: 5, cols: 7, peg: 14 },
    { key: "thunder", name: "雷鸣高塔", track: "boss_chaos5", bg: ["#fff6da", "#e8cf8c"], accent: "#7f5b1b", rows: 6, cols: 6, peg: 13 },
    { key: "day", name: "白昼花园", track: "kioku1", bg: ["#f6fff0", "#d6ecc4"], accent: "#51733e", rows: 4, cols: 6, peg: 16 },
    { key: "diamond", name: "菱形回廊", track: "dungeon_tower2", bg: ["#effcff", "#c5eaf2"], accent: "#397783", rows: 5, cols: 6, peg: 14 },
    { key: "ring", name: "星环剧场", track: "fieldm", bg: ["#fff4e6", "#ffd9b8"], accent: "#9a5a2c", rows: 5, cols: 6, peg: 13 },
    { key: "cross", name: "十字高塔", track: "singun_kessen_g", bg: ["#f1f1ff", "#cfd0f2"], accent: "#51538c", rows: 4, cols: 5, peg: 16 },
    { key: "bounce", name: "弹跳花园", track: "kioku1", bg: ["#effff5", "#c5edd8"], accent: "#3a7b58", rows: 4, cols: 6, peg: 14 }
  ];

  const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const trackFor = p => p.chessFaction ? (TRACKS[p.chessFaction] || "dungeon_irias") : (p.side === "red" ? "dungeon_irias" : "fieldm");
  const factionOf = p => p.chessFaction || (p.army || "").replace(/军$/, "") || (p.side === "red" ? "女神" : "邪神");
  const fmtT = t => (Math.max(0, t) / 1000).toFixed(2) + "s";

  function mount(root) {
    document.body.classList.add("race-mode");
    const roster = YZ.pieceDB.arenaRoster();
    const state = {
      phase: "setup", paused: false, over: false,
      maps: [], balls: [], selectedBalls: [], pegs: [],
      camera: 0, cameraTarget: 0, raf: 0, last: 0, elapsed: 0, ringTime: 0,
      finishOrder: [], winner: null, winnerTrack: "", currentTrack: "", mapIndex: 0,
      setupTrack: "", token: 0, ringAngle: 0, ringSpeed: 0
    };
    const headCache = {};
    const imgFor = src => {
      if (!src) return null;
      if (headCache[src]) return headCache[src];
      const im = new Image(); im.src = src; headCache[src] = im; return im;
    };

    root.innerHTML =
      '<div class="race-shell">' +
        '<header class="race-head"><div><p class="kicker">FESTIVAL RUSH · MULTI-STAGE RACE</p><h2>祭典竞速</h2>' +
          '<p class="race-sub">把 3–10 张地图拼成赛道，3–16 颗棋子同时从环中起跑。谁先抵达最下层，谁就抢到祭典的麦。</p></div>' +
          '<div class="race-music" id="race-music">♫ 开局随机曲</div>' +
        '</header>' +
        '<div class="race-setup" id="race-setup">' +
          '<section class="race-panel race-map-panel">' +
            '<div class="race-panel-head"><h3>地图顺序</h3><span id="race-order" class="race-order-label">0 张</span></div>' +
            '<div class="race-map-list" id="race-map-list"></div>' +
            '<div class="race-map-selected" id="race-map-selected"></div>' +
            '<div class="race-setup-tools"><button class="race-btn" data-map-random="3" type="button">随机 3</button>' +
              '<button class="race-btn" data-map-random="5" type="button">随机 5</button>' +
              '<button class="race-btn" data-map-random="8" type="button">随机 8</button>' +
              '<button class="race-btn" data-map-clear type="button">清空</button></div>' +
            '<p class="race-hint">点击地图加入/移除顺序。至少 3 张，最多 10 张；顺序就是从上到下的赛道。</p>' +
          '</section>' +
          '<section class="race-panel race-ball-panel">' +
            '<div class="race-panel-head"><h3>选择球</h3><b id="race-count">0 / 16</b></div>' +
            '<div class="race-ball-grid" id="race-ball-grid"></div>' +
            '<div class="race-setup-tools"><button class="race-btn" data-ball-random="8" type="button">随机 8</button>' +
              '<button class="race-btn" data-ball-random="16" type="button">随机 16</button>' +
              '<button class="race-btn" data-ball-clear type="button">清空</button></div>' +
            '<p class="race-hint">最多 16 颗。所有球的数值完全相同，只带自己的头像和阵营曲。</p>' +
          '</section>' +
          '<div class="race-setup-footer"><button class="race-btn primary" id="race-start-setup" type="button">开始竞速</button><span id="race-ready-note">至少 3 张地图与 3 颗球</span></div>' +
        '</div>' +
        '<div class="race-play" id="race-play" hidden>' +
          '<div class="race-hud"><span>赛程 <b id="race-time">0.00s</b></span><span>到达 <b id="race-done">0 / 0</b></span><span id="race-map-label">起点</span></div>' +
          '<div class="race-run">' +
            '<div class="race-stage" id="race-stage"><canvas id="race-canvas" aria-label="祭典竞速多地图赛道"></canvas>' +
              '<div class="race-overlay" id="race-overlay" hidden></div></div>' +
            '<aside class="race-rank"><div class="race-rank-head"><h3>名次</h3><span>实时</span></div><div class="race-rank-list" id="race-rank-list"></div></aside>' +
          '</div>' +
          '<div class="race-play-tools"><button class="race-btn primary" id="race-start" type="button">开始</button>' +
            '<button class="race-btn" id="race-back" type="button">返回选图</button></div>' +
        '</div>' +
      '</div>';

    const setupEl = root.querySelector("#race-setup");
    const playEl = root.querySelector("#race-play");
    const mapListEl = root.querySelector("#race-map-list");
    const mapSelectedEl = root.querySelector("#race-map-selected");
    const orderEl = root.querySelector("#race-order");
    const ballGridEl = root.querySelector("#race-ball-grid");
    const countEl = root.querySelector("#race-count");
    const musicEl = root.querySelector("#race-music");
    const overlay = root.querySelector("#race-overlay");
    const canvas = root.querySelector("#race-canvas");
    const ctx = canvas.getContext("2d");
    const timeEl = root.querySelector("#race-time");
    const doneEl = root.querySelector("#race-done");
    const mapLabelEl = root.querySelector("#race-map-label");
    const rankEl = root.querySelector("#race-rank-list");

    function randomSetupTrack() {
      state.setupTrack = MAPS[Math.floor(Math.random() * MAPS.length)].track;
      audio.playTrack(state.setupTrack);
      musicEl.textContent = "♫ 开局曲 · " + state.setupTrack;
    }

    function mapObstacles(mi, siBase, mapOnly) {
      const m = MAPS[mi], base = mapOnly ? 0 : START_H + (siBase || 0) * SEG_H, out = [];
      const mode = mi >= 26 ? (mi === 26 ? 7 : mi === 27 ? 8 : mi === 28 ? 9 : 6) : mi % 7;
      const add = o => { o.map = siBase; out.push(o); };
      if (mode === 0 || mode === 4) {
        const gaps = [0.18, 0.34, 0.51, 0.68, 0.82];
        for (let r = 0; r < m.rows; r++) {
          const y = base + 108 + r * 104;
          const gapW = (mode === 0 ? 104 : 92) + (mi % 4) * 4;
          const gap = Math.max(gapW / 2 + 10, Math.min(W - gapW / 2 - 10, gaps[(mi * 3 + r * 2 + (mode === 4 ? 1 : 0)) % 5] * W + ((mi % 3) - 1) * 7));
          const leftW = gap - gapW / 2, rightX = gap + gapW / 2;
          // 横梁向缺口方向倾斜，碰撞使用旋转矩形，视觉与物理一致。
          const slope = Math.max(-.13, Math.min(.13, (gap - W / 2) * .0005));
          if (leftW > 14) add({ type: "rect", x: leftW / 2, y, w: leftW, h: 14, gapX: gap, gapHalf: gapW / 2, angle: slope });
          if (W - rightX > 14) add({ type: "rect", x: (rightX + W) / 2, y, w: W - rightX, h: 14, gapX: gap, gapHalf: gapW / 2, angle: slope });
          if (mode === 4 && r % 2 === 1) {
            const sx = gap < W / 2 ? W - 62 : 62;
            add({ type: "rect", x: sx, y: y - 34, w: 36, h: 14, baseX: sx, move: { range: 16, speed: 1.2, phase: r } });
          }
        }
      } else if (mode === 1) {
        for (let r = 0; r < m.rows; r++) {
          const y = base + 108 + r * 104;
          const g1 = W * (0.27 + ((mi + r) % 3) * .03), g2 = W * (0.70 + ((mi + r) % 2) * .03), gw = 76;
          const blocks = [[0, g1 - gw / 2], [g1 + gw / 2, g2 - gw / 2], [g2 + gw / 2, W]];
          for (const [a, b] of blocks) if (b - a > 14) {
            const gc = a === 0 ? g1 : g2;
            add({ type: "rect", x: (a + b) / 2, y, w: b - a, h: 13, gapX: gc, gapHalf: gw / 2, angle: Math.max(-.09, Math.min(.09, (gc - (a + b) / 2) * .00035)) });
          }
        }
      } else if (mode === 2) {
        for (let r = 0; r < m.rows; r++) {
          const y = base + 108 + r * 104, left = (r + mi) % 2 === 0;
          const x0 = left ? 0 : W * .36, x1 = left ? W * .64 : W;
          add({ type: "rect", x: (x0 + x1) / 2, y, w: x1 - x0, h: 15, gapX: left ? x1 : x0, gapHalf: 44, angle: left ? .06 : -.06 });
        }
      } else if (mode === 7) {
        // 菱形阵：参考原版的多边形碰撞体
        for (let r = 0; r < m.rows; r++) {
          const y = base + 108 + r * 104;
          for (let c = 0; c < 3; c++) {
            const x = 110 + c * 130 + (r % 2 ? 24 : 0);
            add({ type: "diamond", x, y: y + (c % 2 ? 18 : -14), w: 58, h: 58, angle: Math.PI / 4 });
          }
        }
      } else if (mode === 8) {
        // 星环剧场：围绕中央的环形圆钉
        for (let r = 0; r < m.rows; r++) {
          const y = base + 108 + r * 98, cx = W / 2 + (r % 2 ? -38 : 38), cy = y + 12;
          for (let k = 0; k < 7; k++) {
            const a = k / 7 * Math.PI * 2 + r * .4;
            add({ type: "circle", x: cx + Math.cos(a) * 112, y: cy + Math.sin(a) * 42, r: m.peg });
          }
          add({ type: "bouncy", x: cx, y: cy, r: 24 });
        }
      } else if (mode === 9) {
        // 十字高塔：交叉斜杠，保留可绕行缺口
        for (let r = 0; r < m.rows; r++) {
          const y = base + 108 + r * 104;
          add({ type: "rect", x: W / 2, y, w: 230, h: 13, angle: .16, gapX: W / 2 + 90, gapHalf: 34 });
          add({ type: "rect", x: W / 2, y: y + 34, w: 230, h: 13, angle: -.16, gapX: W / 2 - 90, gapHalf: 34 });
        }
      } else if (mode === 5) {
        // 交错移动块
        for (let r = 0; r < m.rows; r++) {
          const y = base + 108 + r * 104;
          for (let c = 0; c < 4; c++) {
            const x = 62 + c * 118;
            add({ type: "rect", x, y, w: 42, h: 14, baseX: x + (r % 2 ? 16 : -16), move: { range: 14, speed: 1.05 + c * .2, phase: r * 1.7 + c }, angle: c % 2 ? .06 : -.06 });
          }
        }
      } else if (mode === 6) {
        // 弹跳圆钉场
        for (let r = 0; r < m.rows; r++) {
          const y = base + 108 + r * 104;
          const xs = r % 2 ? [60, 150, 240, 330, 420] : [100, 190, 290, 380];
          for (const x of xs) add({ type: x === 240 ? "bouncy" : "circle", x, y: y + (r % 2 ? 20 : 0), r: x === 240 ? 22 : m.peg, bouncy: true });
        }
      } else {
        for (let r = 0; r < m.rows; r++) {
          const y = base + 108 + r * 104;
          for (const x of [62, 152, 328, 418]) add({ type: "circle", x, y: y + (r % 2 ? 22 : 0), r: m.peg });
          if (r % 2 === 0) add({ type: "rect", x: W / 2, y, w: 86, h: 14, gapX: r % 4 === 0 ? W / 2 - 68 : W / 2 + 68, gapHalf: 34, angle: r % 4 === 0 ? .07 : -.07 });
        }
      }
      // 每张图只保留一个加速垫，位置在初段可被踩到
      add({ type: "boost", x: mi % 2 ? W - 56 : 56, y: base + 148, w: 28, h: 22 });
      return out;
    }

    function blockedAt(x, y, obstacles) {
      const r = 16;
      for (const o of obstacles) {
        if (o.type === "boost") continue;
        if (o.type === "circle" || o.type === "bouncy") { if (Math.hypot(x - o.x, y - o.y) < r + o.r) return true; }
        else if (o.type === "reset") { if (Math.abs(x - o.x) < r + o.w / 2 && Math.abs(y - o.y) < r + o.h / 2) return true; }
        else {
          const range = o.move ? o.move.range : 0;
          if (Math.abs(x - o.x) < r + o.w / 2 + range && Math.abs(y - o.y) < r + o.h / 2) return true;
        }
      }
      return false;
    }

    function mapPassable(mi) {
      const obstacles = mapObstacles(mi, 0, true);
      const step = 8;
      const nx = Math.floor(W / step), ny = Math.floor(SEG_H / step);
      const sx = Math.floor(W / 2 / step), sy = 1;
      const seen = new Uint8Array(nx * ny), q = [[sx, sy]];
      seen[sy * nx + sx] = 1;
      while (q.length) {
        const [cx, cy] = q.pop(), wx = cx * step, wy = cy * step;
        if (wy >= SEG_H - 28) return true;
        for (const [dx, dy] of [[1,0],[-1,0],[0,1],[0,-1]]) {
          const ax = cx + dx, ay = cy + dy;
          if (ax < 0 || ay < 0 || ax >= nx || ay >= ny || seen[ay * nx + ax]) continue;
          const x = ax * step, y = ay * step;
          if (x < 16 || x > W - 16 || blockedAt(x, y, obstacles)) continue;
          seen[ay * nx + ax] = 1; q.push([ax, ay]);
        }
      }
      return false;
    }

    function drawThumb(cv, mi) {
      const c = cv.getContext("2d"), m = MAPS[mi];
      const sx = cv.width / W, sy = cv.height / SEG_H;
      const g = c.createLinearGradient(0, 0, 0, cv.height);
      g.addColorStop(0, m.bg[0]); g.addColorStop(1, m.bg[1]);
      c.fillStyle = g; c.fillRect(0, 0, cv.width, cv.height);
      for (const o of mapObstacles(mi, 0, true)) {
        const y = o.y * sy;
        c.fillStyle = o.type === "reset" ? "#b26cff" : o.type === "boost" ? "#56dff0" : o.type === "triangle" ? "#ff9e6a" : m.accent;
        c.strokeStyle = "rgba(255,245,210,.75)"; c.lineWidth = 1;
        if (o.type === "circle" || o.type === "bouncy") { c.beginPath(); c.arc(o.x * sx, y, o.r * sx, 0, Math.PI * 2); c.fill(); c.stroke(); }
        else if (o.type === "triangle") {
          c.beginPath(); c.moveTo(o.x * sx, y - o.h * sy * .5); c.lineTo(o.x * sx + o.w * sx * .5, y + o.h * sy * .5); c.lineTo(o.x * sx - o.w * sx * .5, y + o.h * sy * .5); c.closePath(); c.fill(); c.stroke();
        } else { c.save(); c.translate(o.x * sx, y); c.rotate(o.angle || 0); c.fillRect(-o.w * sx / 2, -o.h * sy / 2, o.w * sx, o.h * sy); c.strokeRect(-o.w * sx / 2, -o.h * sy / 2, o.w * sx, o.h * sy); c.restore(); }
      }
    }

    function renderMapList() {
      mapListEl.innerHTML = MAPS.map((m, i) => {
        const pos = state.maps.indexOf(i);
        return '<button class="race-map-card' + (pos >= 0 ? " selected" : "") + '" type="button" data-map="' + i + '">' +
          '<canvas class="race-map-thumb" width="96" height="54" data-thumb="' + i + '" aria-hidden="true"></canvas>' +

          (pos >= 0 ? '<b class="race-map-num">' + (pos + 1) + '</b>' : "") +
          '</button>';
      }).join("");
      mapListEl.querySelectorAll("[data-thumb]").forEach(cv => drawThumb(cv, Number(cv.dataset.thumb)));
      mapSelectedEl.innerHTML = state.maps.length
        ? state.maps.map((mi, i) => '<span class="race-map-chip"><b>' + (i + 1) + '</b></span>').join("")
        : '<span class="race-map-empty">尚未选择地图</span>';
      orderEl.textContent = state.maps.length + " 张";
      root.querySelectorAll("[data-map]").forEach(btn => btn.addEventListener("click", () => {
        const i = Number(btn.dataset.map), pos = state.maps.indexOf(i);
        if (pos >= 0) state.maps.splice(pos, 1);
        else if (state.maps.length < MAX_MAPS) state.maps.push(i);
        else { audio.sfx("lose"); return; }
        renderMapList(); updateStartState(); audio.sfx("click");
      }));
    }

    function renderBalls() {
      const selected = new Set(state.selectedBalls);
      ballGridEl.innerHTML = roster.map(p => {
        const on = selected.has(p.key);
        return '<button class="race-ball-card' + (on ? " selected" : "") + '" type="button" data-ball="' + p.key + '" title="' + util.escapeHtml(p.displayName || p.name) + '">' +
          '<img src="' + (p.head || "") + '" alt="">' + (on ? '<b class="race-ball-check">✓</b>' : "") + '</button>';
      }).join("");
      countEl.textContent = state.selectedBalls.length + " / " + MAX_BALLS;
      ballGridEl.querySelectorAll("[data-ball]").forEach(btn => btn.addEventListener("click", () => {
        const key = btn.dataset.ball, pos = state.selectedBalls.indexOf(key);
        if (pos >= 0) state.selectedBalls.splice(pos, 1);
        else if (state.selectedBalls.length < MAX_BALLS) state.selectedBalls.push(key);
        else { audio.sfx("lose"); return; }
        renderBalls(); updateStartState(); audio.sfx("click");
      }));
      updateStartState();
    }

    function updateStartState() {
      const ok = state.maps.length >= MIN_MAPS && state.selectedBalls.length >= 3;
      const btn = root.querySelector("#race-start-setup");
      if (btn) { btn.disabled = !ok; btn.textContent = ok ? "开始竞速" : "至少 3 图 / 3 球"; }
      const note = root.querySelector("#race-ready-note");
      if (note) note.textContent = state.maps.length + " 张地图 · " + state.selectedBalls.length + " 颗球";
    }

    function pickRandomBalls(n) {
      state.selectedBalls = shuffle(roster.slice()).slice(0, n).map(p => p.key);
      renderBalls();
    }

    function pickRandomMaps(n) {
      const idx = shuffle(MAPS.map((_, i) => i)).slice(0, n);
      state.maps = idx;
      renderMapList(); updateStartState();
    }

    // 默认 3 图 + 8 球
    state.maps = shuffle(MAPS.map((_, i) => i)).slice(0, 3);
    pickRandomBalls(8);
    renderMapList();
    randomSetupTrack();
    updateStartState();

    root.querySelectorAll("[data-map-random]").forEach(b => b.addEventListener("click", () => { pickRandomMaps(Number(b.dataset.mapRandom)); audio.sfx("click"); }));
    root.querySelector("[data-map-clear]").addEventListener("click", () => { state.maps = []; renderMapList(); updateStartState(); });
    root.querySelectorAll("[data-ball-random]").forEach(b => b.addEventListener("click", () => { pickRandomBalls(Number(b.dataset.ballRandom)); audio.sfx("click"); }));
    root.querySelector("[data-ball-clear]").addEventListener("click", () => { state.selectedBalls = []; renderBalls(); });
    root.querySelector("#race-back").addEventListener("click", () => {
      cancelAnimationFrame(state.raf); state.raf = 0; state.phase = "setup"; state.over = false;
      playEl.hidden = true; setupEl.hidden = false; state.paused = false;
    });

    function buildTrack() {
      state.pegs = [];
      state.maps.forEach((mi, si) => { state.pegs.push(...mapObstacles(mi, si)); });
    }

    function startRace() {
      if (state.maps.length < MIN_MAPS || state.selectedBalls.length < 3) return;
      const picked = state.selectedBalls.map(k => roster.find(p => p.key === k)).filter(Boolean);
      if (!picked.length) return;
      state.balls = picked.map((p, i) => ({
        p, x: 0, y: 0, vx: 0, vy: 0, r: 16, img: imgFor(p.head || ""),
        color: p.side === "red" ? "#f4c74e" : "#a97ae8", finished: false, rank: 0, time: 0, rot: 0, stuck: 0, lastY: 0, rescue: 0, angle: i * Math.PI * 2 / picked.length
      }));
      state.selectedBalls = picked.map(p => p.key);
      buildTrack();
      state.phase = "ring"; state.over = false; state.paused = false; state.elapsed = 0;
      state.ringTime = 0; state.ringAngle = 0; state.ringSpeed = .6;
      state.finishOrder = []; state.winner = null; state.winnerTrack = "";
      state.camera = 0; state.cameraTarget = 0; state.currentTrack = "";
      state.last = 0; state.token++;
      updateRank();
      setupEl.hidden = true; playEl.hidden = false; overlay.hidden = true; overlay.innerHTML = "";
      root.querySelector("#race-start").textContent = "比赛中…";
      root.querySelector("#race-start").disabled = true;
      mapLabelEl.textContent = "环中抽签";
      cancelAnimationFrame(state.raf);
      resize();
      state.raf = requestAnimationFrame(loop);
      audio.playTrack(MAPS[state.maps[0]].track);
      state.currentTrack = MAPS[state.maps[0]].track;
      musicEl.textContent = "♫ " + state.currentTrack;
      audio.sfx("start");
    }

    function resize() {
      if (!playEl || playEl.hidden) return;
      const box = canvas.parentElement.getBoundingClientRect();
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.max(1, Math.round(box.width * dpr));
      canvas.height = Math.max(1, Math.round(box.height * dpr));
      canvas.style.width = box.width + "px";
      canvas.style.height = box.height + "px";
      ctx.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0);
    }

    function loop(ts) {
      if (state.paused || state.over) return;
      if (!state.last) state.last = ts;
      const dt = Math.min(.034, (ts - state.last) / 1000) || .016;
      state.last = ts;
      state.elapsed += dt * 1000;
      if (state.phase === "ring") {
        state.ringTime += dt;
        state.ringSpeed = Math.min(4.2, state.ringSpeed + dt * 2.4);
        state.ringAngle += state.ringSpeed * dt;
        const k = Math.min(1, state.ringTime / 2.2);
        for (const b of state.balls) {
          const a = b.angle + state.ringAngle;
          const rad = 116 * (1 - k * .18);
          b.x = W / 2 + Math.cos(a) * rad;
          b.y = 214 + Math.sin(a) * rad * .54;
          b.vx = Math.cos(a + Math.PI / 2) * state.ringSpeed * 34;
          b.vy = Math.sin(a + Math.PI / 2) * state.ringSpeed * 34;
        }
        if (state.ringTime >= 2.2) {
          state.phase = "racing"; state.last = 0;
          // 环消失后保留球在环上的位置和切向速度，让球自然落入第一张地图
          for (const b of state.balls) {
            const tangent = b.angle + state.ringAngle + Math.PI / 2;
            b.vx = Math.cos(tangent) * Math.max(70, state.ringSpeed * 34) + (Math.random() - .5) * 24;
            b.vy = Math.max(20, Math.sin(tangent) * 28);
          }
        }
      } else if (state.phase === "racing") {
        update(dt);
      }
      draw();
      if (!state.over) state.raf = requestAnimationFrame(loop);
    }

    function update(dt) {
      const total = START_H + state.maps.length * SEG_H;
      const t = state.elapsed / 1000;
      for (const o of state.pegs) if (o.move) o.x = o.baseX + Math.sin(t * o.move.speed + o.move.phase) * o.move.range;
      for (const b of state.balls) {
        if (b.finished) continue;
        b.resetFlash = Math.max(0, (b.resetFlash || 0) - dt);
        b.slowZone = Math.max(0, (b.slowZone || 0) - dt);
        if (Math.abs(b.y - (b.lastY || 0)) < 1.2) b.stuck = (b.stuck || 0) + dt; else { b.stuck = 0; b.lastY = b.y; }
        if (b.stuck > .9) {
          b.stuck = 0; b.lastY = b.y; b.rescue = (b.rescue || 0) + 1;
          b.vy = Math.max(150, b.vy); b.vx = (Math.random() - .5) * 150;
          if (b.rescue % 3 === 0) b.y += 34;
        }
        b.vy += (360 + Math.max(0, t - 15) * 90) * (b.slowZone > 0 ? .55 : 1) * dt;
        if (b.vy > 620) b.vy = 620;
        b.x += b.vx * dt; b.y += b.vy * dt; b.rot = (b.rot || 0) + b.vx * dt / b.r;
        if (b.x < b.r) { b.x = b.r; b.vx = Math.abs(b.vx) * .7; }
        if (b.x > W - b.r) { b.x = W - b.r; b.vx = -Math.abs(b.vx) * .7; }
        for (const o of state.pegs) {
          if (o.type === "boost") {
            if (Math.abs(b.x - o.x) < b.r + o.w / 2 && Math.abs(b.y - o.y) < b.r + o.h / 2) {
              b.vy = Math.min(700, b.vy + 100); b.vx += (Math.random() - .5) * 55; b.boostFlash = .35;
            }
            continue;
          }
          if (o.type === "reset") {
            if (Math.abs(b.x - o.x) < b.r + o.w / 2 && Math.abs(b.y - o.y) < b.r + o.h / 2 && !b.resetFlash) {
              resetBall(b, o.map);
            }
            continue;
          }
          if (o.type === "circle" || o.type === "bouncy") {
            const dx = b.x - o.x, dy = b.y - o.y, d = Math.hypot(dx, dy), min = b.r + o.r;
            if (d < min && d > .001) {
              const nx = dx / d, ny = dy / d;
              b.x = o.x + nx * (min + 1); b.y = o.y + ny * (min + 1);
              const vn = b.vx * nx + b.vy * ny;
              if (vn < 0) {
                const rest = o.type === "bouncy" ? 1.05 : .62;
                b.vx -= (1 + rest) * vn * nx; b.vy -= (1 + rest) * vn * ny;
                b.vx += (Math.random() - .5) * 70;
                b.vy = Math.max(100, Math.min(560, b.vy));
              }
            }
            continue;
          }
          // 有斜率的横梁使用旋转矩形碰撞，视觉与物理一致
          const hw = o.w / 2, hh = o.h / 2;
          if (o.angle) {
            const ca = Math.cos(-o.angle), sa = Math.sin(-o.angle);
            const dx = b.x - o.x, dy = b.y - o.y;
            const lx = dx * ca - dy * sa, ly = dx * sa + dy * ca;
            const qx = Math.max(-hw, Math.min(hw, lx)), qy = Math.max(-hh, Math.min(hh, ly));
            let ddx = lx - qx, ddy = ly - qy, dd = Math.hypot(ddx, ddy);
            if (dd < b.r) {
              if (dd < .001) { ddx = 0; ddy = ly < 0 ? -1 : 1; dd = 1; }
              const nxL = ddx / dd, nyL = ddy / dd;
              const ca2 = Math.cos(o.angle), sa2 = Math.sin(o.angle);
              const nx = nxL * ca2 - nyL * sa2, ny = nxL * sa2 + nyL * ca2;
              const push = b.r - Math.hypot(lx - qx, ly - qy);
              b.x += nx * (push + .5); b.y += ny * (push + .5);
              const vn = b.vx * nx + b.vy * ny;
              if (vn < 0) {
                if (ny < -.35) {
                  // 落在斜坡顶面：不再向上弹，沿真实坡向滑向低端
                  b.vy = Math.max(28, b.vy * .15);
                  b.vx += Math.sin(o.angle || 0) * 260;
                  b.vx = Math.max(-220, Math.min(220, b.vx));
                  b.slowZone = .65;
                } else {
                  const bounce = .22;
                  b.vx -= (1 + bounce) * vn * nx; b.vy -= (1 + bounce) * vn * ny;
                  b.vx *= .9;
                }
              }
            }
          } else if (Math.abs(b.x - o.x) < hw + b.r && Math.abs(b.y - o.y) < hh + b.r) {
            const ox = hw + b.r - Math.abs(b.x - o.x), oy = hh + b.r - Math.abs(b.y - o.y);
            if (ox < oy) {
              const dir = b.x < o.x ? -1 : 1;
              b.x = o.x + dir * (hw + b.r);
              if (b.vx * dir < 0) b.vx = dir * Math.max(45, Math.abs(b.vx) * .5);
            } else {
              const dir = b.y < o.y ? -1 : 1;
              b.y = o.y + dir * (hh + b.r);
              b.vy = dir === 1 ? Math.max(30, Math.min(90, Math.abs(b.vy) * .35)) : 0;
            }
          }
        }
        if (b.y >= total + 10 && !b.finished) finishBall(b);
      }
      // 球与球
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
      // 与换曲一致：以当前最下方仍有活球的地图为镜头目标
      const segOf = b => Math.max(0, Math.min(state.maps.length - 1, Math.floor((b.y - START_H) / SEG_H)));
      const active = Math.max(0, ...state.balls.filter(b => !b.finished).map(segOf));
      const activeBalls = state.balls.filter(b => !b.finished && segOf(b) === active);
      const leaderY = activeBalls.length ? Math.max(...activeBalls.map(b => b.y)) : START_H + active * SEG_H;
      const mapTop = START_H + active * SEG_H;
      const enteredMap = state.balls.some(b => !b.finished && b.y >= START_H - 20);
      const target = enteredMap ? Math.max(0, Math.min(total - H, Math.max(mapTop - 20, leaderY - H * .56))) : 0;
      state.cameraTarget = target;
      state.camera += (state.cameraTarget - state.camera) * Math.min(1, dt * 4.2);
      if (state.phase === "racing" && active !== state.mapIndex) {
        state.mapIndex = active;
        const tr = MAPS[state.maps[active]].track;
        if (tr !== state.currentTrack) {
          state.currentTrack = tr; audio.playTrack(tr);
          musicEl.textContent = "♫ " + tr;
          mapLabelEl.textContent = (active + 1) + " / " + state.maps.length;
          audio.sfx("check");
        }
      }
      timeEl.textContent = fmtT(state.elapsed);
      doneEl.textContent = state.finishOrder.length + " / " + state.balls.length;
      updateRank();
      if (state.finishOrder.length === state.balls.length && !state.over) endRace();
      // 极少数物理死角兜底，但正常比赛必须等最后一名到达
      if (state.elapsed > 120000 && !state.over) {
        for (const b of state.balls) if (!b.finished) finishBall(b);
        endRace();
      }
    }

    function updateRank() {
      if (!rankEl) return;
      const sorted = state.balls.slice().sort((a, b) => {
        if (a.finished && b.finished) return a.rank - b.rank;
        if (a.finished) return -1;
        if (b.finished) return 1;
        return b.y - a.y;
      });
      const rows = sorted.map((b, i) => {
        const status = b.finished ? fmtT(b.time) : Math.min(99, Math.floor(Math.max(0, b.y) / SEG_H) + 1) + " 图";
        return '<div class="race-rank-row' + (b.finished && b.rank === 1 ? " winner" : "") + '">' +
          '<b>' + (b.finished ? b.rank : i + 1) + '</b><img src="' + (b.p.head || "") + '" alt="">' +
          '<span title="' + util.escapeHtml(b.p.displayName || b.p.name) + '">' + util.escapeHtml((b.p.displayName || b.p.name || "").replace(/[（(].*$/, "")) + '</span>' +
          '<em>' + status + '</em></div>';
      });
      while (rows.length < 10) rows.push('<div class="race-rank-row empty"><b>' + (rows.length + 1) + '</b><img alt=""><span>—</span><em>—</em></div>');
      rankEl.innerHTML = rows.join("");
    }

    function resetBall(b, mapIndex) {
      b.y = mapIndex * SEG_H + 54;
      b.x = W / 2 + (Math.random() - .5) * 90;
      b.vx = (Math.random() - .5) * 120; b.vy = 40;
      b.resetFlash = .45;
    }

    function finishBall(b) {
      if (b.finished) return;
      b.finished = true; b.y = START_H + state.maps.length * SEG_H + 26; b.vy = 0;
      b.time = state.elapsed;
      state.finishOrder.push(b); b.rank = state.finishOrder.length;
      if (!state.winner) {
        state.winner = b; state.winnerTrack = trackFor(b.p);
        audio.playTrack(state.winnerTrack);
      }
    }

    function endRace() {
      if (state.over) return;
      state.over = true; state.phase = "result"; state.raf = 0;
      root.querySelector("#race-start").disabled = false;
      root.querySelector("#race-start").textContent = "再来一次";
      if (state.winner) audio.playTrack(state.winnerTrack);
      showResult();
    }

    function showResult() {
      if (!state.winner) return;
      const w = state.winner, list = state.finishOrder.map((b, i) =>
        '<div class="race-result-row"><b>' + (i + 1) + '</b><img src="' + (b.p.head || "") + '" alt=""><span>' + util.escapeHtml(b.p.displayName || b.p.name) + ' · ' + fmtT(b.time) + '</span></div>'
      ).join("");
      overlay.hidden = false;
      overlay.innerHTML = '<div class="race-result"><p class="kicker">FESTIVAL CHAMPION</p>' +
        '<img class="race-result-full" src="' + (w.p.fullArt || w.p.head || "") + '" alt="">' +
        '<div class="race-champion"><img src="' + (w.p.head || "") + '" alt=""><div><h3>祭典冠军</h3><p class="race-result-name">' +
        util.escapeHtml(w.p.displayName || w.p.name) + '</p></div></div>' +
        '<p class="race-result-meta">' + util.escapeHtml(factionOf(w.p)) + ' · ' + fmtT(w.time) + ' · ' + state.maps.length + ' 张地图 · 冠军曲 ' + state.winnerTrack + '</p>' +
        '<div class="race-result-list">' + list + '</div>' +
        '<div class="race-result-actions"><button class="race-btn primary" data-race-again type="button">再来一场</button>' +
        '<button class="race-btn" data-race-back type="button">换地图/球</button></div></div>';
      overlay.querySelector("[data-race-again]").addEventListener("click", startRace);
      overlay.querySelector("[data-race-back]").addEventListener("click", () => {
        overlay.hidden = true; playEl.hidden = true; setupEl.hidden = false; state.phase = "setup";
      });
    }

    function draw() {
      ctx.clearRect(0, 0, W, H);
      const total = START_H + state.maps.length * SEG_H;
      const cam = Math.max(0, Math.min(total - H, state.camera));
      const visible = state.maps.map((mi, i) => i).filter(i => START_H + (i + 1) * SEG_H > cam && START_H + i * SEG_H < cam + H);
      // 起点空区：除了圆环，没有障碍
      if (cam < START_H) {
        const g0 = ctx.createLinearGradient(0, -cam, 0, START_H - cam);
        g0.addColorStop(0, "#fffdf4"); g0.addColorStop(1, "#ffe8c4");
        ctx.fillStyle = g0; ctx.fillRect(0, -cam, W, START_H);
        ctx.fillStyle = "rgba(120,73,40,.22)"; ctx.font = "700 10px 'Microsoft YaHei',sans-serif"; ctx.textAlign = "center";
        ctx.fillText("START · 出发区", W / 2, START_H - cam - 24);
      }
      for (const si of visible) {
        const m = MAPS[state.maps[si]], y0 = START_H + si * SEG_H - cam;
        const g = ctx.createLinearGradient(0, y0, 0, y0 + SEG_H);
        g.addColorStop(0, m.bg[0]); g.addColorStop(1, m.bg[1]);
        ctx.fillStyle = g; ctx.fillRect(0, y0, W, SEG_H);
        ctx.save(); ctx.globalAlpha = .75; ctx.fillStyle = m.accent;
        ctx.font = "700 12px 'Microsoft YaHei',sans-serif"; ctx.textAlign = "center";
        ctx.fillText(String(si + 1), W / 2, y0 + 26);
        ctx.strokeStyle = m.accent; ctx.globalAlpha = .18; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(20, y0 + 36); ctx.lineTo(W - 20, y0 + 36); ctx.stroke();
        ctx.restore();
      }
      for (const o of state.pegs) {
        const y = o.y - cam;
        if (y < -50 || y > H + 50) continue;
        ctx.save(); ctx.shadowColor = o.type === "reset" ? "#d08aff" : "#ffcf72"; ctx.shadowBlur = 10;
        if (o.type === "circle" || o.type === "bouncy") {
          ctx.beginPath(); ctx.arc(o.x, y, o.r, 0, Math.PI * 2);
          ctx.fillStyle = o.type === "bouncy" ? "rgba(255,120,90,.92)" : "rgba(238,184,100,.86)"; ctx.fill();
        } else if (o.type === "diamond") {
          ctx.save(); ctx.translate(o.x, y); ctx.rotate(o.angle || Math.PI / 4);
          ctx.fillStyle = "rgba(120,180,205,.9)"; ctx.fillRect(-o.w / 2, -o.h / 2, o.w, o.h);
          ctx.restore();
        } else if (o.type === "triangle") {
          ctx.beginPath(); ctx.moveTo(o.x, y - o.h / 2); ctx.lineTo(o.x + o.w / 2, y + o.h / 2); ctx.lineTo(o.x - o.w / 2, y + o.h / 2); ctx.closePath();
          ctx.fillStyle = "rgba(255,150,100,.88)"; ctx.fill();
        } else if (o.type === "reset") {
          ctx.beginPath(); ctx.roundRect(o.x - o.w / 2, y - o.h / 2, o.w, o.h, 7);
          ctx.fillStyle = "rgba(177,101,255,.9)"; ctx.fill();
          ctx.fillStyle = "#3a175d"; ctx.font = "700 16px sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText("↺", o.x, y + 1);
          ctx.textBaseline = "alphabetic";
        } else if (o.type === "boost") {
          ctx.fillStyle = "rgba(100,230,255,.9)";
          ctx.fillRect(o.x - o.w / 2, y - o.h / 2, o.w, o.h);
          ctx.fillStyle = "#155d72"; ctx.font = "700 12px sans-serif"; ctx.textAlign = "center"; ctx.fillText("➤", o.x, y + 4);
        } else {
          ctx.save(); ctx.translate(o.x, y); ctx.rotate(o.angle || 0);
          ctx.fillStyle = o.move ? "rgba(255,214,120,.95)" : "rgba(205,142,68,.95)";
          ctx.fillRect(-o.w / 2, -o.h / 2, o.w, o.h);
          ctx.restore();
        }
        if (o.type !== "rect" && o.type !== "boost") {
          ctx.strokeStyle = o.type === "reset" ? "rgba(244,207,255,.9)" : "rgba(255,247,215,.85)"; ctx.lineWidth = 2; ctx.stroke();
        }
        ctx.restore();
      }
      if (state.phase === "ring") drawRing();
      for (const b of state.balls) if (!b.finished) drawBall(b, b.y - cam);
      for (const b of state.finishOrder) drawBall(b, b.y - cam, true);
      drawFinish(total - cam);
    }

    function drawRing() {
      ctx.save(); ctx.translate(W / 2, 214); ctx.rotate(state.ringAngle);
      ctx.strokeStyle = "rgba(220,145,55,.9)"; ctx.lineWidth = 5; ctx.shadowColor = "#ffe0a0"; ctx.shadowBlur = 22;
      ctx.beginPath(); ctx.ellipse(0, 0, 124, 66, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([12, 10]); ctx.lineWidth = 3; ctx.strokeStyle = "rgba(255,245,205,.9)";
      ctx.beginPath(); ctx.ellipse(0, 0, 104, 55, 0, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
    }

    function drawBall(b, y, finished) {
      if (y < -40 || y > H + 40) return;
      ctx.save(); ctx.translate(b.x, y);
      if (b.resetFlash > 0) {
        ctx.beginPath(); ctx.arc(0, 0, b.r + 9 + b.resetFlash * 10, 0, Math.PI * 2);
        ctx.strokeStyle = "rgba(190,120,255,.8)"; ctx.lineWidth = 3; ctx.stroke();
      }
      ctx.shadowColor = b.color; ctx.shadowBlur = finished ? 22 : 12;
      ctx.beginPath(); ctx.arc(0, 0, b.r + 3, 0, Math.PI * 2); ctx.strokeStyle = b.color; ctx.lineWidth = 3; ctx.stroke();
      ctx.save(); ctx.beginPath(); ctx.arc(0, 0, b.r, 0, Math.PI * 2); ctx.clip();
      ctx.rotate(b.rot || 0);
      if (b.img && b.img.complete && b.img.naturalWidth) ctx.drawImage(b.img, -b.r, -b.r, b.r * 2, b.r * 2);
      else { ctx.fillStyle = b.color; ctx.fillRect(-b.r, -b.r, b.r * 2, b.r * 2); }
      ctx.restore();
      ctx.shadowBlur = 0; ctx.font = "700 8px 'Microsoft YaHei',sans-serif"; ctx.textAlign = "center"; ctx.fillStyle = "rgba(0,0,0,.6)";
      const nm = String(b.p.displayName || b.p.name || "").replace(/[（(].*$/, "");
      ctx.fillText(nm.length > 6 ? nm.slice(0, 6) + "…" : nm, 0, b.r + 10);
      if (finished && b.rank) { ctx.fillStyle = "#ffe6a0"; ctx.font = "700 10px sans-serif"; ctx.fillText("#" + b.rank, 0, -b.r - 4); }
      ctx.restore();
    }

    function drawFinish(y) {
      if (y < -10 || y > H) return;
      ctx.save(); ctx.setLineDash([14, 10]); ctx.strokeStyle = "rgba(255,225,160,.65)"; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle = "rgba(255,230,170,.7)"; ctx.font = "700 10px 'Microsoft YaHei',sans-serif"; ctx.textAlign = "center";
      ctx.fillText("FINISH · 终点", W / 2, y + 16); ctx.restore();
    }

    root.querySelector("#race-start").addEventListener("click", () => {
      if (state.phase === "result") { startRace(); return; }
      startRace();
    });
    root.querySelector("#race-start-setup").addEventListener("click", startRace);
    window.addEventListener("resize", resize);

    const handle = {
      destroy() {
        state.token++; cancelAnimationFrame(state.raf); state.raf = 0; state.over = true; state.paused = true;
        document.body.classList.remove("race-mode"); window.removeEventListener("resize", resize);
      },
      pause() { if (state.phase === "ring" || state.phase === "racing") { state.paused = true; cancelAnimationFrame(state.raf); state.raf = 0; } },
      resume() { if (state.paused && (state.phase === "ring" || state.phase === "racing")) { state.paused = false; state.last = 0; state.raf = requestAnimationFrame(loop); } },
      restart() { startRace(); },
      isOver() { return state.phase === "result"; },
      escape() { return false; }
    };
    try { if (new URLSearchParams(location.search).has("debug")) handle._debug = { state, MAPS, mapPassable, mapObstacles, update, startRace, pickRandomMaps, pickRandomBalls, buildTrack, finishBall }; } catch (e) { /* ignore */ }
    return handle;
  }

  YZ.games.race = {
    id: "race", no: "08", kicker: "FESTIVAL · MULTI-STAGE RACE", title: "祭典竞速",
    subtitle: "多地图拼接 · 3–16 球 · 争夺祭典之麦",
    desc: "把 3–10 张祭典地图拼成一条长赛道，选 3–16 颗棋子从旋转环中起跑。球球数值完全相同，最快抵达最下层者胜。",
    emblem: '<span class="race-card-emblem"><img src="img/ball/icon-5.png" alt="祭典竞速"></span>',
    mount,
    cardStat() { return "30 张地图 · 最多 16 球"; }
  };
})(window);
