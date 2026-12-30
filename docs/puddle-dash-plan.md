# Puddle Dash: build plan

**Update, 2026-12-30:** we decided to build straight away, with four games and a home screen of big icons (see the README). This replaces "build the spike, then stop". Steps 1 to 3 are built. Still to do: the tests on her laptop and with her. MoveNet is not built; add it only if the tracking test fails. Puddle Dash has since become a three-lane runner, which adds a third move (step left or right) and replaces the simpler design in step 3. The other games are now Paint Splash, Shark Escape and Space Cruise, all in a street-art style.

A browser game for one player. She runs along a path, jumps over puddles and squats under branches. The laptop camera watches her body, so there is nothing to hold or press.

## Decisions

| Topic | Decision |
|---|---|
| Platform | Plain browser web game: HTML, JavaScript modules, Canvas. No Godot for now, no framework, no build step |
| Pose tracking | MediaPipe Pose Landmarker **lite**, running in the browser |
| Fallback | MoveNet Lightning (TensorFlow.js) |
| Moves | Jump and squat only |
| Privacy | Nothing from the camera leaves the laptop or gets saved |

## Privacy rules

"Camera data" means video frames and anything worked out from them, including body points.

1. **Pin `@mediapipe/tasks-vision` to exactly `0.10.35`.** Releases 1.0.0 to 1.5.0 contain code that sends usage metrics to `odml.pa.googleapis.com`, and their README says so. They state that video is not sent. 0.10.35 has neither the address nor the notice (checked in the npm packages on 2026-12-30). Do not upgrade without checking again.
2. **Serve every file ourselves.** Library, WASM and model files live in `vendor/`. No CDN, fonts or analytics.
3. **Block other connections in the page** with a Content Security Policy: `default-src 'self'; img-src 'self' data:; script-src 'self' 'wasm-unsafe-eval'; connect-src 'self'`.
4. **Save nothing.** No recording, screenshots, `localStorage`, IndexedDB or logging of body points. No test videos of her.
5. **Ask for video only** (`audio: false`), and stop the camera when the game closes.

Check after each step: with the browser's network tab open, every request goes to `localhost`. The game also works with Wi-Fi off.

## Layout

```
index.html          the game (step 3 onwards)
spike.html          tracking test (step 1)
src/camera.js       opens and stops the webcam
src/pose.js         runs the model, returns named body points
src/moves.js        turns body points into "jump" and "squat"
src/game.js         path, obstacles, score, drawing
vendor/             pinned library, WASM and model files
tests/              move detection tests with made-up body points
```

Run it with `python3 serve.py` (this computer only), then open `http://localhost:8000/spike.html`. Browsers allow the camera on `localhost` without HTTPS.

`pose.js` returns shoulders, hips, knees and ankles, each with a position and a confidence. Nothing else in the code knows which model is running.

## Steps

### 1. Tracking spike (build this, then stop and test)

One page: live mirrored video, the tracked points and connecting lines drawn over it, frames per second, and each point's confidence shown as colour. No game.

Model file: `pose_landmarker_lite.task`, version `float16/1`, about 5.8 MB.

Test on **her laptop**, with her, in the room where she will play:

| Check | Pass (starting guess) |
|---|---|
| Speed | 20 frames per second or more |
| Framing | Head to knees stays in view while standing, jumping and squatting |
| Jumping | Points stay on her body through 10 jumps |
| Squatting | Points stay on her body through 10 squats |
| Delay | The drawing does not visibly trail her |
| Room | Still works in evening light and with someone walking behind |

Write down the results (numbers and notes, no pictures), plus how far back she has to stand.

**If it fails:** fix light, distance and camera angle first. If it is still too slow or unsteady, add MoveNet Lightning behind `pose.js` (`?model=movenet`), with its files in `vendor/` too, and repeat the table. By default its loader downloads the model from TF Hub, so point it at the local copy. If both fail, rethink before writing game code.

### 2. Move detection

- **Calibrate:** she stands still for 2 seconds. Record standing hip height and torso length, in memory only.
- Measure everything in torso lengths, so distance from the camera matters less.
- **Jump:** hips and shoulders both rise about 0.15 torso lengths above standing, quickly.
- **Squat:** hips drop about 0.35 torso lengths and stay there for 0.2 seconds. The hold stops the dip before a jump from counting.
- Ignore squats for a short moment after a jump, so the landing does not count.
- One jump counts once. She has to return to standing before the next.
- If her hips or shoulders are lost, pause and ask her to step back into view.

All thresholds are guesses to tune with her, kept in one place. Show "jump" and "squat" on the spike page to tune them.

**Done when:** she does 10 of each and at least 9 register, with no more than 1 false move in a minute of standing and fidgeting.

### 3. Smallest playable game

- Obstacles come one at a time: puddle (jump) or branch (squat).
- They approach slowly, with about 3 seconds' warning, and the timing window is generous.
- A miss is a splash or a rustle, never a game over.
- A round is 10 obstacles and ends with a star for each one cleared.
- Her video shows small in a corner so she can see she is in frame.

**Done when:** she can play a round without an adult touching the laptop after pressing Start.

### 4. Make it fun

Art, sounds, a character, gentle speed-up. Decide what after watching her play step 3.

## Play space

Clear the floor around her, avoid slippery socks, and put the laptop on a stable surface with the cable out of the way. An adult sets up the space.

## Not doing

Other moves, two players, accounts, saved high scores, online hosting, phones and tablets, Godot.

## Open questions

- What operating system and browser is her laptop? Does it have Python, or do we need another way to serve the files?
- How old and tall is she? This affects pace, wording and thresholds.
- How much room is there to step back from the camera?
