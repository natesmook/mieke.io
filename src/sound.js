// Little beeps made on the spot. No sound files, no microphone.
let ctx = null;
let muted = false;

export function unlockSound() {
  ctx ??= new AudioContext();
  ctx.resume();
}

export function toggleMute() {
  muted = !muted;
  return muted;
}

function tone(freq, start, length, type = 'sine', to = freq) {
  if (!ctx || muted) return;
  const at = ctx.currentTime + start;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, at);
  osc.frequency.exponentialRampToValueAtTime(to, at + length);
  gain.gain.setValueAtTime(0.15, at);
  gain.gain.exponentialRampToValueAtTime(0.001, at + length);
  osc.connect(gain).connect(ctx.destination);
  osc.start(at);
  osc.stop(at + length);
}

export const sounds = {
  jump: () => tone(300, 0, 0.25, 'triangle', 700),
  good: () => [660, 880, 1100].forEach((f, i) => tone(f, i * 0.08, 0.15)),
  miss: () => tone(300, 0, 0.3, 'sine', 140),
  launch: () => tone(120, 0, 0.9, 'sawtooth', 600),
  win: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.14, 0.3, 'triangle')),
};
