let context;
let enabled = false;

export function setSound(value) {
  enabled = Boolean(value);
}

export function playSound(kind = 'reveal') {
  if (!enabled) return;
  try {
    context ||= new (window.AudioContext || window.webkitAudioContext)();
    context.resume().catch(() => {});
    const now = context.currentTime;

    if (kind === 'tear' || kind === 'swipe') {
      const duration = kind === 'swipe' ? 0.14 : 0.35;
      const buffer = context.createBuffer(1, Math.floor(context.sampleRate * duration), context.sampleRate);
      const samples = buffer.getChannelData(0);
      for (let i = 0; i < samples.length; i++) {
        samples[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / samples.length, kind === 'swipe' ? 1.5 : 2);
      }
      const source = context.createBufferSource();
      source.buffer = buffer;
      const filter = context.createBiquadFilter();
      filter.type = kind === 'swipe' ? 'bandpass' : 'highpass';
      filter.frequency.value = kind === 'swipe' ? 900 : 1500;
      const gain = context.createGain();
      gain.gain.value = kind === 'swipe' ? 0.045 : 0.08;
      source.connect(filter).connect(gain).connect(context.destination);
      source.start();
    } else {
      const map = {
        gold: [523, 659, 784, 1046],
        holo: [587, 740, 988],
        paste: [220],
        blend: [440, 554, 659, 880],
        reveal: [659, 880],
      };
      const tones = map[kind] || map.reveal;
      tones.forEach((frequency, index) => {
        const oscillator = context.createOscillator();
        const gain = context.createGain();
        const start = now + index * 0.075;
        oscillator.type = 'sine';
        oscillator.frequency.value = frequency;
        gain.gain.setValueAtTime(0, start);
        gain.gain.linearRampToValueAtTime(0.035, start + 0.012);
        gain.gain.exponentialRampToValueAtTime(0.001, start + 0.35);
        oscillator.connect(gain).connect(context.destination);
        oscillator.start(start);
        oscillator.stop(start + 0.36);
      });
    }
  } catch {
    /* El sonido es opcional */
  }
}
