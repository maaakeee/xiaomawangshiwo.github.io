import { createGestureFoley } from './sound/gesture-foley.mjs';

const control = document.querySelector('[data-duh-audio]');
let enabled = control.getAttribute('aria-pressed') === 'true';
let context;
let foley;

control.addEventListener('click', () => {
  enabled = !enabled;
  control.setAttribute('aria-pressed', String(enabled));
  if (!enabled) foley?.quiet();
});

// Keep the fork's gesture synthesis and provide only its audio output connection.
window.siteSound = {
  gesture(kind, strength, pan, material) {
    if (!enabled) return;
    const Context = window.AudioContext || window.webkitAudioContext;
    if (!Context) return;
    try {
      if (!context) {
        context = new Context();
        const gain = context.createGain();
        gain.gain.value = .5;
        gain.connect(context.destination);
        foley = createGestureFoley({ context, dry: gain });
      }
      if (context.state === 'running') foley.play(kind, strength, pan, material);
      else void context.resume().then(() => {
        if (enabled && context.state === 'running') foley.play(kind, strength, pan, material);
      }).catch(() => {});
    } catch {
      // Mounting the companion does not require a working audio device.
    }
  },
};
