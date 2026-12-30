// Space Cruise: fly the ship. Lean or step to steer, squat to dive, jump to soar.
import { W, H, NEON, grain, seeded, circle, oval, box, shape, star, tag, frog, cue } from '../art.js';

const LENGTH = 80;       // seconds of flying
const DEPTH = 7;
const FAR = 44;
const SPREAD_X = 430;
const SPREAD_Y = 230;

export function spaceCruise(sounds, random = Math.random) {
  const results = [];
  const things = [];
  const rnd = seeded(91);
  const dust = Array.from({ length: 130 }, () => ({ x: (rnd() - 0.5) * 9, y: (rnd() - 0.5) * 7, z: rnd() * FAR }));
  let time = 0;
  let travelled = 0;
  let wait = 1.5;
  let x = 0;
  let y = 0;
  let soar = 0;
  let shake = 0;
  let got = 0;
  let spawned = 0;
  let total = 0;
  let last = [0, 0];

  const project = (px, py, z) => {
    const s = DEPTH / (z + DEPTH);
    return [W / 2 + px * SPREAD_X * s, 370 + py * SPREAD_Y * s, s];
  };
  const pick = () => Math.floor(random() * 3) % 3 - 1;

  function spawn() {
    let spot = [pick(), pick()];
    if (spot[0] === last[0] && spot[1] === last[1]) spot = [(spot[0] + 2) % 3 - 1, spot[1]];
    last = spot;
    for (let i = 0; i < 4; i++) things.push({ kind: 'gem', x: spot[0], y: spot[1], z: FAR + i * 2.2 });
    total += 4;
    spawned += 1;
    // A space rock somewhere else, once she has had a go.
    if (spawned > 2) {
      let rx = pick();
      if (rx === spot[0]) rx = (rx + 2) % 3 - 1;
      things.push({ kind: 'rock', x: rx, y: pick(), z: FAR + 3 });
    }
  }

  return {
    total,
    results,
    get done() { return time >= LENGTH; },
    // Where the next crystal is.
    get want() {
      const gem = things.find((t) => t.kind === 'gem' && t.z > 0);
      return gem ? { x: gem.x, y: gem.y, z: gem.z } : null;
    },
    get summary() {
      const share = total ? got / total : 0;
      return { stars: share > 0.6 ? 3 : share > 0.3 ? 2 : share > 0.08 ? 1 : 0, line: `${got} space crystals` };
    },
    update(dt, input) {
      time += dt;
      const speed = 11 + 5 * (time / LENGTH) + (soar > 0 ? 3 : 0);
      travelled += speed * dt;
      shake = Math.max(0, shake - dt);
      soar = Math.max(0, soar - dt);
      if (input.jumped) { soar = 1.8; sounds.boost(); }
      const toX = Math.max(-1, Math.min(1, (input.side ?? 0) / 0.6));
      const toY = input.squatting ? 1 : soar > 0 ? -1 : 0;
      x += (toX - x) * Math.min(1, dt * 5);
      y += (toY - y) * Math.min(1, dt * 5);

      wait -= dt;
      if (wait <= 0 && time < LENGTH - 6) { spawn(); wait = 3.2; }
      for (const d of dust) {
        d.z -= speed * dt * 1.4;
        if (d.z < 0) d.z += FAR;
      }
      for (const t of things) {
        t.z -= speed * dt;
        if (t.used || t.z > 0.5) continue;
        t.used = true;
        const close = Math.abs(t.x - x) < 0.6 && Math.abs(t.y - y) < 0.65;
        if (!close) continue;
        if (t.kind === 'gem') {
          t.gone = true;
          got += 1;
          sounds.collect();
          if (got % 8 === 0) results.push(true); // confetti every 8
        } else {
          shake = 0.6;
          results.push(false);
          sounds.miss();
        }
      }
      while (things.length && things[0].z < -4) things.shift();
    },
    draw(g) {
      const sky = g.createLinearGradient(0, 0, W, H);
      sky.addColorStop(0, '#0b0724');
      sky.addColorStop(1, '#2a0f4a');
      g.fillStyle = sky;
      g.fillRect(-40, -40, W + 80, H + 80);
      // Spray-paint nebulae.
      for (const [i, [nx, ny]] of [[260, 200], [950, 520], [1100, 120]].entries()) {
        const glow = g.createRadialGradient(nx - x * 30, ny, 0, nx - x * 30, ny, 340);
        glow.addColorStop(0, ['#ff3d8b55', '#22e3ff44', '#b6ff2e33'][i]);
        glow.addColorStop(1, '#0000');
        g.fillStyle = glow;
        g.fillRect(0, 0, W, H);
      }
      // Planets drift by as you travel.
      for (let i = 0; i < 4; i++) {
        const t = ((travelled / 170 + i * 0.27) % 1);
        const side = i % 2 ? 1 : -1;
        const px = W / 2 + side * (90 + t * t * 900) - x * 60;
        const py = 300 + (i - 1.5) * 90 * (0.4 + t) - y * 30;
        const r = 14 + t * t * 190;
        circle(g, px, py, r, ['#ff7a1a', '#22b8d6', '#a96bff', '#e0457b'][i]);
        oval(g, px - r * 0.25, py - r * 0.3, r * 0.45, r * 0.25, 'rgba(255,255,255,0.22)');
        circle(g, px + r * 0.35, py + r * 0.3, r * 0.2, 'rgba(0,0,0,0.2)');
        if (i % 2 === 0) {
          g.strokeStyle = '#ffd21f';
          g.lineWidth = r * 0.12;
          g.beginPath();
          g.ellipse(px, py, r * 1.6, r * 0.4, -0.3, -0.2, Math.PI + 0.2);
          g.stroke();
        }
      }
      // Warp streaks.
      g.lineCap = 'round';
      for (const d of dust) {
        const [ax, ay, s] = project(d.x - x * 0.4, d.y - y * 0.4, d.z);
        const [bx, by] = project(d.x - x * 0.4, d.y - y * 0.4, d.z + 1.2);
        g.strokeStyle = '#dfe8ff';
        g.lineWidth = 0.5 + s * 3;
        g.beginPath();
        g.moveTo(ax, ay);
        g.lineTo(bx, by);
        g.stroke();
      }
      for (let i = things.length - 1; i >= 0; i--) {
        const t = things[i];
        if (t.gone || t.z < -3) continue;
        const [px, py, s] = project(t.x, t.y, t.z);
        if (t.kind === 'gem') {
          const r = 62 * s;
          const w = Math.abs(Math.cos(time * 4 + i)) * 0.5 + 0.35;
          circle(g, px, py, r * 1.5, 'rgba(34,227,255,0.2)');
          shape(g, '#22e3ff', [px, py - r], [px + r * w, py], [px, py + r], [px - r * w, py]);
          shape(g, '#d7fbff', [px, py - r], [px + r * w * 0.4, py], [px, py + r * 0.2]);
        } else {
          const r = 120 * s;
          const spin = time * 1.5 + i;
          const edge = [];
          for (let k = 0; k < 9; k++) {
            const a = spin + (k / 9) * Math.PI * 2;
            const d = r * (k % 2 ? 0.78 : 1);
            edge.push([px + Math.cos(a) * d, py + Math.sin(a) * d]);
          }
          shape(g, '#8d7a72', ...edge);
          circle(g, px + Math.cos(spin) * r * 0.35, py + Math.sin(spin) * r * 0.35, r * 0.2, '#63534d');
        }
      }

      // The ship, with the frog in the cockpit.
      const [sx, sy] = project(x, y, 0);
      const bob = Math.sin(time * 5) * 6;
      g.save();
      g.translate(sx + (shake > 0 ? Math.sin(time * 50) * 14 : 0), sy + bob);
      const want = this.want;
      g.rotate(want ? Math.max(-0.2, Math.min(0.2, (x - want.x) * -0.05)) : 0);
      for (const s of [-1, 1]) {
        const flame = 34 + Math.sin(time * 30 + s) * 10 + (soar > 0 ? 45 : 0);
        shape(g, '#ff7a1a', [s * 70 - 20, 50], [s * 70, 50 + flame], [s * 70 + 20, 50]);
        shape(g, '#ffd21f', [s * 70 - 10, 50], [s * 70, 50 + flame * 0.6], [s * 70 + 10, 50]);
        shape(g, '#ff3d8b', [s * 50, -5], [s * 170, 55], [s * 55, 45]);
      }
      frog(g, 0, 22, { back: true, scale: 0.55 });
      oval(g, 0, 28, 112, 40, '#111');
      oval(g, 0, 24, 106, 36, '#e9ecf5');
      box(g, -70, 24, 140, 10, 5, '#22e3ff');
      star(g, -48, 40, 12);
      star(g, 48, 40, 12);
      g.restore();

      grain(g);
      box(g, W / 2 - 250, 26, 500, 24, 12, 'rgba(255,255,255,0.25)');
      box(g, W / 2 - 246, 30, 16 + 476 * Math.min(1, time / LENGTH), 16, 8, '#b6ff2e');
      tag(g, `◆ ${got}`, W / 2 + 370, 58, 46, NEON[1]);
      // Teach the controls for the first few seconds, then only hint.
      if (time < 4) tag(g, 'STEP TO STEER', W / 2, 160, 70, '#ffd21f', -0.03);
      if (want && want.z < 30) {
        const move = Math.abs(want.x - x) > 0.6 ? (want.x > x ? 'right' : 'left') : want.y - y > 0.65 ? 'squat' : y - want.y > 0.65 ? null : want.y < y - 0.65 ? 'jump' : null;
        if (move) cue(g, move, move === 'left' ? 180 : 1100, 180, time);
      }
    },
  };
}
