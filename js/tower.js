'use strict';
/* tower.js: the tower itself. Mossy, cracked and windowless at the foot, better kept and brighter the higher it goes.
   The floor the fella is on is drawn cut open. Every other floor is drawn as outside wall. */

const FH = 206, SLAB = 14, FEET = 187, PAD = 12, WALL = 11; // a floor's height, the slab under it, the row feet stand on, room for ledges, wall thickness

/* the stone of each stage. gone: missing bricks. rough: how worn the edges are */
const STONE = [
  { base: '#6f7467', alt: '#7b6e5e', alt2: '#626c5c', joint: '#3a4038', moss: .39, gone: .022, rough: 1.25, cracks: 5, green: '#5f8238' },
  { base: '#a2939c', alt: '#b0928c', alt2: '#938f9f', joint: '#6d5b6b', moss: .31, gone: .006, rough: 1, cracks: 2, green: '#6f9c4a' },
  { base: '#8c949e', alt: '#838b97', alt2: '#969da5', joint: '#565d69', moss: .2, gone: 0, rough: .8, cracks: 3, green: '#74806c', bw: 38, bh: 18 },
  { base: '#cfc5b0', alt: '#c0b59d', alt2: '#dad0bd', joint: '#8d8371', moss: .2, gone: 0, rough: .7, cracks: 0, green: '#6fae4c' },
  { base: '#e4ba7c', alt: '#d9a765', alt2: '#efca94', joint: '#a5713f', moss: .1, gone: 0, rough: .5, cracks: 0, green: '#8fae4c' },
  { base: '#a3b4d6', alt: '#94a6cc', alt2: '#b4c3e0', joint: '#5f719e', moss: 0, gone: 0, rough: .5, cracks: 0 },
  { base: '#544c9e', alt: '#4a428f', alt2: '#6058ae', joint: '#2b2560', moss: 0, gone: 0, rough: .3, cracks: 0, bw: 32, bh: 16 }
];

/* ---------- stonework ---------- */
function masonry(g, x0, y0, x1, y1, M, o = {}) {
  const bw = M.bw || 24, bh = M.bh || 12, sd = o.seed || 0, A = [M.base, M.alt, M.alt2].map(ramp), J = ramp(M.joint), D = ramp('#2a2430'), U = o.u || (x => x), L = o.lit || (() => 0), rough = M.rough;
  const jog = (k, r) => (hash(k, r * 7 + sd) - .5) * bw * .3;
  each(g, x0, y0, x1, y1, (x, y) => {
    const r = Math.floor((y - y0) / bh), ly = y - y0 - r * bh, X = U(x) + 3000 + hash(r, sd + 3) * bw; let b = Math.floor(X / bw), lx = X - b * bw - jog(b, r); if (lx < 0) { b--; lx = X - b * bw - jog(b, r); }
    const wd = bw + jog(b + 1, r) - jog(b, r), w = rough * (noise(X / 3.2, y / 3.2 + sd) - .5) * 2.6, e = Math.min(lx, wd - lx - 1, ly, bh - ly - 1) + w;
    let t = .52 + (hash(b + 7, r + sd) - .5) * .2 + (noise(X / 2.1, y / 2.1) - .5) * .16 * rough, k = hash(b + 3, r * 5 + sd), R = A[k < .6 ? 0 : k < .8 ? 1 : 2];
    if (r && hash(b, r * 13 + sd) < M.gone * (o.gone ?? 1)) { R = D; t = .16 + (ly > bh - 3 ? .2 : 0) + (lx < 2 ? .1 : 0); }
    else if (e < .7) { R = J; t = .36 + e * .06; }
    else { if (ly < 2 + w) t += .14; else if (ly > bh - 3 + w) t -= .13; if (lx < 2) t += .05; else if (wd - lx < 2.6) t -= .08; }
    g.raw(x, y, R, t + L(x, y), 255);
  });
}
/* moss creeps along ledges and joints. bias(x, y) says where it likes to grow */
function moss(g, x0, y0, x1, y1, amt, col, sd, bias = () => 0, L = () => 0) {
  if (!amt) return; const R = ramp(col), th = 1 - amt, f = (x, y) => noise(x / 21 + sd * 3, y / 15 + sd) * .56 + noise(x / 6.5, y / 5 + sd * 7) * .34 + noise(x / 2, y / 2) * .1 + bias(x, y);
  each(g, x0, y0, x1, y1, (x, y) => { const i = (y * g.w + x) * 4; if (!g.c[i + 3]) return; const v = f(x, y) - th; if (v > 0) g.raw(x, y, R, .4 + (noise(x / 1.6, y / 1.6) - .5) * .34 + (f(x, y - 2) < th ? .2 : 0) - (f(x, y + 2) < th ? .2 : 0) + L(x, y) * .8, 255); });
}
function crack(g, x, y, len, sd, L = 0) { const r = rng(sd * 13 + 7); let a = r() < .5 ? -.5 : .5; for (let i = 0; i < len; i++) { a += (r() - .5) * .9; a *= .86; x += a; y += .62 + r() * .5; const j = g.idx(Math.round(x), Math.round(y)); if (j < 0 || !g.c[j * 4 + 3]) continue; g.shift(j, -.34 + i / len * .14); if (i < len * .6 && r() < .6) { const q = g.idx(Math.round(x) - 1, Math.round(y)); q >= 0 && g.shift(q, -.2); } const k = g.idx(Math.round(x) + 1, Math.round(y)); k >= 0 && g.c[k * 4 + 3] && g.shift(k, .12); if (L < 1 && r() < .05 && i < len * .7) crack(g, x, y, len * .4, sd + i, L + 1); } }
const LEAF = ['#4a7f38', '#5f9a42', '#386a35'], DRY = ['#6b7440', '#7f8848', '#59643a'];
/* ivy down from a ledge, or up from the ground: small pointed leaves either side of a stem */
const ivy = (g, x, y, len, sd, o = {}) => layerIn(g, q => {
  const C = (o.cols || LEAF).map(ramp), dir = o.up ? -1 : 1; let X = x; for (let i = 0; i < len; i++) { X += (noise(i / 9 + sd, sd) - .5) * 1.3; q.put(Math.round(X), y + dir * i, ramp('#5a4630'), .4); }
  X = x; for (let i = 0; i < len; i += 1.35) {
    X = x; for (let k = 0; k < i; k++) X += (noise(k / 9 + sd, sd) - .5) * 1.3; const n = Math.round(i * 1.4), thin = 1 - i / len * .55, a = (hash(n, sd) - .5) * (o.w || 15) * thin, R = C[hash(n, sd + 2) * 3 | 0], f = hash(n, sd + 4) < .5 ? 1 : -1, u = Math.round(X + a), v = Math.round(y + dir * i + (hash(n, sd + 6) - .5) * 3), l = .1 * (hash(n, sd + 8) - .5) - Math.abs(a) * .006;
    for (const [i2, j, t] of [[0, -1, .76], [f, -1, .6], [-f, 0, .68], [0, 0, .62], [f, 0, .48], [2 * f, 0, .36], [0, 1, .4], [f, 1, .28]]) q.put(u + i2, v + j, R, t + l);
    if (o.bloom && hash(n, sd + 41) < o.bloom * .5) { const c = hash(n, sd + 5) < .5 ? '#ffb0cf' : '#fff0d0'; q.pxs([[u, v - 1], [u - 1, v], [u + 1, v], [u, v + 1]], c).px(u, v, '#f2a040'); }
  }
}, { ink: '#1d2b1f' });
/* strings of moss hanging off an edge */
const fringe = (g, x0, x1, y, col, sd, max = 9) => { const R = ramp(col); for (let x = x0; x < x1; x++) { const n = noise(x / 5 + sd, sd) * 1.5 - .5, h = n * max * (.6 + hash(x, sd) * .7); for (let j = 0; j < h; j++) g.has(x, y + j) && g.put(x, y + j, R, .62 - j / max * .34 + (hash(x, 5) - .5) * .16); } };

