// The block world itself: no drawing here, so it can be tested on its own.
// Made fresh each visit and never saved.
import { seeded } from '../art.js';

export const SIZE = 96;   // east-west and north-south
export const TALL = 24;
export const AIR = 0, GRASS = 1, DIRT = 2, STONE = 3, WOOD = 4, LEAF = 5, PINK = 6, BRICK = 7, ROOF = 8, SKY = 9, SUN = 10;
const GROUND = 4;         // height of the flat land

export function createWorld(seed = 1) {
  const blocks = new Uint8Array(SIZE * TALL * SIZE);
  const inside = (x, y, z) => x >= 0 && y >= 0 && z >= 0 && x < SIZE && y < TALL && z < SIZE;
  const get = (x, y, z) => (inside(x, y, z) ? blocks[x + SIZE * (z + SIZE * y)] : AIR);
  const set = (x, y, z, b) => {
    if (!inside(x, y, z)) return false;
    blocks[x + SIZE * (z + SIZE * y)] = b;
    return true;
  };
  const rnd = seeded((Math.floor(Math.abs(seed)) % 2147483000) + 1);
  rnd(); rnd();
  const int = (a, b) => a + Math.floor(rnd() * (b - a + 1));

  // Flat land near the start, gentle one-block hills further out.
  const middle = SIZE / 2;
  for (let x = 0; x < SIZE; x++) {
    for (let z = 0; z < SIZE; z++) {
      const far = Math.hypot(x - middle, z - middle) > 14;
      const hill = far ? Math.max(0, Math.round(Math.sin(x / 7 + seed) + Math.sin(z / 9 + seed * 2))) : 0;
      const top = GROUND + hill;
      for (let y = 0; y <= top; y++) set(x, y, z, y === top ? GRASS : y > top - 3 ? DIRT : STONE);
    }
  }

  const surface = (x, z) => { let y = TALL - 1; while (y > 0 && !get(x, y, z)) y--; return y; };

  function tree(x, z) {
    const base = surface(x, z);
    if (get(x, base, z) !== GRASS) return;
    const height = int(3, 5);
    const leaf = rnd() < 0.25 ? PINK : LEAF;
    for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 2; dz++) for (let dy = 0; dy <= 2; dy++) {
      if (Math.abs(dx) + Math.abs(dz) + dy < 4 && !get(x + dx, base + height + dy, z + dz)) set(x + dx, base + height + dy, z + dz, leaf);
    }
    for (let y = 1; y <= height; y++) set(x, base + y, z, WOOD);
  }

  function house(x, z, wall) {
    const w = 5, d = 5;
    const base = surface(x + 2, z + 2);
    for (let dx = 0; dx < w; dx++) for (let dz = 0; dz < d; dz++) {
      set(x + dx, base, z + dz, WOOD);
      for (let dy = 1; dy <= 3; dy++) {
        const edge = dx === 0 || dz === 0 || dx === w - 1 || dz === d - 1;
        const door = dx === 2 && dz === d - 1 && dy < 3;
        const windowHole = dy === 2 && (dx === 2 || dz === 2);
        set(x + dx, base + dy, z + dz, edge && !door ? (windowHole ? SKY : wall) : AIR);
      }
    }
    for (let layer = 0; layer < 3; layer++) {
      for (let dx = layer; dx < w - layer; dx++) for (let dz = layer; dz < d - layer; dz++) set(x + dx, base + 4 + layer, z + dz, ROOF);
    }
  }

  // Things to knock down right in front of her.
  house(middle - 8, middle - 12, BRICK);
  house(middle + 4, middle - 13, SKY);
  tree(middle - 2, middle - 7);
  tree(middle + 2, middle - 9);
  tree(middle + 7, middle - 3);
  tree(middle - 7, middle - 2);
  // A tower of bright blocks.
  for (let y = 1; y <= 5; y++) set(middle, GROUND + y, middle - 5, [BRICK, SUN, SKY, PINK, SUN][y - 1]);

  const clear = (x, z) => Math.hypot(x - middle, z - middle) > 17;
  for (let i = 0; i < 150; i++) {
    const x = int(3, SIZE - 4), z = int(3, SIZE - 4);
    if (clear(x, z)) tree(x, z);
  }
  for (let i = 0; i < 12; i++) {
    const x = int(6, SIZE - 12), z = int(6, SIZE - 12);
    if (clear(x + 2, z + 2)) house(x, z, [BRICK, SKY, SUN, PINK][i % 4]);
  }

  return { get, set, surface, start: { x: middle + 0.5, y: GROUND + 1, z: middle + 0.5, yaw: 0 } };
}

// The first solid block along a ray: { hit: [x,y,z], before: [x,y,z] } or null.
export function raycast(world, origin, dir, reach = 10) {
  let before = null;
  for (let t = 0; t <= reach; t += 0.04) {
    const cell = [0, 1, 2].map((i) => Math.floor(origin[i] + dir[i] * t));
    if (world.get(...cell)) return { hit: cell, before };
    before = cell;
  }
  return null;
}

const BODY = 0.3;

// Can a small person stand with feet at height y over (x, z)?
function fits(world, x, y, z) {
  for (const dx of [-BODY, BODY]) for (const dz of [-BODY, BODY]) for (const dy of [0.05, 0.95, 1.7]) {
    if (world.get(Math.floor(x + dx), Math.floor(y + dy), Math.floor(z + dz))) return false;
  }
  return true;
}

// Walk without ever getting stuck: single blocks are climbed, drops are gentle.
export function walk(world, player, dx, dz, dt) {
  for (const [mx, mz] of [[dx, 0], [0, dz]]) {
    const x = Math.max(1, Math.min(SIZE - 1, player.x + mx));
    const z = Math.max(1, Math.min(SIZE - 1, player.z + mz));
    const level = Math.round(player.y);
    for (const y of [player.y, level + 1]) {
      if (fits(world, x, y, z)) {
        player.x = x;
        player.z = z;
        player.y = y;
        break;
      }
    }
  }
  // Fall if there is nothing underfoot.
  const down = Math.max(1, player.y - 8 * dt);
  if (fits(world, player.x, down, player.z)) player.y = down;
  else player.y = Math.round(player.y);
}

// Is this cell where she is standing? (Never build a block on her head.)
export function touchesPlayer(player, [x, y, z]) {
  return x + 1 > player.x - BODY && x < player.x + BODY && z + 1 > player.z - BODY && z < player.z + BODY
    && y + 1 > player.y && y < player.y + 1.8;
}
