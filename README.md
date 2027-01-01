# Mieke.io

Camera-driven movement games: jump, squat and step left or right.

| Game | What to do |
|---|---|
| Puddle Dash | Three-lane run through a painted city: jump, squat, step, catch fireflies |
| Paint Splash | Move into paint balloons to burst them and build a mural |
| Shark Escape | Three-lane swim: step past sharks, jump to swim over coral, squat to dive, collect pearls |
| Space Cruise | Fly a ship: step to steer, squat to dive, jump to soar |
| Blockyard | First-person block world: sit close, move a hand, hold it still to break or build |
| Juice Swipe | Swipe or tap the fruit on a touch screen (or drag with a mouse). No camera |

## Play

To run it on your own computer you need Python 3 and a recent browser; no internet needed. A hosted copy (GitHub Pages) only needs the browser.

```
python3 serve.py
```

(On Windows: `py serve.py`.) It opens `http://localhost:8000/`. Allow the camera, pick a game, step back until head and knees are in view, and stand still for a moment.

**Grown-ups:** run the camera test (link under the game icons) on the play laptop first. Without a camera, ↑ jumps, ↓ squats and ← → change lane. Esc goes home. Clear the floor, including a big step to each side, and avoid slippery socks.

## Privacy

Nothing from the camera leaves the laptop or gets saved. The library and model are in `vendor/`, the pages block outside connections, and nothing is written to browser storage. Keep `@mediapipe/tasks-vision` at `0.10.35`: see [the plan](docs/puddle-dash-plan.md).

## Develop

`npm test` runs the move and game tests (Node 20+, nothing to install).
