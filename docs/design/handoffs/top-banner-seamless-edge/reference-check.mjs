// Verifies reference.html against SPEC.md scenarios and regenerates screenshots/ (system Chrome, no network).
// reference.html is self-contained, so it is opened from disk; every non-file/data request is blocked.
// Run from the repo root:  node docs/design/handoffs/top-banner-seamless-edge/reference-check.mjs [--no-shots]
import path from 'node:path'; import fs from 'node:fs'; import { createRequire } from 'node:module'; import { pathToFileURL } from 'node:url';
const require = createRequire(path.join(process.cwd(), 'package.json'));
const { chromium } = require('playwright');
const DIR = 'docs/design/handoffs/top-banner-seamless-edge', SHOTS = DIR + '/screenshots';
const BASE = pathToFileURL(path.resolve(DIR, 'reference.html')).href;
const shots = !process.argv.includes('--no-shots');
fs.mkdirSync(SHOTS, { recursive: true });
const b = await chromium.launch({ channel: 'chrome', headless: true });
const rep = [], errs = [];
const ok = (c, m) => { rep.push((c ? 'PASS ' : 'FAIL ') + m); };

async function open(w, extra = {}) {
  const ctx = await b.newContext({ viewport: { width: w, height: w < 768 ? 812 : 900 }, deviceScaleFactor: 1, isMobile: w < 768, hasTouch: w < 768, ...extra });
  await ctx.route('**/*', (r) => (/^(file|data):/.test(r.request().url()) ? r.continue() : r.abort()));
  const p = await ctx.newPage();
  p.on('pageerror', (e) => errs.push(`${w} ${e.message}`));
  p.on('console', (m) => m.type() === 'error' && errs.push(`${w} ${m.text()}`));
  return { ctx, p };
}
const go = async (p, q) => { await p.goto(`${BASE}?${q}&bar=0`, { waitUntil: 'load' }); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(80); };
const shot = async (p, name, h) => shots && p.screenshot({ path: `${SHOTS}/${name}.png`, clip: { x: 0, y: 0, width: p.viewportSize().width, height: h ?? (p.viewportSize().width < 768 ? 360 : 300) } });

const lum = (rgb) => { const c = rgb.match(/[\d.]+/g).slice(0, 3).map((v) => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }); return .2126 * c[0] + .7152 * c[1] + .0722 * c[2]; };
const contrast = (a, c) => { const [x, y] = [lum(a), lum(c)].sort((m, n) => n - m); return (x + .05) / (y + .05); };
const probe = (p) => p.evaluate(() => {
  const r = (e) => { if (!e) return null; const b = e.getBoundingClientRect(); return { l: b.left, r: b.right, t: b.top, b: b.bottom, w: b.width, h: b.height }; };
  const band = document.querySelector('.ad-band');
  const cs = band && getComputedStyle(band);
  const creative = document.querySelector('.ad-band .creative');
  const labels = [...document.querySelectorAll('.ad-margin, .ad-label-row')].filter((e) => getComputedStyle(e).display !== 'none').map((e) => {
    const range = document.createRange(); range.selectNodeContents(e); const t = range.getBoundingClientRect();
    return { kind: e.classList.contains('ad-label-row') ? 'row' : e.classList.contains('right') ? 'right' : 'left', text: e.textContent, l: t.left, r: t.right, t: e.getBoundingClientRect().top, b: e.getBoundingClientRect().bottom, color: getComputedStyle(e).color };
  });
  const clipped = [...document.querySelectorAll('.ad-band .creative > span')].some((s) => { const x = s.getBoundingClientRect(); const c = creative.getBoundingClientRect(); return x.width > 0 && (x.right > c.right + 1 || x.left < c.left - 1); });
  return { overflowX: document.documentElement.scrollWidth > innerWidth, band: r(band), creative: r(creative), frame: r(document.querySelector('.ad-band .ad-frame')), labels, clipped,
    edgeL: cs?.getPropertyValue('--edge-l').trim(), edgeR: cs?.getPropertyValue('--edge-r').trim(),
    pill: r(document.querySelector('.mh-inner')), main: r(document.querySelector('main')), t: getComputedStyle(document.documentElement).getPropertyValue('--scroll-t').trim() };
});

