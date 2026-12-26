'use strict';
/* sky.js: the seven skies around the tower, one for each stage of getting over an addiction.
   The day ranges follow the stages used in recovery programmes, then the terms researchers use for long-term remission.
   They are rough guides. `from` is the first floor under that sky, and the floor before it always holds a boss. */

const STAGES = [
  { id: 'storm', name: 'The Storm', doc: 'Withdrawal', from: 0, when: 'Days 1 to 14',
    feel: 'Your body is clearing out. Cravings, bad sleep, low energy and a short fuse are all common, and the first days are often the hardest.', tip: 'Water, food, rest, and someone to text. That is a full day here.' },
  { id: 'pink', name: 'The Pink Cloud', doc: 'The honeymoon', from: 15, when: 'Days 15 to 45',
    feel: 'Energy and hope come back, and it can feel like the whole thing is solved.', tip: 'Enjoy it. Keep the habits that got you up here, because the next sky is greyer.' },
  { id: 'wall', name: 'The Long Grey', doc: 'The wall', from: 46, when: 'Days 46 to 120',
    feel: 'Flat moods, foggy thinking and old cravings often turn up again here. It is a known stretch, not a sign that you are failing.', tip: 'Do the boring things on repeat, and tell someone if it gets heavy.' },
  { id: 'clear', name: 'Clear Skies', doc: 'Adjustment', from: 121, when: 'Days 121 to 180',
    feel: 'The fog starts to lift. Moods settle, and the days feel more like your own.', tip: 'Old places and old friends can still pull. Have a plan for them.' },
  { id: 'gold', name: 'Golden Hour', doc: 'Resolution', from: 181, when: 'Days 181 to 365',
    feel: 'Quitting takes up less of the day, which leaves room for the rest of your life.', tip: 'Fill that room with things you actually like.' },
  { id: 'aurora', name: 'Northern Lights', doc: 'Sustained remission', from: 366, when: 'Years 1 to 5',
    feel: 'Past a year, clinicians call this sustained remission. The climb is steadier up here.', tip: 'Someone further down could use a light. You know the way now.' },
  { id: 'stars', name: 'The Stars', doc: 'Stable remission', from: 1826, when: '5 years and up',
    feel: 'Past five years, researchers call it stable. The tower keeps going, and so do you.', tip: 'Look down once in a while. You climbed all of that.' }
];
const stageAt = f => { let i = STAGES.length - 1; while (i && STAGES[i].from > f) i--; return i; };
const HIGH = 4; // metres to a floor
const height = f => /^en-US/i.test(navigator.language || '') ? `${Math.round(f * HIGH * 3.281).toLocaleString()} ft up` : `${(f * HIGH).toLocaleString()} m up`;

/* colours from the bottom of each sky to its top; R and U are the lit side and the underside of its clouds */
const SKIES = [
  { stops: [[0, '#6b7280'], [.1, '#4d5570'], [.34, '#333a5e'], [.7, '#22264a'], [1, '#1a1c3c']], R: '#4d5578', U: '#2b2f52', far: '#3a3f63' },
  { stops: [[0, '#ffe2b4'], [.13, '#ffc0b2'], [.36, '#f794c0'], [.68, '#c084dc'], [1, '#9288e2']], R: '#ffc4d8', U: '#e08cc0', far: '#f9a9cb' },
  { stops: [[0, '#b1b6bd'], [.3, '#9fa6b0'], [.65, '#8a929f'], [1, '#7d8695']], R: '#b0b6bf', U: '#8b93a0', far: '#a4abb5' },
  { stops: [[0, '#eafaff'], [.18, '#bfe8fc'], [.48, '#7cc6f5'], [.8, '#4699e6'], [1, '#3683d8']], R: '#e4f1fd', U: '#8fbfea', far: '#d3edfc' },
  { stops: [[0, '#fff2ae'], [.16, '#ffd97f'], [.42, '#ffb061'], [.72, '#ef8068'], [1, '#bb6482']], R: '#ffd98e', U: '#e8905f', far: '#ffc47e' },
  { stops: [[0, '#477fa8'], [.13, '#335c94'], [.42, '#213672'], [.78, '#152050'], [1, '#0f153e']], R: '#6f97cf', U: '#35568f', far: '#2f5189' },
  { stops: [[0, '#3a3f96'], [.08, '#292569'], [.32, '#1b124e'], [.7, '#100c34'], [1, '#090820']], R: '#6a68c8', U: '#39347f', far: '#2a2466' }
];
/* the cloud banks the tower passes through between one sky and the next: [lit by the sky above, shaded by the sky below] */
const BANKS = [null, ['#ffbccf', '#3b3e63'], ['#bfc4cb', '#d39cc4'], ['#e6f1fb', '#8b94a2'], ['#ffe3a4', '#a9cfee'], ['#86a9dc', '#e6a284'], ['#7a7ade', '#3a62a0']];
const BANK = 104, TRAVEL = 190;