/* ---------- outside ---------- */
const TINT = [[.8, .84, .98], [1, .94, .97], [.96, .98, 1], [1, 1, 1], [1, .97, .9], [.84, .9, 1.04], [.96, .92, 1.06]]; // each sky's light on the outside of the tower
const round = TW => { const c = PAD + TW / 2, a = x => Math.asin(clamp((x + .5 - c) / (TW / 2 + .6), -1, 1)); return { u: x => a(x) * TW * .47, lit: x => (Math.cos(a(x) + .55) - .82) * .42 }; };
/* a window from outside: hw half width, h height, arched */
function pane(g, x, b, hw, h, o = {}) {
  const top = b - h + hw, d = (X, Y) => Y < top ? Math.hypot(X - x, Y - top) : Math.abs(X - x), F = ramp(o.frame || '#c9bca6'), G_ = ramp(o.glass || '#2b2433');
  each(g, x - hw - 5, b - h - 5, x + hw + 6, b + 5, (X, Y) => { const k = d(X, Y); if (Y >= b) { if (Y < b + 4) g.raw(X, Y, F, Y === b ? .86 : Y === b + 3 ? .24 : .52, 255); return; } if (k > hw + 3.4) return; if (k > hw) return g.raw(X, Y, F, .56 + (hash(Math.floor(Y / 6), X < x ? 1 : 2) - .5) * .2 + (X < x ? .1 : -.1), 255);
    const s = clamp((Y - b + h) / h); g.raw(X, Y, G_, (o.lit ? .92 - s * .2 : .3 + s * .22) - (k > hw - 1.4 ? .2 : 0) - (Math.abs(X - x) < .6 || (b - Y) % (o.bar || 11) === 0 ? .3 : 0), 255); });
}
const FACE = { // what the outside of each stage carries besides stone; c is the middle, v the variant
  storm(g, c, TW, v) { if (v) { layerIn(g, q => { for (let i = 0; i < 5; i++) q.ring(c + 26, 30 + i * 8, 3, 4.6, 1.5, '#7a6a5e'); }); } },
  pink(g, c, TW, v) { pane(g, c + (v ? -TW * .2 : TW * .16), 104, 8, 34, { frame: '#c7aeb0', glass: '#ffcf8a', lit: 1 }); },
  wall(g, c, TW, v) { const x = c + (v ? TW * .22 : -TW * .1); pane(g, x, 100, 6, 42, { frame: '#a9b0b8', glass: '#4a5261' }); for (const i of [-3, 0, 3]) g.bar(x + i, 62, 1, 38, '#2f343f'); each(g, x - 9, 105, x + 10, 170, (X, Y) => hash(X, 8) > .62 && g.shift(Y * g.w + X, -.12 * (1 - (Y - 105) / 65))); },
  clear(g, c, TW, v) { for (const s of v ? [-.24, .24] : [0]) { const x = c + s * TW; for (const k of [-1, 1]) layerIn(g, q => { q.box(x + k * 15 - 5, 60, 10, 42, '#3f86c4', { t: .6 }); for (let i = 0; i < 6; i++) q.bar(x + k * 15 - 3, 64 + i * 6, 6, 1, '#2a5f94'); }); pane(g, x, 102, 10, 42, { frame: '#f0e7d6', glass: '#8fd0f2' }); layerIn(g, q => { q.box(x - 13, 104, 27, 7, '#a8683c', { t: .6 }); for (let i = 0; i < 8; i++) q.ball(x - 11 + i * 3.2, 102 - hash(i, v) * 3, 2.4, 2.2, ['#ff7f9f', '#ffe06a', '#6fae4c'][i % 3], { g: .6 }); }); } },
  gold(g, c, TW, v) { for (const s of [-.24, .24]) pane(g, c + s * TW, 116, 11, 62, { frame: '#fff0c8', glass: '#ffb84a', lit: 1, bar: 15 }); layerIn(g, q => { q.box(c - 12, 34, 25, 3, '#8a5a34'); q.col(c, 37, 104, () => 9.5, v ? '#3f6fc0' : '#c8303f', { fold: 1, fd: .14 }); q.cut((X, Y) => Y > 95 && Math.abs(X - c) < (Y - 95) * 1.05); q.poly(star5(c, 62, 6), '#ffe3a0', { t: .85 }); }); },
  aurora(g, c, TW, v) { for (const s of v ? [0] : [-.25, 0, .25]) pane(g, c + s * TW, 122, v ? 20 : 11, 76, { frame: '#eef4ff', glass: '#59e0c8', lit: 1, bar: 19 }); },
  stars(g, c, TW, v) { const p = v ? [[-.3, 40], [-.1, 66], [.12, 54], [.26, 92], [.04, 124], [-.22, 108]] : [[.3, 34], [.16, 70], [-.08, 60], [-.28, 88], [-.12, 130], [.2, 116]]; for (let i = 1; i < p.length; i++) g.line(c + p[i - 1][0] * TW, p[i - 1][1], c + p[i][0] * TW, p[i][1], '#9fa8ff', .74); for (const [a, y] of p) { const x = c + a * TW | 0; for (const [i, j] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) g.px(x + i, y + j, '#fff2c0'); g.px(x + 2, y, '#ffe08a', 150).px(x - 2, y, '#ffe08a', 150).px(x, y + 2, '#ffe08a', 150).px(x, y - 2, '#ffe08a', 150); } }
};
function ledge(g, x0, x1, y, h, M, sd, L) { // the stone band between two floors
  const A = ramp(M.base), J = ramp(M.joint); each(g, x0, y, x1, y + h, (x, y2) => { const j = y2 - y, b = Math.floor((x + sd * 7) / 21), lx = (x + sd * 7) % 21; g.raw(x, y2, lx < 1 && j > 1 && j < h - 2 ? J : A, (j === 0 ? .9 : j < 3 ? .74 : j > h - 3 ? .2 : .56 + (hash(b, sd) - .5) * .14) + L(x), 255); });
}
function outside(si, TW, v = 0) {
  const M = STONE[si], g = new Pix(TW + PAD * 2, FH), x0 = PAD, x1 = PAD + TW, c = PAD + TW / 2, { u, lit } = round(TW), sd = si * 10 + v + 1;
  masonry(g, x0, 0, x1, FH - SLAB, M, { u, seed: sd, lit }); for (let i = 0; i < M.cracks; i++) crack(g, x0 + 14 + hash(i, sd) * (TW - 28), 8 + hash(i, sd + 3) * 90, 26 + hash(i, sd + 6) * 50, sd * 9 + i);
  g.at(0, 0); each(g, x0, 0, x1, 7, (x, y) => g.shift(y * g.w + x, -.26 * (1 - y / 7))); FACE[STAGES[si].id](g, c, TW, v);
  moss(g, x0, 0, x1, FH - SLAB, M.moss, M.green, sd, (x, y) => (y < 26 ? .16 * (1 - y / 26) : 0) + (y > 160 ? (y - 160) / 32 * .1 : 0), lit);
  ledge(g, x0 - 3, x1 + 3, FH - SLAB, SLAB, M, sd, x => clamp(lit(x), -.24, .1)); moss(g, x0 - 3, FH - SLAB, x1 + 3, FH, M.moss * 1.12, M.green, sd + 4, (x, y) => (FH - 6 - y) * .02, lit);
  if (M.moss > .15) fringe(g, x0, x1, 0, M.green, sd, M.moss * 20);
  if (si < 5) { const n = [4, 3, 1, 3, 1][si]; for (let i = 0; i < n; i++) { const x = x0 + 8 + ((i + .5) / n * .9 + hash(i, sd) * .1) * (TW - 20); ivy(g, x, 2, 30 + hash(i, sd + 8) * (si ? 52 : 96), sd + i * 3, { cols: si === 0 && i & 1 || si === 2 ? DRY : LEAF, bloom: [0, .16, 0, .14, .1][si] }); } }
  if (si === 5) { const S = ramp('#f2f7ff'); for (let x = x0 - 3; x < x1 + 3; x++) { const h = 3 + noise(x / 9, sd) * 4; for (let y = 0; y < h; y++) g.put(x, FH - SLAB - 2 + y, S, .8 - y / h * .3 + lit(x) * .5); const k = noise(x / 4, sd + 2) * 13 - 6; for (let y = 0; y < k; y++) g.put(x, y, S, .84 - y / 20); } }
  if (si === 6 || si === 4) each(g, x0 - 3, FH - 10, x1 + 3, FH - 7, (x, y) => g.raw(x, y, ramp('#ffc94a'), .74 - (y - FH + 10) * .16 + lit(x), 255));
  if (TINT[si][0] !== 1 || TINT[si][2] !== 1) light(g, TINT[si], []); edges(g, x0, x1); return g;
}
/* dark line down both sides, so the tower stands clear of any sky */
function edges(g, x0, x1, y0 = 0, y1 = g.h) { for (let y = y0; y < y1; y++) { let a = -1, b = -1; for (let x = 0; x < g.w; x++) if (g.c[(y * g.w + x) * 4 + 3]) { if (a < 0) a = x; b = x; } if (a > 0) g.px(a - 1, y, '#1b0e1a'); if (b >= 0) g.px(b + 1, y, '#1b0e1a'); } }

