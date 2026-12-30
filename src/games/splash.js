// Paint Splash: move into the paint balloons to burst them and build a mural.
import { W, H, NEON, brickWall, grain, circle, oval, box, shape, splat, tag, frog, cue } from '../art.js';

const TOTAL = 16;
const XS = { '-1': 300, 0: 640, 1: 980 };
const YS = { high: 205, mid: 410, low: 575 };

export function paintSplash(sounds, random = Math.random) {
  const results = [];
  const splats = [];
  let mural = null;
  let painted = 0;
  let target = null;
  let wait = 0.8;
  let time = 0;
  let air = 0;
  let duck = 0;
  let x = XS[0];
  let lane = 0;
  let level = 'mid';

  function next() {
    const spots = [];
    for (const l of [-1, 0, 1]) for (const h of Object.keys(YS)) {
      // The first few are one move each. Never where she already is.
      if (results.length < 5 && l !== 0 && h !== 'mid') continue;
      if (l !== lane || h !== 'mid') spots.push([l, h]);
    }
    const [l, h] = spots[Math.floor(random() * spots.length) % spots.length];
    target = { lane: l, level: h, age: 0, colour: NEON[results.length % NEON.length] };
  }

  return {
    total: TOTAL,
    results,
    get done() { return results.length === TOTAL && wait <= 0; },
    get target() { return target; },
    get summary() {
      const n = results.filter(Boolean).length;
      return { stars: n > 12 ? 3 : n > 7 ? 2 : n > 2 ? 1 : 0, line: `${n} splats on your wall` };
    },
    update(dt, input) {
      time += dt;
      air = Math.max(0, air - dt);
      if (input.jumped && air === 0) { air = 0.9; sounds.jump(); }
      lane = input.lane ?? 0;
      level = air > 0 ? 'high' : input.squatting ? 'low' : 'mid';
      duck += ((level === 'low' ? 1 : 0) - duck) * Math.min(1, dt * 14);
      x += (XS[lane] - x) * Math.min(1, dt * 10);
      if (!target) {
        wait -= dt;
        if (wait <= 0 && results.length < TOTAL) next();
        return;
      }
      target.age += dt;
      const hit = target.age > 0.4 && target.lane === lane && target.level === level;
      if (!hit && target.age < 8) return;
      if (hit) {
        splats.push({ x: XS[target.lane], y: YS[target.level], colour: target.colour, seed: 7 + splats.length * 53 });
        sounds.splat();
      } else sounds.miss();
      results.push(hit);
      target = null;
      wait = 1;
    },
    draw(g) {
      if (!mural) {
        mural = document.createElement('canvas');
        mural.width = W;
        mural.height = H;
      }
      const paint = mural.getContext('2d');
      while (painted < splats.length) {
        const s = splats[painted++];
        splat(paint, s.x, s.y, 110, s.colour, s.seed);
      }
      g.drawImage(brickWall(), 0, 0);
      g.drawImage(mural, 0, 0);
      g.fillStyle = '#3b3a44';
      g.fillRect(0, 635, W, H - 635);
      g.fillStyle = '#55535f';
      g.fillRect(0, 635, W, 10);

      if (target) {
        const tx = XS[target.lane] + Math.sin(time * 2.5) * 8;
        const ty = YS[target.level] - 30 + Math.sin(time * 4) * 8;
        const r = 62 * Math.min(1, target.age * 3);
        g.strokeStyle = '#fff';
        g.lineWidth = 7;
        g.setLineDash([18, 14]);
        g.beginPath();
        g.arc(tx, ty, r + 22 + Math.sin(time * 8) * 6, 0, Math.PI * 2);
        g.stroke();
        g.setLineDash([]);
        circle(g, tx, ty, r + 7, '#111');
        oval(g, tx, ty, r, r, target.colour);
        oval(g, tx - r * 0.35, ty - r * 0.4, r * 0.2, r * 0.3, 'rgba(255,255,255,0.75)');
        shape(g, target.colour, [tx - 14, ty + r + 16], [tx, ty + r - 4], [tx + 14, ty + r + 16]);
      }

      const height = Math.sin(Math.PI * (air / 0.9)) * 230;
      frog(g, x, 660 - height, { duck, air: air > 0 });
      // Her spray can.
      box(g, x + 74, 660 - height - 110 * (1 - duck * 0.5), 34, 66, 8, target?.colour ?? '#22e3ff');
      box(g, x + 83, 660 - height - 126 * (1 - duck * 0.5), 16, 18, 4, '#ddd');

      grain(g);
      if (target) {
        const cx = target.lane === 1 ? 200 : 1080;
        if (target.lane !== lane) cue(g, target.lane > lane ? 'right' : 'left', cx, 150, time);
        else if (target.level === 'high' && level !== 'high') cue(g, 'jump', cx, 150, time);
        else if (target.level === 'low' && level !== 'low') cue(g, 'squat', cx, 150, time);
      }
      tag(g, `${results.filter(Boolean).length} / ${TOTAL}`, W / 2, 70, 52, '#b6ff2e', -0.04);
    },
  };
}
