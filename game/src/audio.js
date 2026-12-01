// All sound is synthesised with the Web Audio API: short oscillator and noise
// blips for planting, watering, harvesting and coins, plus a slow pentatonic
// pluck loop for music and the occasional birdsong. No audio files are loaded,
// so the game stays silent until the player first interacts (browsers require
// a gesture before audio starts) and a mute toggle silences everything.
const PLUCK_NOTES = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];

export function createAudio() {
  let context = null;
  let master = null;
  let musicTimer = null;
  let muted = false;
  let noteIndex = 0;

  function ensure() {
    if (context) return true;
    try {
      const AudioContext = window.AudioContext ?? window.webkitAudioContext;
      if (!AudioContext) return false;
      context = new AudioContext();
      master = context.createGain();
      master.gain.value = 0.5;
      master.connect(context.destination);
    } catch {
      return false;
    }
    return true;
  }

  function unlock() {
    if (ensure() && context.state === 'suspended') context.resume().catch(() => {});
  }

  function tone(frequency, duration, type, volume, when = 0) {
    if (!ensure() || muted) return;
    const start = context.currentTime + when;
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, start);
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(volume, start + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    oscillator.connect(gain);
    gain.connect(master);
    oscillator.start(start);
    oscillator.stop(start + duration + 0.05);
  }

  function noise(duration, volume, frequency) {
    if (!ensure() || muted) return;
    const start = context.currentTime;
    const length = Math.max(1, Math.floor(context.sampleRate * duration));
    const buffer = context.createBuffer(1, length, context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const source = context.createBufferSource();
    source.buffer = buffer;
    const filter = context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = frequency;
    const gain = context.createGain();
    gain.gain.value = volume;
    source.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    source.start(start);
  }

  function startMusic() {
    if (!ensure() || musicTimer !== null) return;
    musicTimer = window.setInterval(() => {
      if (muted || document.hidden) return;
      const note = PLUCK_NOTES[noteIndex % PLUCK_NOTES.length];
      noteIndex += 1;
      tone(note, 0.9, 'triangle', 0.05);
      if (noteIndex % 8 === 0) tone(note / 2, 1.4, 'sine', 0.04);
      // A rare birdsong: two quick chirps high above the melody.
      if (Math.random() < 0.18) {
        tone(2400, 0.12, 'sine', 0.03, 0.1);
        tone(2900, 0.1, 'sine', 0.025, 0.28);
      }
    }, 620);
  }

  return {
    unlock,
    startMusic,
    plant() { tone(180, 0.15, 'sine', 0.18); noise(0.08, 0.1, 900); },
    water() { noise(0.35, 0.22, 1400); tone(420, 0.2, 'sine', 0.05, 0.05); },
    harvest() { tone(660, 0.12, 'triangle', 0.16); tone(880, 0.14, 'triangle', 0.16, 0.09); tone(1320, 0.2, 'triangle', 0.14, 0.18); },
    coin() { tone(1180, 0.1, 'sine', 0.12); tone(1560, 0.16, 'sine', 0.1, 0.07); },
    weed() { noise(0.12, 0.14, 500); tone(140, 0.12, 'sawtooth', 0.05); },
    error() { tone(160, 0.18, 'square', 0.07); },
    day() { tone(523.25, 0.25, 'triangle', 0.12); tone(783.99, 0.35, 'triangle', 0.12, 0.15); },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    isMuted() { return muted; },
  };
}
