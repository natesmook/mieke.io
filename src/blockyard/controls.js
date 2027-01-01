// Turns "where is her hand" into game actions, using only big, simple movements:
// move a hand to aim, hold it still to break or build, raise it to walk, move it
// to a side to turn. No finger shapes are needed. A fist is only a shortcut.
export const EDGE = { left: 0.18, right: 0.82, top: 0.17 };
const STILL = 0.08;      // a small hand may wobble this much and still be "still"
const SETTLE = 0.3;      // still this long before the ring appears
const DWELL = 1.2;       // then the ring takes this long to fill
const HOLD = 0.6;        // a fist acts a bit sooner
const FLICKER = 0.25;    // the fist may drop out this long without resetting

const clamp = (v) => Math.max(0, Math.min(1, v));

// Camera picture to screen: mirrored, and only the middle of the picture is
// needed, so she never has to reach to the very edge.
export function toScreen(x, y) {
  return { u: clamp((1 - x - 0.18) / 0.64), v: clamp((y - 0.22) / 0.56) };
}

export class Controls {
  constructor() {
    this.u = 0.5;
    this.v = 0.5;
    this.present = false;
    this.rest();
  }

  rest() {
    this.anchor = null;  // where the hand came to rest
    this.still = 0;
    this.spent = false;  // already acted here: move away to act again
    this.held = 0;
    this.gap = 0;
    this.fired = false;
  }

  // hand: { u, v, fist } or null. mode: 'break' or 'build'.
  update(hand, dt, mode = 'break') {
    const out = { turn: 0, walk: 0, action: null, progress: 0, u: this.u, v: this.v, present: Boolean(hand) };
    if (!hand) {
      this.present = false;
      this.rest();
      return out;
    }
    if (hand.fist) this.gap = 0;
    else this.gap += dt;
    const fist = hand.fist || (this.held > 0 && this.gap < FLICKER);

    // Aim stays put while a fist is closing, so the target does not slip.
    if (!fist) {
      const a = this.present ? Math.min(1, dt * 9) : 1;
      this.u += (hand.u - this.u) * a;
      this.v += (hand.v - this.v) * a;
    }
    this.present = true;
    out.u = this.u;
    out.v = this.v;

    if (fist) {
      this.anchor = { u: this.u, v: this.v };
      this.still = 0;
      if (!this.fired) {
        this.held += dt;
        out.progress = Math.min(1, this.held / HOLD);
        if (this.held >= HOLD) { out.action = mode; this.fired = true; }
      }
      this.spent = this.fired;
      return out;
    }
    this.held = 0;
    this.fired = false;

    // Sides turn, top walks forward. The bottom is left for the toolbar.
    if (this.u < EDGE.left) out.turn = -(EDGE.left - this.u) / EDGE.left;
    if (this.u > EDGE.right) out.turn = (this.u - EDGE.right) / (1 - EDGE.right);
    if (this.v < EDGE.top) out.walk = 1;
    if (out.turn || out.walk) {
      this.anchor = null;
      this.still = 0;
      return out;
    }

    if (!this.anchor || Math.hypot(this.u - this.anchor.u, this.v - this.anchor.v) > STILL) {
      this.anchor = { u: this.u, v: this.v };
      this.still = 0;
      this.spent = false;
    } else if (!this.spent) {
      this.still += dt;
      out.progress = clamp((this.still - SETTLE) / DWELL);
      if (out.progress >= 1) {
        out.action = mode;
        out.progress = 0;
        this.spent = true;
      }
    }
    return out;
  }
}
