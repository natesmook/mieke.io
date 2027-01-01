// Juice Swipe's rules, with no drawing, so they can be tested on their own.
export const KINDS = [
  { name: 'melon', skin: '#2fae4e', flesh: '#ff5d73', juice: '#ff3d6b' },
  { name: 'orange', skin: '#ff9a1f', flesh: '#ffc457', juice: '#ff9a1f' },
  { name: 'kiwi', skin: '#8a6236', flesh: '#a6e04a', juice: '#8fd62b' },
  { name: 'plum', skin: '#7a3fb0', flesh: '#ffd27a', juice: '#a96bff' },
  { name: 'berry', skin: '#f0324b', flesh: '#ffb0b8', juice: '#f0324b' },
  { name: 'lemon', skin: '#ffd91f', flesh: '#fff3a1', juice: '#ffd21f' },
];

const MOST = 3;          // never more than this many whole fruit at once
const REACH = 1.25;      // a near miss still counts

// Distance from point (px, py) to the line piece (ax, ay)-(bx, by).
function distance(px, py, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay;
  const t = dx || dy ? Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy))) : 0;
  return Math.hypot(px - ax - dx * t, py - ay - dy * t);
}

export function createGame(width, height, random = Math.random) {
  let w = width, h = height, wait = 0.4, thrown = 0;
  const fruit = [];
  const halves = [];
  const gravity = () => h * 0.32;
  const radius = () => Math.max(48, Math.min(130, Math.min(w, h) * 0.14));

  function launch() {
    const r = radius();
    const x = r + random() * Math.max(0, w - 2 * r);
    const y = h + r;
    const top = h * (0.18 + random() * 0.25);   // how high it floats
    const vy = -Math.sqrt(2 * gravity() * (y - top));
    const airtime = (-2 * vy) / gravity();
    const vx = ((w / 2 - x) / airtime) * random();
    fruit.push({ x, y, vx, vy, r, kind: KINDS[thrown % KINDS.length], angle: 0, spin: (random() - 0.5) * 1.6 });
    thrown += 1;
  }

  const move = (f, dt) => {
    f.vy += gravity() * dt;
    f.x += f.vx * dt;
    f.y += f.vy * dt;
    f.angle += f.spin * dt;
  };

  return {
    fruit,
    halves,
    sliced: 0,
    resize(nw, nh) {
      w = nw;
      h = nh;
      fruit.length = halves.length = 0;
    },
    update(dt) {
      wait -= dt;
      if (wait <= 0 && fruit.length < MOST) {
        launch();
        wait = 0.9 + random() * 0.7;
      }
      for (const f of [...fruit, ...halves]) move(f, dt);
      // A missed fruit just drops out of sight. Nothing is lost.
      for (const list of [fruit, halves]) {
        for (let i = list.length - 1; i >= 0; i--) if (list[i].vy > 0 && list[i].y > h + 2 * list[i].r) list.splice(i, 1);
      }
    },
    // A finger moved from a to b (a tap has a equal to b). Returns what was cut.
    swipe(ax, ay, bx, by) {
      const cut = [];
      for (let i = fruit.length - 1; i >= 0; i--) {
        const f = fruit[i];
        if (distance(f.x, f.y, ax, ay, bx, by) > f.r * REACH) continue;
        fruit.splice(i, 1);
        const angle = ax === bx && ay === by ? 0 : Math.atan2(by - ay, bx - ax);
        for (const side of [-1, 1]) {
          const nx = -Math.sin(angle) * side, ny = Math.cos(angle) * side;
          halves.push({ x: f.x + nx * 10, y: f.y + ny * 10, vx: f.vx + nx * w * 0.08, vy: Math.min(f.vy, 0) + ny * h * 0.08 - h * 0.08, r: f.r, kind: f.kind, angle, side, spin: side * 1.8 });
        }
        this.sliced += 1;
        cut.push(f);
      }
      return cut;
    },
  };
}
