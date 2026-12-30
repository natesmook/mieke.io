import { GROUND, W, sky, meadow, frog, oval, box, circle, cue, progress } from '../art.js';

const FROG_X = 320;
const SPEED = 270;
const AIR = 1.1;

export function puddleDash(sounds, random = Math.random) {
  const total = 10;
  const results = [];
  let obstacle = null;
  let wait = 1;
  let air = 0;
  let duck = 0;
  let scroll = 0;
  let splash = 0;
  let time = 0;
  let last = null;

  return {
    total,
    results,
    get done() { return results.length === total && !obstacle; },
    get need() { return obstacle && !obstacle.judged ? obstacle.move : null; },
    update(dt, input) {
      time += dt;
      scroll += SPEED * dt;
      splash = Math.max(0, splash - dt);
      air = Math.max(0, air - dt);
      if (input.jumped && air === 0) { air = AIR; sounds.jump(); }
      duck += ((input.squatting && air === 0 ? 1 : 0) - duck) * Math.min(1, dt * 12);

      if (!obstacle) {
        wait -= dt;
        if (wait <= 0 && results.length < total) {
          // Never three of the same in a row.
          let move = random() < 0.5 ? 'jump' : 'squat';
          if (last?.move === move && last.repeat) move = move === 'jump' ? 'squat' : 'jump';
          last = { move, repeat: last?.move === move };
          obstacle = { move, x: W + 150, cleared: false, judged: false };
        }
        return;
      }
      obstacle.x -= SPEED * dt;
      const { x, move } = obstacle;
      // Generous windows: early or a bit late both count.
      if (!obstacle.judged) {
        if (move === 'jump' && air > 0 && x > FROG_X - 90 && x < FROG_X + 280) obstacle.cleared = true;
        if (move === 'squat' && input.squatting && x > FROG_X - 90 && x < FROG_X + 160) obstacle.cleared = true;
        if (x < FROG_X - 90) {
          obstacle.judged = true;
          results.push(obstacle.cleared);
          if (obstacle.cleared) sounds.good();
          else { sounds.miss(); splash = 0.6; }
        }
      }
      if (x < -200) { obstacle = null; wait = 1.2; }
    },
    draw(g) {
      sky(g);
      meadow(g, scroll);
      if (obstacle?.move === 'jump') {
        oval(g, obstacle.x, GROUND + 42, 110, 30, '#3f9fe0');
        oval(g, obstacle.x - 25, GROUND + 36, 45, 9, '#a8dcff');
      }
      if (obstacle?.move === 'squat') {
        box(g, obstacle.x - 28, -20, 56, GROUND - 130, 24, '#8a5a33');
        box(g, obstacle.x - 130, GROUND - 180, 260, 46, 23, '#8a5a33');
        for (let i = -2; i <= 2; i++) oval(g, obstacle.x + i * 55, GROUND - 190, 40, 24, '#3f9d45');
      }
      const height = Math.sin(Math.PI * (air / AIR)) * 190;
      frog(g, FROG_X, GROUND + 30 - height, { duck, air: air > 0 });
      if (splash > 0) for (let i = 0; i < 6; i++) circle(g, FROG_X - 90 + i * 36, GROUND - 20 - Math.sin(splash * 5 + i) * 40, 10, '#3f9fe0');
      if (this.need && obstacle.x < W - 80) cue(g, this.need, W / 2 + 160, 210, time);
      progress(g, results, total);
    },
  };
}
