// Regression tests: node tests/run.js  (needs Playwright + Chromium installed)
const { chromium } = require('playwright');
const path = require('path');
const url = 'file://' + path.resolve(__dirname, '..', 'index.html');
let fails = 0;
const ok = (cond, name) => { console.log((cond ? '  ✔ ' : '  ✘ ') + name); if (!cond) fails++; };

(async () => {
  const b = await chromium.launch();
  const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, locale: 'de-DE' })).newPage();
  const errors = []; p.on('pageerror', e => errors.push(e.message));
  await p.goto(url);
  await p.evaluate(() => localStorage.setItem('prisma_stats', JSON.stringify({ tutorial: true, lastDay: 'x' })));
  await p.reload();

  console.log('Logic');
  const r = await p.evaluate(() => {
    const P = window.__prisma, out = {};
    const g = new Array(64).fill(-1);
    for (let x = 0; x < 8; x++) g[x] = 2;                       // mono row 0
    for (let x = 0; x < 8; x++) g[8 + x] = x % 2;               // mixed row 1
    for (let x = 0; x < 8; x++) g[16 + x] = x === 3 ? 7 : 4;    // row 2 with a wild
    for (let x = 0; x < 7; x++) g[24 + x] = 5;                  // row 3 not full
    for (let x = 0; x < 8; x++) g[32 + x] = x === 0 ? 6 : 3;    // row 4 with a stone
    const a = P.analyzeLines(g);
    out.rows = a.rows; out.prisma = a.prisma.sort();
    out.canPlace = P.canPlace(g, P.SHAPES[0], 7, 3) && !P.canPlace(g, P.SHAPES[0], 0, 0);
    return out;
  });
  ok(JSON.stringify(r.rows) === '[0,1,2,4]', 'full rows detected');
  ok(JSON.stringify(r.prisma) === '[2,4]', 'mono rows (incl. wild) are PRISMA, stones/mixed are not');
  ok(r.canPlace, 'canPlace respects occupied cells');

  const s = await p.evaluate(() => {
    const P = window.__prisma; P.newGame(false); P.state = 'play';
    const g = P.game; g.grid.fill(-1);
    for (let x = 0; x < 7; x++) g.grid[x] = 1;                  // orange row missing last cell
    g.grid[63] = 1; g.grid[50] = 3;                              // loose orange + green
    g.tray[0] = { shape: P.SHAPES[0], color: 1, gem: -1, appear: 0 };
    P.place(0, 7, 0);
    return { score: g.score, orange: g.grid.filter(v => v === 1).length, green: g.grid.filter(v => v === 3).length, prismas: g.prismas };
  });
  ok(s.prismas === 1 && s.orange === 0 && s.green === 1, 'PRISMA clears all blocks of that colour only');
  ok(s.score > 150, 'PRISMA scores a bonus');

  console.log('Flow');
  await p.reload();
  await p.click('#btn-play'); await p.waitForTimeout(200);
  ok(await p.evaluate(() => window.__prisma.state) === 'play', 'endless starts');
  await p.click('#btn-pause'); ok(await p.isVisible('#screen-pause.visible'), 'pause opens');
  await p.click('#btn-home'); await p.click('#btn-level'); await p.waitForTimeout(200);
  ok(await p.evaluate(() => window.__prisma.game.level === 1 && !!window.__prisma.game.goal), 'level 1 has a goal');
  await p.click('#btn-pause'); await p.click('#btn-home'); await p.click('#btn-shop');
  ok(await p.locator('#shop-list .skin').count() === 6, 'shop lists 6 skins');
  ok(errors.length === 0, 'no page errors ' + (errors.length ? JSON.stringify(errors) : ''));
  await b.close();
  console.log(fails ? `\n${fails} FAILED` : '\nall passed');
  process.exit(fails ? 1 : 0);
})();