/* a smooth run of colours in dithered steps, written straight to the pixels because skies are big */
function gradient(g, y0, y1, stops, steps = 22) {
  const S = stops.map(([k, c]) => [k, hex(c)]), T = [];
  for (let i = 0; i <= steps; i++) { const k = i / steps; let j = 0; while (j < S.length - 2 && S[j + 1][0] < k) j++; const [a, A] = S[j], [b, B] = S[j + 1], m = clamp((k - a) / (b - a || 1)); T.push(A.map((v, n) => lerp(v, B[n], m))); }
  for (let y = Math.max(0, y0 | 0); y < Math.min(g.h, y1); y++) { const k = (y1 - y) / (y1 - y0) * steps; for (let x = 0; x < g.w; x++) { const c = T[clamp(Math.round(k + BAYER[(y & 3) * 4 + (x & 3)]), 0, steps)], i = (y * g.w + x) * 4; g.c[i] = c[0]; g.c[i + 1] = c[1]; g.c[i + 2] = c[2]; g.c[i + 3] = 255; } }
}

/* one round lobe of cloud: R where the light falls, U underneath */
function lobe(g, cx, cy, rx, ry, R, U, k0, o = 0, clip) {
  for (let y = Math.ceil(cy - ry); y <= cy + ry; y++) for (let x = Math.ceil(cx - rx); x <= cx + rx; x++) {
    const u = (x - cx) / rx, v = (y - cy) / ry, q = u * u + v * v; if (q > 1 || clip && !clip(x, y)) continue;
    const z = Math.sqrt(1 - q), l = -u * .34 - v * .62 + z * .34, b = BAYER[((y & 3) << 2) + (x & 3)];
    if (v * .55 + u * .16 + k0 - z * .1 + b * .42 > .5) g.raw(x, y, U, .62 + l * .34 + o * .6, 255); else g.raw(x, y, R, .5 + l * .42 + o, 255);
  }
}
/* a heap of lobes on a flat base, lit from above */
function puff(w, h, seed, R, U, o = 0) {
  const g = new Pix(w, h), r = rng(seed * 97 + 11), L = [], n = Math.max(4, Math.round(w / h * 2.6)), A = ramp(R), B = ramp(U), base = h * .88;
  for (let i = 0; i < n; i++) { const u = (i + .5) / n, a = Math.pow(Math.sin(u * Math.PI), .75), q = h * (.13 + .13 * a + r() * .07); L.push([w * (.11 + .78 * u) + (r() - .5) * w * .05, Math.max(q + 1, base - q * .5 - a * h * (.2 + r() * .32)), q]); }
  for (let i = 0; i < n * 2.4; i++) { const u = r(), a = Math.sin(u * Math.PI), q = h * (.08 + r() * .11 + a * .03); L.push([w * (.09 + .82 * u), base - q * .4 - a * h * r() * .42, q]); }
  L.sort((a, b) => a[1] - b[1]);
  for (const [x, y, q] of L) lobe(g, clamp(x, q * 1.15 + 1, w - q * 1.15 - 2), y, q * 1.15, q, A, B, clamp((y - h * .5) / (h * .5)) * .55, o + (.5 - y / h) * .1, (X, Y) => Y < base + (noise(X / 7 + seed, 3) - .5) * h * .09);
  return g;
}
/* one bank of cloud that repeats sideways and melts away underneath */
function bank(w, h, seed, [R, U]) {
  const g = new Pix(w, h), r = rng(seed * 31 + 5), L = [], A = ramp(R), B = ramp(U);
  for (let i = 0; i < w / 6; i++) { const q = 8 + r() * 13; L.push([r() * w, lerp(q + 9, h * .86, r()), q]); }
  for (let i = 0; i < w / 15; i++) { const q = 11 + r() * 9; L.push([i * 15 + r() * 9, q + 2 + r() * 15, q]); }
  L.sort((a, b) => a[1] - b[1]); each(g, 0, h * .3 | 0, w, h, (x, y) => (y - h * .3) / (h * .2) + BAYER[(y & 3) * 4 + (x & 3)] > .5 && g.raw(x, y, B, .62 - (y / h - .3) * .16, 255));
  for (const [x, y, q] of L) for (const X of [x, x - w, x + w]) if (X + q * 1.2 > 0 && X - q * 1.2 < w) lobe(g, X, y, q * 1.18, q, A, B, clamp((y - h * .22) / (h * .5)) * .72, .06 - y / h * .16);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const k = (y - h * .66) / (h * .34); if (k > 0 && k + BAYER[(y & 3) * 4 + (x & 3)] > .5) g.c[(y * w + x) * 4 + 3] = 0; }
  return g.canvas();
}

