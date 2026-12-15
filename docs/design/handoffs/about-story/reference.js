/* About story — F1 handoff reference engine (reference-only). story.js fixtures + traced arch openings + refine layer. */
/* About story references — shared fixtures + arch-tunnel camera.
   Exploration only. Copy is drawn from the current About page, SITE facts and the
   published editions; nothing here is approved production copy. */
(function () {
  'use strict';
  const IMG = '../../../../public/images/velvet/';
  const ISS = 'issues/';
  const S = (window.STORY = {});
  const qs = new URLSearchParams(location.search);
  S.reduced = matchMedia('(prefers-reduced-motion: reduce)').matches || qs.has('still');
  document.documentElement.classList.toggle('rm', S.reduced);
  S.IMG = IMG;
  if (window.gsap) {
    const plugins = [window.ScrollTrigger, window.SplitText, window.CustomEase].filter(Boolean);
    gsap.registerPlugin(...plugins);
  }

  /* ------------------------------------------------------------------ copy */
  S.copy = {
    chapters: [
      { eyebrow: 'Beauty Professionals Magazine', title: 'The Spark of Life', body: 'An editorial magazine about the people, the practice and the perspective behind beauty.' },
      { eyebrow: 'I — Purpose', title: 'For the people behind beauty.', body: 'Interviews, style, beauty, culture and professional insight for the beauty industry.' },
      { eyebrow: 'II — Practice', title: 'Practice. People. Perspective.', body: 'Discover the work and experiences of the people contributing to the industry.' },
      { eyebrow: 'III — Voices', title: 'Every story carries a name.', body: 'A practice and a point of view — each with its author’s credit and original publication date.' },
      { eyebrow: 'IV — Editions', title: 'A publication to spend time with.', body: 'Read one story, then follow another perspective. Together they form the magazine.' },
    ],
    facts: { issn: '3144-0541', email: 'beautyprofessionalsmagazine@gmail.com', name: 'Beauty Professionals Magazine' },
  };

  /* Real 2026 editions (Lookbook fixtures). Spreads are actual interior pages. */
  const page = (k, n) => `${ISS}${k}/${String(n).padStart(2, '0')}.webp`;
  S.issues = [
    { key: '2026-06', no: '01', label: 'June 2026', short: 'Jun', cover: page('2026-06', 1), spread: [page('2026-06', 8), page('2026-06', 9)], pages: 52,
      topic: 'Who we write for', title: 'The people behind beauty.', body: 'Masters, educators and studio owners — professionals whose daily work shapes the industry, written about by name.' },
    { key: '2026-07', no: '02', label: 'July 2026', short: 'Jul', cover: page('2026-07', 1), spread: [page('2026-07', 8), page('2026-07', 9)], pages: 52,
      topic: 'How we tell it', title: 'In their own words.', body: 'Long-form interviews and features. Every story carries a name, a practice and a point of view.' },
    { key: '2026-09', no: '03', label: 'September 2026', short: 'Sep', cover: page('2026-09', 1), spread: [page('2026-09', 6), page('2026-09', 7)], pages: 52,
      topic: 'What’s inside', title: 'Business. Fashion. Lifestyle. Pro-Tip.', body: 'Four desks in every edition, from pricing and studio checklists to technique and the craft of the invisible.' },
    { key: '2026-11-12', no: '04', label: 'November–December 2026', short: 'Nov–Dec', cover: page('2026-11-12', 1), spread: [page('2026-11-12', 18), page('2026-11-12', 19)], pages: 64,
      topic: 'Where to read', title: 'Online, and edition by edition.', body: 'Stories publish online under ISSN 3144-0541. Each dated edition opens in the digital Lookbook reader.' },
  ];

  /* Creator — role and note are taken from the signed “Cover Story Note” in every 2026 edition. */
  S.creator = {
    first: 'Sergei', last: 'Andreev', role: 'Editor-in-Chief',
    portrait: IMG + 'about-portrait.webp', pw: 1595, ph: 2400,
    alt: 'Sergei Andreev, Editor-in-Chief of Beauty Professionals Magazine.',
    lede: 'Sergei Andreev created Beauty Professionals Magazine and opens every edition with his Cover Story Note.',
    quote: 'I’d rather invite you to remember the moments that led us somewhere better.',
    source: 'Cover Story Note, November–December 2026',
    notes: [
      ['Role', 'Editor-in-Chief'],
      ['Writes', 'The Cover Story Note'],
      ['Editions', '№01 – №04, 2026'],
    ],
    noteImage: page('2026-11-12', 7),
  };

  /* --------------------------------------------------------------- scenes
     Holes are traced around the actual arch openings in each illustration (source px).
     box = the largest rectangle inside the opening; the camera ends with it covering the viewport. */
  const DOOR = `
    <defs>
      <radialGradient id="dw-vf" cx="50%" cy="58%" r="75%"><stop offset="0" stop-color="#8f2448"/><stop offset=".55" stop-color="#801D3D"/><stop offset="1" stop-color="#4F1226"/></radialGradient>
      <radialGradient id="dw-door" cx="50%" cy="85%" r="70%"><stop offset="0" stop-color="#3d1424"/><stop offset="1" stop-color="#22060f"/></radialGradient>
    </defs>
    <rect width="1600" height="900" fill="url(#dw-vf)"/>
    <path d="M0 900 L0 880 Q800 840 1600 880 L1600 900 Z" fill="#4F1226" opacity=".6"/>
    <path d="M728 900 V660 A72 72 0 0 1 872 660 V900 Z" fill="#61162E"/>
    <path d="M740 900 V660 A60 60 0 0 1 860 660 V900 Z" fill="url(#dw-door)"/>
    <ellipse cx="800" cy="900" rx="110" ry="14" fill="#626B4D" opacity=".35"/>`;
  S.SCENES = {
    doorway: { w: 1600, h: 900, inline: DOOR, hole: 'M740 900V660a60 60 0 0 1 120 0V900Z', box: [742, 664, 858, 900], alt: 'A velvet wall with a single arched doorway.' },
    architecture: { w: 1672, h: 941, src: IMG + 'architecture.webp', hole: 'M1401 692L1403 560C1410 430 1482 338 1578 338C1630 338 1647 392 1647 445L1647 692Z', box: [1412, 452, 1640, 688], alt: 'Velvet architecture and olive gardens beneath pale arches.' },
    'fashion-space': { w: 1672, h: 941, src: IMG + 'fashion-space.webp', hole: 'M1328 798V470C1328 400 1358 355 1390 355C1422 355 1452 400 1452 470V798Z', box: [1331, 472, 1449, 792], alt: 'A woman in olive walks through a velvet arcade.' },
    'still-life': { w: 1672, h: 941, src: IMG + 'still-life.webp', hole: 'M1363 645V247a85 85 0 0 1 170 0V645Z', box: [1366, 252, 1530, 640], alt: 'A woman beside a vase, a staircase rising through pale arches.' },
    spark: { w: 1672, h: 941, src: IMG + 'spark.webp', hole: 'M1400 690V585a116.5 116.5 0 0 1 233 0V602Q1520 625 1400 690Z', box: [1416, 532, 1617, 600], alt: 'An olive hand holds a velvet sphere between dark arches.' },
    garden: { w: 1672, h: 941, src: IMG + 'garden.webp', hole: 'M952 700V330C952 285 975 255 1008 255C1035 255 1050 285 1050 330V700Z', box: [955, 335, 1047, 690], alt: 'A figure walks toward a white house with an arched velvet door.' },
  };
  S.defaultScenes = ['doorway', 'architecture', 'fashion-space', 'still-life', 'spark'];

  /* -------------------------------------------------------------- helpers */
  const NS = 'http://www.w3.org/2000/svg';
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const smooth = (t) => t * t * (3 - 2 * t);
  S.clamp = clamp; S.lerp = lerp; S.smooth = smooth;
  S.el = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };

  S.mast = (id, name) => {
    document.body.insertAdjacentHTML('afterbegin', `
      <header class="mast on-dark">
        <div class="mast-side"><span>Menu</span></div>
        <img class="mast-word" src="${IMG}wordmark-long.webp" alt="Velvet — Beauty Professionals Magazine">
        <div class="mast-side"><span>Stories</span><span>Lookbook</span><span aria-current="page">About</span></div>
      </header>
      <div class="ref-badge">${id} · ${name}</div>`);
    if (!document.getElementById('duo-velvet')) document.body.insertAdjacentHTML('beforeend', `
      <svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>
        <filter id="duo-velvet" color-interpolation-filters="sRGB"><feColorMatrix type="matrix" values=".33 .33 .33 0 0 .33 .33 .33 0 0 .33 .33 .33 0 0 0 0 0 1 0"/>
          <feComponentTransfer><feFuncR type="table" tableValues=".22 .5 .96"/><feFuncG type="table" tableValues=".05 .11 .9"/><feFuncB type="table" tableValues=".1 .2 .92"/></feComponentTransfer></filter>
        <filter id="duo-olive" color-interpolation-filters="sRGB"><feColorMatrix type="matrix" values=".33 .33 .33 0 0 .33 .33 .33 0 0 .33 .33 .33 0 0 0 0 0 1 0"/>
          <feComponentTransfer><feFuncR type="table" tableValues=".17 .38 .95"/><feFuncG type="table" tableValues=".18 .42 .95"/><feFuncB type="table" tableValues=".13 .3 .93"/></feComponentTransfer></filter>
      </defs></svg>`);
  };

  S.foot = () => `
    <footer class="foot on-dark"><img src="${IMG}wordmark-long.webp" alt="Velvet">
      <span>${S.copy.facts.name} · Online ISSN ${S.copy.facts.issn}</span>
      <a class="tlink" href="mailto:${S.copy.facts.email}">${S.copy.facts.email}</a></footer>`;

  /* Magazine: cover leaf over the right page; back of leaf = left page of the spread. Default markup = open. */
  S.book = (issue, opts = {}) => {
    const left = opts.leftHTML ? `<div class="book-text">${opts.leftHTML}</div>` : `<img src="${issue.spread[0]}" alt="" loading="lazy">`;
    return S.el(`
      <div class="book ${opts.cls || ''}" data-issue="${issue.key}">
        <div class="book-page book-right"><img src="${issue.spread[1]}" alt="Inside edition №${issue.no}, ${issue.label}" loading="lazy"><div class="book-shade"></div></div>
        <div class="book-spine"></div>
        <div class="book-leaf"><div class="front"><img src="${issue.cover}" alt="Cover of edition №${issue.no}, ${issue.label}"></div><div class="back">${left}<div class="book-shade"></div></div></div>
      </div>`);
  };

  S.split = (el, type = 'lines', extra = {}) => {
    if (!window.SplitText || S.reduced) return null;
    return SplitText.create(el, { type, mask: type.includes('lines') ? 'lines' : undefined, linesClass: 'ln', wordsClass: 'wd', charsClass: 'ch', autoSplit: false, ...extra });
  };

  /* --------------------------------------------------------- arch tunnel
     stage: .tunnel-stage inside a .tunnel section. Chapters: .chapter[data-scene=i] children of stage.
     Returns { tl, at(i, f), render(t), scenes }. Timeline time unit: one scene = 1. */
  S.tunnel = (stage, o = {}) => {
    const opt = Object.assign({ scenes: S.defaultScenes, hold: 0.42, nextScale: 0.74, segLen: 130, scrub: 1, exitColor: '#380D1B', roll: null, zoomEase: (p) => Math.pow(p, 1.25), panEase: smooth, nextFilter: null, bias: 0.5, overshoot: 1.08 }, o);
    const section = stage.closest('.tunnel');
    const list = opt.scenes.map((k) => S.SCENES[k]);
    const chapters = [...stage.querySelectorAll('.chapter')];

    if (S.reduced) {
      section.classList.add('still');
      list.forEach((sc, i) => {
        const fig = document.createElement('figure');
        fig.className = 'still-scene';
        fig.innerHTML = sc.inline ? `<svg viewBox="0 0 ${sc.w} ${sc.h}" role="img" aria-label="${sc.alt}" preserveAspectRatio="xMidYMid slice">${sc.inline}</svg>` : `<img src="${sc.src}" alt="${sc.alt}" width="${sc.w}" height="${sc.h}">`;
        stage.appendChild(fig);
        chapters.filter((c) => +c.dataset.scene === i).forEach((c) => stage.appendChild(c));
      });
      return { tl: null, at: (i, f = 0) => i + f, zoom: (i) => i, render() {}, reduced: true, count: list.length };
    }

    section.style.setProperty('--tunnel-len', `${list.length * opt.segLen + 100}svh`);
    stage.style.background = opt.exitColor;
    const nodes = list.map((sc, i) => {
      const svg = document.createElementNS(NS, 'svg');
      svg.setAttribute('class', 'scene');
      svg.setAttribute('role', 'img');
      svg.setAttribute('aria-label', sc.alt);
      svg.style.zIndex = String(100 - i * 10);
      const mid = `tn-mask-${i}-${Math.random().toString(36).slice(2, 7)}`;
      svg.innerHTML = `
        <defs><mask id="${mid}" maskUnits="userSpaceOnUse" x="-50000" y="-50000" width="100000" height="100000">
          <rect x="-50000" y="-50000" width="100000" height="100000" fill="#fff"/>
          <path class="hole" d="${sc.hole}" fill="#000"/></mask></defs>
        <g class="wrap"><g mask="url(#${mid})"><g class="cam">${sc.inline || `<image href="${sc.src}" width="${sc.w}" height="${sc.h}" preserveAspectRatio="none"/>`}</g></g></g>`;
      stage.insertBefore(svg, stage.firstChild);
      return { sc, svg, wrap: svg.querySelector('.wrap'), cam: svg.querySelector('.cam'), hole: svg.querySelector('.hole') };
    });

    let V = { w: 1, h: 1 };
    const fit = (sc) => {
      const b = Math.max(V.w / sc.w, V.h / sc.h);
      const hw = V.w / (2 * b), hh = V.h / (2 * b);
      const [x0, y0, x1, y1] = sc.box;
      const pad = Math.min(60, hw * 0.12);
      let cx = sc.w * opt.bias;
      cx = clamp(cx, x1 + pad - hw, x0 - pad + hw);
      cx = clamp(cx, hw, sc.w - hw);
      const cy = clamp(sc.h / 2, hh, sc.h - hh);
      const bw = x1 - x0, bh = y1 - y0;
      const Sx = Math.max(V.w / (b * bw), V.h / (b * bh)) * opt.overshoot;
      return { b, c0: [cx, cy], C: [(x0 + x1) / 2, (y0 + y1) / 2], S: Sx };
    };
    let fits = [];
    const measure = () => {
      const r = stage.getBoundingClientRect();
      V = { w: Math.max(1, r.width), h: Math.max(1, r.height) };
      nodes.forEach((n) => n.svg.setAttribute('viewBox', `0 0 ${V.w} ${V.h}`));
      fits = nodes.map((n) => fit(n.sc));
    };

    const camAt = (i, p, h = 1) => {
      const f = fits[i];
      const d = opt.drift && h < 1 ? opt.drift(i, h) : null; // hold-phase camera drift, neutral at h = 1
      const s = Math.pow(f.S, opt.zoomEase(p)) * (d && d.s ? d.s : 1);
      const e = opt.panEase(p);
      const hw = V.w / (2 * f.b * s), hh = V.h / (2 * f.b * s);
      const sc = nodes[i].sc;
      const cx = clamp(lerp(f.c0[0], f.C[0], e) + (d && d.x ? d.x * sc.w : 0), hw, sc.w - hw);
      const cy = clamp(lerp(f.c0[1], f.C[1], e) + (d && d.y ? d.y * sc.h : 0), hh, sc.h - hh);
      const rot = opt.roll ? opt.roll(i, p) : 0;
      return { s, cx, cy, rot, k: f.b * s };
    };
    const tf = (c) => `translate(${V.w / 2} ${V.h / 2}) rotate(${c.rot}) scale(${c.k}) translate(${-c.cx} ${-c.cy})`;

    const state = { t: 0 };
    const view = {};
    // Screen rectangle of scene i's arch box for the current camera (for layering text inside the doorway).
    const boxScreen = (i = view.i, c = view.cur) => {
      const [x0, y0, x1, y1] = nodes[i].sc.box;
      const X = (x) => (x - c.cx) * c.k + V.w / 2, Y = (y) => (y - c.cy) * c.k + V.h / 2;
      return { x: X(x0), y: Y(y0), w: (x1 - x0) * c.k, h: (y1 - y0) * c.k, cx: X((x0 + x1) / 2), cy: Y((y0 + y1) / 2), V };
    };
    let last = -1;
    const render = (t = state.t) => {
      const n = nodes.length;
      const i = clamp(Math.floor(t), 0, n - 1);
      const p = clamp((t - i - opt.hold) / (1 - opt.hold), 0, 1);
      const hp = clamp((t - i) / opt.hold, 0, 1);
      nodes.forEach((node, j) => {
        const vis = j === i || j === i + 1;
        node.svg.style.visibility = vis ? 'visible' : 'hidden';
      });
      const cur = camAt(i, p, hp);
      view.i = i; view.p = p; view.cur = cur;
      const cam = nodes[i];
      const t1 = tf(cur);
      cam.cam.setAttribute('transform', t1);
      cam.hole.setAttribute('transform', t1);
      cam.wrap.removeAttribute('transform');
      cam.svg.style.filter = '';
      if (i + 1 < n) {
        const nx = nodes[i + 1];
        const base = tf(camAt(i + 1, 0));
        nx.cam.setAttribute('transform', base);
        nx.hole.setAttribute('transform', base);
        const f = fits[i];
        const ox = (f.C[0] - cur.cx) * cur.k + V.w / 2, oy = (f.C[1] - cur.cy) * cur.k + V.h / 2;
        const k = lerp(opt.nextScale, 1, smooth(p));
        nx.wrap.setAttribute('transform', `translate(${ox} ${oy}) scale(${k}) translate(${-ox} ${-oy})`);
        nx.svg.style.filter = opt.nextFilter ? opt.nextFilter(p) : '';
      }
      if (i !== last) { stage.dataset.scene = i; last = i; }
      if (opt.onRender) opt.onRender(t, i, p, hp);
    };

    measure();
    render(0);
    const tl = gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: section, start: 'top top', end: 'bottom bottom', scrub: opt.scrub, invalidateOnRefresh: true } });
    tl.to(state, { t: nodes.length, duration: nodes.length, onUpdate: () => render() }, 0);
    let raf = 0;
    window.addEventListener('resize', () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(() => { measure(); render(); }); });
    // at(i, f): timeline time inside scene i (0 = arrival, opt.hold = zoom starts, 1 = next scene).
    return { tl, at: (i, f = 0) => i + f, zoom: (i) => i + opt.hold, render, state, nodes, opt, section, count: nodes.length, view, boxScreen, endBox: (i) => boxScreen(i, camAt(i, 1)), size: () => V };
  };

  /* Jump links for review: ?at=issues / ?at=creator */
  window.addEventListener('load', () => {
    const at = qs.get('at');
    if (at) { const t = document.getElementById(at); if (t) setTimeout(() => window.scrollTo(0, t.getBoundingClientRect().top + scrollY - 60), 60); }
  });
})();