/* ---------- the foot of the tower: an old door nobody has oiled in years ---------- */
const DOOR = { dx: 30, hw: 37, h: 163 }; // how far right of the middle, half its width, its height
function door(g, x, b, hw, h, open) {
  const top = b - h + hw, d = (X, Y) => Y < top ? Math.hypot(X - x, Y - top) : Math.abs(X - x), A = [ramp('#8d8f7e'), ramp('#7c7a69'), ramp('#94907a')], W = ['#6e4a30', '#7a5436', '#624029', '#74503a'].map(ramp), I = ramp('#6a5b55'), Q = ramp('#a3562f'), dark = hex('#120b14');
  layerIn(g, q => q.scan(x - hw - 11, b - h - 11, x + hw + 11, b, '#8d8f7e', (X, Y) => { const k = d(X, Y), n = noise(X / 3, Y / 3) * 1.8; if (k < hw || k > hw + 10.4 - n) return null; const a = Y < top ? (Math.atan2(Y - top, X - x) + 4) * 4.6 : Y / 13 + 60, s = Math.floor(a), m = Y < top ? (a - s) * hw / 4.6 : (a - s) * 13; if (m < 1.2) return .14; return .5 + (hash(s, X < x ? 3 : 4) - .5) * .26 + (n - .9) * .09 + (k > hw + 8 ? .12 : k < hw + 1.4 ? -.24 : 0) + (X < x ? .06 : -.08); }));
  const pw = 10; each(g, x - hw, b - h, x + hw + 1, b, (X, Y) => {
    const k = d(X, Y); if (k >= hw) return; const right = X > x, n = Math.floor((X - x + 200) / pw), lx = (X - x + 200) % pw, gap = b - 1 - Math.pow(hash(n, 17), 2.4) * 17 - noise(X / 1.7, n) * 4;
    if (open && right || Y > gap || lx < 1 && hash(n, Y >> 4) < .7) { const s = clamp((Y - b + h) / h), w = open ? clamp(1 - Math.hypot((X - x - 14) / 26, (Y - b + 34) / 66)) : 0; return g.px(X, Y, [dark[0] + w * 118 + s * 5, dark[1] + w * 58 + s * 3, dark[2] + w * 22 + s * 5]); }
    if (n === 18 && Math.hypot((X - x + 15) / 5, (Y - b + 92) / 9) < 1 + noise(X, Y) * .5) return g.px(X, Y, dark); // a knot rotted through
    let t = .5 + (hash(n, 5) - .5) * .2 + (noise(X / 1.5 + n * 9, Y / 19) - .5) * .4 - (lx > pw - 2 ? .16 : lx === 1 ? -.1 : 0) - (k > hw - 3 ? .2 : 0) - (Math.abs(X - x) < 1.2 ? .3 : 0); g.raw(X, Y, W[(n * 7) % 4], t, 255);
    const band = [24, 78, 128].find(v => Math.abs(Y - b + v) < 3.4); if (band && !(open && right) && !(band === 74 && n === 18)) { const j = Y - b + band; g.raw(X, Y, noise(X / 4, Y / 3 + band) > .6 ? Q : I, (j < -2 ? .76 : j > 2 ? .2 : .5) - (lx > pw - 2 ? .06 : 0), 255); if ((X - x + 200) % 12 === 6 && Math.abs(j) < 2) g.raw(X, Y, I, .9 - (j > 0 ? .4 : 0), 255); }
  });
  if (!open) layerIn(g, q => { q.ring(x + 9, b - 60, 5, 6.6, 1.9, '#8a7a66'); q.box(x + 7, b - 69, 5, 5, '#8a7a66'); }); else layerIn(g, q => q.poly([[x + hw - 1, b - h + hw + 4], [x + hw - 9, b - h + hw + 14], [x + hw - 9, b + 3], [x + hw - 1, b - 1]], '#5a3a26', { t: .5 }));
  moss(g, x - hw - 11, b - h - 12, x + hw + 12, b, .3, '#5f8238', 77, (X, Y) => { const k = d(X, Y); return (k > hw + 10 ? -.5 : k > hw ? .1 : -.08) + (Y > b - 26 ? .16 * (Y - b + 26) / 26 : 0); });
}
/* one ground floor: twice as rough as the wall above it, wider at the bottom, with roots through it. Its own sheet is wider so plants can sprawl */
const SPRAWL = 60;
function foot(TW, open) {
  const M = { ...STONE[0], gone: .035, cracks: 0 }, W = TW + SPRAWL * 2, H = FH + 26, g = new Pix(W, H), c = W / 2, x0 = SPRAWL, x1 = W - SPRAWL, base = FEET - 9, { lit } = round(TW), L = x => lit(clamp(x - SPRAWL + PAD, PAD, PAD + TW - 1)), flare = y => y < base - 58 ? 0 : Math.pow((y - base + 58) / 58, 1.7) * 11, dx = c + DOOR.dx;
  masonry(g, x0 - 12, 0, x1 + 12, base, M, { seed: 5, lit: L, u: x => { const a = clamp((x + .5 - c) / (TW / 2 + 12), -1, 1); return Math.asin(a) * TW * .5; } });
  g.cut((x, y) => x < x0 - flare(y) - (y > base - 58 ? noise(y / 4, 2) * 2 : 0) || x >= x1 + flare(y) + (y > base - 58 ? noise(y / 4, 8) * 2 : 0));
  for (let i = 0; i < 6; i++) crack(g, x0 + 10 + hash(i, 61) * (TW - 20), 10 + hash(i, 62) * 90, 30 + hash(i, 63) * 60, 90 + i); each(g, x0, 0, x1, 7, (x, y) => g.shift(y * W + x, -.26 * (1 - y / 7)));
  moss(g, 0, 0, W, base, .4, M.green, 9, (x, y) => (y < 22 ? .14 : 0) + (y > base - 50 ? (y - base + 50) / 50 * .2 : 0), L); edges(g, x0, x1, 0, base);
  door(g, dx, base, DOOR.hw, DOOR.h, open);
  layerIn(g, q => { for (const [w, y, h] of [[54, 6, 7], [47, 0, 7]]) for (let x = dx - w, i = 0; x < dx + w; i++) { const n = 17 + hash(i, y + 3) * 13, e = Math.min(dx + w, x + n), s = Math.round((hash(i, y + 8) - .5) * 3); q.box(Math.round(x), base + y + s, Math.round(e - x), h, i % 3 ? '#85836f' : '#77725f', { t: .58 }); x = e; } }); moss(g, dx - 56, base - 2, dx + 56, base + 16, .36, M.green, 23, (x, y) => (y < base + 2 ? .1 : 0));
  /* roots that have climbed out of the ground and into the wall: thick where they leave the soil, thin where they grip */
  const root = (x, y, tx, ty, r, sd) => layerIn(g, q => { const n = 9, P = []; for (let i = 0; i <= n; i++) { const k = i / n; P.push([lerp(x, tx, Math.pow(k, 1.5)) + Math.sin(k * 7 + sd) * 4 * (1 - k * .4), lerp(y, ty, Math.pow(k, .8)) + Math.sin(k * 5 + sd * 2) * 2, Math.max(.8, r * (k < .22 ? .3 + k * 3.2 : 1.24 * Math.pow(1 - k, .9)))]); } q.limb(P, '#4b3e33', { g: .62, o: -.08 }); for (const [i, dx, dy] of [[3, -13, -12], [5, 10, -15], [6, -8, -10]]) { const [a, b2, w] = P[i]; q.limb([[a, b2, w * .66], [a + dx * .6 * (sd & 1 ? 1 : -1), b2 + dy * .55, w * .42], [a + dx * (sd & 1 ? 1 : -1), b2 + dy, .7]], '#4b3e33', { g: .62, o: -.08 }); } q.tone((X, Y) => noise(X / 2 + Y * .3, Y / 7 + sd) > .64 ? -.13 : 0); }, { ink: '#1d1614' });
  root(x0 - 52, base + 10, x0 + 13, base - 88, 6.2, 1); root(x0 - 30, base + 13, x0 + 40, base - 40, 4.6, 4); root(x1 + 54, base + 9, x1 - 7, base - 74, 5.6, 6); root(x1 + 28, base + 12, x1 - 12, base - 26, 3.4, 3);
  for (const [x, y, n, s, o] of [[x0 + 8, 4, 118, 3, {}], [x0 + 30, 2, 70, 8, { cols: DRY }], [dx - 22, base - DOOR.h - 10, 46, 13, {}], [dx + 14, base - DOOR.h - 9, 34, 17, { cols: DRY }], [x1 - 9, 3, 96, 21, {}], [x0 - 6, base + 2, 56, 27, { up: 1, w: 22 }], [x1 + 4, base + 4, 74, 33, { up: 1, w: 22 }]]) ivy(g, x, y, n, s, o);
  sconce(g, null, c + TORCH[0], FEET + TORCH[1]); light(g, WET, [{ x: c + TORCH[0], y: FEET + TORCH[1], r: 172, c: WARM, p: .8 }]); return g;
}

