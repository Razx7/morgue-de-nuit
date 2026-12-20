const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];
const calm = matchMedia('(prefers-reduced-motion:reduce)');

// Titres : chaque mot monte de derrière sa ligne
$$('.words').forEach((h) => {
  const text = h.textContent;
  h.setAttribute('aria-label', text);
  h.replaceChildren(...text.split(' ').flatMap((w, i) => {
    const out = document.createElement('span'), inner = document.createElement('span');
    out.className = 'w';
    out.setAttribute('aria-hidden', 'true');
    out.style.setProperty('--i', i);
    inner.textContent = w;
    out.append(inner);
    return i ? [' ', out] : [out];
  }));
});
$$('.cases,.trio,.steps,#wire').forEach((l) => [...l.children].forEach((c, i) => c.style.setProperty('--i', i)));

const show = (target, of = (e) => e, options) => {
  const o = new IntersectionObserver((es) => es.forEach((e) => {
    if (!e.isIntersecting) return;
    of(e.target).classList.add('in');
    o.unobserve(e.target);
  }), options);
  target.forEach((t) => o.observe(t));
};
show($$('.words,.rise').filter((e) => !e.closest('.panel,.end')), undefined, { rootMargin: '0px 0px -8% 0px' });
// Un panneau encore masqué par clip-path ne compte pas comme visible : on observe son voisin
const marks = $$('.panel,.end').map((p) => {
  const m = document.createElement('div');
  m.panel = p;
  m.style.cssText = 'position:absolute;width:1px;height:1px';
  p.before(m);
  return m;
});
show(marks, (m) => {
  m.panel.querySelector('.words').classList.add('in');
  return m.panel;
}, { rootMargin: '100000px 0px -18% 0px' });

// Défilement : horloge de minuit à 6 h, fil de photos, image de fond
const wire = $('#wire'), photos = [...wire.children], pc = $('.pc'), clock = $('#clock'), bar = $('#bar');
let last = scrollY, asked = false;
const frame = () => {
  asked = false;
  const max = document.documentElement.scrollHeight - innerHeight;
  const m = Math.round((max > 0 ? Math.min(Math.max(scrollY / max, 0), 1) : 0) * 360);
  clock.textContent = `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
  bar.classList.toggle('on', scrollY > 40);
  if (calm.matches) return;
  const r = wire.parentElement.getBoundingClientRect();
  if (r.bottom > 0) {
    const start = Math.max(0, r.top + scrollY - innerHeight);
    const t = Math.min(Math.max((scrollY - start) / (r.bottom + scrollY - start), 0), 1);
    wire.style.transform = `translateX(${-t * Math.max(wire.scrollWidth - innerWidth, 0)}px)`;
    const sway = Math.max(-5, Math.min(5, (scrollY - last) * 0.09));
    photos.forEach((p, i) => p.style.setProperty('--s', `${(sway * (i % 2 ? 0.7 : 1)).toFixed(2)}deg`));
  }
  last = scrollY;
  const b = pc.getBoundingClientRect();
  if (b.top < innerHeight && b.bottom > 0) pc.style.setProperty('--p', `${((b.top + b.height / 2 - innerHeight / 2) * -0.08).toFixed(1)}px`);
};
const ask = () => { if (!asked) { asked = true; requestAnimationFrame(frame); } };
addEventListener('scroll', ask, { passive: true });
addEventListener('resize', ask);
addEventListener('scrollend', () => photos.forEach((p) => p.style.setProperty('--s', '0deg')));
frame();
if (calm.matches) wire.parentElement.style.overflowX = 'auto';
// Au clavier, la photo choisie doit être à l'écran
wire.addEventListener('focusin', (e) => {
  if (calm.matches || !e.target.matches(':focus-visible')) return;
  wire.parentElement.scrollLeft = 0;
  const r = e.target.getBoundingClientRect();
  if (r.left >= 0 && r.right <= innerWidth) return;
  const x = new DOMMatrix(getComputedStyle(wire).transform).m41;
  wire.style.transform = `translateX(${Math.min(0, x - r.left + 40)}px)`;
});

// Vidéo d'accueil
const film = $('#film'), stop = $('#stop');
const label = () => (stop.textContent = film.paused ? 'Lancer la vidéo' : 'Arrêter la vidéo');
film.addEventListener('play', label);
film.addEventListener('pause', label);
stop.addEventListener('click', () => (film.paused ? film.play().catch(() => {}) : film.pause()));
if (calm.matches) { film.autoplay = false; film.pause(); label(); }

// Le boulot : la ligne ouverte change l'image
const jobs = $$('#jobs button'), screens = $$('#screen img');
jobs.forEach((b, n) => b.addEventListener('click', () => {
  if (b.getAttribute('aria-expanded') === 'true') return;
  jobs.forEach((o) => o.setAttribute('aria-expanded', o === b));
  screens.forEach((s) => {
    s.classList.toggle('was', s.classList.contains('on'));
    s.classList.remove('on');
  });
  screens[n].classList.remove('was');
  void screens[n].offsetWidth;
  screens[n].classList.add('on');
}));

// Les visiteurs
$$('.vue button').forEach((b) => b.addEventListener('click', () => {
  const box = b.closest('.case'), open = box.classList.toggle('open');
  const word = open ? 'Refermer' : 'Ouvrir';
  b.setAttribute('aria-expanded', open);
  b.setAttribute('aria-label', `${word} : ${box.querySelector('h3').textContent}`);
  b.querySelector('span').textContent = word;
}));

// Le répondeur
const msg = $('#morel'), play = $('#play'), subtitle = $('#subtitle');
const mmss = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
play.addEventListener('click', () => {
  if (msg.paused) msg.play().catch(() => (subtitle.textContent = "Le message n'a pas pu être lu sur ce navigateur."));
  else msg.pause();
});
msg.addEventListener('play', () => (play.textContent = 'Mettre en pause'));
msg.addEventListener('pause', () => (play.textContent = 'Reprendre'));
msg.addEventListener('ended', () => (play.textContent = 'Réécouter'));
msg.addEventListener('timeupdate', () => {
  const t = msg.currentTime, all = 51.87; // durée réelle : le navigateur l'estime mal pendant le chargement
  $('#time').textContent = `${mmss(t)} / 0:52`;
  $('#prog').style.transform = `scaleX(${t / all})`;
  const line = [...SOUSTITRES].reverse().find((l) => t >= l.t);
  if (line) subtitle.textContent = `« ${line.texte} »`;
});

// Les touches s'enfoncent quand on les presse
const names = { ' ': 'Espace', Control: 'Ctrl', Escape: 'Échap' };
const key = (e, on) => $$('kbd').forEach((k) => {
  if (k.textContent.toLowerCase() === (names[e.key] || e.key || '').toLowerCase()) k.classList.toggle('down', on);
});
addEventListener('keydown', (e) => key(e, true));
addEventListener('keyup', (e) => key(e, false));
addEventListener('blur', () => $$('kbd.down').forEach((k) => k.classList.remove('down')));

// Version en ligne
fetch('maj/index.json').then((r) => r.json()).then((v) => {
  if (/^[\d.]+$/.test(v.version)) $('#version').textContent = `Version ${v.version}, zip de 480 Mo, en français`;
}).catch(() => {});

// Images en grand
const zoom = $('#zoom');
$$('#wire button').forEach((b) => b.addEventListener('click', () => {
  const img = b.querySelector('img');
  Object.assign(zoom.querySelector('img'), { src: img.src, alt: img.alt });
  zoom.showModal();
}));
zoom.addEventListener('click', (e) => { if (e.target === zoom) zoom.close(); });
