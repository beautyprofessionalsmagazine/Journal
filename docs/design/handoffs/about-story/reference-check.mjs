// Verifies reference.html against SPEC.md and regenerates screenshots/ (system Chrome, loopback only).
// From the repo root:
//   node docs/design/handoffs/about-story/serve.mjs 4651
//   node docs/design/handoffs/about-story/reference-check.mjs http://127.0.0.1:4651
import path from 'node:path'; import fs from 'node:fs'; import { createRequire } from 'node:module';
const require = createRequire(path.join(process.cwd(), 'package.json'));
const { chromium } = require('playwright');
const ORIGIN = process.argv[2] || 'http://127.0.0.1:4651';
const DIR = 'docs/design/handoffs/about-story', SHOTS = DIR + '/screenshots';
const URL_ = `${ORIGIN}/${DIR}/reference.html`;
fs.mkdirSync(SHOTS, { recursive: true });
const b = await chromium.launch({ channel: 'chrome', headless: true });
const rep = [], errs = [], ok = (c, m) => rep.push((c ? 'PASS ' : 'FAIL ') + m);
const H = { 320: 720, 375: 812, 768: 1024, 1024: 768, 1440: 900 };

async function page(w, extra = {}) {
  const ctx = await b.newContext({ viewport: { width: w, height: H[w] }, ...extra });
  await ctx.route('**/*', (r) => { const u = new URL(r.request().url()); return ['127.0.0.1', 'localhost'].includes(u.hostname) || u.protocol === 'data:' ? r.continue() : r.abort(); });
  const p = await ctx.newPage();
  p.on('pageerror', (e) => errs.push(`${w} ${e.message}`));
  p.on('console', (m) => m.type() === 'error' && errs.push(`${w} ${m.text()}`));
  p.on('response', (r) => r.status() >= 400 && errs.push(`${w} HTTP ${r.status()} ${r.url()}`));
  await p.goto(URL_, { waitUntil: 'networkidle' });
  await p.evaluate(() => document.fonts.ready);
  await p.addStyleTag({ content: '.ref-badge{display:none!important}' });   // reference-only label
  return p;
}
// Scroll positions derived from the live ScrollTriggers, so the checks follow the reference's own timing.
const tunnelY = (p, t) => p.evaluate((t) => { const s = T.tl.scrollTrigger; return s.start + (s.end - s.start) * ((t + T.pre) / (T.count + T.pre)); }, t);
const issuesY = (p, a) => p.evaluate((a) => { const s = ScrollTrigger.getAll().find((x) => x.trigger && x.trigger.id === 'issues'); return s.start + (s.end - s.start) * ((a + 0.8) / 4.6); }, a);
const go = async (p, y, settle = 1700) => { await p.evaluate((y) => scrollTo(0, y - 300), y); await p.waitForTimeout(120); await p.evaluate((y) => scrollTo(0, y), y); await p.waitForTimeout(settle); };
const overflow = (p) => p.evaluate(() => document.documentElement.scrollWidth - innerWidth);
const shot = (p, name) => p.screenshot({ path: `${SHOTS}/${name}.png` });
const months = (p) => p.evaluate(() => [...document.querySelectorAll('.eA-ruler .mo.on')].map((m) => +m.dataset.m));
const capShown = (p) => p.evaluate(() => [...document.querySelectorAll('.eA-caps .ed-cap')].map((c) => +getComputedStyle(c).opacity > 0.95));

