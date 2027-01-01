# Blockyard: plan for a fifth game

**Built 2027-01-01.** Decided: she sits close, the world is new on every visit and nothing is saved, she is nearly 3, and the view is first person. Because of her age no gestures are needed: holding her hand still breaks or builds, resting it on the toolbar picks hammer or block, hand up walks, hand to a side turns. A fist is an optional shortcut. The text below is the original brainstorm.

"Blockyard" is a working name. A blocky world she can knock down and build in, controlled by her hand in front of the camera. It is our own world: our blocks, textures, frog character, sounds and name. Nothing copied from Minecraft.

## The biggest difference from the other games

Hand tracking needs the hand large in the picture. So she **sits close to the laptop** (a guess: 50 to 80 cm), instead of standing back and jumping. This needs testing before anything else.

## Controls (to test with her, not settled)

| She does | The game does |
|---|---|
| Moves an open hand | Moves a big highlight over the blocks |
| Hand near a screen edge | The view slides or turns that way (hand back to the middle: stop) |
| Holds a fist | Breaks the block; a ring fills first, so accidents don't count |
| Holds a thumbs-up | Puts a block there |
| Hand on a big colour swatch | Picks what to build with |
| Lowers her hand | Nothing moves (a rest) |

Open palm, fist and thumbs-up are built into MediaPipe's Gesture Recognizer. Its code is already in our pinned library (0.10.35); we would add its model file (about 8 MB). Fallback if she finds those hard: a pinch, which we would detect ourselves from the hand points.

Holding an arm up is tiring. Rounds should be short, and resting an elbow on the table should work.

## Browser or Godot?

**Recommendation: stay in the browser, with three.js (MIT).** It loads from `vendor/` like our other files, becomes one more tile, and uses the camera code we have.

| Repo | What it gives | For this game |
|---|---|---|
| Godot | Full open-source engine | Good engine, but a second project with its own build, plus glue to reach the browser hand tracking |
| Voxel Tools | Destructible voxel terrain for Godot (MIT) | The closest match, but I found nothing confirming it works in a web export |
| Jolt Physics | Physics | Only if rubble should tumble. Not in version 1 |
| Terrain3D | Height-map terrain | Smooth landscapes, not blocks. No |
| Recast Navigation | Path finding for creatures | Only if we add animals that walk about. Later |
| Effekseer | Particle effects | Not needed; our confetti code covers it |

Other web option: `noa-engine` (MIT), a ready-made voxel engine on Babylon.js. It saves work, but it is experimental and its last npm release is from 2023. A simple block world in three.js is small enough to own.

## Privacy

Same rules: tracking runs on the laptop, video only, no outside requests, nothing from the camera saved.

One choice to make: the current rule saves **nothing at all**, so her buildings would vanish when the page closes. Saving only block positions on the laptop would contain nothing from the camera, but it changes the rule.

## Smallest first version

0. **Hand test page** (like the camera test): shows the hand points and which gesture is seen. Try it with her first.
1. One small island (about 32 × 32 blocks) with a few trees and one house. Fixed angled view. Point, break, build, three block types.
2. If she enjoys it: the view slides and turns at the edges, and the world gets much bigger, loaded in chunks.
3. Later: walking around as the frog, more blocks, animals, saving.

**Version 1 passes if** she can break a block and place one within a minute of being shown once, and unwanted breaks are rare.

## Questions

1. Is she happy to sit close for this one?
2. Should her buildings still be there next time?
3. How old is she? It decides how many gestures are reasonable.
4. Look around from above (simpler), or walk inside the world in first person (harder for a young child)?
