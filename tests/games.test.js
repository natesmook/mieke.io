import test from 'node:test';
import assert from 'node:assert/strict';
import { puddleDash } from '../src/games/puddle.js';
import { starHop } from '../src/games/stars.js';
import { peekabooOwl } from '../src/games/owl.js';
import { rocketFrog } from '../src/games/rocket.js';

const quiet = new Proxy({}, { get: () => () => {} });

// A perfect player does what the game asks; an idle one does nothing.
function run(game, perfect) {
  let t = 0;
  let lastJump = -9;
  while (!game.done && t < 300) {
    const jumped = perfect && game.need === 'jump' && t - lastJump > 1.5;
    if (jumped) lastJump = t;
    game.update(0.05, { jumped, squatting: perfect && game.need === 'squat' });
    t += 0.05;
  }
  return { seconds: t, stars: game.results.filter(Boolean).length, done: game.done };
}

for (const make of [starHop, peekabooOwl, rocketFrog]) {
  test(`${make.name}: a perfect player gets every star`, () => {
    const game = make(quiet);
    const out = run(game, true);
    assert.equal(out.done, true);
    assert.equal(out.stars, game.total);
  });
}
for (const make of [puddleDash, starHop, peekabooOwl]) {
  test(`${make.name}: a round still ends if she only watches`, () => {
    const out = run(make(quiet), false);
    assert.equal(out.done, true);
    assert.equal(out.stars, 0);
  });
}

// Puddle Dash needs timing and lanes, so its player acts just before each obstacle.
for (const seed of [0.05, 0.4, 0.75, 0.95]) {
  test(`puddleDash: a well-timed player clears everything (random=${seed})`, () => {
    const game = puddleDash(quiet, () => seed);
    for (let i = 0; i < 6000 && !game.done; i++) {
      const close = game.eta < 0.5;
      game.update(0.05, { jumped: close && game.need === 'jump', squatting: close && game.need === 'squat', lane: game.safeLane });
    }
    assert.equal(game.done, true);
    assert.equal(game.results.filter(Boolean).length, game.total);
    assert.equal(game.summary.stars, 3);
  });
}
