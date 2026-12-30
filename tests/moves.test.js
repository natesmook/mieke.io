// Made-up body heights only. No recordings of anyone.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Moves } from '../src/moves.js';

const STAND = { shoulderY: 0.3, hipY: 0.55 }; // torso 0.25
const moved = (torsos) => ({ shoulderY: STAND.shoulderY - torsos * 0.25, hipY: STAND.hipY - torsos * 0.25 });

function player() {
  const moves = new Moves();
  let now = 0;
  const log = { jumps: 0, squatted: false, last: null };
  const hold = (body, ms) => {
    for (let t = 0; t < ms; t += 50) {
      now += 50;
      log.last = moves.update(body, now);
      if (log.last.jumped) log.jumps += 1;
      if (log.last.squatting) log.squatted = true;
    }
  };
  return { hold, log };
}
const ready = () => { const p = player(); p.hold(STAND, 2000); return p; };

test('calibrates after standing still', () => {
  assert.equal(ready().log.last.state, 'ready');
});
test('one hop is one jump and no squat', () => {
  const p = ready();
  p.hold(moved(0.3), 300);
  p.hold(moved(-0.45), 100); // landing dip
  p.hold(STAND, 500);
  assert.equal(p.log.jumps, 1);
  assert.equal(p.log.squatted, false);
});
test('a dip before a jump is not a squat', () => {
  const p = ready();
  p.hold(moved(-0.45), 150);
  p.hold(moved(0.3), 250);
  p.hold(STAND, 500);
  assert.equal(p.log.jumps, 1);
  assert.equal(p.log.squatted, false);
});
test('held squat counts, and standing up is not a jump', () => {
  const p = ready();
  p.hold(moved(-0.6), 1000);
  assert.equal(p.log.last.squatting, true);
  p.hold(STAND, 500);
  assert.equal(p.log.last.squatting, false);
  assert.equal(p.log.jumps, 0);
});
test('fidgeting does nothing', () => {
  const p = ready();
  for (let i = 0; i < 100; i++) p.hold(moved(i % 2 ? 0.05 : -0.05), 200);
  assert.equal(p.log.jumps, 0);
  assert.equal(p.log.squatted, false);
});
test('a slow rise is not a jump', () => {
  const p = ready();
  for (let i = 1; i <= 30; i++) p.hold(moved(i * 0.008), 100);
  assert.equal(p.log.jumps, 0);
});
test('walking away is reported and then recalibrated', () => {
  const p = ready();
  p.hold(null, 4000);
  assert.equal(p.log.last.state, 'lost');
  p.hold(STAND, 100);
  assert.equal(p.log.last.state, 'calibrating');
});
test('asks her to step back when too close', () => {
  const p = player();
  p.hold({ shoulderY: 0.3, hipY: 0.9 }, 200);
  assert.equal(p.log.last.hint, 'back');
});
test('stepping sideways changes lane, and coming back returns', () => {
  const p = player();
  p.hold({ ...STAND, x: 0.66, mid: 0.5 }, 2000);
  p.hold({ ...STAND, x: 0.46, mid: 0.35 }, 200); // picture-left is her right
  assert.equal(p.log.last.lane, 1);
  p.hold({ ...STAND, x: 0.66, mid: 0.5 }, 200);
  assert.equal(p.log.last.lane, 0);
  p.hold({ ...STAND, x: 0.86, mid: 0.65 }, 200);
  assert.equal(p.log.last.lane, -1);
});
