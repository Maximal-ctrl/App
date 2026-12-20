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
const WILD = 7;
const RAINBOW = { base: '#ffffff', light: '#ffffff', dark: '#8a5cf5', glow: 'rgba(255,255,255,', rainbow: true };
const colorOf = v => v === WILD ? RAINBOW : (COLORS[v] || STONE);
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
    h3: 'Ist die ganze Reihe EINE Farbe, gibt\'s PRISMA: alle Blöcke dieser Farbe auf dem Feld platzen mit! ★-Regenbogenblöcke zählen als jede Farbe.',
    h4: 'Räume Zug um Zug ab, um deine Combo hochzutreiben. Nach 3 Zügen ohne Abräumen ist sie weg.',
    sound: '🔊 Ton', music: '🎵 Musik', symbols: '🔷 Farbsymbole', vibe: '📳 Vibration', newBest: 'NEUER REKORD!', score: 'Punkte',
    lines: 'Reihen', prismas: 'Prismas', maxCombo: 'Max Combo', streak: 'Tage in Folge', streak1: 'Tag in Folge',
    newIn: 'neu in %', dailyDone: 'Heute gespielt · Bestwert', dailyNew: 'Neues Puzzle heute!',
    words: ['', 'Gut!', 'Super!', 'Wahnsinn!', 'Unglaublich!', 'GÖTTLICH!'],
    prisma: 'PRISMA!', prismaMulti: 'DOPPEL-PRISMA!', prismaC: ['ROTES PRISMA!', 'ORANGES PRISMA!', 'GELBES PRISMA!', 'GRÜNES PRISMA!', 'BLAUES PRISMA!', 'LILA PRISMA!'], perfect: 'PERFEKT!', combo: 'Combo', dailyTitle: 'Tages-Challenge',
    share: 'Teilen', shareText: 'Ich habe % Punkte in PRISMA geschafft! Schaffst du mehr? 🌈', shareLevel: 'Ich hänge in PRISMA bei Level % fest. Schaffst du es? 🌈', copied: 'Link kopiert!', noSpace: 'Kein Platz!', themes: 'Hintergründe', shuffleOver: '🔄 Neu mischen', hammerTip: 'Tippe auf einen Block, um ihn zu zerschlagen', tips: { wild: 'Der ★-Block ist ein Joker – er zählt als jede Farbe!', prisma: 'Tipp: Fülle eine Reihe nur mit EINER Farbe!', gems: 'Diamanten sammelst du, wenn ihre Reihe explodiert.', stone: 'Graue Steine verschwinden nur, wenn ihre Reihe voll ist.' }, achievements: 'Erfolge', dayBonus: 'Tag % in Folge!', chest: 'Kapitel-Truhe', chapter: 'Kapitel', missions: 'Aufgaben', skins: 'Skins', ok2: 'Fertig', missionSub: 'Jeden Tag neu · +60 🪙 pro Aufgabe',
    mDone: 'Aufgabe erledigt!', allDone: 'Alle Aufgaben! +100 🪙', equip: 'Benutzen', equipped: 'Aktiv', notEnough: 'Nicht genug Münzen',
    m: { lines: 'Räume % Reihen ab', prisma: 'Schaffe % PRISMA', combo: 'Erreiche Combo x%', score: '% Punkte in einer Runde', games: 'Spiele % Runden', gems: 'Sammle % 💎', levels: 'Schaffe % Level', big: '% mal 2+ Reihen auf einmal' },
    level: 'Level', levelDone: 'GESCHAFFT!', levelFail: 'Level gescheitert', almost: 'Es fehlten nur noch %!', pointsWord: 'Punkte',
    goalGems: 'Sammle % 💎', goalScore: 'Erreiche % Punkte', goalPrisma: 'Schaffe % PRISMA', next: 'WEITER', endless: 'ENDLOS',
    saved: 'Spielstand gespeichert', missBy: 'Nur noch % Punkte bis zum Rekord!', clear: 'FELD LEER!',
  },
  en: {
    tagline: 'Drag blocks onto the grid. Full lines explode. One colour = PRISMA!',
    play: 'PLAY', daily: 'DAILY CHALLENGE', howto: 'How to play', paused: 'Paused', resume: 'Resume',
    restart: 'Restart', home: 'Main menu', gameover: 'No space left!', revive: 'RESCUE',
    reviveSub: '3 blocks that fit', again: 'PLAY AGAIN', ok: 'Let\'s go!',
    h1: 'Drag the blocks below onto the 8×8 grid.',
    h2: 'Fill a whole row or column – it explodes.',
    h3: 'If the whole line is ONE colour you get a PRISMA: every block of that colour on the board pops too! ★ rainbow blocks count as any colour.',
    h4: 'Clear on consecutive moves to build your combo. 3 moves without a clear and it\'s gone.',
    sound: '🔊 Sound', music: '🎵 Music', symbols: '🔷 Colour symbols', vibe: '📳 Vibration', newBest: 'NEW BEST!', score: 'Score',
    lines: 'Lines', prismas: 'Prismas', maxCombo: 'Max combo', streak: 'day streak', streak1: 'day streak',
    newIn: 'new in %', dailyDone: 'Played today · best', dailyNew: 'New puzzle today!',
    words: ['', 'Good!', 'Great!', 'Amazing!', 'Incredible!', 'GODLIKE!'],
    prisma: 'PRISMA!', prismaMulti: 'DOUBLE PRISMA!', prismaC: ['RED PRISMA!', 'ORANGE PRISMA!', 'YELLOW PRISMA!', 'GREEN PRISMA!', 'BLUE PRISMA!', 'PURPLE PRISMA!'], perfect: 'PERFECT!', combo: 'Combo', dailyTitle: 'Daily challenge',
    share: 'Share', shareText: 'I scored % points in PRISMA! Can you beat me? 🌈', shareLevel: 'I\'m stuck on level % in PRISMA. Can you beat it? 🌈', copied: 'Link copied!', noSpace: 'No space!', themes: 'Backgrounds', shuffleOver: '🔄 New pieces', hammerTip: 'Tap a block to smash it', tips: { wild: 'The ★ block is a joker – it counts as any colour!', prisma: 'Tip: fill a line with ONE colour only!', gems: 'Gems are collected when their line explodes.', stone: 'Grey stones only vanish when their line is full.' }, achievements: 'Achievements', dayBonus: 'Day % streak!', chest: 'Chapter chest', chapter: 'Chapter', missions: 'Missions', skins: 'Skins', ok2: 'Done', missionSub: 'New every day · +60 🪙 each',
    mDone: 'Mission complete!', allDone: 'All missions! +100 🪙', equip: 'Use', equipped: 'Active', notEnough: 'Not enough coins',
    m: { lines: 'Clear % lines', prisma: 'Make % PRISMA', combo: 'Reach combo x%', score: 'Score % in one game', games: 'Play % games', gems: 'Collect % 💎', levels: 'Beat % levels', big: 'Clear 2+ lines at once % times' },
    level: 'Level', levelDone: 'COMPLETE!', levelFail: 'Level failed', almost: 'Only % to go!', pointsWord: 'points',
    goalGems: 'Collect % 💎', goalScore: 'Reach % points', goalPrisma: 'Make % PRISMA', next: 'NEXT', endless: 'ENDLESS',
    saved: 'Game saved', missBy: 'Only % points short of your best!', clear: 'BOARD CLEAR!',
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
const settings = Object.assign({ sound: true, music: true, vibe: true, symbols: false, skin: 'jelly' }, store.get('settings', {}));
const stats = Object.assign({ themes: ['night'], boosters: { hammer: 2, shuffle: 2 }, coins: 0, skins: ['jelly'], missions: null, level: 1, levelBest: {}, best: 0, games: 0, lines: 0, prismas: 0, lastDay: '', streak: 0, dailyDay: '', dailyBest: 0, tutorial: false }, store.get('stats', {}));
function saveStats() { store.set('stats', stats); }

// ---------------------------------------------------------------- missions & coins
const MISSION_POOL = [
  ['lines', [15, 25, 40]], ['prisma', [1, 2, 3]], ['combo', [4, 6, 8], true], ['score', [1000, 2000, 3500], true],
  ['games', [2, 3, 5]], ['gems', [10, 20, 30]], ['levels', [1, 2, 3]], ['big', [2, 4, 6]],
];
function ensureMissions() {
  const day = todayKey();
  if (stats.missions && stats.missions.day === day) return;
  const r = mulberry32(hashStr('missions-' + day));
  const pool = MISSION_POOL.slice().sort(() => r() - 0.5).slice(0, 3);
  stats.missions = { day, bonus: false, list: pool.map(([id, ns, max]) => ({ id, n: ns[Math.floor(r() * ns.length)], have: 0, max: !!max, done: false })) };
  saveStats();
}
function track(id, v) {
  ensureMissions();
  let changed = false;
  for (const m of stats.missions.list) {
    if (m.id !== id || m.done) continue;
    m.have = m.max ? Math.max(m.have, v) : m.have + v;
    changed = true;
    if (m.have >= m.n) {
      m.have = m.n; m.done = true; stats.coins += 60;
      setTimeout(() => { toast('🎯 ' + T.mDone + ' +60 🪙'); Audio.record(); }, 600);
    }
  }
  if (changed && !stats.missions.bonus && stats.missions.list.every(m => m.done)) {
    stats.missions.bonus = true; stats.coins += 100;
    setTimeout(() => toast('🏆 ' + T.allDone), 2400);
  }
  if (changed) saveStats();
}
// achievements: [id, de, en, reward, progress()]
const ACH = [
  ['prisma1', 'Erstes PRISMA', 'First PRISMA', 50, () => [stats.prismas, 1]],
  ['prisma25', '25 PRISMA', '25 PRISMA', 200, () => [stats.prismas, 25]],
  ['combo5', 'Combo x5', 'Combo x5', 50, () => [stats.maxCombo || 0, 5]],
  ['combo10', 'Combo x10', 'Combo x10', 200, () => [stats.maxCombo || 0, 10]],
  ['score2k', '2.000 Punkte in einer Runde', '2,000 points in one game', 50, () => [stats.best, 2000]],
  ['score10k', '10.000 Punkte in einer Runde', '10,000 points in one game', 150, () => [stats.best, 10000]],
  ['score50k', '50.000 Punkte in einer Runde', '50,000 points in one game', 400, () => [stats.best, 50000]],
  ['lines100', '100 Reihen abgeräumt', '100 lines cleared', 50, () => [stats.lines, 100]],
  ['lines1000', '1.000 Reihen abgeräumt', '1,000 lines cleared', 300, () => [stats.lines, 1000]],
  ['perfect', 'Feld komplett leer geräumt', 'Cleared the whole board', 150, () => [stats.perfects || 0, 1]],
  ['level10', 'Level 10 geschafft', 'Beat level 10', 100, () => [stats.level - 1, 10]],
  ['level30', 'Level 30 geschafft', 'Beat level 30', 300, () => [stats.level - 1, 30]],
  ['streak7', '7 Tage in Folge gespielt', '7-day streak', 200, () => [stats.streak, 7]],
  ['skin', 'Einen Skin freigeschaltet', 'Unlocked a skin', 50, () => [stats.skins.length - 1, 1]],
];
function checkAch() {
  stats.ach = stats.ach || {};
  let delay = 900;
  for (const [id, de, en, rw, prog] of ACH) {
    if (stats.ach[id]) continue;
    const [have, need] = prog();
    if (have >= need) {
      stats.ach[id] = 1; stats.coins += rw;
      const name = LANG === 'de' ? de : en;
      setTimeout(() => { toast('🏅 ' + name + ' +' + rw + ' 🪙'); Audio.record(); }, delay);
      delay += 1900;
    }
  }
  saveStats();
}
function tip(id) {
  stats.tips = stats.tips || {};
  if (stats.tips[id]) return;
  stats.tips[id] = 1; saveStats();
  setTimeout(() => toast('💡 ' + T.tips[id]), 900);
}
function missionText(m) { return T.m[m.id].replace('%', m.n); }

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
  // soft generative background music
  let musicTimer = null, nextBeat = 0, beat = 0;
  const CHORDS = [[0, 4, 7], [-3, 0, 4], [-7, -3, 0], [-5, -1, 2]]; // C Am F G
  const PENTA = [0, 2, 4, 7, 9, 12, 14, 16];
  function musicTick() {
    if (!ac || !settings.music || !settings.sound) return;
    while (nextBeat < ac.currentTime + 0.3) {
      const when = nextBeat - ac.currentTime;
      const chord = CHORDS[Math.floor(beat / 8) % CHORDS.length];
      if (beat % 8 === 0) chord.forEach(n => tone(261.6 * Math.pow(2, (n - 12) / 12), 3.6, 'sine', 0.035, Math.max(0, when)));
      if (beat % 2 === 0 && Math.random() < 0.55) {
        const n = PENTA[Math.floor(Math.random() * PENTA.length)];
        tone(523.25 * Math.pow(2, n / 12), 0.35, 'triangle', 0.025, Math.max(0, when));
      }
      if (beat % 4 === 0) tone(65.4 * Math.pow(2, chord[0] / 12), 0.5, 'sine', 0.05, Math.max(0, when));
      nextBeat += 0.25; beat++;
    }
  }
  function startMusic() {
    if (musicTimer || !ensure()) return;
    nextBeat = ac.currentTime + 0.1;
    musicTimer = setInterval(musicTick, 100);
  }
  function stopMusic() { clearInterval(musicTimer); musicTimer = null; }
  return {
    startMusic, stopMusic,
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
  const cs = getComputedStyle(document.documentElement);
  const sat = parseInt(cs.getPropertyValue('--sat')) || 0, sab = parseInt(cs.getPropertyValue('--sab')) || 0;
  const minHud = 128 + sat, minTray = Math.max(180, H * 0.2) + sab;
  const bs = Math.max(200, Math.min(W * 0.95, H - minHud - minTray, 560));
  L.cell = Math.floor((bs - 12) / N);
  L.bs = L.cell * N + 12;
  const extra = Math.max(0, H - minHud - minTray - L.bs);
  const hud = minHud + extra * 0.45;
  L.bx = Math.round((W - L.bs) / 2);
  L.by = Math.round(hud);
  L.sat = sat;
  L.scoreY = sat + (hud - sat) * 0.42;
  L.trayY = L.by + L.bs + 10;
  L.trayH = H - L.trayY - sab - 10;
  L.slotW = Math.min(W, 620) / 3;
  L.trayX0 = (W - L.slotW * 3) / 2;
  L.trayScale = Math.min(0.7, (L.slotW * 0.9) / (5 * L.cell), (L.trayH * 0.85) / (4 * L.cell));
  L.land = false; L.cx = W / 2; L.hx = W / 2; L.tx = W / 2; L.lx = 16; L.colW = W;
  if (W > H * 1.2 && H < 900) {
    // landscape: board left, score + tray column right
    L.land = true;
    const m = 16;
    const bsz = Math.min(H - 2 * m - sat - sab, W * 0.6, 640);
    L.cell = Math.floor((bsz - 12) / N); L.bs = L.cell * N + 12;
    const colW = Math.max(220, Math.min(420, W - L.bs - 3 * m * 2));
    const total = L.bs + colW + m * 3;
    L.bx = Math.round((W - total) / 2 + m); L.by = Math.round(sat + (H - sat - sab - L.bs) / 2);
    const colX = L.bx + L.bs + m * 2;
    L.colX = colX; L.colW = colW; L.cx = L.bx + L.bs / 2; L.hx = colX + colW / 2; L.tx = L.hx; L.lx = colX;
    L.scoreY = sat + 92;
    L.trayY = sat + 130; L.trayH = H - L.trayY - sab - 10;
    L.slotH = L.trayH / 3;
    L.trayScale = Math.min(0.62, (colW * 0.9) / (5 * L.cell), (L.slotH * 0.9) / (5 * L.cell));
  }
  spriteCache = new Map();
  if (game) layoutTray();
}

// pre-rendered jelly blocks
const SKINS = [
  { id: 'jelly', price: 0, de: 'Gelee', en: 'Jelly' },
  { id: 'candy', price: 300, de: 'Bonbon', en: 'Candy' },
  { id: 'neon', price: 600, de: 'Neon', en: 'Neon' },
  { id: 'gem', price: 900, de: 'Juwel', en: 'Jewel' },
  { id: 'bubble', price: 1200, de: 'Blasen', en: 'Bubbles' },
  { id: 'pixel', price: 1600, de: 'Retro', en: 'Retro' },
];
const THEMES = [
  { id: 'night', price: 0, de: 'Nacht', en: 'Night', g: ['#2a1d6e', '#1d1552', '#130d38'], board: '#16103f' },
  { id: 'sunset', price: 250, de: 'Abendrot', en: 'Sunset', g: ['#b8456b', '#5a1f5e', '#24103a'], board: '#2a1030' },
  { id: 'ocean', price: 500, de: 'Ozean', en: 'Ocean', g: ['#11618f', '#0b3a66', '#061d3a'], board: '#082440' },
  { id: 'forest', price: 750, de: 'Wald', en: 'Forest', g: ['#2b7a4b', '#164a30', '#0a2618'], board: '#0c2a1a' },
  { id: 'galaxy', price: 1000, de: 'Galaxie', en: 'Galaxy', g: ['#3b0d5c', '#120a33', '#02010a'], board: '#0d0820' },
];
const theme = () => THEMES.find(t => t.id === settings.theme) || THEMES[0];
function blockSprite(color, size, skin) {
  skin = skin || settings.skin || 'jelly';
  const key = skin + '|' + color.base + '|' + Math.round(size * DPR) + (settings.symbols ? 's' : '');
  let c = spriteCache.get(key);
  if (c) return c;
  const px = Math.max(4, Math.round(size * DPR));
  c = document.createElement('canvas'); c.width = c.height = px;
  const g = c.getContext('2d');
  const r = px * 0.2, m = px * 0.04;
  const rr = (x, y, w, h, rad) => { g.beginPath(); g.roundRect ? g.roundRect(x, y, w, h, rad) : g.rect(x, y, w, h); };
  if (color.rainbow) {
    rr(m, m, px - 2 * m, px - 2 * m, r); g.fillStyle = '#5b3bb0'; g.fill();
    const gr = g.createLinearGradient(0, 0, px, px);
    COLORS.forEach((c, i) => gr.addColorStop(i / (COLORS.length - 1), c.base));
    rr(m, m, px - 2 * m, px - 2 * m - px * 0.1, r); g.fillStyle = gr; g.fill();
    const wh = g.createLinearGradient(0, 0, 0, px); wh.addColorStop(0, 'rgba(255,255,255,.55)'); wh.addColorStop(0.5, 'rgba(255,255,255,0)');
    g.fillStyle = wh; g.fill();
    g.fillStyle = '#fff'; g.font = `900 ${px * 0.5}px system-ui, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.shadowColor = 'rgba(0,0,0,.35)'; g.shadowBlur = px * 0.05; g.fillText('★', px / 2, px * 0.47);
    spriteCache.set(key, c); return c;
  }
  if (skin === 'neon') {
    rr(px * 0.08, px * 0.08, px * 0.84, px * 0.84, r * 0.8);
    g.fillStyle = color.glow + '0.18)'; g.fill();
    g.shadowColor = color.base; g.shadowBlur = px * 0.12;
    g.lineWidth = px * 0.09; g.strokeStyle = color.light; g.stroke();
    g.shadowBlur = 0;
    rr(px * 0.3, px * 0.3, px * 0.4, px * 0.4, px * 0.08); g.fillStyle = color.base; g.globalAlpha = 0.55; g.fill(); g.globalAlpha = 1;
  } else if (skin === 'gem') {
    const i = px * 0.24, o = m;
    g.fillStyle = color.dark; g.fillRect(o, o, px - 2 * o, px - 2 * o);
    const tri = (pts, fill) => { g.beginPath(); g.moveTo(pts[0], pts[1]); for (let k = 2; k < pts.length; k += 2) g.lineTo(pts[k], pts[k + 1]); g.closePath(); g.fillStyle = fill; g.fill(); };
    tri([o, o, px - o, o, px - i, i, i, i], color.light);
    tri([o, o, i, i, i, px - i, o, px - o], color.base);
    tri([px - o, o, px - o, px - o, px - i, px - i, px - i, i], color.dark);
    tri([o, px - o, px - o, px - o, px - i, px - i, i, px - i], color.dark);
    const gg = g.createLinearGradient(i, i, px - i, px - i); gg.addColorStop(0, color.light); gg.addColorStop(1, color.base);
    g.fillStyle = gg; g.fillRect(i, i, px - 2 * i, px - 2 * i);
    g.fillStyle = 'rgba(255,255,255,.7)'; g.fillRect(i + px * 0.05, i + px * 0.05, px * 0.12, px * 0.05);
  } else if (skin === 'bubble') {
    const R = px * 0.45;
    const gr = g.createRadialGradient(px * 0.38, px * 0.35, px * 0.05, px / 2, px / 2, R);
    gr.addColorStop(0, color.light); gr.addColorStop(0.6, color.base); gr.addColorStop(1, color.dark);
    g.beginPath(); g.arc(px / 2, px / 2, R, 0, Math.PI * 2); g.fillStyle = gr; g.fill();
    g.beginPath(); g.ellipse(px * 0.36, px * 0.3, px * 0.12, px * 0.07, -0.6, 0, Math.PI * 2); g.fillStyle = 'rgba(255,255,255,.8)'; g.fill();
  } else if (skin === 'pixel') {
    const u = px / 8;
    g.fillStyle = color.dark; g.fillRect(0, 0, px, px);
    g.fillStyle = color.base; g.fillRect(u, u, px - 2 * u, px - 2 * u);
    g.fillStyle = color.light; g.fillRect(u, u, px - 2 * u, u); g.fillRect(u, u, u, px - 2 * u);
    g.fillStyle = 'rgba(255,255,255,.85)'; g.fillRect(2 * u, 2 * u, u, u);
  } else {
    rr(m, m, px - 2 * m, px - 2 * m, r);
    g.fillStyle = color.dark; g.fill();
    const grad = g.createLinearGradient(0, 0, 0, px);
    grad.addColorStop(0, color.light); grad.addColorStop(0.45, color.base); grad.addColorStop(1, color.base);
    rr(m, m, px - 2 * m, px - 2 * m - px * 0.1, r);
    g.fillStyle = grad; g.fill();
    if (skin === 'candy') {
      g.save(); rr(m, m, px - 2 * m, px - 2 * m - px * 0.1, r); g.clip();
      g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = px * 0.1;
      for (let k = -px; k < px * 2; k += px * 0.26) { g.beginPath(); g.moveTo(k, 0); g.lineTo(k - px, px); g.stroke(); }
      g.restore();
    } else {
      rr(px * 0.17, px * 0.15, px * 0.66, px * 0.56, r * 0.6);
      const g2 = g.createLinearGradient(0, px * 0.15, 0, px * 0.7);
      g2.addColorStop(0, 'rgba(255,255,255,0.22)'); g2.addColorStop(1, 'rgba(255,255,255,0.02)');
      g.fillStyle = g2; g.fill();
    }
    g.fillStyle = 'rgba(255,255,255,0.75)';
    rr(px * 0.16, px * 0.1, px * 0.22, px * 0.08, px * 0.04); g.fill();
    rr(px * 0.12, px * 0.12, px * 0.08, px * 0.16, px * 0.04); g.fill();
  }
  const ci = COLORS.indexOf(color);
  if (settings.symbols && ci >= 0) {
    const cx = px / 2, cy = px * 0.47, R = px * 0.17;
    g.fillStyle = 'rgba(255,255,255,.85)'; g.strokeStyle = 'rgba(0,0,0,.25)'; g.lineWidth = px * 0.03;
    g.beginPath();
    if (ci === 0) g.arc(cx, cy, R, 0, Math.PI * 2);
    else if (ci === 1) { g.moveTo(cx, cy - R * 1.1); g.lineTo(cx + R * 1.1, cy + R * 0.9); g.lineTo(cx - R * 1.1, cy + R * 0.9); g.closePath(); }
    else if (ci === 2) g.rect(cx - R * 0.9, cy - R * 0.9, R * 1.8, R * 1.8);
    else if (ci === 3) { g.moveTo(cx, cy - R * 1.2); g.lineTo(cx + R, cy); g.lineTo(cx, cy + R * 1.2); g.lineTo(cx - R, cy); g.closePath(); }
    else if (ci === 4) { const t = R * 0.4; g.rect(cx - t, cy - R * 1.1, 2 * t, R * 2.2); g.rect(cx - R * 1.1, cy - t, R * 2.2, 2 * t); }
    else { g.moveTo(cx - R, cy - R); g.lineTo(cx + R, cy + R); g.moveTo(cx + R, cy - R); g.lineTo(cx - R, cy + R); g.lineWidth = px * 0.09; g.strokeStyle = 'rgba(255,255,255,.85)'; g.stroke(); g.beginPath(); }
    g.fill(); 
  }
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

function gemSprite(size) {
  const key = 'gem|' + Math.round(size * DPR);
  let c = spriteCache.get(key);
  if (c) return c;
  const px = Math.max(4, Math.round(size * DPR));
  c = document.createElement('canvas'); c.width = c.height = px;
  const g = c.getContext('2d');
  const cx = px / 2, top = px * 0.2, mid = px * 0.4, bot = px * 0.84, w = px * 0.36, w2 = px * 0.2;
  g.shadowColor = 'rgba(0,0,0,.35)'; g.shadowBlur = px * 0.06; g.shadowOffsetY = px * 0.03;
  g.beginPath(); g.moveTo(cx - w2, top); g.lineTo(cx + w2, top); g.lineTo(cx + w, mid); g.lineTo(cx, bot); g.lineTo(cx - w, mid); g.closePath();
  const gr = g.createLinearGradient(0, top, 0, bot); gr.addColorStop(0, '#e9fbff'); gr.addColorStop(0.5, '#6fe3ff'); gr.addColorStop(1, '#1a8bd6');
  g.fillStyle = gr; g.fill();
  g.shadowColor = 'transparent';
  g.lineWidth = Math.max(1, px * 0.035); g.strokeStyle = '#ffffff'; g.stroke();
  g.beginPath(); g.moveTo(cx - w, mid); g.lineTo(cx + w, mid); g.moveTo(cx - w2 * 0.5, top); g.lineTo(cx - w * 0.35, mid); g.lineTo(cx, bot); g.moveTo(cx + w2 * 0.5, top); g.lineTo(cx + w * 0.35, mid); g.lineTo(cx, bot);
  g.lineWidth = Math.max(1, px * 0.02); g.strokeStyle = 'rgba(255,255,255,.7)'; g.stroke();
  spriteCache.set(key, c);
  return c;
}
function drawGem(x, y, size, alpha = 1, scale = 1) {
  const s = gemSprite(size);
  ctx.globalAlpha = alpha;
  const d = size * scale;
  ctx.drawImage(s, x + (size - d) / 2, y + (size - d) / 2, d, d);
  ctx.globalAlpha = 1;
}

// ---------------------------------------------------------------- game state
let game = null;
const fx = { particles: [], texts: [], dying: [], pops: new Map(), shake: 0, flash: 0, flashColor: '#fff', rings: [], beams: [] };
let drag = null;      // { slot, x, y, ox, oy, scale, gx, gy, valid }
let state = 'menu';   // menu | play | over | pause
let displayScore = 0;
let time = 0;

function newGame(daily = false, level = 0) {
  rand = daily ? mulberry32(hashStr('prisma-' + todayKey())) : Math.random;
  game = {
    grid: new Array(N * N).fill(-1),
    gems: new Array(N * N).fill(0),
    tray: [null, null, null],
    score: 0, combo: 0, sinceClear: 0, moves: 0, lines: 0, prismas: 0, maxCombo: 0, gemsGot: 0,
    revived: false, daily, level, over: false, won: false,
    bestAtStart: level ? (stats.levelBest[level] || 0) : daily ? stats.dailyBest : stats.best,
  };
  if (daily) {
    const r = mulberry32(hashStr('prisma-daily-board-' + todayKey()));
    let pat = PATTERNS[Math.floor(r() * PATTERNS.length)].map(row => [...row]);
    if (r() < 0.5) pat = pat.slice().reverse();
    const perm = [0, 1, 2, 3, 4, 5].sort(() => r() - 0.5);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const ch = pat[y][x]; if (ch !== '.' && ch !== '#') game.grid[idx(x, y)] = perm['abcd'.indexOf(ch)]; }
    for (let y = 0; y < N; y++) if ([...Array(N).keys()].every(x => game.grid[idx(x, y)] !== -1)) game.grid[idx(0, y)] = -1;
    for (let x = 0; x < N; x++) if ([...Array(N).keys()].every(y => game.grid[idx(x, y)] !== -1)) game.grid[idx(x, 0)] = -1;
  }
  if (level) {
    setupLevel(level);
    if (game.goal.type === 'prisma') tip('prisma');
    if (game.goal.type === 'gems') tip('gems');
    if (game.grid.includes(COLORS.length)) tip('stone'); setTimeout(() => addText(goalText(game.goal), L.cx, L.by + L.bs / 2, { size: 34, color: '#fff', stroke: '#3a1a8a', life: 1.8, rise: 0, kind: 'word' }), 250); }
  displayScore = 0;
  fx.particles.length = fx.texts.length = fx.dying.length = fx.rings.length = fx.beams.length = 0;
  fx.pops.clear(); fx.flyGems = [];
  refillTray(true);
  saveGame();
}
const saveKey = g => g.level ? 'level_save' : g.daily ? 'daily_save' : 'save';

// ---------------------------------------------------------------- levels
// Goal types: gems = collect gems (cleared with their line), score = reach score, prisma = make N prisma lines
function levelGoal(n) {
  if (n === 1) return { type: 'gems', target: 6 };
  if (n === 2) return { type: 'score', target: 600 };
  if (n === 3) return { type: 'prisma', target: 1 };
  const cyc = ['gems', 'score', 'gems', 'prisma', 'gems', 'score'][n % 6];
  if (cyc === 'gems') return { type: 'gems', target: 8 + Math.floor(n * 0.45) };
  if (cyc === 'score') return { type: 'score', target: 700 + n * 110 };
  return { type: 'prisma', target: Math.min(4, 1 + Math.floor(n / 12)) };
}
const PATTERNS = [
  ['........', '........', '........', 'a.......', 'aa......', 'bbb.....', 'bbbb....', 'ccccc...'],
  ['........', 'a......b', 'a......b', 'aa....bb', 'aa....bb', 'aaa..bbb', 'aaa..bbb', 'cccc.ccc'],
  ['........', '...aa...', '..abba..', '.abccba.', '.abccba.', '..abba..', '...aa...', '........'],
  ['aaaaaaa.', 'a......b', 'a......b', 'a......b', 'a......b', 'a......b', 'a......b', '.bbbbbbb'],
  ['........', '........', '........', '........', 'aaaa.aaa', 'bbb.bbbb', 'cc.ccccc', 'd.dddddd'],
  ['........', '...aa...', '...aa...', '.bb..bb.', '.bb..bb.', '...aa...', '...aa...', '........'],
  ['ab....ba', 'ba....ab', '........', '........', '........', '........', 'ab....ba', 'ba....ab'],
  ['abcd....', 'abcd....', 'abc.....', 'ab.d....', 'a.cd....', '.bcd....', 'abcd....', 'abcd....'],
  ['........', '.a....a.', '.a....a.', '........', 'b......b', '.b....b.', '..bbbb..', '........'],
  ['........', '........', 'a......a', 'aa....aa', '........', '........', 'bb....bb', 'b......b'],
  ['aaa..bbb', 'a......b', 'a......b', '........', '........', 'c......d', 'c......d', 'ccc..ddd'],
  ['........', '........', 'a......a', 'a......a', 'a..bb..a', 'aa....aa', '.aaaaaa.', '........'],
];
const PRISMA_PATTERNS = [4, 7, 0, 3];
function setupLevel(n) {
  const r = mulberry32(hashStr('prisma-level-' + n));
  game.goal = Object.assign({ have: 0 }, levelGoal(n));
  const g = game.grid;
  let pi;
  if (n === 1) pi = 2; else if (n === 2) pi = 0; else if (n === 3) pi = 4;
  else if (game.goal.type === 'prisma') pi = PRISMA_PATTERNS[Math.floor(r() * PRISMA_PATTERNS.length)];
  else pi = Math.floor(r() * PATTERNS.length);
  let pat = PATTERNS[pi].map(row => [...row]);
  if (r() < 0.5) pat = pat.map(row => row.slice().reverse());
  if (r() < 0.5) pat = pat.slice().reverse();
  if (r() < 0.5) pat = pat[0].map((_, x) => pat.map(row => row[x]));
  const perm = [0, 1, 2, 3, 4, 5].sort(() => r() - 0.5);
  const stoneChance = n < 5 ? 0 : Math.min(0.2, (n - 4) * 0.015);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const ch = pat[y][x];
    if (ch === '.') continue;
    g[idx(x, y)] = ch === '#' || r() < stoneChance ? COLORS.length : perm['abcd'.indexOf(ch)];
  }
  // extra loose stones on higher levels
  const extra = n < 8 ? 0 : Math.min(4, Math.floor((n - 6) / 5));
  for (let i = 0, guard = 0; i < extra && guard < 200; guard++) {
    const k = Math.floor(r() * N * N);
    if (g[k] === -1) { g[k] = COLORS.length; i++; }
  }
  // never start with a full line
  for (let y = 0; y < N; y++) if ([...Array(N).keys()].every(x => g[idx(x, y)] !== -1)) g[idx(Math.floor(r() * N), y)] = -1;
  for (let x = 0; x < N; x++) if ([...Array(N).keys()].every(y => g[idx(x, y)] !== -1)) g[idx(x, Math.floor(r() * N))] = -1;
  if (game.goal.type === 'gems') {
    const filled = [];
    for (let k = 0; k < N * N; k++) if (g[k] !== -1 && g[k] < COLORS.length) filled.push(k);
    const want = Math.min(filled.length, Math.ceil(game.goal.target * 0.6));
    for (let i = 0; i < want; i++) { const j = Math.floor(r() * filled.length); game.gems[filled.splice(j, 1)[0]] = 1; }
  }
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
function lineInfo(vals) {
  let c0 = -1, mono = true;
  for (const v of vals) {
    if (v === -1) return null;
    if (v === WILD) continue;
    if (v >= COLORS.length) { mono = false; continue; }
    if (c0 === -1) c0 = v; else if (v !== c0) mono = false;
  }
  return { mono, c0 };
}
function analyzeLines(g) {
  const rows = [], cols = [], prisma = new Set(), prismaLines = [];
  const fallback = () => { const cnt = new Array(COLORS.length).fill(0); g.forEach(v => { if (v >= 0 && v < COLORS.length) cnt[v]++; }); return cnt.indexOf(Math.max(...cnt)); };
  for (let y = 0; y < N; y++) {
    const li = lineInfo(g.slice(y * N, y * N + N));
    if (!li) continue;
    rows.push(y);
    if (li.mono) { const c = li.c0 === -1 ? fallback() : li.c0; prisma.add(c); prismaLines.push({ r: y, c }); }
  }
  for (let x = 0; x < N; x++) {
    const col = []; for (let y = 0; y < N; y++) col.push(g[idx(x, y)]);
    const li = lineInfo(col);
    if (!li) continue;
    cols.push(x);
    if (li.mono) { const c = li.c0 === -1 ? fallback() : li.c0; prisma.add(c); prismaLines.push({ col: x, c }); }
  }
  return { rows, cols, prisma: [...prisma], prismaLines, g };
}

// ---------------------------------------------------------------- piece generation ("fair random")
function difficulty() {
  if (game && game.level) return Math.min(1, game.level / 50);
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
  if (game && game.moves > 4 && rand() < 0.035) return WILD;
  if (rand() < 0.4) {
    const cand = [];
    const consider = (cells) => {
      let c0 = -1, cnt = 0;
      for (const v of cells) { if (v === -1 || v === WILD) continue; if (v >= COLORS.length) return; if (c0 === -1) c0 = v; else if (v !== c0) return; cnt++; }
      if (c0 >= 0 && cnt >= 3) for (let k = 0; k < cnt - 2; k++) cand.push(c0);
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
  game.tray = pieces.map((sh, i) => ({ shape: sh, color: pickColor(grid), appear: time + i * 0.07, gem: gemFor(sh) }));
  if (game.tray.some(p => p.color === WILD)) tip('wild');
  layoutTray();
}
function gemFor(sh) {
  if (!game.goal || game.goal.type !== 'gems') return -1;
  const onBoard = game.gems.reduce((a, b) => a + b, 0);
  const need = game.goal.target - game.goal.have - onBoard;
  if (need <= 0 || rand() > 0.5) return -1;
  return Math.floor(rand() * sh.size);
}
function layoutTray() {
  if (!game) return;
  game.tray.forEach((p, i) => {
    if (!p) return;
    if (L.land) { p.cx = L.hx; p.cy = L.trayY + L.slotH * (i + 0.5); return; }
    p.cx = L.trayX0 + L.slotW * (i + 0.5);
    p.cy = L.trayY + Math.min(L.trayH * 0.42, L.cell * 2.4);
  });
}

// ---------------------------------------------------------------- placing
function place(slot, gx, gy) {
  const p = game.tray[slot];
  const sh = p.shape;
  sh.cells.forEach(([cx, cy], ci) => {
    const k = idx(gx + cx, gy + cy);
    game.grid[k] = p.color;
    if (p.gem === ci) game.gems[k] = 1;
    fx.pops.set(k, time);
  });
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
    track('lines', nLines); track('combo', game.combo);
    stats.maxCombo = Math.max(stats.maxCombo || 0, game.combo);
    if (nLines >= 2) track('big', 1);

    const toClear = new Set();
    a.rows.forEach(r => { for (let x = 0; x < N; x++) toClear.add(idx(x, r)); });
    a.cols.forEach(c => { for (let y = 0; y < N; y++) toClear.add(idx(c, y)); });
    let prismaCells = 0;
    if (a.prisma.length) {
      game.prismas += a.prismaLines.length; stats.prismas += a.prismaLines.length;
      if (game.goal && game.goal.type === 'prisma') game.goal.have += a.prismaLines.length;
      track('prisma', a.prismaLines.length);
      for (let k = 0; k < N * N; k++) if (a.prisma.includes(game.grid[k]) && !toClear.has(k)) { toClear.add(k); prismaCells++; }
    }
    // score: lines^2 style + combo multiplier + prisma bonus
    let lineScore = 10 * nLines * (nLines + 1) / 2 * 2;
    lineScore += prismaCells * 10 + a.prismaLines.length * 150;
    const mult = Math.min(game.combo, 20);
    gained += lineScore * mult;

    // animate removal as a wave from the placement point
    for (const k of toClear) {
      const x = k % N, y = (k / N) | 0;
      const px = L.bx + 6 + x * L.cell, py = L.by + 6 + y * L.cell;
      const dist = Math.hypot(px + L.cell / 2 - centerX, py + L.cell / 2 - centerY) / L.cell;
      const inLine = a.rows.includes(y) || a.cols.includes(x);
      fx.dying.push({ x: px, y: py, color: game.grid[k], t0: time + dist * 0.025 + (inLine ? 0 : 0.18), prisma: !inLine });
      if (game.gems[k]) collectGem(k, px, py, dist * 0.025);
      game.grid[k] = -1;
    }
    const empty = game.grid.every(v => v === -1);
    if (empty) { gained += 300 * Math.max(1, game.combo); stats.perfects = (stats.perfects || 0) + 1; }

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
      addText(a.prisma.length > 1 ? T.prismaMulti : T.prismaC[a.prisma[0]], L.cx, L.by + L.bs * 0.42, { size: 60, rainbow: true, life: 1.6, kind: 'word' });
      fx.rings.push({ x: centerX, y: centerY, t0: time, color: COLORS[a.prisma[0]].base });
    } else if (nLines >= 2 || game.combo >= 3) {
      addText(word, L.cx, L.by + L.bs * 0.42, { size: 46 + nLines * 4, color: '#fff', stroke: colorOf(p.color).dark, life: 1.2, kind: 'word' });
    }
    if (game.combo >= 2) addText(T.combo + ' ' + game.combo, L.cx, L.by + L.bs * 0.42 + (a.prisma.length || nLines >= 2 || game.combo >= 3 ? 64 : 0), { size: 34, color: '#ffd60a', stroke: '#7a3b00', life: 1.1, delay: 0.08, kind: 'combo' });
    if (empty) {
      setTimeout(() => Audio.perfect(), 350);
      addText(T.clear, L.cx, L.by + L.bs * 0.6, { size: 48, rainbow: true, life: 1.8, delay: 0.3 });
      fx.flash = 1; fx.flashColor = '#ffffff';
    }
  } else {
    game.sinceClear++;
    if (game.sinceClear >= 3 && game.combo > 0) {
      game.combo = 0;
    }
  }
  game.score += gained;
  if (!game.recordShown && game.bestAtStart > 0 && game.score > game.bestAtStart) {
    game.recordShown = true;
    setTimeout(() => { addText(T.newBest, L.hx, L.scoreY + 46, { size: 30, rainbow: true, life: 2.2, rise: 10 }); confetti(); Audio.record(); vibrate([30, 50, 30, 50, 80]); }, 400);
  }
  game.hint = false;
  if (!game.level) {
    const MS = [500, 1000, 2500, 5000, 10000, 20000, 35000, 50000, 75000, 100000];
    const reached = MS.filter(m => game.score >= m).length;
    if (reached > (game.milestone || 0)) {
      game.milestone = reached;
      const m = MS[reached - 1];
      setTimeout(() => {
        addText('⭐ ' + m.toLocaleString(LANG) + ' ⭐', L.tx, L.trayY + 20, { size: 30, color: '#ffd60a', stroke: '#5a3000', life: 1.6, kind: 'ms', rise: 30 });
        Audio.pop(10); Audio.pop(12);
      }, 300);
    }
  }
  if (gained > sh.size) addText('+' + gained, centerX, centerY - L.cell * 0.4, { size: 26, color: '#fff', stroke: 'rgba(0,0,0,.5)', life: 0.9, rise: 60 });

  if (game.goal && game.goal.type === 'score') game.goal.have = game.score;
  if (game.goal && game.goal.have >= game.goal.target) { winLevel(); return; }
  if (game.tray.every(t => !t)) refillTray();
  if (nLines > 0) checkAch();
  saveGame();
  checkOver();
}
function collectGem(k, px, py, delay) {
  game.gems[k] = 0; game.gemsGot++; track('gems', 1);
  if (game.goal && game.goal.type === 'gems') game.goal.have = Math.min(game.goal.target, game.goal.have + 1);
  fx.flyGems.push({ x: px + L.cell / 2, y: py + L.cell / 2, t0: time + delay + 0.1 });
}
function winLevel() {
  game.won = true; game.over = true; state = 'won';
  const n = game.level;
  stats.level = Math.max(stats.level, n + 1);
  stats.levelBest[n] = Math.max(stats.levelBest[n] || 0, game.score);
  game.coinsWon = 25 + n * 2; stats.coins += game.coinsWon;
  game.chest = n % 10 === 0 ? 250 + n * 5 : 0; stats.coins += game.chest;
  track('levels', 1); track('games', 1); checkAch();
  saveStats();
  store.del('level_save');
  setTimeout(() => {
    Audio.record(); confetti(); vibrate([30, 40, 30, 40, 100]);
    addText(T.levelDone, L.cx, L.by + L.bs * 0.45, { size: 52, rainbow: true, life: 2 });
  }, 450);
  setTimeout(() => showWin(), 1900);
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
    addText(T.noSpace, L.cx, L.by + L.bs / 2, { size: 44, color: '#fff', stroke: '#5a1030', life: 1.6, rise: 0, delay: 0.3, kind: 'word' });
    if (!window.__sim) setTimeout(showGameOver, 1100 + cells.length * 6);
  }
}

// ---------------------------------------------------------------- effects
function addText(str, x, y, o = {}) {
  if (o.kind) for (let i = fx.texts.length - 1; i >= 0; i--) if (fx.texts[i].kind === o.kind) fx.texts.splice(i, 1);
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
  if (L.land) {
    if (x < L.colX - 10 || y < L.trayY) return -1;
    const i = Math.floor((y - L.trayY) / L.slotH);
    return i >= 0 && i <= 2 && game.tray[i] ? i : -1;
  }
  if (y < L.trayY - 10 || y > H) return -1;
  const i = Math.floor((x - L.trayX0) / L.slotW);
  if (i < 0 || i > 2) return -1;
  return game.tray[i] ? i : -1;
}
function dragOffsetY() { return drag && drag.mouse ? L.cell * 0.4 : L.cell * 1.9; }
function updateDragTarget() {
  const p = game.tray[drag.slot];
  const sh = p.shape;
  const s = L.cell;
  const left = drag.x - (sh.w * s) / 2;
  const top = drag.y - dragOffsetY() - (sh.h * s) / 2;
  const fx0 = (left - L.bx - 6) / s, fy0 = (top - L.by - 6) / s;
  drag.left = left; drag.top = top;
  // forgiving snap: nearest valid position within ~0.8 cells
  let gx = -99, gy = -99, bestD = 0.8 * 0.8;
  const rx = Math.round(fx0), ry = Math.round(fy0);
  for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
    const cx = rx + dx, cy = ry + dy;
    const d = (cx - fx0) * (cx - fx0) + (cy - fy0) * (cy - fy0);
    if (d < bestD && canPlace(game.grid, sh, cx, cy)) { bestD = d; gx = cx; gy = cy; }
  }
  if (gx !== -99) {
    if (drag.gx !== gx || drag.gy !== gy) {
      drag.gx = gx; drag.gy = gy; drag.valid = true;
      drag.preview = evaluatePlacement(game.grid, sh, gx, gy, p.color);
    }
  } else { drag.valid = false; drag.gx = drag.gy = -99; drag.preview = null; }
}
cvs.addEventListener('pointerdown', e => {
  Audio.unlock();
  if (state !== 'play' || drag) return;
  if (hammerMode) { hammerAt(e.clientX, e.clientY); return; }
  const i = slotAt(e.clientX, e.clientY);
  if (i < 0) return;
  cvs.setPointerCapture && cvs.setPointerCapture(e.pointerId);
  const p = game.tray[i];
  drag = { mouse: e.pointerType === 'mouse', slot: i, id: e.pointerId, x: e.clientX, y: e.clientY, scale: L.trayScale, gx: -99, gy: -99, valid: false, sx: p.cx, sy: p.cy, t0: time };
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
    if (L.land ? d.x < L.colX : d.y < L.trayY - 20) Audio.bad();
  }
}
cvs.addEventListener('pointerup', endDrag);
cvs.addEventListener('pointercancel', endDrag);

// ---------------------------------------------------------------- boosters
const BOOST_PRICE = { hammer: 80, shuffle: 60 };
let hammerMode = false;
function refreshBoosters() {
  const el = $('boosters');
  const visible = game && (state === 'play') && !game.daily;
  el.style.display = visible ? '' : 'none';
  el.classList.toggle('land', !!L.land);
  for (const b of ['hammer', 'shuffle']) {
    const n = stats.boosters[b] || 0, c = $('bc-' + b);
    c.textContent = n > 0 ? n : '🪙' + BOOST_PRICE[b];
    c.classList.toggle('price', n <= 0);
  }
  $('b-hammer').classList.toggle('on', hammerMode);
}
function useBooster(b, any) {
  if (!any && (state !== 'play' || drag)) return false;
  if ((stats.boosters[b] || 0) > 0) { stats.boosters[b]--; }
  else if (stats.coins >= BOOST_PRICE[b]) { stats.coins -= BOOST_PRICE[b]; }
  else { toast(T.notEnough); Audio.bad(); return false; }
  saveStats(); return true;
}
function hammerAt(x, y) {
  const gx = Math.floor((x - L.bx - 6) / L.cell), gy = Math.floor((y - L.by - 6) / L.cell);
  if (gx < 0 || gy < 0 || gx >= N || gy >= N) { hammerMode = false; refreshBoosters(); return; }
  const k = idx(gx, gy);
  if (game.grid[k] === -1) return;
  if (!useBooster('hammer')) { hammerMode = false; refreshBoosters(); return; }
  hammerMode = false;
  const px = L.bx + 6 + gx * L.cell, py = L.by + 6 + gy * L.cell;
  fx.dying.push({ x: px, y: py, color: game.grid[k], t0: time, prisma: true });
  if (game.gems[k]) collectGem(k, px, py, 0);
  game.grid[k] = -1;
  fx.shake = 8; Audio.drop(); Audio.pop(5); vibrate(30);
  refreshBoosters(); saveGame();
  if (game.goal && game.goal.have >= game.goal.target) winLevel();
}
document.getElementById('b-hammer').onclick = () => {
  if (state !== 'play') return;
  Audio.click();
  if (!hammerMode && !(stats.boosters.hammer > 0) && stats.coins < BOOST_PRICE.hammer) { toast(T.notEnough); Audio.bad(); return; }
  hammerMode = !hammerMode;
  if (hammerMode) toast('🔨 ' + T.hammerTip);
  refreshBoosters();
};
document.getElementById('b-shuffle').onclick = () => {
  if (state !== 'play' || drag) return;
  if (!useBooster('shuffle')) return;
  Audio.clear(1, 3); hammerMode = false;
  refillTray(true);
  refreshBoosters(); saveGame();
};

// ---------------------------------------------------------------- render
const bgStars = Array.from({ length: 40 }, () => ({ x: Math.random(), y: Math.random(), r: Math.random() * 1.8 + 0.4, s: Math.random() * 0.5 + 0.2, p: Math.random() * 6 }));
function drawBackground() {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  const th = theme();
  g.addColorStop(0, th.g[0]); g.addColorStop(0.55, th.g[1]); g.addColorStop(1, th.g[2]);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  // fever glow: the hotter the combo, the warmer the sky
  fx.heat = (fx.heat || 0) + (((game && state !== 'menu' ? Math.min(game.combo, 8) : 0) / 8) - (fx.heat || 0)) * 0.05;
  if (fx.heat > 0.02) {
    const rg = ctx.createRadialGradient(W / 2, H, 0, W / 2, H, H * 0.9);
    rg.addColorStop(0, `rgba(255,110,40,${0.35 * fx.heat})`); rg.addColorStop(1, 'rgba(255,60,120,0)');
    ctx.fillStyle = rg; ctx.fillRect(0, 0, W, H);
  }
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
  if (game.combo >= 3) {
    const k = Math.min(1, (game.combo - 2) / 5);
    ctx.save(); ctx.shadowColor = `hsl(${(time * 120) % 360},100%,60%)`; ctx.shadowBlur = 18 + 22 * k * (0.7 + 0.3 * Math.sin(time * 8));
    roundRect(bx, by, bs, bs, 16); ctx.strokeStyle = `hsla(${(time * 120) % 360},100%,65%,${0.5 + 0.5 * k})`; ctx.lineWidth = 3 + 3 * k; ctx.stroke(); ctx.restore();
  }
  roundRect(bx, by, bs, bs, 16); ctx.fillStyle = theme().board; ctx.fill();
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
    let col = colorOf(v);
    const px = bx + 6 + x * cell, py = by + 6 + y * cell;
    let scale = 1;
    const pt = fx.pops.get(k);
    if (pt !== undefined) {
      const t = time - pt;
      if (t < 0.25) scale = 1 + Math.sin(t / 0.25 * Math.PI) * 0.12; else fx.pops.delete(k);
    }
    if (game.greyOrder && game.greyOrder.has(k) && time >= game.greyOrder.get(k)) col = GREY;
    if (hl.has(k)) col = p.color !== WILD ? colorOf(p.color) : prismaSet ? COLORS[pv.prisma[0]] : col;
    if (prismaSet && prismaSet.has(v) && !hl.has(k)) {
      scale = 1 + Math.sin(time * 14 + x + y) * 0.06;
    }
    drawBlock(col, px, py, cell, 1, scale);
    if (game.gems[k]) drawGem(px, py, cell, 1, scale * (1 + Math.sin(time * 4 + k) * 0.05));
    if (prismaSet && (hl.has(k) || prismaSet.has(v))) {
      ctx.globalAlpha = 0.35 + 0.25 * Math.sin(time * 10 + x * 0.7 + y * 0.7);
      roundRect(px + 2, py + 2, cell - 4, cell - 4, cell * 0.2);
      ctx.fillStyle = '#fff'; ctx.fill(); ctx.globalAlpha = 1;
    }
  }
  if (hammerMode) {
    ctx.save(); ctx.globalAlpha = 0.5 + 0.4 * Math.sin(time * 8);
    roundRect(bx - 2, by - 2, bs + 4, bs + 4, 18); ctx.strokeStyle = '#ffd60a'; ctx.lineWidth = 4; ctx.stroke(); ctx.restore();
  }
  // ghost
  if (drag && drag.valid) {
    for (const [cx, cy] of p.shape.cells) {
      const px = bx + 6 + (drag.gx + cx) * cell, py = by + 6 + (drag.gy + cy) * cell;
      drawBlock(colorOf(p.color), px, py, cell, 0.38);
    }
  }
}
function drawDying() {
  const cell = L.cell;
  for (let i = fx.dying.length - 1; i >= 0; i--) {
    const d = fx.dying[i];
    const t = time - d.t0;
    if (t < 0) { drawBlock(colorOf(d.color), d.x, d.y, cell); continue; }
    if (!d.burst) {
      d.burst = true;
      burst(d.x + cell / 2, d.y + cell / 2, colorOf(d.color), d.prisma ? 9 : 6, d.prisma ? 340 : 260, d.prisma);
      if (Math.random() < 0.3) Audio.pop(i);
    }
    const dur = 0.22;
    if (t > dur) { fx.dying.splice(i, 1); continue; }
    const k = t / dur;
    const sc = k < 0.3 ? 1 + k * 0.8 : (1.24 * (1 - (k - 0.3) / 0.7));
    ctx.globalCompositeOperation = 'lighter';
    drawBlock(colorOf(d.color), d.x, d.y, cell, 1 - k * 0.5, sc);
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
  sh.cells.forEach(([x, y], ci) => {
    drawBlock(colorOf(p.color), x0 + x * s, y0 + y * s, s, alpha);
    if (p.gem === ci) drawGem(x0 + x * s, y0 + y * s, s, alpha);
  });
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
    } else {
      ctx.globalAlpha = Math.min(1, k * 1.6);
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot);
      ctx.drawImage(blockSprite(p.color, 18), -p.size / 2, -p.size / 2, p.size, p.size);
      ctx.restore(); ctx.globalAlpha = 1;
    }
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
    const tw = ctx.measureText(t.str).width, maxW = (L.land ? L.bs : W) * 0.94;
    if (tw > maxW) ctx.scale(maxW / tw, maxW / tw);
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
function drawFlyGems() {
  if (!fx.flyGems) return;
  for (let i = fx.flyGems.length - 1; i >= 0; i--) {
    const f = fx.flyGems[i], t = (time - f.t0) / 0.7;
    if (t < 0) { drawGem(f.x - L.cell / 2, f.y - L.cell / 2, L.cell, 1, 1.15); continue; }
    if (t >= 1) { fx.flyGems.splice(i, 1); fx.goalPulse = time; Audio.pop(9); continue; }
    const e = t * t * (3 - 2 * t);
    const tx = L.hx - 40, ty = L.scoreY;
    const x = f.x + (tx - f.x) * e, y = f.y + (ty - f.y) * e - Math.sin(e * Math.PI) * 120;
    drawGem(x - L.cell / 2, y - L.cell / 2, L.cell, 1, 1.2 - e * 0.4);
  }
}
function drawLevelHud() {
  const g = game.goal;
  ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
  ctx.font = '900 20px Nunito, system-ui, sans-serif'; ctx.fillStyle = '#ffd60a';
  ctx.fillText(T.level + ' ' + game.level, L.lx, L.sat + 34);
  ctx.font = '800 15px Nunito, system-ui, sans-serif'; ctx.fillStyle = 'rgba(255,255,255,.75)';
  ctx.fillText(String(game.score), L.lx, L.sat + 58);
  const pulseT = fx.goalPulse ? time - fx.goalPulse : 9;
  const sc = 1 + (pulseT < 0.25 ? Math.sin(pulseT / 0.25 * Math.PI) * 0.25 : 0);
  ctx.save(); ctx.translate(L.hx, L.scoreY); ctx.scale(sc, sc);
  ctx.textAlign = 'center'; ctx.font = '900 40px Nunito, system-ui, sans-serif';
  ctx.lineJoin = 'round'; ctx.lineWidth = 7; ctx.strokeStyle = 'rgba(0,0,0,.25)';
  const have = g.type === 'score' ? Math.round(displayScore) : g.have;
  const str = have + '/' + g.target;
  if (g.type === 'gems') drawGem(-ctx.measureText(str).width / 2 - 50, -22, 44);
  else if (g.type === 'prisma') { ctx.font = '36px system-ui'; ctx.fillText('🌈', -ctx.measureText(str).width / 2 - 34, 2); ctx.font = '900 40px Nunito, system-ui, sans-serif'; }
  ctx.strokeText(str, 10, 0); ctx.fillStyle = '#fff'; ctx.fillText(str, 10, 0);
  ctx.restore();
  // progress bar
  const bw = Math.min(220, L.colW * 0.8), bh = 8, bx = L.hx - bw / 2, by = L.scoreY + 30;
  roundRect(bx, by, bw, bh, 4); ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.fill();
  const k = Math.min(1, have / g.target);
  if (k > 0) { roundRect(bx, by, Math.max(bh, bw * k), bh, 4); ctx.fillStyle = '#33d17a'; ctx.fill(); }
}
function drawHud() {
  if (game.level && game.goal) { drawLevelHud(); drawCombo(); return; }
  const best = Math.max(game.bestAtStart, game.score);
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.font = '800 20px Nunito, system-ui, sans-serif';
  ctx.fillStyle = '#ffd60a';
  ctx.fillText('👑 ' + best, L.lx, L.sat + 34);
  if (game.daily) { ctx.fillStyle = '#9fb4ff'; ctx.font = '800 14px Nunito, system-ui, sans-serif'; ctx.fillText(T.dailyTitle, L.lx, L.sat + 58); }
  // score
  displayScore += (game.score - displayScore) * 0.18;
  if (Math.abs(game.score - displayScore) < 0.5) displayScore = game.score;
  const pulse = 1 + Math.min(0.25, (game.score - displayScore) / 400);
  ctx.save(); ctx.translate(L.hx, L.scoreY); ctx.scale(pulse, pulse);
  ctx.textAlign = 'center';
  ctx.font = '900 48px Nunito, system-ui, sans-serif';
  ctx.lineWidth = 8; ctx.strokeStyle = 'rgba(0,0,0,.25)'; ctx.lineJoin = 'round';
  const str = String(Math.round(displayScore));
  ctx.strokeText(str, 0, 0);
  ctx.fillStyle = game.score > game.bestAtStart && game.bestAtStart > 0 ? '#ffd60a' : '#fff';
  ctx.fillText(str, 0, 0);
  ctx.restore();
  drawCombo();
}
function drawCombo() {
  const pv = drag && drag.valid && drag.preview;
  if (pv && pv.prisma.length) {
    ctx.save(); ctx.translate(L.cx, L.by - 16); const sc = 1 + Math.sin(time * 10) * 0.06; ctx.scale(sc, sc);
    ctx.font = '900 20px Nunito, system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const str = '🌈 PRISMA! 🌈'; const w = ctx.measureText(str).width;
    const g = ctx.createLinearGradient(-w / 2, 0, w / 2, 0);
    COLORS.forEach((c, j) => g.addColorStop(((j / COLORS.length) + time * 0.8) % 1, c.light));
    ctx.lineWidth = 5; ctx.strokeStyle = '#2a0a5a'; ctx.lineJoin = 'round'; ctx.strokeText(str, 0, 0);
    ctx.fillStyle = g; ctx.fillText(str, 0, 0); ctx.restore();
    return;
  }
  if (game.combo >= 2) {
    const left = 3 - game.sinceClear;
    ctx.textAlign = 'center';
    ctx.font = '900 16px Nunito, system-ui, sans-serif';
    const y = L.by - 16;
    const label = '🔥 ' + T.combo + ' x' + game.combo;
    ctx.fillStyle = '#ffb347'; ctx.fillText(label, L.cx, y);
    for (let i = 0; i < 3; i++) {
      ctx.fillStyle = i < left ? '#ff7a1a' : 'rgba(255,255,255,.18)';
      ctx.beginPath(); ctx.arc(L.cx + 72 + i * 12, y, 4, 0, Math.PI * 2); ctx.fill();
    }
  }
}

const menuBlocks = Array.from({ length: 16 }, (_, i) => ({ x: Math.random(), y: Math.random(), s: 18 + Math.random() * 34, v: 12 + Math.random() * 26, r: Math.random() * 6, vr: (Math.random() - 0.5) * 0.6, c: i % 6 }));
function drawMenuBlocks(dt) {
  for (const b of menuBlocks) {
    b.y -= b.v * dt / H; b.r += b.vr * dt;
    if (b.y < -0.1) { b.y = 1.1; b.x = Math.random(); }
    ctx.save(); ctx.globalAlpha = 0.28; ctx.translate(b.x * W, b.y * H); ctx.rotate(b.r);
    ctx.drawImage(blockSprite(COLORS[b.c], 40), -b.s / 2, -b.s / 2, b.s, b.s); ctx.restore();
  }
  ctx.globalAlpha = 1;
}
// ---------------------------------------------------------------- main loop
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now; time += dt;
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  drawBackground();
  if (!game || state === 'menu') { drawMenuBlocks(dt); drawParticles(dt); }
  if (game && state !== 'menu') {
    ctx.save();
    if (fx.shake > 0.2) { ctx.translate((Math.random() - 0.5) * fx.shake, (Math.random() - 0.5) * fx.shake); fx.shake *= Math.pow(0.0015, dt); } else fx.shake = 0;
    drawBoard();
    drawBeams();
    drawDying();
    drawTray();
    drawParticles(dt);
    ctx.restore();
    drawHud();
    drawFlyGems();
    drawHint();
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
  if (!game) return;
  if (game.over) { store.del(saveKey(game)); return; }
  const data = { milestone: game.milestone || 0, recordShown: !!game.recordShown, level: game.level, gems: game.gems, goal: game.goal, gemsGot: game.gemsGot, tray: game.tray.map(p => p && { s: p.shape.id, c: p.color, g: p.gem }), grid: game.grid, score: game.score, combo: game.combo, sinceClear: game.sinceClear, moves: game.moves, lines: game.lines, prismas: game.prismas, maxCombo: game.maxCombo, revived: game.revived, day: todayKey() };
  store.set(saveKey(game), data);
}
function loadGame(daily, level = 0) {
  const d = store.get(level ? 'level_save' : daily ? 'daily_save' : 'save', null);
  if (!d || !d.grid || d.grid.length !== N * N) return false;
  if (level && d.level !== level) return false;
  if (daily && d.day !== todayKey()) return false;
  rand = daily ? mulberry32(hashStr('prisma-' + todayKey() + '-' + d.moves)) : Math.random;
  game = { grid: d.grid, gems: d.gems || new Array(N * N).fill(0), goal: d.goal || null, gemsGot: d.gemsGot || 0, level, tray: d.tray.map(t => t && SHAPES[t.s] ? { shape: SHAPES[t.s], color: t.c, appear: 0, gem: t.g === undefined ? -1 : t.g } : null), score: d.score, combo: d.combo, sinceClear: d.sinceClear, moves: d.moves, lines: d.lines, prismas: d.prismas, maxCombo: d.maxCombo, revived: d.revived, daily, over: false, won: false, bestAtStart: level ? (stats.levelBest[level] || 0) : daily ? stats.dailyBest : stats.best };
  fx.particles.length = fx.texts.length = fx.dying.length = fx.rings.length = fx.beams.length = 0; fx.pops.clear();
  fx.flyGems = []; game.milestone = d.milestone || 0; game.recordShown = !!d.recordShown;
  if (game.tray.every(t => !t)) refillTray();
  displayScore = game.score;
  layoutTray();
  return true;
}

// ---------------------------------------------------------------- screens
const $ = id => document.getElementById(id);
function show(id) { document.querySelectorAll('.screen').forEach(s => s.classList.toggle('visible', s.id === id)); $('hud-buttons').style.display = id ? 'none' : ''; hammerMode = false; setTimeout(refreshBoosters, 0); }
const toastQ = [];
function toast(msg) { toastQ.push(msg); if (toastQ.length === 1) nextToast(); }
function nextToast() {
  if (!toastQ.length) return;
  const t = $('toast'); t.textContent = toastQ[0]; t.classList.add('show');
  setTimeout(() => { t.classList.remove('show'); setTimeout(() => { toastQ.shift(); nextToast(); }, 320); }, 1700);
}

function buildLogo() {
  const el = $('logo'); el.innerHTML = '';
  [...'PRISMA'].forEach((ch, i) => {
    const s = document.createElement('span'); s.textContent = ch;
    s.style.background = `linear-gradient(180deg, ${COLORS[i].light}, ${COLORS[i].base})`;
    s.style.animationDelay = (i * 0.12) + 's';
    el.appendChild(s);
  });
}
function untilMidnight() {
  const n = new Date(), m = new Date(n); m.setHours(24, 0, 0, 0);
  const min = Math.max(1, Math.round((m - n) / 60000));
  return min >= 60 ? Math.floor(min / 60) + ' h ' + (min % 60) + ' min' : min + ' min';
}
setInterval(() => { if (state === 'menu') refreshStart(); }, 30000);
function updateStreak() {
  const today = todayKey();
  if (stats.lastDay === today) return;
  const y = new Date(); y.setDate(y.getDate() - 1);
  const yk = y.getFullYear() + '-' + (y.getMonth() + 1) + '-' + y.getDate();
  stats.streak = stats.lastDay === yk ? stats.streak + 1 : 1;
  const bonus = Math.min(100, 20 * stats.streak);
  stats.coins += bonus;
  stats.lastDay = today; saveStats();
  setTimeout(checkAch, 2600);
  setTimeout(() => { toast('🔥 ' + T.dayBonus.replace('%', stats.streak) + ' +' + bonus + ' 🪙'); Audio.pop(8); }, 700);
}
function refreshStart() {
  $('start-streak').textContent = stats.streak > 0 ? '🔥 ' + stats.streak + ' ' + (stats.streak === 1 ? T.streak1 : T.streak) : '';
  ensureMissions();
  $('coins').textContent = stats.coins;
  const open = stats.missions.list.filter(m => !m.done).length;
  $('mission-badge').textContent = open || '';
  $('endless-info').textContent = stats.best > 0 ? '👑 ' + stats.best : '';
  $('level-label').textContent = T.level.toUpperCase() + ' ' + stats.level;
  const ch = Math.ceil(stats.level / 10), inCh = (stats.level - 1) % 10;
  $('level-info').textContent = goalText(levelGoal(stats.level));
  $('chapter').innerHTML = `<span>${T.chapter} ${ch}</span><span class="dots">${Array.from({ length: 10 }, (_, i) => `<i class="${i < inCh ? 'on' : ''}"></i>`).join('')}</span><span>🎁</span>`;
  $('daily-info').textContent = stats.dailyDay === todayKey() ? '👑 ' + stats.dailyBest + ' · ' + T.newIn.replace('%', untilMidnight()) : T.dailyNew;
}
function goMenu() { state = 'menu'; refreshStart(); show('screen-start'); }
function drawHint() {
  if (!game || !game.hint || state !== 'play' || drag) return;
  const i = game.tray.findIndex(t => t);
  if (i < 0) return;
  const p = game.tray[i];
  const t = (time % 2.2) / 2.2;
  const k = t < 0.15 ? 0 : t > 0.75 ? 1 : (t - 0.15) / 0.6;
  const e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
  const tx = L.bx + L.bs / 2, ty = L.by + L.bs * 0.62;
  const x = p.cx + (tx - p.cx) * e, y = p.cy + (ty - p.cy) * e;
  const a = t > 0.85 ? (1 - t) / 0.15 : Math.min(1, t / 0.1);
  if (k > 0) drawPiece(p, x, y - L.cell * 1.9 * e, L.trayScale + (1 - L.trayScale) * e, 0.5 * a);
  ctx.globalAlpha = a;
  ctx.font = (L.cell * 1.2) + 'px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'top';
  ctx.fillText('👆', x + L.cell * 0.3, y + 4);
  ctx.globalAlpha = 1;
}
function startGame(daily, level = 0) {
  Audio.unlock(); Audio.click(); if (settings.music) Audio.startMusic();
  updateStreak();
  if (daily && stats.dailyDay !== todayKey()) { stats.dailyDay = todayKey(); stats.dailyBest = 0; saveStats(); }
  if (!loadGame(daily, level)) newGame(daily, level);
  state = 'play'; show(null);
  if (!game.tray.some(p => p && fitsAnywhere(game.grid, p.shape))) { checkOver(); return; }
  if (!stats.tutorial) { stats.tutorial = true; saveStats(); show('screen-howto'); state = 'pause'; game.hint = true; }
}
function showGameOver() {
  if (!game) return;
  state = 'over';
  stats.games++;
  track('games', 1); if (!game.level) track('score', game.score);
  const earned = Math.floor(game.score / 40) - (game.coinsPaid || 0);
  if (earned > 0) { stats.coins += earned; game.coinsPaid = (game.coinsPaid || 0) + earned; }
  $('over-coins').textContent = earned > 0 ? '+' + earned + ' 🪙' : '';
  const isDaily = game.daily, lvl = game.level;
  const prevBest = lvl ? Infinity : isDaily ? stats.dailyBest : stats.best;
  const newBest = game.score > prevBest;
  if (lvl) {} else if (isDaily) stats.dailyBest = Math.max(stats.dailyBest, game.score); else stats.best = Math.max(stats.best, game.score);
  saveStats(); checkAch();
  store.del(saveKey(game));
  $('over-title').textContent = lvl ? T.levelFail : newBest && game.score > 0 ? T.newBest : T.gameover;
  $('over-title').classList.toggle('newbest', newBest && game.score > 0);
  $('over-score').textContent = game.score;
  $('over-best').parentNode.style.display = lvl ? 'none' : '';
  $('over-best').textContent = isDaily ? stats.dailyBest : stats.best;
  $('over-stats').innerHTML = `<div><b>${game.lines}</b>${T.lines}</div><div><b>${game.prismas}</b>${T.prismas}</div><div><b>x${game.maxCombo}</b>${T.maxCombo}</div>`;
  const miss = prevBest - game.score;
  if (lvl) {
    const g = game.goal, left = g.target - g.have;
    $('over-score').textContent = (g.type === 'score' ? game.score : g.have) + '/' + g.target;
    $('over-miss').textContent = left > 0 && left <= Math.max(2, g.target * 0.3) ? T.almost.replace('%', left + ' ' + goalUnit(g, left)) : '';
  } else $('over-miss').textContent = !newBest && miss > 0 && miss < prevBest * 0.35 ? T.missBy.replace('%', miss) : '';
  const so = $('btn-shuffle-over');
  so.style.display = !game.daily && ((stats.boosters.shuffle || 0) > 0 || stats.coins >= BOOST_PRICE.shuffle) ? '' : 'none';
  $('so-sub').textContent = (stats.boosters.shuffle || 0) > 0 ? '×' + stats.boosters.shuffle : '🪙 ' + BOOST_PRICE.shuffle;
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
    return { shape: sh, color: pickColor(game.grid), appear: time + i * 0.1, gem: -1 };
  });
  // and blast the most crowded row so the player can breathe
  let bestRow = -1, bestCnt = -1;
  for (let y = 0; y < N; y++) { let c = 0; for (let x = 0; x < N; x++) if (game.grid[idx(x, y)] !== -1) c++; if (c > bestCnt) { bestCnt = c; bestRow = y; } }
  let bestCol = -1; bestCnt = -1;
  for (let x = 0; x < N; x++) { let c = 0; for (let y = 0; y < N; y++) if (game.grid[idx(x, y)] !== -1) c++; if (c > bestCnt) { bestCnt = c; bestCol = x; } }
  for (let k = 0; k < N * N; k++) {
    const x = k % N, y = (k / N) | 0;
    if ((y === bestRow || x === bestCol) && game.grid[k] !== -1) {
      const d = 0.3 + Math.abs(x - bestCol) * 0.03 + Math.abs(y - bestRow) * 0.03;
      fx.dying.push({ x: L.bx + 6 + x * L.cell, y: L.by + 6 + y * L.cell, color: game.grid[k], t0: time + d });
      if (game.gems[k]) collectGem(k, L.bx + 6 + x * L.cell, L.by + 6 + y * L.cell, d);
      game.grid[k] = -1;
    }
  }
  stats.games--; saveStats();
  if (game.goal && game.goal.have >= game.goal.target) { layoutTray(); state = 'play'; show(null); winLevel(); return; }
  layoutTray();
  state = 'play'; show(null);
  Audio.prisma(); fx.shake = 10;
  saveGame();
}

$('btn-play').onclick = () => startGame(false);
$('btn-daily').onclick = () => startGame(true);
$('btn-pause').onclick = () => { if (state === 'play') { Audio.click(); state = 'pause'; refreshToggles(); show('screen-pause'); } };
$('btn-resume').onclick = () => { Audio.click(); state = 'play'; show(null); };
$('btn-restart').onclick = () => { Audio.click(); store.del(saveKey(game)); newGame(game.daily, game.level); state = 'play'; show(null); };
$('btn-home').onclick = () => { Audio.click(); goMenu(); };
$('btn-home2').onclick = () => { Audio.click(); goMenu(); };
$('btn-again').onclick = () => { newGame(game.daily, game.level); state = 'play'; show(null); Audio.click(); };
$('btn-level').onclick = () => startGame(false, stats.level);
$('btn-next').onclick = () => startGame(false, stats.level);
$('btn-home3').onclick = () => { Audio.click(); goMenu(); };
function goalUnit(g, n) { return g.type === 'gems' ? '💎' : g.type === 'prisma' ? (n === 1 ? 'Prisma' : T.prismas) : T.pointsWord; }
function goalText(g) { return (g.type === 'gems' ? T.goalGems : g.type === 'prisma' ? T.goalPrisma : T.goalScore).replace('%', g.target); }
function showWin() {
  state = 'over';
  $('win-title').textContent = T.level + ' ' + game.level;
  $('win-score').textContent = game.score;
  $('win-coins').textContent = '+' + game.coinsWon + ' 🪙' + (game.chest ? '  ·  🎁 ' + T.chest + ' +' + game.chest + ' 🪙' : '');
  if (game.chest) { confetti(); setTimeout(() => Audio.record(), 300); }
  $('win-next').textContent = T.level + ' ' + stats.level + ': ' + goalText(levelGoal(stats.level));
  show('screen-win');
}
$('btn-revive').onclick = () => revive();
$('btn-shuffle-over').onclick = () => {
  if (!game || !useBooster('shuffle', true)) return;
  game.over = false; game.greyOrder = null; stats.games--; saveStats();
  state = 'play'; show(null);
  refillTray(true); Audio.clear(1, 3); saveGame();
  setTimeout(() => { if (state === 'play') checkOver(); }, 50);
};
$('btn-share').onclick = async () => {
  Audio.click();
  const text = game.level ? T.shareLevel.replace('%', game.level) : T.shareText.replace('%', game.score);
  const url = location.href.split('#')[0];
  try {
    if (navigator.share) { await navigator.share({ title: 'PRISMA', text, url }); return; }
  } catch (e) { if (e && e.name === 'AbortError') return; }
  try { await navigator.clipboard.writeText(text + ' ' + url); toast(T.copied); } catch (e) {}
};
$('btn-howto').onclick = () => { Audio.click(); show('screen-howto'); };
$('btn-howto-ok').onclick = () => { Audio.click(); if (game && state === 'pause') { state = 'play'; show(null); } else goMenu(); };
function renderMissions() {
  ensureMissions();
  $('mission-list').innerHTML = stats.missions.list.map(m => `<div class="mission ${m.done ? 'done' : ''}"><div class="mt">${missionText(m)}<div class="bar"><i style="width:${Math.round(m.have / m.n * 100)}%"></i></div></div><div class="rw">${m.done ? '✔' : m.have + '/' + m.n}<br>+60 🪙</div></div>`).join('')
    + `<div class="mission-sub">⏳ ${T.newIn.replace('%', untilMidnight())}</div>`
    + `<h3 class="ach-h">🏅 ${T.achievements}</h3>`
    + ACH.map(([id, de, en, rw, prog]) => { const [h, n] = prog(); const done = stats.ach && stats.ach[id]; const k = Math.min(1, Math.max(0, h) / n);
      return `<div class="mission ach ${done ? 'done' : ''}"><div class="mt">${LANG === 'de' ? de : en}<div class="bar"><i style="width:${Math.round(k * 100)}%"></i></div></div><div class="rw">${done ? '✔' : '+' + rw + ' 🪙'}</div></div>`; }).join('');
}
function skinPreview(skin) {
  const c = document.createElement('canvas'); const w = 84, h = 56; c.width = w * DPR; c.height = h * DPR;
  const g = c.getContext('2d'); const sz = 26;
  [[0, 0, 0], [1, 0, 4], [2, 0, 3], [0, 1, 5], [1, 1, 2], [2, 1, 1]].forEach(([x, y, col]) => g.drawImage(blockSprite(COLORS[col], sz, skin), (3 + x * sz) * DPR, (2 + y * sz) * DPR, sz * DPR, sz * DPR));
  return c;
}
function renderShop() {
  $('shop-coins').textContent = stats.coins;
  renderThemes();
  const list = $('shop-list'); list.innerHTML = '';
  SKINS.forEach(sk => {
    const owned = stats.skins.includes(sk.id), active = settings.skin === sk.id;
    const b = document.createElement('button');
    b.className = 'skin' + (active ? ' active' : '') + (!owned ? ' locked' : '') + (!owned && stats.coins < sk.price ? ' cant' : '');
    b.appendChild(skinPreview(sk.id));
    const nm = document.createElement('div'); nm.textContent = sk[LANG]; b.appendChild(nm);
    const pr = document.createElement('div'); pr.className = 'pr'; pr.textContent = active ? '✔ ' + T.equipped : owned ? T.equip : '🪙 ' + sk.price; b.appendChild(pr);
    b.onclick = () => {
      if (!owned) {
        if (stats.coins < sk.price) { toast(T.notEnough); Audio.bad(); return; }
        stats.coins -= sk.price; stats.skins.push(sk.id); saveStats(); Audio.record(); confetti(); checkAch();
      } else Audio.click();
      settings.skin = sk.id; store.set('settings', settings); spriteCache = new Map();
      renderShop(); refreshStart();
    };
    list.appendChild(b);
  });
}
function renderThemes() {
  const list = $('theme-list'); list.innerHTML = '';
  THEMES.forEach(th => {
    const owned = stats.themes.includes(th.id), active = (settings.theme || 'night') === th.id;
    const b = document.createElement('button');
    b.className = 'skin' + (active ? ' active' : '') + (!owned && stats.coins < th.price ? ' cant' : '');
    const sw = document.createElement('div'); sw.className = 'theme-sw';
    sw.style.background = `linear-gradient(180deg, ${th.g[0]}, ${th.g[1]} 55%, ${th.g[2]})`;
    sw.innerHTML = `<i style="background:${th.board}"></i>`;
    b.appendChild(sw);
    const nm = document.createElement('div'); nm.textContent = th[LANG]; b.appendChild(nm);
    const pr = document.createElement('div'); pr.className = 'pr'; pr.textContent = active ? '✔ ' + T.equipped : owned ? T.equip : '🪙 ' + th.price; b.appendChild(pr);
    b.onclick = () => {
      if (!owned) {
        if (stats.coins < th.price) { toast(T.notEnough); Audio.bad(); return; }
        stats.coins -= th.price; stats.themes.push(th.id); saveStats(); Audio.record(); checkAch();
      } else Audio.click();
      settings.theme = th.id; store.set('settings', settings);
      renderShop(); refreshStart();
    };
    list.appendChild(b);
  });
}
$('btn-missions').onclick = () => { Audio.click(); renderMissions(); show('screen-missions'); };
$('btn-shop').onclick = () => { Audio.click(); renderShop(); show('screen-shop'); };
$('btn-missions-ok').onclick = () => { Audio.click(); goMenu(); };
$('btn-shop-ok').onclick = () => { Audio.click(); goMenu(); };
function refreshToggles() {
  $('tg-sound').textContent = T.sound; $('tg-sound').classList.toggle('off', !settings.sound);
  $('tg-vibe').textContent = T.vibe; $('tg-vibe').classList.toggle('off', !settings.vibe);
  $('tg-music').textContent = T.music; $('tg-music').classList.toggle('off', !settings.music);
  $('tg-sym').textContent = T.symbols; $('tg-sym').classList.toggle('off', !settings.symbols);
}
$('tg-sound').onclick = () => { settings.sound = !settings.sound; store.set('settings', settings); refreshToggles(); Audio.click(); };
$('tg-music').onclick = () => { settings.music = !settings.music; store.set('settings', settings); refreshToggles(); if (settings.music) Audio.startMusic(); else Audio.stopMusic(); };
$('tg-sym').onclick = () => { settings.symbols = !settings.symbols; store.set('settings', settings); spriteCache = new Map(); refreshToggles(); Audio.click(); };
$('tg-vibe').onclick = () => { settings.vibe = !settings.vibe; store.set('settings', settings); refreshToggles(); vibrate(20); };
document.addEventListener('visibilitychange', () => { if (document.hidden) { Audio.stopMusic(); if (state === 'play') { state = 'pause'; refreshToggles(); show('screen-pause'); } } else if (settings.music && state !== 'menu') Audio.startMusic(); });

window.addEventListener('resize', resize);
resize();
buildLogo();
updateStreak();
refreshStart();
show('screen-start');
requestAnimationFrame(frame);

if ('serviceWorker' in navigator && location.protocol.startsWith('http') && window.self === window.top) {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}

// test hooks
window.__prisma = { get game() { return game; }, SHAPES, COLORS, place, canPlace, analyzeLines, refillTray, get state() { return state; }, set state(v) { state = v; }, startGame, newGame, L, solvable, fx };
})();
