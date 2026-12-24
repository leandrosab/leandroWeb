// Now box, trip map and hidden terminal.

// ---------- Now box. Edit this! Leave a line at null to hide it. ----------
const NOW = {
  'Learning': { en: 'AL for Business Central', de: 'AL für Business Central' },
  'Building': { en: 'This website', de: 'Diese Website' },
  'Listening': null,                                           // e.g. { en: 'Song or artist' }
  'Next up': null,                                             // e.g. { en: 'Ski weekend', de: 'Skiwochenende' }
};
{
  const box = $('.now'), hero = $('.hero');
  const draw = () => {
    const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Zurich', weekday: 'short', hour: 'numeric', hourCycle: 'h23' }).formatToParts(new Date()).map(x => [x.type, x.value]));
    const h = +p.hour, weekend = /Sat|Sun/.test(p.weekday);
    $('.now-status').textContent = t(h < 6 || h >= 23 ? 'Probably asleep' : !weekend && h >= 8 && h < 17 ? 'Probably at work' : 'Off the clock');
    box.querySelector('dl').replaceChildren(...Object.entries(NOW).filter(([, v]) => v).map(([k, v]) => {
      const row = document.createElement('div'), dt = document.createElement('dt'), dd = document.createElement('dd');
      dt.textContent = t(k); dd.textContent = v[LANG] ?? v.en; row.append(dt, dd); return row;
    }));
  };
  const small = matchMedia('(max-width:760px),(max-aspect-ratio:1/1)');
  const place = () => small.matches ? $('.facts').before(box) : hero.append(box);
  small.addEventListener('change', place); place();
  draw(); setInterval(draw, 60000); addEventListener('langchange', draw);
}

// ---------- Trip map ----------
const PLACES = {
  milan: { name: 'Milan', km: 207, photos: ['milan-duomo', 'milan-galleria', 'milan-arch'] },
  istria: { name: 'Istria', km: 495, photos: ['istria'] },
  budapest: { name: 'Budapest', km: 824, photos: ['parliament', 'chain-bridge', 'bastion', 'tram'] },
};
{
  const map = $('.map'), row = $('.map-photos'); let now = 'milan';
  const label = () => {
    const p = PLACES[now];
    $('.map-panel h3').textContent = t(p.name); $('.map-panel p').textContent = `${p.km} ${t('km from Sursee, as the crow flies')}`;
  };
  const show = key => {
    now = key; label();
    $$('button.pin').forEach(b => b.setAttribute('aria-pressed', b.dataset.place === key));
    $$('.route').forEach(r => r.classList.toggle('on', r.dataset.to === key));
    row.replaceChildren(...PLACES[key].photos.map((f, i) => {
      const img = new Image(); img.loading = 'lazy'; img.src = `img/${f}.jpg`; img.style.setProperty('--i', i);
      img.alt = $(`.trip img[src="img/${f}.jpg"]`)?.alt ?? ''; return img;
    }));
    row.scrollLeft = 0;
  };
  $$('button.pin').forEach(b => b.addEventListener('click', () => show(b.dataset.place)));
  addEventListener('langchange', label); show(now);
  new IntersectionObserver(([e], o) => { if (e.isIntersecting) { map.classList.add('seen'); o.disconnect(); } }, { threshold: .25 }).observe(map);
}

