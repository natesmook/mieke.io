// Beat Street: do each move as its sticker reaches the ring, in time with the beat.
import { W, H, NEON, brickWall, grain, circle, box, shape, star, tag, frog, cue } from '../art.js';

const BEAT = 0.68;      // same tempo as the music
const TRAVEL = 3.2;     // seconds a sticker takes to reach the ring
const TOTAL = 24;
const RING = 340;
const MOVES = ['jump', 'squat', 'left', 'right'];
const ARROW = { jump: -Math.PI / 2, squat: Math.PI / 2, left: Math.PI, right: 0 };
const COLOUR = { jump: '#ff7a1a', squat: '#8b4dff', left: '#00c27a', right: '#00c27a' };

export function beatStreet(sounds, random = Math.random) {
  const results = [];
  const notes = [];
  let at = BEAT * 6;
  let previous = null;
  for (let i = 0; i < TOTAL; i++) {
    let move = i < 4 ? MOVES[i] : MOVES[Math.floor(random() * 4) % 4];
    if (move === previous && i % 2) move = MOVES[(MOVES.indexOf(move) + 1) % 4];
    previous = move;
    notes.push({ move, at, hit: null });
    at += BEAT * (i < 12 ? 4 : 3);
  }

  let time = 0;
  let next = 0;
  let air = 0;
  let duck = 0;
  let lane = 0;
  let x = 0;
  let jumpedAt = -9;
  let combo = 0;
  let score = 0;

  return {
    total: TOTAL,
    results,
    get done() { return results.length === TOTAL && time > notes[TOTAL - 1].at + 1.5; },
    get note() { return notes[next] ? { move: notes[next].move, eta: notes[next].at - time } : null; },
    get summary() {
      const n = results.filter(Boolean).length;
      return { stars: n > 19 ? 3 : n > 12 ? 2 : n > 4 ? 1 : 0, line: `${score} points` };
    },
    update(dt, input) {
      time += dt;
      air = Math.max(0, air - dt);
      if (input.jumped) { jumpedAt = time; if (air === 0) air = 0.6; }
      lane = input.lane ?? 0;
      x += (lane - x) * Math.min(1, dt * 12);
      duck += ((input.squatting && air === 0 ? 1 : 0) - duck) * Math.min(1, dt * 14);
      const note = notes[next];
      if (!note || time < note.at - 0.5) return;
      const good = note.move === 'jump' ? jumpedAt > note.at - 0.8
        : note.move === 'squat' ? input.squatting
        : lane === (note.move === 'right' ? 1 : -1);
      if (!good && time < note.at + 0.45) return;
      note.hit = good;
      next += 1;
      results.push(good);
      if (good) { combo += 1; score += 100 * Math.min(4, combo); sounds.good(); }
      else { combo = 0; sounds.miss(); }
    },
    draw(g) {
      const pulse = Math.max(0, 1 - (time % BEAT) / 0.25);
      g.drawImage(brickWall(), 0, 0);
      g.fillStyle = 'rgba(14,8,32,0.55)';
      g.fillRect(0, 0, W, H);
      // Coloured stage lights.
      for (let i = 0; i < 4; i++) {
        const sway = Math.sin(time * 1.3 + i * 1.7) * 220;
        g.globalAlpha = 0.1 + pulse * 0.1;
        shape(g, NEON[(i + Math.floor(time / BEAT)) % NEON.length], [160 + i * 320, -20], [60 + i * 320 + sway, 650], [330 + i * 320 + sway, 650]);
      }
      g.globalAlpha = 1;
      // Dance floor tiles.
      for (let i = 0; i < 10; i++) box(g, i * 128 + 4, 640, 120, 76, 10, (i + Math.floor(time / BEAT)) % 3 === 0 ? NEON[i % NEON.length] : '#2b2740');
      // Speakers that thump.
      for (const sx of [130, 1150]) {
        box(g, sx - 90, 390, 180, 260, 18, '#15131c');
        for (const [cy, r] of [[460, 42], [570, 62]]) {
          circle(g, sx, cy, r + pulse * 9, '#3a3750');
          circle(g, sx, cy, r * 0.45 + pulse * 6, '#ff3d8b');
        }
      }
      tag(g, 'BEAT STREET', W / 2 - 60, 330 - pulse * 6, 88, NEON[Math.floor(time / (BEAT * 4)) % NEON.length], -0.06);

      const height = Math.sin(Math.PI * (air / 0.6)) * 130;
      const bounce = air > 0 || duck > 0.3 ? 0 : pulse * 16;
      frog(g, W / 2 + x * 190, 660 - height - bounce, { duck, air: air > 0, lean: x * 0.18 + (duck < 0.3 ? Math.sin((time / BEAT) * Math.PI) * 0.07 : 0), scale: 1.25 });

      // Track, ring and stickers.
      box(g, 40, 90, 1200, 130, 65, 'rgba(0,0,0,0.6)');
      g.strokeStyle = '#fff';
      g.lineWidth = 9;
      g.beginPath();
      g.arc(RING, 155, 62 + pulse * 7, 0, Math.PI * 2);
      g.stroke();
      for (const n of notes) {
        const left = n.at - time;
        if (left > TRAVEL || left < -0.6 || n.hit) continue;
        const nx = RING + (left / TRAVEL) * 950;
        circle(g, nx, 155, 54, '#fff');
        circle(g, nx, 155, 46, COLOUR[n.move]);
        g.save();
        g.translate(nx, 155);
        g.rotate(ARROW[n.move]);
        shape(g, '#fff', [32, 0], [0, -30], [0, -12], [-30, -12], [-30, 12], [0, 12], [0, 30]);
        g.restore();
      }
      grain(g);
      const note = notes[next];
      if (note && note.at - time < 1.7) cue(g, note.move, 1080, 450, time);
      if (combo > 1) tag(g, `x${Math.min(4, combo)}`, 190, 320, 80, '#ffd21f', -0.15);
      star(g, 160, 48, 24);
      tag(g, String(score), 250, 63, 42, '#fff');
    },
  };
}
