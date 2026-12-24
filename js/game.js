// Mini game: drive through the code, collect semicolons, dodge bugs.
// To remove it, see the GAME comments in index.html.
{
  const game = $('.game'), cv = game.querySelector('canvas'), g = cv.getContext('2d');
  const scoreEl = game.querySelector('.game-score b'), bestEl = game.querySelector('.game-score span'), msg = game.querySelector('.game-over p'), start = game.querySelector('button');
  const CODE = ['procedure PostInvoice()', 'if Customer.FindSet() then', 'repeat', '    Total += Line.Amount', 'until Line.Next() = 0', 'const car = new Ferrari("F40")', 'while (driving) {', '    music.play()', 'Message(\'Hello\')', 'return await fetch(url)', 'begin', 'end', 'SalesHeader.Validate(Status)', 'go func() { race() }()', 'Rec.Modify(true)', 'public class Garage', 'foreach (var car in cars)'];
  let W, H, x, aim, items, lines, score, speed, gap, playing = false, visible = false, then = 0, last = '', best = 0;
  const keys = new Set();
  try { best = +localStorage.best || 0; } catch {}

  function size() {
    const d = Math.min(devicePixelRatio || 1, 2); W = cv.clientWidth; H = cv.clientHeight;
    cv.width = W * d; cv.height = H * d; g.setTransform(d, 0, 0, d, 0, 0);
    x = clamp(x ?? W / 2, 24, W - 24); aim = x;
    lines ??= Array.from({ length: 24 }, (_, i) => ({ y: i * 44 - 60, s: CODE[i % CODE.length], x: (i * 137) % 60 / 100 }));
  }
  function reset() { items = []; score = 0; speed = 210; gap = 0; x = aim = W / 2; }

  function car() {
    const lean = clamp((aim - x) * .006, -.22, .22);
    g.save(); g.translate(x, H - 74); g.rotate(lean);
    g.fillStyle = '#1b1d21'; for (const [a, b] of [[-20, -24], [14, -24], [-20, 14], [14, 14]]) g.fillRect(a, b, 6, 15);
    g.fillStyle = '#d3121a';
    g.beginPath(); g.moveTo(-10, -38); g.quadraticCurveTo(0, -42, 10, -38); g.lineTo(17, -20); g.lineTo(17, 32); g.lineTo(-17, 32); g.lineTo(-17, -20); g.closePath(); g.fill();
    g.fillRect(-20, 33, 40, 6);
    g.fillStyle = '#1b1d21'; g.beginPath(); g.moveTo(-11, -10); g.lineTo(11, -10); g.lineTo(13, 4); g.lineTo(-13, 4); g.closePath(); g.fill(); g.fillRect(-10, 16, 20, 9);
    g.fillStyle = '#fff'; g.fillRect(-13, -31, 5, 4); g.fillRect(8, -31, 5, 4);
    g.restore();
  }
  function bug(b) {
    g.save(); g.translate(b.x, b.y); g.strokeStyle = g.fillStyle = '#1b1d21'; g.lineWidth = 3; g.lineCap = 'round';
    const w = Math.sin(b.y * .09) * 3;
    g.beginPath(); for (const s of [-1, 1]) for (const k of [-9, 0, 9]) { g.moveTo(0, k); g.lineTo(s * 21, k + (k ? k * .5 : 0) + w * s); }
    g.moveTo(-4, 15); g.lineTo(-10, 25); g.moveTo(4, 15); g.lineTo(10, 25); g.stroke();
    g.beginPath(); g.ellipse(0, 0, 12, 16, 0, 0, 7); g.fill(); g.beginPath(); g.arc(0, 16, 7, 0, 7); g.fill();
    g.strokeStyle = '#2438ff'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, -15); g.lineTo(0, 9); g.stroke();
    g.restore();
  }
  function draw() {
    g.clearRect(0, 0, W, H);
    g.font = '500 16px ui-monospace,Consolas,Menlo,monospace'; g.fillStyle = 'rgba(255,255,255,.26)'; g.textAlign = 'left';
    for (const l of lines) g.fillText(l.s, 20 + l.x * Math.max(0, W - 200), l.y);
    g.font = '700 52px Antonio,sans-serif'; g.textAlign = 'center'; g.fillStyle = '#fff';
    for (const i of items) i.bug ? bug(i) : g.fillText(';', i.x, i.y + 16);
    car();
  }
  function label() {
    scoreEl.textContent = score ?? 0; bestEl.textContent = best ? `${t('Best')} ${best}` : '';
    start.textContent = t(last ? 'Again' : 'Start'); msg.textContent = last ? `${t('Syntax error on line')} ${score}${last === 'record' ? '\n' + t('New record!') : ''}` : '';
  }
  function over() {
    playing = false; game.classList.remove('playing'); last = 'over';
    if (score > best) { best = score; last = 'record'; try { localStorage.best = best; } catch {} }
    label(); start.focus({ preventScroll: true });
  }
  function frame(now) {
    if (!playing || !visible || document.hidden) return;
    const dt = Math.min(now - then, 40) / 1000; then = now;
    speed = Math.min(620, speed + dt * 7);
    const k = (keys.has('ArrowRight') || keys.has('d') ? 1 : 0) - (keys.has('ArrowLeft') || keys.has('a') ? 1 : 0);
    if (k) aim = clamp(aim + k * 620 * dt, 24, W - 24);
    x += (aim - x) * Math.min(1, dt * 13);
    for (const l of lines) { l.y += speed * dt; if (l.y > H + 30) { l.y -= lines.length * 44; } }
    gap -= speed * dt;
    if (gap < 0) {
      gap = 96 + Math.random() * 50;
      const bx = 34 + Math.random() * (W - 68), isBug = Math.random() < .42 + Math.min(.16, score / 300);
      items.push({ x: bx, y: -30, bug: isBug });
      if (W > 700 && Math.random() < .75) items.push({ x: 34 + (bx + W * (.3 + Math.random() * .4)) % (W - 68), y: -30 - Math.random() * 40, bug: !isBug });
    }
    for (const i of items) {
      i.y += speed * dt;
      const dx = Math.abs(i.x - x), dy = Math.abs(i.y - (H - 74));
      if (i.bug ? dx < 26 && dy < 44 : dx < 34 && dy < 50) { if (i.bug) { draw(); return over(); } i.y = 1e5; score++; scoreEl.textContent = score; }
    }
    items = items.filter(i => i.y < H + 40);
    draw(); requestAnimationFrame(frame);
  }
  const run = () => { then = performance.now(); requestAnimationFrame(frame); };
  start.addEventListener('click', () => { reset(); last = ''; label(); playing = true; game.classList.add('playing'); start.blur(); run(); });
  cv.addEventListener('pointermove', e => { if (playing) aim = clamp(e.clientX - cv.getBoundingClientRect().left, 24, W - 24); });
  cv.addEventListener('pointerdown', e => { if (playing) aim = clamp(e.clientX - cv.getBoundingClientRect().left, 24, W - 24); });
  addEventListener('keydown', e => { if (playing && visible && /^(Arrow(Left|Right)|a|d)$/.test(e.key)) { e.preventDefault(); keys.add(e.key); } });
  addEventListener('keyup', e => keys.delete(e.key));
  new IntersectionObserver(([e]) => { const was = visible; visible = e.isIntersecting; if (visible && !was && playing) run(); }).observe(cv);
  document.addEventListener('visibilitychange', () => { if (!document.hidden && playing && visible) run(); });
  let w0 = innerWidth;
  addEventListener('resize', () => { if (innerWidth !== w0) { w0 = innerWidth; size(); draw(); } });
  addEventListener('langchange', label);
  size(); reset(); items = [{ x: W * .3, y: H * .3 }, { x: W * .72, y: H * .42, bug: true }, { x: W * .62, y: H * .16 }]; label(); draw();
  document.fonts.ready.then(() => { if (!playing) draw(); });
}
