import { openCamera } from '../camera.js';
import { createHands } from './hands.js';
import { Controls, toScreen, EDGE } from './controls.js';
import { createWorld, raycast, walk, touchesPlayer, TALL, BRICK, WOOD, SUN, SKY, PINK } from './world.js';
import { createView } from './render.js';
import { paintTile, TILE } from './textures.js';
import { unlockSound, sounds, toggleMute } from '../sound.js';

const $ = (id) => document.getElementById(id);
const video = $('camera');
const hud = $('hud');
const h = hud.getContext('2d');
const testing = new URLSearchParams(location.search).has('test');

// A new world every visit. Nothing is saved.
const world = createWorld(Math.floor(Math.random() * 1e6));
const view = createView($('world'), world);
const player = { ...world.start };
const controls = new Controls();
const keys = new Set();

let mode = 'break';
let material = BRICK;
let hands = null;
let hand = null;
let mouse = null;
let last = null;
let dwell = { tool: null, time: 0 };

// The toolbar: a hammer, then blocks to build with.
const tools = [...document.querySelectorAll('.tool')];
function choose(button) {
  mode = button.dataset.tool === 'break' ? 'break' : 'build';
  if (mode === 'build') material = Number(button.dataset.tool);
  for (const t of tools) t.classList.toggle('chosen', t === button);
}
for (const button of tools) {
  const id = Number(button.dataset.tool);
  if (id) {
    const c = document.createElement('canvas');
    c.width = c.height = TILE;
    paintTile(c.getContext('2d'), id);
    button.append(c);
  }
  button.addEventListener('click', () => choose(button));
}

function act(action, target) {
  if (!target) return;
  if (action === 'break') {
    const [x, y, z] = target.hit;
    if (y === 0) return; // the bottom of the world stays
    const block = world.get(x, y, z);
    world.set(x, y, z, 0);
    view.changed(target.hit);
    view.burst(target.hit, block);
    sounds.splat();
  } else if (target.before && target.before[1] < TALL && !touchesPlayer(player, target.before)) {
    world.set(...target.before, material);
    view.changed(target.before);
    sounds.good();
  }
}

// Resting the hand on a toolbar button picks it: no extra gesture to learn.
function hover(u, v, dt) {
  const screen = hud.getBoundingClientRect();
  const x = screen.left + u * screen.width;
  const y = screen.top + v * screen.height;
  const tool = tools.find((t) => {
    const r = t.getBoundingClientRect();
    return x > r.left - 8 && x < r.right + 8 && y > r.top - 20 && y < r.bottom + 8;
  });
  dwell = tool && tool === dwell.tool ? { tool, time: dwell.time + dt } : { tool, time: 0 };
  if (dwell.time > 0.8) { choose(tool); dwell.time = -99; }
  return tool;
}

function drawHud(input, overTool, closed) {
  const w = (hud.width = hud.clientWidth);
  const t = (hud.height = hud.clientHeight);
  // Arrows on the edges show where to hold the hand to move.
  const arrows = [[w / 2, t * 0.07, 0, input.walk > 0], [w * 0.05, t / 2, -Math.PI / 2, input.turn < 0], [w * 0.95, t / 2, Math.PI / 2, input.turn > 0]];
  for (const [x, y, angle, on] of arrows) {
    h.save();
    h.translate(x, y);
    h.rotate(angle);
    h.globalAlpha = on ? 1 : 0.4;
    h.fillStyle = on ? '#ffd21f' : '#fff';
    h.strokeStyle = '#111';
    h.lineWidth = 5;
    h.beginPath();
    h.moveTo(0, -30); h.lineTo(38, 18); h.lineTo(-38, 18);
    h.closePath();
    h.stroke();
    h.fill();
    h.restore();
  }
  if (!input.present) return;
  const x = input.u * w, y = input.v * t;
  h.font = `${closed ? 54 : 64}px system-ui, sans-serif`;
  h.textAlign = 'center';
  h.textBaseline = 'middle';
  // The hand hangs below the aim dot, so it never hides the block.
  h.fillText(closed ? '✊' : '🖐️', x + 34, y + 54);
  h.fillStyle = '#fff';
  h.strokeStyle = '#111';
  h.lineWidth = 3;
  h.beginPath();
  h.arc(x, y, 9, 0, Math.PI * 2);
  h.fill();
  h.stroke();
  const ring = overTool ? Math.max(0, dwell.time / 0.8) : input.progress;
  if (ring > 0) {
    h.strokeStyle = '#ffd21f';
    h.lineWidth = 10;
    h.beginPath();
    h.arc(x, y, 48, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(1, ring));
    h.stroke();
  }
}

