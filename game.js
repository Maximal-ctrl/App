/* PRISMA – Block Puzzle
 * Core idea: drag blocks onto an 8x8 grid. Full rows/columns explode.
 * Twist: a full line in ONE colour is a PRISMA line – it also blasts every
 * block of that colour on the whole board. Chain clears on consecutive moves
 * build a combo multiplier.
 */
(() => {
'use strict';

// ---------------------------------------------------------------- constants
const N = 8;
const COLORS = [
  { base: '#ff4d6d', light: '#ff9aae', dark: '#c21848', glow: 'rgba(255,77,109,' },   // red
  { base: '#ff9f1c', light: '#ffc978', dark: '#cf6f00', glow: 'rgba(255,159,28,' },   // orange
  { base: '#ffd60a', light: '#fff27a', dark: '#c99a00', glow: 'rgba(255,214,10,' },   // yellow
  { base: '#33d17a', light: '#8cf0b4', dark: '#119650', glow: 'rgba(51,209,122,' },   // green
  { base: '#2fb4ff', light: '#94dcff', dark: '#0a72c2', glow: 'rgba(47,180,255,' },   // blue
  { base: '#a35cf5', light: '#d0a8ff', dark: '#6c2bd1', glow: 'rgba(163,92,245,' },   // purple
];
const GREY = { base: '#5d5a7a', light: '#8a87a8', dark: '#3a3754', glow: 'rgba(120,120,150,' };
const STONE = { base: '#6b6f86', light: '#a0a4bd', dark: '#41445a', glow: 'rgba(160,160,190,' };

// Shapes as rows of strings. weight = base frequency, tier = difficulty tier.
const SHAPE_DEFS = [
  ['X', 6, 0],
  ['XX', 7, 0], ['X|X', 7, 0],
  ['XXX', 7, 0], ['X|X|X', 7, 0],
  ['XXXX', 5, 1], ['X|X|X|X', 5, 1],
  ['XXXXX', 3, 2], ['X|X|X|X|X', 3, 2],
  ['XX|XX', 8, 0],
  ['XXX|XXX|XXX', 3, 2],
  ['XX|XX|XX', 3, 1], ['XXX|XXX', 3, 1],
  ['XX|X.', 5, 0], ['XX|.X', 5, 0], ['X.|XX', 5, 0], ['.X|XX', 5, 0],
  ['X..|XXX', 3, 1], ['..X|XXX', 3, 1], ['XXX|X..', 3, 1], ['XXX|..X', 3, 1],
  ['X.|X.|XX', 3, 1], ['.X|.X|XX', 3, 1], ['XX|X.|X.', 3, 1], ['XX|.X|.X', 3, 1],
  ['XXX|.X.', 3, 1], ['.X.|XXX', 3, 1], ['X.|XX|X.', 3, 1], ['.X|XX|.X', 3, 1],
  ['XX.|.XX', 3, 1], ['.XX|XX.', 3, 1], ['X.|XX|.X', 3, 1], ['.X|XX|X.', 3, 1],
  ['X..|X..|XXX', 2, 2], ['..X|..X|XXX', 2, 2], ['XXX|X..|X..', 2, 2], ['XXX|..X|..X', 2, 2],
  ['X.|.X', 2, 1], ['.X|X.', 2, 1],
  ['X..|.X.|..X', 1, 2], ['..X|.X.|X..', 1, 2],
];
const SHAPES = SHAPE_DEFS.map(([s, w, tier], id) => {
  const rows = s.split('|');
  const cells = [];
  rows.forEach((r, y) => [...r].forEach((c, x) => { if (c === 'X') cells.push([x, y]); }));
  return { id, cells, w: Math.max(...rows.map(r => r.length)), h: rows.length, weight: w, tier, size: cells.length };
});

// ---------------------------------------------------------------- i18n
const LANG = (navigator.language || 'de').toLowerCase().startsWith('de') ? 'de' : 'en';
const T = {
  de: {
    tagline: 'Ziehe Blöcke aufs Feld. Volle Reihen explodieren. Eine Farbe = PRISMA!',
    play: 'SPIELEN', daily: 'TAGES-CHALLENGE', howto: 'So geht\'s', paused: 'Pause', resume: 'Weiter',
    restart: 'Neu starten', home: 'Hauptmenü', gameover: 'Kein Platz mehr!', revive: 'RETTUNG',
    reviveSub: '3 Blöcke, die passen', again: 'NOCHMAL', ok: 'Los geht\'s!',
    h1: 'Ziehe die Blöcke unten auf das 8×8 Feld.',
    h2: 'Fülle eine Reihe oder Spalte komplett – sie explodiert.',
    h3: 'Ist die ganze Reihe EINE Farbe, gibt\'s PRISMA: alle Blöcke dieser Farbe auf dem Feld platzen mit!',
    h4: 'Räume Zug um Zug ab, um deine Combo hochzutreiben. Nach 3 Zügen ohne Abräumen ist sie weg.',
    sound: '🔊 Ton', vibe: '📳 Vibration', newBest: 'NEUER REKORD!', score: 'Punkte',
    lines: 'Reihen', prismas: 'Prismas', maxCombo: 'Max Combo', streak: 'Tage in Folge',
    dailyDone: 'Heute gespielt · Bestwert', dailyNew: 'Neues Puzzle heute!',
    words: ['', 'Gut!', 'Super!', 'Wahnsinn!', 'Unglaublich!', 'GÖTTLICH!'],
    prisma: 'PRISMA!', perfect: 'PERFEKT!', combo: 'Combo', dailyTitle: 'Tages-Challenge',
    saved: 'Spielstand gespeichert', clear: 'FELD LEER!',
  },
  en: {
    tagline: 'Drag blocks onto the grid. Full lines explode. One colour = PRISMA!',
    play: 'PLAY', daily: 'DAILY CHALLENGE', howto: 'How to play', paused: 'Paused', resume: 'Resume',
    restart: 'Restart', home: 'Main menu', gameover: 'No space left!', revive: 'RESCUE',
    reviveSub: '3 blocks that fit', again: 'PLAY AGAIN', ok: 'Let\'s go!',
    h1: 'Drag the blocks below onto the 8×8 grid.',
    h2: 'Fill a whole row or column – it explodes.',
    h3: 'If the whole line is ONE colour you get a PRISMA: every block of that colour on the board pops too!',
    h4: 'Clear on consecutive moves to build your combo. 3 moves without a clear and it\'s gone.',
    sound: '🔊 Sound', vibe: '📳 Vibration', newBest: 'NEW BEST!', score: 'Score',
    lines: 'Lines', prismas: 'Prismas', maxCombo: 'Max combo', streak: 'day streak',
    dailyDone: 'Played today · best', dailyNew: 'New puzzle today!',
    words: ['', 'Good!', 'Great!', 'Amazing!', 'Incredible!', 'GODLIKE!'],
    prisma: 'PRISMA!', perfect: 'PERFECT!', combo: 'Combo', dailyTitle: 'Daily challenge',
    saved: 'Game saved', clear: 'BOARD CLEAR!',
  },
}[LANG];
document.documentElement.lang = LANG;
document.querySelectorAll('[data-i18n]').forEach(el => { el.textContent = T[el.dataset.i18n]; });

// ---------------------------------------------------------------- storage
const store = {
  get(k, d) { try { const v = localStorage.getItem('prisma_' + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem('prisma_' + k, JSON.stringify(v)); } catch (e) {} },
  del(k) { try { localStorage.removeItem('prisma_' + k); } catch (e) {} },
};
const settings = Object.assign({ sound: true, vibe: true }, store.get('settings', {}));
const stats = Object.assign({ best: 0, games: 0, lines: 0, prismas: 0, lastDay: '', streak: 0, dailyDay: '', dailyBest: 0, tutorial: false }, store.get('stats', {}));
function saveStats() { store.set('stats', stats); }

// ---------------------------------------------------------------- RNG
function mulberry32(a) {
  return function () {
    a |= 0; a = a + 0x6D2B79F5 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
function todayKey() { const d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }
function hashStr(s) { let h = 2166136261; for (const c of s) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
let rand = Math.random;

// ---------------------------------------------------------------- audio
const Audio = (() => {
  let ac = null, master = null;
  function ensure() {
    if (!ac) {
      try {
        ac = new (window.AudioContext || window.webkitAudioContext)();
        master = ac.createGain(); master.gain.value = 0.5; master.connect(ac.destination);
      } catch (e) { return null; }
    }
    if (ac.state === 'suspended') ac.resume();
    return ac;
  }
  function tone(freq, dur, type = 'sine', vol = 0.3, when = 0, slide = 0) {
    if (!settings.sound || !ensure()) return;
    const t = ac.currentTime + when;
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq * slide), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.02);
  }
  function noise(dur, vol = 0.2, when = 0, hp = 1000) {
    if (!settings.sound || !ensure()) return;
    const t = ac.currentTime + when;
    const len = Math.floor(ac.sampleRate * dur);
    const buf = ac.createBuffer(1, len, ac.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2);
    const s = ac.createBufferSource(); s.buffer = buf;
    const f = ac.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = hp;
    const g = ac.createGain(); g.gain.value = vol;
    s.connect(f); f.connect(g); g.connect(master); s.start(t);
  }
  const SCALE = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24, 26, 28, 31];
  const note = (i, base = 523.25) => base * Math.pow(2, SCALE[Math.min(i, SCALE.length - 1)] / 12);
  return {
    unlock: ensure,
    pick() { tone(660, 0.06, 'triangle', 0.12); },
    drop() { tone(220, 0.09, 'triangle', 0.3, 0, 0.6); noise(0.05, 0.08, 0, 2500); },
    bad() { tone(180, 0.12, 'square', 0.06, 0, 0.8); },
    clear(lines, combo) {
      const start = Math.min(combo, 7);
      for (let i = 0; i < 3 + lines; i++) tone(note(start + i), 0.18, 'triangle', 0.18, i * 0.05);
      noise(0.25, 0.12, 0, 3000);
    },
    prisma() {
      [0, 4, 7, 12, 16, 19, 24].forEach((s, i) => tone(523.25 * Math.pow(2, s / 12), 0.5, 'sine', 0.16, i * 0.045));
      [0, 7, 12].forEach((s, i) => tone(261.6 * Math.pow(2, s / 12), 0.9, 'triangle', 0.1, 0.05 + i * 0.01));
      noise(0.6, 0.1, 0.05, 5000);
    },
    perfect() { [0, 4, 7, 12, 7, 12, 16, 24].forEach((s, i) => tone(392 * Math.pow(2, s / 12), 0.3, 'square', 0.06, i * 0.08)); },
    over() { [7, 4, 0, -5].forEach((s, i) => tone(392 * Math.pow(2, s / 12), 0.35, 'triangle', 0.18, i * 0.18)); },
    record() { [0, 4, 7, 12, 16, 19, 24, 28].forEach((s, i) => tone(523.25 * Math.pow(2, s / 12), 0.25, 'triangle', 0.14, i * 0.07)); },
    pop(i) { tone(note(i % 12, 659), 0.05, 'sine', 0.06); },
    click() { tone(880, 0.04, 'triangle', 0.08); },
  };
})();
function vibrate(p) { if (settings.vibe && navigator.vibrate) { try { navigator.vibrate(p); } catch (e) {} } }

// ---------------------------------------------------------------- canvas & layout
const cvs = document.getElementById('game');
const ctx = cvs.getContext('2d');
let W = 0, H = 0, DPR = 1;
const L = { cell: 40, bx: 0, by: 0, bs: 320, trayY: 0, trayH: 0, slotW: 0, scoreY: 0, trayScale: 0.5 };
let spriteCache = new Map();

function resize() {
  DPR = Math.min(window.devicePixelRatio || 1, 3);
  W = window.innerWidth; H = window.innerHeight;
  cvs.width = Math.round(W * DPR); cvs.height = Math.round(H * DPR);
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  const topSafe = 12 + (parseInt(getComputedStyle(document.documentElement).getPropertyValue('--sat')) || 0);
  const hud = Math.max(110, H * 0.15);
  const availH = H - hud - Math.max(170, H * 0.24);
  const bs = Math.min(W * 0.94, availH, 560);
  L.cell = Math.floor((bs - 12) / N);
  L.bs = L.cell * N + 12;
  L.bx = Math.round((W - L.bs) / 2);
  L.by = Math.round(hud + topSafe * 0);
  L.scoreY = hud * 0.58;
  L.trayY = L.by + L.bs + 14;
  L.trayH = H - L.trayY - 14;
  L.slotW = Math.min(W, 620) / 3;
  L.trayX0 = (W - L.slotW * 3) / 2;
  L.trayScale = Math.min(0.62, (L.slotW * 0.86) / (5 * L.cell), (L.trayH * 0.8) / (5 * L.cell) * 1.25);
  spriteCache = new Map();
  if (game) layoutTray();
}

// pre-rendered jelly blocks
function blockSprite(color, size) {
  const key = color.base + '|' + Math.round(size * DPR);
  let c = spriteCache.get(key);
  if (c) return c;
  const px = Math.max(4, Math.round(size * DPR));
  c = document.createElement('canvas'); c.width = c.height = px;
  const g = c.getContext('2d');
  const r = px * 0.2, m = px * 0.04;
  const rr = (x, y, w, h, rad) => { g.beginPath(); g.roundRect ? g.roundRect(x, y, w, h, rad) : g.rect(x, y, w, h); };
  // body
  rr(m, m, px - 2 * m, px - 2 * m, r);
  g.fillStyle = color.dark; g.fill();
  // top face
  const grad = g.createLinearGradient(0, 0, 0, px);
  grad.addColorStop(0, color.light); grad.addColorStop(0.45, color.base); grad.addColorStop(1, color.base);
  rr(m, m, px - 2 * m, px - 2 * m - px * 0.1, r);
  g.fillStyle = grad; g.fill();
  // inner bevel
  rr(px * 0.17, px * 0.15, px * 0.66, px * 0.56, r * 0.6);
  const g2 = g.createLinearGradient(0, px * 0.15, 0, px * 0.7);
  g2.addColorStop(0, 'rgba(255,255,255,0.22)'); g2.addColorStop(1, 'rgba(255,255,255,0.02)');
  g.fillStyle = g2; g.fill();
  // shine
  g.fillStyle = 'rgba(255,255,255,0.75)';
  rr(px * 0.16, px * 0.1, px * 0.22, px * 0.08, px * 0.04); g.fill();
  rr(px * 0.12, px * 0.12, px * 0.08, px * 0.16, px * 0.04); g.fill();
  spriteCache.set(key, c);
  return c;
}
function drawBlock(color, x, y, size, alpha = 1, scale = 1, rot = 0) {
  const s = blockSprite(color, size);
  if (alpha <= 0 || scale <= 0) return;
  ctx.globalAlpha = alpha;
  if (scale === 1 && rot === 0) ctx.drawImage(s, x, y, size, size);
  else {
    ctx.save(); ctx.translate(x + size / 2, y + size / 2); if (rot) ctx.rotate(rot); ctx.scale(scale, scale);
    ctx.drawImage(s, -size / 2, -size / 2, size, size); ctx.restore();
  }
  ctx.globalAlpha = 1;
}

// ---------------------------------------------------------------- game state
let game = null;
const fx = { particles: [], texts: [], dying: [], pops: new Map(), shake: 0, flash: 0, flashColor: '#fff', rings: [], beams: [] };
let drag = null;      // { slot, x, y, ox, oy, scale, gx, gy, valid }
let state = 'menu';   // menu | play | over | pause
let displayScore = 0;
let time = 0;

function newGame(daily = false) {
  rand = daily ? mulberry32(hashStr('prisma-' + todayKey())) : Math.random;
  game = {
    grid: new Array(N * N).fill(-1),
    tray: [null, null, null],
    score: 0, combo: 0, sinceClear: 0, moves: 0, lines: 0, prismas: 0, maxCombo: 0,
    revived: false, daily, over: false, bestAtStart: daily ? stats.dailyBest : stats.best,
  };
  displayScore = 0;
  fx.particles.length = fx.texts.length = fx.dying.length = fx.rings.length = fx.beams.length = 0;
  fx.pops.clear();
  refillTray(true);
  saveGame();
}

const idx = (x, y) => y * N + x;
function canPlace(grid, shape, gx, gy) {
  for (const [cx, cy] of shape.cells) {
    const x = gx + cx, y = gy + cy;
    if (x < 0 || y < 0 || x >= N || y >= N || grid[idx(x, y)] !== -1) return false;
  }
  return true;
}
function fitsAnywhere(grid, shape) {
  for (let y = 0; y <= N - shape.h; y++) for (let x = 0; x <= N - shape.w; x++) if (canPlace(grid, shape, x, y)) return true;
  return false;
}
// returns {rows, cols, prismaColors[]} for a hypothetical placement
function evaluatePlacement(grid, shape, gx, gy, color) {
  const g = grid.slice();
  for (const [cx, cy] of shape.cells) g[idx(gx + cx, gy + cy)] = color;
  return analyzeLines(g);
}
function analyzeLines(g) {
  const rows = [], cols = [], prisma = new Set(), prismaLines = [];
  for (let y = 0; y < N; y++) {
    let full = true, c0 = g[idx(0, y)], mono = true;
    for (let x = 0; x < N; x++) { const v = g[idx(x, y)]; if (v === -1) { full = false; break; } if (v !== c0) mono = false; }
    if (full) { rows.push(y); if (mono && c0 >= 0 && c0 < COLORS.length) { prisma.add(c0); prismaLines.push({ r: y, c: c0 }); } }
  }
  for (let x = 0; x < N; x++) {
    let full = true, c0 = g[idx(x, 0)], mono = true;
    for (let y = 0; y < N; y++) { const v = g[idx(x, y)]; if (v === -1) { full = false; break; } if (v !== c0) mono = false; }
    if (full) { cols.push(x); if (mono && c0 >= 0 && c0 < COLORS.length) { prisma.add(c0); prismaLines.push({ col: x, c: c0 }); } }
  }
  return { rows, cols, prisma: [...prisma], prismaLines, g };
}

// ---------------------------------------------------------------- piece generation ("fair random")
function difficulty() {
  const s = game ? game.score : 0;
  return Math.min(1, s / 6000);
}
function pickShape(excludeBig) {
  const d = difficulty();
  let total = 0;
  const ws = SHAPES.map(sh => {
    let w = sh.weight;
    if (sh.tier === 2) w *= 0.5 + d * 1.2;
    if (sh.tier === 0) w *= 1.25 - d * 0.6;
    if (excludeBig && sh.size > 4) w = 0;
    total += w; return w;
  });
  let r = rand() * total;
  for (let i = 0; i < SHAPES.length; i++) { r -= ws[i]; if (r <= 0) return SHAPES[i]; }
  return SHAPES[0];
}
// colour choice: mostly random but nudged towards colours that can still make a PRISMA line
function pickColor(grid) {
  if (rand() < 0.55) {
    const cand = [];
    const consider = (cells) => {
      let c0 = -1, cnt = 0;
      for (const v of cells) { if (v === -1) continue; if (v >= COLORS.length) return; if (c0 === -1) c0 = v; else if (v !== c0) return; cnt++; }
      if (c0 >= 0 && cnt >= 2) for (let k = 0; k < cnt; k++) cand.push(c0);
    };
    for (let y = 0; y < N; y++) consider(grid.slice(y * N, y * N + N));
    for (let x = 0; x < N; x++) { const col = []; for (let y = 0; y < N; y++) col.push(grid[idx(x, y)]); consider(col); }
    if (cand.length) return cand[Math.floor(rand() * cand.length)];
  }
  return Math.floor(rand() * COLORS.length);
}
// simulate if all pieces can be placed in some order (with clears)
function solvable(grid, pieces, depth = 0, budget = { n: 6000 }) {
  if (pieces.length === 0) return true;
  for (let i = 0; i < pieces.length; i++) {
    const sh = pieces[i];
    for (let y = 0; y <= N - sh.h; y++) for (let x = 0; x <= N - sh.w; x++) {
      if (--budget.n < 0) return true; // give up searching: assume ok
      if (!canPlace(grid, sh, x, y)) continue;
      const g = grid.slice();
      for (const [cx, cy] of sh.cells) g[idx(x + cx, y + cy)] = 0;
      const a = analyzeLines(g);
      for (const r of a.rows) for (let k = 0; k < N; k++) g[idx(k, r)] = -1;
      for (const c of a.cols) for (let k = 0; k < N; k++) g[idx(c, k)] = -1;
      const rest = pieces.slice(0, i).concat(pieces.slice(i + 1));
      if (solvable(g, rest, depth + 1, budget)) return true;
      if (depth === 0 && budget.n < 0) return true;
    }
  }
  return false;
}
function clearingShapeFor(grid) {
  // find a shape that completes at least one line somewhere – used as an occasional "gift"
  const order = SHAPES.slice().sort(() => rand() - 0.5);
  for (const sh of order) {
    for (let y = 0; y <= N - sh.h; y++) for (let x = 0; x <= N - sh.w; x++) {
      if (!canPlace(grid, sh, x, y)) continue;
      const a = evaluatePlacement(grid, sh, x, y, 0);
      if (a.rows.length + a.cols.length > 0) return sh;
    }
  }
  return null;
}
function refillTray(initial = false) {
  const grid = game.grid;
  const d = difficulty();
  const filled = grid.filter(v => v !== -1).length;
  const mustBeSolvable = rand() < (0.97 - d * 0.32);
  let pieces = null;
  for (let attempt = 0; attempt < 24; attempt++) {
    const set = [pickShape(initial && attempt < 20), pickShape(false), pickShape(false)];
    // gift: when the board is crowded, often hand out a piece that clears something
    if (!initial && filled > 18 && rand() < 0.45 - d * 0.2) {
      const gift = clearingShapeFor(grid);
      if (gift) set[Math.floor(rand() * 3)] = gift;
    }
    if (!mustBeSolvable || solvable(grid, set)) { pieces = set; break; }
  }
  if (!pieces) {
    pieces = [];
    for (let i = 0; i < 3; i++) { let s; let tries = 0; do { s = pickShape(true); } while (!fitsAnywhere(grid, s) && ++tries < 40); pieces.push(s); }
  }
  game.tray = pieces.map((sh, i) => ({ shape: sh, color: pickColor(grid), appear: time + i * 0.07 }));
  layoutTray();
}
function layoutTray() {
  if (!game) return;
  game.tray.forEach((p, i) => {
    if (!p) return;
    p.cx = L.trayX0 + L.slotW * (i + 0.5);
    p.cy = L.trayY + L.trayH * 0.42;
  });
}

// ---------------------------------------------------------------- placing
function place(slot, gx, gy) {
  const p = game.tray[slot];
  const sh = p.shape;
  for (const [cx, cy] of sh.cells) {
    const k = idx(gx + cx, gy + cy);
    game.grid[k] = p.color;
    fx.pops.set(k, time);
  }
  game.tray[slot] = null;
  game.moves++;
  let gained = sh.size;
  Audio.drop(); vibrate(8);

  const a = analyzeLines(game.grid);
  const nLines = a.rows.length + a.cols.length;
  const centerX = L.bx + 6 + (gx + sh.w / 2) * L.cell, centerY = L.by + 6 + (gy + sh.h / 2) * L.cell;

  if (nLines > 0) {
    game.combo++;
    game.sinceClear = 0;
    game.maxCombo = Math.max(game.maxCombo, game.combo);
    game.lines += nLines;
    stats.lines += nLines;

    const toClear = new Set();
    a.rows.forEach(r => { for (let x = 0; x < N; x++) toClear.add(idx(x, r)); });
    a.cols.forEach(c => { for (let y = 0; y < N; y++) toClear.add(idx(c, y)); });
    let prismaCells = 0;
    if (a.prisma.length) {
      game.prismas += a.prismaLines.length; stats.prismas += a.prismaLines.length;
      for (let k = 0; k < N * N; k++) if (a.prisma.includes(game.grid[k]) && !toClear.has(k)) { toClear.add(k); prismaCells++; }
    }
    // score: lines^2 style + combo multiplier + prisma bonus
    let lineScore = 10 * nLines * (nLines + 1) / 2 * 2;
    lineScore += prismaCells * 5 + a.prismaLines.length * 60;
    const mult = Math.min(game.combo, 20);
    gained += lineScore * mult;

    // animate removal as a wave from the placement point
    for (const k of toClear) {
      const x = k % N, y = (k / N) | 0;
      const px = L.bx + 6 + x * L.cell, py = L.by + 6 + y * L.cell;
      const dist = Math.hypot(px + L.cell / 2 - centerX, py + L.cell / 2 - centerY) / L.cell;
      const inLine = a.rows.includes(y) || a.cols.includes(x);
      fx.dying.push({ x: px, y: py, color: game.grid[k], t0: time + dist * 0.025 + (inLine ? 0 : 0.18), prisma: !inLine });
      game.grid[k] = -1;
    }
    const empty = game.grid.every(v => v === -1);
    if (empty) gained += 300 * Math.max(1, game.combo);

    // feedback
    fx.shake = Math.min(18, 4 + nLines * 3 + (a.prisma.length ? 8 : 0));
    Audio.clear(nLines, game.combo);
    vibrate(a.prisma.length ? [20, 40, 30, 40, 60] : 25 + nLines * 10);
    a.rows.forEach(r => fx.beams.push({ t0: time, row: r, color: lineColor(a, 'r', r) }));
    a.cols.forEach(c => fx.beams.push({ t0: time, col: c, color: lineColor(a, 'c', c) }));
    const word = T.words[Math.min(nLines + (game.combo > 4 ? 1 : 0), 5)];
    if (a.prisma.length) {
      setTimeout(() => Audio.prisma(), 120);
      fx.flash = 1; fx.flashColor = COLORS[a.prisma[0]].base;
      addText(T.prisma, W / 2, L.by + L.bs * 0.42, { size: 64, rainbow: true, life: 1.6 });
      fx.rings.push({ x: centerX, y: centerY, t0: time, color: COLORS[a.prisma[0]].base });
    } else if (nLines >= 2 || game.combo >= 3) {
      addText(word, W / 2, L.by + L.bs * 0.42, { size: 46 + nLines * 4, color: '#fff', stroke: COLORS[p.color].dark, life: 1.2 });
    }
    if (game.combo >= 2) addText(T.combo + ' ' + game.combo, W / 2, L.by + L.bs * 0.42 + (a.prisma.length || nLines >= 2 || game.combo >= 3 ? 64 : 0), { size: 34, color: '#ffd60a', stroke: '#7a3b00', life: 1.1, delay: 0.08 });
    if (empty) {
      setTimeout(() => Audio.perfect(), 350);
      addText(T.clear, W / 2, L.by + L.bs * 0.6, { size: 48, rainbow: true, life: 1.8, delay: 0.3 });
      fx.flash = 1; fx.flashColor = '#ffffff';
    }
  } else {
    game.sinceClear++;
    if (game.sinceClear >= 3 && game.combo > 0) {
      game.combo = 0;
    }
  }
  game.score += gained;
  if (gained > sh.size) addText('+' + gained, centerX, centerY - L.cell * 0.4, { size: 26, color: '#fff', stroke: 'rgba(0,0,0,.5)', life: 0.9, rise: 60 });

  if (game.tray.every(t => !t)) refillTray();
  saveGame();
  checkOver();
}
function lineColor(a, kind, i) {
  const pl = a.prismaLines.find(p => (kind === 'r' ? p.r === i : p.col === i));
  return pl ? COLORS[pl.c].base : '#ffffff';
}
function checkOver() {
  const any = game.tray.some(p => p && fitsAnywhere(game.grid, p.shape));
  if (!any) {
    game.over = true;
    state = 'dying';
    Audio.over(); vibrate([60, 60, 120]);
    // grey out board one by one
    const cells = [];
    for (let k = 0; k < N * N; k++) if (game.grid[k] !== -1) cells.push(k);
    cells.sort((a, b) => (b / N | 0) - (a / N | 0) || (a % N) - (b % N));
    game.greyOrder = new Map(cells.map((k, i) => [k, time + i * 0.012]));
    if (!window.__sim) setTimeout(showGameOver, 1100 + cells.length * 6);
  }
}

// ---------------------------------------------------------------- effects
function addText(str, x, y, o = {}) {
  fx.texts.push(Object.assign({ str, x, y, t0: time + (o.delay || 0), life: 1, size: 40, color: '#fff', stroke: '#000', rise: 40 }, o));
}
function burst(x, y, color, n = 7, speed = 260, big = false) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, v = speed * (0.35 + Math.random() * 0.8);
    fx.particles.push({
      x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 160, life: 0.6 + Math.random() * 0.5, t: 0,
      size: (big ? 0.34 : 0.22) * L.cell * (0.5 + Math.random() * 0.7), color, rot: Math.random() * 6, vr: (Math.random() - 0.5) * 12,
    });
  }
}
function confetti() {
  for (let i = 0; i < 120; i++) {
    const c = COLORS[i % COLORS.length];
    fx.particles.push({ x: Math.random() * W, y: -20 - Math.random() * H * 0.4, vx: (Math.random() - 0.5) * 120, vy: 100 + Math.random() * 250, life: 3 + Math.random(), t: 0, size: 6 + Math.random() * 8, color: c, rot: Math.random() * 6, vr: (Math.random() - 0.5) * 10, flat: true, grav: 180 });
  }
}

// ---------------------------------------------------------------- input
function slotAt(x, y) {
  if (y < L.trayY - 10 || y > H) return -1;
  const i = Math.floor((x - L.trayX0) / L.slotW);
  if (i < 0 || i > 2) return -1;
  return game.tray[i] ? i : -1;
}
function dragOffsetY() { return L.cell * 2.0; }
function updateDragTarget() {
  const p = game.tray[drag.slot];
  const sh = p.shape;
  const s = L.cell;
  const left = drag.x - (sh.w * s) / 2;
  const top = drag.y - dragOffsetY() - (sh.h * s) / 2;
  const gx = Math.round((left - L.bx - 6) / s), gy = Math.round((top - L.by - 6) / s);
  drag.left = left; drag.top = top;
  if (canPlace(game.grid, sh, gx, gy)) {
    if (drag.gx !== gx || drag.gy !== gy) {
      drag.gx = gx; drag.gy = gy; drag.valid = true;
      drag.preview = evaluatePlacement(game.grid, sh, gx, gy, p.color);
    }
  } else { drag.valid = false; drag.gx = drag.gy = -99; drag.preview = null; }
}
cvs.addEventListener('pointerdown', e => {
  Audio.unlock();
  if (state !== 'play' || drag) return;
  const i = slotAt(e.clientX, e.clientY);
  if (i < 0) return;
  cvs.setPointerCapture && cvs.setPointerCapture(e.pointerId);
  const p = game.tray[i];
  drag = { slot: i, id: e.pointerId, x: e.clientX, y: e.clientY, scale: L.trayScale, gx: -99, gy: -99, valid: false, sx: p.cx, sy: p.cy, t0: time };
  Audio.pick(); vibrate(5);
  updateDragTarget();
});
cvs.addEventListener('pointermove', e => {
  if (!drag || e.pointerId !== drag.id) return;
  drag.x = e.clientX; drag.y = e.clientY;
  updateDragTarget();
});
function endDrag(e) {
  if (!drag || (e && e.pointerId !== drag.id)) return;
  const d = drag; drag = null;
  if (d.valid && state === 'play') place(d.slot, d.gx, d.gy);
  else {
    const p = game.tray[d.slot];
    if (p) { p.returning = { x: d.left + p.shape.w * L.cell / 2, y: d.top + p.shape.h * L.cell / 2, t0: time }; }
    if (d.y < L.trayY - 20) Audio.bad();
  }
}
cvs.addEventListener('pointerup', endDrag);
cvs.addEventListener('pointercancel', endDrag);

// ---------------------------------------------------------------- render
const bgStars = Array.from({ length: 40 }, () => ({ x: Math.random(), y: Math.random(), r: Math.random() * 1.8 + 0.4, s: Math.random() * 0.5 + 0.2, p: Math.random() * 6 }));
function drawBackground() {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#2a1d6e'); g.addColorStop(0.55, '#1d1552'); g.addColorStop(1, '#130d38');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  for (const s of bgStars) {
    const a = 0.25 + 0.25 * Math.sin(time * s.s * 3 + s.p);
    ctx.fillStyle = `rgba(255,255,255,${a})`;
    ctx.beginPath(); ctx.arc(s.x * W, ((s.y + time * s.s * 0.01) % 1) * H, s.r, 0, Math.PI * 2); ctx.fill();
  }
}
function roundRect(x, y, w, h, r) { ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x, y, w, h, r) : ctx.rect(x, y, w, h); }