// ---------- Hidden terminal: tap the logo five times or press T ----------
{
  const term = $('.term'), out = $('.term-out'), input = $('#term-in'), past = []; let at = 0;
  const say = (text, cls) => { const d = document.createElement('div'); d.textContent = text; if (cls) d.className = cls; out.append(d); out.scrollTop = out.scrollHeight; return d; };
  const link = (label, url) => { const d = say(''), a = document.createElement('a'); a.href = url; a.textContent = label; d.append(a); };
  const L = (en, de) => LANG === 'de' ? de : en;
  const jump = id => { term.close(); go($(id)); };
  const CMD = {
    help: () => say(L('whoami     who I am\nwork       what I do all day\ncars       the dream garage\ntrips      where I have been\nsocials    where to find me\nsign       my signature\nal         some AL\nlang       switch to German\ngame       play\nclear      tidy up\nexit       leave',
      'whoami     wer ich bin\nwork       was ich den ganzen Tag mache\ncars       die Traumgarage\ntrips      wo ich schon war\nsocials    wo du mich findest\nsign       meine Unterschrift\nal         etwas AL\nlang       auf Englisch wechseln\ngame       spielen\nclear      aufräumen\nexit       raus hier')),
    whoami: () => say(L('Leandro Šabotić\nApprentice application developer, Boss Info, Sursee\nInto: cars, music, gaming, flight sim', 'Leandro Šabotić\nLernender Applikationsentwickler, Boss Info, Sursee\nMag: Autos, Musik, Gaming, Flugsimulator')),
    work: () => say(L('ERP with Microsoft Dynamics 365 Business Central, in AL and C/AL.', 'ERP mit Microsoft Dynamics 365 Business Central, in AL und C/AL.')),
    cars: () => { $$('.garage li p').forEach(p => say('- ' + p.lastChild.textContent.trim() + ' ' + p.firstChild.textContent)); say(L('Owned: 0', 'Davon meine: 0')); },
    trips: () => { for (const p of Object.values(PLACES)) say(`${t(p.name).padEnd(10)} ${String(p.km).padStart(4)} km`); },
    socials: () => $$('.social li a').forEach(a => link(a.textContent, a.href)),
    sign: () => { const s = $('.signature').cloneNode(true); s.removeAttribute('class'); s.setAttribute('style', 'width:min(320px,80%);fill:none;stroke:#fff;stroke-width:5;stroke-linecap:round;stroke-linejoin:round'); say('').append(s); out.scrollTop = out.scrollHeight; },
    al: () => say("trigger OnRun()\nbegin\n    Message('Hello from Sursee');\nend;"),
    lang: () => { setLang(LANG === 'de' ? 'en' : 'de'); say(L('Now in English.', 'Jetzt auf Deutsch.')); },
    game: () => $('#game') ? jump('#game') : say(L('No game here.', 'Kein Spiel da.')),
    clear: () => out.replaceChildren(), exit: () => term.close(),
    sudo: () => say(L('Nice try.', 'Netter Versuch.')), ls: () => say('cars/  trips/  work/  socials/'),
  };
  const open = () => {
    if (term.open) return;
    if (!out.childElementCount) say(L('You found the terminal. Type help.', 'Du hast das Terminal gefunden. Tippe help.'));
    lenis?.stop(); term.showModal(); input.focus();
  };
  term.addEventListener('close', () => lenis?.start());
  term.addEventListener('click', e => { if (e.target === term) { const r = term.getBoundingClientRect(); if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) term.close(); } });
  term.querySelector('form').addEventListener('submit', e => {
    e.preventDefault();
    const line = input.value.trim(); input.value = ''; if (!line) return;
    past.push(line); at = past.length; say('$ ' + line, 'cmd');
    const name = line.toLowerCase().split(/\s+/)[0];
    Object.hasOwn(CMD, name) ? CMD[name]() : say(L(`${name}: not found. Try help.`, `${name}: nicht gefunden. Versuch help.`));
  });
  input.addEventListener('keydown', e => {
    if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return;
    e.preventDefault(); at = clamp(at + (e.key === 'ArrowUp' ? -1 : 1), 0, past.length); input.value = past[at] ?? '';
  });
  addEventListener('keydown', e => {
    if (e.key.toLowerCase() !== 't' || e.ctrlKey || e.metaKey || e.altKey || e.target.closest?.('input,textarea') || menu.classList.contains('open')) return;
    e.preventDefault(); open();
  });
  let taps = [];
  $('.mark').addEventListener('click', () => { const n = Date.now(); taps = [...taps.filter(x => n - x < 2500), n]; if (taps.length >= 5) { taps = []; open(); } });
}
