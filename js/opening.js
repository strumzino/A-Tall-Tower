'use strict';
/* opening.js: how a climb begins. A road through the storm, the tower far off, the camera travelling in and then
   up through all seven skies without finding a top. After that the fella walks up to the door.
   The ground is a flat texture sampled row by row, the way 16-bit consoles did it. */

const DEEP = 330; // how many floor pixels fit in one step of depth
const Opening = {
  on: false, t: 0, day: 1, done: null, key: '', far0: 15, near: 1.62, cap: '', rang: -1,
  /* seconds: travel, a beat at the foot, looking up, holding there */
  T: { go: 5, beat: .7, up: 6.2, hold: 2 },

  play(day, done) { Object.assign(this, { on: true, t: 0, day, done, rang: -1, sky: -1, cap: null }); game.classList.add('cine'); $('#cine').hidden = false; this.say(''); Snd.play('far'); $('#skip').focus({ preventScroll: true }); },
  stop() { if (!this.on) return; this.on = false; this.done = null; this.say(''); Object.assign(this, { key: '', spire: null, mips: null, flat: null, img: null, buf: null }); Sky.key = ''; Sky.kept.clear(); },
  end() { const f = this.done; this.done = null; if (f) { this.say(''); f(); } },
  say(text) { if (text === this.cap) return; this.cap = text; const p = $('#cap'); p.textContent = text; p.classList.remove('in'); void p.offsetWidth; if (text) p.classList.add('in'); },

  /* ---------- pieces painted once ---------- */
  fit() {
    const V = Tower.V, k = [V.W, V.H, V.fy, V.cx].join(); if (k === this.key) return; this.key = k; this.hy = V.fy - HORIZON; const h = V.H - this.hy;
    this.flat = document.createElement('canvas'); this.flat.width = V.W; this.flat.height = h; this.fx = this.flat.getContext('2d'); this.img = this.fx.createImageData(V.W, h); this.buf = new Uint32Array(this.img.data.buffer); this.drawn = -1; this.spire = null; this.mips = null; this.line = null;
    this.turf ||= this.levels(128, 128, (x, y) => { const m = v => Math.abs((v + 64) % 128 - 64), n = noise(m(x) / 11 + 2, m(y) / 13) * .6 + noise(m(x) / 3, m(y) / 3 + 5) * .4; return [ramp(n > .62 ? '#55713f' : n > .36 ? '#466139' : '#4c4a36'), .3 + n * .3 + (hash(x, y) - .5) * .34]; });
    this.slabs ||= this.levels(128, 128, (x, y) => { const r = Math.floor(y / 16), X = x + (r & 1) * 13 + hash(r, 7) * 9, c = Math.floor(X / 26), e = y % 16 < 1.6 || X % 26 < 1.6, gone = hash(c, r + 40) < .2; return [ramp(gone ? noise(x / 3, y / 3) > .5 ? '#4f6a3a' : '#5a5240' : hash(c, r) < .3 ? '#7d7567' : '#8b8a7c'), gone ? .26 + noise(x / 2, y / 2) * .3 : e ? .2 + noise(x / 3, y / 3) * .2 : .5 + (hash(c + 5, r) - .5) * .24 + (noise(x / 3, y / 3) - .5) * .24]; });
    this.props ||= this.scenery();
  },
  /* a texture and its smaller copies, so the far ground does not flicker */
  levels(w, h, fn) {
    const g = new Pix(w, h); each(g, 0, 0, w, h, (x, y) => { const [R, t] = fn(x, y); g.raw(x, y, R, t, 255); }); light(g, WET, []); let a = g.c, W = w, H = h; const out = [];
    for (;;) { const u = new Uint32Array(W * H); for (let i = 0; i < u.length; i++) u[i] = 255 << 24 | a[i * 4 + 2] << 16 | a[i * 4 + 1] << 8 | a[i * 4]; out.push({ u, W, H }); if (W <= 4) return out; const w2 = W >> 1, h2 = H >> 1, b = new Uint8ClampedArray(w2 * h2 * 4); for (let y = 0; y < h2; y++) for (let x = 0; x < w2; x++) for (let n = 0; n < 3; n++) b[(y * w2 + x) * 4 + n] = (a[(y * 2 * W + x * 2) * 4 + n] + a[(y * 2 * W + x * 2 + 1) * 4 + n] + a[((y * 2 + 1) * W + x * 2) * 4 + n] + a[((y * 2 + 1) * W + x * 2 + 1) * 4 + n]) / 4; a = b; W = w2; H = h2; }
  },
  /* trees, bushes and stones along the road, each in three amounts of haze */
  scenery() {
    const make = (w, h, f) => { const g = new Pix(w, h); f(g); light(g, WET, []); return [0, .34, .62].map(k => { const c = g.canvas(), x = c.getContext('2d'); x.globalCompositeOperation = 'source-atop'; x.globalAlpha = k; x.fillStyle = '#4d5570'; x.fillRect(0, 0, w, h); return c; }); };
    const P = [...[3, 8, 13, 18].map(sd => make(170, 190, g => deadTree(g, 85, 184, 168, sd, '#3a3a45'))), ...[5, 11].map(sd => make(90, 46, g => { bush(g, 45, 43, 36, 32, sd, '#3a5a3f'); grass(g, 45, 45, 30, 12, sd); })), make(76, 40, g => { for (const [x, y, w, c] of [[4, 25, 19, 0], [22, 24, 17, 1], [38, 26, 21, 0], [12, 14, 18, 1], [29, 13, 15, 0], [61, 29, 11, 1]]) layerIn(g, q => q.box(x, y, w, 12, c ? '#82745f' : '#7c7f6f', { t: .5 + hash(x, y) * .16 })); moss(g, 0, 8, 76, 36, .5, '#5f8238', 6); grass(g, 37, 39, 34, 9, 4); }), make(46, 110, g => { PROP.stump(g, { x0: 0 }, 23, 106, STONE[0]); layerIn(g, q => q.col(23, 34, 100, 9, STONE[0].base, { fold: 3.4, fd: .1 })); g.cut((x, y) => y < 40 + noise(x / 4, 3) * 18); moss(g, 0, 0, 46, 110, .4, '#5f8238', 4); })];
    this.things = Array.from({ length: 74 }, (_, i) => { const s = i & 1 ? 1 : -1, k = hash(i, 21), kind = k < .5 ? i % 4 : k < .8 ? 4 + i % 2 : k < .92 ? 6 : 7; return { p: P[kind], at: .5 + i / 74 * 15.6 + hash(i, 22) * .3, x: s * (kind < 4 ? 104 + hash(i, 23) ** 1.5 * 430 : 66 + hash(i, 23) ** 1.3 * 360) }; }).sort((a, b) => b.at - a.at); return P;
  },
  /* smaller and smaller copies of the outside wall, hazier the smaller they are */
  shrink() {
    if (this.mips) return this.mips; const tw = Tower.tw, w = tw + PAD * 2, base = (c, n) => { const l = [c]; for (let k = 1; k < 5; k++) { const p = l[k - 1], q = document.createElement('canvas'); q.width = Math.max(1, Math.round(c.width / 2 ** k)); q.height = Math.max(1, Math.round(c.height / 2 ** k)); const x = q.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(p, 0, 0, q.width, q.height); l.push(q); } return n ? l.map((q, k) => { const d = document.createElement('canvas'); d.width = q.width; d.height = q.height; const x = d.getContext('2d'); x.drawImage(q, 0, 0); x.globalCompositeOperation = 'source-atop'; x.globalAlpha = [0, .06, .16, .3, .44][k]; x.fillStyle = '#4d5570'; x.fillRect(0, 0, d.width, d.height); return d; }) : l; };
    const two = si => { const c = document.createElement('canvas'); c.width = w; c.height = FH * 2; const x = c.getContext('2d'); x.drawImage(Tower.wall(STAGES[si].from + 1 + (STAGES[si].from & 1)), 0, 0); x.drawImage(Tower.wall(STAGES[si].from + 2 + (STAGES[si].from & 1)), 0, FH); return c; };
    return this.mips = { foot: base(Tower.foot(), 1), wall: base(two(0), 1), up: STAGES.map((_, i) => base(two(i))) };
  },
  /* pick the two nearest copies and blend them, so nothing pops while it grows */
  scaled(x, l, X, Y, w, h) { const k = clamp(Math.log2(l[0].width / w), 0, 4), a = Math.floor(k), f = k - a; x.imageSmoothingEnabled = w < l[0].width; x.drawImage(l[a], X, Y, w, h); if (f > .02 && a < 4) { x.globalAlpha = f; x.drawImage(l[a + 1], X, Y, w, h); x.globalAlpha = 1; } x.imageSmoothingEnabled = false; },

  /* ---------- the road ---------- */
  bend(v) { const k = clamp((v - 480) / 1500); return Math.sin(v / 560) * 230 * k * k * (3 - 2 * k) + DOOR.dx * clamp(1 - v / 420); }, // v: how far before the door
  ground(D) {
    if (Math.abs(D - this.drawn) < 1e-4) return this.flat; this.drawn = D; const { W, cx } = Tower.V, h = this.flat.height, b = this.buf, cam = this.bend(D * DEEP), hr = 0x55 << 16 | 0x4b << 8 | 0x47, HRB = hr & 0xff00ff, HG = hr & 0xff00;
    for (let y = 0; y < h; y++) {
      const z = HORIZON / (y + .6), v = (D - z) * DEEP, lv = clamp(Math.floor(Math.log2(z) + 1.2), 0, 5), T = this.turf[lv], R = this.slabs[lv], a = Math.min(236, Math.pow(clamp(z / 13), .62) * 262) | 0, ia = 256 - a, c = this.bend(Math.max(0, v)), vi = Math.floor(v) + 65536, half = v > 0 ? 27 + noise(v / 23, 3) * 15 : -1, tr = (vi >> lv & T.H - 1) * T.W, rr = (vi >> lv & R.H - 1) * R.W; let i = y * W;
      for (let X = 0; X < W; X++, i++) { const w = (X - cx) * z + cam, u = w - c, q = u < 0 ? -u : u, o = q < half + ((X * 7 + y * 13 & 7) - 3) * .7 ? R.u[rr + (Math.floor(u) + 4096 >> lv & R.W - 1)] : T.u[tr + (Math.floor(w) + 65536 >> lv & T.W - 1)]; b[i] = (((o & 0xff00ff) * ia + HRB * a) / 256 & 0xff00ff | ((o & 0xff00) * ia + HG * a) / 256 & 0xff00 | 0xff000000) >>> 0; }
    }
    this.fx.putImageData(this.img, 0, 0); return this.flat;
  },
  /* a black line of far trees where the land meets the sky */
  edge() { if (this.line) return this.line; const { W } = Tower.V, g = new Pix(W, 30); for (let i = 0; i < W / 5; i++) { const x = i * 5 + hash(i, 1) * 4, h = 5 + noise(i / 5, 2) * 13; layerIn(g, q => q.ball(x, 29, 3.4 + hash(i, 3) * 2.4, h, '#2b3444', { g: .3, o: -.05 }), { line: false }); if (i % 9 === 4) deadTree(g, x, 29, 24, i, '#2b2c3a'); } return this.line = g.canvas(); },
  /* everything seen from the road, D steps away from the tower. up: how far the view has tilted, in pixels */
  road(x, D, t, dt, up = 0) {
    this.fit(); const { W, H, cx: mid, TW } = Tower.V, hy = this.hy + up, sc = 1 / D, M = this.shrink(), cam = this.bend(D * DEEP), cx = mid - cam * sc; Sky.back(x, up, t, dt); if (hy - 30 < H) x.drawImage(this.edge(), 0, Math.round(hy) - 28);
    const tower = () => { if (up) return; const w = (TW + PAD * 2) * sc, fw = M.foot[0].width * sc, b = hy + (HORIZON - 9) * sc, h2 = FH * 2 * sc, top = b - (FEET - 9) * sc; this.scaled(x, M.foot, cx - fw / 2, top, fw, M.foot[0].height * sc); for (let y = top - h2 + .5 * sc; y > -h2; y -= h2) this.scaled(x, M.wall, cx - w / 2, y, w, h2 + .6); };
    const veil = () => { if (D < 5) return; x.globalAlpha = clamp((D - 5) / 8) * .9; for (const [k, dx, y, v] of [[3, -34, .22, 1.6], [2, 6, .5, 1.1], [3, -20, .71, 1.4]]) { const c = Sky.sheet(0)[k]; x.drawImage(c, Math.round(cx + dx + (calm ? 0 : Math.sin(t * .11 * v + k) * 26) - c.width / 2), Math.round(this.hy * y - c.height / 2)); } x.globalAlpha = 1; };
    if (hy < H) x.drawImage(this.ground(D), 0, Math.round(hy)); let seen = false;
    for (const o of this.things) { const z = D - o.at * .97; if (!seen && z < D - .02 && o.at > 0) { tower(); veil(); seen = true; } if (z < .2 || z > 15) continue; const k = 1 / z, c = o.p[z > 7 ? 2 : z > 3.2 ? 1 : 0], w = c.width * k, h = c.height * k, X = mid + (o.x + this.bend(o.at * DEEP) - cam) * k - w / 2, Y = hy + HORIZON * k - h + 4 * k; if (X > W || X + w < 0 || Y > H) continue; x.imageSmoothingEnabled = k < 1; x.drawImage(c, Math.round(X), Math.round(Y), Math.round(w), Math.round(h)); }
    x.imageSmoothingEnabled = false; if (!seen) { tower(); veil(); }
  },

  /* ---------- the tower, looking up ---------- */
  /* one tall picture: as wide as the tower at the foot, a thread at the top. Painted a few hundred rows at a time */
  climb(rows = 1e9) {
    const { H, TW, fy } = Tower.V, M = this.shrink(), sc = 1 / this.near, w0 = TW * sc, off = fy - (this.hy + (HORIZON - 9) * sc), tall = Math.ceil(this.hy + (HORIZON - 9) * sc + this.peak() + 6), still = this.hy + 40;
    let S_ = this.spire; if (!S_) { const c = document.createElement('canvas'); c.width = Math.ceil(w0 + 30); c.height = tall; S_ = this.spire = { c, x: c.getContext('2d'), h: 0, v: 0, tall }; S_.x.imageSmoothingQuality = 'high'; }
    const { c, x } = S_, end = Math.min(tall, S_.h + rows);
    for (; S_.h < end; S_.h++) {
      const h = S_.h, q = Math.max(0, h - still) / (tall - H - still), e = clamp((h - tall + H * 1.35) / (H * 1.35)), k = 1 / (1 + 10 * Math.pow(q, 1.35)) * (1 - .9 * Math.pow(e, 1.25)), s = sc * k, si = clamp(Math.floor((h + off + 46) / Sky.span), 0, 6), l = M.up[si], lv = clamp(Math.round(Math.log2(1 / s)), 0, 4), m = l[lv], r = m.width / l[0].width, w = l[0].width * s; S_.v += 1 / s;
      const row = (FH * 2 - 1 - (S_.v % (FH * 2))) * r; x.drawImage(m, 0, clamp(row, 0, m.height - 1), m.width, Math.max(1, Math.min(1 / s * r, m.height - row)), c.width / 2 - w / 2, tall - 1 - h, w, 1);
    }
    return S_.h >= tall;
  },
  peak() { return Sky.base(6) + 300; }, // how far up the camera ever looks
  look(x, k, t, dt) { // k: 0 level, 1 at the peak
    const up = k * this.peak(), { cx } = Tower.V, b = this.hy + (HORIZON - 9) / this.near + up; this.road(x, this.near, t, dt, up); this.climb(); const { c, tall } = this.spire, f = (FEET - 9) / this.near;
    x.drawImage(c, Math.round(cx - c.width / 2), Math.round(b - tall)); if (b - f < Tower.V.H) { const M = this.shrink().foot, w = M[0].width / this.near; this.scaled(x, M, cx - w / 2, b - f, w, M[0].height / this.near); } Sky.front(x, up, t); return up;
  },

  /* the view behind the title and the first questions: the tower, very far away */
  far(x, t, dt) { this.fit(); this.road(x, this.far0, t, dt); Sky.weather(x, 0, t); this.climb(260); if ((this.wait = (this.wait || 0) + 1) % 5 === 0) Sky.warm(); },

  /* one frame of the opening */
  draw(x, dt, now) {
    this.fit(); const { go, beat, up, hold } = this.T, t = this.t += dt, a = go, b = a + beat, c = b + up, d = c + hold;
    if (calm) { if (t < 3.4) { this.say(this.day > 1 ? 'Day ' + this.day : 'Day 1'); return this.road(x, 7, 40, 0); } this.say('Nobody has ever found the top.'); this.look(x, 1, 40, 0); if (t > 7.4) this.end(); return; }
    if (t < b) { const e = clamp(t / a), k = e * e * (3 - 2 * e) * .55 + (1 - (1 - e) ** 3) * .45, D = this.far0 * Math.pow(this.near / this.far0, k); this.road(x, D, now, dt); Sky.weather(x, 0, now); this.climb(360); this.say(t > .5 && t < a - .3 ? 'Day ' + this.day.toLocaleString() : ''); const s = Math.floor(t * 2.3); if (t < a - .4 && s !== this.rang) { this.rang = s; Snd.play('step'); } return; }
    const e = clamp((t - b) / up), k = e < .5 ? 2 * e * e : 1 - (2 - 2 * e) ** 2 / 2, u = this.look(x, k, now, dt); Sky.weather(x, u, now); const i = Math.floor((u + 200) / Sky.span); if (t > b && i !== this.sky) { this.sky = i; Snd.play('sky', [0, 2, 4, 7, 9, 12, 16][clamp(i, 0, 6)]); } this.say(e > .3 && e < .8 ? 'Nobody has ever found the top.' : t > c + .15 && t < d ? 'You only need the next floor.' : ''); if (t >= d) this.end();
  }
};