/* ---------- what each sky has in it, painted once ---------- */
const mix = (g, x, y, c, k) => { x |= 0; y |= 0; if (x < 0 || y < 0 || x >= g.w || y >= g.h || k <= 0) return; const i = (y * g.w + x) * 4; if (!g.c[i + 3]) return; for (let n = 0; n < 3; n++) g.c[i + n] += (c[n] - g.c[i + n]) * k; };
const dith = (x, y) => BAYER[(y & 3) * 4 + (x & 3)];
const glow = (g, cx, cy, r, col, max = .6, n = 7) => { const c = hex(col); each(g, cx - r, cy - r, cx + r, cy + r, (x, y) => { const d = Math.hypot(x - cx, y - cy) / r; if (d < 1) mix(g, x, y, c, Math.round(Math.pow(1 - d, 1.5) * n + dith(x, y)) / n * max); }); };
const disc = (g, cx, cy, r, a, b) => { const A = hex(a), B = hex(b); each(g, cx - r, cy - r, cx + r + 1, cy + r + 1, (x, y) => { if (Math.hypot(x - cx, y - cy) < r) g.px(x, y, (y - cy) / r * .5 + .5 + dith(x, y) * .5 > .5 ? B : A); }); };
const sparkle = (g, x, y, c, a = 255) => { g.px(x, y, c, a); for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) g.px(x + i, y + j, c, a * .45); };
/* faint flat bands of mist */
const mist = (g, y, h, col, max, seed) => { const c = hex(col); each(g, 0, y - h, g.w, y + h, (X, Y) => { const v = Math.abs(Y - y) / h, n = noise(X / 46 + seed, Y / 9 + seed) * 1.3; mix(g, X, Y, c, Math.round(clamp((1 - v) * n) * 6 + dith(X, Y)) / 6 * max); }); };

