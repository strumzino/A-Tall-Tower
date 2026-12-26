'use strict';
/* world.js: props, the shop, wardrobe and arcade rooms, monsters, chests, icons and window frames.
   House rule for all art: no bottles, barrels, glasses, smoke, pills, needles or mushrooms.
   People play this while they are quitting something. */

const layerIn = (g, f, o) => layer(g.at(0, 0), f, o);

/* ---------- surfaces ---------- */
const each = (g, x0, y0, x1, y1, fn) => { for (let y = Math.max(0, y0 | 0); y < Math.min(g.h, y1); y++) for (let x = Math.max(0, x0 | 0); x < Math.min(g.w, x1); x++) fn(x, y); };
function brick(g, y0, y1, base, o = {}) {
  const bw = o.bw || 18, bh = o.bh || 9, A = ramp(base), B = ramp(o.alt || base), M = ramp(o.mortar || base);
  each(g, 0, y0, g.w, y1, (x, y) => {
    const r = Math.floor(y / bh), X = x + (r & 1) * (bw >> 1) + 900, b = Math.floor(X / bw), lx = X % bw, ly = y % bh;
    if (!lx || !ly) return g.put(x, y, M, .14);
    let t = .47 + (hash(b, r) - .5) * .2 + (noise(x / 3, y / 3) - .5) * .1;
    if (ly === 1 || lx === 1) t += .13; if (ly === bh - 1 || lx === bw - 1) t -= .13;
    g.put(x, y, hash(b + 5, r + 3) < (o.p ?? .12) ? B : A, t);
  });
}
function planks(g, y0, y1, base, o = {}) {
  const R = ramp(base), w = o.w || 15;
  each(g, 0, y0, g.w, y1, (x, y) => {
    const b = Math.floor(x / w), lx = x % w; if (!lx) return g.put(x, y, R, .1);
    let t = .46 + (hash(b, 4) - .5) * .16 + (noise(x / 1.6 + b * 7, y / 24) - .5) * .26; if (lx === 1) t += .12; if (lx === w - 1) t -= .1;
    g.put(x, y, R, t);
  });
}
/* ground in rough perspective: rows get taller and joints spread as they come closer */
function ground(g, K, base, o = {}) {
  const R = ramp(base), S = ramp(o.alt || base), hz = K.hz, row = y => Math.floor(Math.sqrt((y - hz) * 1.25)), col = (x, y) => Math.floor((x - K.cx) / (1 + (y - hz) / 60) / (o.w || 24) + (row(y) & 1) * .5 + 500);
  each(g, 0, hz, g.w, g.h, (x, y) => {
    const r = row(y), c = col(x, y); if (o.soft) return g.put(x, y, noise(x / 16, y / 5) > .62 ? S : R, y === hz ? .85 : .42 + noise(x / 3, y / 2) * .26);
    const edge = y > hz && row(y - 1) !== r || col(x - 1, y) !== c;
    let t = edge ? .16 : .5 + (hash(c, r) - .5) * .16 + (noise(x / 5, y / 2.5) - .5) * .14;
    if (!edge && (row(y - 2) !== r)) t += .1; if (y === hz) t = .85;
    g.put(x, y, o.check ? (c + r & 1 ? S : R) : hash(c + 3, r) < (o.p ?? .1) ? S : R, t);
  });
}
function sky(g, y1, a, b, c) {
  const A = hex(a), B = hex(b), C = hex(c || b);
  each(g, 0, 0, g.w, y1, (x, y) => {
    let k = y / y1 * 12 + BAYER[(y & 3) * 4 + (x & 3)] * 1.1; k = clamp(Math.round(k) / 12);
    const m = k < .6 ? k / .6 : (k - .6) / .4, p = k < .6 ? A : B, q = k < .6 ? B : C;
    g.px(x, y, [0, 1, 2].map(n => lerp(p[n], q[n], m)));
  });
}
/* light the finished picture: ambient colour plus soft lamps, stepped so it stays pixelly */
function light(g, amb, lamps) {
  for (let y = 0; y < g.h; y++) for (let x = 0; x < g.w; x++) {
    const i = (y * g.w + x) * 4, b = BAYER[(y & 3) * 4 + (x & 3)]; let r = amb[0], G_ = amb[1], B = amb[2];
    for (const L of lamps) { const d = Math.hypot(x - L.x, (y - L.y) * 1.08) / L.r; if (d >= 1) continue; const f = Math.round(Math.pow(1 - d, 1.35) * 9 + b * .9) / 9 * (L.p || 1); r += L.c[0] * f; G_ += L.c[1] * f; B += L.c[2] * f; }
    g.c[i] *= r; g.c[i + 1] *= G_; g.c[i + 2] *= B;
  }
}

