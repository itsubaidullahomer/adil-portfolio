{
const $ = (s, c = document) => c.querySelector(s);
const $$ = (s, c = document) => [...c.querySelectorAll(s)];
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const fine = matchMedia('(pointer: fine)').matches;
const TAU = Math.PI * 2;

/* ---------- liquid emerald texture (shared by both blob words) ---------- */
const fluid = document.createElement('canvas'); fluid.width = 192; fluid.height = 120;
const fx = fluid.getContext('2d');
const drops = [
  ['#2F6B57', .23, .31, 0], ['#9BC0AE', .17, .27, 1.7], ['#EAE5D7', .29, .19, 3.1],
  ['#1D4A3C', .13, .37, 4.4], ['#5E9C84', .21, .15, 2.2], ['#0A1F18', .19, .23, 5.3], ['#C9D9CF', .11, .29, .8]
];
function paintFluid(t) {
  const w = fluid.width, h = fluid.height;
  fx.globalCompositeOperation = 'source-over';
  fx.fillStyle = '#12352B'; fx.fillRect(0, 0, w, h);
  drops.forEach(([c, a, b, p], i) => {
    const x = w * (.5 + .45 * Math.sin(t * a * .001 + p)), y = h * (.5 + .45 * Math.cos(t * b * .001 + p * 1.3));
    const r = w * (.32 + .12 * Math.sin(t * .0007 + i));
    const g = fx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, c); g.addColorStop(1, c + '00');
    fx.fillStyle = g; fx.fillRect(0, 0, w, h);
  });
}