/* yy(v) turns a height above the bottom of this sky into a row; e is how much open sky there is beside the tower */
const SIGHTS = [
  (g, yy) => { for (let i = 0; i < 9; i++) mist(g, yy(60 + i * 58), 26, i % 2 ? '#454d72' : '#1d2042', .55, i * 3); },
  (g, yy, e) => { const x = g.w - e * .52, y = yy(74); glow(g, x, y, 96, '#fff3c0', .8, 9); disc(g, x, y, 19, '#fffbe0', '#ffe39a'); for (let i = 0; i < 7; i++) mist(g, yy(150 + i * 62), 14, i % 2 ? '#ffd9c8' : '#ffa9d2', .5, i * 5 + 2); for (let i = 0; i < g.w / 5; i++) sparkle(g, hash(i, 31) * g.w | 0, yy(230 + hash(i, 32) * 380) | 0, '#fff4fb', 90 + hash(i, 33) * 120); },
  (g, yy, e) => { glow(g, e * .5, yy(330), 58, '#dfe3e6', .55, 6); disc(g, e * .5, yy(330), 13, '#e3e6e8', '#ced3d8'); for (let i = 0; i < 15; i++) mist(g, yy(20 + i * 42), 20, i % 2 ? '#c3c8cd' : '#6f7888', .6, i * 7 + 1); },
  (g, yy, e) => { // rainbow: its feet stand either side of the tower, however wide the screen is
    const cx = g.w / 2, cy = yy(-30), r = g.w / 2 - Math.min(e * .42, 60), C = ['#ff6b6b', '#ffa64d', '#ffe45c', '#7ee07a', '#5cc8f7', '#8b8cf0'].map(hex); each(g, 0, 0, g.w, g.h, (x, y) => { const d = (r - Math.hypot(x - cx, (y - cy) * .8)) / 3.4, k = Math.floor(d + dith(x, y) * .5); if (k >= 0 && k < 6) mix(g, x, y, C[k], .52); });
    glow(g, g.w - e * .4, yy(430), 70, '#fffce0', .85, 8); disc(g, g.w - e * .4, yy(430), 14, '#fffef0', '#fff3b8'); for (let i = 0; i < 5; i++) mist(g, yy(300 + i * 74), 7, '#ffffff', .7, i * 9 + 4); },
  (g, yy, e) => { const x = g.w - e * .5, y = yy(120), c = hex('#fff6c8'); each(g, 0, 0, g.w, g.h, (X, Y) => { const a = Math.atan2(Y - y, X - x), d = Math.hypot(X - x, Y - y); if (Math.sin(a * 17 + 1) > .35 && d > 36) mix(g, X, Y, c, Math.round(clamp(1 - d / 360) * 5 + dith(X, Y)) / 5 * .34); }); glow(g, x, y, 120, '#fff2b0', .9, 10); disc(g, x, y, 27, '#fffbe2', '#ffe07a'); for (let i = 0; i < 8; i++) mist(g, yy(170 + i * 54), 6, i % 2 ? '#ffe6a6' : '#d86a70', .6, i * 6 + 3); },
  (g, yy, e) => { for (let i = 0; i < g.w * g.h / 900; i++) g.px(hash(i, 51) * g.w, yy(90 + hash(i, 52) * 560), hash(i, 53) > .8 ? '#ffffff' : '#a9c4ff', 90 + hash(i, 54) * 150); const x = e * .46, y = yy(400); glow(g, x, y, 44, '#cfe2ff', .4, 6); const m = hex('#f4f7ff'), n = hex('#c4d2f0'); each(g, x - 13, y - 13, x + 14, y + 14, (X, Y) => { if (Math.hypot(X - x, Y - y) < 12 && Math.hypot(X - x - 6, Y - y + 3) > 11) g.px(X, Y, Y > y + 3 ? n : m); }); peaks(g, yy(20), 88, 74, 5, '#4d6f9f', '#b9cfe6'); peaks(g, yy(0), 58, 52, 12, '#2f4a76', '#86a6cf'); },
  (g, yy, e) => { // the galaxy leans across the whole sky, with the edge of the world below it
    const A = hex('#ecd4ff'), B = hex('#4a4fd0'), M = hex('#c060c8'); each(g, 0, 0, g.w, g.h, (x, y) => { const d = (x - g.w / 2) * .62 + (y - yy(420)) * .78, n = noise(x / 34 + 3, y / 34) * .55 + noise(x / 13, y / 13 + 7) * .3 + noise(x / 5, y / 5) * .15, k = clamp(1.12 - Math.abs(d + (n - .5) * 120) / 104) * (n * 1.25), q = clamp(Math.round(k * clamp(y / 150) * 9 + dith(x, y)) / 9); mix(g, x, y, q < .45 ? B : q < .72 ? M : A, q * .52); });
    for (let i = 0; i < g.w * g.h / 260; i++) { const x = hash(i, 61) * g.w | 0, y = yy(70 + hash(i, 62) * 600) | 0, k = hash(i, 63); g.px(x, y, k > .85 ? '#fff0c0' : k > .7 ? '#bfe0ff' : '#ffffff', 70 + hash(i, 64) * 185); }
    const R = Math.max(420, g.w * 1.1), cy = yy(30) + R, a = hex('#5ce0ff'), b = hex('#0f2a5c'), c = hex('#1d4f8f'); each(g, 0, yy(150) | 0, g.w, g.h, (x, y) => { const d = R - Math.hypot(x - g.w / 2, y - cy); if (d > 0) g.px(x, y, d < 2 ? '#dffaff' : d < 5 + dith(x, y) * 3 ? '#7fe4ff' : noise(x / 17, y / 5) > .58 ? c : b); else mix(g, x, y, a, Math.round(clamp(1 + d / 46) * 6 + dith(x, y)) / 6 * .7); });
    const px = e * .48, py = yy(330); g.ball(px, py, 13, 13, '#ffb06a', { g: .55 }); g.tint((x, y) => Math.hypot(x - px, y - py) < 13 && ((y - py) * 1.1 + (x - px) * .3 | 0) % 5 === 0 ? '#e27a52' : null); for (let i = 0; i < 260; i++) { const t = i / 260 * 6.283, X = px + Math.cos(t) * 23, Y = py + Math.sin(t) * 6 - Math.cos(t) * 5; if (Math.sin(t) > 0 || Math.hypot(X - px, Y - py) > 13) g.px(X, Y, '#ffe2b0').px(X, Y + 1, '#c98f6a'); }
    const mx = g.w - e * .45, my = yy(250); g.ball(mx, my, 9, 9, '#b9c0e6', { g: .5 }); g.pxs([[mx - 3, my - 2], [mx - 2, my - 2], [mx + 2, my + 2], [mx + 3, my + 3], [mx - 1, my + 4]], '#7f86b8'); }
];
function peaks(g, y0, amp, f, seed, base, snow) {
  const R = ramp(base), W = ramp(snow), h = x => y0 - amp * (1 - Math.pow(Math.abs(noise(x / f + seed, seed) * 2 - 1), .8)) - amp * .3 * noise(x / f * 3.7, seed + 3) - 3 * noise(x / 4, seed);
  for (let x = 0; x < g.w; x++) { const a = h(x); for (let y = Math.max(0, a | 0); y < g.h; y++) { const d = y - a, l = (noise((x + d * .55) / 7 + seed, y / 13) - .5) * .5 + clamp((h(x - 3) - h(x + 3)) * -.05, -.2, .2); g.raw(x, y, d < amp * .34 + noise(x / 5, seed) * 14 - l * 26 ? W : R, .56 - l - d / 240, 255); } }
}