/* ---------- props ---------- */
const crate = (g, x, b, s = 22, R = '#a86a38') => layerIn(g, q => { q.box(x - s / 2 | 0, b - s, s, s, R, { t: .5 }); q.line(x - s / 2 + 3, b - s + 3, x + s / 2 - 4, b - 4, R, .32, 2); for (const k of [0, s - 3]) { q.box((x - s / 2 | 0) + k, b - s, 3, s, R, { t: .66 }); q.box(x - s / 2 | 0, b - s + k, s, 3, R, { t: k ? .52 : .74 }); } });
const pot = (g, x, b, R = '#b5563a') => layerIn(g, q => { q.col(x, b - 17, b, y => 5 + 5.5 * Math.sin(clamp((y - b + 15) / 15) * 2.6 + .3), R).col(x, b - 19, b - 17, 6, R, { o: .12 }); q.tint((X, y) => y === b - 9 || y === b - 7 ? '#f0c070' : null); });
const torch = (g, x, y) => { layerIn(g, q => { q.cap(x, y + 6, x, y + 18, 2, 1.4, '#7a4a2c').box(x - 4, y + 3, 9, 4, '#8b95a5').box(x - 2, y + 15, 5, 3, '#8b95a5'); }); return [x, y]; };
const lantern = (g, x, y, top) => { layerIn(g, q => { q.line(x, top, x, y - 8, '#5b5563', .4); q.box(x - 5, y - 8, 11, 3, '#8b6a3a').box(x - 4, y - 5, 9, 11, '#ffdf7a', { t: .95, e: .1 }).box(x - 5, y + 6, 11, 3, '#8b6a3a'); q.line(x, y - 5, x, y + 5, '#8b6a3a', .4); }); return [x, y]; };
const gem = (g, x, b, h, R, lean = 0) => layerIn(g, q => { const w = h * .3, T = x + lean, y = b - h; q.poly([[x - w, b], [x - w * .8 + lean * .7, b - h * .66], [T, y], [T, b]], R, { t: .82, gx: .1, gy: .2 }).poly([[T, b], [T, y], [x + w * .85 + lean * .7, b - h * .6], [x + w, b]], R, { t: .5, gx: .1, gy: .2 }); q.line(T, y, T, b, R, .98).line(x - w * .5 + lean * .5, b - h * .6, x - w * .5, b - 4, R, .95); });
const tuft = (g, x, b, n = 5, R = '#57a844') => layerIn(g, q => { for (let i = 0; i < n; i++) q.poly([[x + i * 2.4 - n - 1.6, b + 1], [x + i * 3.2 - n * 1.7, b - 6 - hash(i, x) * 6], [x + i * 2.4 - n + 2, b + 1]], R, { t: .55 + hash(i, 3) * .3 }); }, { ink: '#1f3f24' });
const cloud = (g, x, y, s, R = '#ffffff', a = 1) => layerIn(g, q => { for (const [u, v, r] of [[-1.5, .15, .62], [-.8, -.35, .85], [.1, -.6, 1.05], [.95, -.25, .8], [1.6, .2, .55], [.1, .15, 1]]) q.ball(x + u * s, y + v * s, r * s, r * s * .8, R, { g: .3, o: .04, clip: (X, Y) => Y <= y + s * .42 }); }, { line: false, a });
const arch = (g, x, b, w, h, inside) => { layerIn(g, q => { q.scan(x - w - 5, b - h - 6, x + w + 5, b, '#7d8894', (X, Y) => { const top = b - h + w, d = Y < top ? Math.hypot(X - x, Y - top) : Math.abs(X - x); if (d > w + 5 || d < w) return null; const a = Y < top ? Math.floor(Math.atan2(Y - top, X - x) * 4) : Math.floor(Y / 8); return .56 + (hash(a, 2) - .5) * .2 + (d > w + 3 ? .12 : 0); }); }); each(g, x - w, b - h, x + w + 1, b, (X, Y) => { const top = b - h + w; if ((Y < top ? Math.hypot(X - x, Y - top) : Math.abs(X - x)) < w) inside(X, Y); }); };

function drawMerchant(g, x, b) {
  layerIn(g, q => { q.ball(x + 13, b - 32, 15, 18, '#8f5a34', { g: .4 }); q.box(x + 20, b - 48, 5, 12, '#e8c98a'); q.box(x + 13, b - 54, 4, 14, '#c0483a'); });
  layerIn(g, q => { q.col(x, b - 40, b, y => 13 + (y - b + 40) * .16, '#2f7f78', { fold: 1.2 }); q.ball(x, b - 45, 15.5, 16, '#2f7f78', { p: 2.2 }); q.poly([[x - 9, b - 56], [x - 3, b - 69], [x + 8, b - 58]], '#2f7f78', { t: .7 }); });
  layerIn(g, q => q.ball(x - 1, b - 43, 10.4, 10.6, '#22161f', { g: .12, o: -.24 }), { line: false });
  for (const s of [-1, 1]) { g.bar(x - 2 + s * 4, b - 46, 3, 5, '#ffe06a').bar(x - 1 + s * 4, b - 45, 1, 3, '#fffbe0'); }
  layerIn(g, q => { q.box(x - 4, b - 31, 9, 4, '#e0a326'); q.cap(x - 14, b - 26, x - 17, b - 19, 4, 3.6, '#2f7f78').ball(x - 17, b - 17, 3.8, 3.4, '#d9a27c'); });
}
function cabinet(g, x, b, R, s, art) {
  layerIn(g, q => { q.box(x - 14, b - 62, 28, 62, R, { t: .5 }); q.box(x - 14, b - 72, 28, 12, R, { t: .8 }); q.poly([[x - 16, b - 28], [x + 16, b - 28], [x + 18, b - 20], [x - 18, b - 20]], R, { t: .72 }); q.box(x - 11, b - 57, 22, 25, '#1d1626', { t: .4 }); q.box(x - 6, b - 15, 12, 11, '#1d1626', { t: .35 }); });
  g.bar(x - 9, b - 55, 18, 21, s); art(x, b - 45); g.bar(x - 11, b - 69, 22, 6, '#fff0c0'); for (let i = 0; i < 5; i++) g.bar(x - 9 + i * 4, b - 67, 2, 2, i % 2 ? '#f0463c' : '#2f9cd8');
  layerIn(g, q => { q.cap(x - 7, b - 25, x - 7, b - 31, 1, 1, '#cfd6db').ball(x - 7, b - 32, 2.6, 2.6, '#ff4b4b'); q.ball(x + 2, b - 25, 2, 1.6, '#ffd23f').ball(x + 8, b - 25, 2, 1.6, '#45e08a'); });
}

