import { GROUND, W, sky, meadow, frog, oval, circle, box, cue, progress } from '../art.js';

const FLIGHT = 6;          // seconds to cross the screen
const HIDE_FOR = 0.8;      // squatting this long while the owl looks counts

export function peekabooOwl(sounds) {
  const total = 6;
  const results = [];
  let owl = null;
  let wait = 1.5;
  let duck = 0;
  let time = 0;

  const owlX = () => W + 150 - (owl.age / FLIGHT) * (W + 300);
  const looking = () => owl && owlX() < 1000 && owlX() > 250;

  return {
    total,
    results,
    get done() { return results.length === total && !owl; },
    get need() { return owl && !owl.judged && owlX() < W - 80 ? 'squat' : null; },
    update(dt, input) {
      time += dt;
      duck += ((input.squatting ? 1 : 0) - duck) * Math.min(1, dt * 12);
      if (!owl) {
        wait -= dt;
        if (wait <= 0 && results.length < total) owl = { age: 0, hidden: 0, judged: false };
        return;
      }
      owl.age += dt;
      if (looking() && input.squatting) owl.hidden += dt;
      if (!owl.judged && owlX() <= 250) {
        owl.judged = true;
        results.push(owl.hidden >= HIDE_FOR);
        if (owl.hidden >= HIDE_FOR) sounds.good();
        else sounds.miss();
      }
      if (owl.age > FLIGHT) { owl = null; wait = 2; }
    },
    draw(g) {
      sky(g, '#ffb38a', '#ffe9c7');
      meadow(g);
      if (owl) {
        const x = owlX();
        const y = 190 + Math.sin(time * 4) * 14;
        const flap = Math.sin(time * 9) * 25;
        oval(g, x - 85, y - flap / 2, 60, 28 + flap / 3, '#8d6748');
        oval(g, x + 85, y - flap / 2, 60, 28 + flap / 3, '#8d6748');
        oval(g, x, y, 75, 85, '#a87b55');
        oval(g, x, y + 30, 45, 45, '#ecd3ae');
        for (const s of [-1, 1]) { circle(g, x + s * 28, y - 25, 28, '#fff'); circle(g, x + s * 28 - 6, y - 22, 12, '#23303a'); }
        box(g, x - 9, y - 2, 18, 24, 9, '#f0a42c');
      }
      frog(g, W / 2, GROUND + 40, { duck });
      // Tall grass to hide in.
      for (let i = -6; i <= 6; i++) oval(g, W / 2 + i * 28, GROUND + 30, 16, 62 + (i % 2) * 14, i % 2 ? '#4d9a3c' : '#62b04c');
      if (this.need) cue(g, 'squat', W / 2 - 340, 330, time);
      progress(g, results, total);
    },
  };
}
