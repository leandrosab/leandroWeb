// Scrolling, menu and small details. The hero lives in reveal.js.
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = q => document.querySelector(q), $$ = q => [...document.querySelectorAll(q)];
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

// Smooth scrolling
let lenis = null;
if (!calm && window.Lenis) {
  lenis = new Lenis({ lerp: .17 });
  const tick = t => { lenis.raf(t); requestAnimationFrame(tick); };
  requestAnimationFrame(tick);
}
const go = el => lenis ? lenis.scrollTo(el, { duration: 1.3 }) : el.scrollIntoView();

// Menu
const button = $('.menu-button'), menu = $('#menu');
function toggle(open) {
  menu.classList.toggle('open', open); menu.inert = !open;
  button.setAttribute('aria-expanded', open); $('.menu-word').textContent = t(open ? 'Close' : 'Menu');
  for (const el of [$('main'), $('.social'), $('.end')]) el.inert = open;
  tint();
  if (lenis) open ? lenis.stop() : lenis.start();
}
button.addEventListener('click', () => toggle(!menu.classList.contains('open')));
addEventListener('keydown', e => { if (e.key === 'Escape' && menu.classList.contains('open')) { toggle(false); button.focus(); } });
$$('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
  const el = $(a.getAttribute('href')); if (!el) return;
  e.preventDefault(); toggle(false); go(el);
  if (a.classList.contains('skip')) { el.tabIndex = -1; el.focus({ preventScroll: true }); }
}));

// The about text fills in word by word
const fill = $('.fill');
let spans;
function split() {
  fill.replaceChildren(...fill.textContent.trim().split(/\s+/).flatMap(w => { const s = document.createElement('span'); s.textContent = w; return [s, ' ']; }));
  spans = [...fill.children];
}
split();

// The top bar turns dark over the light sections
const bar = $('.bar'), light = $$('.light');
const end = $('.end');
const tint = () => { bar.classList.toggle('away', !menu.classList.contains('open') && end.getBoundingClientRect().top < 90); bar.classList.toggle('on-light', !menu.classList.contains('open') && light.some(s => { const r = s.getBoundingClientRect(); return r.top < 52 && r.bottom > 52; })); };
addEventListener('scroll', tint, { passive: true }); addEventListener('resize', tint); tint();

// Everything that moves with the scroll position
const message = $('.message'), bands = $$('.band'), strokes = $$('.signature path');
const lengths = strokes.map(p => p.getTotalLength()), total = lengths.reduce((a, b) => a + b, 0);
// Photo trip: the page scrolls down while the photos slide sideways
const trip = $('.trip'), track = $('.trip-track'), shots = $$('.trip figure');
const SPEED = .6;                                              // less scrolling than sliding
const phone = matchMedia('(max-width: 760px)');
let run = 0, mids = [];                                        // where the middle of each photo sits on the track
function measure() {
  run = !calm ? Math.max(0, track.scrollWidth - innerWidth) : 0;
  const from = track.getBoundingClientRect().left;
  mids = shots.map(s => { const b = s.getBoundingClientRect(); return b.left + b.width / 2 - from; });
  trip.style.height = run ? `calc(${run * SPEED}px + 100svh)` : '';
}

const demo = $('.demo'), code = $$('.ln');

// Cars open from below, the two figures move towards each other
const cars = $$('.shot'), pile = $$('.garage li'), sides = $$('.side'), figures = $$('.side img');
pile.forEach((li, i) => li.style.setProperty('--i', i));