for (const w of [1440, 1024, 768, 375, 320]) {
  const p = await page(w);
  const shoot = w === 1440 || w === 375;
  const tag = w === 1440 ? 'desktop' : 'mobile';

  // V02 hero plays on its own: curtains open and leave, title and "Step through" ring visible, no scrolling.
  await p.waitForTimeout(3200);
  const hero = await p.evaluate(() => ({
    curtains: [...document.querySelectorAll('.hp-curtain')].every((c) => getComputedStyle(c).visibility === 'hidden'),
    title: +getComputedStyle(document.querySelector('.hp')).opacity > 0.9,
    ring: getComputedStyle(document.querySelector('.hp-ring')).visibility !== 'hidden',
  }));
  ok(hero.curtains && hero.title && hero.ring, `V02 ${w} hero intro ran without scroll; curtains removed (${JSON.stringify(hero)})`);
  ok((await overflow(p)) <= 0, `V01 ${w} hero no horizontal scroll`);
  if (shoot) await shot(p, `${tag}-hero-${w}`);

  // V03 route alternates and every scene exits through its traced opening.
  if (w === 1440) {
    const r = await p.evaluate(() => ({ sides: T.nodes.map((n) => n.sc.side).join(''), holes: T.nodes.map((n) => n.sc.hole) }));
    ok(r.sides === 'clrlr', `V03 route sides centre,left,right,left,right (${r.sides})`);
    const loaded = await p.evaluate(async (hs) => Promise.all(hs.map((h) => new Promise((res) => { const i = new Image(); i.onload = () => res(i.naturalWidth > 0); i.onerror = () => res(false); i.src = h; }))), r.holes);
    ok(loaded.every(Boolean), `V03 all five arch masks load (${loaded})`);
  }
  await go(p, await tunnelY(p, 1.3));
  ok(await p.evaluate(() => getComputedStyle(document.querySelector('.cn-sub[data-scene="1"]')).visibility === 'visible'), `V04 ${w} chapter subtitle shown during scene hold`);
  ok((await overflow(p)) <= 0, `V01 ${w} chapter no horizontal scroll`);
  if (w === 1440) await shot(p, 'desktop-chapter-1440');
  await go(p, await tunnelY(p, 1.75));
  if (w === 1440) await shot(p, 'desktop-arch-travel-1440');

  // V05 hand-off: the editions stage is already pinned under the last arch; Act II does not move before the arches end.
  const n = await p.evaluate(() => T.count), z = 4 + 0.45;
  const mast = await p.evaluate(() => parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--mast')));
  const samples = [];
  for (const t of [z + 0.02, z + 0.2, z + 0.35, z + 0.5]) {
    await go(p, await tunnelY(p, t), 1500);
    samples.push(await p.evaluate((m) => {
      const st = document.querySelector('#issues .ed-stage').getBoundingClientRect(), head = document.querySelector('.eA-head').getBoundingClientRect();
      return { pinned: Math.abs(st.top - m) <= 1.5, head: head.top >= m && head.bottom < innerHeight, vol: document.querySelector('.eA-vols .vol').style.transform, slate: +getComputedStyle(document.querySelector('.cn-slate')).opacity };
    }, mast));
    if (shoot && Math.abs(t - (z + 0.5)) < 1e-6) await shot(p, `${tag}-handoff-${w}`);
  }
  ok(samples.every((s) => s.pinned && s.head), `V05 ${w} editions stage pinned with heading in view through the last arch`);
  ok(new Set(samples.map((s) => s.vol)).size === 1, `V05 ${w} editions do not move until the arches end`);
  ok(samples.slice(1).every((s) => s.slate < 0.05), `V05 ${w} slate gone before it can overlap the editions heading`);
  await go(p, await tunnelY(p, n), 1600);
  const end = await p.evaluate(() => ({
    scene: +getComputedStyle(T.nodes[T.count - 1].svg).opacity,
    chrome: [...document.querySelectorAll('#arches .cn-vignette, #arches .cn-grain, #arches .cn-bar')].every((e) => +getComputedStyle(e).opacity < 0.02),
    bg: getComputedStyle(document.querySelector('#arches .tunnel-stage')).backgroundColor,
  }));
  ok(end.scene < 0.02 && end.chrome && /rgba\(0, 0, 0, 0\)|transparent/.test(end.bg), `V05 ${w} at the end of the arches nothing of Act I remains (${JSON.stringify(end)})`);

  // V06 each edition opens with its caption and its month(s) selected.
  const expect = [[6], [7], [9], [11, 12]];
  for (const j of [0, 1, 2, 3]) {
    await go(p, await issuesY(p, j + 0.1));
    const caps = await capShown(p), mo = await months(p);
    const open = await p.evaluate((j) => { const v = document.querySelectorAll('.eA-vols .vol')[j]; return v.getBoundingClientRect().width / parseFloat(v.style.getPropertyValue('--pw')); }, j);
    ok(caps.filter(Boolean).length === 1 && caps[j], `V06 ${w} edition ${j + 1}: only its caption shown (${caps})`);
    ok(JSON.stringify(mo) === JSON.stringify(expect[j]), `V06 ${w} edition ${j + 1}: selected months ${mo}`);
    ok(open > 1.9, `V06 ${w} edition ${j + 1}: open spread (${open.toFixed(2)} × page width)`);
    ok((await overflow(p)) <= 0, `V01 ${w} edition ${j + 1} no horizontal scroll`);
    if (shoot && j === 0) await shot(p, `${tag}-issue-open-${w}`);
    if (w === 1440 && j === 3) await shot(p, 'desktop-issue-bimonthly-1440');
    if (w === 1440 && j === 1) {
      const r = await p.evaluate(() => { const e = document.querySelector('.eA-ruler').getBoundingClientRect(); return { x: e.left - 12, y: e.top - 30, width: e.width + 24, height: e.height + 42 }; });
      await p.screenshot({ path: `${SHOTS}/ruler-selected-1440.png`, clip: r });
    }
  }
  // V07 selecting a month changes colour only: label boxes never resize; text is optically centred.
  const pill = await p.evaluate(() => {
    const bs = [...document.querySelectorAll('.eA-ruler .mo b')], before = bs.map((x) => x.getBoundingClientRect().width);
    const mos = [...document.querySelectorAll('.eA-ruler .mo')], was = mos.map((m) => m.classList.contains('on'));
    mos.forEach((m) => m.classList.toggle('on')); const after = bs.map((x) => x.getBoundingClientRect().width);
    mos.forEach((m, i) => m.classList.toggle('on', was[i]));
    const cs = getComputedStyle(bs[0]);
    return { same: before.every((v, i) => Math.abs(v - after[i]) < 0.5), pl: parseFloat(cs.paddingLeft), pr: parseFloat(cs.paddingRight) };
  });
  ok(pill.same && pill.pl > pill.pr, `V07 ${w} month pills keep their size; left padding balances letter-spacing (${JSON.stringify(pill)})`);

  // V08 creator plays once by itself; the giant name never crosses the face (desktop composition).
  await p.evaluate(() => document.getElementById('creator').scrollIntoView());
  await p.waitForTimeout(4500);
  const c = await p.evaluate(() => {
    const ph = document.querySelector('.kc-photo').getBoundingClientRect(), nm = document.querySelector('.kc-name.fill').getBoundingClientRect(), ln = document.querySelector('.kc-name.line').getBoundingClientRect();
    return { copy: +getComputedStyle(document.querySelector('.kc-a')).opacity, quote: +getComputedStyle(document.querySelector('.kc-b')).opacity, nameTop: nm.top, nameBottom: nm.bottom, lineTop: ln.top, photoTop: ph.top, chin: ph.top + ph.height * 0.24, desktop: innerWidth >= 1024 };
  });
  ok(c.copy > 0.98 && c.quote > 0.98, `V08 ${w} creator finished without further scrolling`);
  if (c.desktop) ok(c.nameTop >= c.chin, `V08 ${w} name starts below the chin line (${Math.round(c.nameTop)} ≥ ${Math.round(c.chin)})`);
  else ok(Math.abs(c.lineTop - c.nameTop) < 1 && c.nameBottom <= c.photoTop, `V08 ${w} stacked: outline name sits on the filled name, both above the photo (${Math.round(c.nameBottom)} ≤ ${Math.round(c.photoTop)})`);
  ok((await overflow(p)) <= 0, `V01 ${w} creator no horizontal scroll`);
  if (shoot) await shot(p, `${tag}-creator-${w}`);
  // V10 keyboard: the CTA is reachable and shows the focus ring.
  const focus = await p.evaluate(() => { const a = document.querySelector('.kc-a a, .kc-a button'); a.focus({ focusVisible: true }); const s = getComputedStyle(a); return { tag: a.tagName, outline: s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) >= 2 }; });
  ok(focus.outline, `V10 ${w} creator action has a visible focus ring (${JSON.stringify(focus)})`);
  await p.context().close();
}

