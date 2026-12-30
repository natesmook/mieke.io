import test from 'node:test';
import assert from 'node:assert/strict';
import { puddleDash } from '../src/games/puddle.js';
import { paintSplash } from '../src/games/splash.js';
import { sharkEscape } from '../src/games/sharks.js';
import { spaceCruise } from '../src/games/cruise.js';

const quiet = new Proxy({}, { get: () => () => {} });

// Runs a round; "play" decides what the pretend player does each frame.
function run(game, play = () => ({})) {
  let t = 0;
  while (!game.done && t < 300) {
    game.update(0.05, { jumped: false, squatting: false, lane: 0, side: 0, ...play(game) });
    t += 0.05;
  }
  return game.results.filter(Boolean).length;
}

for (const seed of [0.05, 0.4, 0.75, 0.95]) {
  test(`paintSplash: moving to each balloon bursts it (random=${seed})`, () => {
    let jumpIn = 0;
    const game = paintSplash(quiet, () => seed);
    const hit = run(game, ({ target }) => {
      if (!target) return {};
      const jumped = target.level === 'high' && (jumpIn -= 1) <= 0;
      if (jumped) jumpIn = 20;
      return { lane: target.lane, squatting: target.level === 'low', jumped };
    });
    assert.equal(hit, game.total);
  });
}

test('spaceCruise: flying to the crystals earns 3 stars', () => {
  let jumpIn = 0;
  const game = spaceCruise(quiet);
  run(game, ({ want }) => {
    jumpIn -= 1;
    if (!want) return {};
    const jumped = want.y === -1 && want.z < 12 && jumpIn <= 0;
    if (jumped) jumpIn = 20;
    return { side: want.x * 0.7, squatting: want.y === 1, jumped };
  });
  assert.equal(game.summary.stars, 3);
});

test('every round ends even if she only watches', () => {
  for (const make of [puddleDash, paintSplash, sharkEscape, spaceCruise]) {
    const game = make(quiet);
    run(game);
    assert.equal(game.done, true, make.name);
  }
});

// Puddle Dash needs timing and lanes, so its player acts just before each obstacle.
for (const [make, seed] of [puddleDash, sharkEscape].flatMap((m) => [0.05, 0.4, 0.75, 0.95].map((s) => [m, s]))) {
  test(`${make.name}: a well-timed player clears everything (random=${seed})`, () => {
    const game = make(quiet, () => seed);
    for (let i = 0; i < 6000 && !game.done; i++) {
      const close = game.eta < 0.5;
      game.update(0.05, { jumped: close && game.need === 'jump', squatting: close && game.need === 'squat', lane: game.safeLane });
    }
    assert.equal(game.done, true);
    assert.equal(game.results.filter(Boolean).length, game.total);
    assert.equal(game.summary.stars, 3);
  });
}