function drawBoard() {
  const { bx, by, bs, cell } = L;
  // panel
  roundRect(bx - 4, by - 4, bs + 8, bs + 8, 20); ctx.fillStyle = 'rgba(0,0,0,.28)'; ctx.fill();
  roundRect(bx, by, bs, bs, 16); ctx.fillStyle = '#16103f'; ctx.fill();
  ctx.strokeStyle = 'rgba(140,120,255,.35)'; ctx.lineWidth = 2; ctx.stroke();
  // empty cells
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    roundRect(bx + 6 + x * cell + 2, by + 6 + y * cell + 2, cell - 4, cell - 4, cell * 0.18);
    ctx.fillStyle = (x + y) % 2 ? 'rgba(255,255,255,.045)' : 'rgba(255,255,255,.065)'; ctx.fill();
  }
  // preview highlight of lines to be cleared
  const pv = drag && drag.valid && drag.preview;
  const p = drag && game.tray[drag.slot];
  const hl = new Set();
  let prismaSet = null;
  if (pv && (pv.rows.length || pv.cols.length)) {
    pv.rows.forEach(r => { for (let x = 0; x < N; x++) hl.add(idx(x, r)); });
    pv.cols.forEach(c => { for (let y = 0; y < N; y++) hl.add(idx(c, y)); });
    if (pv.prisma.length) prismaSet = new Set(pv.prisma);
  }
  // blocks
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const k = idx(x, y), v = game.grid[k];
    if (v === -1) continue;
    let col = COLORS[v] || STONE;
    const px = bx + 6 + x * cell, py = by + 6 + y * cell;
    let scale = 1;
    const pt = fx.pops.get(k);
    if (pt !== undefined) {
      const t = time - pt;
      if (t < 0.25) scale = 1 + Math.sin(t / 0.25 * Math.PI) * 0.12; else fx.pops.delete(k);
    }
    if (game.greyOrder && game.greyOrder.has(k) && time >= game.greyOrder.get(k)) col = GREY;
    if (hl.has(k)) col = COLORS[p.color];
    if (prismaSet && prismaSet.has(v) && !hl.has(k)) {
      scale = 1 + Math.sin(time * 14 + x + y) * 0.06;
    }
    drawBlock(col, px, py, cell, 1, scale);
    if (prismaSet && (hl.has(k) || prismaSet.has(v))) {
      ctx.globalAlpha = 0.35 + 0.25 * Math.sin(time * 10 + x * 0.7 + y * 0.7);
      roundRect(px + 2, py + 2, cell - 4, cell - 4, cell * 0.2);
      ctx.fillStyle = '#fff'; ctx.fill(); ctx.globalAlpha = 1;
    }
  }
  // ghost
  if (drag && drag.valid) {
    for (const [cx, cy] of p.shape.cells) {
      const px = bx + 6 + (drag.gx + cx) * cell, py = by + 6 + (drag.gy + cy) * cell;
      drawBlock(COLORS[p.color], px, py, cell, 0.38);
    }
  }
}
function drawDying() {
  const cell = L.cell;
  for (let i = fx.dying.length - 1; i >= 0; i--) {
    const d = fx.dying[i];
    const t = time - d.t0;
    if (t < 0) { drawBlock(COLORS[d.color] || STONE, d.x, d.y, cell); continue; }
    if (!d.burst) {
      d.burst = true;
      burst(d.x + cell / 2, d.y + cell / 2, COLORS[d.color] || STONE, d.prisma ? 9 : 6, d.prisma ? 340 : 260, d.prisma);
      if (Math.random() < 0.3) Audio.pop(i);
    }
    const dur = 0.22;
    if (t > dur) { fx.dying.splice(i, 1); continue; }
    const k = t / dur;
    const sc = k < 0.3 ? 1 + k * 0.8 : (1.24 * (1 - (k - 0.3) / 0.7));
    ctx.globalCompositeOperation = 'lighter';
    drawBlock(COLORS[d.color] || STONE, d.x, d.y, cell, 1 - k * 0.5, sc);
    ctx.globalCompositeOperation = 'source-over';
  }
}
function drawBeams() {
  for (let i = fx.beams.length - 1; i >= 0; i--) {
    const b = fx.beams[i], t = time - b.t0, dur = 0.45;
    if (t > dur) { fx.beams.splice(i, 1); continue; }
    const k = t / dur;
    ctx.globalAlpha = (1 - k) * 0.7;
    ctx.fillStyle = b.color;
    const th = L.cell * (1 - k) * 1.1;
    if (b.row !== undefined) ctx.fillRect(L.bx - 20 * k * 4, L.by + 6 + (b.row + 0.5) * L.cell - th / 2, L.bs + 40 * k * 4, th);
    else ctx.fillRect(L.bx + 6 + (b.col + 0.5) * L.cell - th / 2, L.by - 20 * k * 4, th, L.bs + 40 * k * 4);
    ctx.globalAlpha = 1;
  }
  for (let i = fx.rings.length - 1; i >= 0; i--) {
    const r = fx.rings[i], t = time - r.t0, dur = 0.8;
    if (t > dur) { fx.rings.splice(i, 1); continue; }
    const k = t / dur;
    ctx.strokeStyle = r.color; ctx.globalAlpha = 1 - k; ctx.lineWidth = 14 * (1 - k) + 2;
    ctx.beginPath(); ctx.arc(r.x, r.y, k * Math.max(W, H) * 0.8, 0, Math.PI * 2); ctx.stroke();
    ctx.globalAlpha = 1;
  }
}
function drawPiece(p, cx, cy, scale, alpha = 1) {
  const s = L.cell * scale;
  const sh = p.shape;
  const x0 = cx - (sh.w * s) / 2, y0 = cy - (sh.h * s) / 2;
  for (const [x, y] of sh.cells) drawBlock(COLORS[p.color], x0 + x * s, y0 + y * s, s, alpha);
}
function drawTray() {
  game.tray.forEach((p, i) => {
    if (!p) return;
    if (drag && drag.slot === i) return;
    const fits = state !== 'play' || fitsAnywhere(game.grid, p.shape);
    let cx = p.cx, cy = p.cy, sc = L.trayScale;
    const at = time - p.appear;
    if (at < 0) return;
    if (at < 0.35) { const k = at / 0.35; sc *= easeOutBack(k); }
    if (p.returning) {
      const t = (time - p.returning.t0) / 0.18;
      if (t >= 1) p.returning = null;
      else { const e = 1 - Math.pow(1 - t, 3); cx = p.returning.x + (p.cx - p.returning.x) * e; cy = p.returning.y + (p.cy - p.returning.y) * e; sc = 1 + (L.trayScale - 1) * e; }
    }
    drawPiece(p, cx, cy, sc, fits ? 1 : 0.32);
  });
  if (drag) {
    const p = game.tray[drag.slot];
    const k = Math.min(1, (time - drag.t0) / 0.12);
    const sc = L.trayScale + (1 - L.trayScale) * k;
    const s = L.cell;
    const cx = drag.left + (p.shape.w * s) / 2, cy = drag.top + (p.shape.h * s) / 2;
    const ix = drag.x + (cx - drag.x) * k, iy = drag.y + (cy - drag.y) * k;
    ctx.save(); ctx.shadowColor = 'rgba(0,0,0,.45)'; ctx.shadowBlur = 18; ctx.shadowOffsetY = 10;
    drawPiece(p, ix, iy, sc * 1.0);
    ctx.restore();
  }
}
function easeOutBack(k) { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(k - 1, 3) + c1 * Math.pow(k - 1, 2); }

