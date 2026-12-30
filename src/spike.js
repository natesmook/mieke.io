import { openCamera } from './camera.js';
import { createPose, toBody, LINES } from './pose.js';
import { Moves } from './moves.js';

const video = document.getElementById('camera');
const canvas = document.getElementById('overlay');
const status = document.getElementById('status');
const g = canvas.getContext('2d');

try {
  await openCamera(video);
  const pose = await createPose();
  const moves = new Moves();
  const times = [];
  let jumps = 0;
  let squats = 0;
  let wasSquatting = false;

  const tick = (now) => {
    requestAnimationFrame(tick);
    const points = pose.detect(video, now);
    if (points === undefined) return;
    times.push(now);
    while (now - times[0] > 1000) times.shift();
    const result = moves.update(toBody(points, video.videoWidth / video.videoHeight), now);
    if (result.jumped) jumps += 1;
    if (result.squatting && !wasSquatting) squats += 1;
    wasSquatting = result.squatting;

    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    if (points) {
      const at = (i) => [points[i].x * canvas.width, points[i].y * canvas.height];
      g.strokeStyle = '#fff';
      g.lineWidth = 3;
      for (const [a, b] of LINES) { g.beginPath(); g.moveTo(...at(a)); g.lineTo(...at(b)); g.stroke(); }
      points.forEach((p, i) => {
        g.fillStyle = p.visibility > 0.8 ? '#22c55e' : p.visibility > 0.5 ? '#f59e0b' : '#ef4444';
        g.beginPath(); g.arc(...at(i), 6, 0, Math.PI * 2); g.fill();
      });
    }
    status.textContent = `${times.length} frames/sec · ${result.state}${result.hint ? ` (${result.hint})` : ''} · lane ${['left', 'middle', 'right'][result.lane + 1]} · jumps ${jumps} · squats ${squats}${result.squatting ? ' · SQUATTING' : ''}`;
  };
  requestAnimationFrame(tick);
} catch (err) {
  console.error(err);
  status.textContent = `Could not start: ${err.message}`;
}
