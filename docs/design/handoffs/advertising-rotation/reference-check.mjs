import path from 'node:path'; import fs from 'node:fs'; import { createRequire } from 'node:module';
const require = createRequire(path.join(process.cwd(), 'package.json'));
const { chromium } = require('playwright');
const DIR = process.argv[2], SHOTS = DIR + '/screenshots'; fs.mkdirSync(SHOTS, { recursive: true });
const BASE = 'http://127.0.0.1:4610/docs/design/handoffs/advertising-rotation/reference.html';
const b = await chromium.launch({ channel: 'chrome', headless: true });
const errs = [], rep = [], ok = (c, m) => rep.push((c ? 'PASS ' : 'FAIL ') + m);
async function page(w, h = 900, extra = {}) { const ctx = await b.newContext({ viewport: { width: w, height: h }, locale: 'ru-RU', ...extra }); await ctx.route('**/*', (r) => { const u = new URL(r.request().url()); return (['127.0.0.1', 'localhost'].includes(u.hostname) || u.protocol === 'data:') ? r.continue() : r.abort(); }); const p = await ctx.newPage(); p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => m.type() === 'error' && errs.push(m.text())); return p; }
const open = async (p, q, hash) => { await p.goto(`${BASE}?${q}#${hash}`); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(250); };
const ov = (p) => p.evaluate(() => document.documentElement.scrollWidth - innerWidth);
// 1. reflow matrix
let bad = [];
for (const w of [320, 375, 768, 1024, 1280, 1440]) {
  const p = await page(w);
  for (const h of ['campaigns/c1', 'campaigns/c5', 'campaigns/c8', 'create', 'edit/c5', 'edit/c3', 'assets', 'placements', 'calendar', 'stats']) {
    await open(p, 'phase=8&paused=1', h);
    const empty = await p.evaluate(() => [...document.querySelectorAll('svg.i')].filter((s) => !s.innerHTML.trim()).length); if (empty) bad.push(`${w} ${h} empty-icons ${empty}`);
    if (h.startsWith('create') || h.startsWith('edit')) { for (let s = 0; s < 5; s++) { await p.evaluate((s) => document.querySelector(`[data-act="step"][data-v="${s}"]`).click(), s); await p.waitForTimeout(40); const o = await ov(p); if (o > 0) bad.push(`${w} ${h} step${s} +${o}px`); } }
    else { const o = await ov(p); if (o > 0) bad.push(`${w} ${h} +${o}px`); }
    if (h === 'campaigns/c1') { await p.click('[data-act="pvmode"][data-v="site"]'); const o = await ov(p); if (o > 0) bad.push(`${w} site-rotation +${o}px`); }
  }
  await p.context().close();
}
ok(!bad.length, 'V08 no horizontal overflow / no empty icons at 320–1440 on all views and editor steps' + (bad.length ? ' :: ' + bad.join('; ') : ''));
// 2. behaviour
const p = await page(1440);
await open(p, 'phase=8&paused=1', 'campaigns/c1');
const cols = await p.evaluate(() => [...document.querySelector('.ov').children].map((c) => Math.round(c.getBoundingClientRect().left)));
ok(cols.length === 3 && cols[0] < cols[1] && cols[1] < cols[2], 'V01 three columns list | preview | details at 1440 ' + JSON.stringify(cols));
const total = () => p.evaluate(() => [...document.querySelectorAll('.rot-title .meta')].map((e) => e.textContent).join(' '));
ok((await total()).includes('Круг 75 сек'), 'V02 loop total 75 s for 25+20+30');
await p.click('.mcard[data-v="c2"]'); await p.click('[data-act="secs"][data-scope="sel"][data-v="30"]');
ok((await total()).includes('Круг 85 сек') && await p.locator('[data-act="secs"][data-v="30"][aria-pressed="true"]').count() === 1, 'V03 preset 30 s on selected campaign updates loop to 85 s');
await p.fill('[data-secs="sel"]', '45'); await p.press('[data-secs="sel"]', 'Enter'); await p.locator('[data-secs="sel"]').blur(); await p.waitForTimeout(100);
ok((await total()).includes('Круг 100 сек'), 'V03 custom 45 s accepted');
await p.fill('[data-secs="sel"]', '5'); await p.locator('[data-secs="sel"]').blur(); await p.waitForTimeout(100);
ok(await p.inputValue('[data-secs="sel"]') === '10', 'V03 value below 10 clamps to 10');
await p.fill('[data-secs="sel"]', '90'); await p.locator('[data-secs="sel"]').blur(); await p.waitForTimeout(100);
ok(await p.inputValue('[data-secs="sel"]') === '60', 'V03 value above 60 clamps to 60');
await p.click('[data-act="secs"][data-scope="sel"][data-v="20"]');
await p.click('.mcard[data-v="c8"]'); await p.click('[data-act="rot-add"][data-v="c8"]');
const order = () => p.evaluate(() => [...document.querySelectorAll('.rotbar .rot-item .nm')].map((e) => e.textContent));
ok((await order()).at(-1) === 'Зимний уход за ногтями', 'V04 add to rotation appends at end');
await p.click('[data-act="move"][data-v="-1"]'); ok((await order())[2] === 'Зимний уход за ногтями', 'V04 move earlier swaps position');
await p.click('[data-act="rot-remove"][data-v="c8"]'); ok(await p.locator('#q-dlg[open]').count() === 1, 'V04 remove asks confirmation');
await p.keyboard.press('Escape'); ok((await order()).includes('Зимний уход за ногтями'), 'V04 Escape cancels removal');
await p.click('[data-act="rot-remove"][data-v="c8"]'); await p.click('#q-dlg [data-ok]'); ok(!(await order()).includes('Зимний уход за ногтями'), 'V04 confirm removes from loop');
// 3. live rotation + pause
await open(p, 'phase=24', 'campaigns/c1');
const cur = () => p.evaluate(() => document.querySelector('.rotbar .rot-item.cur .nm')?.textContent);
ok(await cur() === 'Весенний релиз сыворотки', 'V05 at 24 s first campaign (25 s) is current');
await p.waitForTimeout(1400); ok(await cur() === 'Salon Week 2027', 'V05 after its seconds the next campaign takes over automatically');
await p.click('[data-act="pvmode"][data-v="site"]');
const pv = () => p.evaluate(() => [document.querySelector('.prev-art .pv-label')?.textContent, document.querySelector('.b-count')?.textContent, document.querySelectorAll('.prev-art .banner').length, document.querySelectorAll('.prev-art .b-pause').length]);
const v1 = await pv(); ok(v1[0].includes('Atelier Nord') && v1[1] === '2 / 3' && v1[3] === 1, 'V06 site-rotation preview shows current campaign in all banners with counter and one pause control ' + JSON.stringify(v1));
await p.click('.prev-art .b-pause'); const ph = await p.evaluate(() => document.querySelector('.prev-art .b-prog').style.getPropertyValue('--p')); await p.waitForTimeout(800);
ok(await p.evaluate(() => document.querySelector('.prev-art .b-pause').getAttribute('aria-pressed')) === 'true' && ph === await p.evaluate(() => document.querySelector('.prev-art .b-prog').style.getPropertyValue('--p')), 'V06 pause stops progress; aria-pressed=true');
// 4. editor
await open(p, 'phase=8&paused=1', 'campaigns'); await p.click('a.btn-primary[href="#create"]'); await p.waitForTimeout(150);
await p.fill('#f-name', 'Тестовая кампания'); await p.fill('#f-advertiser', 'Brow Studio');
await p.click('[data-act="step"][data-v="1"]');
for (const [role, id] of [['narrow', 'as15'], ['wide', 'as16'], ['phone', 'as17']]) { await p.click(`button.drop[data-v="${role}"]`); await p.click(`#q-dlg .pick[data-id="${id}"]`); }
await p.click('[data-act="step"][data-v="2"]'); await p.fill('#f-destination', 'https://example.com/brow'); await p.fill('#f-cta', 'Купить'); await p.fill('#f-alt', 'Набор для бровей');
await p.click('[data-act="step"][data-v="3"]');
ok(await p.locator('[data-act="secs"][data-scope="draft"][data-v="25"][aria-pressed="true"]').count() === 1, 'V07 new campaign defaults to 25 s');
await p.click('[data-act="secs"][data-scope="draft"][data-v="20"]');
ok((await p.textContent('[data-live="looptotal"]')).includes('Круг 95 сек'), 'V07 loop preview recalculates with draft (75+20)');
await p.click('[data-act="step"][data-v="4"]'); for (const k of ['rights', 'read', 'flash']) await p.click(`[data-act="check"][data-v="${k}"]`);
await p.locator('.stage-foot [data-act="publish"]').click(); await p.waitForTimeout(300);
const last = await p.evaluate(() => { const it = [...document.querySelectorAll('.rotbar .rot-item')].at(-1); return it && it.textContent; });
ok(last && last.includes('Тестовая кампания') && last.includes('20 сек'), 'V07 publish appends campaign with its 20 s');
// 5. reduced motion
const r = await page(1440, 900, { reducedMotion: 'reduce' }); await open(r, 'phase=8&paused=1&pv=site', 'campaigns/c1');
ok(await r.evaluate(() => getComputedStyle(document.querySelector('.prev-art .b-prog'), '::after').transitionDuration) === '0s', 'V09 reduced motion removes progress transition');
// 6. screenshots (deterministic: phase=8, paused)
const shots = [[1440, 'phase=8&paused=1', 'campaigns/c1', 'desktop-overview-1440.png', false], [1440, 'phase=8&paused=1&pv=site', 'campaigns/c1', 'desktop-overview-site-rotation-1440.png', false], [1440, 'phase=8&paused=1', 'campaigns/c8', 'desktop-overview-not-in-rotation-1440.png', false], [1440, 'phase=8&paused=1', 'campaigns/c5', 'desktop-overview-draft-1440.png', false], [1024, 'phase=8&paused=1', 'campaigns/c1', 'tablet-overview-1024.png', true], [375, 'phase=8&paused=1', 'campaigns/c1', 'mobile-overview-375.png', true], [1440, 'phase=8&paused=1', 'edit/c5/creative', 'desktop-editor-banners-1440.png', true], [1440, 'phase=8&paused=1', 'edit/c3/rot', 'desktop-editor-rotation-1440.png', true], [375, 'phase=8&paused=1', 'create/rot', 'mobile-editor-rotation-375.png', true], [1440, 'phase=8&paused=1', 'calendar', 'desktop-loop-1440.png', false]];
for (const [w, q, h, f, full] of shots) { const s = await page(w); await open(s, q, h); await s.screenshot({ path: `${SHOTS}/${f}`, fullPage: full, animations: 'disabled' }); await s.context().close(); }
rep.push('screenshots: ' + shots.length);
await b.close();
console.log(rep.join('\n')); console.log('page errors:', errs.length ? errs : 'none');