function update() {
  const tr = trip.getBoundingClientRect();
  if (run && tr.top < innerHeight && tr.bottom > 0) {
    const left = run * clamp(-tr.top / (run * SPEED));
    track.style.transform = `translate3d(${-left}px,0,0)`;
    shots.forEach((s, i) => {
      const mid = (mids[i] - left) / innerWidth - .5;
      if (Math.abs(mid) < 1.3) s.style.setProperty('--shift', `${clamp(mid, -1, 1) * -5}%`);
    });
  }
  const boxes = sides.map(s => s.getBoundingClientRect()), stack = phone.matches ? pile.map(l => l.getBoundingClientRect()) : [];   // read first, then write
  sides.forEach((side, i) => {
    const d = boxes[i];
    if (d.top > innerHeight || d.bottom < 0) return;
    const p = clamp((innerHeight - d.top) / (innerHeight * .95));
    figures[i].style.setProperty('--away', `${(1 - p) * (phone.matches ? 70 : 26) * (i ? 1 : -1)}vw`);
    side.classList.toggle('live', p > .85);
  });
  if (phone.matches) pile.forEach((li, i) => {                 // cars further down the pile step back
    const r = stack[i], next = stack[i + 1];
    if (r.top > innerHeight || r.bottom < 0) return;
    const covered = next ? clamp((r.bottom - next.top) / r.height) : 0;
    li.style.setProperty('--back', 1 - covered * .07);
    li.classList.toggle('live', r.top < innerHeight * .22);
  });
  const p = demo.getBoundingClientRect();
  if (p.top < innerHeight && p.bottom > 0) {                   // type the AL code, then add the field
    const typed = clamp((innerHeight * .86 - p.top) / (innerHeight * .55)) * (code.length + 3);
    code.forEach((l, i) => l.style.setProperty('--t', clamp(typed - i)));
    demo.style.setProperty('--n', clamp((typed - code.length) / 2));
  }
  const tops = phone.matches ? [] : cars.map(c => c.getBoundingClientRect());   // phones show the cars as a pile
  tops.forEach((r, i) => {
    const c = cars[i];
    if (r.bottom > 0 && r.top < innerHeight * 1.1) c.style.setProperty('--clip', `${(1 - clamp((innerHeight * 1.02 - r.top) / (innerHeight * .5))) * 60}%`);
  });
  const vh = innerHeight, m = message.getBoundingClientRect();
  if (m.top < vh && m.bottom > 0) {
    const p = clamp((vh - m.top) / (m.height + vh));
    for (const b of bands) {
      const extra = b.offsetWidth - innerWidth, k = b.dataset.dir < 0 ? p : 1 - p;
      b.style.transform = `translate3d(${-extra * k}px,0,0)`;
    }
    let drawn = clamp((p - .3) / .4) * total;                  // the pen goes through the strokes in order
    strokes.forEach((s, i) => { s.style.setProperty('--o', 1.002 * (1 - clamp(drawn / lengths[i]))); s.style.setProperty('--v', drawn > 0 ? 'visible' : 'hidden'); drawn -= lengths[i]; });
  }
  const f = fill.getBoundingClientRect();
  if (f.top < vh && f.bottom > 0) {
    const p = clamp((vh * .82 - f.top) / (f.height + vh * .28)) * (spans.length + 4);
    spans.forEach((s, i) => s.style.setProperty('--k', .16 + .84 * clamp((p - i) / 4)));
  }
}
if (calm) addEventListener('langchange', split);
if (calm) strokes.forEach(s => { s.style.setProperty('--o', 0); s.style.setProperty('--v', 'visible'); });
else {
  let queued = false;
  const ask = () => { if (!queued) { queued = true; requestAnimationFrame(() => { queued = false; update(); }); } };
  addEventListener('scroll', ask, { passive: true }); let lastWidth = innerWidth;                                  // phones fire resize when the address bar hides: ignore that
  addEventListener('resize', () => { if (innerWidth !== lastWidth || !phone.matches) { lastWidth = innerWidth; measure(); } ask(); });
  addEventListener('langchange', () => { split(); measure(); ask(); });
  document.fonts.ready.then(() => { measure(); update(); }); addEventListener('load', () => { measure(); update(); }); measure(); update();
}

// Play the race clips only while they are on screen, and open the photo fan when it arrives
const races = new IntersectionObserver(list => list.forEach(({ target: v, isIntersecting: on }) => { on && !calm ? v.play().catch(() => {}) : v.pause(); }));
$$('.trip video').forEach(v => races.observe(v));
new IntersectionObserver(([e]) => e.target.classList.toggle('open', e.isIntersecting), { threshold: .35 }).observe($('.fan'));

