// Confetti, shout-outs and screen shake shared by all the games.
import { W, star } from './art.js';

const WORDS = ['Nice!', 'Yay!', 'Wow!', 'Super!'];
const COLOURS = ['#ffd23f', '#ff5d8f', '#4cc9f0', '#7bea5b', '#b388ff'];

export class Effects {
  constructor() {
    this.bits = [];
    this.word = null;
    this.shake = 0;
  }

  cheer(streak) {
    this.word = { text: streak >= 3 ? `${streak} in a row!` : WORDS[streak % WORDS.length], age: 0 };
    for (let i = 0; i < Math.min(90, 30 + streak * 8); i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 200 + Math.random() * 500;
      this.bits.push({ x: W / 2, y: 300, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed - 200, age: 0, colour: COLOURS[i % COLOURS.length] });
    }
  }

  bump() { this.shake = 0.35; }

  update(dt) {
    this.shake = Math.max(0, this.shake - dt);
    for (const b of this.bits) {
      b.age += dt;
      b.vy += 900 * dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
    }
    this.bits = this.bits.filter((b) => b.age < 1.2);
    if (this.word && (this.word.age += dt) > 1) this.word = null;
  }

  shakeStage(g) {
    if (this.shake > 0) g.translate((Math.random() - 0.5) * 50 * this.shake, (Math.random() - 0.5) * 50 * this.shake);
  }

  draw(g) {
    for (const b of this.bits) star(g, b.x, b.y, 11 * (1 - b.age / 1.4), b.colour);
    if (!this.word) return;
    const pop = Math.min(1, this.word.age * 6);
    g.save();
    g.translate(W / 2, 150);
    g.scale(0.5 + pop * 0.5, 0.5 + pop * 0.5);
    g.font = 'bold 76px system-ui, sans-serif';
    g.textAlign = 'center';
    g.lineWidth = 12;
    g.lineJoin = 'round';
    g.strokeStyle = '#23303a';
    g.strokeText(this.word.text, 0, 0);
    g.fillStyle = '#ffd23f';
    g.fillText(this.word.text, 0, 0);
    g.restore();
  }
}
