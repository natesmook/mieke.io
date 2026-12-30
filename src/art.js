// All drawings are our own, made with canvas shapes.
export const W = 1280;
export const H = 720;
export const GROUND = 570;

export function circle(g, x, y, r, color) {
  g.fillStyle = color;
  g.beginPath();
  g.arc(x, y, r, 0, Math.PI * 2);
  g.fill();
}

export function oval(g, x, y, rx, ry, color) {
  g.fillStyle = color;
  g.beginPath();
  g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  g.fill();
}

export function box(g, x, y, w, h, r, color) {
  g.fillStyle = color;
  g.beginPath();
  g.roundRect(x, y, w, h, r);
  g.fill();
}

export function sky(g, top = '#8fd3ff', bottom = '#e8f8ff') {
  const fill = g.createLinearGradient(0, 0, 0, H);
  fill.addColorStop(0, top);
  fill.addColorStop(1, bottom);
  g.fillStyle = fill;
  g.fillRect(0, 0, W, H);
}

export function meadow(g, scroll = 0) {
  for (let i = 0; i < 5; i++) oval(g, ((i * 360 - scroll * 0.3) % 1800 + 1800) % 1800 - 250, GROUND + 20, 260, 130, '#a9dd8c');
  g.fillStyle = '#6fbf5a';
  g.fillRect(0, GROUND, W, H - GROUND);
  g.fillStyle = '#d9b98a';
  g.fillRect(0, GROUND + 14, W, 60);
}

// feet at (x, y). duck: 0 standing, 1 squashed flat.
export function frog(g, x, y, { duck = 0, air = false } = {}) {
  g.save();
  g.translate(x, y);
  g.scale(1 + duck * 0.3, 1 - duck * 0.45);
  const foot = air ? 14 : 0;
  oval(g, -45, -6 + foot, 34, 14, '#2f8f46');
  oval(g, 45, -6 + foot, 34, 14, '#2f8f46');
  oval(g, 0, -70, 70, 66, '#4cc26a');
  oval(g, 0, -52, 46, 40, '#d6f5b0');
  for (const side of [-1, 1]) {
    circle(g, side * 38, -134, 28, '#4cc26a');
    circle(g, side * 38, -136, 17, '#fff');
    circle(g, side * 38 + 3, -134, 8, '#23303a');
    circle(g, side * 46, -88, 10, '#ff9db0');
  }
  g.strokeStyle = '#23303a';
  g.lineWidth = 5;
  g.lineCap = 'round';
  g.beginPath();
  g.arc(0, -108, 26, 0.3, Math.PI - 0.3);
  g.stroke();
  g.restore();
}

export function star(g, x, y, r, color = '#ffd23f') {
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

// The big "do this now" sign: an arrow and one word.
export function cue(g, move, x, y, t) {
  const up = move === 'jump';
  const bob = Math.sin(t * 7) * 8 * (up ? -1 : 1);
  box(g, x - 110, y - 75, 220, 150, 40, up ? '#ff8a3d' : '#7b61ff');
  g.fillStyle = '#fff';
  g.beginPath();
  const d = up ? -1 : 1;
  const cy = y - 24 + bob;
  g.moveTo(x, cy + 38 * d);
  g.lineTo(x + 44, cy - 4 * d);
  g.lineTo(x + 16, cy - 4 * d);
  g.lineTo(x + 16, cy - 34 * d);
  g.lineTo(x - 16, cy - 34 * d);
  g.lineTo(x - 16, cy - 4 * d);
  g.lineTo(x - 44, cy - 4 * d);
  g.fill();
  g.font = 'bold 40px system-ui, sans-serif';
  g.textAlign = 'center';
  g.fillText(up ? 'JUMP' : 'SQUAT', x, y + 60);
}

// Progress dots: filled star for a success, grey dot for a miss.
export function progress(g, results, total) {
  const gap = 54;
  const start = W / 2 - ((total - 1) * gap) / 2;
  box(g, start - 36, 18, (total - 1) * gap + 72, 58, 29, 'rgba(255,255,255,0.85)');
  for (let i = 0; i < total; i++) {
    if (results[i] === true) star(g, start + i * gap, 48, 22);
    else circle(g, start + i * gap, 47, results[i] === false ? 12 : 8, results[i] === false ? '#9aa5ad' : '#cfd6dc');
  }
}
