// Turns shoulder and hip positions into "jump", "squat" and a lane (-1, 0, 1). Nothing is stored.
// Distances are in torso lengths, so how far away she stands matters less.
export const TUNING = {
  calibrateMs: 1500,
  stillness: 0.12,     // most the hips may wander while calibrating
  minTorso: 0.08,      // smaller than this: too far away
  maxTorso: 0.42,      // bigger than this: too close
  maxHipY: 0.82,       // lower than this: no room to see a squat
  jumpRise: 0.15,
  jumpShoulderRise: 0.12,
  jumpWithinMs: 700,   // a jump is quick; a slow rise is not one
  standBand: 0.08,
  laneStep: 0.55,      // step this far sideways to change lane
  laneBack: 0.3,       // come back this close to return to the middle
  offCentre: 0.17,     // calibrate only near the middle of the picture
  squatDrop: 0.35,
  squatRelease: 0.2,
  squatHoldMs: 200,    // so the dip before a jump does not count
  afterJumpMs: 500,    // so the landing does not count
  lostMs: 500,
  forgetMs: 3000,
  stuckMs: 8000,       // away from "standing" this long: calibrate again
};

export class Moves {
  constructor(tuning = TUNING) {
    this.t = tuning;
    this.reset();
  }

  reset() {
    this.base = null;
    this.lane = 0;
    this.samples = [];
    this.squatting = false;
    this.squatSince = null;
    this.armed = true;
    this.lastStand = -Infinity;
    this.lastJump = -Infinity;
    this.lastSeen = null;
    this.awaySince = null;
    this.prevNow = null;
  }

  result(state, extra = {}) {
    return { state, jumped: false, squatting: this.squatting, lane: this.lane, side: 0, progress: 0, hint: null, ...extra };
  }

  update(body, now) {
    const t = this.t;
    const dt = this.prevNow === null ? 0 : now - this.prevNow;
    this.prevNow = now;

    if (!body) {
      this.samples = [];
      const gone = this.lastSeen === null ? Infinity : now - this.lastSeen;
      if (gone < t.lostMs) return this.result(this.base ? 'ready' : 'calibrating');
      this.squatting = false;
      this.squatSince = null;
      this.lane = 0;
      if (gone > t.forgetMs) this.base = null;
      return this.result('lost');
    }
    this.lastSeen = now;

    const torso = body.hipY - body.shoulderY;
    if (!this.base) return this.calibrate(body, torso, now);

    const rise = (this.base.hipY - body.hipY) / this.base.torso;
    const shoulderRise = (this.base.shoulderY - body.shoulderY) / this.base.torso;
    const size = torso / this.base.torso;
    const sameDistance = size > 0.75 && size < 1.25;
    const standing = Math.abs(rise) < t.standBand && sameDistance;

    let jumped = false;
    if (standing) {
      this.lastStand = now;
      this.armed = true;
    } else if (this.armed && sameDistance && rise > t.jumpRise && shoulderRise > t.jumpShoulderRise
               && now - this.lastStand < t.jumpWithinMs) {
      jumped = true;
      this.armed = false;
      this.lastJump = now;
      this.squatting = false;
    }

    // Leaning forward shortens the torso in a real squat, so only "bigger" rules one out.
    if (-rise > t.squatDrop && size < 1.25 && now - this.lastJump > t.afterJumpMs) {
      this.squatSince ??= now;
      if (now - this.squatSince >= t.squatHoldMs) this.squatting = true;
    } else if (-rise < t.squatRelease || size >= 1.25) {
      this.squatting = false;
      this.squatSince = null;
    } else if (!this.squatting) {
      this.squatSince = null;
    }

    // The camera picture is not mirrored: her right is the picture's left.
    const side = ((this.base.x ?? 0) - (body.x ?? 0)) / this.base.torso;
    if (side > t.laneStep) this.lane = 1;
    else if (side < -t.laneStep) this.lane = -1;
    else if (Math.abs(side) < t.laneBack) this.lane = 0;

    // Follow slow drift (she shuffles closer or further).
    if (Math.abs(rise) < 0.1 && !this.squatting) {
      const a = Math.min(1, dt / 2000);
      this.base.hipY += (body.hipY - this.base.hipY) * a;
      this.base.shoulderY += (body.shoulderY - this.base.shoulderY) * a;
      this.base.torso += (torso - this.base.torso) * a;
      if (Math.abs(side) < 0.2) this.base.x += ((body.x ?? 0) - this.base.x) * a;
    }

    if (standing || jumped) this.awaySince = null;
    else {
      this.awaySince ??= now;
      if (now - this.awaySince > t.stuckMs) { this.base = null; this.samples = []; this.squatting = false; this.awaySince = null; }
    }

    return this.result('ready', { jumped, side });
  }

  calibrate(body, torso, now) {
    const t = this.t;
    const hint = torso < t.minTorso ? 'closer' : torso > t.maxTorso || body.hipY > t.maxHipY ? 'back'
      : Math.abs((body.mid ?? 0.5) - 0.5) > t.offCentre ? 'middle' : null;
    if (hint) {
      this.samples = [];
      return this.result('calibrating', { hint });
    }
    this.samples.push({ now, hipY: body.hipY, shoulderY: body.shoulderY, x: body.x ?? 0 });
    const hips = this.samples.map((s) => s.hipY);
    if (Math.max(...hips) - Math.min(...hips) > t.stillness * torso) this.samples = this.samples.slice(-1);
    const span = now - this.samples[0].now;
    if (span >= t.calibrateMs && this.samples.length >= 5) {
      const mean = (key) => this.samples.reduce((sum, s) => sum + s[key], 0) / this.samples.length;
      const hipY = mean('hipY');
      const shoulderY = mean('shoulderY');
      this.base = { hipY, shoulderY, torso: hipY - shoulderY, x: mean('x') };
      this.lane = 0;
      this.samples = [];
      this.lastStand = now;
      this.armed = true;
      return this.result('ready', { progress: 1 });
    }
    return this.result('calibrating', { progress: Math.min(1, span / t.calibrateMs) });
  }
}