/* ---------- inside ---------- */
/* a room is described by K: x0..x1 and y0..y1 are its walls, cx its middle, fy the row feet stand on, hz where the back wall meets the floor */
const INSIDE = [
  { amb: [.4, .42, .56], floor: '#77756a' }, { amb: [.78, .66, .74], floor: '#a08a8e' }, { amb: [.6, .64, .73], floor: '#878e98' }, { amb: [.98, .97, .95], floor: '#b98a5c' }, { amb: [1, .93, .82], floor: '#a9693c' }, { amb: [.74, .81, 1], floor: '#8fa2cc' }, { amb: [.86, .82, 1], floor: '#3c357c' }
];
const inRoom = (g, K, f) => layerIn(g, q => { f(q); if (K.x0 > 0) q.cut((x, y) => x < K.x0 || x >= K.x1 || y < K.y0); });
/* a stairwell in the back wall, tall enough to walk into. s: 1 climbs away to the right, -1 goes down to the left */
function stairs(g, K, s, M) {
  const slim = K.x1 - K.x0 < 190, hw = slim ? 14 : 18, x = s > 0 ? K.x1 - (slim ? 5 : 9) : K.x0 + (slim ? 4 : 8), b = K.hz + 1, h = Math.min(150, K.hz - K.y0 - 14), top = b - h + hw, A = ramp(M.base), D = ramp('#2a2434'), d = (X, Y) => Y < top ? Math.hypot(X - x, Y - top) : Math.abs(X - x);
  each(g, Math.max(K.x0, x - hw - 6), Math.max(K.y0, b - h - 6), Math.min(K.x1, x + hw + 7), b, (X, Y) => { const k = d(X, Y); if (k > hw + 5) return; if (k > hw) return g.raw(X, Y, A, .66 + (hash(Math.floor((Y < top ? Math.atan2(Y - top, X - x) * 14 : Y) / 9), 6 + s) - .5) * .24 - (k > hw + 4 ? .34 : 0), 255);
    const u = (X - x) * s + hw, st = Math.floor(u / 7), v = b - Y, rise = s > 0 ? st * 8 + 6 : -9, deep = clamp((v - rise) / 120), dark = M === STONE[0] ? .16 : .3, joint = (Y - b) % 13 === 0 || (X + (Math.floor((Y - b) / 13) & 1) * 9) % 18 === 0;
    if (s > 0 && v < rise) return g.raw(X, Y, A, (v > rise - 2 ? .84 : .54 - (u - st * 7 < 1 ? .18 : 0)) - st * .045 - (M === STONE[0] ? .14 : 0), 255);
    g.raw(X, Y, A, dark - .02 + (s > 0 ? deep * .1 : clamp(1 - v / 90) * .16) - (joint ? .07 : 0) - (k > hw - 2.4 ? .1 : 0) - (s > 0 ? st * .02 : u / hw * .05), 255); });
}
/* an opening in the back wall with the real sky moving behind it */
function hole(g, x, b, hw, h, F, bars) {
  const top = b - h + hw, d = (X, Y) => Y < top ? Math.hypot(X - x, Y - top) : Math.abs(X - x), R = ramp(F); g.at(0, 0);
  each(g, x - hw - 6, b - h - 6, x + hw + 7, b + 6, (X, Y) => { const i = (Y * g.w + X) * 4; if (Y >= b) { g.raw(X, Y, R, Y === b ? .88 : Y > b + 3 ? .2 : .54, 255); return; } const k = d(X, Y); if (k > hw + 5.4) return; if (k > hw) return g.raw(X, Y, R, .58 + (hash(Math.floor((Y < top ? Math.atan2(Y - top, X - x) * hw : Y) / 8), X < x ? 3 : 4) - .5) * .22 + (X < x ? -.08 : .12) - (k > hw + 4.4 ? .3 : 0), 255);
    if (bars && bars(X, Y)) return g.raw(X, Y, R, .34, 255); g.c[i + 3] = 0; });
}
/* light falling in from a window, laid over the finished room */
const beam = (g, K, x, y, hw, len, lean, col, a) => { const c = hex(col), m = K.full ? 0 : K.x1 - K.x0 < 190 ? 24 : 32; each(g, K.x0 + m, Math.max(K.y0, y), K.x1 - m, y + len, (X, Y) => { const k = (Y - y) / len, u = Math.abs(X - x - (Y - y) * lean) / (hw * (1 + k * .5)); if (u < 1) mix(g, X, Y, c, Math.round((1 - k * .8) * (1 - u * u) * 4 + dith(X, Y)) / 4 * a); }); };

