// Turns "where is her hand, is it a fist" into game actions. Kept very forgiving.
export const EDGE = { left: 0.18, right: 0.82, top: 0.17 };
const HOLD = 0.6;        // seconds a fist is held before it counts
const AGAIN = 0.7;       // a held fist keeps breaking at this pace
const FLICKER = 0.25;    // the gesture may drop out this long without resetting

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
    this.held = 0;
    this.gap = 0;
    this.fired = 0;
    this.present = false;
  }

  // hand: { u, v, fist, thumb } or null. mode: 'break' or 'build'.
  update(hand, dt, mode = 'break') {
    const out = { turn: 0, walk: 0, action: null, progress: 0, u: this.u, v: this.v, present: Boolean(hand) };
    if (!hand) {
      this.present = false;
      this.held = 0;
      this.fired = 0;
      return out;
    }
    const pressing = hand.fist || hand.thumb;
    if (pressing) this.gap = 0;
    else this.gap += dt;
    const active = pressing || (this.held > 0 && this.gap < FLICKER);

    // Aim stays put while the fist is closing, so the target does not slip.
    if (!active) {
      const a = this.present ? Math.min(1, dt * 9) : 1;
      this.u += (hand.u - this.u) * a;
      this.v += (hand.v - this.v) * a;
    }
    this.present = true;
    out.u = this.u;
    out.v = this.v;

    if (!active) {
      this.held = 0;
      this.fired = 0;
      // Sides turn, top walks forward. The bottom is left for the toolbar.
      if (this.u < EDGE.left) out.turn = -(EDGE.left - this.u) / EDGE.left;
      if (this.u > EDGE.right) out.turn = (this.u - EDGE.right) / (1 - EDGE.right);
      if (this.v < EDGE.top) out.walk = 1;
      return out;
    }

    const action = hand.thumb ? 'build' : mode;
    const wait = this.fired ? AGAIN : HOLD;
    // Breaking repeats; building needs the hand opened again.
    if (this.fired && action === 'build') return out;
    this.held += dt;
    out.progress = Math.min(1, this.held / wait);
    if (this.held >= wait) {
      out.action = action;
      this.fired += 1;
      this.held = 0.0001;
    }
    return out;
  }
}