/* the land around the tower's foot, seen from its lower floors: hills, then a sea of treetops with one pale road through it */
const HORIZON = 45, LAND = 78;
function land(W, h) {
  const g = new Pix(W, h), hz = LAND, haze = hex('#565e78');
  for (const [y, a, f, sd, c] of [[hz - 8, 62, 74, 3, '#454d6b'], [hz - 2, 40, 47, 9, '#3a4460'], [hz + 2, 22, 21, 17, '#303b50']]) for (let x = 0; x < W; x++) { const q = X => y - a * (noise(X / f + sd, sd) * .8 + noise(X / f * 3, sd + 2) * .2), t = q(x), l = clamp((t - q(x + 2)) * .16, -.2, .2); for (let Y = Math.max(0, t | 0); Y < hz + 6; Y++) g.raw(x, Y, ramp(c), .52 + l - (Y - t) / 200, 255); }
  const A = ramp('#33484c'), B = ramp('#2c3d4a'), P = ramp('#8b8478');
  each(g, 0, hz, W, h, (x, y) => {
    const d = y - hz + 1, s = .32 + d / 60, r = Math.floor(Math.log(s) * 8), y0 = hz - 1 + (Math.exp(r / 8) - .32) * 60, rh = (Math.exp((r + 1) / 8) - Math.exp(r / 8)) * 60, w = rh * 1.7, u = (x - W / 2) / w + (r & 1) * .5 + hash(r, 5), c = Math.floor(u), k = (u - c - .5) * 2, v = (y - y0) / rh, top = Math.abs(k) ** 2.2 * .7;
    g.raw(x, y, hash(c, r) > .5 ? A : B, v < top ? .2 : .62 - v * .34 - k * .1 + (hash(c + 9, r) - .5) * .16, 255);
    const road = Math.abs(x - W / 2 - Math.sin(d / 23) * d * .55 - 20 * (1 - Math.min(1, d / 60))) < .8 + d / 17; if (road) g.raw(x, y, P, .42 + (noise(x / 3, y / 2) - .5) * .2, 255);
    mix(g, x, y, haze, clamp(1 - d / 74) * .72);
  });
  return g.canvas();
}

