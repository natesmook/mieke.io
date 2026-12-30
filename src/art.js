// All drawings and textures are our own, painted with canvas shapes.
export const W = 1280;
export const H = 720;
export const NEON = ['#ff3d8b', '#22e3ff', '#b6ff2e', '#ffd21f', '#a96bff', '#ff7a1a'];
export const FONT = "Impact, 'Arial Black', system-ui, sans-serif";

// Same "random" every time, so textures do not flicker.
export function seeded(seed) {
  let n = seed;
  return () => ((n = (n * 16807) % 2147483647) / 2147483647);
}

export function circle(g, x, y, r, color) {
  g.fillStyle = color;
  g.beginPath();
  g.arc(x, y, Math.max(0, r), 0, Math.PI * 2);
  g.fill();
}

export function oval(g, x, y, rx, ry, color) {
  g.fillStyle = color;
  g.beginPath();
  g.ellipse(x, y, Math.max(0, rx), Math.max(0, ry), 0, 0, Math.PI * 2);
  g.fill();
}

export function box(g, x, y, w, h, r, color) {
  g.fillStyle = color;
  g.beginPath();
  g.roundRect(x, y, w, h, r);
  g.fill();
}

export function shape(g, color, ...points) {
  g.fillStyle = color;
  g.beginPath();
  for (const [x, y] of points) g.lineTo(x, y);
  g.fill();
}

export function star(g, x, y, r, color = '#ffd21f') {
  g.fillStyle = color;
  g.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const d = i % 2 ? r * 0.48 : r;
    g.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d);
  }
  g.closePath();
  g.fill();
}

// Spray-paint lettering: thick outline and a drop shadow.
export function tag(g, text, x, y, size, color, tilt = 0) {
  g.save();
  g.translate(x, y);
  g.rotate(tilt);
  g.font = `italic ${size}px ${FONT}`;
  g.textAlign = 'center';
  g.lineJoin = 'round';
  g.lineWidth = size * 0.18;
  g.strokeStyle = '#111';
  g.fillStyle = '#111';
  g.fillText(text, size * 0.08, size * 0.08);
  g.strokeText(text, 0, 0);
  g.fillStyle = color;
  g.fillText(text, 0, 0);
  g.restore();
}

// A paint splat with flecks and drips.
export function splat(g, x, y, r, color, seed) {
  const rnd = seeded(seed);
  circle(g, x, y, r * 0.65, color);
  for (let i = 0; i < 14; i++) {
    const a = rnd() * Math.PI * 2;
    const d = r * (0.5 + rnd() * 0.35);
    circle(g, x + Math.cos(a) * d, y + Math.sin(a) * d, r * (0.1 + rnd() * 0.22), color);
  }
  for (let i = 0; i < 18; i++) {
    const a = rnd() * Math.PI * 2;
    const d = r * (1.1 + rnd() * 0.7);
    circle(g, x + Math.cos(a) * d, y + Math.sin(a) * d, r * (0.02 + rnd() * 0.07), color);
  }
  for (let i = 0; i < 4; i++) {
    const dx = (rnd() - 0.5) * r;
    const length = r * (0.6 + rnd());
    const w = r * (0.07 + rnd() * 0.08);
    box(g, x + dx - w / 2, y, w, length, w / 2, color);
    circle(g, x + dx, y + length, w * 0.8, color);
  }
}

const cache = new Map();
function painted(key, w, h, paint) {
  if (!cache.has(key)) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    paint(c.getContext('2d'), seeded(key.length * 977 + w));
    cache.set(key, c);
  }
  return cache.get(key);
}

function speckle(g, rnd, w, h, count, alpha) {
  for (let i = 0; i < count; i++) {
    g.fillStyle = rnd() < 0.5 ? `rgba(0,0,0,${alpha})` : `rgba(255,255,255,${alpha * 0.7})`;
    g.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 3, 1 + rnd() * 3);
  }
}

export function brickWall(w = W, h = H) {
  return painted(`brick${w}x${h}`, w, h, (g, rnd) => {
    g.fillStyle = '#2a2226';
    g.fillRect(0, 0, w, h);
    const colours = ['#6e3b34', '#7b443a', '#5e322f', '#84503f', '#694046'];
    for (let row = 0; row * 36 < h; row++) {
      for (let x = row % 2 ? -45 : 0; x < w; x += 90) box(g, x + 3, row * 36 + 3, 84, 30, 4, colours[Math.floor(rnd() * colours.length)]);
    }
    for (let i = 0; i < 9; i++) {
      g.globalAlpha = 0.45;
      splat(g, rnd() * w, rnd() * h, 20 + rnd() * 45, NEON[i % NEON.length], i * 31 + 5);
    }
    g.globalAlpha = 1;
    speckle(g, rnd, w, h, (w * h) / 260, 0.22);
  });
}