/* ---------- rooms ---------- */
const WARM = [1.25, .74, .36], CYAN = [.2, .72, .85], MAG = [.95, .25, .75];
const side = (K, d) => Math.min(d, K.W / 2 - 8); // keep props on narrow screens
const ROOMS = {
  shop: { name: 'Power-up shop', fx: 'dust', draw(g, K) {
    const { fy, cx, hz, W } = K; planks(g, 0, hz, '#9a5f38'); ground(g, K, '#b87a48', { w: 32 });
    each(g, 0, hz + 4, W, g.h, (x, y) => { const u = Math.hypot((x - cx) / 62, (y - fy - 2) / 13); if (u < 1) g.put(x, y, ramp(u > .84 ? '#ffc62e' : u > .7 ? '#7a1f3a' : '#c23a4a'), .55); });
    const stock = [(x, b) => q => q.ball(x, b - 6, 6, 6, '#3fb8ff'), (x, b) => q => q.box(x - 6, b - 10, 13, 10, '#d9574a').box(x - 1, b - 10, 3, 10, '#ffd23f'), (x, b) => q => { q.cap(x, b - 13, x, b - 1, 3, 3, '#f3e3c0').box(x - 3, b - 8, 7, 2, '#c0483a'); }, (x, b) => q => { q.ball(x, b - 1, 9, 3, '#6a3fc0').col(x, b - 13, b - 2, y => 1 + (y - b + 13) * .5, '#6a3fc0'); }, (x, b) => q => q.poly(star5(x, b - 7, 7), '#ffd23f', { t: .85 }), (x, b) => q => { q.box(x - 5, b - 7, 11, 7, '#b5563a'); q.ball(x, b - 11, 6, 5, '#5fb14a'); }, (x, b) => q => q.ring(x, b - 7, 6, 7, 2.4, '#ffc62e')];
    for (const y of [hz - 78, hz - 46, hz - 110, hz - 142]) for (const s of [-1, 1]) { const n = Math.ceil(W / 2 / 20); layerIn(g, q => q.box(s < 0 ? cx - n * 20 - 20 : cx + 30, y, n * 20 - 10, 4, '#6b3a22', { t: .62 })); for (let i = 0; i < n; i++) { const x = cx + s * (40 + i * 20), k = hash(i + (s > 0 ? 20 : 0), y) * 9 | 0; if (stock[k]) layerIn(g, stock[k](x | 0, y)); } }
    const mx = Math.round(cx + Math.min(62, W / 2 - 24)); drawMerchant(g, mx, hz + 2);
    layerIn(g, q => { q.box(mx - 28, hz - 16, 90, 7, '#c98a4a', { t: .66 }); q.box(mx - 25, hz - 9, 84, 16, '#8a4d2c', { t: .5 }); for (let i = 0; i < 4; i++) q.box(mx - 21 + i * 21, hz - 6, 17, 10, '#8a4d2c', { t: .38, e: -.14 }); });
    layerIn(g, q => { for (const [i, y] of [[0, 0], [0, 3], [0, 6], [9, 0], [9, 3]]) q.ball(mx + 24 + i, hz - 18 - y, 5, 2.2, '#ffc62e', { g: .7 }); });
    const l = lantern(g, cx - side(K, 44), 50, 0), m = lantern(g, mx, 34, 0);
    return { amb: [.66, .56, .54], lamps: [l, m].map(([x, y]) => ({ x, y, r: 130, c: WARM, p: .75 })).concat({ x: cx, y: fy - 40, r: 100, c: [.3, .24, .18] }) };
  } },
  wardrobe: { name: 'Outfit store', fx: 'glint', draw(g, K) {
    const { fy, cx, hz, W } = K, R = ramp('#c2385c'), G2 = ramp('#ffc62e'); each(g, 0, 0, W, hz, (x, y) => { const u = Math.sin((x - cx) / 5.4 + Math.sin(y / 40) * .5); g.put(x, y, R, .44 + u * .24 - y / hz * .06); });
    each(g, 0, 0, W, 60, (x, y) => { const d = 22 + 9 * Math.abs(Math.sin((x - cx) * Math.PI / 58)); if (y < d) g.put(x, y, y > d - 4 ? G2 : ramp('#8f1f45'), y > d - 4 ? .6 : .5 + Math.sin((x - cx) / 4) * .12); });
    ground(g, K, '#c08a5a', { w: 24, alt: '#8f5a3a', check: 1 });
    layerIn(g, q => { q.ball(cx, fy + 5, 46, 11, '#ffc62e', { g: .3 }).ball(cx, fy + 1, 46, 10, '#f3e6d3', { g: .12, o: .08 }).ball(cx, fy + 1, 37, 7, '#e2574a', { g: .12 }); });
    const m = cx - side(K, 68), r = cx + side(K, 74);
    layerIn(g, q => { q.box(m - 3, fy - 16, 7, 18, '#b5752e'); q.ball(m, fy - 46, 19, 33, '#ffc62e', { p: 2.6, g: .45 }); }); layerIn(g, q => q.scan(m - 15, fy - 75, m + 15, fy - 17, '#9fdcf0', (x, y) => Math.abs((x - m) / 15) ** 2.6 + Math.abs((y - fy + 46) / 29) ** 2.6 > 1 ? null : .62 + (((x + y) % 26) < 5 ? .3 : 0) - (y - fy + 75) / 260));
    layerIn(g, q => { q.box(r - 28, fy - 66, 58, 3, '#c3ccd6').box(r - 26, fy - 64, 3, 66, '#c3ccd6').box(r + 25, fy - 64, 3, 66, '#c3ccd6'); }); [['#2c63c4', -17], ['#ffcb26', -6], ['#5fb14a', 5], ['#f48fb1', 16]].forEach(([c, x]) => layerIn(g, q => { q.line(r + x, fy - 66, r + x, fy - 60, '#8b95a5', .5); q.col(r + x, fy - 60, fy - 26, y => 5.5 + (y - fy + 60) * .1, c, { fold: 1 }); }));
    return { amb: [.8, .74, .78], lamps: [{ x: cx, y: fy - 70, r: 130, c: [.42, .36, .26] }] };
  } },
  arcade: { name: 'Arcade', fx: 'glint', draw(g, K) {
    const { fy, cx, hz, W } = K; each(g, 0, 0, W, hz, (x, y) => { const t = Math.floor(x / 12) + Math.floor(y / 12), z = (y + Math.abs(((x + 400) % 48) - 24)) % 72; g.put(x, y, ramp(z < 4 ? '#22c8dc' : z > 8 && z < 12 ? '#ff4fa0' : '#3d3470'), z < 4 || z > 8 && z < 12 ? .72 : (x % 12 && y % 12 ? .4 + (t & 1) * .06 : .24)); });
    ground(g, K, '#4a3a86', { w: 20, alt: '#2f2766', check: 1 }); spots(26, 0, hz + 6, W, g.h, 4, (x, y, i) => glint(g, x, y, ['#ffd23f', '#ff4fa0', '#22c8dc'][i % 3]));
    const c = [['#e23a4a', '#1a6f8f'], ['#ffb52e', '#3a1f6a'], ['#2fb58f', '#7a1f4a'], ['#4f7fe0', '#1f5a3a']], art = [(x, y) => { g.bar(x - 6, y + 5, 13, 3, '#ffd23f').bar(x - 2, y - 3, 5, 5, '#ffffff'); }, (x, y) => { for (let i = 0; i < 4; i++) g.bar(x - 6 + i, y + 7 - i * 4, 11, 3, ['#ff5fa8', '#ffd23f', '#5fe0a0', '#3fb8ff'][i]); }, (x, y) => { for (const [i, j] of [[-6, -5], [3, -2], [-1, 5]]) g.bar(x + i, y + j, 4, 4, '#ffd23f'); }, (x, y) => { g.bar(x - 5, y - 4, 10, 9, '#ff5f7e').bar(x - 3, y - 2, 2, 3, '#ffffff').bar(x + 1, y - 2, 2, 3, '#ffffff'); }];
    const xs = []; for (let i = 0; i < Math.ceil(W / 72) + 1; i++) xs.push(cx - 58 - i * 36, cx + 58 + i * 36); xs.forEach((x, i) => x > -20 && x < W + 20 && cabinet(g, Math.round(x), hz + 5, c[i % 4][0], c[i % 4][1], art[i % 4]));
    return { amb: [.74, .68, .88], lamps: [{ x: cx - 62, y: hz - 40, r: 90, c: CYAN, p: .6 }, { x: cx + 62, y: hz - 40, r: 90, c: MAG, p: .6 }, { x: cx, y: 0, r: 120, c: MAG, p: .4 }] };
  } }
};
function drawRoom(id, W, H, fy, cx) {
  const g = new Pix(W, H), K = { W, H, fy, cx, hz: fy - 11 }, r = ROOMS[id].draw(g, K);
  if (r.lamps.length || r.amb[0] !== 1) light(g, r.amb, r.lamps);
  for (let y = fy - 2; y < fy + 6; y++) for (let x = cx - 26; x <= cx + 26; x++) if (((x - cx) / 25) ** 2 + ((y - fy - 1) / 4) ** 2 < 1) g.px(x, y, '#1b0e1a', 90); // the fella's shadow
  return { canvas: g.canvas(), ...r, K };
}