// V09 reduced motion: everything readable as a still layout, nothing pinned or hidden.
for (const w of [375, 1440]) {
  const p = await page(w, { reducedMotion: 'reduce' });
  for (let y = 0; y < 20000; y += 700) { await p.evaluate((v) => scrollTo(0, v), y); await p.waitForTimeout(30); }
  const r = await p.evaluate(() => ({
    still: document.getElementById('arches').classList.contains('still'),
    hidden: [...document.querySelectorAll('main h1, main h2, main h3, main p, main blockquote')].filter((e) => { const s = getComputedStyle(e); return e.textContent.trim() && (s.visibility === 'hidden' || +s.opacity < 0.05 || s.display === 'none'); }).map((e) => e.textContent.trim().slice(0, 30)),
  }));
  ok(r.still && r.hidden.length === 0, `V09 ${w} reduced motion still layout, no hidden text (${r.hidden.join(' | ')})`);
  ok((await overflow(p)) <= 0, `V09 ${w} reduced motion no horizontal scroll`);
  if (w === 375) { await p.evaluate(() => document.getElementById('issues').scrollIntoView()); await p.waitForTimeout(400); await shot(p, 'mobile-reduced-motion-issues-375'); }
  await p.context().close();
}

await b.close();
const fail = rep.filter((l) => l.startsWith('FAIL'));
console.log(rep.join('\n'));
console.log(`\n${rep.length - fail.length}/${rep.length} passed; ${errs.length} console/HTTP errors`);
if (errs.length) console.log(errs.join('\n'));
process.exit(fail.length || errs.length ? 1 : 0);
