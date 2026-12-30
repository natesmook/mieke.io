// The only file that knows which tracking model is used.
import { FilesetResolver, PoseLandmarker } from '../vendor/mediapipe/vision_bundle.mjs';

let loading = null;

async function load() {
  const files = await FilesetResolver.forVisionTasks('vendor/mediapipe/wasm');
  const make = (delegate) => PoseLandmarker.createFromOptions(files, {
    baseOptions: { modelAssetPath: 'vendor/models/pose_landmarker_lite.task', delegate },
    runningMode: 'VIDEO',
    numPoses: 1,
  });
  try {
    return await make('GPU');
  } catch {
    return make('CPU');
  }
}

export async function createPose() {
  loading ??= load().catch((err) => { loading = null; throw err; });
  const landmarker = await loading;
  let lastVideoTime = -1;
  return {
    // undefined: no new video frame. null: nobody seen. Otherwise 33 points.
    detect(video, now) {
      if (video.readyState < 2 || video.currentTime === lastVideoTime) return undefined;
      lastVideoTime = video.currentTime;
      return landmarker.detectForVideo(video, now).landmarks[0] ?? null;
    },
  };
}

export const LINES = [[11, 12], [11, 23], [12, 24], [23, 24], [23, 25], [25, 27], [24, 26], [26, 28], [11, 13], [13, 15], [12, 14], [14, 16]];

// Shoulder and hip heights (0 = top of picture, 1 = bottom), or null if unsure.
// x is how far across she is, in the same units as the heights, so left/right
// steps can be measured in torso lengths. mid is 0..1 across the picture.
export function toBody(points, aspect = 4 / 3) {
  if (!points) return null;
  const used = [points[11], points[12], points[23], points[24]];
  if (used.some((p) => (p.visibility ?? 0) < 0.5 || p.y > 1.02)) return null;
  const mid = used.reduce((sum, p) => sum + p.x, 0) / 4;
  return { shoulderY: (used[0].y + used[1].y) / 2, hipY: (used[2].y + used[3].y) / 2, x: mid * aspect, mid };
}