/* ---------- monsters: 76 x 70, feet at 66 ---------- */
function monster(o, hurt) {
  const g = new Pix(76, 70), R = o.R, D = ramp(R), w = o.w || 24, h = o.h || 22, cy = 64 - h;
  layer(g, q => {
    const H = '#f3e3c0';
    for (const s of [-1, 1]) {
      if (o.horn === 'bull') q.cap(38 + s * w * .6, cy - h * .6, 38 + s * (w + 5), cy - h * .8, 5, 4, H).cap(38 + s * (w + 5), cy - h * .8, 38 + s * (w + 7), cy - h - 10, 4, 1, H);
      if (o.horn === 'spike') for (const k of [.25, .7]) q.poly([[38 + s * w * k - 5, cy - h * .8], [38 + s * w * (k + .16), cy - h - 12 + k * 9], [38 + s * w * k + 5, cy - h * .75]], H, { t: .8 });
      if (o.horn === 'ears') q.poly([[38 + s * w * .3, cy - h * .8], [38 + s * w * .9, cy - h - 13], [38 + s * w * .98, cy - h * .4]], R, { t: .6 });
      if (o.horn === 'stalk') { q.cap(38 + s * 9, cy - h * .7, 38 + s * 15, cy - h - 9, 2, 2, R); q.ball(38 + s * 15, cy - h - 12, 5, 5, o.C || '#ffd23f'); }
      if (o.arms) { q.cap(38 + s * w * .85, cy + 2, 38 + s * (w + 8), cy + 12 - (o.arms === 2 ? 20 : 0), 4.4, 5.4, R, { o: -.06 }); for (const k of [-3, 0, 3]) q.ball(38 + s * (w + 9) + k, cy + 17 - (o.arms === 2 ? 30 : 0), 1.5, 2.4, H); }
      q.ball(38 + s * w * .45, 64, w * .34, 5, R, { o: -.12, clip: (x, y) => y < 67 });
    }
  });
  layer(g, q => {
    q.ball(38, cy, w, h, R, { p: o.p || 2.35, g: .55 });
    if (o.drip) for (let i = 0; i < 6; i++) { const x = 38 - w + 6 + i * (w * 2 - 12) / 5; q.cap(x, cy + h * .5, x, cy + h - 3 + hash(i, 5) * 6, 3.4, 2.6, R, { o: -.05 }); }
    if (o.belly) q.ball(38, cy + h * .5, w * .62, h * .46, o.belly, { on: 1, g: .3 });
    if (o.spots) for (const [x, y, r] of [[-.6, -.5, 4], [.55, -.62, 3], [.72, .1, 3.4], [-.78, .22, 3], [-.1, -.8, 2.6]]) q.ball(38 + x * w, cy + y * h, r, r * .8, o.spots, { on: 1, g: .3 });
    if (o.stripes) q.tint((x, y) => (y + Math.abs(x - 38) * .3 | 0) % 9 < 3 && Math.abs(x - 38) > w * .45 ? o.stripes : null);
  });
  const ey = cy - h * .22, E = o.eyes === 1 ? [[38, 9.5]] : o.eyes === 3 ? [[25, 5], [38, 6.6], [51, 5]] : [[29, 7], [47, 7]], I = o.iris || '#e23a4a';
  for (const [x, r] of E) {
    if (hurt) { for (let i = -4; i <= 4; i++) g.px(x + i, ey + i, '#24131d').px(x + i, ey - i, '#24131d').px(x + i + 1, ey + i, '#24131d').px(x + i + 1, ey - i, '#24131d'); continue; }
    layer(g, q => q.ball(x, ey, r, r * .95, '#fff8ea', { g: .3, o: .1 }));
    const a = x < 38 ? 1.2 : x > 38 ? -1.2 : 0; g.at(0, 0); for (let j = -4; j <= 4; j++) for (let i = -4; i <= 4; i++) { const d = i * i + j * j; if (d < r * 1.7) g.px(x + i + a, ey + j + 1, d < r * .7 ? '#1b0e1a' : I); } g.px(x - 1 + a, ey - 1, '#ffffff').px(x + a, ey - 1, '#ffffff');
    for (let i = -r - 1; i <= r + 1; i++) for (let j = 0; j < 4; j++) { const k = o.eyes === 1 ? Math.abs(i) * .5 : (x < 38 ? i : -i) * .5; const Y = Math.round(ey - r * .55 + k + (o.sleepy ? 3 : 0) - j); if ((i / (r + 1)) ** 2 + ((Y - ey) / (r + 1)) ** 2 < 1.1) g.put(Math.round(x + i), Y, D, j === 0 ? .1 : .5); }
  }
  const my = cy + h * .36, mw = o.mouth || w * .55;
  layer(g, q => { if (hurt) return q.ball(38, my + 3, 5, 5, '#5a1226', { g: .2 }); q.scan(38 - mw, my - 4, 38 + mw, my + 9, '#5a1226', (x, y) => { const u = (x - 38) / mw, v = o.grin ? (y - my + 4) / 11 : (y - my) / 8; return o.grin ? (u * u + v * v < 1 && y > my - 3 ? .3 : null) : u * u + v * v < 1 && y > my - 2 + u * u * 3 ? .3 : null; }); const n = o.teeth ?? 4; for (let i = 0; i < n; i++) { const x = 38 - mw * .72 + i * mw * 1.44 / Math.max(1, n - 1); q.poly([[x - 2.6, my - 2], [x, my + 4], [x + 2.6, my - 2]], '#fff6e0', { t: .85, clip: (X, Y) => q.has(X, Y) || Y < my }); } });
  if (hurt) for (let i = 0; i < g.c.length; i += 4) if (g.c[i + 3]) for (let n = 0; n < 3; n++) g.c[i + n] = g.c[i + n] * .55 + 115;
  return g;
}
const CRAVINGS = [
  { name: 'The Itch', R: '#7fc241', eyes: 2, drip: 1, horn: 'stalk', C: '#ff7fa8', teeth: 2 },
  { name: 'Just One', R: '#f0643c', eyes: 1, arms: 1, horn: 'bull', teeth: 4, spots: '#ffc53a' },
  { name: 'The Usual', R: '#4f8fe0', eyes: 2, sleepy: 1, belly: '#cfe6ff', horn: 'ears', teeth: 2 },
  { name: 'Old Habit', R: '#8a5fc0', eyes: 3, drip: 1, teeth: 5, horn: 'spike' },
  { name: 'Bad Mood', R: '#c93a52', eyes: 2, arms: 2, horn: 'bull', teeth: 6, w: 26 },
  { name: 'Nothing To Do', R: '#8fa0ad', eyes: 1, sleepy: 1, teeth: 0, w: 27, h: 19, horn: 'stalk', C: '#ffd23f' }
];
/* [floor, name, look, bonus coins] */
const BOSSES = [
  [1, 'The First Day', { R: '#e2574a', eyes: 1, horn: 'bull', arms: 1, teeth: 4 }, 40],
  [3, 'Three-Day Troll', { R: '#6cb04a', eyes: 3, horn: 'ears', arms: 2, teeth: 5, belly: '#d5e8a0' }, 60],
  [7, 'The Long Week', { R: '#e0953a', eyes: 2, stripes: '#7a3a1e', arms: 1, horn: 'spike', teeth: 6, w: 27 }, 140],
  [14, 'Fortnight Fang', { R: '#5a78d8', eyes: 2, horn: 'ears', teeth: 6, arms: 2, belly: '#c8d6ff', grin: 1 }, 240],
  [21, 'Creature of Habit', { R: '#2fa79b', eyes: 3, drip: 1, horn: 'stalk', C: '#ff5f7e', teeth: 4 }, 300],
  [30, 'The Month Maw', { R: '#c23a6a', eyes: 2, horn: 'bull', teeth: 7, mouth: 20, w: 28, h: 25, grin: 1, spots: '#ff8fb0' }, 500],
  [45, 'Boredom', { R: '#93a5b4', eyes: 1, sleepy: 1, teeth: 0, w: 29, h: 24, horn: 'stalk', C: '#ffd23f', belly: '#dfe7ee' }, 550],
  [60, 'Double Moon', { R: '#e8c24a', eyes: 2, horn: 'spike', teeth: 5, arms: 2, spots: '#b5822a', grin: 1 }, 750],
  [90, 'The Ninety', { R: '#d0443a', eyes: 3, horn: 'bull', teeth: 7, arms: 2, w: 28, h: 25, stripes: '#5a1226' }, 1000],
  [120, 'Season Shifter', { R: '#4fae6a', eyes: 2, horn: 'spike', arms: 1, teeth: 5, belly: '#ffe0a0', spots: '#ff9d3c' }, 1200],
  [180, 'Half-Year Horror', { R: '#6a4fc0', eyes: 3, drip: 1, horn: 'bull', arms: 2, teeth: 7, w: 28, h: 25, grin: 1 }, 1800],
  [270, 'The Last Temptation', { R: '#2b3a6a', eyes: 1, horn: 'spike', arms: 2, teeth: 7, w: 29, h: 26, iris: '#ffd23f', grin: 1 }, 2400],
  [365, 'The Whole Year', { R: '#ffb52e', eyes: 3, horn: 'bull', arms: 2, teeth: 8, w: 30, h: 27, grin: 1, belly: '#fff0b8', stripes: '#c0483a' }, 5000],
  [1825, 'Five Long Years', { R: '#4fc0d8', eyes: 3, horn: 'spike', arms: 2, teeth: 8, w: 30, h: 27, grin: 1, belly: '#e0fbff', spots: '#ffd84a', iris: '#7a4ce0' }, 25000]
];
let ring = BOSSES; // the bosses of this run: everyone's, and those that belong to what is being quit (roads.js)
const bossAt = f => { const b = ring.find(b => b[0] === f); if (b) return b; return f > 365 && f % 100 === 0 ? [f, 'Elite of floor ' + f, BOSSES[(f / 100 | 0) % 12][2], 1500] : null; };
const nextBoss = f => { while (!bossAt(++f)); return f; };
const lastBoss = f => { while (f > 0 && !bossAt(f)) f--; return f; };

