// The only file that knows which hand tracking model is used.
import { FilesetResolver, GestureRecognizer } from '../../vendor/mediapipe/vision_bundle.mjs';

export async function createHands() {
  const files = await FilesetResolver.forVisionTasks('vendor/mediapipe/wasm');
  const make = (delegate) => GestureRecognizer.createFromOptions(files, {
    baseOptions: { modelAssetPath: 'vendor/models/gesture_recognizer.task', delegate },
    runningMode: 'VIDEO',
    numHands: 1,
  });
  const model = await make('GPU').catch(() => make('CPU'));
  let lastVideoTime = -1;
  return {
    // undefined: no new video frame. null: no hand. Otherwise the hand.
    detect(video, now) {
      if (video.readyState < 2 || video.currentTime === lastVideoTime) return undefined;
      lastVideoTime = video.currentTime;
      const result = model.recognizeForVideo(video, now);
      const points = result.landmarks[0];
      if (!points) return null;
      const gesture = result.gestures[0]?.[0];
      const sure = (gesture?.score ?? 0) > 0.45;
      return {
        points,
        gesture: gesture?.categoryName ?? 'None',
        fist: sure && gesture.categoryName === 'Closed_Fist',
        thumb: sure && gesture.categoryName === 'Thumb_Up',
        x: points[9].x,   // middle knuckle: stays put when the hand closes
        y: points[9].y,
      };
    },
  };
}
