# Mieke.io

Camera-driven movement games. Jump and squat are the only moves.

| Game | What to do |
|---|---|
| Puddle Dash | Jump puddles, squat under branches |
| Star Hop | Jump to catch stars |
| Peekaboo Owl | Squat to hide while the owl flies past |
| Rocket Frog | Squat to fill the rocket, jump to launch |

## Play

To run it on your own computer you need Python 3 and a recent browser; no internet needed. A hosted copy (GitHub Pages) only needs the browser.

```
python3 serve.py
```

(On Windows: `py serve.py`.) It opens `http://localhost:8000/`. Allow the camera, pick a game, step back until head and knees are in view, and stand still for a moment.

**Grown-ups:** run the camera test (link under the game icons) on the play laptop first. Without a camera, ↑ jumps and ↓ squats. Esc goes home. Clear the floor and avoid slippery socks.

## Privacy

Nothing from the camera leaves the laptop or gets saved. The library and model are in `vendor/`, the pages block outside connections, and nothing is written to browser storage. Keep `@mediapipe/tasks-vision` at `0.10.35`: see [the plan](docs/puddle-dash-plan.md).

## Develop

`npm test` runs the move and game tests (Node 20+, nothing to install).
