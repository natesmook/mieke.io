import { H, W, GROUND, sky, meadow, frog, box, circle, oval, star, cue, progress } from '../art.js';

const FUEL_SECONDS = 1.2;
const FLY = 2.5;

export function rocketFrog(sounds) {
  const total = 5;
  const results = [];
  let fuel = 0;
  let flying = 0;
  let duck = 0;
  let time = 0;

  return {
    total,
    results,
    get done() { return results.length === total && flying === 0; },
    get need() {
      if (flying > 0 || results.length === total) return null;
      return fuel >= 1 ? 'jump' : 'squat';
    },
    update(dt, input) {
      time += dt;
      duck += ((input.squatting ? 1 : 0) - duck) * Math.min(1, dt * 12);
      if (flying > 0) {
        flying = Math.max(0, flying - dt);
        if (flying === 0) fuel = 0;
        return;
      }
      if (results.length === total) return;
      if (fuel < 1 && input.squatting) {
        fuel = Math.min(1, fuel + dt / FUEL_SECONDS);
        if (fuel === 1) sounds.good();
      } else if (fuel >= 1 && input.jumped) {
        flying = FLY;
        results.push(true);
        sounds.launch();
      }
    },
    draw(g) {
      sky(g, '#1d2257', '#7fa8e8');
      for (let i = 0; i < 30; i++) star(g, (i * 367) % W, (i * 149) % 380 + 80, 5, '#fff6c2');
      meadow(g);
      const up = flying > 0 ? ((FLY - flying) / FLY) ** 2 * (H + 200) : 0;
      const x = W / 2;
      const y = GROUND + 20 - up;
      if (flying > 0) for (let i = 0; i < 5; i++) circle(g, x + Math.sin(time * 20 + i * 2) * 18, y + 30 + i * 26, 30 - i * 5, i % 2 ? '#ffd23f' : '#ff7a2f');
      for (const s of [-1, 1]) box(g, x + s * 70 - 22, y - 80, 44, 90, 18, '#e5484d');
      box(g, x - 62, y - 250, 124, 260, 62, '#f4f6fa');
      oval(g, x, y - 242, 40, 22, '#e5484d');
      circle(g, x, y - 150, 44, '#4a7bd0');
      circle(g, x, y - 150, 34, '#bfe3ff');
      g.save();
      g.translate(x, y - 126);
      g.scale(0.34, 0.34);
      frog(g, 0, 0);
      g.restore();
      // Fuel gauge
      box(g, x + 140, GROUND - 260, 60, 260, 30, '#fff');
      if (fuel > 0) box(g, x + 148, GROUND - 8 - 244 * fuel, 44, 244 * fuel, 20, fuel >= 1 ? '#3ecf6a' : '#ff9f2f');
      frog(g, x - 280, GROUND + 40, { duck });
      if (this.need) cue(g, this.need, x + 390, 300, time);
      progress(g, results, total);
    },
  };
}
