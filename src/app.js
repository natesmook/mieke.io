import { openCamera } from './camera.js';
import { createPose, toBody } from './pose.js';
import { Moves } from './moves.js';
import { sounds, unlockSound, toggleMute, startMusic, stopMusic } from './sound.js';
import { Effects } from './effects.js';
import { brickWall } from './art.js';
import { puddleDash } from './games/puddle.js';
import { paintSplash } from './games/splash.js';
import { sharkEscape } from './games/sharks.js';
import { spaceCruise } from './games/cruise.js';

const GAMES = { puddle: puddleDash, splash: paintSplash, sharks: sharkEscape, cruise: spaceCruise };
const $ = (id) => document.getElementById(id);
const video = $('camera');
const canvas = $('stage');
const g = canvas.getContext('2d');

let session = null; // the game being played, or null on the home screen

function show(overlay, title = '', detail = '') {
  for (const id of ['message', 'finish']) $(id).hidden = id !== overlay;
  if (overlay === 'message') {
    $('message-title').textContent = title;
    $('message-detail').textContent = detail;
  }
}

function goHome() {
  stopMusic();
  if (session) {
    cancelAnimationFrame(session.frame);
    session.stopCamera?.();
    session = null;
  }
  $('game').hidden = true;
  $('home').hidden = false;
  show(null);
}

async function play(name) {
  goHome();
  unlockSound();
  const mine = session = { name, game: GAMES[name](sounds), moves: new Moves(), pose: null, keys: { jumped: false, squatting: false, lane: 0 }, fx: new Effects(), seen: 0, streak: 0, status: null, last: null, finishedAt: null };
  $('home').hidden = true;
  $('game').hidden = false;
  $('keys-note').hidden = true;
  video.hidden = false;
  mine.game.draw(g);
  show('message', 'Getting ready…', 'Starting the camera');
  try {
    const stop = await openCamera(video);
    if (session !== mine) return stop();
    mine.stopCamera = stop;
    const pose = await createPose();
    if (session !== mine) return;
    mine.pose = pose;
  } catch (err) {
    if (session !== mine) return;
    console.error(err);
    mine.stopCamera?.();
    video.hidden = true;
    $('keys-note').hidden = false;
  }
  show(null);
  startMusic();
  mine.frame = requestAnimationFrame(tick);
}

function tick(now) {
  const s = session;
  if (!s) return;
  s.frame = requestAnimationFrame(tick);
  const dt = s.last === null ? 0 : Math.min(0.1, (now - s.last) / 1000);
  s.last = now;

  let jumped = s.keys.jumped;
  s.keys.jumped = false;
  if (s.pose) {
    const points = s.pose.detect(video, now);
    if (points !== undefined) {
      s.status = s.moves.update(toBody(points, video.videoWidth / video.videoHeight), now);
      jumped ||= s.status.jumped;
    }
  }
  const squatting = s.keys.squatting || Boolean(s.status?.squatting);

  const lane = s.keys.lane || (s.status?.lane ?? 0);

  if (s.finishedAt !== null) {
    if (jumped && now - s.finishedAt > 3000) play(s.name);
    return;
  }

  // The game waits while we cannot see her.
  const state = s.pose ? s.status?.state ?? 'lost' : 'ready';
  if (state === 'lost' && !jumped) return show('message', 'Where are you?', 'Step back so the camera can see your head and knees');
  if (state === 'calibrating') {
    const hint = s.status.hint;
    if (hint === 'back') return show('message', 'Step back a little', '');
    if (hint === 'closer') return show('message', 'Come a little closer', '');
    if (hint === 'middle') return show('message', 'Stand in the middle', '');
    return show('message', 'Stand tall and still', '●'.repeat(1 + Math.floor(s.status.progress * 4)));
  }
  show(null);
  // How far sideways she is, in torso lengths, for smooth steering.
  const side = s.keys.lane ? s.keys.lane * 0.7 : s.status?.side ?? 0;
  s.game.update(dt, { jumped, squatting, lane, side });
  // Celebrate each new result, in every game.
  while (s.seen < s.game.results.length) {
    if (s.game.results[s.seen++]) s.fx.cheer(++s.streak);
    else { s.streak = 0; s.fx.bump(); }
  }
  s.fx.update(dt);
  g.save();
  s.fx.shakeStage(g);
  s.game.draw(g);
  s.fx.draw(g);
  g.restore();
  if (s.game.done) finish(s, now);
}

function finish(s, now) {
  s.finishedAt = now;
  stopMusic();
  const stars = s.game.summary?.stars ?? s.game.results.filter(Boolean).length;
  $('finish-stars').textContent = '★'.repeat(stars) || '☆';
  $('finish-score').textContent = s.game.summary?.line ?? '';
  show('finish');
  sounds.win();
}

// The home screen wall is painted here, so there are no image files to load.
$('home').style.backgroundImage = `linear-gradient(#0006, #000a), url(${brickWall(640, 480).toDataURL()})`;

for (const icon of document.querySelectorAll('[data-game]')) icon.addEventListener('click', () => play(icon.dataset.game));
$('home-button').addEventListener('click', goHome);
$('finish-home').addEventListener('click', goHome);
$('again').addEventListener('click', () => play(session.name));
$('mute').addEventListener('click', () => { $('mute').classList.toggle('off', toggleMute()); });

// Keyboard: for grown-ups testing, or if there is no camera.
addEventListener('keydown', (e) => {
  if (e.key === 'Escape') goHome();
  if (!session || e.repeat) return;
  if (e.key === 'ArrowUp') { session.keys.jumped = true; e.preventDefault(); }
  if (e.key === 'ArrowDown') { session.keys.squatting = true; e.preventDefault(); }
  if (e.key === 'ArrowLeft') session.keys.lane = Math.max(-1, session.keys.lane - 1);
  if (e.key === 'ArrowRight') session.keys.lane = Math.min(1, session.keys.lane + 1);
});
addEventListener('keyup', (e) => {
  if (session && e.key === 'ArrowDown') session.keys.squatting = false;
});