const PROP = { // all stand at x on the row b
  rubble: (g, K, x, b, M) => inRoom(g, K, q => { for (let i = 0; i < 9; i++) { const w = 6 + hash(i, x) * 8, h = 4 + hash(i, x + 1) * 4; q.box(x - 14 + hash(i, x + 2) * 24 - w / 2 | 0, b - h - (i > 5 ? 6 : 0) + hash(i, 4) * 3 | 0, w | 0, h | 0, i % 3 ? M.base : M.alt, { t: .56 }); } }),
  fern: (g, K, x, b) => inRoom(g, K, q => { for (let i = 0; i < 7; i++) { const a = (i - 3) * .36, l = 15 - Math.abs(i - 3) * 1.4; for (let k = 0; k < l; k++) { const X = x + Math.sin(a) * k * 1.25, Y = b - k * (1.15 - Math.abs(a) * .3) + k * k * .035 * Math.abs(a); q.put(Math.round(X), Math.round(Y), ramp('#4f8a3c'), .56 - k * .012); if (k > 2) for (const s of [-1, 1]) q.put(Math.round(X + s * Math.max(0, 2.6 - k * .13)), Math.round(Y + 1), ramp('#5f9a42'), .6 + s * .1); } } }),
  weeds: (g, K, x, b) => tuft(g, x, b, 5, '#5d8a40'),
  crate: (g, K, x, b) => { crate(g, x, b, 24, '#7d5a3e'); inRoom(g, K, q => q.poly([[x - 14, b - 24], [x + 9, b - 30], [x + 10, b - 27], [x - 13, b - 21]], '#7d5a3e', { t: .7 })); },
  puddle: (g, K, x, b) => { each(g, x - 24, b - 2, x + 25, b + 6, (X, Y) => { if (((X - x) / 23) ** 2 + ((Y - b - 2) / 3.6) ** 2 < 1 + (noise(X / 4, Y) - .5) * .5) g.raw(X, Y, ramp('#4f6f86'), .42 + (noise(X / 6, Y / 1.2) - .5) * .5, 255); }); },
  stump: (g, K, x, b, M) => inRoom(g, K, q => { q.box(x - 11, b - 6, 23, 7, M.base, { t: .62 }); q.col(x, b - 40, b - 6, 8, M.base, { fold: 3.4, fd: .1 }); q.cut((X, Y) => Y < b - 34 + noise(X / 3, 4) * 14); }),
  chain: (g, K, x, b) => inRoom(g, K, q => { for (let i = 0; i < 9; i++) q.ring(x, K.y0 + 3 + i * 8, 3, 4.6, 1.5, '#7d7470'); q.ring(x, K.y0 + 79, 6, 6, 2, '#7d7470'); }),
  web: (g, K, x) => { const s = x < K.cx ? 1 : -1, X0 = s > 0 ? K.x0 : K.x1 - 1; for (let a = 0; a < 5; a++) { const t = a / 4 * 1.57; for (let r = 0; r < 26; r += 1.4) g.px(X0 + s * Math.cos(t) * r, K.y0 + 2 + Math.sin(t) * r, '#aeb6c4', 90); } for (const r of [9, 16, 23]) for (let a = 0; a < 40; a++) { const t = a / 40 * 1.57, q = r - Math.abs(Math.sin(t * 8)) * 2; g.px(X0 + s * Math.cos(t) * q, K.y0 + 2 + Math.sin(t) * q, '#c5ccd8', 90); } },
  sprout: (g, K, x, b) => { pot(g, x, b, '#a86a58'); inRoom(g, K, q => { q.line(x, b - 18, x, b - 28, '#4f8a3c', .5); q.ball(x - 4, b - 29, 4.4, 2.6, '#6fb04a').ball(x + 4, b - 31, 4.4, 2.6, '#7fc058'); }); },
  candles: (g, K, x, b) => { inRoom(g, K, q => { for (const [i, h] of [[-6, 10], [0, 16], [6, 8]]) q.box(x + i - 2, b - h, 5, h, '#f0e2c8', { t: .7 }); }); return [[x - 6, b - 13], [x, b - 19], [x + 6, b - 11]]; },
  bed: (g, K, x, b) => inRoom(g, K, q => { q.box(x - 20, b - 7, 40, 8, '#b0607a', { t: .56 }); q.box(x - 20, b - 13, 13, 8, '#f3e6e0', { t: .72 }); q.box(x - 6, b - 9, 26, 7, '#7f6fb8', { t: .6 }); for (let i = 0; i < 3; i++) q.bar(x + i * 8 - 2, b - 8, 2, 5, '#d7c8f0'); }),
  tally: (g, K, x, y) => { for (let i = 0; i < 17; i++) { const X = x + i % 5 * 4 + (i / 5 | 0) % 2 * 24, Y = y + (i / 10 | 0) * 15; if (i % 5 === 4) for (let k = 0; k < 17; k++) g.px(X - 17 + k, Y + 9 - k * .5, '#d9dfe6', 200); else for (let k = 0; k < 10; k++) g.px(X, Y + k, '#d9dfe6', 200); } },
  bucket: (g, K, x, b) => inRoom(g, K, q => { q.col(x, b - 14, b, y => 9 - (y - b + 14) * .16, '#7f8894'); q.ball(x, b - 14, 9, 2.6, '#4f7f9c', { g: .3 }); q.ring(x, b - 17, 9, 8, 1.2, '#5b626e', { clip: (X, Y) => Y < b - 15 }); }),
  brave: (g, K, x, b) => { crack(g, x, b - 44, 40, 5); inRoom(g, K, q => { q.line(x, b - 1, x + 1, b - 17, '#5f8a48', .5); q.ball(x - 3, b - 8, 3.4, 1.8, '#74a857').ball(x + 4, b - 11, 3.4, 1.8, '#74a857'); for (let i = 0; i < 6; i++) q.ball(x + 1 + 3.4 * Math.cos(i * 1.05), b - 20 + 3.4 * Math.sin(i * 1.05), 2.2, 2.2, '#ffd45c', { g: .4 }); q.ball(x + 1, b - 20, 1.7, 1.7, '#a8602e'); }); },
  shelf: (g, K, x, b) => { inRoom(g, K, q => q.box(x - 20, b - 92, 40, 92, '#8a5230', { t: .46 })); const B = ['#c0483a', '#2f7f9a', '#d9a03c', '#3d8f63', '#8a4f9a', '#e8dcc0', '#3f5fa8']; for (let s = 0; s < 4; s++) { g.bar(x - 17, b - 88 + s * 22, 34, 18, '#3d2016'); let X = x - 17; for (let i = 0; X < x + 14; i++) { const w = 3 + (hash(i, s + x) * 3 | 0), h = 11 + (hash(i, s + 9) * 6 | 0); if (hash(i, s + 30) > .14) each(g, X, b - 70 + s * 22 - h, Math.min(x + 17, X + w), b - 70 + s * 22, (a, c) => g.raw(a, c, ramp(B[hash(i, s + 50) * 7 | 0]), a === X ? .8 : a === X + w - 1 ? .3 : .56, 255)); X += w; } g.bar(x - 18, b - 70 + s * 22, 36, 2, '#a8683c'); } },
  plant: (g, K, x, b) => { pot(g, x, b, '#4f86b8'); inRoom(g, K, q => { for (let i = 0; i < 9; i++) { const a = -1.57 + (i - 4) * .33, l = 15 + hash(i, 3) * 9; q.limb([[x, b - 18, 1.4], [x + Math.cos(a) * l * .6, b - 20 + Math.sin(a) * l * .8, 2.8], [x + Math.cos(a) * l, b - 16 + Math.sin(a) * l, .8]], i & 1 ? '#5fae4c' : '#4a9440', { g: .6 }); } }); },
  easel: (g, K, x, b) => inRoom(g, K, q => { q.limb([[x - 12, b, 1.4], [x - 1, b - 66, 1.4]], '#a8703f').limb([[x + 12, b, 1.4], [x + 1, b - 66, 1.4]], '#a8703f'); q.box(x - 17, b - 58, 34, 30, '#fff8e8', { t: .82 }); each(q, x - 15, b - 56, x + 15, b - 30, (X, Y) => q.raw(X, Y, ramp(Y < b - 40 ? '#8fd4f5' : '#6fae4c'), .62, 255)); q.ball(x + 7, b - 50, 3.6, 3.6, '#ffd84a'); q.poly([[x - 9, b - 32], [x - 7, b - 53], [x - 3, b - 53], [x - 1, b - 32]], '#a89f8c', { t: .66 }); q.box(x - 17, b - 28, 34, 3, '#a8703f'); }),
  chair: (g, K, x, b) => inRoom(g, K, q => { q.box(x - 17, b - 40, 34, 32, '#b04a3a', { t: .5 }); q.ball(x, b - 40, 17, 9, '#b04a3a', { g: .4 }); q.box(x - 13, b - 18, 26, 10, '#d0685a', { t: .66 }); for (const s of [-1, 1]) { q.ball(x + s * 16, b - 21, 5, 5, '#b04a3a').box(x + s * 16 - 4, b - 21, 9, 15, '#b04a3a', { t: .56 }).box(x + s * 14 - 2, b - 6, 4, 6, '#6b3a22'); } }),
  cat: (g, K, x, b) => inRoom(g, K, q => { q.ball(x, b - 6, 14, 7, '#e8924a', { g: .55 }); q.limb([[x + 12, b - 3, 2.4], [x + 3, b - 1, 2.6], [x - 6, b - 1, 1.6]], '#e8924a'); q.ball(x - 9, b - 9, 6, 5.4, '#e8924a', { g: .5 }); q.poly([[x - 14, b - 12], [x - 13, b - 18], [x - 9, b - 13]], '#e8924a', { t: .7 }).poly([[x - 9, b - 13], [x - 5, b - 18], [x - 4, b - 11]], '#e8924a', { t: .56 }); q.tint((X, Y) => X > x - 3 && (X - x + 20) % 6 < 2 && Y < b - 5 ? '#b5602c' : null); q.bar(x - 12, b - 9, 2, 1, '#5a2c1a').bar(x - 8, b - 9, 2, 1, '#5a2c1a'); }),
  scope: (g, K, x, b) => inRoom(g, K, q => { for (const s of [-10, 0, 10]) q.limb([[x, b - 34, 1.5], [x + s, b, 1.2]], '#8a6a3a'); q.cap(x - 11, b - 28, x + 11, b - 47, 4, 5.4, '#d9a64a').cap(x - 17, b - 24, x - 11, b - 28, 2.4, 2.6, '#5b6a96'); q.ball(x + 12, b - 48, 5.4, 5.4, '#bfe8ff', { g: .3 }); }),
  brazier: (g, K, x, b) => { inRoom(g, K, q => { q.limb([[x, b - 26, 2], [x, b - 2, 2]], '#6b7aa8').box(x - 8, b - 3, 17, 4, '#6b7aa8'); q.poly([[x - 11, b - 34], [x + 11, b - 34], [x + 6, b - 24], [x - 6, b - 24]], '#8296c4', { t: .66 }); }); return [[x - 4, b - 36], [x + 4, b - 36], [x, b - 38]]; },
  snow: (g, K, x, b) => inRoom(g, K, q => q.ball(x, b + 1, 24, 9, '#eef4ff', { g: .4, o: .05, clip: (X, Y) => Y <= b + 2 })),
  orrery: (g, K, x, b) => inRoom(g, K, q => { q.box(x - 9, b - 4, 19, 5, '#d9a64a').limb([[x, b - 4, 1.6], [x, b - 44, 1.6]], '#d9a64a'); q.ring(x, b - 46, 21, 7, 1.3, '#ffd98a').ring(x, b - 46, 13, 17, 1.3, '#d9a64a'); q.ball(x, b - 46, 6, 6, '#ffcf4a', { g: .6 }).ball(x + 20, b - 47, 3.4, 3.4, '#5cc8f7').ball(x - 14, b - 41, 2.8, 2.8, '#ff8fb0').ball(x + 4, b - 62, 2.6, 2.6, '#9be08a'); }),
  crystal: (g, K, x, b) => { gem(g, x - 7, b, 26, '#8f7bff', -4); gem(g, x + 6, b, 36, '#5cd8ff', 3); gem(g, x + 16, b, 18, '#ff8fe0', 5); },
  floaty: (g, K, x, b) => { for (const [i, y, c] of [[0, 0, '#5cd8ff'], [9, 26, '#ff8fe0'], [-8, 40, '#8f7bff']]) inRoom(g, K, q => q.poly([[x + i, b - 70 - y - 9], [x + i + 5, b - 70 - y], [x + i, b - 70 - y + 9], [x + i - 5, b - 70 - y]], c, { t: .86, gx: .4 })); }
};

