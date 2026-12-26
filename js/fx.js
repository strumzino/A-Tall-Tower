'use strict';
/* fx.js: chip sounds and pixel confetti */
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

const Snd = {
  on: true, ctx: null,
  /* notes: [frequency, start, length, wave, volume, slide to] */
  bank: {
    tap: [[520, 0, .05]], move: [[330, 0, .04, 'triangle', .1]], no: [[196, 0, .09], [147, .09, .14]],
    ok: [[523, 0, .06], [784, .06, .1]], coin: [[988, 0, .05], [1319, .05, .2]], tick: [[1180, 0, .025, 'square', .025]],
    hit: [[220, 0, .1, 'sawtooth', .09, 70], [90, 0, .12, 'square', .08, 40]], ko: [[330, 0, .5, 'sawtooth', .09, 40], [110, .08, .5, 'square', .08, 30]],
    chest: [[262, 0, .08], [330, .08, .08], [392, .16, .08], [523, .24, .08], [659, .32, .08], [784, .4, .3]],
    clear: [[523, 0, .09], [659, .09, .09], [784, .18, .09], [1047, .27, .28], [659, .27, .28, 'triangle', .08]],
    crit: [[784, 0, .05], [988, .05, .05], [1175, .1, .05], [1568, .15, .28]],
    level: [[392, 0, .1], [523, .1, .1], [659, .2, .1], [784, .3, .16], [659, .46, .08], [784, .54, .4], [523, .54, .4, 'triangle', .09], [262, .54, .4, 'triangle', .09]],
    buy: [[659, 0, .06], [880, .06, .06], [1319, .12, .2]], boon: [[440, 0, .1, 'triangle', .12], [660, .08, .1, 'triangle', .12], [990, .16, .34, 'triangle', .12]],
    pet: [[880, 0, .06, 'triangle', .12, 1200], [1100, .08, .08, 'triangle', .1, 1500]], jump: [[260, 0, .14, 'square', .05, 620]], ouch: [[240, 0, .2, 'sawtooth', .08, 90]],
    inhale: [[180, 0, 3.8, 'triangle', .06, 420]], exhale: [[420, 0, 4.6, 'triangle', .055, 150]], rest: [[392, 0, .3, 'triangle', .08], [330, .26, .3, 'triangle', .08], [262, .52, .6, 'triangle', .08]],
    step: [[150, 0, .04, 'triangle', .09]], door: [[92, 0, .5, 'sawtooth', .03, 66], [138, .12, .4, 'sawtooth', .02, 98], [70, .5, .14, 'square', .05, 40]],
    far: [[73, 0, 5, 'triangle', .07], [110, .6, 4.6, 'triangle', .045], [147, 1.8, 3.6, 'triangle', .035]], sky: [[392, 0, .5, 'triangle', .07], [588, .07, .7, 'triangle', .05]]
  },
  play(name, up = 0) {
    if (!this.on || !this.bank[name]) return;
    try {
      const c = this.ctx ||= new (window.AudioContext || window.webkitAudioContext)(); if (c.state === 'suspended') c.resume();
      for (const [f, s, d, w = 'square', v = .045, to] of this.bank[name]) {
        const o = c.createOscillator(), g = c.createGain(), t = c.currentTime + s, k = Math.pow(2, up / 12);
        o.type = w; o.frequency.setValueAtTime(f * k, t); if (to) o.frequency.exponentialRampToValueAtTime(to * k, t + d);
        g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + .008); g.gain.setValueAtTime(v, t + d * .6); g.gain.exponentialRampToValueAtTime(.0001, t + d);
        o.connect(g).connect(c.destination); o.start(t); o.stop(t + d + .02);
      }
    } catch { /* sound is a bonus, never a blocker */ }
  },
  buzz(p) { try { this.on && navigator.vibrate?.(p); } catch { } }
};

/* square confetti on a low-res canvas laid over whatever is on screen */
const PARTY = ['#ffcf3f', '#ff5f7e', '#3fd0e0', '#6fdc6a', '#ff9d3c', '#fff0dc', '#8f7bff'];
class Party {
  constructor(cv) { this.cv = cv; this.x = cv.getContext('2d'); this.p = []; this.run = false; }
  size() { const k = 3, w = Math.ceil(this.cv.clientWidth / k), h = Math.ceil(this.cv.clientHeight / k); if (this.cv.width !== w || this.cv.height !== h) { this.cv.width = w || 1; this.cv.height = h || 1; } }
  burst(n = 60, o = {}) {
    if (calm) return; this.size(); const W = this.cv.width, H = this.cv.height, cx = (o.x ?? .5) * W, cy = (o.y ?? .42) * H, pow = o.pow || 1;
    for (let i = 0; i < n; i++) { const a = o.up ? -Math.PI / 2 + (Math.random() - .5) * 1.1 : Math.random() * 6.283, v = (40 + Math.random() * 130) * pow; this.p.push({ x: cx, y: cy, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 50, s: 1 + (Math.random() * 3 | 0), c: (o.cols || PARTY)[Math.random() * (o.cols || PARTY).length | 0], life: .9 + Math.random() * 1.3, spin: Math.random() * 9, img: o.img }); }
    this.go();
  }
  rain(n = 90) { if (calm) return; this.size(); const W = this.cv.width; for (let i = 0; i < n; i++) this.p.push({ x: Math.random() * W, y: -Math.random() * 90, vx: (Math.random() - .5) * 26, vy: 30 + Math.random() * 40, s: 2 + (Math.random() * 2 | 0), c: PARTY[Math.random() * PARTY.length | 0], life: 3 + Math.random() * 1.5, spin: Math.random() * 9, g: 22 }); this.go(); }
  go() { if (this.run) return; this.run = true; let last = performance.now(); const f = t => { const dt = Math.min(.05, (t - last) / 1000); last = t; this.step(dt); if (this.p.length) requestAnimationFrame(f); else { this.run = false; this.x.clearRect(0, 0, this.cv.width, this.cv.height); } }; requestAnimationFrame(f); }
  step(dt) {
    const x = this.x; x.clearRect(0, 0, this.cv.width, this.cv.height);
    this.p = this.p.filter(p => (p.life -= dt) > 0 && p.y < this.cv.height + 8);
    for (const p of this.p) {
      p.vy += (p.g ?? 210) * dt; p.vx *= 1 - .8 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.spin += dt * 9; x.globalAlpha = Math.min(1, p.life * 3);
      if (p.img) x.drawImage(p.img, Math.round(p.x) - 5, Math.round(p.y) - 5, 10, 10);
      else { x.fillStyle = p.c; const w = Math.max(1, Math.round(p.s * Math.abs(Math.cos(p.spin)))); x.fillRect(Math.round(p.x), Math.round(p.y), w, p.s); }
    }
    x.globalAlpha = 1;
  }
}