// Fine grit laid over a whole scene.
export function grain(g) {
  const noise = painted('grain', W, H, (c, rnd) => speckle(c, rnd, W, H, 5000, 0.13));
  g.drawImage(noise, 0, 0);
}

export function skyline() {
  return painted('skyline', W, 260, (g, rnd) => {
    for (const [colour, min, max] of [['#3a2a5e', 90, 200], ['#1f1836', 50, 150]]) {
      for (let x = 0; x < W;) {
        const w = 60 + rnd() * 90;
        const h = min + rnd() * (max - min);
        g.fillStyle = colour;
        g.fillRect(x, 260 - h, w, h);
        for (let wy = 260 - h + 12; wy < 245; wy += 22) {
          for (let wx = x + 10; wx < x + w - 12; wx += 20) if (rnd() < 0.3) { g.fillStyle = '#ffd76a'; g.fillRect(wx, wy, 8, 10); }
        }
        x += w + 4;
      }
    }
  });
}

// Our frog, with a backwards cap. feet at (x, y). duck: 0 standing, 1 squashed.
export function frog(g, x, y, { duck = 0, air = false, back = false, lean = 0, scale = 1 } = {}) {
  g.save();
  g.translate(x, y);
  g.rotate(lean);
  g.scale(scale * (1 + duck * 0.3), scale * (1 - duck * 0.45));
  const foot = air ? 14 : 0;
  for (const s of [-1, 1]) {
    box(g, s * 48 - 34, -24 + foot, 68, 26, 13, '#f4f4f4'); // sneakers
    box(g, s * 48 - 34, -6 + foot, 68, 10, 5, '#ff3d8b');
  }
  g.lineWidth = 7;
  g.strokeStyle = '#13261a';
  g.beginPath();
  g.ellipse(0, -76, 70, 66, 0, 0, Math.PI * 2);
  g.stroke();
  oval(g, 0, -76, 70, 66, '#52d769');
  for (const s of [-1, 1]) {
    circle(g, s * 38, -138, 31, '#13261a');
    circle(g, s * 38, -138, 27, '#52d769');
  }
  if (back) {
    box(g, -40, -112, 80, 76, 20, '#a96bff'); // backpack with a spray can
    box(g, -12, -130, 24, 40, 6, '#22e3ff');
    star(g, 0, -72, 24);
  } else {
    oval(g, 0, -55, 44, 38, '#dcf7a8');
    for (const s of [-1, 1]) {
      circle(g, s * 38, -138, 17, '#fff');
      circle(g, s * 38 + 3, -136, 8, '#13261a');
      circle(g, s * 46, -92, 10, '#ff8fb0');
    }
    g.strokeStyle = '#13261a';
    g.lineWidth = 6;
    g.lineCap = 'round';
    g.beginPath();
    g.arc(0, -108, 26, 0.3, Math.PI - 0.3);
    g.stroke();
  }
  // Backwards cap.
  g.fillStyle = '#ff7a1a';
  g.beginPath();
  g.ellipse(0, -156, 46, 30, 0, Math.PI, 0);
  g.fill();
  box(g, -48, -162, 96, 12, 6, '#d65f08');
  g.restore();
}

// The big "do this now" sticker: an arrow and one word.
export function cue(g, move, x, y, t) {
  const looks = { jump: ['#ff7a1a', 'JUMP', -Math.PI / 2], squat: ['#8b4dff', 'SQUAT', Math.PI / 2], left: ['#00a86b', 'STEP', Math.PI], right: ['#00a86b', 'STEP', 0] };
  const [colour, word, angle] = looks[move];
  const bob = Math.sin(t * 9) * 9;
  g.save();
  g.translate(x, y);
  g.rotate(-0.05);
  box(g, -112, -77, 232, 166, 28, '#111');
  box(g, -118, -83, 232, 166, 28, '#fff');
  box(g, -110, -75, 216, 150, 22, colour);
  g.save();
  g.translate(Math.cos(angle) * bob, -24 + Math.sin(angle) * bob);
  g.rotate(angle);
  shape(g, '#fff', [44, 0], [2, -40], [2, -16], [-40, -16], [-40, 16], [2, 16], [2, 40]);
  g.restore();
  tag(g, word, 0, 62, 44, '#fff');
  g.restore();
}
