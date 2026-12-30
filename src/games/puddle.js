// Puddle Dash: a three-lane run toward the horizon, seen from behind the frog.
import { W, H, circle, oval, box, star, cue } from '../art.js';

const HORIZON = 250;
const FLOOR = 640;       // where the frog runs
const LANE = 300;        // lane width at the frog
const DEPTH = 8;         // bigger = flatter perspective
const FAR = 37;          // where things appear
const AIR = 0.95;
const TOTAL = 20;
const SKIES = [['#6cc6ff', '#e6f7ff'], ['#ff8f6b', '#ffe3a3'], ['#1b1f55', '#6a5acd']];

const size = (z) => DEPTH / (z + DEPTH);
const screen = (lane, z) => [W / 2 + lane * LANE * size(z), HORIZON + (FLOOR - HORIZON) * size(z)];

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
    results,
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
      return { stars: hit > 0.8 ? 3 : hit > 0.5 ? 2 : hit > 0.2 ? 1 : 0, line: `${caught} fireflies caught` };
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
      circle(g, 1020, 130, 55, '#fff3b0');
      for (let i = 0; i < 6; i++) oval(g, i * 260, HORIZON + 6, 190, 70 + (i % 3) * 25, '#86c96f');
      g.fillStyle = '#62b04c';
      g.fillRect(-40, HORIZON, W + 80, H - HORIZON + 40);

      // The path, with stripes rushing toward you.
      const quad = (l1, l2, z1, z2, colour) => {
        g.fillStyle = colour;
        g.beginPath();
        g.moveTo(...screen(l1, z1));
        g.lineTo(...screen(l2, z1));
        g.lineTo(...screen(l2, z2));
        g.lineTo(...screen(l1, z2));
        g.fill();
      };
      quad(-1.6, 1.6, -2, 90, '#dcb783');
      for (let z = 4 - (travelled % 4) - 4; z < 60; z += 4) {
        const near = Math.max(-2, z);
        if (z + 2 < near) continue;
        quad(-1.6, 1.6, near, z + 2, '#d3ab74');
        for (const edge of [-0.5, 0.5]) quad(edge - 0.02, edge + 0.02, near, z + 1.6, '#fff4d6');
      }

      // Trees and mushrooms beside the path, far ones first.
      for (let i = 11; i >= 0; i--) {
        const z = i * 5 - (travelled % 5);
        if (z < -1) continue;
        const id = Math.floor(travelled / 5) + i;
        const s = size(z);
        for (const side of [-1, 1]) {
          const [px, py] = screen(side * (2.3 + ((id * 7 + side + 7) % 3) * 0.4), z);
          if ((id + side + 1) % 4 === 0) {
            box(g, px - 14 * s, py - 70 * s, 28 * s, 70 * s, 10 * s, '#f3e6cf');
            oval(g, px, py - 75 * s, 70 * s, 42 * s, '#e5484d');
          } else {
            box(g, px - 22 * s, py - 170 * s, 44 * s, 170 * s, 14 * s, '#8a5a33');
            circle(g, px, py - 230 * s, 110 * s, id % 2 ? '#3f9d45' : '#4fae50');
          }
        }
      }

      const drawObstacle = () => {
        const { kind, free, z } = obstacle;
        const s = size(z);
        const [cx, cy] = screen(0, z);
        if (kind === 'jump') {
          oval(g, cx, cy, 500 * s, 46 * s, '#2f8fd8');
          oval(g, cx - 120 * s, cy - 8 * s, 190 * s, 12 * s, '#a8dcff');
        } else if (kind === 'squat') {
          for (const side of [-1, 1]) box(g, cx + side * 500 * s - 30 * s, cy - 290 * s, 60 * s, 290 * s, 20 * s, '#6e4526');
          box(g, cx - 540 * s, cy - 290 * s, 1080 * s, 80 * s, 36 * s, '#8a5a33');
          for (let i = -5; i <= 5; i++) oval(g, cx + i * 95 * s, cy - 296 * s, 65 * s, 38 * s, '#3f9d45');
        } else {
          for (const l of [-1, 0, 1]) {
            if (l === free) continue;
            const [rx, ry] = screen(l, z);
            oval(g, rx, ry - 90 * s, 125 * s, 115 * s, '#7d8792');
            oval(g, rx - 35 * s, ry - 135 * s, 50 * s, 32 * s, '#a7b0ba');
          }
          const [fx, fy] = screen(free, z);
          star(g, fx, fy - 130 * s, 60 * s, '#7bea5b');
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
      g.save();
      g.translate(fx + (stumble > 0 ? Math.sin(time * 40) * 10 : 0), FLOOR - height - Math.abs(run) * 14);
      g.rotate((lane - x) * 0.25);
      g.scale(1 + duck * 0.35, 1 - duck * 0.5);
      oval(g, -52, -8 - Math.max(0, run) * 26, 30, 18, '#2f8f46');
      oval(g, 52, -8 - Math.max(0, -run) * 26, 30, 18, '#2f8f46');
      oval(g, 0, -76, 72, 70, '#4cc26a');
      for (const side of [-1, 1]) circle(g, side * 40, -142, 28, '#4cc26a');
      box(g, -38, -108, 76, 70, 22, '#ff6b5e');
      box(g, -24, -80, 48, 28, 12, '#ffd23f');
      g.restore();

      drawFlies(false);
      if (obstacle && obstacle.z <= 0 && obstacle.z > -3) {
        g.globalAlpha = 0.45;
        drawObstacle();
        g.globalAlpha = 1;
      }

      // How far along, and fireflies caught.
      box(g, W / 2 - 250, 24, 500, 30, 15, 'rgba(255,255,255,0.85)');
      box(g, W / 2 - 244, 29, 20 + 468 * (results.length / TOTAL), 20, 10, '#34c759');
      circle(g, W / 2 + 285, 39, 26, 'rgba(255,200,40,0.4)');
      circle(g, W / 2 + 285, 39, 13, '#ffc21a');
      g.fillStyle = '#23303a';
      g.font = 'bold 36px system-ui, sans-serif';
      g.textAlign = 'left';
      g.fillText(String(caught), W / 2 + 318, 52);

      const need = this.need;
      if (need && this.eta < 3) {
        if (need === 'jump' || need === 'squat') cue(g, need, W / 2 + 390, 200, time);
        else side(g, need === 'right' ? 1 : -1, W / 2 + (need === 'right' ? 390 : -390), 200, time);
      }
    },
  };
}

function side(g, dir, x, y, time) {
  const bob = Math.sin(time * 9) * 10 * dir;
  box(g, x - 110, y - 75, 220, 150, 40, '#1fa95b');
  g.fillStyle = '#fff';
  g.beginPath();
  const cx = x + bob;
  const cy = y - 22;
  g.moveTo(cx + 50 * dir, cy);
  for (const [dx, dy] of [[4, -42], [4, -16], [-42, -16], [-42, 16], [4, 16], [4, 42]]) g.lineTo(cx + dx * dir, cy + dy);
  g.fill();
  g.font = 'bold 40px system-ui, sans-serif';
  g.textAlign = 'center';
  g.fillText('STEP', x, y + 60);
}
