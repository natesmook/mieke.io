// Our own painted block textures, drawn here so there are no image files.
import { seeded, splat, NEON } from '../art.js';
import { GRASS, DIRT, STONE, WOOD, LEAF, PINK, BRICK, ROOF, SKY, SUN } from './world.js';

export const TILE = 64;
export const COLUMNS = 4;
const GRASS_SIDE = 11;

const BASE = {
  [GRASS]: '#7ddb3c', [DIRT]: '#a8673f', [STONE]: '#8c8ba3', [WOOD]: '#c88a45', [LEAF]: '#25b56a',
  [PINK]: '#ff78b0', [BRICK]: '#e2573f', [ROOF]: '#7a4cd9', [SKY]: '#3cc4f0', [SUN]: '#ffd21f', [GRASS_SIDE]: '#a8673f',
};

export function colourOf(block) { return BASE[block]; }

// Which picture goes on a face. face: 'top', 'side' or 'bottom'.
export function tileFor(block, face) {
  if (block === GRASS) return face === 'top' ? GRASS : face === 'side' ? GRASS_SIDE : DIRT;
  return block;
}

export function paintTile(g, id, x = 0, y = 0) {
  const rnd = seeded(id * 131 + 7);
  g.save();
  g.translate(x, y);
  g.beginPath();
  g.rect(0, 0, TILE, TILE);
  g.clip();
  g.fillStyle = BASE[id];
  g.fillRect(0, 0, TILE, TILE);
  // Soft brush dabs.
  for (let i = 0; i < 26; i++) {
    g.fillStyle = i % 2 ? 'rgba(255,255,255,0.13)' : 'rgba(0,0,0,0.11)';
    g.beginPath();
    g.ellipse(rnd() * TILE, rnd() * TILE, 3 + rnd() * 9, 2 + rnd() * 5, rnd() * 3, 0, Math.PI * 2);
    g.fill();
  }
  g.strokeStyle = 'rgba(40,20,40,0.45)';
  g.lineWidth = 3;
  const line = (...p) => { g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(p[2], p[3]); g.stroke(); };
  if (id === BRICK) {
    for (let row = 1; row < 4; row++) line(0, row * 16, TILE, row * 16);
    for (let row = 0; row < 4; row++) for (let cx = row % 2 ? 16 : 32; cx < TILE; cx += 32) line(cx, row * 16, cx, row * 16 + 16);
  } else if (id === WOOD) {
    for (const cx of [16, 32, 48]) line(cx, 0, cx + (rnd() - 0.5) * 6, TILE);
  } else if (id === ROOF) {
    for (let row = 0; row < 4; row++) for (let cx = row % 2 ? 0 : 10; cx <= TILE; cx += 20) { g.beginPath(); g.arc(cx, row * 16 + 4, 10, 0, Math.PI); g.stroke(); }
  } else if (id === SKY || id === SUN || id === PINK) {
    splat(g, 32, 28, 12, NEON[id % NEON.length], id * 17);
  } else if (id === STONE) {
    line(8, 20, 30, 34); line(30, 34, 26, 52); line(40, 8, 56, 26);
  }
  if (id === GRASS_SIDE) {
    g.fillStyle = BASE[GRASS];
    g.fillRect(0, 0, TILE, 14);
    for (let cx = 4; cx < TILE; cx += 12) g.fillRect(cx, 12, 7, 4 + rnd() * 14);
  }
  // A chunky painted edge.
  g.lineWidth = 6;
  g.strokeStyle = 'rgba(20,10,30,0.28)';
  g.strokeRect(0, 0, TILE, TILE);
  g.restore();
}

export function atlas() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = TILE * COLUMNS;
  const g = canvas.getContext('2d');
  for (const id of Object.keys(BASE).map(Number)) paintTile(g, id, (id % COLUMNS) * TILE, Math.floor(id / COLUMNS) * TILE);
  return canvas;
}
