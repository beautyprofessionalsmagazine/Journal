// Verifies reference.html and regenerates screenshots/ (system Chrome, loopback only).
// Run from the repo root with a server that exposes this folder plus /public/fonts and /public/images, e.g.
//   node design-previews/lookbook-redesign/serve.mjs 4621   (if design-previews/ is present locally)
//   node docs/design/handoffs/lookbook-timeline/reference-check.mjs http://127.0.0.1:4621
import path from 'node:path'; import fs from 'node:fs'; import { createRequire } from 'node:module';
const require = createRequire(path.join(process.cwd(), 'package.json'));
const { chromium } = require('playwright');
const ORIGIN = process.argv[2] || 'http://127.0.0.1:4621';
const DIR = 'docs/design/handoffs/lookbook-timeline', SHOTS = DIR + '/screenshots';
const BASE = `${ORIGIN}/${DIR}/reference.html`;
fs.mkdirSync(SHOTS, { recursive: true });
const b = await chromium.launch({ channel: 'chrome', headless: true });
const rep = [], errs = [], ok = (c, m) => rep.push((c ? 'PASS ' : 'FAIL ') + m);
async function page(w, h = 900, extra = {}) {
  const ctx = await b.newContext({ viewport: { width: w, height: h }, ...extra });
  await ctx.route('**/*', (r) => { const u = new URL(r.request().url()); return ['127.0.0.1', 'localhost'].includes(u.hostname) || u.protocol === 'data:' ? r.continue() : r.abort(); });
  const p = await ctx.newPage();
  p.on('pageerror', (e) => errs.push(`${w} ${e.message}`));
  p.on('console', (m) => m.type() === 'error' && errs.push(`${w} ${m.text()}`));
  p.on('response', (r) => r.status() >= 400 && errs.push(`${w} HTTP ${r.status()} ${r.url()}`));
  return p;
}
const open = async (p, q = '', hash = '') => { await p.goto(`${BASE}${q}${hash}`); await p.evaluate(() => document.fonts.ready); await p.addStyleTag({ content: '.ref-states{display:none!important}' }); await p.waitForTimeout(300); };
// The page number updates when the turn animation ends (~1 s on the first turn).
const turned = (p, from) => p.waitForFunction((f) => document.querySelector('.reader [data-r="page"]').value !== f, from, { timeout: 4000 }).then(() => true, () => false);
const vis = (p, s) => p.locator(s).first().isVisible().catch(() => false);
const shot = (p, name, full = false) => p.screenshot({ path: `${SHOTS}/${name}.png`, fullPage: full });

// V01–V03 · reflow matrix and per-width layout rules
for (const w of [320, 375, 768, 1024, 1440]) {
  const p = await page(w);
  for (const q of ['', '?year=2026&month=7', '?issue=issue-nov-dec-2026', '?year=2026&month=8', '?state=empty', '?state=unavailable']) {
    await open(p, q);
    const ov = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    ok(ov <= 0, `V01 ${w} ${q || 'overview'} no horizontal page scroll (${ov})`);
  }
  await open(p);
  const phone = w < 768;
  ok((await vis(p, '.r1-actions')) === !phone, `V02 ${w} Download/Copy-link row ${phone ? 'hidden' : 'shown'}`);
  const ctlShown = await vis(p, '.r1-ctl');
  const overflows = await p.evaluate(() => { const t = document.querySelector('.r1-track'); return t.scrollWidth > t.clientWidth + 1; });
  ok(phone ? !ctlShown : ctlShown === overflows, `V03 ${w} timeline arrows ${ctlShown ? 'shown' : 'hidden'} (track overflows: ${overflows})`);
  ok(await vis(p, '.reader [data-r="download"]'), `V02 ${w} reader toolbar keeps Download`);
  const cur = await p.evaluate(() => { const a = document.querySelector('.r1-track [aria-current]'), t = a.closest('.r1-track'); const r = a.getBoundingClientRect(), tr = t.getBoundingClientRect(); return r.left >= tr.left - 1 && r.right <= tr.right + 1; });
  ok(cur, `V04 ${w} selected cover is scrolled into view`);
  if (w === 1440) { await shot(p, 'desktop-overview-1440'); }
  if (w === 1024) { await shot(p, 'tablet-overview-1024'); }
  if (w === 768) { await shot(p, 'tablet-overview-768'); }
  if (w === 375) { await shot(p, 'mobile-overview-375'); await open(p, '?year=2026&month=7'); await shot(p, 'mobile-edition-july-375'); await open(p, '?year=2026&month=8'); await shot(p, 'mobile-missing-month-375'); }
  if (w === 320) { await shot(p, 'mobile-overview-320'); }
  await p.context().close();
}