const widths = [320, 375, 768, 1024, 1280, 1399, 1400, 1440];
const pages = ['home', 'stories', 'article', 'about', 'lookbook'];
const ads = ['0', '1', '2', 'unknown', 'none'];
const fails = { overflow: [], clip: [], label: [], contrast: [], flush: [], frame: [] };
for (const w of widths) {
  const { ctx, p } = await open(w);
  for (const pg of pages) for (const ad of ads) {
    await go(p, `page=${pg}&ad=${ad}`);
    const g = await probe(p);
    const tag = `${w}/${pg}/ad=${ad}`;
    if (g.overflowX) fails.overflow.push(tag);
    if (g.clipped) fails.clip.push(tag);
    if (ad === 'none') { if (g.band) fails.frame.push(`${tag}: band rendered without an ad`); continue; }
    const expectW = w < 640 ? 320 : ad === '2' ? 728 : 970;
    if (Math.abs(g.frame.w - Math.min(expectW, w)) > 1 && !(w >= 640 && w < expectW)) fails.frame.push(`${tag}: frame ${g.frame.w}px, expected ${expectW}`);
    if (Math.abs(g.frame.l + g.frame.w / 2 - w / 2) > 1) fails.frame.push(`${tag}: creative not centred`);
    if (ad !== 'unknown' && Math.abs(g.band.l) + Math.abs(g.band.r - w) > 1) fails.frame.push(`${tag}: band not full-bleed`);
    const margin = g.labels.filter((l) => l.kind !== 'row');
    const row = g.labels.find((l) => l.kind === 'row');
    if (w >= 1400 && (margin.length !== 2 || row)) fails.label.push(`${tag}: expected margin labels`);
    if (w < 1400 && (!row || margin.length)) fails.label.push(`${tag}: expected label row`);
    for (const l of margin) if (l.r > g.creative.l - 16 && l.l < g.creative.r + 16) fails.label.push(`${tag}: margin label touches creative`);
    if (row && (row.b > g.creative.t + 1 || Math.abs(row.l - g.creative.l - (w < 640 || ad === 'unknown' ? 0 : 12)) > 2 && w >= 990)) fails.label.push(`${tag}: label row misplaced`);
    for (const l of g.labels) { const bg = l.kind === 'right' ? g.edgeR : g.edgeL; const c = contrast(l.color, bg); if (c < 4.5) fails.contrast.push(`${tag}: "${l.text}" ${c.toFixed(2)}:1`); }
    if (pg === 'home' && Math.abs(g.main.t - g.band.b) > 1) fails.flush.push(`${tag}: hero ${g.main.t - g.band.b}px below band`);
  }
  await ctx.close();
}
ok(!fails.overflow.length, `V09 no horizontal overflow, 320–1440 × 5 pages × 5 banner states ${fails.overflow.slice(0, 3).join('; ')}`);
ok(!fails.clip.length, `V09 creative content never clipped ${fails.clip.slice(0, 3).join('; ')}`);
ok(!fails.frame.length, `V01/V04/V07 band full-bleed, creative centred at file width (970/728/320) ${fails.frame.slice(0, 3).join('; ')}`);
ok(!fails.label.length, `V05 labels: margins ≥1400, one row above the creative <1400, never touching it ${fails.label.slice(0, 3).join('; ')}`);
ok(!fails.contrast.length, `V05/V06 every label ≥4.5:1 against the band behind it ${fails.contrast.slice(0, 3).join('; ')}`);
ok(!fails.flush.length, `V01 Home hero starts flush under the band ${fails.flush.slice(0, 3).join('; ')}`);

