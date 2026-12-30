// Shark Escape: the same three-lane rules as Puddle Dash, under the sea.
import { W, H, NEON, circle, oval, box, shape, splat, tag, frog, grain, cue } from '../art.js';
import { puddleDash, HORIZON, FLOOR, LANE, size, screen } from './puddle.js';

export function sharkEscape(sounds, random = Math.random) {
  const run = puddleDash(sounds, random);
  run.treasure = 'pearls found';
  run.draw = (g) => draw(g, run);
  return run;
}

// A cartoon shark coming toward you. (x, y) is its middle.
function sharkFront(g, x, y, s, time) {
  const chomp = 22 + Math.sin(time * 9) * 12;
  shape(g, '#6f879c', [x - 20 * s, y - 70 * s], [x + 25 * s, y - 185 * s], [x + 40 * s, y - 60 * s]);
  for (const side of [-1, 1]) shape(g, '#6f879c', [x + side * 80 * s, y], [x + side * 185 * s, y + 55 * s], [x + side * 70 * s, y + 55 * s]);
  oval(g, x, y, 120 * s, 100 * s, '#8fa3b5');
  oval(g, x, y + 38 * s, 88 * s, 58 * s, '#e8eef3');
  oval(g, x, y + 34 * s, 72 * s, chomp * s, '#3a1020');
  for (let i = -3; i <= 2; i++) shape(g, '#fff', [x + i * 22 * s, y + (34 - chomp * 0.8) * s], [x + (i + 1) * 22 * s, y + (34 - chomp * 0.8) * s], [x + (i + 0.5) * 22 * s, y + (54 - chomp * 0.8) * s]);
  for (const side of [-1, 1]) {
    circle(g, x + side * 62 * s, y - 36 * s, 22 * s, '#fff');
    circle(g, x + side * 58 * s, y - 33 * s, 11 * s, '#111');
    shape(g, '#4c6275', [x + side * 92 * s, y - 72 * s], [x + side * 34 * s, y - 52 * s], [x + side * 40 * s, y - 66 * s]);
  }
}

// A long shark swimming across, to dive under.
function sharkSide(g, x, y, s, time) {
  const wag = Math.sin(time * 7) * 30 * s;
  shape(g, '#6f879c', [x + 400 * s, y], [x + 580 * s, y - 100 * s + wag], [x + 540 * s, y + wag], [x + 570 * s, y + 70 * s + wag]);
  shape(g, '#6f879c', [x - 60 * s, y - 60 * s], [x + 60 * s, y - 180 * s], [x + 100 * s, y - 60 * s]);
  oval(g, x, y, 450 * s, 85 * s, '#8fa3b5');
  oval(g, x - 40 * s, y + 30 * s, 370 * s, 45 * s, '#e8eef3');
  shape(g, '#6f879c', [x - 80 * s, y + 30 * s], [x + 40 * s, y + 130 * s], [x + 60 * s, y + 30 * s]);
  circle(g, x - 320 * s, y - 20 * s, 24 * s, '#fff');
  circle(g, x - 326 * s, y - 18 * s, 12 * s, '#111');
  shape(g, '#3a1020', [x - 440 * s, y + 10 * s], [x - 260 * s, y + 30 * s], [x - 400 * s, y + 55 * s]);
  for (let i = 0; i < 6; i++) shape(g, '#fff', [x + (-425 + i * 27) * s, y + (13 + i * 3) * s], [x + (-398 + i * 27) * s, y + (16 + i * 3) * s], [x + (-412 + i * 27) * s, y + (32 + i * 3) * s]);
}