/* ---------- chest: 52 x 46 ---------- */
function chest(open, R = '#a8602e') {
  const g = new Pix(52, 46);
  if (open) { layer(g, q => { q.box(5, 5, 42, 15, R, { t: .34 }); q.box(8, 8, 36, 10, '#5a2c1a', { t: .3 }); for (const x of [5, 24, 43]) q.box(x, 5, 4, 15, '#ffc62e', { t: .5 }); }); layer(g, q => { q.ball(26, 24, 18, 7, '#ffc62e', { g: .7 }); for (let i = 0; i < 12; i++) q.ball(11 + hash(i, 2) * 30, 18 + hash(i, 6) * 6, 3.4, 2.8, '#ffd84a', { g: .8 }); q.ball(18, 18, 3, 3, '#3fb8ff', { g: .8 }).ball(33, 17, 3.2, 3.2, '#ff4f7b', { g: .8 }); }); }
  else layer(g, q => { q.scan(4, 8, 47, 24, R, (x, y) => { const v = (y - 24) / 16; return Math.abs(v) > 1 ? null : (y - 24) ** 2 / 256 + Math.max(0, Math.abs(x - 26) - 17) ** 2 / 40 > 1 ? null : .74 + v * -.02 - (y - 8) * .02 - (x - 26) * .004; }); for (const x of [5, 43]) q.tint((X, y) => X >= x && X < x + 4 ? '#ffc62e' : null); });
  layer(g, q => { q.box(4, 24, 44, 19, R, { t: .56 }); q.line(5, 30, 46, 30, R, .32).line(5, 36, 46, 36, R, .32); for (const x of [4, 43]) q.box(x, 24, 5, 19, '#ffc62e', { t: .56 }); q.box(4, 24, 44, 3, '#ffc62e', { t: .7 }); q.box(21, open ? 25 : 20, 10, 11, '#ffd84a', { t: .7 }); q.box(25, (open ? 25 : 20) + 4, 2, 4, '#3a1a1a', { e: 0, t: .2 }); });
  return g;
}