// The background lines only move while their section is on screen
{
  const seen = new IntersectionObserver(list => list.forEach(e => e.target.classList.toggle('seen', e.isIntersecting)));
  $$('.lined').forEach(el => seen.observe(el));
}

// Projects on phones: the drawing on a card starts when the card is in view
{
  const flaps = $$('.flaps b'), words = flaps.map(b => b.textContent), abc = 'ABCDEFGHIKLMNOPRSTUVWZ';
  let timer;
  const flip = () => {
    let n = 0; clearInterval(timer);
    timer = setInterval(() => {
      flaps.forEach((b, i) => { b.textContent = n > 4 + i * .55 || words[i] === ' ' ? words[i] : abc[Math.random() * abc.length | 0]; });
      if (n++ > 4 + flaps.length * .55) clearInterval(timer);
    }, 65);
  };
  if (calm) $$('.works li').forEach(li => li.classList.add('live'));
  else {
    const watch = new IntersectionObserver(list => list.forEach(e => {
      const on = e.intersectionRatio >= .55; if (on === e.target.classList.contains('live')) return;
      e.target.classList.toggle('live', on);
      if (phone.matches && on && e.target.querySelector('.flaps')) flip();
    }), { threshold: [0, .55] });
    $$('.works li').forEach(li => watch.observe(li));
  }
}

// The photo fan: tap it to bring the next photo to the front. On phones it also turns by itself
{
  const fan = $('.fan'), cards = [...fan.children], half = (cards.length - 1) / 2;
  let front = half;
  const deal = () => cards.forEach((c, i) => {
    const n = (i - front + cards.length + half) % cards.length - half;
    c.style.setProperty('--n', n); c.style.setProperty('--z', Math.abs(n));
  });
  const next = () => { front = (front + 1) % cards.length; deal(); };
  let tapped = 0;
  fan.addEventListener('click', () => { tapped = Date.now(); next(); });
  if (matchMedia('(hover: none)').matches && !calm) setInterval(() => { if (fan.classList.contains('open') && Date.now() - tapped > 4000) next(); }, 1900);
}

// Project previews follow the pointer
const peek = $('.peek'), pic = peek.querySelector('img');
if (matchMedia('(hover: hover)').matches) {
  let x = 0, y = 0, tx = 0, ty = 0, on = false;
  const follow = () => {
    x += (tx - x) * (calm ? 1 : .14); y += (ty - y) * (calm ? 1 : .14);
    peek.style.transform = `translate3d(${x}px,${y}px,0) translate(-50%,-50%)`;
    if (on) requestAnimationFrame(follow);
  };
  $$('.works a').forEach(a => {
    a.addEventListener('pointerenter', e => {
      pic.src = a.dataset.img; peek.classList.add('on');
      tx = e.clientX; ty = e.clientY;
      if (!on) { x = tx; y = ty; on = true; follow(); }
    });
    a.addEventListener('pointermove', e => { tx = e.clientX; ty = e.clientY; });
    a.addEventListener('pointerleave', () => { on = false; peek.classList.remove('on'); });
  });
}

// Discord has no profile links, so the button copies the name
$$('[data-copy]').forEach(b => {
  const label = b.textContent;
  b.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(b.dataset.copy); b.textContent = t('Name copied'); }
    catch { b.textContent = b.dataset.copy; }
    setTimeout(() => { b.textContent = label; }, 2600);
  });
});

// Time at Boss Info, and the time in Sursee
{
  const now = new Date(), n = (now.getFullYear() - 2025) * 12 + now.getMonth() - 7;
  const y = Math.floor(n / 12), mo = n % 12, part = (v, w) => v ? `${v} ${t(v > 1 ? w + 's' : w)}` : '';
  const f = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Zurich', hour: '2-digit', minute: '2-digit' });
  const clock = () => {
    $('#uptime').textContent = [part(y, 'year'), part(mo, 'month')].filter(Boolean).join(', ');
    $('#clock').textContent = `${f.format(new Date())} in Sursee`;
  };
  clock(); setInterval(clock, 10000); addEventListener('langchange', clock);
}