function draw(g, run) {
  const { obstacle, flies, time, travelled, lane, x, air, airTime, duck, stumble, caught, results, total } = run.view;

  const water = g.createLinearGradient(0, 0, 0, H);
  const deep = results.length / total;
  water.addColorStop(0, deep < 0.66 ? '#3fd0e8' : '#1c5f9e');
  water.addColorStop(0.45, deep < 0.33 ? '#1478b8' : '#0d4d86');
  water.addColorStop(1, '#062a4d');
  g.fillStyle = water;
  g.fillRect(-40, -40, W + 80, H + 80);
  // Sun rays.
  g.globalAlpha = 0.1;
  for (let i = 0; i < 6; i++) {
    const sway = Math.sin(time * 0.7 + i) * 90;
    shape(g, '#fff', [150 + i * 200, -40], [200 + i * 200, -40], [120 + i * 220 + sway, 560], [i * 220 - 20 + sway, 560]);
  }
  g.globalAlpha = 1;
  // Little fish far away.
  for (let i = 0; i < 9; i++) {
    const fx = ((i * 190 + time * (30 + i * 4)) % (W + 200)) - 100;
    const fy = 90 + (i * 67) % 150;
    oval(g, fx, fy, 16, 9, NEON[i % NEON.length]);
    shape(g, NEON[i % NEON.length], [fx - 12, fy], [fx - 28, fy - 10], [fx - 28, fy + 10]);
  }

  // Sandy sea bed with ripples rushing past.
  const quad = (l1, l2, z1, z2, colour) => shape(g, colour, screen(l1, z1), screen(l2, z1), screen(l2, z2), screen(l1, z2));
  shape(g, '#0b4a63', [-40, HORIZON + 40], [W + 40, HORIZON + 40], [W + 40, H + 40], [-40, H + 40]);
  quad(-1.6, 1.6, -2, 80, '#c9a86a');
  for (let z = 4 - (travelled % 4) - 4; z < 50; z += 4) {
    const near = Math.max(-2, z);
    if (z + 2 < near) continue;
    quad(-1.6, 1.6, near, z + 2, '#bd9b5e');
  }

  // Seaweed, coral and sunken painted stones down both sides.
  const first = Math.floor(travelled / 5);
  for (let i = 10; i >= 0; i--) {
    const z = i * 5 - (travelled % 5);
    if (z < -1) continue;
    const id = first + i;
    const s = size(z);
    for (const side of [-1, 1]) {
      const n = (id * 3 + side + 30) % 6;
      const [px, py] = screen(side * (2.2 + (n % 3) * 0.3), z);
      if (n === 0) {
        box(g, px - 90 * s, py - 170 * s, 180 * s, 170 * s, 30 * s, '#4a5b6d');
        splat(g, px, py - 110 * s, 48 * s, NEON[id % NEON.length], id % 90 + 5);
        tag(g, 'SWIM!', px, py - 70 * s, Math.max(6, 60 * s), '#fff', -0.12 * side);
      } else if (n % 2) {
        g.strokeStyle = n === 1 ? '#2fbf71' : '#1f8f5a';
        g.lineWidth = 26 * s;
        g.lineCap = 'round';
        for (const k of [-1, 1]) {
          const sway = Math.sin(time * 2 + id + k) * 45 * s;
          g.beginPath();
          g.moveTo(px + k * 30 * s, py);
          g.quadraticCurveTo(px + k * 30 * s - sway, py - 140 * s, px + k * 30 * s + sway, py - (240 + k * 40) * s);
          g.stroke();
        }
      } else {
        const colour = n === 2 ? '#ff5d8f' : '#ff9f43';
        for (const [dx, dy, r] of [[0, -70, 60], [-55, -40, 45], [55, -45, 48]]) circle(g, px + dx * s, py + dy * s, r * s, colour);
      }
    }
  }

  const drawObstacle = () => {
    const { kind, free, z } = obstacle;
    const s = size(z);
    const [cx, cy] = screen(0, z);
    if (kind === 'jump') {
      // A coral reef right across: swim over it.
      for (let i = -9; i <= 9; i++) circle(g, cx + i * 52 * s, cy - (35 + (i & 1) * 40) * s, 48 * s, i % 3 ? '#ff5d8f' : '#ff9f43');
      for (let i = -9; i <= 9; i += 2) circle(g, cx + i * 52 * s, cy - 85 * s, 14 * s, '#ffe08a');
    } else if (kind === 'squat') {
      sharkSide(g, cx, cy - 250 * s, s, time);
    } else {
      for (const l of [-1, 0, 1]) {
        if (l === free) continue;
        const [sx, sy] = screen(l, z);
        sharkFront(g, sx, sy - 120 * s, s, time + l);
      }
    }
  };

  const drawPearls = (ahead) => {
    for (let i = flies.length - 1; i >= 0; i--) {
      const f = flies[i];
      if (f.got || f.z < -1.5 || (f.z > 0) !== ahead) continue;
      const s = size(f.z);
      const [px, py] = screen(f.lane, f.z);
      const y = py - (f.high ? 260 : 110) * s + Math.sin(time * 5 + i) * 10 * s;
      circle(g, px, y, 40 * s, 'rgba(255,200,240,0.3)');
      circle(g, px, y, 22 * s, '#fdf1ff');
      circle(g, px - 7 * s, y - 7 * s, 7 * s, '#fff');
    }
  };

  drawPearls(true);
  if (obstacle && obstacle.z > 0) drawObstacle();

  // Our swimming frog, seen from behind, with a snorkel and flippers.
  const fx = W / 2 + x * LANE + (stumble > 0 ? Math.sin(time * 40) * 10 : 0);
  const rise = Math.sin(Math.PI * (air / airTime)) * 220;
  const fy = FLOOR - 35 - rise + duck * 80 + Math.sin(time * 3) * 8;
  oval(g, fx, FLOOR + 30, 80 - rise * 0.2, 16, 'rgba(0,0,0,0.2)');
  for (const side of [-1, 1]) {
    const kick = Math.sin(time * 11 + side) * 16;
    shape(g, '#ff7a1a', [fx + side * 30, fy - 12], [fx + side * 90, fy + 40 + kick], [fx + side * 30, fy + 48 + kick]);
  }
  frog(g, fx, fy, { back: true, lean: (lane - x) * 0.3, duck: duck * 0.6 });
  box(g, fx + 52, fy - 205 + duck * 45, 14, 80, 7, '#ffd21f');
  box(g, fx + 40, fy - 210 + duck * 45, 26, 16, 8, '#ffd21f');
  // Bubbles trail upward.
  g.strokeStyle = 'rgba(255,255,255,0.7)';
  g.lineWidth = 3;
  for (let i = 0; i < 7; i++) {
    const t = (time * 0.9 + i / 7) % 1;
    g.beginPath();
    g.arc(fx + 60 + Math.sin(t * 9 + i) * 22, fy - 200 - t * 260, 4 + t * 11, 0, Math.PI * 2);
    g.stroke();
  }

  drawPearls(false);
  if (obstacle && obstacle.z <= 0 && obstacle.z > -3) {
    g.globalAlpha = 0.4;
    drawObstacle();
    g.globalAlpha = 1;
  }
  // A bump lets the shark behind catch up for a moment: swim away!
  if (stumble > 0) {
    const close = Math.sin((stumble / 0.6) * Math.PI);
    sharkFront(g, fx, H + 190 - close * 200, 1.3, time);
    tag(g, 'SWIM AWAY!', W / 2, 250, 90, '#ffd21f', -0.05);
  }

  grain(g);
  box(g, W / 2 - 250, 24, 500, 30, 15, 'rgba(255,255,255,0.85)');
  box(g, W / 2 - 244, 29, 20 + 468 * (results.length / total), 20, 10, '#22b8d6');
  circle(g, W / 2 + 285, 39, 22, '#fdf1ff');
  circle(g, W / 2 + 278, 32, 7, '#fff');
  tag(g, String(caught), W / 2 + 350, 54, 44, '#fff');

  const need = run.need;
  if (need && run.eta < 3) cue(g, need, W / 2 + (need === 'left' ? -390 : 390), 180, time);
}
