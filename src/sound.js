// Little beeps made on the spot. No sound files, no microphone.
let ctx = null;
let muted = false;

export function unlockSound() {
  ctx ??= new AudioContext();
  ctx.resume();
}

// A tiny looping tune of our own, made from beeps.
const TUNE = [392, 0, 494, 587, 659, 0, 587, 494, 440, 0, 523, 659, 587, 0, 440, 0];
const BASS = [98, 98, 131, 147];
let music = null;

export function startMusic() {
  stopMusic();
  let step = 0;
  music = setInterval(() => {
    const note = TUNE[step % TUNE.length];
    if (note) tone(note, 0, 0.14, 'triangle', note, 0.05);
    if (step % 4 === 0) tone(150, 0, 0.12, 'sine', 45, 0.3); // kick drum
    if (step % 8 === 4) tone(220, 0, 0.07, 'square', 90, 0.07); // snare
    if (step % 4 === 0) tone(BASS[(step / 4) % BASS.length], 0, 0.3, 'sine', 60, 0.12);
    step += 1;
  }, 170);
}

export function stopMusic() {
  clearInterval(music);
  music = null;
}

export function toggleMute() {
  muted = !muted;
  return muted;
}

function tone(freq, start, length, type = 'sine', to = freq, volume = 0.15) {
  if (!ctx || muted) return;
  const at = ctx.currentTime + start;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, at);
  osc.frequency.exponentialRampToValueAtTime(to, at + length);
  gain.gain.setValueAtTime(volume, at);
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
  collect: () => tone(988, 0, 0.09, 'square', 1480, 0.06),
  splat: () => { tone(420, 0, 0.18, 'sawtooth', 60, 0.14); tone(900, 0.02, 0.1, 'square', 200, 0.05); },
  boost: () => tone(140, 0, 0.5, 'sawtooth', 500, 0.08),
  win: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.14, 0.3, 'triangle')),
};
