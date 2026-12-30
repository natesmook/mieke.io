import { GROUND, W, sky, meadow, frog, star, cue, progress } from '../art.js';

const AIR = 0.9;

export function starHop(sounds, random = Math.random) {
  const total = 10;
  const results = [];
  let current = null;
  let wait = 0.5;
  let air = 0;
  let time = 0;

  return {
    total,
    results,
    get done() { return results.length === total && air === 0; },
    get need() { return current ? 'jump' : null; },
    update(dt, input) {
      time += dt;
      air = Math.max(0, air - dt);
      if (input.jumped && air === 0) {
        air = AIR;
        sounds.jump();
        if (current) {
          results.push(true);
          current = null;
          wait = 1.2;
          sounds.good();
        }
      }
      if (!current && results.length < total) {
        wait -= dt;
        if (wait <= 0 && air === 0) current = { x: W / 2 + (random() - 0.5) * 120, age: 0 };
      } else if (current) {
        current.age += dt;
        // It waits a long while, then drifts off so the game keeps going.
        if (current.age > 9) { results.push(false); current = null; wait = 1; }
      }
    },
    draw(g) {
      sky(g, '#2b2f77', '#8a7bd1');
      for (let i = 0; i < 40; i++) star(g, (i * 331) % W, (i * 127) % 420 + 80, 4 + (i % 3), '#fff6c2');
      meadow(g);
      const height = Math.sin(Math.PI * (air / AIR)) * 200;
      frog(g, W / 2, GROUND + 30 - height, { air: air > 0 });
      if (current) {
        const drop = Math.min(1, current.age);
        star(g, current.x, 40 + drop * 180 + Math.sin(time * 3) * 8, 62);
        cue(g, 'jump', W / 2 + 330, 300, time);
      }
      progress(g, results, total);
    },
  };
}