/* ---------- giant word + liquid blob cursor (Designely-style) ---------- */
function BlobWord(root, o) {
  const base = $('.word-base', root), rev = $('.word-reveal', root);
  const b = base.getContext('2d'), r = rev.getContext('2d');
  const N = 14, trail = Array.from({ length: N }, () => ({ x: 0, y: 0 }));
  const sat = { x: 0, y: 0, vx: 0, vy: 0 };
  let W = 0, H = 0, D = 1, fs = 100, R0 = 80, ls = 0, lines = [o.word], ys = [0];
  let tx = 0, ty = 0, inside = false, moved = false, last = 0, scale = 0, visible = true;
  const font = ctx => {
    ctx.font = `800 ${fs}px "Inter Tight", system-ui, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
    if ('letterSpacing' in ctx) ctx.letterSpacing = ls + 'px';
  };
  const widest = () => Math.max(...lines.map(l => b.measureText(l).width));
  const text = (ctx, color) => { font(ctx); ctx.fillStyle = color; lines.forEach((l, i) => ctx.fillText(l, W / 2 - ls / 2, ys[i])); };
  function layout() {
    D = Math.min(devicePixelRatio || 1, 2); W = root.clientWidth;
    lines = (o.narrow && W < 700) ? o.narrow : [o.word];
    fs = 100; ls = -100 * o.track; font(b);
    fs = 100 * W * o.fit / widest(); ls = -fs * o.track; font(b);
    fs *= W * o.fit / widest(); ls = -fs * o.track; font(b);
    if (o.bottom) {
      // sentence sits on the bottom edge; descenders are cropped by the edge
      const lh = fs * .9;
      H = Math.round(fs * o.capH + lh * (lines.length - 1));
      root.style.height = H + 'px';
      ys = lines.map((_, i) => H - fs * o.drop - lh * (lines.length - 1 - i));
    } else {
      H = root.clientHeight;
      if (fs > H * o.maxH) { fs = H * o.maxH; ls = -fs * o.track; font(b); }
      const m = b.measureText(lines[0]);
      ys = [H * o.cy + (m.actualBoundingBoxAscent || fs * .72) / 2];
    }
    [base, rev].forEach(c => { c.width = Math.round(W * D); c.height = Math.round(H * D); });
    R0 = Math.max(46, Math.min(170, Math.min(W, H) * o.r));
    trail.forEach(p => { p.x = W * .35; p.y = H * .5; }); sat.x = W * .35; sat.y = H * .5;
    b.setTransform(D, 0, 0, D, 0, 0); b.clearRect(0, 0, W, H);
    text(b, o.ink);
  }
  root.addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse') return;
    const rc = root.getBoundingClientRect(); tx = e.clientX - rc.left; ty = e.clientY - rc.top;
    if (!moved) { trail.forEach(p => { p.x = tx; p.y = ty; }); sat.x = tx; sat.y = ty; }
    moved = true; inside = true; last = performance.now();
  });
  root.addEventListener('pointerleave', () => { inside = false; last = performance.now(); });
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(root);
  function frame(now) {
    if (!visible || reduce || !W) return;
    const auto = !fine || !moved || (!inside && now - last > 2600);
    if (auto) { const t = now * .001 + o.phase; tx = W * (.5 + .34 * Math.sin(t * .5)); ty = H * (o.cy + .17 * Math.sin(t * 1.07)); }
    scale += (((inside || auto) ? 1 : 0) - scale) * .07;
    trail[0].x += (tx - trail[0].x) * .2; trail[0].y += (ty - trail[0].y) * .2;
    for (let i = 1; i < N; i++) { trail[i].x += (trail[i - 1].x - trail[i].x) * .4; trail[i].y += (trail[i - 1].y - trail[i].y) * .4; }
    // detached droplet on a loose spring: drifts out and rejoins, like the reference
    const ax = (trail[0].x + Math.cos(now * .0011) * R0 * 1.25 - sat.x) * .012, ay = (trail[0].y + Math.sin(now * .0013) * R0 * 1.05 - sat.y) * .012;
    sat.vx = (sat.vx + ax) * .9; sat.vy = (sat.vy + ay) * .9; sat.x += sat.vx; sat.y += sat.vy;
    r.setTransform(D, 0, 0, D, 0, 0); r.globalCompositeOperation = 'source-over'; r.clearRect(0, 0, W, H);
    if (scale < .02) return;
    const rad = i => R0 * scale * (1 - (i / N) * .8) * (1 + .06 * Math.sin(now * .003 + i * .8));
    r.fillStyle = '#000'; r.strokeStyle = '#000'; r.lineCap = 'round';
    r.beginPath(); trail.forEach((p, i) => { const k = rad(i); r.moveTo(p.x + k, p.y); r.arc(p.x, p.y, k, 0, TAU); });
    const sr = R0 * .2 * scale; r.moveTo(sat.x + sr, sat.y); r.arc(sat.x, sat.y, sr, 0, TAU); r.fill();
    for (let i = 0; i < N - 1; i++) { r.lineWidth = 2 * Math.min(rad(i), rad(i + 1)); r.beginPath(); r.moveTo(trail[i].x, trail[i].y); r.lineTo(trail[i + 1].x, trail[i + 1].y); r.stroke(); }
    r.globalCompositeOperation = 'source-in'; r.imageSmoothingQuality = 'high'; r.drawImage(fluid, 0, 0, W, H);
    r.globalCompositeOperation = 'source-atop'; text(r, o.inner);
    r.globalCompositeOperation = 'source-over';
  }
  return { layout, frame, get visible() { return visible; } };
}
const heroWord = BlobWord($('.hero'), { word: 'HELLO', fit: .92, maxH: .5, cy: .5, r: .15, track: .045, ink: '#111111', inner: '#ECECE9', phase: 0 });
const byeWord = BlobWord($('.contact-word'), { word: "Let's build something", narrow: ["Let's build", 'something'], bottom: true, capH: .84, drop: .1, fit: .97, cy: .5, r: .6, track: .055, ink: '#ECECE9', inner: '#111111', phase: 2 });

/* ---------- About: facts about Adil orbit around him ---------- */
const facts = [
  ['dark title', 'Role', 'Creative User Experience Designer'],
  ['', 'Experience', '4 years · SaaS, healthcare & business web apps'],
  ['note', '', 'Why did they hesitate?'],
  ['skill', 'Expertise', 'User research'],
  ['skill', 'Expertise', 'Information architecture'],
  ['sketch'],
  ['skill', 'Expertise', 'User flows'],
  ['note sage', '', 'Clarity removes frustration.'],
  ['skill', 'Expertise', 'Journey mapping'],
  ['em', 'Craft', 'Wireframes → prototypes → polished UI in Figma'],
  ['skill', 'Expertise', 'Wireframing'],
  ['skill', 'Expertise', 'Prototyping'],
  ['note', '', 'Not just screens that look good.'],
  ['skill', 'Expertise', 'Design strategy'],
  ['skill', 'Expertise', 'Data analysis'],
  ['dark', 'Expert in', 'User interviews'],
  ['skill', 'Expertise', 'Storyboarding'],
  ['note sage', '', 'Sketch it first ✎'],
  ['em', 'Also', 'Vibe coding'],
  ['', 'Background', 'Sketching & visual storytelling'],
  ['', 'Fascinated by', 'The psychology behind design'],
  ['note', '', 'Inclusive & user-centred, always.'],
  ['big dark', 'Downloads shipped', '1M+'],
  ['em', 'Currently', 'Open to UI/UX & product roles · remote or hybrid']
];
const about = $('.about'), stage = $('.about-stage'), orbit = $('#orbit'), me = $('.me'), bio = $('#bio');
const tags = facts.map((f, i) => {
  const d = document.createElement('div');
  d.className = 'tag ' + f[0];
  d.innerHTML = f[0] === 'sketch' ? '<i></i><i></i><i></i>' : /note/.test(f[0]) ? `<b>${esc(f[2])}</b>` : `<small>${esc(f[1])}</small><b>${f[0] === 'skill' ? '<span class="tick" aria-hidden="true">✓</span>' : ''}${esc(f[2])}</b>`;
  orbit.appendChild(d);
  const yy = 1 - (i / (facts.length - 1)) * 2;
  return { el: d, lat: Math.asin(yy * .78), lon: i * 2.39996, tilt: ((i * 7) % 9 - 4) * 1.6, w: 150, h: 90 };
});
const O = { spread: reduce ? 1 : 1.7, spin: 0, dim: 0 };
let OR = 300, ocx = 0, ocy = 0, rot = 0, orbitVisible = false, lastDim = -1;
new IntersectionObserver(([e]) => { orbitVisible = e.isIntersecting; }).observe(stage);
function layoutOrbit() {
  const W = stage.clientWidth, H = stage.clientHeight;
  const mh = me.offsetHeight || H * .86;
  const cw = W < 640 ? 92 : Math.max(112, Math.min(136, W * .088));
  // a tight globe around his body, like the reference: top just above the head, bottom near the knees
  OR = Math.min(mh * .43, W * .44);
  ocx = W / 2; ocy = H - mh * .54;
  tags.forEach(t => { t.el.style.setProperty('--cw', cw + 'px'); t.w = t.el.offsetWidth; t.h = t.el.offsetHeight; });
}
function drawOrbit(dt) {
  if (!orbitVisible) return;
  if (!reduce) rot += dt * .00012;
  const P = OR * 3.6, tl = .2, ct = Math.cos(tl), st = Math.sin(tl);
  const fade = 1 - .78 * O.dim;
  tags.forEach(t => {
    const L = t.lon + rot + O.spin, cl = Math.cos(t.lat);
    const x0 = OR * cl * Math.sin(L), z0 = OR * cl * Math.cos(L), y0 = OR * Math.sin(t.lat) * 1.05;
    const yv = y0 * ct - z0 * st, z = y0 * st + z0 * ct, s = P / (P - z), zn = z / OR;
    const px = ocx + x0 * s * O.spread - t.w / 2, py = ocy + yv * s * O.spread - t.h / 2;
    t.el.style.transform = `translate3d(${px.toFixed(1)}px,${py.toFixed(1)}px,0) scale(${(s * .9).toFixed(3)}) rotateY(${(Math.sin(L) * 40).toFixed(1)}deg) rotate(${t.tilt}deg)`;
    t.el.style.zIndex = zn > 0 ? 51 + Math.round(zn * 40) : 10 + Math.round(zn * 9);
    t.el.style.opacity = ((zn > 0 ? 1 : .45 + .55 * (zn + 1)) * fade).toFixed(2);
  });
  if (Math.abs(O.dim - lastDim) > .005) {
    lastDim = O.dim; me.style.opacity = (1 - .65 * O.dim).toFixed(2);
    orbit.style.filter = O.dim > .02 ? `blur(${(O.dim * 3).toFixed(1)}px)` : '';
  }
}

/* ---------- main loop ---------- */
let lastT = performance.now();
function loop(now) {
  const dt = Math.min(50, now - lastT); lastT = now;
  if (!reduce && (heroWord.visible || byeWord.visible)) paintFluid(now);
  heroWord.frame(now); byeWord.frame(now);
  drawOrbit(dt);
  requestAnimationFrame(loop);
}
function layoutAll() { heroWord.layout(); byeWord.layout(); layoutOrbit(); }
me.addEventListener('load', layoutOrbit);
layoutAll();
if (document.fonts) document.fonts.ready.then(layoutAll);
let rz; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(layoutAll, 150); });
requestAnimationFrame(loop);

/* ---------- nav: hide on scroll down, show on scroll up ---------- */
{
  const nav = $('#nav'); let ly = scrollY;
  addEventListener('scroll', () => { const y = scrollY; if (Math.abs(y - ly) < 4) return; nav.classList.toggle('hide', y > ly && y > 120); ly = y; }, { passive: true });
}

/* ---------- hover preview on the project list ---------- */
if (fine) {
  const peek = $('.peek'), pimg = $('img', peek), list = $('#list');
  let mx = 0, my = 0, px = 0, py = 0, on = false;
  list.addEventListener('pointermove', e => { mx = e.clientX; my = e.clientY; });
  $$('a', list).forEach(a => a.addEventListener('pointerenter', e => {
    pimg.src = a.dataset.img; mx = px = e.clientX; my = py = e.clientY; on = true; peek.classList.add('on');
  }));
  list.addEventListener('pointerleave', () => { on = false; peek.classList.remove('on'); });
  (function f() { if (on) { px += (mx - px) * .16; py += (my - py) * .16; peek.style.transform = `translate(${px + 40}px,${py - 130}px) rotate(${((mx - px) * .05).toFixed(2)}deg)`; } requestAnimationFrame(f); })();
}

/* ---------- text helpers ---------- */
$$('.split').forEach(el => { el.innerHTML = el.textContent.trim().split(/\s+/).map(w => `<span class="wm"><span>${esc(w)}</span></span>`).join(' '); });
const introText = $('.intro-text');
[...introText.childNodes].forEach(n => {
  if (n.nodeType === 3) {
    const frag = document.createDocumentFragment();
    n.textContent.split(/(\s+)/).forEach(w => { if (!w) return; if (/^\s+$/.test(w)) frag.append(w); else { const s = document.createElement('span'); s.className = 'w'; s.textContent = w; frag.append(s); } });
    n.replaceWith(frag);
  } else n.classList.add('w');
});
const words = $$('.w', introText);

/* ---------- GSAP motion ---------- */
if (window.gsap && window.ScrollTrigger && !reduce) {
  gsap.registerPlugin(ScrollTrigger);
  let lenis = null;
  if (window.Lenis) {
    lenis = new Lenis({ lerp: .1 });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(t => lenis.raf(t * 1000)); gsap.ticker.lagSmoothing(0);
  }
  $$('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
    const id = a.getAttribute('href'), el = id.length > 1 ? $(id) : null;
    if (!el) return; e.preventDefault();
    lenis ? lenis.scrollTo(id === '#top' ? 0 : el, { duration: 1.4 }) : el.scrollIntoView({ behavior: 'smooth' });
  }));

  /* hero in + out */
  gsap.from($$('.hero canvas'), { y: 80, opacity: 0, duration: 1.4, ease: 'expo.out' });
  gsap.from('.hero-top > *, .hero-bottom > *, .nav', { y: 16, opacity: 0, stagger: .07, duration: .9, delay: .35, ease: 'power3.out' });
  gsap.fromTo($$('.hero canvas'), { yPercent: 0, opacity: 1 }, { yPercent: -14, opacity: .25, ease: 'none', immediateRender: false, scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });

  /* intro: words ink in, underline draws */
  const mk = $('.mark path'), ml = mk.getTotalLength();
  gsap.set(mk, { strokeDasharray: ml, strokeDashoffset: ml });
  ScrollTrigger.create({ trigger: introText, start: 'top 82%', end: 'bottom 45%', scrub: true,
    onUpdate: s => { const k = s.progress * words.length * 1.15; words.forEach((w, i) => { w.style.opacity = i < k ? 1 : .18; }); } });
  gsap.to(mk, { strokeDashoffset: 0, duration: 1.1, ease: 'power2.inOut', scrollTrigger: { trigger: introText, start: 'bottom 60%' } });
  gsap.from('.stats > div', { y: 40, opacity: 0, stagger: .12, duration: .9, ease: 'power3.out', scrollTrigger: { trigger: '.stats', start: 'top 88%' } });

  /* headings rise word by word */
  $$('.split').forEach(el => gsap.from($$('.wm > span', el), { yPercent: 110, stagger: .035, duration: 1, ease: 'expo.out', scrollTrigger: { trigger: el, start: 'top 86%' } }));
  $$('.label').forEach(el => gsap.from(el, { opacity: 0, x: -14, duration: .8, scrollTrigger: { trigger: el, start: 'top 90%' } }));

  /* images: pencil-sketch grey, wiped in */
  $$('.frame').forEach(f => {
    gsap.from(f, { clipPath: 'inset(100% 0% 0% 0%)', duration: 1.3, ease: 'expo.inOut', scrollTrigger: { trigger: f, start: 'top 88%' } });
    gsap.from($('img', f), { scale: 1.25, duration: 1.8, ease: 'expo.out', scrollTrigger: { trigger: f, start: 'top 88%' } });
  });
  $$('.flag').forEach(f => gsap.from($$('.flag-body > *', f), { y: 30, opacity: 0, stagger: .07, duration: .9, ease: 'power3.out', scrollTrigger: { trigger: $('.flag-body', f), start: 'top 70%' } }));
  gsap.from('.results > div', { y: 20, opacity: 0, stagger: .1, duration: .7, scrollTrigger: { trigger: '.results', start: 'top 90%' } });
  $$('.case, .site').forEach((c, i) => gsap.from($$(':scope > :not(.frame)', c), { y: 24, opacity: 0, stagger: .06, duration: .8, delay: (i % 3) * .08, scrollTrigger: { trigger: c, start: 'top 82%' } }));
  gsap.from('.list li', { y: 30, opacity: 0, stagger: .08, duration: .8, ease: 'power3.out', scrollTrigger: { trigger: '.list', start: 'top 85%' } });

  /* about: cards gather into a sphere, then one flies to you and becomes the bio */
  about.classList.add('pinned');
  layoutOrbit();
  gsap.set(bio, { xPercent: -50, yPercent: -50, transformPerspective: 1400 });
  const tl = gsap.timeline({ scrollTrigger: { trigger: stage, start: 'top top', end: () => '+=' + innerHeight * 2.3, pin: true, scrub: 1, anticipatePin: 1, invalidateOnRefresh: true } });
  tl.fromTo(O, { spread: 1.7, spin: 0 }, { spread: 1, spin: 1.3, duration: 1, ease: 'power2.out' })
    .to('.about-hint', { opacity: 0, duration: .2 }, .7)
    .to(O, { spin: 2, duration: .45, ease: 'none' })
    .fromTo(bio, { x: () => innerWidth * .3, y: () => -innerHeight * .2, scale: .16, rotationY: 60, rotation: 9, opacity: 0 },
      { x: 0, y: 0, scale: 1, rotationY: 0, rotation: 0, opacity: 1, duration: 1, ease: 'power3.inOut' }, '-=.25')
    .to(O, { dim: 1, spin: 2.5, duration: .9, ease: 'power1.inOut' }, '<')
    .to({}, { duration: .55 });
  ScrollTrigger.create({ trigger: '.about', start: 'top bottom', end: 'top top', scrub: true, onUpdate: s => { if (tl.progress() === 0) O.spread = 2.3 - s.progress * .6; } });

  /* origin: the story inks in paragraph by paragraph */
  $$('.story p:not(.what)').forEach(p => gsap.fromTo(p, { opacity: .14 }, { opacity: 1, ease: 'none', scrollTrigger: { trigger: p, start: 'top 82%', end: 'top 48%', scrub: true } }));
  gsap.timeline({ scrollTrigger: { trigger: '.what', start: 'top 75%' } })
    .from('.what', { scale: .4, rotate: -8, opacity: 0, duration: .7, ease: 'back.out(2.2)' })
    .to('.what', { x: 6, repeat: 5, yoyo: true, duration: .05, ease: 'none' })
    .set('.what', { x: 0 });
  gsap.from('.think li', { y: 40, opacity: 0, stagger: .12, duration: .8, ease: 'power3.out', scrollTrigger: { trigger: '.think', start: 'top 82%' } });

  /* how I work */
  gsap.from('.steps li', { y: 40, opacity: 0, stagger: .12, duration: .9, ease: 'power3.out', scrollTrigger: { trigger: '.steps', start: 'top 85%' } });
  gsap.from('.num', { scale: 0, rotate: -90, stagger: .12, duration: .7, ease: 'back.out(2)', scrollTrigger: { trigger: '.steps', start: 'top 85%' } });
  gsap.from('.principles li', { y: 24, opacity: 0, stagger: .08, duration: .7, scrollTrigger: { trigger: '.principles', start: 'top 88%' } });

  /* contact */
  gsap.from($$('.contact-word canvas'), { yPercent: 30, opacity: 0, duration: 1.4, ease: 'expo.out', scrollTrigger: { trigger: '.contact-word', start: 'top bottom' } });
  gsap.from('.contact-links > *', { y: 30, opacity: 0, stagger: .1, duration: .9, scrollTrigger: { trigger: '.contact-links', start: 'top 95%' } });

  addEventListener('load', () => ScrollTrigger.refresh());
} else {
  words.forEach(w => (w.style.opacity = 1));
  O.spread = 1;
}
}
