import { createGestureFoley } from './sound/gesture-foley.mjs';

const effects = document.querySelector('[data-effects-toggle]');
const transport = document.querySelector('[data-sound-toggle]');
const muted = new URLSearchParams(location.search).get('sound') === '0';
const zh = document.documentElement.lang === 'zh-CN';
const roomTitle = zh ? '静室环境声' : 'Room tone';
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
let ambience;
let wantsMusic = false;

function reflect() {
  effects.setAttribute('aria-checked', String(effectsOn));
  transport.setAttribute('aria-pressed', String(wantsMusic));
  transport.setAttribute('aria-label', wantsMusic
    ? (zh ? '暂停环境声' : 'Pause ambience')
    : (zh ? '播放环境声' : 'Play ambience'));
  window.dispatchEvent(new CustomEvent('siteSoundChange', { detail: { volume, effectsOn, musicOn: wantsMusic } }));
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

function startAmbience() {
  const buffer = context.createBuffer(1, context.sampleRate * 5, context.sampleRate);
  const samples = buffer.getChannelData(0);
  let drift = 0;
  for (let i = 0; i < samples.length; i++) {
    drift = .993 * drift + .007 * (Math.random() * 2 - 1);
    const edge = Math.min(1, i / 2048, (samples.length - 1 - i) / 2048);
    samples[i] = edge * (drift * .85 + (Math.random() * 2 - 1) * .025);
  }
  const source = context.createBufferSource();
  source.buffer = buffer;
  source.loop = true;
  const filter = context.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 1020;
  const level = context.createGain();
  level.gain.value = 0;
  level.gain.setTargetAtTime(.7, context.currentTime, .17);
  source.connect(filter).connect(level).connect(master);
  source.addEventListener('ended', () => {
    source.disconnect();
    filter.disconnect();
    level.disconnect();
  }, { once: true });
  source.start();
  ambience = { source, level };
}

transport.addEventListener('click', async () => {
  wantsMusic = !wantsMusic;
  reflect();
  if (!wantsMusic) {
    if (ambience) {
      ambience.level.gain.setTargetAtTime(0, context.currentTime, .045);
      ambience.source.stop(context.currentTime + .18);
      ambience = undefined;
    }
    return;
  }
  try {
    const current = audio();
    if (!current) throw Error('Web Audio unavailable');
    await current.resume();
    if (wantsMusic && !ambience) startAmbience();
  } catch {
    wantsMusic = false;
    reflect();
  }
});

effects.addEventListener('click', () => {
  effectsOn = !effectsOn;
  writePreference('ke-ma-effects', effectsOn ? 'on' : 'off');
  if (!effectsOn) foley?.quiet();
  reflect();
});

window.siteSound = {
  evidence: () => ({ volume, effectsOn, musicOn: wantsMusic, recordTitle: roomTitle }),
  setVolume(value) {
    if (!Number.isFinite(value)) return;
    volume = Math.max(0, Math.min(1, value));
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
