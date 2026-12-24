// Scrolling, menu and small details. The hero lives in reveal.js.
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = q => document.querySelector(q), $$ = q => [...document.querySelectorAll(q)];
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

// Smooth scrolling
let lenis = null;
if (!calm && window.Lenis) {
  lenis = new Lenis({ lerp: .11 });
  const tick = t => { lenis.raf(t); requestAnimationFrame(tick); };
  requestAnimationFrame(tick);
}
const go = el => lenis ? lenis.scrollTo(el, { duration: 1.3 }) : el.scrollIntoView();

// Menu
const button = $('.menu-button'), menu = $('#menu');
function toggle(open) {
  menu.classList.toggle('open', open); menu.inert = !open;
  button.setAttribute('aria-expanded', open); $('.menu-word').textContent = open ? 'Close' : 'Menu';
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
const fill = $('.fill'), words = fill.textContent.split(' ');
fill.replaceChildren(...words.flatMap(w => { const s = document.createElement('span'); s.textContent = w; return [s, ' ']; }));
const spans = [...fill.children];

// The top bar turns dark over the light sections
const bar = $('.bar'), light = $$('.light');
const end = $('.end');
const tint = () => { bar.classList.toggle('away', !menu.classList.contains('open') && end.getBoundingClientRect().top < 90); bar.classList.toggle('on-light', !menu.classList.contains('open') && light.some(s => { const r = s.getBoundingClientRect(); return r.top < 52 && r.bottom > 52; })); };
addEventListener('scroll', tint, { passive: true }); addEventListener('resize', tint); tint();

// Everything that moves with the scroll position
const message = $('.message'), bands = $$('.band'), strokes = $$('.signature path');
const lengths = strokes.map(p => p.getTotalLength()), total = lengths.reduce((a, b) => a + b, 0);
// Photo trip: on wide screens the page scrolls down while the photos slide sideways
const trip = $('.trip'), track = $('.trip-track'), shots = $$('.trip figure');
const wide = matchMedia('(min-width: 761px)');
let run = 0;
function measure() {
  run = wide.matches && !calm ? Math.max(0, track.scrollWidth - innerWidth) : 0;
  trip.style.height = run ? `${run + innerHeight}px` : '';
}

// Cars open from below, the two figures move towards each other
const cars = $$('.shot'), sides = $('.sides'), figures = $$('.side img');

function update() {
  const t = trip.getBoundingClientRect();
  if (run && t.top < innerHeight && t.bottom > 0) {
    const left = run * clamp(-t.top / run);
    track.style.transform = `translate3d(${-left}px,0,0)`;
    for (const s of shots) {
      const mid = (s.offsetLeft + s.offsetWidth / 2 - left) / innerWidth - .5;
      s.style.setProperty('--shift', `${clamp(mid, -1, 1) * -5}%`);
    }
  }
  const d = sides.getBoundingClientRect();
  if (d.top < innerHeight && d.bottom > 0) {
    const away = (1 - clamp((innerHeight - d.top) / (innerHeight * .95))) * 26;
    figures[0].style.setProperty('--away', `${-away}vw`); figures[1].style.setProperty('--away', `${away}vw`);
  }
  for (const c of cars) {
    const r = c.getBoundingClientRect();
    if (r.top < innerHeight * 1.1) c.style.setProperty('--clip', `${(1 - clamp((innerHeight * 1.02 - r.top) / (innerHeight * .5))) * 60}%`);
  }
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
if (calm) strokes.forEach(s => { s.style.setProperty('--o', 0); s.style.setProperty('--v', 'visible'); });
else {
  let queued = false;
  const ask = () => { if (!queued) { queued = true; requestAnimationFrame(() => { queued = false; update(); }); } };
  addEventListener('scroll', ask, { passive: true }); addEventListener('resize', () => { measure(); ask(); });
  document.fonts.ready.then(() => { measure(); update(); }); addEventListener('load', () => { measure(); update(); }); measure(); update();
}

// Play the race only while it is on screen, and open the photo fan when it arrives
const race = $('.p-race video');
new IntersectionObserver(([e]) => { e.isIntersecting && !calm ? race.play().catch(() => {}) : race.pause(); }).observe(race);
new IntersectionObserver(([e]) => e.target.classList.toggle('open', e.isIntersecting), { threshold: .35 }).observe($('.fan'));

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
    try { await navigator.clipboard.writeText(b.dataset.copy); b.textContent = 'Name copied'; }
    catch { b.textContent = b.dataset.copy; }
    setTimeout(() => { b.textContent = label; }, 2600);
  });
});

// Time at Boss Info, and the time in Sursee
{
  const now = new Date(), n = (now.getFullYear() - 2025) * 12 + now.getMonth() - 7;
  const y = Math.floor(n / 12), m = n % 12, part = (v, w) => v ? `${v} ${w}${v > 1 ? 's' : ''}` : '';
  $('#uptime').textContent = [part(y, 'year'), part(m, 'month')].filter(Boolean).join(', ');
  const f = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Zurich', hour: '2-digit', minute: '2-digit' });
  const clock = () => { $('#clock').textContent = `${f.format(new Date())} in Sursee`; };
  clock(); setInterval(clock, 10000);
}