function drawParticles(dt) {
  for (let i = fx.particles.length - 1; i >= 0; i--) {
    const p = fx.particles[i];
    p.t += dt;
    if (p.t > p.life) { fx.particles.splice(i, 1); continue; }
    p.vy += (p.grav || 900) * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt;
    const k = 1 - p.t / p.life;
    if (p.flat) {
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.fillStyle = p.color.base; ctx.globalAlpha = Math.min(1, k * 2);
      ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2); ctx.restore(); ctx.globalAlpha = 1;
    } else drawBlock(p.color, p.x - p.size / 2, p.y - p.size / 2, p.size, Math.min(1, k * 1.6), 1, p.rot);
  }
}
function drawTexts() {
  for (let i = fx.texts.length - 1; i >= 0; i--) {
    const t = fx.texts[i];
    const a = time - t.t0;
    if (a < 0) continue;
    if (a > t.life) { fx.texts.splice(i, 1); continue; }
    const k = a / t.life;
    const sc = a < 0.18 ? easeOutBack(a / 0.18) : 1;
    const alpha = k > 0.7 ? 1 - (k - 0.7) / 0.3 : 1;
    const y = t.y - t.rise * k;
    ctx.save(); ctx.translate(t.x, y); ctx.scale(sc, sc);
    ctx.globalAlpha = alpha;
    ctx.font = `900 ${t.size}px Nunito, system-ui, sans-serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    ctx.lineWidth = t.size * 0.16; ctx.strokeStyle = t.rainbow ? '#2a0a5a' : t.stroke; ctx.strokeText(t.str, 0, 0);
    if (t.rainbow) {
      const w = ctx.measureText(t.str).width;
      const g = ctx.createLinearGradient(-w / 2, 0, w / 2, 0);
      COLORS.forEach((c, j) => g.addColorStop(((j / COLORS.length) + time * 0.6) % 1, c.light));
      ctx.fillStyle = g;
    } else ctx.fillStyle = t.color;
    ctx.fillText(t.str, 0, 0);
    ctx.restore();
  }
}
function drawHud() {
  const best = Math.max(game.bestAtStart, game.score);
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.font = '800 20px Nunito, system-ui, sans-serif';
  ctx.fillStyle = '#ffd60a';
  ctx.fillText('👑 ' + best, 16, L.scoreY * 0.45 + 6);
  if (game.daily) { ctx.fillStyle = '#9fb4ff'; ctx.font = '800 14px Nunito, system-ui, sans-serif'; ctx.fillText(T.dailyTitle, 16, L.scoreY * 0.45 + 30); }
  // score
  displayScore += (game.score - displayScore) * 0.18;
  if (Math.abs(game.score - displayScore) < 0.5) displayScore = game.score;
  const pulse = 1 + Math.min(0.25, (game.score - displayScore) / 400);
  ctx.save(); ctx.translate(W / 2, L.scoreY); ctx.scale(pulse, pulse);
  ctx.textAlign = 'center';
  ctx.font = '900 48px Nunito, system-ui, sans-serif';
  ctx.lineWidth = 8; ctx.strokeStyle = 'rgba(0,0,0,.25)'; ctx.lineJoin = 'round';
  const str = String(Math.round(displayScore));
  ctx.strokeText(str, 0, 0);
  ctx.fillStyle = game.score > game.bestAtStart && game.bestAtStart > 0 ? '#ffd60a' : '#fff';
  ctx.fillText(str, 0, 0);
  ctx.restore();
  // combo meter
  if (game.combo >= 1) {
    const left = 3 - game.sinceClear;
    ctx.textAlign = 'center';
    ctx.font = '900 16px Nunito, system-ui, sans-serif';
    const y = L.by - 16;
    const label = '🔥 ' + T.combo + ' x' + game.combo;
    ctx.fillStyle = '#ffb347'; ctx.fillText(label, W / 2, y);
    for (let i = 0; i < 3; i++) {
      ctx.fillStyle = i < left ? '#ff7a1a' : 'rgba(255,255,255,.18)';
      ctx.beginPath(); ctx.arc(W / 2 + 72 + i * 12, y, 4, 0, Math.PI * 2); ctx.fill();
    }
  }
}

// ---------------------------------------------------------------- main loop
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now; time += dt;
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  drawBackground();
  if (game) {
    ctx.save();
    if (fx.shake > 0.2) { ctx.translate((Math.random() - 0.5) * fx.shake, (Math.random() - 0.5) * fx.shake); fx.shake *= Math.pow(0.0015, dt); } else fx.shake = 0;
    drawBoard();
    drawBeams();
    drawDying();
    drawTray();
    drawParticles(dt);
    ctx.restore();
    drawHud();
    drawTexts();
    if (fx.flash > 0) {
      ctx.globalAlpha = fx.flash * 0.35; ctx.fillStyle = fx.flashColor; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1;
      fx.flash = Math.max(0, fx.flash - dt * 2.5);
    }
  }
  requestAnimationFrame(frame);
}

// ---------------------------------------------------------------- persistence
function saveGame() {
  if (!game || game.over) { store.del(game && game.daily ? 'daily_save' : 'save'); return; }
  const data = { grid: game.grid, tray: game.tray.map(p => p && { s: p.shape.id, c: p.color }), score: game.score, combo: game.combo, sinceClear: game.sinceClear, moves: game.moves, lines: game.lines, prismas: game.prismas, maxCombo: game.maxCombo, revived: game.revived, day: todayKey() };
  store.set(game.daily ? 'daily_save' : 'save', data);
}
function loadGame(daily) {
  const d = store.get(daily ? 'daily_save' : 'save', null);
  if (!d || !d.grid || d.grid.length !== N * N) return false;
  if (daily && d.day !== todayKey()) return false;
  rand = daily ? mulberry32(hashStr('prisma-' + todayKey() + '-' + d.moves)) : Math.random;
  game = { grid: d.grid, tray: d.tray.map(t => t && SHAPES[t.s] ? { shape: SHAPES[t.s], color: t.c, appear: 0 } : null), score: d.score, combo: d.combo, sinceClear: d.sinceClear, moves: d.moves, lines: d.lines, prismas: d.prismas, maxCombo: d.maxCombo, revived: d.revived, daily, over: false, bestAtStart: daily ? stats.dailyBest : stats.best };
  if (game.tray.every(t => !t)) refillTray();
  displayScore = game.score;
  layoutTray();
  return true;
}

// ---------------------------------------------------------------- screens
const $ = id => document.getElementById(id);
function show(id) { document.querySelectorAll('.screen').forEach(s => s.classList.toggle('visible', s.id === id)); $('hud-buttons').style.display = id ? 'none' : ''; }
function toast(msg) { const t = $('toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('show'), 1600); }

function buildLogo() {
  const el = $('logo'); el.innerHTML = '';
  [...'PRISMA'].forEach((ch, i) => {
    const s = document.createElement('span'); s.textContent = ch;
    s.style.background = `linear-gradient(180deg, ${COLORS[i].light}, ${COLORS[i].base})`;
    s.style.animationDelay = (i * 0.12) + 's';
    el.appendChild(s);
  });
}
function updateStreak() {
  const today = todayKey();
  if (stats.lastDay === today) return;
  const y = new Date(); y.setDate(y.getDate() - 1);
  const yk = y.getFullYear() + '-' + (y.getMonth() + 1) + '-' + y.getDate();
  stats.streak = stats.lastDay === yk ? stats.streak + 1 : 1;
  stats.lastDay = today; saveStats();
}
function refreshStart() {
  $('start-best').textContent = stats.best;
  $('start-streak').textContent = stats.streak > 0 ? '🔥 ' + stats.streak + ' ' + T.streak : '';
  $('daily-info').textContent = stats.dailyDay === todayKey() ? T.dailyDone + ' ' + stats.dailyBest : T.dailyNew;
}
function goMenu() { state = 'menu'; refreshStart(); show('screen-start'); }
function startGame(daily) {
  Audio.unlock(); Audio.click();
  updateStreak();
  if (daily && stats.dailyDay !== todayKey()) { stats.dailyDay = todayKey(); stats.dailyBest = 0; saveStats(); }
  if (!loadGame(daily)) newGame(daily);
  state = 'play'; show(null);
  if (!stats.tutorial) { stats.tutorial = true; saveStats(); show('screen-howto'); state = 'pause'; }
}
function showGameOver() {
  if (!game) return;
  state = 'over';
  stats.games++;
  const isDaily = game.daily;
  const prevBest = isDaily ? stats.dailyBest : stats.best;
  const newBest = game.score > prevBest;
  if (isDaily) stats.dailyBest = Math.max(stats.dailyBest, game.score); else stats.best = Math.max(stats.best, game.score);
  saveStats();
  store.del(isDaily ? 'daily_save' : 'save');
  $('over-title').textContent = newBest && game.score > 0 ? T.newBest : T.gameover;
  $('over-title').classList.toggle('newbest', newBest && game.score > 0);
  $('over-score').textContent = game.score;
  $('over-best').textContent = isDaily ? stats.dailyBest : stats.best;
  $('over-stats').innerHTML = `<div><b>${game.lines}</b>${T.lines}</div><div><b>${game.prismas}</b>${T.prismas}</div><div><b>x${game.maxCombo}</b>${T.maxCombo}</div>`;
  const rv = $('btn-revive');
  rv.style.display = game.revived ? 'none' : '';
  rv.classList.add('pulse');
  show('screen-over');
  if (newBest && game.score > 0) { confetti(); setTimeout(() => Audio.record(), 200); }
}
function revive() {
  if (!game || game.revived) return;
  game.revived = true; game.over = false; game.greyOrder = null;
  // three small pieces that definitely fit
  const small = SHAPES.filter(s => s.size <= 3);
  game.tray = [0, 1, 2].map(i => {
    const fit = small.filter(s => fitsAnywhere(game.grid, s));
    const sh = fit.length ? fit[Math.floor(Math.random() * fit.length)] : SHAPES[0];
    return { shape: sh, color: pickColor(game.grid), appear: time + i * 0.1 };
  });
  // and blast the most crowded row so the player can breathe
  let bestRow = -1, bestCnt = -1;
  for (let y = 0; y < N; y++) { let c = 0; for (let x = 0; x < N; x++) if (game.grid[idx(x, y)] !== -1) c++; if (c > bestCnt) { bestCnt = c; bestRow = y; } }
  let bestCol = -1; bestCnt = -1;
  for (let x = 0; x < N; x++) { let c = 0; for (let y = 0; y < N; y++) if (game.grid[idx(x, y)] !== -1) c++; if (c > bestCnt) { bestCnt = c; bestCol = x; } }
  for (let k = 0; k < N * N; k++) {
    const x = k % N, y = (k / N) | 0;
    if ((y === bestRow || x === bestCol) && game.grid[k] !== -1) {
      fx.dying.push({ x: L.bx + 6 + x * L.cell, y: L.by + 6 + y * L.cell, color: game.grid[k], t0: time + 0.3 + Math.abs(x - bestCol) * 0.03 + Math.abs(y - bestRow) * 0.03 });
      game.grid[k] = -1;
    }
  }
  stats.games--; saveStats();
  layoutTray();
  state = 'play'; show(null);
  Audio.prisma(); fx.shake = 10;
  saveGame();
}

$('btn-play').onclick = () => startGame(false);
$('btn-daily').onclick = () => startGame(true);
$('btn-pause').onclick = () => { if (state === 'play') { Audio.click(); state = 'pause'; refreshToggles(); show('screen-pause'); } };
$('btn-resume').onclick = () => { Audio.click(); state = 'play'; show(null); };
$('btn-restart').onclick = () => { Audio.click(); const d = game && game.daily; store.del(d ? 'daily_save' : 'save'); newGame(d); state = 'play'; show(null); };
$('btn-home').onclick = () => { Audio.click(); goMenu(); };
$('btn-home2').onclick = () => { Audio.click(); goMenu(); };
$('btn-again').onclick = () => { const d = game && game.daily; newGame(d); state = 'play'; show(null); Audio.click(); };
$('btn-revive').onclick = () => revive();
$('btn-howto').onclick = () => { Audio.click(); show('screen-howto'); };
$('btn-howto-ok').onclick = () => { Audio.click(); if (game && state === 'pause') { state = 'play'; show(null); } else goMenu(); };
function refreshToggles() {
  $('tg-sound').textContent = T.sound; $('tg-sound').classList.toggle('off', !settings.sound);
  $('tg-vibe').textContent = T.vibe; $('tg-vibe').classList.toggle('off', !settings.vibe);
}
$('tg-sound').onclick = () => { settings.sound = !settings.sound; store.set('settings', settings); refreshToggles(); Audio.click(); };
$('tg-vibe').onclick = () => { settings.vibe = !settings.vibe; store.set('settings', settings); refreshToggles(); vibrate(20); };
document.addEventListener('visibilitychange', () => { if (document.hidden && state === 'play') { state = 'pause'; refreshToggles(); show('screen-pause'); } });

window.addEventListener('resize', resize);
resize();
buildLogo();
refreshStart();
show('screen-start');
requestAnimationFrame(frame);

if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}

// test hooks
window.__prisma = { get game() { return game; }, SHAPES, COLORS, place, canPlace, analyzeLines, refillTray, get state() { return state; }, set state(v) { state = v; }, startGame, newGame, L, solvable, fx };
})();
