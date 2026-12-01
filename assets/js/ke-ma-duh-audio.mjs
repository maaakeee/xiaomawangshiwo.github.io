import { createGestureFoley } from './sound/gesture-foley.mjs';

const effects = document.querySelector('[data-effects-toggle]');
const transport = document.querySelector('[data-sound-toggle]');
const music = document.querySelector('[data-style-music]');
const tracks = new Map([...document.querySelectorAll('[data-music-style]')].map(({ dataset }) => [dataset.musicStyle, dataset]));
const art = window.siteArt;
const muted = new URLSearchParams(location.search).get('sound') === '0';
const zh = document.documentElement.lang === 'zh-CN';
const trackForStyle = () => tracks.get(art.publicId(art.look)) ?? tracks.get('realistic');
const readPreference = key => {
  try { return localStorage.getItem(key); } catch { return null; }
};
const writePreference = (key, value) => {
  try { localStorage.setItem(key, value); } catch { /* Storage is optional. */ }
};
let volume = Number(readPreference('ke-ma-volume') ?? 1);
if (!Number.isFinite(volume) || volume < 0 || volume > 1) volume = 1;
let effectsOn = !muted && readPreference('ke-ma-effects') !== 'off';
let context;
let master;
let foley;
let track = trackForStyle();
music.volume = volume;

function reflect() {
  const musicOn = !music.paused;
  effects.setAttribute('aria-checked', String(effectsOn));
  transport.setAttribute('aria-pressed', String(musicOn));
  const action = musicOn ? (zh ? '暂停' : 'Pause') : (zh ? '播放' : 'Play');
  transport.setAttribute('aria-label', `${action} ${track.recording}`);
  window.dispatchEvent(new CustomEvent('siteSoundChange', { detail: { volume, effectsOn, musicOn } }));
}

function audio() {
  if (context) return context;
  const Context = window.AudioContext || window.webkitAudioContext;
  if (!Context) return null;
  context = new Context();
  master = context.createGain();
  master.gain.value = volume;
  master.connect(context.destination);
  const dry = context.createGain();
  dry.gain.value = .5;
  dry.connect(master);
  foley = createGestureFoley({ context, dry });
  return context;
}

function playMusic() {
  if (music.getAttribute('src') !== track.src) music.src = track.src;
  else if (music.error) music.load();
  void music.play().catch(reflect);
  reflect();
}

transport.addEventListener('click', () => {
  if (muted) return;
  if (music.paused) playMusic();
  else music.pause();
});

window.addEventListener('siteArtChange', () => {
  const next = trackForStyle();
  if (next.src === track.src) return;
  const wasPlaying = !music.paused;
  track = next;
  if (wasPlaying) {
    playMusic();
  } else {
    if (music.hasAttribute('src')) {
      music.removeAttribute('src');
      music.load();
    }
    reflect();
  }
});

for (const event of ['play', 'pause', 'error']) music.addEventListener(event, reflect);
window.addEventListener('pagehide', () => music.pause());

effects.addEventListener('click', () => {
  if (muted) return;
  effectsOn = !effectsOn;
  writePreference('ke-ma-effects', effectsOn ? 'on' : 'off');
  if (!effectsOn) foley?.quiet();
  reflect();
});

window.siteSound = {
  evidence: () => ({
    volume,
    effectsOn,
    musicOn: !music.paused,
    recordTitle: track.recording,
    recordArtist: track.artist,
  }),
  setVolume(value) {
    if (!Number.isFinite(value)) return;
    volume = Math.max(0, Math.min(1, value));
    music.volume = volume;
    writePreference('ke-ma-volume', volume);
    if (master) master.gain.setTargetAtTime(volume, context.currentTime, .04);
    reflect();
  },
  gesture(kind, strength, pan, material) {
    if (!effectsOn) return;
    try {
      const current = context || (kind !== 'rest' && audio());
      if (!current) return;
      if (current.state === 'running') foley.play(kind, strength, pan, material);
      else if (kind !== 'rest') void current.resume().then(() => {
        if (effectsOn && current.state === 'running') foley.play(kind, strength, pan, material);
      }).catch(() => {});
    } catch {
      // An unavailable audio device must leave the companion and sliders usable.
    }
  },
};

if (!muted) transport.hidden = false;
reflect();
