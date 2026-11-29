const sounds = {
  tap: [{ from: 530, to: 360, duration: .09, volume: .055 }],
  pick: [{ from: 340, to: 535, duration: .10, volume: .045 }],
  toss: [{ from: 455, to: 205, duration: .16, volume: .035, wave: 'triangle' }],
  impact: [{ from: 145, to: 61, duration: .12, volume: .075, wave: 'triangle' }],
  settle: [{ from: 192, to: 102, duration: .14, volume: .037 }],
  rest: [
    { from: 355, to: 302, duration: .16, volume: .032 },
    { from: 250, to: 197, duration: .18, volume: .025, delay: .09 },
  ],
  wake: [
    { from: 280, to: 410, duration: .12, volume: .042 },
    { from: 413, to: 554, duration: .14, volume: .035, delay: .075 },
  ],
  change: [
    { from: 490, to: 630, duration: .08, volume: .027 },
    { from: 635, to: 760, duration: .10, volume: .023, delay: .055 },
  ],
};

function playTone(context, time, { from, to, duration, volume, delay = 0, wave = 'sine' }, strength) {
  const start = time + delay;
  const end = start + duration;
  const oscillator = context.createOscillator();
  const envelope = context.createGain();
  oscillator.type = wave;
  oscillator.frequency.setValueAtTime(from, start);
  oscillator.frequency.exponentialRampToValueAtTime(to, end);
  envelope.gain.setValueAtTime(.0001, start);
  envelope.gain.linearRampToValueAtTime(volume * strength, start + .012);
  envelope.gain.exponentialRampToValueAtTime(.0001, end);
  oscillator.connect(envelope);
  envelope.connect(context.destination);
  oscillator.onended = () => {
    oscillator.disconnect();
    envelope.disconnect();
  };
  oscillator.start(start);
  oscillator.stop(end);
}

function createRubbingBuffer(context) {
  const buffer = context.createBuffer(1, Math.round(context.sampleRate * .7), context.sampleRate);
  const samples = buffer.getChannelData(0);
  for (let index = 0; index < samples.length; index++) samples[index] = Math.random() * 2 - 1;
  return buffer;
}

function createRubbingLoop(context, buffer) {
  const source = context.createBufferSource();
  const filter = context.createBiquadFilter();
  const envelope = context.createGain();
  source.buffer = buffer;
  source.loop = true;
  filter.type = 'bandpass';
  filter.frequency.value = 380;
  filter.Q.value = .7;
  envelope.gain.value = 0;
  source.connect(filter);
  filter.connect(envelope);
  envelope.connect(context.destination);
  source.onended = () => {
    source.disconnect();
    filter.disconnect();
    envelope.disconnect();
  };
  source.start();
  return { source, filter, envelope };
}

export function createCompanionSound() {
  const AudioContext = globalThis.AudioContext ?? globalThis.webkitAudioContext;
  let context;
  let activation;
  let latestRequest = 0;
  let latestRubRequest = 0;
  let lastImpact = -Infinity;
  let rubbingBuffer;
  let rubbing;

  function stopRubbing() {
    latestRubRequest++;
    if (!rubbing) return;
    const time = context.currentTime;
    rubbing.envelope.gain.setTargetAtTime(0, time, .025);
    rubbing.source.stop(time + .14);
    rubbing = undefined;
  }

  return async function play(action, strength) {
    if (action === 'rub-stop' || (action === 'rub' && !(strength > 0))) {
      stopRubbing();
      return;
    }
    const isRubbing = action === 'rub';
    if (!AudioContext || (!isRubbing && !Object.hasOwn(sounds, action))) return;
    const request = isRubbing ? ++latestRubRequest : ++latestRequest;
    try {
      context ??= new AudioContext();
      if (context.state !== 'running') {
        activation ??= context.resume().finally(() => { activation = undefined; });
        await activation;
        if (request !== (isRubbing ? latestRubRequest : latestRequest) || context.state !== 'running') return;
      }
      const time = context.currentTime;
      if (isRubbing) {
        rubbingBuffer ??= createRubbingBuffer(context);
        rubbing ??= createRubbingLoop(context, rubbingBuffer);
        const intensity = Math.min(strength, 1);
        rubbing.envelope.gain.setTargetAtTime(.10 * intensity, time, .028);
        rubbing.filter.frequency.setTargetAtTime(360 + intensity * 740, time, .035);
        return;
      }
      if (action === 'impact') {
        if (time - lastImpact < .09) return;
        lastImpact = time;
      }
      const intensity = typeof strength === 'number' && Number.isFinite(strength) ? .4 + .6 * Math.min(1, Math.max(0, strength)) : 1;
      for (const tone of sounds[action]) playTone(context, time, tone, intensity);
    } catch {
      // Keep the movement usable when audio is unavailable.
    }
  };
}