const far = (K, a, b) => (K.x1 - K.x0 < 190 ? a : Math.min(b, (K.x1 - K.x0) / 2 - 44)); // how far from the middle a prop stands
const sconce = (g, K, x, y) => torch(g, Math.round(x), Math.round(y));
const lamp = ([x, y], r = 118, p = 1, c = WARM) => ({ x, y, r, c, p });
/* what each stage puts in its rooms. n is the floor, so neighbours differ. Returns flames, and light that falls on the walls */
const ROOM = {
  storm(g, K, n, M) {
    const { cx, fy, hz, x0, x1 } = K, a = far(K, 40, 74), s = n & 1 ? 1 : -1, P = PROP, low = ['rubble', 'fern', 'stump', 'crate'], F = [];
    P[low[hash(n, 3) * 4 | 0]](g, K, cx + s * a, fy - 1, M); P[low[hash(n, 4) * 3 | 0]](g, K, cx - s * (a + 2), fy + 1, M); if (hash(n, 5) > .35) P.puddle(g, K, cx - s * 24, fy + 1); P.weeds(g, K, cx + s * (a - 18), fy + 2); P.weeds(g, K, cx - s * (a - 13), fy + 3);
    if (hash(n, 6) > .45) P.chain(g, K, cx - s * (a - 9), 0); P.web(g, K, n & 2 ? x0 : x1); root(g, K, n & 2 ? x1 : x0, n);
    for (let i = 0; i < (K.x1 - K.x0) / 46; i++) ivy(g, x0 + 26 + (i + hash(n, i)) * 40, K.y0 + 1, 22 + hash(i, n) * 44, n * 5 + i, { cols: i & 1 ? DRY : LEAF, w: 12 });
    F.push(sconce(g, K, cx + s * (a - 2), hz - 102)); if (n === 1 || n % 5 === 0) F.push(sconce(g, K, cx - s * (a - 2), hz - 102));
    return { flames: F, lamps: F.map(f => lamp(f, 124, 1)) };
  },
  pink(g, K, n, M) {
    const { cx, fy, hz } = K, a = far(K, 40, 72), s = n & 1 ? 1 : -1, x = cx - s * a, F = []; hole(g, x, hz - 76, 9, 42, '#cdb2b2');
    PROP[['sprout', 'crate', 'bed', 'fern'][hash(n, 3) * 4 | 0]](g, K, cx + s * (a + 1), fy, M); PROP[['fern', 'sprout', 'rubble'][hash(n, 4) * 3 | 0]](g, K, x + s * 2, fy + 1, M); PROP.weeds(g, K, cx + s * (a - 20), fy + 3); ivy(g, cx - s * (a - 21), K.y0 + 1, 34, n, { bloom: .2, w: 11 }); ivy(g, cx + s * (a + 12), K.y0 + 1, 26, n + 3, { bloom: .2, w: 11 });
    F.push(sconce(g, K, cx + s * a, hz - 100)); return { flames: F, lamps: [lamp(F[0], 110, .55), { x, y: hz - 90, r: 92, c: [.5, .26, .34] }], beams: [[x, hz - 112, 9, 120, s * .34, '#ffd7dc', .3]] };
  },
  wall(g, K, n, M) {
    const { cx, fy, hz } = K, a = far(K, 40, 72), s = n & 1 ? 1 : -1, x = cx - s * a; hole(g, x, hz - 74, 7, 54, '#a4abb5', X => Math.abs(X - x) === 3 || X === x);
    each(g, x - 10, hz - 68, x + 11, hz, (X, Y) => hash(X, n) > .66 && g.shift(Y * g.w + X, -.14 * (1 - (Y - hz + 68) / 70)));
    if (hash(n, 6) < .5) PROP.tally(g, K, cx + s * a - 20, hz - 96); else crack(g, cx + s * a, hz - 124, 70, n); PROP[['bucket', 'crate', 'brave', 'stump'][hash(n, 3) * 4 | 0]](g, K, cx + s * (a + 1), fy, M); hash(n, 7) < .55 ? PROP.brave(g, K, x + s * 4, fy + 1) : PROP.bucket(g, K, x, fy);
    const F = [sconce(g, K, cx + s * (a - 6), hz - 108)]; return { flames: F, lamps: [lamp(F[0], 84, .42)], beams: [[x, hz - 122, 7, 128, s * .3, '#dfe6ee', .26]] };
  },
  clear(g, K, n, M) {
    const { cx, fy, hz } = K, a = far(K, 40, 54), s = n & 1 ? 1 : -1; rug(g, K, '#3f86c4', '#f3ead8'); for (const k of [-1, 1]) { const x = cx + k * a; hole(g, x, hz - 62, K.x1 - K.x0 > 190 ? 15 : 11, 68, '#f5ecdc', (X, Y) => Math.abs(X - x) < .6 || (hz - 62 - Y) % 20 === 0); }
    beams(g, K, '#8a5a38'); PROP[['shelf', 'plant', 'easel'][n % 3]](g, K, cx + s * (a + 4), fy - 2); PROP[['plant', 'sprout'][hash(n, 4) * 2 | 0]](g, K, cx - s * (a + 2), fy + 1); ivy(g, cx - s * (a - 17), K.y0 + 6, 30, n, { bloom: .16, w: 11 });
    return { lamps: [], beams: [-1, 1].map(k => [cx + k * a, hz - 124, 11, 134, .3, '#fff8dc', .34]) };
  },
  gold(g, K, n, M) {
    const { cx, fy, hz } = K, a = far(K, 40, 56), s = n & 1 ? 1 : -1; rug(g, K, '#b3263f', '#ffc62e'); for (const k of [-1, 1]) { const x = cx + k * a; hole(g, x, hz - 40, 12, 106, '#fff0cc', (X, Y) => Math.abs(X - x) < .6 || (hz - 40 - Y) % 26 === 0); }
    beams(g, K, '#7a4326'); inRoom(g, K, q => { q.box(cx - 13, K.y0 + 11, 27, 3, '#8a5a34'); q.col(cx, K.y0 + 14, K.y0 + 66, () => 10, n % 4 < 2 ? '#c8303f' : '#3f6fc0', { fold: 1, fd: .14 }); q.cut((X, Y) => Y > K.y0 + 57 && Math.abs(X - cx) < (Y - K.y0 - 57) * 1.1); q.poly(star5(cx, K.y0 + 33, 6), '#ffe3a0', { t: .85 }); });
    PROP[['chair', 'shelf', 'plant'][n % 3]](g, K, cx + s * (a + 5), fy - 1); PROP[hash(n, 4) < .5 ? 'cat' : 'sprout'](g, K, cx - s * (a - 2), fy + 2);
    return { lamps: [{ x: cx, y: hz - 60, r: 130, c: [.16, .1, 0] }], beams: [-1, 1].map(k => [cx + k * a, hz - 146, 12, 156, -.34, '#ffe9a8', .5]) };
  },
  aurora(g, K, n, M) {
    const { cx, fy, hz } = K, slim = K.x1 - K.x0 < 190, a = far(K, 45, 82), s = n & 1 ? 1 : -1, hw = slim ? 38 : Math.min(58, (K.x1 - K.x0) * .26); hole(g, cx, hz - 14, hw, 150, '#eaf2ff', (X, Y) => Math.abs(Math.abs(X - cx) - hw * .5) < .7 && Y < hz - 100 || Math.abs(Y - hz + 100) < .7);
    inRoom(g, K, q => { q.ball(cx - hw * .5, hz - 13, hw * .42, 4.4, '#f2f7ff', { g: .4, o: .08 }).ball(cx + hw * .55, hz - 13, hw * .34, 3.4, '#f2f7ff', { g: .4, o: .08 }); }); const F = PROP.brazier(g, K, cx + s * (a + 2), fy); hash(n, 3) < .55 ? PROP.scope(g, K, cx - s * (a + 1), fy) : PROP.snow(g, K, cx - s * a, fy + 1);
    return { flames: F.slice(2), lamps: [lamp(F[2], 116, .62), { x: cx, y: hz - 80, r: 120, c: [.02, .16, .2] }] };
  },
  stars(g, K, n, M) {
    const { cx, fy, hz } = K, w = K.x1 - K.x0, s = n & 1 ? 1 : -1, N = K.full ? Math.ceil(w / 53) | 1 : w < 190 ? 2 : 3, hw = N === 2 ? 22 : 20, gap = hw * 2 + 11; for (let i = 0; i < N; i++) hole(g, Math.round(cx + (i - (N - 1) / 2) * gap), hz - 20, hw, 146, '#d8b45a');
    PROP[['orrery', 'crystal', 'scope'][n % 3]](g, K, cx + s * far(K, 44, 62), fy); PROP[['crystal', 'floaty', 'orrery'][hash(n, 4) * 3 | 0]](g, K, cx - s * far(K, 44, 64), fy); for (let i = 0; i < 14; i++) { const x = K.x0 + hash(i, n) * w | 0, y = K.y0 + 6 + hash(i, n + 2) * 16 | 0; g.px(x, y, '#ffe9a8').px(x + 1, y, '#b8944a').px(x, y + 1, '#b8944a'); }
    return { lamps: [{ x: cx, y: hz - 60, r: 130, c: [.2, .16, .3] }] };
  }
};
const beams = (g, K, R) => inRoom(g, K, q => { for (let x = K.cx % 38; x < K.x1 + 20; x += 38) q.box(x - 4 | 0, K.y0, 9, 11, R, { t: .44 }); q.box(K.x0 - 2, K.y0 - 2, K.x1 - K.x0 + 4, 7, R, { t: .56 }); });
const rug = (g, K, a, b) => each(g, K.x0, K.hz + 2, K.x1, K.fy + 26, (x, y) => { const u = Math.hypot((x - K.cx) / 46, (y - K.fy) / (K.full ? 11 : 7.4)); if (u < 1) g.raw(x, y, ramp(u > .8 && u < .92 ? b : a), .54 + (noise(x / 2, y) - .5) * .1 - (y - K.fy) * .01, 255); });
/* a root that has pushed through the wall of an old room */
const root = (g, K, x, n) => inRoom(g, K, q => { const s = x === K.x0 ? 1 : -1, P = []; for (let i = 0; i <= 8; i++) P.push([x + s * (i * 3.4 - 5 + Math.sin(i + n) * 3), K.y0 + 14 + i * i * 1.5 + hash(n, 9) * 10, 4.6 * (1 - i / 9.5)]); q.limb(P, '#4b3e33', { g: .6, o: -.05 }); q.limb([P[4], [P[4][0] + s * 13, P[4][1] + 9, .7]].map(([a, b, r], i) => [a, b, i ? .7 : 2]), '#4b3e33', { g: .6, o: -.05 }); });