// V04 · timeline content and selection
{
  const p = await page(1440);
  await open(p);
  const slots = await p.evaluate(() => [...document.querySelectorAll('.r1-slot')].map((s) => (s.classList.contains('empty') ? '·' : '') + s.querySelector('.m').textContent.trim()));
  ok(JSON.stringify(slots) === JSON.stringify(['Jun 2026', 'Jul', '·Aug', 'Sep', '·Oct', 'Nov–Dec']), `V04 slots ${slots.join(' | ')}`);
  ok((await p.locator('.r1-track a[aria-current="page"]').getAttribute('aria-label')) === 'November–December 2026, latest', 'V04 overview selects the latest issue');
  ok((await p.locator('.r1-slot.empty a').count()) === 0, 'V04 empty months are not links');
  await p.click('.r1-track a[href="?year=2026&month=7"]'); await p.waitForTimeout(300);
  ok(new URL(p.url()).search === '?year=2026&month=7' && (await p.locator('#ed-title').textContent()) === 'July 2026', 'V04 clicking July opens ?year=2026&month=7');
  ok((await p.locator('.badge').first().textContent()).trim() === 'From the archive', 'V04 archive badge on July');
  await shot(p, 'desktop-edition-july-1440');
  // V05 · reader
  const r = p.locator('.reader');
  const before = await r.locator('[data-r="page"]').inputValue();
  await r.locator('[data-r="next"]').click(); await turned(p, before);
  const after = await r.locator('[data-r="page"]').inputValue();
  ok(after !== before && /#page=\d+/.test(p.url()), `V05 Next turns ${before}→${after}, hash ${new URL(p.url()).hash}`);
  await p.keyboard.press('ArrowRight'); await turned(p, after);
  ok((await r.locator('[data-r="page"]').inputValue()) !== after, 'V05 ArrowRight turns the page');
  ok((await r.getByRole('button', { name: 'Contents' }).count()) === 0, 'V06 no Contents button without chapters');
  await open(p, '?issue=issue-nov-dec-2026', '#page=14');
  ok((await r.locator('[data-r="page"]').inputValue()) === '14', 'V05 #page=14 opens on page 14');
  ok(await r.getByRole('button', { name: 'Contents' }).isVisible(), 'V06 Contents button shown for an issue with chapters');
  await r.getByRole('button', { name: 'Contents' }).click(); await p.waitForTimeout(400);
  ok(await r.locator('[data-r="contents"]').isVisible(), 'V06 Contents panel opens');
  await p.evaluate(() => document.querySelector('.reader').scrollIntoView({ block: 'start' })); await p.waitForTimeout(200);
  await shot(p, 'desktop-reader-contents-1440');
  await p.keyboard.press('Escape');
  // V07 · copy link
  await p.context().grantPermissions(['clipboard-read', 'clipboard-write'], { origin: ORIGIN });
  await open(p, '?issue=issue-nov-dec-2026');
  await p.click('[data-share-edition]'); await p.waitForTimeout(300);
  const clip = await p.evaluate(() => navigator.clipboard.readText().catch(() => ''));
  ok(clip.includes('?issue=issue-nov-dec-2026'), `V07 copy link → ${clip.replace(ORIGIN, '')}`);
  // V08 · missing month
  await open(p, '?year=2026&month=8');
  ok((await p.locator('.notice[role="status"]').textContent()).includes('August 2026') && (await p.locator('#ed-title').textContent()) === 'November–December 2026', 'V08 missing month shows the notice and the latest issue');
  await p.context().close();
}
// V09 · reduced motion
{
  const p = await page(1440, 900, { reducedMotion: 'reduce' });
  await open(p);
  const d = await p.evaluate(() => getComputedStyle(document.querySelector('.r1-slot a')).transitionDuration);
  ok(parseFloat(d) <= 0.01, `V09 reduced motion: timeline transition ${d}`);
  await p.context().close();
}
await b.close();
ok(errs.length === 0, `console/page/HTTP errors: ${errs.length}${errs.length ? '\n  ' + errs.slice(0, 8).join('\n  ') : ''}`);
console.log(rep.join('\n'));
process.exit(rep.some((l) => l.startsWith('FAIL')) ? 1 : 0);