/* ---------- icons: 20 x 20 ---------- */
const I = {
  flag: q => { q.box(4, 2, 2, 17, '#c9a15c').poly([[6, 2], [18, 4], [14, 8], [18, 12], [6, 13]], '#3fb56a', { t: .7 }); q.pxs([[8, 5], [9, 5], [10, 6]], '#d6ffe0'); },
  map: q => { q.poly([[1, 4], [7, 2], [13, 4], [19, 2], [19, 16], [13, 18], [7, 16], [1, 18]], '#f0dcae', { t: .8 }); q.tint((x, y) => x > 6.5 && x < 12.6 ? '#d9bf8a' : null); q.box(9, 5, 3, 9, '#8d8f7e', { t: .6 }); q.pxs([[4, 14], [5, 12], [6, 11], [14, 9], [15, 7]], '#a83a32'); q.pxs([[15, 4], [17, 6], [16, 5], [15, 6], [17, 4]], '#d8303f'); },
  coin: q => { q.ball(10, 10, 8, 8, '#ffc62e', { g: .7 }); q.ring(10, 10, 6, 6, 1.2, '#e09a1a'); q.poly(star5(10, 10.3, 4.4), '#fff3b0', { t: .9 }); },
  xp: q => q.poly(star5(10, 10.6, 9.4, .5), '#3fd0e0', { t: .9, gx: .3, gy: .35 }),
  home: q => { q.box(5, 6, 10, 13, '#b9c2cf', { t: .6 }); q.box(3, 2, 4, 5, '#b9c2cf').box(8, 2, 4, 5, '#b9c2cf').box(13, 2, 4, 5, '#b9c2cf').box(3, 5, 14, 3, '#b9c2cf', { t: .7 }); q.box(8, 12, 5, 7, '#8a4d2c', { t: .4 }); q.bar(9, 9, 2, 2, '#ffd23f'); },
  arcade: q => { q.box(2, 12, 16, 7, '#4f7fe0', { t: .6 }); q.cap(8, 12, 8, 6, 1.4, 1.4, '#cfd6db'); q.ball(8, 5, 4, 4, '#f0384c', { g: .7 }); q.ball(14.5, 14.5, 2, 1.8, '#ffd23f'); },
  shop: q => { q.box(3, 9, 14, 10, '#c98a4a', { t: .5 }); q.box(8, 11, 5, 8, '#5a2c1a', { t: .4 }); q.box(1, 2, 18, 8, '#f0463c', { t: .66 }); q.tint((x, y) => y < 10 && ((x - 1) / 3 | 0) % 2 ? '#fff6ee' : null); },
  outfits: q => { q.poly([[6, 2], [14, 2], [19, 6], [17, 10], [14.5, 8.5], [14.5, 18.5], [5.5, 18.5], [5.5, 8.5], [3, 10], [1, 6]], '#f48fb1', { t: .82, gx: .34 }); q.pxs([[8, 3], [9, 4], [10, 4], [11, 4], [12, 3]], '#a83a62'); q.poly(star5(10, 12, 3.6), '#fff3b0', { t: .9 }); },
  log: q => { q.box(3, 2, 14, 16, '#2f9c8f', { t: .56 }); q.box(5, 16, 12, 3, '#fff6e0', { t: .8 }); q.box(3, 2, 3, 17, '#1f6f66', { t: .5 }); q.box(8, 5, 7, 4, '#ffe58a', { t: .8 }); q.box(12, 15, 2, 5, '#f0384c'); },
  sword: q => { q.poly([[15, 1], [19, 1], [19, 5], [9, 15], [5, 11]], '#cfe0ee', { t: .9, gx: .3 }); q.line(16, 4, 8, 12, '#ffffff', 1); q.poly([[3, 9], [5, 8], [12, 15], [11, 17]], '#ffc62e', { t: .75 }); q.cap(6, 14, 3, 17, 1.6, 1.6, '#8a4d2c'); },
  ticket: q => { q.box(1, 5, 18, 10, '#ffb52e', { t: .7 }); q.tint((x, y) => x === 6 && y % 2 ? '#a8602e' : null); q.poly(star5(12, 10, 3.6), '#c0483a', { t: .6 }); q.cut((x, y) => (x < 3 || x > 16) && Math.abs(y - 10) < 1.6); },
  skull: q => { q.ball(10, 8.5, 8, 7.4, '#f3ead6', { p: 2.4 }); q.box(6, 13, 9, 5, '#f3ead6', { t: .55 }); q.ball(6.8, 9, 2.4, 2.6, '#24131d', { o: -.3 }).ball(13.2, 9, 2.4, 2.6, '#24131d', { o: -.3 }); q.pxs([[8, 15], [8, 16], [8, 17], [10, 15], [10, 16], [10, 17], [12, 15], [12, 16], [12, 17], [10, 12]], '#6b4a4a'); },
  lock: q => { q.ring(10, 8, 5.4, 6.4, 2, '#cfd6db'); q.box(3, 9, 14, 10, '#ffc62e', { t: .62 }); q.bar(9, 12, 2, 4, '#5a2c1a'); },
  heart: q => { q.ball(6.4, 7, 4.8, 4.8, '#f0384c', { g: .6 }).ball(13.6, 7, 4.8, 4.8, '#f0384c', { g: .6, o: -.05 }).poly([[1.8, 8.6], [18.4, 8.6], [10, 18.6]], '#f0384c', { t: .66 }); q.bar(4, 4, 2, 2, '#ffd6dc'); },
  sound: q => { q.poly([[2, 7], [6, 7], [11, 2], [11, 18], [6, 13], [2, 13]], '#cfe0ee', { t: .8 }); q.line(14, 7, 14, 12, '#ffd23f', .8).line(17, 4, 17, 15, '#ffd23f', .7); },
  mute: q => { q.poly([[2, 7], [6, 7], [11, 2], [11, 18], [6, 13], [2, 13]], '#93a5b4', { t: .7 }); q.line(13, 7, 18, 12, '#f0384c', .7, 2).line(18, 7, 13, 12, '#f0384c', .7, 2); },
  tick: q => q.poly([[1, 10], [4, 7], [8, 11], [16, 2], [19, 5], [8, 18]], '#6fdc6a', { t: .85 }),
  clover: q => { q.cap(10, 11, 13, 18, 1, 1, '#2f7f3f'); for (const [x, y] of [[6, 6], [14, 6], [6, 12], [14, 12]]) q.ball(x, y, 3.9, 3.5, '#4fc25a', { g: .7 }); },
  hammer: q => { q.cap(10, 8, 10, 18, 1.5, 1.7, '#a8602e'); q.box(2, 2, 16, 8, '#93a5b4', { t: .62 }); q.box(2, 2, 3, 8, '#cfd6db'); },
  wind: q => { q.ring(12, 6, 5, 4, 1.6, '#8fe9ff', { clip: (x, y) => x > 9 || y > 7 }); q.box(1, 8, 12, 2, '#8fe9ff', { t: .8 }).box(3, 12, 14, 2, '#5fc8f0', { t: .7 }).box(1, 16, 9, 2, '#8fe9ff', { t: .7 }); },
  stack: q => { for (const [x, y] of [[7, 16], [7, 13], [7, 10], [14, 16], [14, 13], [7, 7], [7, 4]]) q.ball(x, y, 5, 2.4, '#ffc62e', { g: .8 }); q.tint((x, y) => y % 3 === 2 ? '#e09a1a' : null); },
  sun: q => { for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; q.cap(10 + 6 * Math.cos(a), 10 + 6 * Math.sin(a), 10 + 8.6 * Math.cos(a), 10 + 8.6 * Math.sin(a), 1, .8, '#ff9d3c'); } q.ball(10, 10, 5, 5, '#ffd84a', { g: .6 }); },
  twin: q => { q.poly(star5(7, 7, 6.6, .5), '#ffd84a', { t: .85 }); q.poly(star5(13, 13, 6.4, .5), '#ff8fb0', { t: .8 }); },
  ball: q => { q.ball(10, 10, 8.4, 8.4, '#fff6ee', { g: .5 }); q.tint((x, y) => { const a = (Math.atan2(y - 6, x - 8) + 3.14) / 6.29 * 6 | 0; return ['#f0384c', null, '#3fb8ff', null, '#ffd23f', null][a]; }); },
  shield: q => { q.poly([[2, 3], [10, 1], [18, 3], [18, 10], [10, 19], [2, 10]], '#4f7fe0', { t: .76 }); q.poly([[10, 4], [15, 5], [15, 10], [10, 15.5]], '#ffd84a', { t: .7 }); },
  gem: (q, c = '#ff5fa8') => { q.poly([[5, 3], [15, 3], [19, 8], [10, 18], [1, 8]], c, { t: .86, gx: .36 }); q.line(2, 8, 18, 8, c, .95).line(7, 8, 10, 16, c, .4).line(13, 8, 10, 16, c, .3); },
  bag: q => { q.ball(10, 12.5, 7.6, 6.6, '#a8602e', { g: .6 }); q.poly([[6, 1], [14, 1], [12, 6], [8, 6]], '#a8602e', { t: .7 }); q.box(6, 5, 8, 2, '#ffd84a'); q.ball(10, 13, 3, 3, '#ffc62e', { g: .8 }); },
  apple: q => { q.ball(7.4, 11.5, 5.8, 6.4, '#e8364e', { g: .6 }).ball(12.6, 11.5, 5.8, 6.4, '#e8364e', { g: .6, o: -.04 }); q.cap(10, 6, 11, 1.6, .9, .9, '#6b3a22'); q.ball(14, 3.4, 3.2, 1.8, '#5fb14a'); },
  goo: q => { q.ball(10, 11, 8, 7.4, '#8a5fc0', { g: .6 }); for (const x of [5, 10, 15]) q.cap(x, 13, x, 17.4, 2, 1.6, '#8a5fc0'); q.bar(6, 9, 3, 3, '#fff6e0').bar(12, 9, 3, 3, '#fff6e0').bar(8, 10, 1, 2, '#24131d').bar(12, 10, 1, 2, '#24131d'); }
};
const IC = {};
const icon = (id, k = 3, c) => IC[id + k + (c || '')] ||= (() => { const g = new Pix(20, 20); layer(g, q => I[id](q, c)); return g.url(k); })();
const img = (id, s = 24, alt = '', c) => `<img src="${icon(id, 3, c)}" width="${s}" height="${s}" alt="${alt}">`;

