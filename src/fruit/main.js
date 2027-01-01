// Juice Swipe: swipe or tap the fruit. No camera, nothing saved, no game over.
import { createGame } from './game.js';
import { brickWall, circle, oval, shape, splat, tag, star, NEON } from '../art.js';
import { unlockSound, sounds, toggleMute } from '../sound.js';

const $ = (id) => document.getElementById(id);
const canvas = $('stage');
const g = canvas.getContext('2d');
const marks = document.createElement('canvas'); // juice left on the wall
const m = marks.getContext('2d');

let w, h, wall, game;
const fingers = new Map(); // pointer id -> { x, y, trail }
let drops = [];
let cheer = null;
let last = null;

function resize() {
  const ratio = Math.min(devicePixelRatio || 1, 2);
  w = canvas.clientWidth;
  h = canvas.clientHeight;
  canvas.width = marks.width = Math.round(w * ratio);
  canvas.height = marks.height = Math.round(h * ratio);
  g.setTransform(ratio, 0, 0, ratio, 0, 0);
  m.setTransform(ratio, 0, 0, ratio, 0, 0);
  wall = brickWall(Math.ceil(w), Math.ceil(h));
  if (game) game.resize(w, h);
  else game = createGame(w, h);
}

function cut(list) {
  for (const f of list) {
    splat(m, f.x, f.y, f.r * 0.8, f.kind.juice, Math.floor(Math.random() * 1e6) + 1);
    for (let i = 0; i < 16; i++) {
      const a = Math.random() * Math.PI * 2, s = 100 + Math.random() * 380;
      drops.push({ x: f.x, y: f.y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 120, r: 4 + Math.random() * 9, colour: f.kind.juice, age: 0 });
    }
    sounds.splat();
    sounds.collect();
    if (game.sliced % 10 === 0) { cheer = { text: `${game.sliced} fruit!`, age: 0 }; sounds.win(); }
  }
}

// One whole fruit, centred on (0, 0).
function whole(f) {
  const { r, kind } = f;
  const lemon = kind.name === 'lemon';
  oval(g, 0, 0, r + 5, (lemon ? r * 0.8 : r) + 5, '#16121c');
  oval(g, 0, 0, r, lemon ? r * 0.8 : r, kind.skin);
  if (kind.name === 'melon') for (const x of [-0.55, 0, 0.55]) oval(g, x * r, 0, r * 0.11, r * 0.86, '#1c7a37');
  if (kind.name === 'berry') for (let i = 0; i < 9; i++) oval(g, Math.cos(i * 2.4) * r * 0.65, Math.sin(i * 2.4) * r * 0.65, 4, 6, '#ffe08a');
  oval(g, -r * 0.42, -r * 0.42, r * 0.2, r * 0.13, 'rgba(255,255,255,0.65)');
  shape(g, '#3fae49', [0, -r * 0.85], [r * 0.45, -r * 1.25], [r * 0.15, -r * 0.8]);
  // A happy face.
  for (const s of [-1, 1]) {
    circle(g, s * r * 0.3, -r * 0.05, r * 0.13, '#fff');
    circle(g, s * r * 0.3, -r * 0.03, r * 0.07, '#16121c');
  }
  g.strokeStyle = '#16121c';
  g.lineWidth = r * 0.06;
  g.lineCap = 'round';
  g.beginPath();
  g.arc(0, r * 0.18, r * 0.2, 0.25, Math.PI - 0.25);
  g.stroke();
}

// Half a fruit, showing the inside. The flat side faces the cut.
function half(f) {
  const { r, kind, side } = f;
  g.scale(1, side);
  const dome = (radius, colour) => { g.fillStyle = colour; g.beginPath(); g.arc(0, 0, radius, 0, Math.PI); g.fill(); };
  dome(r + 5, '#16121c');
  dome(r, kind.skin);
  dome(r * 0.84, '#fff6e0');
  dome(r * 0.76, kind.flesh);
  for (let i = 1; i < 6; i++) circle(g, Math.cos((i * Math.PI) / 6) * r * 0.42, Math.sin((i * Math.PI) / 6) * r * 0.42, r * 0.055, '#3a1a20');
}