/* ---------- the moving sky ---------- */
const Sky = {
  key: '', kept: new Map(), tiles: [], pool: [], puffs: [], land: null, banks: [], bolt: null, lamp: null, next: 5,
  /* W, H: the view. fy: the row the fella stands on. top: where the bar at the top ends. edge: open sky each side of the tower */
  fit(V) {
    const k = [V.W, V.H, V.fy, V.top, V.edge].join(); if (k === this.key) return; if (this.key) this.kept.set(this.key, { tiles: this.tiles, puffs: this.puffs, land: this.land }); if (this.kept.size > 3) this.kept.delete(this.kept.keys().next().value);
    const o = this.kept.get(k) || { tiles: [], puffs: [], land: null }; this.key = k; this.V = V; Object.assign(this, o); this.span = Math.round(TRAVEL + V.fy - V.top + BANK - 56); this.bolt = null;
  },
  base(i) { return i * this.span; },
  /* how high in the painted sky a floor stands, in pixels. Works between floors too, so the camera can glide */
  at(floor) { const i = stageAt(Math.floor(floor + 1e-6)), a = STAGES[i].from, b = STAGES[i + 1]?.from; const p = f => this.base(i) + (i ? 24 : 0) + TRAVEL * (b ? clamp((f - a) / (b - 1 - a)) : 1 - 1 / (1 + (f - a) / 900)); if (!b || floor <= b - 1) return p(floor); return lerp(p(b - 1), this.base(i + 1) + 24, floor - b + 1); },
  tile(i) {
    if (this.tiles[i]) return this.tiles[i]; const { W, edge } = this.V, h = this.span, g = new Pix(W, h), next = SKIES[i + 1];
    if (i > 6) { const d = hex('#090820'); each(g, 0, 0, W, h, (x, y) => g.px(x, y, d)); for (let j = 0; j < W * h / 420; j++) g.px(hash(j, 91) * W, hash(j, 92) * h, hash(j, 93) > .8 ? '#ffe9b8' : '#dfe6ff', 60 + hash(j, 94) * 180); return this.tiles[i] = g.canvas(); }
    gradient(g, 0, h, SKIES[i].stops); SIGHTS[i](g, v => h - v, edge);
    if (next) { const c = hex(next.stops[0][1]); each(g, 0, 0, W, 34, (x, y) => mix(g, x, y, c, Math.round((1 - y / 34) * 5 + dith(x, y)) / 5)); }
    return this.tiles[i] = g.canvas();
  },
  sheet(i) { return this.pool[i] ||= [[150, 62], [112, 46], [84, 34], [58, 24]].map(([w, h], n) => puff(w, h, i * 9 + n + 3, SKIES[i].R, SKIES[i].U, i ? 0 : -.1).canvas()); },
  clouds(i) {
    if (this.puffs[i]) return this.puffs[i]; const { W } = this.V, n = i === 6 ? 0 : Math.round((i ? 5 : 11) * (.6 + W / 420)), l = []; if (i === 6) return this.puffs[i] = l;
    for (let j = 0; j < n; j++) { const c = this.sheet(i)[i ? j % 4 : j % 2], q = hash(j, i * 7 + 2); l.push({ c, x: (j * .382 + q * .1) % 1 * (W + c.width), y: this.base(i) + (i ? 96 : 208) + (j * .618 % 1) * (this.span - (i ? 170 : 250)), v: (1.6 + q * 3.4) * (j & 1 && i !== 2 ? 1 : i === 2 ? 1.6 : .7) }); }
    return this.puffs[i] = l.sort((a, b) => a.c.width - b.c.width);
  },
  strip(i) { return this.banks[i] ||= [bank(320, BANK + 16, i + 2, BANKS[i]), bank(280, BANK, i + 12, BANKS[i])]; },
  roll(x, c, y, off, W) { for (let X = -(((off % c.width) + c.width) % c.width); X < W; X += c.width) x.drawImage(c, Math.round(X), Math.round(y)); },

  /* paint one more piece of the skies ahead of time. false: nothing left to do */
  warm(n = 7) { for (let i = 0; i <= n; i++) { if (!this.tiles[i]) return this.tile(i), true; if (i < 6 && !this.pool[i]) return this.sheet(i), true; if (i > 0 && i < 7 && !this.banks[i]) return this.strip(i), true; } return false; },

  /* everything behind the tower. P comes from at(floor) */
  back(x, P, t, dt) {
    const { W, H, fy } = this.V, sp = this.span, Y = v => fy + P - v, lo = Math.floor((P - (H - fy)) / sp), hi = Math.floor((P + fy) / sp);
    for (let i = hi; i >= Math.max(0, lo); i--) x.drawImage(this.tile(Math.min(i, 7)), 0, Math.round(Y(this.base(i) + sp)));
    for (let i = Math.max(0, lo); i <= Math.min(6, hi); i++) { if (i === 5) this.aurora(x, Y, t); if (i === 6) this.twinkle(x, Y, t); for (const p of this.clouds(i)) { const y = Math.round(Y(p.y)); if (y > H || y + p.c.height < 0) continue; const w = W + p.c.width; x.drawImage(p.c, Math.round(((p.x + (calm ? 0 : t * p.v)) % w + w) % w) - p.c.width, y); } }
    if (lo <= 0) { if (!calm) this.storm(x, Y, dt); const y = Math.round(Y(HORIZON)) - LAND; if (y < H) x.drawImage(this.land ||= land(W, LAND + HORIZON + TRAVEL + H - fy + 30), 0, y); }
    for (let i = Math.max(1, lo); i <= Math.min(6, hi + 1); i++) { const y = Y(this.base(i)) - 13; if (y < H && y + BANK + 16 > 0) this.roll(x, this.strip(i)[0], y, calm ? 0 : t * 3, W); }
    this.fly(x, P, t);
  },
  /* cloud and mist that pass in front of the tower */
  front(x, P, t) { const { W, H, fy } = this.V, sp = this.span; for (let i = 1; i < 7; i++) { const y = fy + P - this.base(i); if (y < H && y + BANK > 0) this.roll(x, this.strip(i)[1], y, calm ? 90 : 90 - t * 6, W); } },
  /* rain, petals, snow, motes: whatever this sky drops, drawn before the room so it stays outside */
  weather(x, P, t) {
    if (calm) return; const { W, H, fy } = this.V, i = clamp(Math.floor((P + 60) / this.span), 0, 6), n = Math.round(W * H / (i ? 5200 : 1700));
    if (i === 0 || i === 2) { x.fillStyle = i ? 'rgba(214,221,230,.5)' : 'rgba(150,170,214,.62)'; for (let j = 0; j < n; j++) { const v = 300 + hash(j, 1) * 170, y = (hash(j, 2) * H + t * v) % (H + 20) - 14, X = ((hash(j, 3) * W * 1.3 - (y + 14) * .16 - t * 9) % W + W) % W; x.fillRect(X | 0, y | 0, 1, i ? 4 : 5 + (j & 3)); } }
    else if (i < 6) { const c = [0, ['#ffe9f3', '#ff9fc8', '#ffd0a8'], 0, ['#ffffff'], ['#fff3b8', '#ffd76a'], ['#ffffff', '#cfe4ff']][i]; for (let j = 0; j < n; j++) { const k = hash(j, 4), v = [0, 13, 0, 5, 7, 20][i] * (.5 + k), y = (hash(j, 5) * H + (i === 4 ? -1 : 1) * t * v + H * 9e3) % H, X = ((hash(j, 6) * W + t * (5 + k * 8) + Math.sin(t * .9 + j) * 7) % W + W) % W; x.fillStyle = c[j % c.length]; x.globalAlpha = .5 + .4 * Math.sin(t * 2 + j * 2); x.fillRect(X | 0, y | 0, i === 5 || j % 3 ? 1 : 2, i === 1 && j % 3 === 0 ? 2 : 1); } x.globalAlpha = 1; }
  },
  /* one soft bolt far off, never a flash across the whole screen */
  storm(x, Y, dt) {
    const { W, edge } = this.V; if ((this.next -= dt) < 0) { const s = Math.random() < .5 ? 0 : 1, X0 = (s ? W - edge * .55 : edge * .45) + (Math.random() - .5) * edge * .5, p = []; let X = X0, y = 330 + Math.random() * 60; while (y > HORIZON + 26) { p.push([X, y]); X += (Math.random() - .5) * 13; y -= 5 + Math.random() * 7; } this.bolt = { p, l: .42, X0 }; this.next = 7 + Math.random() * 9; }
    const b = this.bolt; if (!b) return; if ((b.l -= dt) < 0) return void (this.bolt = null); const k = b.l > .3 ? 1 : b.l / .3; this.lamp ||= (() => { const g = new Pix(150, 260), c = hex('#9fabff'); each(g, 0, 0, 150, 260, (X, y) => { const d = Math.hypot((X - 75) / 75, (y - 96) / (y < 96 ? 96 : 164)); if (d < 1) g.px(X, y, c, Math.round(Math.pow(1 - d, 1.4) * 6 + dith(X, y)) / 6 * 120); }); return g.canvas(); })(); x.globalAlpha = k; x.drawImage(this.lamp, b.X0 - 75 | 0, Y(400) | 0); for (let i = 1; i < b.p.length; i++) { const [a, c] = b.p[i - 1], [d, e] = b.p[i], n = Math.ceil(c - e); for (let j = 0; j < n; j++) { x.fillStyle = '#f2f0ff'; x.fillRect(Math.round(lerp(a, d, j / n)), Math.round(Y(c - j)), 2, 1); } } x.globalAlpha = 1;
  },
  curtain: null,
  aurora(x, Y, t) {
    const { W } = this.V, T = calm ? 0 : t; this.curtain ||= [['#5cffb0', '#1fb6a0'], ['#7af0ff', '#4a6cf0'], ['#ff8ae0', '#7a4ce0']].map(([a, b]) => { const g = new Pix(4, 120), A = hex(a), B = hex(b); each(g, 0, 0, 4, 120, (X, y) => { const v = y / 119, k = v < .86 ? v ** 1.7 : (1 - v) / .14; if (k * .95 + dith(X, y) * .8 > .42) g.px(X, y, [0, 1, 2].map(n => lerp(B[n], A[n], v)), 120 + 110 * k); }); return g.canvas(); });
    x.globalCompositeOperation = 'lighter'; this.curtain.forEach((c, j) => { for (let X = 0; X < W; X += 4) { const a = X / 47 + j * 2.1, k = .5 + .5 * Math.sin(X / 31 - T * .32 + j * 1.9 + Math.sin(X / 90 + T * .17) * 2), h = 70 + 46 * Math.sin(X / 23 + T * .5 + j); if (k < .16) continue; x.globalAlpha = k * .62; x.drawImage(c, X, Math.round(Y(this.base(5) + 222 + j * 66) + Math.sin(a + T * .24) * 26 - h), 4, Math.round(h * 1.25)); } }); x.globalAlpha = 1; x.globalCompositeOperation = 'source-over';
  },
  twinkle(x, Y, t) {
    const { W } = this.V, n = W / 5; for (let i = 0; i < n; i++) { const X = hash(i, 71) * W | 0, y = Math.round(Y(this.base(6) + 110 + hash(i, 72) * 520)), k = calm ? .7 : .5 + .5 * Math.sin(t * (1 + hash(i, 73) * 2) + i * 2.4); x.globalAlpha = k; x.fillStyle = i % 5 ? '#ffffff' : '#ffe6a8'; x.fillRect(X, y, 1, 1); if (i % 3 === 0 && k > .55) { x.globalAlpha = k * .6; x.fillRect(X - 1, y, 3, 1); x.fillRect(X, y - 1, 1, 3); } } x.globalAlpha = 1;
    const u = t % 9; if (!calm && u < .7) { const s = Math.floor(t / 9), X = hash(s, 81) * W, y = Y(this.base(6) + 330 + hash(s, 82) * 160); for (let i = 0; i < 16; i++) { x.globalAlpha = (1 - i / 16) * (1 - u / .7); x.fillStyle = '#fff'; x.fillRect(X + u * 150 - i * 2 | 0, y + u * 62 - i * .8 | 0, 2, 1); } x.globalAlpha = 1; }
  },
  /* birds keep the blue and gold skies company */
  fly(x, P, t) { const i = Math.floor((P + 80) / this.span); if (calm || i !== 3 && i !== 4) return; const { W, fy } = this.V; x.fillStyle = i === 3 ? '#35506e' : '#6e2f45'; for (let j = 0; j < 5; j++) { const k = i === 4 ? Math.abs(j - 2) : j * 1.7, X = ((t * 9 + 40 - k * 9 + (i === 4 ? (j - 2) * 2 : j * 23)) % (W + 80) + W + 80) % (W + 80) - 40 | 0, y = fy - 150 - (i === 4 ? -k * 6 : hash(j, 3) * 70) + Math.sin(t * .7 + j) * 3 | 0, f = Math.sin(t * 7 + j * 1.3) > 0 ? 1 : 0; x.fillRect(X, y, 1, 1); x.fillRect(X - 2, y - f, 2, 1); x.fillRect(X + 1, y - f, 2, 1); x.fillRect(X - 3, y - f * 2 + (f ? 0 : 1), 1, 1); x.fillRect(X + 3, y - f * 2 + (f ? 0 : 1), 1, 1); } }
};
