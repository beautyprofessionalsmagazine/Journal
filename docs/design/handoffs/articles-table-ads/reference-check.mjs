// Verifies reference.html (+ editor-stub.html) and regenerates screenshots/. System Chrome, loopback only.
// Run from the repo root:  node docs/design/handoffs/articles-table-ads/reference-check.mjs
// It starts its own server that exposes only this folder and /public/fonts, /public/images.
import path from 'node:path'; import fs from 'node:fs'; import http from 'node:http'; import { createRequire } from 'node:module';
const require = createRequire(path.join(process.cwd(), 'package.json'));
const { chromium } = require('playwright');
const DIR = 'docs/design/handoffs/articles-table-ads', SHOTS = DIR + '/screenshots';
const ALLOW = ['/' + DIR + '/', '/public/fonts/', '/public/images/'];
const TYPES = { '.html': 'text/html; charset=utf-8', '.ttf': 'font/ttf', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp' };
const server = http.createServer((q, s) => { const u = decodeURIComponent(new URL(q.url, 'http://x').pathname), f = path.join(process.cwd(), u);
  if (!ALLOW.some((a) => u.startsWith(a)) || !f.startsWith(process.cwd()) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { s.writeHead(404); return s.end(); }
  s.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(s); });
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const BASE = `http://127.0.0.1:${server.address().port}/${DIR}/`;
fs.mkdirSync(SHOTS, { recursive: true });
const b = await chromium.launch({ channel: 'chrome', headless: true });
const rep = [], errs = [], ok = (c, m) => rep.push((c ? 'PASS ' : 'FAIL ') + m);
async function page(w, h = 900, extra = {}) {
  const ctx = await b.newContext({ viewport: { width: w, height: h }, ...extra });
  await ctx.route('**/*', (r) => { const u = new URL(r.request().url()); return u.hostname === '127.0.0.1' || u.protocol === 'data:' ? r.continue() : r.abort(); });
  const p = await ctx.newPage();
  p.on('pageerror', (e) => errs.push(`${w} ${e.message}`));
  p.on('console', (m) => m.type() === 'error' && errs.push(`${w} ${m.text()}`));
  p.on('response', (r) => r.status() >= 400 && errs.push(`${w} HTTP ${r.status()} ${r.url()}`));
  return p;
}
const open = async (p, q = '') => { await p.goto(`${BASE}reference.html${q}`); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(150); };
const hideRef = (p) => p.addStyleTag({ content: '.ref-bar,.toast{display:none!important}' });
const shot = (p, name, clip) => p.screenshot({ path: `${SHOTS}/${name}.png`, ...(clip ? { clip } : {}) });
const st = (p, f, a) => p.evaluate(f, a);
const ads = (p, id) => st(p, (id) => { const a = AT.S.ads[id]; return a.mode === 'manual' ? 'manual' : a.count; }, id);
const rel = (p, s) => st(p, (s) => { const e = document.querySelector(s); if (!e) return null; const r = e.getBoundingClientRect(), c = e.closest('td').getBoundingClientRect(); return [r.x - c.x, r.y - c.y, r.width, r.height, c.width, c.height].map(Math.round).join(); }, s);
const box = (p, s) => st(p, (s) => { const r = document.querySelector(s).getBoundingClientRect(); return [r.x, r.y, r.width, r.height].map(Math.round).join(); }, s);
const menu = '.tm:not([hidden])';
const around = async (p, sels, pad = 20) => { const bs = []; for (const s of sels) bs.push(await p.locator(s).first().boundingBox()); const x = Math.max(0, Math.min(...bs.map((r) => r.x)) - pad), y = Math.max(0, Math.min(...bs.map((r) => r.y)) - pad);
  const vw = p.viewportSize().width; return { x, y, width: Math.min(vw - x, Math.max(...bs.map((r) => r.x + r.width)) - x + pad), height: Math.max(...bs.map((r) => r.y + r.height)) - y + pad }; };

// V01 · reflow and errors at every width, both homepage states
for (const w of [320, 375, 768, 1024, 1440]) {
  const p = await page(w);
  for (const q of ['', '?home=auto']) { await open(p, q); const ov = await st(p, () => document.documentElement.scrollWidth - innerWidth); ok(ov <= 0, `V01 ${w} ${q || 'chosen'} no horizontal page scroll (${ov})`); }
  // V04/V05 · menu stays fixed while the mode and number change; stepper range 0…max
  await open(p);
  await p.click('[data-pop="tm-a3"]'); const m0 = await box(p, menu), c0 = await rel(p, 'tr[data-row="a3"] .ac');
  const cards = await p.locator(`${menu} .trow`).count(); ok(cards === 2, `V04 ${w} menu has two cards (${cards})`);
  const desc = await p.locator(`${menu} .tsel small`).allInnerTexts(); ok(desc.length === 2 && desc.every(Boolean), `V04 ${w} both cards have a description (${desc.join(' | ')})`);
  for (let i = 0; i < 4; i++) await p.click(`${menu} [data-act="step"][data-d="-1"]:not([disabled])`).catch(() => {});
  ok((await ads(p, 'a3')) === 0, `V05 ${w} count reaches 0`); ok(await p.locator(`${menu} [data-d="-1"]`).isDisabled(), `V05 ${w} minus disabled at 0`);
  for (let i = 0; i < 5; i++) await p.click(`${menu} [data-act="step"][data-d="1"]:not([disabled])`).catch(() => {});
  ok((await ads(p, 'a3')) === 3, `V05 ${w} count stops at max 3 (1800 words)`); ok(await p.locator(`${menu} [data-d="1"]`).isDisabled(), `V05 ${w} plus disabled at max`);
  ok((await box(p, menu)) === m0, `V04 ${w} menu did not move while counting`);
  await p.click(`${menu} .tsel[data-mode="manual"]`); ok((await ads(p, 'a3')) === 'manual', `V04 ${w} choose В тексте`);
  ok((await box(p, menu)) === m0, `V04 ${w} menu did not move on mode switch`);
  await p.click(`${menu} [data-act="step"][data-d="-1"]`); ok((await ads(p, 'a3')) === 2, `V05 ${w} stepper in Авто card switches back to Авто (2)`);
  await p.keyboard.press('Escape'); await p.waitForTimeout(80);
  ok((await p.locator(menu).count()) === 0, `V04 ${w} Escape closes`);
  ok(await st(p, () => document.activeElement?.dataset.k === 'tm-a3'), `V04 ${w} focus returns to the number button`);
  await p.waitForTimeout(2100); ok((await rel(p, 'tr[data-row="a3"] .ac')) === c0, `V03 ${w} cell did not move or resize`);
  // keyboard on the stepper
  await p.click('[data-pop="tm-a5"]'); await p.focus(`${menu} .tf1`); await p.keyboard.press('Home'); ok((await ads(p, 'a5')) === 0, `V05 ${w} Home → 0`);
  await p.keyboard.press('End'); ok((await ads(p, 'a5')) === 4, `V05 ${w} End → max 4`); await p.keyboard.press('ArrowDown'); ok((await ads(p, 'a5')) === 3, `V05 ${w} ↓`); await p.keyboard.press('2'); ok((await ads(p, 'a5')) === 2, `V05 ${w} digit`);
  ok(await st(p, () => !!document.querySelector('tr[data-row="a5"] .save-mark')), `V05 ${w} save feedback shown`);
  await p.mouse.click(2, 2); await p.waitForTimeout(80); ok((await p.locator(menu).count()) === 0, `V04 ${w} click outside closes`);
  // V06 · editor button
  await p.click('[data-pop="tm-a2"]');
  ok((await p.locator(`${menu} a.ted`).getAttribute('href')) === 'editor-stub.html?id=a2#ads', `V06 ${w} editor button → ?id=a2#ads`);
  ok((await p.locator(`${menu} .ted .bd`).innerText()) === '2', `V06 ${w} marker badge 2`);
  await p.keyboard.press('Escape'); await p.click('[data-pop="tm-a6"]');
  ok(await st(p, () => getComputedStyle(document.querySelector('.tm:not([hidden]) .ted .bd')).backgroundColor !== getComputedStyle(document.querySelector('.tm:not([hidden]) .trow.on .ic')).backgroundColor), `V06 ${w} 0 markers uses the warning badge`);
  await p.keyboard.press('Escape');
  // V02 · wide-section icon
  await open(p); await p.mouse.move(1, 1); await p.waitForTimeout(200);
  const op = await st(p, () => ['a1', 'a2'].map((i) => getComputedStyle(document.querySelector(`.wide[data-id="${i}"]`)).opacity).join());
  if (w >= 768) ok(op === '0,1', `V02 ${w} icon hidden until row hover; chosen always shown (${op})`);
  ok(await st(p, () => getComputedStyle(document.querySelector('tr[data-row="a2"] td')).backgroundColor === 'rgba(0, 0, 0, 0)'), `V02 ${w} chosen row not highlighted`);
  await p.hover('tr[data-row="a1"] td.c-date'); await p.waitForTimeout(200); ok((await st(p, () => getComputedStyle(document.querySelector('.wide[data-id="a1"]')).opacity)) === '1', `V02 ${w} icon appears on row hover`);
  await p.hover('.wide[data-id="a1"]'); await p.waitForTimeout(250);
  const tip = await p.locator('.wide[data-id="a1"]').evaluate((e) => [getComputedStyle(e, '::after').opacity, getComputedStyle(e, '::after').content, e.innerText.trim()]);
  ok(tip[0] === '1' && tip[1].includes('Широкая секция') && tip[2] === '', `V02 ${w} icon only, description on hover`);
  await p.click('.wide[data-id="a1"]'); ok((await st(p, () => AT.S.featured)) === 'a1', `V02 ${w} pick replaces the previous article`);
  ok((await st(p, () => document.querySelectorAll('.wide[aria-pressed=true]').length)) === 1, `V02 ${w} exactly one chosen`);
  await p.click('.wide[data-id="a1"]'); ok((await st(p, () => AT.S.featured)) === null, `V02 ${w} second press → automatic`);
  ok((await p.locator('.wide[data-id="a7"]').count()) === 0, `V02 ${w} drafts have no icon`);
  // V07 · help popover keeps the layout (header help exists ≥ 768 only; table cards hide the header below 768)
  if (w >= 768) {
    await p.evaluate(() => { document.querySelector('.tbl').scrollLeft = 120; scrollTo(0, 60); });
    const before = await st(p, () => [document.querySelector('.tbl').scrollLeft, scrollY].join()); await p.click('[data-pop="help-ads"]');
    ok(before === (await st(p, () => [document.querySelector('.tbl').scrollLeft, scrollY].join())), `V07 ${w} help click keeps scroll (${before})`);
    ok(await st(p, () => { const pp = document.querySelector('[data-pop="help-ads"] + .pop'); return !pp.hidden && pp.scrollWidth <= pp.clientWidth + 1 && pp.getBoundingClientRect().right <= innerWidth; }), `V07 ${w} help text wraps inside its popover`);
    await p.keyboard.press('Escape');
  }
  // V08 · row click opens the editor; controls do not
  await open(p); await p.click('[data-pop="tm-a4"]'); ok(p.url().includes('reference.html'), `V08 ${w} number button does not open the editor`); await p.keyboard.press('Escape');
  await Promise.all([p.waitForURL(/editor-stub\.html\?id=a4$/), p.click('tr[data-row="a4"] td.c-date')]); ok(true, `V08 ${w} row click → editor`);
  // screenshots
  if (w === 1440 || w === 768 || w === 375) {
    const tag = w === 1440 ? 'desktop' : w === 768 ? 'tablet' : 'mobile';
    await open(p); await hideRef(p); await shot(p, `${tag}-table-${w}`);
    await p.click('[data-pop="tm-a3"]'); await p.waitForTimeout(120); await shot(p, `${tag}-menu-auto-${w}`, await around(p, ['[data-pop="tm-a3"]', menu, 'tr[data-row="a3"] .ac']));
    await p.keyboard.press('Escape'); await p.click('[data-pop="tm-a2"]'); await p.waitForTimeout(120); await shot(p, `${tag}-menu-markers-${w}`, await around(p, ['[data-pop="tm-a2"]', menu]));
    if (w === 1440) {
      await p.keyboard.press('Escape'); await p.click('[data-pop="tm-a6"]'); await p.waitForTimeout(120); await shot(p, 'desktop-menu-no-markers-1440', await around(p, ['[data-pop="tm-a6"]', menu]));
      await p.keyboard.press('Escape'); await p.hover('.wide[data-id="a1"]'); await p.waitForTimeout(300); await shot(p, 'desktop-wide-icon-hover-1440', { x: 40, y: 80, width: 760, height: 300 });
      await p.mouse.move(1, 1); await p.click('[data-pop="help-ads"]'); await p.waitForTimeout(120); await shot(p, 'desktop-help-ads-1440', await around(p, ['[data-pop="help-ads"]', '[data-pop="help-ads"] + .pop']));
    }
  }
  await p.context().close();
}
// V06 · editor stub opens on the markers
{ const p = await page(1440); await open(p); await p.click('[data-pop="tm-a2"]');
  await Promise.all([p.waitForURL(/editor-stub\.html\?id=a2#ads/), p.click(`${menu} a.ted`)]); await p.waitForTimeout(700);
  ok(await st(p, () => { const m = document.querySelector('[data-marker], .marker, .ad-mark'); if (!m) return false; const r = m.getBoundingClientRect(); return r.top >= 0 && r.top < innerHeight; }), 'V06 editor stub scrolled to the first marker');
  await shot(p, 'desktop-editor-stub-ads-1440'); await p.context().close(); }
// V09 · reduced motion: no transitions on the icon
{ const p = await page(1440, 900, { reducedMotion: 'reduce' }); await open(p);
  ok((await st(p, () => parseFloat(getComputedStyle(document.querySelector('.wide')).transitionDuration))) < 0.001, 'V09 reduced motion removes transitions'); await p.context().close(); }
await b.close(); server.close();
ok(errs.length === 0, `console/page/HTTP errors: ${errs.length}${errs.length ? '\n  ' + [...new Set(errs)].slice(0, 8).join('\n  ') : ''}`);
fs.writeFileSync(`${DIR}/screenshots/report.txt`, rep.join('\n') + '\n');
const fails = rep.filter((l) => l.startsWith('FAIL'));
console.log(`${rep.length - fails.length}/${rep.length} pass`); if (fails.length) console.log(fails.join('\n'));