function frame(now) {
  requestAnimationFrame(frame);
  const dt = last === null ? 0 : Math.min(0.05, (now - last) / 1000);
  last = now;
  if (canvas.clientWidth !== w || canvas.clientHeight !== h) resize();
  game.update(dt);
  // Fruit that floats into a resting finger is not cut: she has to touch or swipe.

  g.drawImage(wall, 0, 0, w, h);
  g.fillStyle = 'rgba(20,10,40,0.35)';
  g.fillRect(0, 0, w, h);
  // Old juice slowly fades so the wall never gets muddy.
  m.save();
  m.globalCompositeOperation = 'destination-out';
  m.fillStyle = `rgba(0,0,0,${dt * 0.16})`;
  m.fillRect(0, 0, w, h);
  m.restore();
  g.globalAlpha = 0.75;
  g.drawImage(marks, 0, 0, w, h);
  g.globalAlpha = 1;

  for (const f of [...game.fruit, ...game.halves]) {
    g.save();
    g.translate(f.x, f.y);
    g.rotate(f.angle);
    if (f.side) half(f);
    else whole(f);
    g.restore();
  }
  for (const d of drops) {
    d.age += dt;
    d.vy += 900 * dt;
    d.x += d.vx * dt;
    d.y += d.vy * dt;
    circle(g, d.x, d.y, d.r * Math.max(0, 1 - d.age), d.colour);
  }
  drops = drops.filter((d) => d.age < 1);

  // A bright paint trail follows each finger.
  g.lineCap = 'round';
  let colour = 0;
  for (const [id, finger] of fingers) {
    finger.trail = finger.trail.filter((p) => now - p.t < 180);
    for (let i = 1; i < finger.trail.length; i++) {
      const a = finger.trail[i - 1], b = finger.trail[i];
      g.strokeStyle = NEON[colour % NEON.length];
      g.lineWidth = 4 + (i / finger.trail.length) * 20;
      g.beginPath();
      g.moveTo(a.x, a.y);
      g.lineTo(b.x, b.y);
      g.stroke();
    }
    colour += 1;
    if (finger.lifted && !finger.trail.length) fingers.delete(id);
  }

  star(g, w / 2 - 44, 44, 24);
  tag(g, String(game.sliced), w / 2 + 16, 60, 46, '#fff');
  if (game.sliced === 0 && game.fruit.length) tag(g, 'SWIPE!', w / 2, h * 0.16 + 40, Math.min(90, w * 0.18), '#b6ff2e', -0.05);
  if (cheer) {
    cheer.age += dt;
    tag(g, cheer.text, w / 2, h * 0.32, Math.min(100, w * 0.15), '#ffd21f', -0.06);
    if (cheer.age > 1.6) cheer = null;
  }
}

const spot = (e) => {
  const box = canvas.getBoundingClientRect();
  return { x: e.clientX - box.left, y: e.clientY - box.top, t: performance.now() };
};

canvas.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  unlockSound();
  const p = spot(e);
  fingers.set(e.pointerId, { ...p, trail: [p] });
  cut(game.swipe(p.x, p.y, p.x, p.y)); // a tap works too
});
canvas.addEventListener('pointermove', (e) => {
  const finger = fingers.get(e.pointerId);
  if (!finger || finger.lifted) return;
  const p = spot(e);
  cut(game.swipe(finger.x, finger.y, p.x, p.y));
  finger.x = p.x;
  finger.y = p.y;
  finger.trail.push(p);
});
const lift = (e) => {
  unlockSound(); // iPhones and iPads only allow sound once a finger lifts
  const finger = fingers.get(e.pointerId);
  if (finger) finger.lifted = true;
};
canvas.addEventListener('pointerup', lift);
canvas.addEventListener('pointercancel', lift);
// Stop the page scrolling, zooming or popping up menus under small fingers.
for (const type of ['touchstart', 'touchmove']) canvas.addEventListener(type, (e) => e.preventDefault(), { passive: false });
addEventListener('contextmenu', (e) => e.preventDefault());

$('mute').addEventListener('click', () => { unlockSound(); $('mute').classList.toggle('off', toggleMute()); });

resize();
requestAnimationFrame(frame);