/* paint one room into g, inside the walls given by K */
function furnish(g, K, si, n) {
  const M = STONE[si], I = INSIDE[si], sd = n * 7 + si * 31 + 1, w = K.x1 - K.x0, { x0, x1, y0, hz, cx, fy } = K, end = K.full ? g.h : FH - SLAB;
  masonry(g, x0, y0, x1, hz, M, { seed: sd, gone: K.full ? 1 : .6, lit: (x, y) => -.06 - .15 * Math.pow(Math.min(1, Math.abs(x - cx) / (w / 2)), 3) - .16 * clamp(1 - (y - y0) / 34) }); for (let i = 0; i < M.cracks * w / 180; i++) crack(g, x0 + 20 + hash(i, sd) * (w - 40), y0 + 10 + hash(i, sd + 3) * 70, 26 + hash(i, sd + 6) * 44, sd * 9 + i);
  moss(g, x0, y0, x1, hz, M.moss * .86, M.green, sd + 2, (x, y) => (y > hz - 34 ? (y - hz + 34) / 34 * .16 : 0) + (y < y0 + 16 ? .1 : 0) - .05);
  ground(g, K, I.floor, { w: 25, alt: si < 2 ? '#5f7a48' : si === 6 ? '#5a4fb0' : I.floor, p: [.24, .1, 0, 0, 0, 0, .3][si] }); if (si < 2) { moss(g, x0, hz, x1, end, si ? .3 : .42, M.green, sd + 5); for (let i = 0; i < 5; i++) crack(g, x0 + hash(i, sd + 20) * w, hz + 1, 9, sd + i); }
  each(g, x0, hz - 5, x1, hz, (x, y) => g.shift(y * g.w + x, -.05 * (y - hz + 6))); if (!K.full) { stairs(g, K, -1, M); stairs(g, K, 1, M); }
  const R = ROOM[STAGES[si].id](g, K, n, M); light(g, I.amb, R.lamps); for (const b of R.beams || []) beam(g, K, ...b); return R;
}
/* a floor cut open: section of wall, room, section of wall, slab */
function cutaway(si, TW, n) {
  const M = STONE[si], g = new Pix(TW + PAD * 2, FH), a = PAD, b = PAD + TW, K = { x0: a + WALL, x1: b - WALL, y0: 0, hz: FEET - 9, fy: FEET, cx: PAD + TW / 2, W: g.w, H: FH }, R = furnish(g, K, si, n), sd = n + 40;
  each(g, 0, 0, g.w, FH, (x, y) => { if (x < K.x0 || x >= K.x1 || y >= FH - SLAB) g.c[(y * g.w + x) * 4 + 3] = 0; }); g.at(0, 0);
  for (const [l, r, d] of [[a, K.x0, 1], [K.x1, b, -1]]) { const p = new Pix(g.w, FH); masonry(p, l, 0, r, FH - SLAB, { ...M, bw: 15, bh: 14, gone: 0 }, { seed: sd + d, lit: () => d > 0 ? .1 : -.02 }); if (M.moss) moss(p, l, 0, r, FH - SLAB, M.moss, M.green, sd + d, (x, y) => y < 26 ? .1 : 0); each(p, l, 0, r, FH - SLAB, (x, y) => { const q = d > 0 ? r - 1 - x : x - l; if (q < 2) p.shift(y * p.w + x, q ? -.18 : -.42); }); g.blit(p); }
  ledge(g, a - 3, b + 3, FH - SLAB, SLAB, M, sd, x => .06 - .18 * (x - a) / TW); if (M.moss > .15) { moss(g, a - 3, FH - SLAB, b + 3, FH, M.moss * 1.1, M.green, sd, (x, y) => (FH - 6 - y) * .02); for (let i = 0; i < 4; i++) ivy(g, i & 1 ? b - 3 : a + 3, 4 + hash(i, n) * 40, 26 + hash(i, n + 3) * 60, n * 3 + i, { w: 11, cols: si === 2 ? DRY : LEAF }); }
  if (si === 6 || si === 4) each(g, a - 3, FH - 10, b + 3, FH - 7, (x, y) => g.raw(x, y, ramp('#ffc94a'), .74 - (y - FH + 10) * .16, 255)); if (si === 5) for (let x = a - 3; x < b + 3; x++) if (x < K.x0 || x >= K.x1) for (let y = 0; y < 3 + noise(x / 4, n) * 4; y++) g.put(x, FH - SLAB - 2 + y, ramp('#f2f7ff'), .82 - y * .07);
  edges(g, a, b); return { canvas: g.canvas(), flames: R.flames || [], K };
}

/* ---------- the ground the tower stands on: cracked paving, weeds, bare trees ---------- */
const TORCH = [-75, -128]; // the one light outside, measured from the tower's middle and the row feet stand on
const WET = [.6, .66, .84];
function deadTree(g, x, b, h, sd, R = '#3a3a48') {
  layerIn(g, q => {
    const go = (X, Y, a, l, r, d) => { const P = [[X, Y, r]]; let A = a, u = X, v = Y; for (let i = 1; i <= 4; i++) { A += (hash(sd + d * 7 + i, X | 0) - .5) * .42; u += Math.sin(A) * l / 4; v -= Math.cos(A) * l / 4; P.push([u, v, Math.max(.6, r * (1 - i * .15))]); } q.limb(P, R, { g: .55, o: -.04 * d }); if (d < 4) for (const s of [-1, 1]) if (d < 2 || hash(sd + d, s + (u | 0)) > .22) { const [px, py] = P[s > 0 ? 4 : 3]; go(px, py, A + s * (.38 + hash(sd, d * 3 + s) * .5), l * (.58 + hash(d, sd + s) * .2), r * .56, d + 1); } };
    go(x, b, (hash(sd, 1) - .5) * .24, h * .42, h / 21, 0); for (const s of [-1, 1]) q.limb([[x, b - 4, h / 24], [x + s * h * .06, b + 1, h / 30], [x + s * h * .11, b + 3, .8]], R, { g: .55 });
  }, { ink: '#191823' });
}
const bush = (g, x, b, w, h, sd, R = '#2f4a35') => layerIn(g, q => { for (let i = 0; i < 26; i++) { const u = hash(i, sd) * 2 - 1, k = 1 - u * u, X = x + u * w, Y = b - hash(i, sd + 1) * h * k; q.ball(X, Y, 2.6 + hash(i, sd + 2) * 3, 2.2 + hash(i, sd + 3) * 2.4, R, { g: .34, o: -.12 + (1 - (b - Y) / h) * -.1 + (hash(i, sd + 4) - .5) * .14, clip: (c, d) => d <= b + 1 }); } q.tone((X, Y) => hash(X, Y) > .7 ? .13 : hash(X + 7, Y) > .7 ? -.14 : 0); }, { ink: '#131b1b' });
/* tall grass standing in front of whatever is behind it */
const grass = (g, x, b, n, h, sd, R = '#5d7d42') => { const A = ramp(R); for (let i = 0; i < n; i++) { const X = x + (hash(i, sd) - .5) * n * 1.7, l = h * (.5 + hash(i, sd + 1) * .7), a = (hash(i, sd + 2) - .5) * 1.1; for (let k = 0; k < l; k++) { const t = k / l, u = Math.round(X + a * t * t * l * .7), v = Math.round(b - k); g.put(u, v, A, .3 + t * .42 + (hash(i, sd + 3) - .5) * .16); if (t < .45) g.put(u + 1, v, A, .24 + t * .3); } } };
/* the clearing. back goes behind the tower, front in front of it. both start `rise` rows above the feet */
const RISE = 190;
function yard(W, H, fy, TW, cx = W >> 1) {
  const h = H - fy + RISE, g = new Pix(W, h), F = new Pix(W, h), f = RISE, hz = f - HORIZON, dx = cx + DOOR.dx, x0 = cx - TW / 2, x1 = cx + TW / 2, S0 = ramp('#8b8a7c'), S1 = ramp('#7d7567'), GR = ramp('#55713f'), G2 = ramp('#49633e'), D = ramp('#4c4136');
  /* trees at the edge of the clearing */
  for (const [side, w] of [[-1, x0], [1, W - x1]]) { const at = k => side < 0 ? w * k : W - w * k, sd = side < 0 ? 3 : 8; if (w > 24) deadTree(g, at(.34), hz + 7, side < 0 ? 152 : 168, sd, '#34343f'); if (w > 120) deadTree(g, at(.73), hz + 7, 124, sd + 10, '#34343f'); }
  for (let i = 0; i < W / 26 + 2; i++) bush(g, i * 26 + hash(i, 9) * 14 - 8, hz + 6, 17 + hash(i, 10) * 10, 15 + hash(i, 11) * 13, i * 3, i % 3 ? '#2c4634' : '#37503a');
  /* the paving: once a wide terrace, now mostly given back to the grass */
  const row = y => Math.floor(Math.sqrt((y - hz) * 1.7)), sc = y => 1 + (y - hz) / 52, col = (x, y) => Math.floor((x - cx) / sc(y) / 21 + (row(y) & 1) * .5 + 500);
  each(g, 0, hz, W, h, (x, y) => {
    const n = noise(x / 27 + 4, y / 11) * .6 + noise(x / 8, y / 4 + 9) * .4, way = Math.abs(x - (dx - (y - f) * .5)) / (30 + Math.max(0, y - f) * .62), walk = Math.abs(y - f - 1) / 13, on = Math.min(way, x < dx + 40 ? walk * .92 : 2) + (n - .5) * 1.15, r = row(y), c = col(x, y), haze = clamp((y - hz) / 30);
    const lost = hash(c, r * 3 + 1) < .16;
    if (on < .78 && !lost) { const edge = y > hz && row(y - 1) !== r || col(x - 1, y) !== c, lip = row(y - 2) !== r; g.raw(x, y, hash(c, r) < .3 ? S1 : S0, edge ? .15 : .5 + (hash(c + 3, r) - .5) * .2 + (noise(x / 4, y / 2) - .5) * .2 + (lip ? .14 : 0), 255); return; }
    if (on < .95 || lost) return g.raw(x, y, D, .4 + (noise(x / 3, y / 2) - .5) * .4, 255);
    g.raw(x, y, n > .52 ? GR : G2, (.34 + haze * .12) + (noise(x / 2, y / 1.3) - .5) * .42 + (n - .5) * .3, 255);
  });
  moss(g, 0, hz, W, h, .3, '#5f8238', 31, (x, y) => Math.abs(x - dx) < 60 ? -.02 : .02); for (let i = 0; i < W / 22; i++) crack(g, hash(i, 71) * W, f - 8 + hash(i, 72) * (h - f) * .9, 14 + hash(i, 73) * 20, 300 + i);
  for (const [x, y, w] of [[cx - 96, f + 26, 26], [cx + 64, f + 44, 34], [cx - 210, f + 38, 40], [cx + 230, f + 20, 34]]) each(g, x - w, y - 9, x + w, y + 9, (X, Y) => { const u = Math.hypot((X - x) / w, (Y - y) / (w * .17)) + (noise(X / 6, Y / 2) - .5) * .5; if (u < 1) g.raw(X, Y, ramp('#6b7f9e'), .46 + (noise(X / 9, Y / 1.2) - .5) * .5 - (u > .86 ? .24 : 0), 255); });
  /* stones that have come down over the years */
  const bits = [[cx - 128, f + 13, 1], [x0 - 14, f - 2, .8], [x1 + 18, f - 1, .9], [cx + 118, f + 24, 1.2], [cx - 260, f + 16, 1.2], [cx + 290, f + 12, 1]]; for (const [x, y, k] of bits) layerIn(g, q => { for (let i = 0; i < 5; i++) { const w = (7 + hash(i, x) * 9) * k, t = (5 + hash(i, x + 1) * 5) * k; q.box(x - 12 + hash(i, x + 2) * 22 | 0, y - t + hash(i, 6) * 4 | 0, w | 0, t | 0, i % 2 ? '#7c7f6f' : '#82745f', { t: .54 }); } });
  /* grass, thick at the wall and thin on the path */
  for (let i = 0; i < W / 7; i++) { const x = hash(i, 81) * W, y = hz + 4 + Math.pow(hash(i, 82), 1.4) * (h - hz); if (Math.abs(x - dx + (y - f) * .5) > 34 + (y - f) * .5) grass(g, x, y, 5 + (y - hz) / 26, 5 + (y - hz) / 13, i, i % 3 ? '#5d7d42' : '#748a45'); }
  for (let i = 0; i < TW / 7 + 8; i++) { const x = x0 - 26 + i * 7 + hash(i, 91) * 5; if (Math.abs(x - dx) > 50 || i % 5 === 0) grass(F, x, f - 5 + hash(i, 92) * 4, 6, 9 + hash(i, 93) * 9, i + 40, i % 3 ? '#5d7d42' : '#7c8c48'); }
  for (const [x, n] of [[x0 - 50, 12], [x0 - 28, 9], [x1 + 52, 12], [x1 + 27, 8]]) { grass(F, x, f + 7, n, 13, x | 0); grass(F, x, f + 8, n, 9, x + 5 | 0, '#7c8c48'); }
  for (let i = 0; i < W / 13 + 2; i++) { const e = Math.abs(i * 13 - W / 2) / (W / 2); grass(F, i * 13 + hash(i, 95) * 9, h + 2, 8, 10 + e * 26 + hash(i, 96) * 14, i + 90, i % 2 ? '#3d5a38' : '#4b6a3b'); }
  PROP.fern(F, { x0: 0 }, cx - 118, f + 6); PROP.fern(F, { x0: 0 }, cx + 104, f + 5); const T = [{ x: cx + TORCH[0], y: f + TORCH[1], r: 172, c: WARM, p: .8 }]; light(g, WET, T); light(F, WET, T); return [g.canvas(), F.canvas()];
}