/* Generated from assets/holes/holes.json: real arch openings traced from the illustrations (source px, 1672×941). */
window.STORY_HOLES = {"garden-c":{"img":"garden","at":[952,255],"size":[100,464],"boxes":{"0.46":[955,394,1049,599],"0.62":[955,420,1049,572],"0.8":[955,437,1049,555],"1.0":[955,449,1049,543],"1.33":[955,461,1049,532],"1.6":[955,467,1049,526],"2.0":[955,473,1049,520]},"side":"c","alt":"A figure walks toward a white house with an arched velvet door."},"architecture-r":{"img":"architecture","at":[1386,339],"size":[256,340],"boxes":{"0.46":[1503,384,1637,676],"0.62":[1477,414,1639,676],"0.8":[1456,447,1639,676],"1.0":[1441,476,1639,674],"1.33":[1426,514,1639,674],"1.6":[1420,533,1639,670],"2.0":[1413,561,1639,674]},"side":"r","alt":"A velvet ribbon wall on olive lawns beneath a pale arch."},"spark-l":{"img":"spark","at":[18,324],"size":[242,356],"boxes":{"0.46":[28,406,139,648],"0.62":[22,428,142,621],"0.8":[29,404,156,563],"1.0":[29,406,164,541],"1.33":[26,413,172,523],"1.6":[32,397,187,494],"2.0":[32,397,196,479]},"side":"l","alt":"An olive hand holds a velvet sphere between dark arches."},"spark-r":{"img":"spark","at":[1401,469],"size":[231,229],"boxes":{"0.46":[1472,483,1535,621],"0.62":[1475,482,1556,613],"0.8":[1468,485,1567,609],"1.0":[1459,491,1575,607],"1.33":[1450,497,1591,603],"1.6":[1441,505,1596,602],"2.0":[1433,514,1605,600]},"side":"r","alt":"An olive hand holds a velvet sphere between dark arches."},"fashion-space-r":{"img":"fashion-space","at":[1328,358],"size":[129,392],"boxes":{"0.46":[1336,472,1438,694],"0.62":[1334,488,1438,656],"0.8":[1336,592,1444,727],"1.0":[1336,608,1448,720],"1.33":[1336,608,1448,692],"1.6":[1335,663,1450,735],"2.0":[1336,658,1450,715]},"side":"r","alt":"A woman in olive walks through a velvet arcade."},"beauty-l":{"img":"beauty","at":[142,166],"size":[211,331],"boxes":{"0.46":[216,190,309,392],"0.62":[199,202,316,391],"0.8":[184,215,325,391],"1.0":[172,231,332,391],"1.33":[158,254,339,390],"1.6":[152,270,341,388],"2.0":[148,284,342,381]},"side":"l","alt":"Beauty products before a pale arch, a woman in profile beside them."},"still-life-r":{"img":"still-life","at":[1416,162],"size":[118,374],"boxes":{"0.46":[1419,212,1523,439],"0.62":[1419,244,1531,425],"0.8":[1419,259,1531,399],"1.0":[1419,273,1531,385],"1.33":[1419,287,1531,371],"1.6":[1419,294,1531,364],"2.0":[1419,301,1531,357]},"side":"r","alt":"A woman beside a vase, a staircase rising through pale arches."}};


