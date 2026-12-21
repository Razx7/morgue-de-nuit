const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;

// Titres : chaque mot monte de derrière sa ligne
$$('.words').forEach((h) => {
  const text = h.textContent;
  h.setAttribute('aria-label', text);
  h.replaceChildren(...text.split(' ').flatMap((w, i) => {
    const out = document.createElement('span'), inner = document.createElement('span');
    out.className = 'w';
    out.setAttribute('aria-hidden', 'true');
    inner.style.setProperty('--i', i);
    inner.textContent = w;
    out.append(inner);
    return i ? [' ', out] : [out];
  }));
});
$$('.cards,.trio').forEach((l) => [...l.children].forEach((c, i) => c.style.setProperty('--i', i)));
const seen = new IntersectionObserver((es) => es.forEach((e) => {
  if (!e.isIntersecting) return;
  e.target.classList.add('in');
  seen.unobserve(e.target);
}), { rootMargin: '0px 0px -6% 0px' });
$$('.words,.rise,.drip').forEach((e) => seen.observe(e));

// La barre du haut : l'horloge avance de minuit à 6 h avec la page
const frame = () => {
  const max = document.documentElement.scrollHeight - innerHeight;
  const m = Math.round((max > 0 ? Math.min(Math.max(scrollY / max, 0), 1) : 0) * 360);
  $('#clock').textContent = `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
  $('#bar').classList.toggle('on', scrollY > 20);
};
addEventListener('scroll', frame, { passive: true });
frame();

// La phrase du haut s'écrit toute seule, jusqu'à ce qu'on choisisse
const typed = $('#typed'), chips = $$('.chips button');
let writer, rotation;
const say = (chip) => {
  chips.forEach((c) => c.setAttribute('aria-pressed', c === chip));
  clearInterval(writer);
  const text = chip.dataset.say;
  if (calm) return void (typed.textContent = text);
  let n = 0;
  writer = setInterval(() => {
    typed.textContent = text.slice(0, ++n);
    if (n >= text.length) clearInterval(writer);
  }, 38);
};
let current = 0;
if (!calm) rotation = setInterval(() => say(chips[(current = (current + 1) % chips.length)]), 3600);
chips.forEach((c) => c.addEventListener('click', () => { clearInterval(rotation); say(c); }));

// Deux listes dépliantes : la ligne ouverte change l'image
const stepper = (buttons, views) => {
  const open = (n) => {
    buttons.forEach((b, i) => b.setAttribute('aria-expanded', i === n));
    views.forEach((v) => {
      v.classList.toggle('was', v.classList.contains('on'));
      v.classList.remove('on');
    });
    views[n].classList.remove('was');
    void views[n].offsetWidth;
    views[n].classList.add('on');
  };
  buttons.forEach((b, n) => b.addEventListener('click', () => open(n)));
  return open;
};
stepper($$('#jobs button'), $$('#screen img'));
const step = stepper($$('.tabs button'), $$('.scene'));
// Après un clic sur « Télécharger », le tuto passe à l'étape suivante
$$('[data-dl]').forEach((a) => a.addEventListener('click', () => {
  step(1);
  if (!a.closest('#installer')) setTimeout(() => $('#installer').scrollIntoView(), 300);
}));

$('#copy').addEventListener('click', async (e) => {
  const url = location.origin + location.pathname;
  try {
    await navigator.clipboard.writeText(url);
    e.target.textContent = 'Lien copié';
  } catch {
    prompt('Copie ce lien et ouvre-le sur ton PC :', url);
  }
});

// Les tiroirs ne s'ouvrent pas. Ils répondent.
const answers = ['Fermé. Quelque chose a bougé.', 'On a dit : pas de spoil.', 'Tu es sûr de vouloir insister ?', 'Ça a frappé de l\'intérieur.'];
let knocks = 0, audio;
const thud = (at) => {
  const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime + at;
  o.frequency.setValueAtTime(130, t);
  o.frequency.exponentialRampToValueAtTime(42, t + 0.16);
  g.gain.setValueAtTime(0.5, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
  o.connect(g).connect(audio.destination);
  o.start(t);
  o.stop(t + 0.25);
};
$$('.drawer').forEach((d) => d.addEventListener('click', () => {
  d.classList.remove('hit');
  void d.offsetWidth;
  d.classList.add('hit', 'scratched');
  $('#knock').textContent = d.dataset.n === '13' ? 'Pas celui-là.' : answers[knocks++ % answers.length];
  try {
    audio ||= new AudioContext();
    audio.resume();
    thud(0);
    thud(0.2);
  } catch { /* sans son, le tiroir tremble quand même */ }
}));

// Le répondeur s'arrête avant que le message ne raconte la suite
const END = 15.05;
const msg = $('#morel'), play = $('#play'), bars = $$('#wave i'), machine = $('.machine');
let done = false;
const mmss = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
play.addEventListener('click', () => {
  if (!msg.paused) return msg.pause();
  if (done) { msg.currentTime = 0; done = false; }
  msg.play().catch(() => ($('#subtitle').textContent = "Le message n'a pas pu être lu sur ce navigateur."));
});
msg.addEventListener('play', () => { play.textContent = 'Mettre en pause'; machine.classList.add('playing'); });
msg.addEventListener('pause', () => { play.textContent = done ? 'Réécouter' : 'Reprendre'; machine.classList.remove('playing'); });
msg.addEventListener('timeupdate', () => {
  const t = Math.min(msg.currentTime, END);
  $('#time').textContent = `${mmss(t)} / 0:15`;
  bars.forEach((b, i) => b.classList.toggle('on', i / bars.length < t / END));
  const line = [...SOUSTITRES].reverse().find((l) => t >= l.t && l.t < END);
  if (line) $('#subtitle').textContent = `« ${line.texte} »`;
  if (msg.currentTime >= END && !msg.paused) {
    done = true;
    msg.pause();
    $('#subtitle').textContent = 'La suite, dans le jeu.';
  }
});

fetch('maj/index.json').then((r) => r.json()).then((v) => {
  if (/^[\d.]+$/.test(v.version)) $('#version').textContent = `Version ${v.version}, environ 500 Mo, en français`;
}).catch(() => {});

// La lampe torche suit la souris (ou le doigt)
const hero = $('.hero');
hero.addEventListener('pointermove', (e) => {
  const r = hero.getBoundingClientRect();
  hero.style.setProperty('--x', `${e.clientX - r.left}px`);
  hero.style.setProperty('--y', `${e.clientY - r.top}px`);
});
// Une seule coupure de courant, en arrivant devant les tiroirs
if (!calm) {
  const power = new IntersectionObserver(([e]) => {
    if (!e.isIntersecting) return;
    $('#blackout').classList.add('go');
    power.disconnect();
  }, { threshold: 0.5 });
  power.observe($('.morgue'));
}