/* ---------- window frames and textures, handed to CSS as variables ---------- */
function frameUrl(R, cap, inner, k = 3) {
  const n = 30, g = new Pix(n, n), W = ramp(R), C = ramp(cap), ink = '#1b0e1a';
  each(g, 0, 0, n, n, (x, y) => {
    const e = Math.min(x, y, n - 1 - x, n - 1 - y), cx = Math.min(x, n - 1 - x), cy = Math.min(y, n - 1 - y);
    if (cx + cy < 2) return; if (e === 0 || cx + cy === 2) return g.px(x, y, ink);
    const tl = x < n - 1 - y; // light from the top left
    if (cx < 9 && cy < 9 && e < 7) { if (cx === 8 || cy === 8 || e === 6) { if (e < 7 && (cx === 8 && cy < 7 || cy === 8 && cx < 7 || e === 6 && cx > 5 && cy > 5)) return g.px(x, y, ink); } const rv = Math.hypot(cx - 3.4, cy - 3.4); return g.put(x, y, C, rv < 1.5 ? .95 : e === 1 ? (tl ? .88 : .42) : e === 5 ? (tl ? .4 : .7) : .62); }
    if (e < 6) return g.put(x, y, W, e === 1 ? (tl ? .86 : .4) : e === 5 ? (tl ? .3 : .62) : .52 + (hash(cx === e ? y : x, e) - .5) * .26);
    if (e === 6) return g.px(x, y, ink); g.px(x, y, inner);
  });
  return `url(${g.url(k)})`;
}
function tileUrl(a, b, k = 3) { const g = new Pix(16, 16); each(g, 0, 0, 16, 16, (x, y) => { const d = Math.abs(x - 7.5) + Math.abs(y - 7.5); g.px(x, y, d < 2 || Math.abs(d - 8) < .6 ? b : a); }); return `url(${g.url(k)})`; }
