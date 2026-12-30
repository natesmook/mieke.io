// Puddle Dash: a three-lane run toward the horizon, seen from behind the frog.
import { W, H, NEON, circle, oval, box, shape, star, splat, tag, frog, skyline, grain, cue } from '../art.js';

export const HORIZON = 250;
export const FLOOR = 640;       // where the frog runs
export const LANE = 300;        // lane width at the frog
const DEPTH = 8;         // bigger = flatter perspective
const FAR = 37;          // where things appear
const AIR = 0.95;
const TOTAL = 20;
const SKIES = [['#3b1c71', '#ff8f6b'], ['#1a1150', '#e0457b'], ['#070620', '#3a2a8a']];
const TAGS = ['HOP!', 'RIBBIT', 'POW', 'ZOOM', 'FRESH', 'BOOM'];

export const size = (z) => DEPTH / (z + DEPTH);
export const screen = (lane, z) => [W / 2 + lane * LANE * size(z), HORIZON + (FLOOR - HORIZON) * size(z)];

export function puddleDash(sounds, random = Math.random) {
  const results = [];
  const flies = [];
  let obstacle = null;
  let spawned = 0;
  let wait = 1;
  let time = 0;
  let travelled = 0;
  let speed = 10;
  let lane = 0;
  let x = 0;              // drawn position, slides between lanes
  let air = 0;
  let duck = 0;
  let jumpedAt = -9;
  let squatAt = -9;
  let stumble = 0;
  let caught = 0;
  let end = 1.5;

  function spawn() {
    // The first few are only jump and squat; then rocks that need a side step.
    const kinds = spawned < 3 ? ['jump', 'squat'] : ['jump', 'squat', 'step', 'step'];
    const kind = spawned < 2 ? kinds[spawned] : spawned === 3 ? 'step' : kinds[Math.floor(random() * kinds.length)];
    let free = lane;
    if (kind === 'step') {
      const others = [-1, 0, 1].filter((l) => l !== lane);
      free = others[Math.floor(random() * others.length)];
    }
    obstacle = { kind, free, z: FAR, crossed: null, judged: false };
    spawned += 1;
    const trail = kind === 'step' ? free : [-1, 0, 1][Math.floor(random() * 3)];
    for (let i = 0; i < 3; i++) flies.push({ lane: trail, z: FAR + 3 + i * 2.5, high: kind === 'jump' });
  }

  function judge() {
    const { kind, free, crossed } = obstacle;
    const good = kind === 'jump' ? jumpedAt > crossed - 1.1
      : kind === 'squat' ? squatAt > crossed - 0.5
      : lane === free;
    obstacle.judged = true;
    results.push(good);
    if (good) sounds.good();
    else { sounds.miss(); stumble = 0.6; }
  }

  return {
    total: TOTAL,
    treasure: 'fireflies caught',
    results,
    // What a different set of pictures needs in order to draw this run.
    get view() { return { obstacle, flies, time, travelled, lane, x, air, duck, stumble, caught, results, airTime: AIR, total: TOTAL }; },
    get done() { return results.length === TOTAL && !obstacle && end <= 0; },
    // What she should do about the next obstacle, and how many seconds away it is.
    get need() {
      if (!obstacle || obstacle.judged) return null;
      if (obstacle.kind !== 'step') return obstacle.kind;
      return obstacle.free === lane ? null : obstacle.free > lane ? 'right' : 'left';
    },
    get eta() { return obstacle ? obstacle.z / speed : Infinity; },
    get safeLane() { return obstacle?.kind === 'step' ? obstacle.free : lane; },
    get summary() {
      const hit = results.filter(Boolean).length / TOTAL;
      return { stars: hit > 0.8 ? 3 : hit > 0.5 ? 2 : hit > 0.2 ? 1 : 0, line: `${caught} ${this.treasure}` };
    },
    update(dt, input) {
      time += dt;
      speed = (10 + 7 * (results.length / TOTAL)) * (stumble > 0 ? 0.55 : 1);
      travelled += speed * dt;
      stumble = Math.max(0, stumble - dt);
      air = Math.max(0, air - dt);
      lane = input.lane ?? 0;
      x += (lane - x) * Math.min(1, dt * 10);
      if (input.jumped) {
        jumpedAt = time;
        if (air === 0) { air = AIR; sounds.jump(); }
      }
      if (input.squatting) squatAt = time;
      duck += ((input.squatting && air === 0 ? 1 : 0) - duck) * Math.min(1, dt * 14);

      for (const f of flies) {
        f.z -= speed * dt;
        if (!f.got && f.z < 0.6 && f.z > -0.8 && f.lane === lane && (!f.high || air > 0)) {
          f.got = true;
          caught += 1;
          sounds.collect();
        }
      }
      while (flies.length && flies[0].z < -3) flies.shift();

      if (obstacle) {
        obstacle.z -= speed * dt;
        if (obstacle.z <= 0) {
          obstacle.crossed ??= time;
          // A little late still counts.
          if (!obstacle.judged && time - obstacle.crossed >= 0.3) judge();
        }
        if (obstacle.judged && obstacle.z < -3) { obstacle = null; wait = Math.max(0.3, 0.9 - results.length * 0.03); }
      } else if (results.length < TOTAL) {
        wait -= dt;
        if (wait <= 0) spawn();
      } else end -= dt;
    },
    draw(g) {
      const [top, low] = SKIES[Math.min(2, Math.floor((results.length / TOTAL) * 3))];
      const sky = g.createLinearGradient(0, 0, 0, HORIZON);
      sky.addColorStop(0, top);
      sky.addColorStop(1, low);
      g.fillStyle = sky;
      g.fillRect(-40, -40, W + 80, HORIZON + 40);
      circle(g, 1020, 130, 55, '#ffe9a8');
      g.drawImage(skyline(), 0, HORIZON - 258);
      g.fillStyle = '#2c2a35';
      g.fillRect(-40, HORIZON, W + 80, H - HORIZON + 40);

      const quad = (l1, l2, z1, z2, colour) => shape(g, colour, screen(l1, z1), screen(l2, z1), screen(l2, z2), screen(l1, z2));
      quad(-1.6, 1.6, -2, 90, '#45434f');
      for (let z = 4 - (travelled % 4) - 4; z < 60; z += 4) {
        const near = Math.max(-2, z);
        if (z + 2 < near) continue;
        quad(-1.6, 1.6, near, z + 2, '#3f3d49');
        for (const edge of [-0.5, 0.5]) quad(edge - 0.02, edge + 0.02, near, z + 1.6, '#f4f0dc');
        for (const edge of [-1.55, 1.55]) quad(edge - 0.05, edge + 0.05, near, z + 2, '#ffd21f');
      }

      // Graffiti walls down both sides, far ones first.
      const first = Math.floor(travelled / 6);
      for (let i = 9; i >= 0; i--) {
        const z1 = i * 6 - (travelled % 6);
        const z2 = z1 + 5.7;
        const near = Math.max(-2, z1);
        const id = first + i;
        for (const side of [-1, 1]) {
          const n = (id * 2 + (side > 0 ? 1 : 0)) % 12;
          const tall = 270 + (n % 3) * 60;
          const top = (z) => { const [px, py] = screen(side * 1.9, z); return [px, py - tall * size(z)]; };
          const face = [screen(side * 1.9, near), top(near), top(z2), screen(side * 1.9, z2)];
          shape(g, ['#7b443a', '#5e4a6e', '#2f6a70', '#84503f'][n % 4], ...face);
          g.save();
          g.beginPath();
          for (const [px, py] of face) g.lineTo(px, py);
          g.clip();
          const mid = Math.max(0, z1 + 2.8);
          const s = size(mid);
          const [mx, my] = screen(side * 1.9, mid);
          splat(g, mx, my - tall * s * 0.55, 100 * s, NEON[(n + 2) % NEON.length], n * 41 + 3);
          tag(g, TAGS[n % TAGS.length], mx, my - tall * s * 0.4, Math.max(8, 100 * s), NEON[n % NEON.length], -0.12 * side);
          g.strokeStyle = 'rgba(0,0,0,0.3)';
          g.lineWidth = 2;
          for (let row = 1; row < 7; row++) {
            g.beginPath();
            for (const z of [near, z2]) { const [px, py] = screen(side * 1.9, z); g.lineTo(px, py - (tall * size(z) * row) / 7); }
            g.stroke();
          }
          g.restore();
        }
      }

      const drawObstacle = () => {
        const { kind, free, z } = obstacle;
        const s = size(z);
        const [cx, cy] = screen(0, z);
        if (kind === 'jump') {
          oval(g, cx, cy, 500 * s, 46 * s, '#ff3d8b');
          oval(g, cx - 80 * s, cy, 320 * s, 30 * s, '#22e3ff');
          oval(g, cx + 190 * s, cy - 6 * s, 150 * s, 18 * s, '#b6ff2e');
          for (let i = -4; i <= 4; i++) circle(g, cx + i * 130 * s, cy + (i % 2) * 48 * s, 17 * s, '#ff3d8b');
        } else if (kind === 'squat') {
          for (const side of [-1, 1]) box(g, cx + side * 500 * s - 22 * s, cy - 290 * s, 44 * s, 290 * s, 8 * s, '#9aa0ad');
          box(g, cx - 540 * s, cy - 300 * s, 1080 * s, 100 * s, 12 * s, '#ffd21f');
          for (let i = -5; i < 5; i++) shape(g, '#16151c', [cx + i * 108 * s, cy - 200 * s], [cx + (i * 108 + 54) * s, cy - 200 * s], [cx + (i * 108 + 104) * s, cy - 300 * s], [cx + (i * 108 + 50) * s, cy - 300 * s]);
        } else {
          for (const l of [-1, 0, 1]) {
            if (l === free) continue;
            const [rx, ry] = screen(l, z);
            box(g, rx - 135 * s, ry - 190 * s, 270 * s, 190 * s, 14 * s, '#1f8f6a');
            box(g, rx - 150 * s, ry - 220 * s, 300 * s, 42 * s, 14 * s, '#16654b');
            splat(g, rx + 20 * s, ry - 120 * s, 52 * s, NEON[(l + 2) % NEON.length], 11 + l);
            tag(g, 'NO!', rx, ry - 70 * s, Math.max(6, 82 * s), '#fff', -0.1);
          }
          const [fx, fy] = screen(free, z);
          star(g, fx, fy - 130 * s, 60 * s, '#b6ff2e');
        }
      };

      const drawFlies = (behind) => {
        for (let i = flies.length - 1; i >= 0; i--) {
          const f = flies[i];
          if (f.got || f.z < -1.5 || (f.z > 0) !== behind) continue;
          const s = size(f.z);
          const [px, py] = screen(f.lane, f.z);
          const y = py - (f.high ? 250 : 90) * s + Math.sin(time * 8 + i) * 8 * s;
          circle(g, px, y, 34 * s, 'rgba(255,240,120,0.35)');
          circle(g, px, y, 15 * s, '#fff27a');
        }
      };

      drawFlies(true);
      if (obstacle && obstacle.z > 0) drawObstacle();

      // The frog, from behind.
      const fx = W / 2 + x * LANE;
      const height = Math.sin(Math.PI * (air / AIR)) * 200;
      const run = air > 0 || duck > 0.3 ? 0 : Math.sin(travelled * 3);
      oval(g, fx, FLOOR + 6, 85 - height * 0.2, 18, 'rgba(0,0,0,0.2)');
      frog(g, fx + (stumble > 0 ? Math.sin(time * 40) * 10 : 0), FLOOR - height - Math.abs(run) * 14,
        { duck, air: air > 0, back: true, lean: (lane - x) * 0.25 });

      drawFlies(false);
      if (obstacle && obstacle.z <= 0 && obstacle.z > -3) {
        g.globalAlpha = 0.45;
        drawObstacle();
        g.globalAlpha = 1;
      }

      grain(g);
      // How far along, and fireflies caught.
      box(g, W / 2 - 250, 24, 500, 30, 15, 'rgba(255,255,255,0.85)');
      box(g, W / 2 - 244, 29, 20 + 468 * (results.length / TOTAL), 20, 10, '#34c759');
      circle(g, W / 2 + 285, 39, 26, 'rgba(255,200,40,0.4)');
      circle(g, W / 2 + 285, 39, 13, '#ffc21a');
      tag(g, String(caught), W / 2 + 350, 54, 44, '#fff');

      const need = this.need;
      if (need && this.eta < 3) {
        const dx = need === 'left' ? -390 : 390;
        cue(g, need, W / 2 + dx, 200, time);
      }
    },
  };
}