/* Refined About references (R1–R5) — shared engine.
   Act I  = Cinema travel through REAL arch openings (pixel masks traced from the illustrations,
            assets/holes/*.png) that alternate left / centre / right, plus five hero openings.
   Act II = helpers for the combined editions section (timeline + velvet-roll motion + accordion volumes).
   Act III= automatic (time-based, not scrubbed) kinetic creator with the background-free portrait.
   Exploration only — not production code. */
(function () {
  'use strict';
  const S = window.STORY, HOLES = window.STORY_HOLES;
  const { clamp, lerp, smooth } = S;
  const R = (S.R = {});
  const NS = 'http://www.w3.org/2000/svg';
  R.cutout = { src: 'assets/sergei-cutout.webp', w: 997, h: 1600 };
  R.roman = ['I', 'II', 'III', 'IV', 'V', 'VI'];
  R.sideName = { l: 'left arch', c: 'centre door', r: 'right arch' };

  /* ------------------------------------------------------------ route */
  R.route = (keys) => keys.map((k) => {
    const h = HOLES[k];
    return { key: k, img: h.img, src: S.IMG + h.img + '.webp', w: 1672, h: 941, hole: 'assets/holes/' + k + '.png', at: h.at, size: h.size, boxes: h.boxes, side: h.side, alt: h.alt };
  });
  const pickBox = (boxes, a) => {
    let best = null, bd = 1e9;
    for (const k in boxes) { const d = Math.abs(Math.log(+k / a)); if (d < bd) { bd = d; best = boxes[k]; } }
    return best;
  };

  /* ----------------------------------------------------------- tunnel v2
     Each scene is the real illustration. Its opening is a raster mask (exact pixels of the arch
     interior, foreground pieces excluded) that is CLOSED at rest — the picture looks untouched —
     and dissolves open only as the camera starts to move into it. The camera ends on the largest
     rectangle inside the opening that matches the viewport's aspect, so it always exits through
     the opening itself. pre = scroll length (in scene units) reserved for the hero before scene 0. */
  R.tunnel = (stage, o = {}) => {
    const opt = Object.assign({ route: [], hold: 0.45, nextScale: 0.84, segLen: 135, pre: 0, scrub: 1, exitColor: '#14040a',
      overshoot: 1.1, open: [0.0, 0.34], zoomEase: (p) => Math.pow(p, 1.3), panEase: smooth, roll: 0, haze: true, onRender: null }, o);
    const section = stage.closest('.tunnel');
    const list = opt.route;
    const chapters = [...stage.querySelectorAll('.chapter')];

    if (S.reduced) {
      section.classList.add('still');
      list.forEach((sc, i) => {
        const fig = document.createElement('figure');
        fig.className = 'still-scene';
        fig.innerHTML = `<img src="${sc.src}" alt="${sc.alt}" width="${sc.w}" height="${sc.h}">`;
        stage.appendChild(fig);
        chapters.filter((c) => +c.dataset.scene === i).forEach((c) => stage.appendChild(c));
      });
      return { tl: null, at: (i, f = 0) => i + f, zoom: (i) => i, reduced: true, count: list.length, pre: 0 };
    }

    section.style.setProperty('--tunnel-len', `${(list.length + opt.pre) * opt.segLen + 100}svh`);
    stage.style.background = opt.exitColor;
    const nodes = list.map((sc, i) => {
      const svg = document.createElementNS(NS, 'svg');
      svg.setAttribute('class', 'scene');
      svg.setAttribute('role', 'img');
      svg.setAttribute('aria-label', sc.alt);
      svg.style.zIndex = String(100 - i * 10);
      const mid = `rf-mask-${i}-${Math.random().toString(36).slice(2, 7)}`;
      svg.innerHTML = `
        <defs><mask id="${mid}" maskUnits="userSpaceOnUse" x="-50000" y="-50000" width="100000" height="100000">
          <rect x="-50000" y="-50000" width="100000" height="100000" fill="#fff"/>
          <g class="hole"><image href="${sc.hole}" x="${sc.at[0]}" y="${sc.at[1]}" width="${sc.size[0]}" height="${sc.size[1]}" preserveAspectRatio="none" opacity="0"/></g>
        </mask></defs>
        <g class="wrap"><g mask="url(#${mid})"><g class="cam"><image href="${sc.src}" width="${sc.w}" height="${sc.h}" preserveAspectRatio="none"/></g></g></g>`;
      stage.insertBefore(svg, stage.firstChild);
      return { sc, svg, wrap: svg.querySelector('.wrap'), cam: svg.querySelector('.cam'), hole: svg.querySelector('.hole'), holeImg: svg.querySelector('.hole image') };
    });

    let V = { w: 1, h: 1 };
    let fits = [];
    const fit = (sc) => {
      const b = Math.max(V.w / sc.w, V.h / sc.h);
      const hw = V.w / (2 * b), hh = V.h / (2 * b);
      const box = pickBox(sc.boxes, V.w / V.h);
      const [x0, y0, x1, y1] = box;
      const ox0 = sc.at[0], oy0 = sc.at[1], ox1 = ox0 + sc.size[0], oy1 = oy0 + sc.size[1];
      const px = Math.min(90, hw * 0.16), py = Math.min(60, hh * 0.1);
      // keep the whole opening in frame at rest (fall back to the exit box if it cannot fit)
      let lo = ox1 + px - hw, hi = ox0 - px + hw;
      if (lo > hi) { lo = x1 + px - hw; hi = x0 - px + hw; }
      let cx = clamp(sc.w / 2, lo, hi);
      cx = clamp(cx, hw, sc.w - hw);
      let vlo = oy1 + py - hh, vhi = oy0 - py + hh;
      if (vlo > vhi) { vlo = y1 + py - hh; vhi = y0 - py + hh; }
      const cy = clamp(clamp(sc.h / 2, vlo, vhi), hh, sc.h - hh);
      const Sx = Math.max(V.w / (b * (x1 - x0)), V.h / (b * (y1 - y0))) * opt.overshoot;
      return { b, c0: [cx, cy], C: [(x0 + x1) / 2, (y0 + y1) / 2], S: Sx, box };
    };
    const measure = () => {
      const r = stage.getBoundingClientRect();
      V = { w: Math.max(1, r.width), h: Math.max(1, r.height) };
      nodes.forEach((n) => n.svg.setAttribute('viewBox', `0 0 ${V.w} ${V.h}`));
      fits = nodes.map((n) => fit(n.sc));
    };
    const dir = (i) => ({ l: -1, c: 0, r: 1 })[nodes[i].sc.side];
    const camAt = (i, p) => {
      const f = fits[i], sc = nodes[i].sc;
      const s = Math.pow(f.S, opt.zoomEase(p));
      const e = opt.panEase(p);
      const hw = V.w / (2 * f.b * s), hh = V.h / (2 * f.b * s);
      const cx = clamp(lerp(f.c0[0], f.C[0], e), hw, sc.w - hw);
      const cy = clamp(lerp(f.c0[1], f.C[1], e), hh, sc.h - hh);
      const rot = opt.roll ? opt.roll * dir(i) * Math.sin(Math.PI * p) : 0;
      return { s, cx, cy, rot, k: f.b * s };
    };
    const tf = (c) => `translate(${V.w / 2} ${V.h / 2}) rotate(${c.rot}) scale(${c.k}) translate(${-c.cx} ${-c.cy})`;
    const toScreen = (c, x, y) => [(x - c.cx) * c.k + V.w / 2, (y - c.cy) * c.k + V.h / 2];
    const view = {};
    const state = { t: -opt.pre };

    const render = (tRaw = state.t) => {
      const n = nodes.length;
      const t = Math.max(0, tRaw);
      const i = clamp(Math.floor(t), 0, n - 1);
      const p = clamp((t - i - opt.hold) / (1 - opt.hold), 0, 1);
      const hp = clamp((t - i) / opt.hold, 0, 1);
      nodes.forEach((node, j) => { node.svg.style.visibility = (j === i || j === i + 1) ? 'visible' : 'hidden'; });
      const cur = camAt(i, p);
      Object.assign(view, { i, p, hp, cur });
      const nd = nodes[i];
      const t1 = tf(cur);
      nd.cam.setAttribute('transform', t1);
      nd.hole.setAttribute('transform', t1);
      nd.wrap.removeAttribute('transform');
      nd.svg.style.filter = '';
      const op = smooth(clamp((p - opt.open[0]) / (opt.open[1] - opt.open[0]), 0, 1));
      nd.holeImg.setAttribute('opacity', op.toFixed(3));
      if (i + 1 < n) {
        const nx = nodes[i + 1];
        const base = tf(camAt(i + 1, 0));
        nx.cam.setAttribute('transform', base);
        nx.hole.setAttribute('transform', base);
        nx.holeImg.setAttribute('opacity', '0');
        const f = fits[i];
        const [ox, oy] = toScreen(cur, f.C[0], f.C[1]);
        const k = lerp(opt.nextScale, 1, smooth(p));
        nx.wrap.setAttribute('transform', `translate(${ox} ${oy}) scale(${k}) translate(${-ox} ${-oy})`);
        // atmospheric depth: the world beyond the arch is lighter and softer until we arrive
        const q = smooth(p);
        nx.svg.style.filter = opt.haze ? `brightness(${(1.16 - 0.16 * q).toFixed(3)}) saturate(${(0.72 + 0.28 * q).toFixed(3)})` : '';
      }
      stage.dataset.scene = i;
      if (opt.onRender) opt.onRender(tRaw, i, p, hp);
    };
    // Screen rect of scene i's opening (bbox) at the current camera — used by heroes to frame the door.
    const holeRect = (i = view.i) => {
      const c = i === view.i ? view.cur : camAt(i, 0), sc = nodes[i].sc;
      const [x0, y0] = toScreen(c, sc.at[0], sc.at[1]);
      return { x: x0, y: y0, w: sc.size[0] * c.k, h: sc.size[1] * c.k };
    };

    measure();
    render(-opt.pre);
    const tl = gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: section, start: 'top top', end: 'bottom bottom', scrub: opt.scrub, invalidateOnRefresh: true } });
    tl.fromTo(state, { t: -opt.pre }, { t: nodes.length, duration: nodes.length + opt.pre, onUpdate: () => render() }, 0);
    let raf = 0;
    addEventListener('resize', () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(() => { measure(); render(); }); });
    return { tl, at: (i, f = 0) => opt.pre + i + f, zoom: (i) => opt.pre + i + opt.hold, pre: opt.pre, render, state, nodes, opt, section, count: nodes.length, view, holeRect, size: () => V };
  };

  /* ------------------------------------------------------------- cinema
     Letterbox bars close mid-flight, grain, vignette, slate with scene/arch + timecode, typed subtitles. */
  R.cinema = (stage, o) => {
    const route = R.route(o.route);
    const reels = o.reels || ['Opening', 'Purpose', 'Practice', 'Voices', 'Editions'];
    stage.insertAdjacentHTML('beforeend', `
      <div class="cn-vignette"></div><div class="cn-grain"></div>
      <div class="cn-bar t"></div><div class="cn-bar b"></div>
      <div class="cn-slate" aria-hidden="true"><span class="ch"></span><span class="tc">00:00:00</span></div>`);
    S.copy.chapters.forEach((c, i) => {
      if (i === 0) return;
      stage.insertAdjacentHTML('beforeend', `<div class="chapter cn-sub" data-scene="${i}"><h2>${c.title}</h2><p>${c.body}</p></div>`);
    });
    const hero = R.heroes[o.hero](stage, route, o);
    const bars = stage.querySelectorAll('.cn-bar');
    const ch = stage.querySelector('.cn-slate .ch'), tc = stage.querySelector('.cn-slate .tc');
    let T = null;
    T = R.tunnel(stage, Object.assign({ route, pre: hero.pre || 0, exitColor: o.exitColor,
      onRender(t, i, p) {
        const lb = Math.sin(Math.PI * p) * 12;
        bars.forEach((b) => (b.style.height = lb + 'vh'));
        const sc = route[i];
        ch.textContent = t < 0 ? 'Opening titles' : `Scene ${R.roman[i]} · ${reels[i]} — ${p > 0.02 ? 'through the ' + R.sideName[sc.side] : 'hold'}`;
        const s = Math.floor((t + (hero.pre || 0)) * 23.4);
        tc.textContent = `00:${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
        if (hero.render && T) hero.render(t, i, p, T);
      } }, o.tunnel || {}));
    if (S.reduced) return T;
    stage.querySelectorAll('.cn-sub').forEach((el) => {
      const i = +el.dataset.scene;
      const sp = S.split(el.querySelector('h2'), 'words,chars');
      gsap.set(el, { autoAlpha: 0 });
      T.tl.set(el, { autoAlpha: 1 }, T.at(i, 0.02))
        .fromTo(sp.chars, { autoAlpha: 0 }, { autoAlpha: 1, stagger: 0.004, duration: 0.01 }, T.at(i, 0.03))
        .fromTo(el.querySelector('p'), { autoAlpha: 0, y: 8 }, { autoAlpha: 1, y: 0, duration: 0.1 }, T.at(i, 0.18))
        .to(el, { autoAlpha: 0, duration: 0.08 }, T.zoom(i) + 0.02);
    });
    hero.play(T);
    return T;
  };

  /* -------------------------------------------------------------- heroes
     Each builds chapter 0 (data-scene="0") plus overlays, plays an automatic intro on load, and
     hands over to the arch travel during the `pre` scroll range. */
  const presents = () => `${S.copy.chapters[0].eyebrow} presents`;
  const lede = () => S.copy.chapters[0].body;
  R.heroes = {
    /* Premiere — curtains part on the real garden scene; the title sits in the empty sky and a drawn
       arch outline frames the real door you are about to walk through. */
    premiere(stage) {
      stage.insertAdjacentHTML('beforeend', `
        <div class="chapter hero hp" data-scene="0">
          <p class="kicker">${presents()}</p>
          <h1 class="hp-title"><span class="ln">The Spark</span><span class="ln"><em>of</em> Life</span></h1>
          <p class="hp-lede">${lede()}</p>
        </div>
        <div class="hp-ring" aria-hidden="true"><svg viewBox="0 0 100 200" preserveAspectRatio="none"><path d="M3 200V50A47 47 0 0 1 97 50V200" pathLength="1" vector-effect="non-scaling-stroke"/></svg><span>Step through</span></div>
        <div class="hp-curtain t" aria-hidden="true"></div><div class="hp-curtain b" aria-hidden="true"></div>`);
      const ring = stage.querySelector('.hp-ring');
      return {
        pre: 0.3,
        render(t, i, p, T) {
          if (i !== 0 || p > 0.25) { ring.style.visibility = 'hidden'; return; }
          ring.style.visibility = '';
          const r = T.holeRect(0), m = Math.max(10, r.w * 0.18);
          Object.assign(ring.style, { left: r.x - m + 'px', top: r.y - m + 'px', width: r.w + 2 * m + 'px', height: r.h + m + 'px' });
        },
        play(T) {
          const h = stage.querySelector('.hp');
          const sp = S.split(h.querySelector('h1'), 'lines');
          gsap.timeline({ delay: 0.15 })
            .to('.hp-curtain.t', { yPercent: -100, duration: 1.6, ease: 'expo.inOut' }, 0)
            .to('.hp-curtain.b', { yPercent: 100, duration: 1.6, ease: 'expo.inOut' }, 0)
            .set('.hp-curtain', { autoAlpha: 0 }, 1.6)   // parted curtains leave a half-pixel seam at the frame edge
            .from(h.querySelector('.kicker'), { autoAlpha: 0, letterSpacing: '.6em', duration: 1.4, ease: 'power3.out' }, 0.7)
            .from(sp.lines, { yPercent: 110, duration: 1.3, stagger: 0.12, ease: 'expo.out' }, 0.9)
            .from(h.querySelector('.hp-lede'), { autoAlpha: 0, y: 16, duration: 1, ease: 'power3.out' }, 1.4)
            .fromTo(ring.querySelector('path'), { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 1.6, ease: 'power2.inOut' }, 1.3)
            .from(ring.querySelector('span'), { autoAlpha: 0, duration: 0.6 }, 2.4);
          gsap.set(ring.querySelector('path'), { strokeDasharray: 1 });
          T.tl.fromTo(h, { autoAlpha: 1, y: 0, filter: 'blur(0px)' }, { autoAlpha: 0, y: -40, filter: 'blur(10px)', duration: 0.25, ease: 'power1.in', immediateRender: false }, 0.02)
            .fromTo(ring, { autoAlpha: 1 }, { autoAlpha: 0, duration: 0.06, immediateRender: false }, T.zoom(0));
        },
      };
    },

    /* Arch iris — the page opens on black; an arch-shaped iris rises to frame the first picture while
       the title flanks it. Scrolling widens the iris to the full screen before the camera moves. */
    iris(stage) {
      stage.insertAdjacentHTML('beforeend', `
        <div class="hi-iris" aria-hidden="true"><i></i></div>
        <div class="chapter hero hi" data-scene="0">
          <h1><span class="w1">The<br>Spark</span><span class="w2"><em>of</em><br>Life</span></h1>
          <div class="hi-meta"><p class="kicker">${presents()}</p><p class="hi-lede">${lede()}</p></div>
        </div>`);
      const iris = stage.querySelector('.hi-iris i');
      return {
        pre: 0.5,
        play(T) {
          const h = stage.querySelector('.hi');
          const w1 = S.split(h.querySelector('.w1'), 'words,chars'), w2 = S.split(h.querySelector('.w2'), 'words,chars');
          const rest = matchMedia('(max-width: 767px)').matches ? { '--iw': '74vw', '--ih': '50vh' } : { '--iw': '34vw', '--ih': '74vh' };
          gsap.set(iris, rest);
          gsap.timeline({ delay: 0.2 })
            .fromTo(iris, { '--iw': '0.4vw', '--ih': '6vh' }, { ...rest, duration: 2, ease: 'expo.inOut' }, 0)
            .from(w1.chars, { xPercent: 120, autoAlpha: 0, stagger: { each: 0.035, from: 'end' }, duration: 1.1, ease: 'expo.out' }, 0.9)
            .from(w2.chars, { xPercent: -120, autoAlpha: 0, stagger: 0.035, duration: 1.1, ease: 'expo.out' }, 0.9)
            .from(h.querySelectorAll('.hi-meta > *'), { autoAlpha: 0, y: 14, duration: 1, stagger: 0.1 }, 1.5);
          const NI = { immediateRender: false };
          T.tl.fromTo(iris, rest, { '--iw': '260vw', '--ih': '240vh', duration: 0.45, ease: 'power2.in', ...NI }, 0)
            .fromTo(h.querySelector('.w1'), { xPercent: 0, autoAlpha: 1 }, { xPercent: -60, autoAlpha: 0, duration: 0.35, ease: 'power2.in', ...NI }, 0)
            .fromTo(h.querySelector('.w2'), { xPercent: 0, autoAlpha: 1 }, { xPercent: 60, autoAlpha: 0, duration: 0.35, ease: 'power2.in', ...NI }, 0)
            .fromTo(h.querySelector('.hi-meta'), { autoAlpha: 1 }, { autoAlpha: 0, duration: 0.2, ...NI }, 0);
        },
      };
    },

    /* Film strip — a projector gate flicks through all five scenes, lands on the first; the reels of the
       other scenes wait on either side. Scrolling opens the gate to full frame. */
    strip(stage, route) {
      const frames = (arr) => arr.map((sc) => `<span class="fr"><img src="${sc.src}" alt=""></span>`).join('');
      stage.insertAdjacentHTML('beforeend', `
        <div class="hs" aria-hidden="true">
          <div class="hs-gate"><div class="hs-flick">${route.slice(1).concat(route.slice(0, 1)).map((sc) => `<img src="${sc.src}" alt="">`).join('')}</div></div>
          <div class="hs-reels"><div class="hs-reel l">${frames([route[3], route[4], route[2]])}</div><div class="hs-reel r">${frames([route[1], route[2], route[3]])}</div></div>
        </div>
        <div class="chapter hero hs-t" data-scene="0">
          <p class="kicker">${presents()} · a film in five scenes</p>
          <h1>The Spark <em>of</em> Life</h1>
          <p class="hs-lede">${lede()}</p>
        </div>`);
      const gate = stage.querySelector('.hs');
      return {
        pre: 0.5,
        play(T) {
          const imgs = [...stage.querySelectorAll('.hs-flick img')];
          const tl = gsap.timeline({ delay: 0.3 });
          imgs.forEach((im, k) => tl.set(imgs, { autoAlpha: (j) => (j === k ? 1 : 0) }, k * 0.24));
          tl.to('.hs-flick', { autoAlpha: 0, duration: 0.5 }, imgs.length * 0.24 + 0.2)
            .from('.hs-reel.l', { xPercent: -30, autoAlpha: 0, duration: 1.4, ease: 'expo.out' }, 0)
            .from('.hs-reel.r', { xPercent: 30, autoAlpha: 0, duration: 1.4, ease: 'expo.out' }, 0)
            .from('.hs-t h1', { yPercent: 60, autoAlpha: 0, duration: 1.2, ease: 'expo.out' }, 0.5)
            .from(['.hs-t .kicker', '.hs-t .hs-lede'], { autoAlpha: 0, duration: 1 }, 0.9);
          gsap.to('.hs-reel .fr', { yPercent: -6, duration: 0.18, repeat: -1, yoyo: true, ease: 'steps(1)' });
          const rest = matchMedia('(max-width: 767px)').matches ? { '--gw': '84vw', '--gh': '40vh' } : { '--gw': '44vw', '--gh': '50vh' };
          gsap.set(gate, rest);
          const NI = { immediateRender: false };
          T.tl.fromTo(gate, rest, { '--gw': '104vw', '--gh': '104vh', duration: 0.45, ease: 'power2.inOut', ...NI }, 0)
            .fromTo('.hs-reels', { '--rx': '0vw' }, { '--rx': '70vw', duration: 0.4, ease: 'power2.in', ...NI }, 0)
            .fromTo('.hs-t', { autoAlpha: 1, y: 0 }, { autoAlpha: 0, y: 30, duration: 0.25, ...NI }, 0);
        },
      };
    },

    /* Projector — a dark theatre; a beam falls on an arch-shaped screen, the leader counts down 3-2-1,
       the picture flickers on. Scrolling lets the screen take the whole room. */
    projector(stage) {
      stage.insertAdjacentHTML('beforeend', `
        <div class="hq" aria-hidden="true">
          <div class="hq-room"><div class="hq-beam"></div><div class="hq-dust"></div></div>
          <div class="hq-screen"><div class="hq-black"><div class="hq-leader"><i></i><b>3</b></div></div></div>
        </div>
        <div class="chapter hero hq-t" data-scene="0">
          <p class="kicker">${presents()}</p>
          <h1><em>The Spark</em><span>of Life</span></h1>
          <p class="hq-lede">${lede()}</p>
        </div>`);
      const screen = stage.querySelector('.hq');
      return {
        pre: 0.5,
        play(T) {
          const b = stage.querySelector('.hq-leader b');
          const tl = gsap.timeline({ delay: 0.2 });
          tl.from('.hq-beam', { autoAlpha: 0, duration: 0.8 }, 0)
            .fromTo('.hq-leader i', { rotate: 0 }, { rotate: 1080, duration: 2.1, ease: 'none' }, 0.2)
            .call(() => (b.textContent = '2'), null, 0.9).call(() => (b.textContent = '1'), null, 1.6)
            .to('.hq-black', { autoAlpha: 0, duration: 0.6, ease: 'steps(5)' }, 2.3)
            .from('.hq-t h1 > *', { yPercent: 100, autoAlpha: 0, stagger: 0.12, duration: 1.2, ease: 'expo.out' }, 1.2)
            .from(['.hq-t .kicker', '.hq-t .hq-lede'], { autoAlpha: 0, duration: 1 }, 1.8);
          const rest = matchMedia('(max-width: 767px)').matches
            ? { '--sw': '70vw', '--sh': '44vh', '--sx': '50%', '--sb': '40vh' } : { '--sw': '30vw', '--sh': '66vh', '--sx': '64%', '--sb': '7vh' };
          gsap.set(screen, rest);
          const NI = { immediateRender: false };
          // the screen grows to fill the frame: it also drops and centres, so no letterbox is left below it
          T.tl.fromTo(screen, rest, { '--sw': '260vw', '--sh': '240vh', '--sx': '50%', '--sb': '-90vh', duration: 0.45, ease: 'power2.in', ...NI }, 0)
            .fromTo('.hq-room', { autoAlpha: 1 }, { autoAlpha: 0, duration: 0.25, ...NI }, 0)
            .fromTo('.hq-t', { autoAlpha: 1, x: 0 }, { autoAlpha: 0, x: -40, duration: 0.25, ...NI }, 0);
        },
      };
    },

    /* Title sequence — the first picture lives inside the giant word SPARK; scrolling dives into the
       letter until the picture becomes the screen. */
    type(stage, route) {
      stage.insertAdjacentHTML('beforeend', `
        <div class="ht-bg" aria-hidden="true"></div>
        <div class="chapter hero ht" data-scene="0">
          <p class="kicker ht-meta">${presents()}</p>
          <p class="ht-the ht-meta">The</p>
          <h1 aria-label="The Spark of Life"><span class="ht-word" style="background-image:url('${route[0].src}')">Spark</span></h1>
          <p class="ht-of ht-meta"><em>of</em> Life</p>
          <p class="ht-lede ht-meta">${lede()}</p>
        </div>`);
      return {
        pre: 0.55,
        play(T) {
          const word = stage.querySelector('.ht-word');
          gsap.timeline({ delay: 0.2 })
            .fromTo(word, { clipPath: 'inset(0 0 100% 0)', scale: 1.12 }, { clipPath: 'inset(0 0 0% 0)', scale: 1, duration: 1.8, ease: 'expo.inOut' }, 0)
            .from('.ht .kicker', { autoAlpha: 0, duration: 1 }, 0.6)
            .from(['.ht-the', '.ht-of'], { autoAlpha: 0, y: 20, stagger: 0.15, duration: 1, ease: 'power3.out' }, 1.1)
            .from('.ht-lede', { autoAlpha: 0, duration: 1 }, 1.5);
          gsap.fromTo(word, { backgroundPosition: '30% 40%' }, { backgroundPosition: '70% 60%', duration: 14, ease: 'sine.inOut', repeat: -1, yoyo: true });
          const NI = { immediateRender: false };
          T.tl.fromTo('.ht-meta', { autoAlpha: 1 }, { autoAlpha: 0, duration: 0.15, ...NI }, 0)
            .fromTo('.ht h1', { scale: 1 }, { scale: 36, duration: 0.5, ease: 'power3.in', ...NI }, 0)
            .fromTo('.ht-bg', { autoAlpha: 1 }, { autoAlpha: 0, duration: 0.12, ...NI }, 0.4)
            .fromTo('.ht', { autoAlpha: 1 }, { autoAlpha: 0, duration: 0.1, ...NI }, 0.44);
        },
      };
    },
  };

  /* --------------------------------------------------------- editions kit */
  R.months = [
    { k: 'Jun', m: 6 }, { k: 'Jul', m: 7 }, { k: 'Aug', m: 8 }, { k: 'Sep', m: 9 }, { k: 'Oct', m: 10 }, { k: 'Nov', m: 11 }, { k: 'Dec', m: 12 },
  ];
  R.issueMonth = [6, 7, 9, 11.5];
  R.monthOf = (a) => { // continuous active index → month position (for playheads)
    const j = clamp(Math.floor(a), 0, 3), f = clamp(a - j, 0, 1);
    return j >= 3 ? R.issueMonth[3] : lerp(R.issueMonth[j], R.issueMonth[j + 1], smooth(f));
  };
  // Lift / open envelopes for issue j at continuous active index a (overlapping hand-offs, long dwell).
  R.lift = (d) => smooth(clamp((d + 0.5) / 0.2, 0, 1)) * (1 - smooth(clamp((d - 0.55) / 0.25, 0, 1)));
  R.open = (d) => smooth(clamp((d + 0.3) / 0.18, 0, 1)) * (1 - smooth(clamp((d - 0.42) / 0.13, 0, 1)));
  R.capOp = (d) => smooth(clamp((d + 0.2) / 0.12, 0, 1)) * (1 - smooth(clamp((d - 0.42) / 0.1, 0, 1)));

  /* Volume: a magazine that is a spine (w=0), a cover (w=1) or an open spread (w=2). */
  R.vol = (issue, cls = '') => {
    const el = S.el(`<div class="vol ${cls}" data-issue="${issue.key}"><div class="vol-lbl" aria-hidden="true"><b>№${issue.no} · ${issue.short} 2026</b></div></div>`);
    el.insertBefore(S.book(issue), el.firstChild);
    el._book = el.querySelector('.book'); el._leaf = el.querySelector('.book-leaf'); el._lbl = el.querySelector('.vol-lbl');
    return el;
  };
  R.setVol = (el, w, P, sp = 0.14) => {
    const a = clamp(w, 0, 1), o = clamp(w - 1, 0, 1);
    el.style.width = P * (sp + (1 - sp) * a + o) + 'px';
    el._book.style.transform = `translateX(${-P * (1 - o)}px)`;
    el._leaf.style.transform = `rotateY(${-180 * o}deg)`;
    el._lbl.style.opacity = String(1 - clamp(a * 1.8, 0, 1));
  };
  R.cap = (is) => `<div class="ed-cap"><p class="kicker">№${is.no} · ${is.label} — ${is.topic}</p><h3>${is.title}</h3><p>${is.body}</p></div>`;
  // Reduced motion: every edition open with its caption, plus the honest month ruler.
  R.issuesStill = (host) => {
    host.innerHTML = `<div class="ed-still">${R.ruler()}${S.issues.map((is) => `<div class="ed-still-row"><div class="ed-still-book"></div>${R.cap(is)}</div>`).join('')}</div>`;
    host.querySelectorAll('.ed-still-book').forEach((b, j) => b.appendChild(S.book(S.issues[j])));
  };
  R.ruler = (cls = '') => `<div class="ruler ${cls}" aria-hidden="true">${R.months.map((m) => `<span class="mo ${[8, 10].includes(m.m) ? 'empty' : ''}" data-m="${m.m}"><i></i><b>${m.k}</b>${[8, 10].includes(m.m) ? '<em>no edition</em>' : ''}</span>`).join('')}<span class="ph"></span></div>`;

  /* ------------------------------------------------------------- creator
     Automatic kinetic reveal (plays once when the section enters; no scroll scrubbing).
     The portrait is the background-free cut-out, standing between a filled name (behind him) and the
     same name as an outline (in front of him) — the outline reads across his silhouette. */
  R.creator = (host, o = {}) => {
    const c = S.creator;
    const opt = Object.assign({ slices: 7, dir: 'v', theme: 'velvet', marquee: false, id: 'kc-h' }, o);
    const N = opt.slices;
    const sl = Array.from({ length: N }, (_, k) => opt.dir === 'v'
      ? `<i style="left:${(k / N) * 100}%;width:${100 / N + 0.2}%;background-size:${N * 100}% 100%;background-position:${(k / (N - 1)) * 100}% 0"></i>`
      : `<i style="top:${(k / N) * 100}%;height:${100 / N + 0.2}%;background-size:100% ${N * 100}%;background-position:0 ${(k / (N - 1)) * 100}%"></i>`).join('');
    const nameRow = (w) => `<span class="kc-row"><b>${w}</b></span>`;
    const name = `${nameRow(c.first)}${nameRow(c.last)}`;
    const mq = (w) => `<span class="kc-mq"><span>${(w + ' · ').repeat(6)}</span><span>${(w + ' · ').repeat(6)}</span></span>`;
    host.innerHTML = `
      <div class="kc kc-${opt.theme} kc-${opt.dir}">
        ${opt.marquee ? `<div class="kc-marquee" aria-hidden="true">${mq(c.first + ' ' + c.last)}${mq(c.role)}</div>` : ''}
        <div class="kc-name fill" aria-hidden="true">${name}</div>
        <figure class="kc-photo" role="img" aria-label="${c.alt}">${sl}</figure>
        <div class="kc-name line" aria-hidden="true">${name}</div>
        <div class="kc-copy kc-a">
          <p class="kicker">The creator · ${c.role}</p>
          <h2 id="${opt.id}" class="kc-h">${c.first} ${c.last}</h2>
          <p class="kc-lede">${c.lede}</p>
          <div class="actions"><a class="btn ${opt.theme === 'blush' ? '' : 'inverse'}" href="#issues">Read the latest edition</a></div>
        </div>
        <div class="kc-copy kc-b">
          <blockquote>“${c.quote}”</blockquote>
          <cite>${c.source}</cite>
          <ul class="kc-notes">${c.notes.map(([k, v]) => `<li><span>${k}</span>${v}</li>`).join('')}</ul>
        </div>
      </div>`;
    host.querySelectorAll('.kc-photo i').forEach((i) => (i.style.backgroundImage = `url('${R.cutout.src}')`));
    const root = host.querySelector('.kc');
    // The giant name crosses his torso, never his face: the cut-out's chin sits at 24% of its height.
    const place = () => {
      const ph = root.querySelector('.kc-photo'), r = root.getBoundingClientRect(), p = ph.getBoundingClientRect();
      root.style.setProperty('--name-top', (p.top - r.top + p.height * 0.29) + 'px');
    };
    place(); addEventListener('resize', place); addEventListener('load', place);
    if (S.reduced) return;
    const v = opt.dir === 'v';
    const tl = gsap.timeline({ paused: true, defaults: { ease: 'expo.out' } });
    tl.from(root.querySelectorAll('.kc-photo i'), v
        ? { yPercent: (k) => (k % 2 ? 1 : -1) * 90, autoAlpha: 0, duration: 1.5, stagger: { each: 0.07, from: 'center' } }
        : { xPercent: (k) => (k % 2 ? 1 : -1) * 70, autoAlpha: 0, duration: 1.5, stagger: { each: 0.06, from: 'end' } }, 0)
      .from(root.querySelectorAll('.kc-name.fill .kc-row b'), { yPercent: 105, duration: 1.3, stagger: 0.12 }, 0.35)
      .fromTo(root.querySelectorAll('.kc-name.line .kc-row b'), { clipPath: 'inset(0 0 100% 0)' }, { clipPath: 'inset(0 0 0% 0)', duration: 1.4, stagger: 0.12, ease: 'power3.inOut' }, 0.9)
      .from(root.querySelectorAll('.kc-copy > *'), { autoAlpha: 0, y: 24, duration: 1, stagger: 0.07 }, 1.2);
    if (opt.marquee) {
      tl.from(root.querySelector('.kc-marquee'), { autoAlpha: 0, duration: 1.2 }, 0.2);
      root.querySelectorAll('.kc-mq').forEach((m, k) => gsap.to(m, { xPercent: k % 2 ? 0 : -50, startAt: { xPercent: k % 2 ? -50 : 0 }, duration: 38, ease: 'none', repeat: -1 }));
    }
    ScrollTrigger.create({ trigger: root, start: 'top 62%', once: true, onEnter: () => tl.play() });
  };
})();
