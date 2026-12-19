const $ = (s) => document.querySelector(s);
const $$ = (s) => document.querySelectorAll(s);

// Sur GitHub Pages, le jeu est dans les « Releases » du même dépôt : rien à configurer.
if (location.hostname.endsWith('.github.io')) {
  const owner = location.hostname.split('.')[0];
  const repo = location.pathname.split('/')[1] || location.hostname;
  $$('.dl').forEach((a) => (a.href = `https://github.com/${owner}/${repo}/releases/latest/download/MorgueDeNuit.zip`));
}

// Lampe torche
const hero = $('#hero');
hero.addEventListener('pointermove', (e) => {
  const r = hero.getBoundingClientRect();
  hero.style.setProperty('--x', `${e.clientX - r.left}px`);
  hero.style.setProperty('--y', `${e.clientY - r.top}px`);
});

// L'horloge de la nuit : minuit en haut de page, 6 h en bas
const tick = () => {
  const max = document.documentElement.scrollHeight - innerHeight;
  const m = Math.round((max > 0 ? Math.min(scrollY / max, 1) : 0) * 360);
  $('#clock').textContent = `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
};
addEventListener('scroll', tick, { passive: true });
tick();

// Son d'ambiance, coupé tant qu'on ne le demande pas
const ambiance = new Audio('audio/ventilation.wav');
ambiance.loop = true;
ambiance.volume = 0.35;
ambiance.preload = 'none';
const knocks = new Audio('audio/coups.wav');
const sound = $('#sound');
let soundOn = false;
sound.addEventListener('click', () => {
  soundOn = !soundOn;
  sound.setAttribute('aria-pressed', soundOn);
  sound.textContent = soundOn ? 'Son activé' : 'Son coupé';
  if (soundOn) ambiance.play().catch(() => {});
  else ambiance.pause();
});

// Les tiroirs
$$('.drawer > button').forEach((b) =>
  b.addEventListener('click', () => {
    const open = b.parentElement.classList.toggle('open');
    b.setAttribute('aria-expanded', open);
    b.querySelector('.act').textContent = open ? 'Refermer' : 'Ouvrir';
    if (open && soundOn && 'knock' in b.dataset) { knocks.currentTime = 0; knocks.play().catch(() => {}); }
  }));

// Le répondeur
const msg = $('#morel'), play = $('#play'), subtitle = $('#subtitle');
const mmss = (s) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
play.addEventListener('click', () => {
  if (msg.paused) msg.play().catch(() => (subtitle.textContent = "Le message n'a pas pu être lu sur ce navigateur."));
  else msg.pause();
});
msg.addEventListener('play', () => { play.textContent = 'Mettre en pause'; $('#lcdState').textContent = 'lecture'; ambiance.volume = 0.1; });
msg.addEventListener('pause', () => { play.textContent = 'Reprendre'; $('#lcdState').textContent = 'pause'; ambiance.volume = 0.35; });
msg.addEventListener('ended', () => { play.textContent = 'Réécouter'; $('#lcdState').textContent = 'fin'; });
msg.addEventListener('timeupdate', () => {
  const t = msg.currentTime;
  $('#lcdTime').textContent = mmss(t);
  $('#bar').style.width = `${(t / (msg.duration || 52)) * 100}%`;
  const line = [...SOUSTITRES].reverse().find((l) => t >= l.t);
  if (line) subtitle.textContent = `« ${line.texte} »`;
});

// Images en grand
const zoom = $('#zoom');
$$('#strip button').forEach((b) =>
  b.addEventListener('click', () => {
    const img = b.querySelector('img');
    Object.assign(zoom.querySelector('img'), { src: img.src, alt: img.alt });
    zoom.showModal();
  }));
zoom.addEventListener('click', (e) => { if (e.target === zoom) zoom.close(); });
