import test from 'node:test';
import assert from 'node:assert/strict';
import { createWorld, raycast, walk, touchesPlayer, GRASS, BRICK, SIZE } from '../src/blockyard/world.js';
import { Controls, toScreen } from '../src/blockyard/controls.js';

const step = (controls, hand, seconds, mode) => {
  const seen = { actions: [], last: null };
  for (let t = 0; t < seconds - 1e-9; t += 0.05) {
    seen.last = controls.update(hand, 0.05, mode);
    if (seen.last.action) seen.actions.push(seen.last.action);
  }
  return seen;
};
const open = { u: 0.5, v: 0.5, fist: false, thumb: false };

test('a fresh world has ground to stand on and things ahead', () => {
  const world = createWorld(5);
  const p = world.start;
  assert.equal(world.get(Math.floor(p.x), p.y - 1, Math.floor(p.z)), GRASS);
  assert.equal(world.get(Math.floor(p.x), p.y, Math.floor(p.z)), 0);
  assert.equal(world.get(SIZE / 2, p.y, SIZE / 2 - 5), BRICK);
});

test('aiming down finds the ground and the space above it', () => {
  const world = createWorld(5);
  const p = world.start;
  const found = raycast(world, [p.x, p.y + 1.55, p.z], [0, -1, 0]);
  assert.equal(found.hit[1], p.y - 1);
  assert.equal(found.before[1], p.y);
  assert.equal(touchesPlayer(p, found.before), true);
});

test('walking climbs one block, stops at a wall, and stays in the world', () => {
  const world = createWorld(5);
  const p = { ...world.start };
  const x = Math.floor(p.x), z = Math.floor(p.z);
  world.set(x + 1, p.y, z, BRICK);
  for (let i = 0; i < 10; i++) walk(world, p, 0.1, 0, 0.05);
  assert.equal(p.y, world.start.y + 1);
  const q = { ...world.start };
  world.set(x - 1, q.y, z, BRICK);
  world.set(x - 1, q.y + 1, z, BRICK);
  for (let i = 0; i < 20; i++) walk(world, q, -0.1, 0, 0.05);
  assert.ok(q.x > x);
  for (let i = 0; i < 3000; i++) walk(world, q, 0, 0.2, 0.05);
  assert.ok(q.z <= SIZE - 1);
});

test('a quick fist does nothing; a held fist breaks, and keeps breaking', () => {
  const c = new Controls();
  step(c, open, 0.5);
  assert.deepEqual(step(c, { ...open, fist: true }, 0.3).actions, []);
  step(c, open, 0.5);
  assert.deepEqual(step(c, { ...open, fist: true }, 1.5).actions, ['break', 'break']);
});

test('building happens once per fist', () => {
  const c = new Controls();
  step(c, open, 0.5);
  assert.deepEqual(step(c, { ...open, fist: true }, 3, 'build').actions, ['build']);
});

test('a flickering gesture still counts', () => {
  const c = new Controls();
  let actions = [];
  for (let i = 0; i < 8; i++) actions = actions.concat(step(c, { ...open, fist: true }, 0.1).actions, step(c, open, 0.1).actions);
  assert.ok(actions.length >= 1);
});

test('edges move her, the middle does not, and no hand means still', () => {
  const c = new Controls();
  assert.deepEqual([step(c, open, 1).last.turn, step(c, open, 1).last.walk], [0, 0]);
  assert.ok(step(c, { ...open, u: 1 }, 1).last.turn > 0.5);
  assert.equal(step(c, { ...open, v: 0 }, 1).last.walk, 1);
  assert.equal(step(c, { ...open, v: 1 }, 1).last.walk, 0); // reaching for the toolbar
  assert.deepEqual([step(c, null, 1).last.turn, step(c, null, 1).last.walk], [0, 0]);
});

test('the camera picture is mirrored', () => {
  assert.ok(toScreen(0.2, 0.5).u > 0.8);
});
