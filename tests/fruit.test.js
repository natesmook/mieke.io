import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame } from '../src/fruit/game.js';

const play = (game, seconds) => { for (let t = 0; t < seconds; t += 0.02) game.update(0.02); };

for (const [name, w, h] of [['phone', 390, 844], ['iPad', 1180, 820]]) {
  test(`${name}: fruit float well onto the screen, never more than three, and fall away`, () => {
    const game = createGame(w, h, () => 0.5);
    let highest = h, most = 0;
    for (let t = 0; t < 30; t += 0.02) {
      game.update(0.02);
      most = Math.max(most, game.fruit.length);
      for (const f of game.fruit) highest = Math.min(highest, f.y);
    }
    assert.ok(highest < h * 0.5 && highest > 0);
    assert.ok(most >= 2 && most <= 3);
  });
}

test('a swipe through a fruit cuts it in two; one far away does not', () => {
  const game = createGame(800, 600, () => 0.5);
  play(game, 2);
  const f = game.fruit[0];
  assert.equal(game.swipe(0, 0, 5, 5).length, 0);
  assert.equal(game.swipe(f.x - 200, f.y, f.x + 200, f.y).length, 1);
  assert.equal(game.halves.length, 2);
  assert.equal(game.sliced, 1);
});

test('a tap or a near miss counts for small fingers', () => {
  const game = createGame(800, 600, () => 0.5);
  play(game, 2);
  const f = game.fruit[0];
  assert.equal(game.swipe(f.x + f.r * 1.2, f.y, f.x + f.r * 1.2, f.y).length, 1);
});