/* ---------- a stage as a whole-screen backdrop, for the minigames ---------- */
const FX = ['ember', 'dust', 'dust', 'dust', 'glint', 'glint', 'glint'];
function stageRoom(f, W, H, fy, cx) {
  const si = stageAt(f), g = new Pix(W, H), b = new Pix(W, H), R = furnish(g, { x0: 0, x1: W, y0: 0, hz: fy - 11, fy, cx, W, H, full: 1 }, si, Math.max(1, f)); gradient(b, 0, fy, SKIES[si].stops); b.blit(g);
  for (let y = fy - 2; y < fy + 6; y++) for (let x = cx - 26; x <= cx + 26; x++) if (((x - cx) / 25) ** 2 + ((y - fy - 1) / 4) ** 2 < 1) b.px(x, y, '#1b0e1a', 90);
  return { canvas: b.canvas(), flames: R.flames, fx: FX[si] };
}

/* ---------- the tower on screen ---------- */
const flame = (x, a, b, t) => { for (let j = 0; j < 13; j++) { const w = (j < 4 ? 2 + j * .7 : 5 - (j - 4) * .52) + Math.sin(t * 13 + j * .9 + a) * .7, o = Math.sin(t * 9 + j * .55 + a) * j * .16; for (const [c, k] of [['#f0542c', 1], ['#ffab2e', .66], ['#fff0a8', .32]]) { const q = Math.round(w * k); if (q > 0 && (k > .5 || j < 7)) { x.fillStyle = c; x.fillRect(Math.round(a + o - q / 2), b + 3 - j, q, 1); } } } };
const shadow = (x, X, y) => { x.fillStyle = 'rgba(20, 10, 22, .36)'; for (const [j, w] of [[-1, 28], [0, 42], [1, 46], [2, 42], [3, 28]]) x.fillRect(Math.round(X - w / 2), y + j, w, 1); };
const Tower = {
  V: null, tw: 0, key: '', walls: {}, rooms: new Map(), feet: [], land: null,
  /* V: W, H of the view, fy the row feet stand on, cx the middle of the tower, top the row where the bar at the top ends */
  fit(V) {
    const TW = clamp(Math.round(V.W * .3) * 2, 168, 236), k = [V.W, V.H, V.fy, V.cx].join(); if (TW !== this.tw) { this.tw = TW; this.walls = {}; this.rooms.clear(); this.feet = []; this.key = ''; }
    if (k !== this.key) { this.key = k; this.land = null; } this.V = { ...V, TW, L: V.cx - TW / 2 }; Sky.fit({ W: V.W, H: V.H, fy: V.fy, top: V.top, edge: (V.W - TW) / 2 });
  },
  wall(f) { const si = stageAt(f), v = f & 1; return this.walls[si * 2 + v] ||= outside(si, this.tw, v).canvas(); },
  foot(open) { return this.feet[+!!open] ||= foot(this.tw, open).canvas(); },
  ground() { const { W, H, fy, cx, TW } = this.V; return this.land ||= yard(W, H, fy, TW, cx); },
  room(f) { let r = this.rooms.get(f); if (!r) { if (this.rooms.size > 3) this.rooms.delete(this.rooms.keys().next().value); this.rooms.set(f, r = cutaway(stageAt(f), this.tw, f)); } return r; },
  /* cam: the floor in view, fractions while climbing. sky: the floor whose sky shows. real: turns a drawn floor into a real one, for long climbs.
     open: { i, f, a, b }: floor i is cut open between a and b of its width. ajar: the front door. actors: draws whoever is home */
  draw(x, { cam, sky = cam, t, dt, open, ajar, real = i => i, actors }) {
    const { W, H, fy, cx, TW, L } = this.V, P = Sky.at(sky), Y = i => Math.round(fy - FEET - (i - cam) * FH), X = L - PAD, w = TW + PAD * 2, low = Math.round(fy + cam * FH), out = low - HORIZON - 40 < H, cut = (c, y, a, b) => { const p = Math.round(w * a), q = Math.round(w * b) - p; if (q > 0) x.drawImage(c, p, 0, q, FH, X + p, y, q, FH); };
    Sky.back(x, P, t, dt); if (out) x.drawImage(this.ground()[0], 0, low - RISE);
    for (let i = Math.max(0, Math.floor(cam - (H - fy + 20) / FH)); Y(i) + FH > 0; i++) { const y = Y(i); if (y > H) continue; if (!i) { x.drawImage(this.foot(ajar), L - SPRAWL, y); flame(x, cx + TORCH[0], low + TORCH[1], t); } else if (open?.i === i) { cut(this.wall(real(i)), y, 0, open.a); cut(this.wall(real(i)), y, open.b, 1); } else x.drawImage(this.wall(real(i)), X, y); }
    if (out) x.drawImage(this.ground()[1], 0, low - RISE); if (cam >= .5) Sky.weather(x, P, t);
    if (open) { const r = this.room(open.f), y = Y(open.i); cut(r.canvas, y, open.a, open.b); if (open.b - open.a > .9) for (const [a, b] of r.flames) flame(x, X + a, y + b, t); }
    actors?.(x); if (cam < .5) Sky.weather(x, P, t); Sky.front(x, P, t);
  }
};