// Her hand as dots on the little camera picture.
function drawHandDots() {
  const c = $('dots');
  c.width = video.videoWidth || 640;
  c.height = video.videoHeight || 480;
  const g = c.getContext('2d');
  g.fillStyle = '#b6ff2e';
  for (const p of hand?.points ?? []) { g.beginPath(); g.arc(p.x * c.width, p.y * c.height, 8, 0, Math.PI * 2); g.fill(); }
}

function tick(now) {
  requestAnimationFrame(tick);
  const dt = last === null ? 0 : Math.min(0.1, (now - last) / 1000);
  last = now;

  const seen = hands?.detect(video, now);
  if (seen !== undefined) { hand = seen; drawHandDots(); }

  // The mouse stands in for a hand, for grown-ups testing.
  const source = hand ? { ...toScreen(hand.x, hand.y), fist: hand.fist } : mouse;
  const overTool = source && !source.fist ? hover(source.u, source.v, dt) : null;
  const input = controls.update(source, dt, mode);
  if (overTool) { input.turn = input.walk = input.progress = 0; input.action = null; }

  const turn = input.turn + (keys.has('ArrowRight') ? 1 : 0) - (keys.has('ArrowLeft') ? 1 : 0);
  const step = input.walk + (keys.has('ArrowUp') ? 1 : 0) - (keys.has('ArrowDown') ? 0.6 : 0);
  player.yaw -= turn * 1.4 * dt;
  walk(world, player, -Math.sin(player.yaw) * step * 3 * dt, -Math.cos(player.yaw) * step * 3 * dt, dt);
  view.place(player);

  const target = input.present && !overTool ? raycast(world, [player.x, player.y + 1.55, player.z], view.ray(input.u, input.v), 24) : null;
  if (input.action) act(input.action, target);
  const building = mode === 'build' && target?.before;
  view.draw(dt, building ? null : target?.hit, building ? { cell: target.before, block: material } : null);
  drawHud(input, overTool, Boolean(source?.fist));

  if (testing) $('status').textContent = hand ? `hand seen · ${hand.gesture}` : 'no hand';
}

$('play').addEventListener('click', async () => {
  unlockSound();
  $('play').disabled = true;
  $('start-note').textContent = 'Starting the camera…';
  try {
    await openCamera(video);
    hands = await createHands();
  } catch (err) {
    console.error(err);
    $('keys-note').hidden = false;
    $('preview').hidden = true;
  }
  $('start').hidden = true;
});

$('mute').addEventListener('click', () => $('mute').classList.toggle('off', toggleMute()));

const screenSpot = (e) => {
  const r = hud.getBoundingClientRect();
  return { u: (e.clientX - r.left) / r.width, v: (e.clientY - r.top) / r.height, fist: e.buttons === 1 };
};
for (const type of ['pointermove', 'pointerdown', 'pointerup']) hud.addEventListener(type, (e) => { mouse = screenSpot(e); });
hud.addEventListener('pointerleave', () => { mouse = null; });
addEventListener('keydown', (e) => {
  if (e.key === 'Escape') location.href = 'index.html';
  if (e.key.startsWith('Arrow')) { keys.add(e.key); e.preventDefault(); }
});
addEventListener('keyup', (e) => keys.delete(e.key));

$('status').hidden = !testing;
requestAnimationFrame(tick);