// Screenshots (named in SPEC.md) + scroll / docking / no-banner checks.
{
  const { ctx, p } = await open(1440);
  for (const pg of pages) { await go(p, `page=${pg}&ad=0`); await shot(p, `desktop-${pg}-1440`); }
  await go(p, 'page=home&ad=0');
  for (const [y, name] of [[260, 'desktop-home-scrolling-1440'], [700, 'desktop-home-docked-1440']]) { await p.evaluate((v) => scrollTo(0, v), y); await p.waitForTimeout(120); await shot(p, name); }
  const dockedHome = await probe(p);
  ok(dockedHome.t === '1' && dockedHome.pill.t >= 0 && dockedHome.pill.t <= 16, `V02 Home: masthead docked at top after scrolling (top ${dockedHome.pill.t}px)`);
  await go(p, 'page=stories&ad=0');
  const g0 = await probe(p);
  await p.evaluate((v) => scrollTo(0, v), Math.round(g0.band.b) - 1); await p.waitForTimeout(80);
  const before = await probe(p);
  await p.evaluate((v) => scrollTo(0, v), Math.round(g0.band.b) + 400); await p.waitForTimeout(120);
  const after = await probe(p);
  ok(Number(before.t) === 0 && after.t === '1', `V02 Stories: docking starts only after the band has scrolled away (t ${before.t} → ${after.t})`);
  await shot(p, 'desktop-stories-docked-1440');
  await go(p, 'page=stories&ad=1'); await shot(p, 'desktop-split-edge-1440');
  const split = await probe(p);
  ok(split.edgeL !== split.edgeR, `V03 split edges: left ${split.edgeL}, right ${split.edgeR}`);
  await go(p, 'page=stories&ad=2'); await shot(p, 'desktop-728-promotion-1440');
  const promo = await probe(p);
  ok(promo.labels.some((l) => l.text === 'Promotion') && Math.round(promo.frame.w) === 728, 'V04 unpaid campaign reads "Promotion"; 728×90 file keeps its width');
  for (const pg of ['stories', 'about', 'lookbook']) {
    await go(p, `page=${pg}&ad=unknown`);
    if (pg !== 'lookbook') await shot(p, pg === 'stories' ? 'desktop-edge-unknown-1440' : 'desktop-about-edge-unknown-1440');
    const u = await probe(p);
    ok(u.edgeL === 'rgb(56, 13, 27)' && u.edgeR === 'rgb(56, 13, 27)', `V07 ${pg}: unknown edges render a dark velvet-900 band (${u.edgeL})`);
  }
  await go(p, 'page=stories&ad=none'); await shot(p, 'desktop-no-banner-1440');
  const none = await probe(p);
  ok(!none.band && none.pill.t >= 13 && none.pill.t <= 16, `V07 no banner: no band, masthead ${none.pill.t}px from the top`);
  await ctx.close();
}
for (const [w, list] of [[1399, [['page=stories&ad=0', 'desktop-label-row-1399']]], [1024, [['page=stories&ad=1', 'tablet-split-edge-1024']]], [768, [['page=article&ad=0', 'tablet-article-768']]],
  [375, [['page=home&ad=0', 'mobile-home-375'], ['page=about&ad=0', 'mobile-about-375'], ['page=stories&ad=1', 'mobile-split-edge-375'], ['page=stories&ad=2', 'mobile-320x50-375']]], [320, [['page=stories&ad=0', 'mobile-stories-320'], ['page=lookbook&ad=0', 'mobile-lookbook-320']]]]) {
  const { ctx, p } = await open(w);
  for (const [q, name] of list) { await go(p, q); await shot(p, name); }
  if (w === 375) {
    await go(p, 'page=stories&ad=2');
    const s = await probe(p);
    ok(Math.round(s.frame.w) === 320 && Math.round(s.frame.h) === 50, `V08 320×50 phone file keeps its proportions (${Math.round(s.frame.w)}×${Math.round(s.frame.h)})`);
    await go(p, 'page=home&ad=0'); await p.evaluate(() => scrollTo(0, 500)); await p.waitForTimeout(120); await shot(p, 'mobile-home-docked-375');
    const d = await probe(p);
    ok(d.t === '1' && d.pill.t >= 0 && d.pill.t <= 10, `V08 phone: masthead docks (top ${d.pill.t}px)`);
  }
  await ctx.close();
}

// Rotation: colours, labels and creative change together; crossfade overlaps both creatives; reduced motion swaps instantly.
for (const motion of ['no-preference', 'reduce']) {
  const { ctx, p } = await open(1440, { reducedMotion: motion });
  await p.goto(`${BASE}?page=stories&ad=rotate&w=2&bar=0`, { waitUntil: 'load' });
  const seen = await p.evaluate(() => new Promise((done) => {
    const stack = document.querySelector('.creative-stack'); const band = document.querySelector('.ad-band');
    const start = getComputedStyle(band).getPropertyValue('--edge-r').trim(); const counts = [];
    const mo = new MutationObserver(() => counts.push(stack.children.length)); mo.observe(stack, { childList: true });
    setTimeout(() => { mo.disconnect(); done({ start, end: getComputedStyle(band).getPropertyValue('--edge-r').trim(), max: Math.max(0, ...counts), label: document.querySelector('.ad-label-row').textContent }); }, 2900);
  }));
  ok(seen.start !== seen.end && /Luméa/.test(seen.label), `V06 rotation (${motion}): band colours and label follow the next creative (${seen.start} → ${seen.end})`);
  ok(motion === 'reduce' ? seen.max <= 1 : seen.max === 2, `V06 rotation (${motion}): ${motion === 'reduce' ? 'instant swap' : 'creatives cross-fade'} (max ${seen.max} in stack)`);
  await ctx.close();
}
await b.close();
ok(!errs.length, `no console or page errors ${errs.slice(0, 3).join('; ')}`);
console.log(rep.join('\n'));
process.exitCode = rep.some((l) => l.startsWith('FAIL')) ? 1 : 0;
