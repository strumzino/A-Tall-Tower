'use strict';
/* fella.js: the fella, their hair, and how a figure is put together.
   The sheet is 112 x 180. Feet stand on y=175, the head runs from y=26 to y=53, hats use the space above.
   About five and a half heads tall, with real shoulders, elbows and knees. */

const GW = 112, GH = 180, CX = 56, FY = 176;
const ease = u => u * u * (3 - 2 * u), RAD = Math.PI / 180;
const spline = P => y => {
  const n = P.length; if (y <= P[0][0]) return P[0][1]; if (y >= P[n - 1][0]) return P[n - 1][1]; let i = 0; while (y > P[i + 1][0]) i++;
  const [x1, a] = P[i], [x2, b] = P[i + 1], h = x2 - x1, t = (y - x1) / h, u = t * t, w = u * t, m0 = i ? (b - P[i - 1][1]) / (x2 - P[i - 1][0]) * h : b - a, m1 = i < n - 2 ? (P[i + 2][1] - a) / (P[i + 2][0] - x1) * h : b - a;
  return (2 * w - 3 * u + 1) * a + (w - 2 * u + t) * m0 + (3 * u - 2 * w) * b + (w - u) * m1;
};

/* hw: half width of the torso by row. head: half width of the head by row. arm, leg: radius at each joint */
const BODY = {
  m: { hw: spline([[54, 5], [58, 6.4], [60, 10], [62, 14.6], [64.5, 18], [69, 17.6], [76, 15.8], [86, 12.8], [92, 12.2], [99, 12.8], [106, 13.4], [111, 11]]), neck: 5.3, sx: 16.6, sy: 68, ua: 20.5, fa: 18.5, arm: [5.1, 4, 3.8, 2.7], hand: 3.1,
    head: spline([[26, 3.2], [27, 5.4], [29, 7.8], [32, 9.7], [36, 10.6], [41, 10.4], [45, 9.8], [48, 8.7], [50, 7.2], [52, 4.8], [53, 3.2]]), hip: 6.8, leg: [7.2, 6.4, 5, 5.2, 3.4], kx: 1, ax: 2.2 },
  f: { hw: spline([[54, 3.9], [58, 5], [60, 7.8], [62, 11], [64.5, 13.4], [69, 13], [75, 13.1], [82, 10.4], [88, 9], [93, 10], [100, 13.2], [106, 14.2], [111, 12]]), neck: 3.9, sx: 12.6, sy: 67.2, ua: 20, fa: 17.5, arm: [3.9, 3.1, 2.9, 2.1], hand: 2.5,
    head: spline([[26, 3], [27, 5.2], [29, 7.7], [32, 9.5], [36, 10.3], [41, 9.9], [45, 8.7], [48, 6.9], [50, 5.2], [52, 3], [53, 1.8]]), hip: 6.9, leg: [7.2, 5.9, 4.3, 4.6, 2.8], kx: -.6, ax: -.4 }
};
const SKINS = ['#f9d3b0', '#eeb489', '#d3915f', '#a9683f', '#7d4b32', '#5d3728', '#8fd8a4', '#a7b6f2'];
const DYES = ['#2a1b20', '#5b3222', '#a35a2a', '#e2b04a', '#e9e4dc', '#d8433f', '#f27fae', '#2fa79b', '#4b78e0'];

/* hair is built from tapered locks. back(g,R) sits behind the head, front(g,R) on top of it */
const jag = (x, n, a) => a * Math.abs(((x % n) + n) % n - n / 2) / (n / 2);
const scalp = (g, R, line, rx = 11.6, ry = 12.6, cy = 37.6, o = {}) => g.ball(CX, cy, rx, ry, R, { p: 2.2, g: .52, clip: (x, y) => y < line(Math.abs(x - CX), x), ...o });
const locks = (g, R, list, o = {}) => { for (const [r, ...p] of list) { const pts = []; for (let i = 0; i < p.length; i += 2) pts.push([p[i], p[i + 1], lerp(r, .45, Math.pow(i / Math.max(1, p.length - 2), 1.4))]); g.limb(pts, R, { g: .5, ...o }); } };
const HAIR = {
  tuft: { name: 'Messy', front(g, R) {
    scalp(g, R, d => d > 9 ? 41 : 33, 11.8, 13.2, 37.2);
    locks(g, R, [[3.6, 50, 31, 45.6, 28.6, 43, 30.5], [3.6, 62, 31, 66.6, 28, 70, 29.5], [4.2, 60, 28, 64.5, 24.5, 68.5, 24], [4.4, 56, 28, 58.6, 23, 63, 20.4], [4.6, 53, 29, 51.6, 23.6, 54.4, 19.6], [4, 50, 31, 47, 25.8, 47.4, 22.4]], { g: .42 });
    locks(g, R, [[2.2, 47.4, 32, 45.4, 37, 46, 42], [2.2, 64.6, 32, 66.6, 37, 66, 42], [3.2, 61.6, 29, 64.4, 32, 63.8, 36.6], [3.6, 56.5, 28, 60.2, 31, 59.6, 35.8], [3.6, 53, 28, 52.6, 32, 49.4, 36.4]], { g: .42 });
  } },
  quiff: { name: 'Quiff', front(g, R) {
    scalp(g, R, d => d > 9.6 ? 40 : 32.5, 11.9, 12.2, 37.6, { o: -.14 });
    locks(g, R, [[3.4, 65, 30, 69, 28, 71, 24.5], [4.4, 50, 29, 57, 21.5, 69, 21], [4.4, 48, 31, 51, 23, 60, 18.5], [3.8, 47.5, 32, 47, 25.5, 52, 20]]); locks(g, R, [[3.6, 49, 32, 55, 26, 66, 26.5]], { o: .05 });
  } },
  curls: { name: 'Curls', back(g, R) { for (let i = 0; i < 10; i++) { const a = Math.PI * (.94 + i / 8.1); g.ball(CX + 12.6 * Math.cos(a), 36 + 11.5 * Math.sin(a), 4, 4, R, { g: .6 }); } },
    front(g, R) { scalp(g, R, d => d > 9.6 ? 40 : 32); for (const [x, y, r] of [[45, 37, 2.8], [67, 37, 2.8], [45.5, 32, 3.4], [66.5, 32, 3.4], [49, 27.5, 3.6], [63, 27.5, 3.6], [56, 25, 3.8], [52.5, 24.5, 3], [60, 24.5, 3], [48.6, 32.6, 3], [53, 31, 3.3], [58, 31.4, 3.2], [62.6, 32.4, 3]]) g.ball(x, y, r, r, R, { g: .74, o: -.03 }); } },
  buzz: { name: 'Buzz cut', front(g, R) { scalp(g, R, d => d > 9.8 ? 39.5 : 32.6 - d * d * .012, 11.7, 12.2, 37.7, { g: .4 }); g.tone((x, y) => hash(x, y) > .72 ? -.12 : 0); } },
  afro: { name: 'Afro', seam: 30, back(g, R) { for (let i = 0; i < 21; i++) { const a = Math.PI * (.86 + i / 15.6); g.ball(CX + 17.4 * Math.cos(a), 32.5 + 15.4 * Math.sin(a), 3.6, 3.6, R, { g: .4 }); } g.ball(CX, 32, 18.6, 16.6, R, { p: 2.15, g: .5 }); g.tone((x, y) => hash(x, y) > .8 ? .1 : hash(x + 9, y) > .8 ? -.1 : 0); },
    front(g, R) { g.scan(43, 24, 69, 42, R, (x, y) => { const d = Math.abs(x - CX), u = (x - CX) / 18.6, v = (y - 32) / 16.6; if ((d / 12.4) ** 2 + ((y - 37.6) / 13) ** 2 > 1 || y >= (d > 9.6 ? 40.5 : 32.4 + d * d * .02 + jag(x, 3, 1))) return null; return .44 + .5 * (-u * .5 - v * .62 + Math.sqrt(Math.max(0, 1 - u * u - v * v)) * .5); }); g.tone((x, y) => hash(x, y) > .8 ? .1 : hash(x + 9, y) > .8 ? -.1 : 0); } },
  bob: { name: 'Bob', back(g, R) { g.ball(CX, 41, 14, 15.4, R, { p: 2.7, g: .42, o: -.12, clip: (x, y) => y < 55.5 - Math.abs(x - CX) * .06 }); },
    front(g, R) {
      scalp(g, R, d => d > 8.6 ? 44 : 35, 13.2, 14, 38.4);
      locks(g, R, [[2.4, 61, 29.5, 62.4, 33, 62.8, 36.8], [2.6, 57.6, 29, 58.4, 33, 58.4, 36.4], [2.6, 54, 29, 54, 33, 54, 36.4], [2.6, 50.4, 29.5, 49.4, 33, 49.2, 36.8]], { g: .34 });
      g.limb([[47, 34, 2.2], [43.8, 42, 3], [44, 50, 2.7], [46, 55, .9]], R).limb([[65, 34, 2.2], [68.2, 42, 3], [68, 50, 2.7], [66, 55, .9]], R); g.crease(47, 30, 60, 27, -.12);
    } },
  pony: { name: 'Ponytail', back(g, R, turn) { const f = l => l.map(([x, y, r]) => [turn ? 2 * CX - x - (y - 27) * .22 : x, turn ? y - (y - 27) * .12 : y, r]); g.limb(f([[64, 27, 4.4], [73, 29, 3.6], [77.5, 40, 2.6], [75, 54, 1.6], [77, 68, .5]]), R, { g: .55 }).limb(f([[64, 27, 3.4], [72, 29, 4.8], [75.4, 40, 5], [73.6, 54, 4], [72, 66, .8]]), R, { g: .55 }); if (!turn) g.crease(73, 32, 74, 58, .2); },
    front(g, R, turn) {
      scalp(g, R, (d, x) => d > 9.6 ? 41.5 : x < 60 ? 30 + (60 - x) * .36 : 30 + (x - 60) * .9, 12.4, 12.8);
      locks(g, R, [[2.6, 46.6, 33, 44.4, 38, 45.2, 47], [2, 65.6, 31, 67.6, 37, 66.8, 44]]); g.crease(48, 33, 62, 27, .18).crease(47, 30, 58, 25.6, .14); g.ball(turn ? 45.5 : 66.5, 27.5, 2.5, 2.8, '#ff5f7e');
    } },
  long: { name: 'Long', back(g, R) { g.col(CX, 31, 84, y => 13.4 + (y - 31) * .035 + Math.sin(y / 6) * .5 - Math.max(0, y - 74) * .55, R, { fold: 1.3, fd: .14, o: -.06 }); },
    front(g, R) {
      scalp(g, R, d => d > 9 ? 40 : 29 + d * .72, 12.6, 13.4, 38);
      g.limb([[52, 28.4, 2.2], [46.6, 33, 3], [44, 42, 3.4], [43.6, 56, 3.8], [44, 66, 3], [45.4, 76, .6]], R).limb([[60, 28.4, 2.2], [65.4, 33, 3], [68, 42, 3.4], [68.4, 56, 3.8], [68, 66, 3], [66.6, 76, .6]], R); g.crease(56, 25, 56, 29, .25).crease(43, 46, 44, 70, .16).crease(68, 46, 68, 70, .16);
    } },
  buns: { name: 'Buns', back(g, R) { for (const s of [-1, 1]) { g.ball(CX + s * 11, 23.5, 5.8, 5.6, R, { g: .6 }); g.crease(CX + s * 11 - 3, 23, CX + s * 11 + 2, 20.5, .2).crease(CX + s * 11 - 2, 26, CX + s * 11 + 3, 23.6, .2); } },
    front(g, R) { scalp(g, R, d => d > 9.6 ? 42 : 34 + jag(d + 1.5, 4, 1.8), 12.4, 12.8); locks(g, R, [[1.8, 46, 34, 44.4, 40, 45, 48], [1.8, 66, 34, 67.6, 40, 67, 48]]); for (const s of [-1, 1]) g.ball(CX + s * 8.4, 27.4, 1.8, 1.8, '#ffd34d'); g.crease(56, 25, 56, 33, .22); } },
  bald: { name: 'None', front() {} }
};
const HAIR_FOR = { m: ['tuft', 'quiff', 'curls', 'buzz', 'afro', 'long', 'bald', 'bob', 'pony', 'buns'], f: ['pony', 'long', 'bob', 'buns', 'afro', 'curls', 'quiff', 'tuft', 'buzz', 'bald'] };

/* arms: [upper arm, forearm] for each side, in degrees from hanging straight down, plus swings outwards.
   legs: front view gives [knee x, knee y, ankle x, ankle y] from the hip; run poses give [thigh, shin] in degrees, plus swings forwards */
const TUCK = [[7, 26, 1, 47], [6, 29, 3, 55]];
const POSE = {
  idle: { a: [[15, -8], [12, -3]] }, idlef: { a: [[16, 4], [36, -56]] }, cheer: { a: [[150, 171], [150, 171]], fist: 1 }, wave: { a: [[34, -52], [122, 172]] }, wave2: { a: [[34, -52], [122, 148]] },
  hips: { a: [[34, -52], [34, -52]] }, hold: { a: [[22, -128], [18, -140]], fist: 1 }, reach: { a: [[52, 128], [52, 128]] },
  jump: { a: [[118, 152], [118, 152]], leg: TUCK, fist: 1, air: 4 }, fall: { a: [[132, 118], [132, 118]], leg: [[5, 31, 4, 59], [7, 28, 7, 52]] },
  run1: { a: [[52, -34], [26, 112]], run: [[-24, -66], [44, 10]], y: 4, fist: 1 }, run2: { a: [[12, -72], [-6, 84]], run: [[24, -64], [10, -8]], fist: 1 },
  run3: { a: [[-26, -112], [-44, 40]], run: [[44, 10], [-24, -66]], y: 4, fist: 1 }, run4: { a: [[12, -72], [-6, 84]], run: [[10, -8], [24, -64]], fist: 1 },
  walk1: { a: [[-22, -36], [-20, -4]], run: [[-20, -34], [22, 8]], y: 2 }, walk2: { a: [[-4, -14], [-2, 8]], run: [[8, -40], [2, -3]] }, walk3: { a: [[20, 2], [20, 34]], run: [[22, 8], [-20, -34]], y: 2 }, walk4: { a: [[6, -10], [4, 14]], run: [[2, -3], [8, -40]] }
};

function rig(look, o = {}) {
  const B = BODY[look.g] || BODY.m, p = POSE[o.pose] || (look.g === 'f' ? POSE.idlef : POSE.idle), turn = p.run ? 1 : 0, by = (o.bob && !turn ? 1 : 0) + (p.y || 0), k = turn ? .84 : 1;
  const P = { B, g: look.g || 'm', by, hy: by + (o.nod ? 1 : 0), turn, m: CX + turn * 3, fist: p.fist, skin: skinRamp(look.skin || SKINS[1]), hair: ramp(look.hair || DYES[1]), hw: y => B.hw(y) * k };
  P.arm = [-1, 1].map((s, i) => {
    const [a, b] = p.a[i], up = turn ? 0 : clamp((a - 50) / 80), x = CX + s * (B.sx * (turn ? .74 : 1) - up * 1.6), y = B.sy - up * 3.4, ex = x + s * Math.sin(a * RAD) * B.ua, ey = y + Math.cos(a * RAD) * B.ua, sn = Math.sin(b * RAD), cs = Math.cos(b * RAD), wx = ex + s * sn * B.fa, wy = ey + cs * B.fa;
    return { s, x, y, ex, ey, wx, wy, dx: s * sn, dy: cs, hx: wx + s * sn * B.hand * 1.5, hy: wy + cs * B.hand * 1.5, far: turn && s > 0 };
  });
  const past = (OUTFITS[look.outfit]?.sl || [0])[0] > .85 ? 1.8 : -1.6;
  P.wrist = P.arm.map(a => ({ s: a.s, x: a.wx + a.dx * past, y: a.wy + a.dy * past, dx: a.dx, dy: a.dy, nx: -a.dy, ny: a.dx, r: B.arm[3] + .5 }));
  P.leg = [-1, 1].map((s, i) => {
    const y = 105 + (p.y || 0) - (p.air || 0) * 0; let x = CX + s * B.hip * (turn ? .36 : 1), kx, ky, ax, ay, f = 0;
    if (p.run) { const [t, q] = p.run[i]; kx = x + Math.sin(t * RAD) * 33; ky = y + Math.cos(t * RAD) * 33; ax = kx + Math.sin(q * RAD) * 29.5; ay = ky + Math.cos(q * RAD) * 29.5; f = q; }
    else { const [a, b, c, d] = p.leg ? p.leg[i] : [B.kx, 33, B.ax, 62.5]; kx = x + s * a; ky = y + b; ax = x + s * c; ay = y + d; }
    return { s, x, y, kx, ky, ax, ay, f, side: turn, far: turn && s > 0 };
  });
  /* point a fraction of the way down an arm (0 shoulder, .5 elbow, 1 wrist) */
  P.on = (a, t) => t < .5 ? [lerp(a.x, a.ex, t * 2), lerp(a.y, a.ey, t * 2)] : [lerp(a.ex, a.wx, t * 2 - 1), lerp(a.ey, a.wy, t * 2 - 1)];
  return P;
}

/* parts shared by every outfit */
const legPts = (L, r, e = 0, end = 1) => { const m = [lerp(L.x, L.kx, .5), lerp(L.y, L.ky, .5)], c = [lerp(L.kx, L.ax, .32), lerp(L.ky, L.ay, .32)], all = [[L.x, L.y, r[0] + e], [...m, r[1] + e], [L.kx, L.ky, r[2] + e], [...c, r[3] + e], [L.ax, L.ay, r[4] + e]]; if (end >= 1) return all; const n = end * 4, i = Math.floor(n), k = n - i, cut = all.slice(0, i + 1); if (k > .02) cut.push(all[i].map((v, j) => lerp(v, all[i + 1][j], k))); return cut; };
const G = {
  legPts,
  /* a top that follows the torso. k: how loose. neck: [depth, half width] of a round neckline, or a function */
  top: (g, P, R, y1 = 101, k = .9, neck = [2.6, 6], o = {}) => { const n = typeof neck === 'function' ? neck : (x, y) => y > 58.4 + neck[0] * (1 - ((x - P.m) / neck[1]) ** 2); return g.col(CX, 56, y1, y => P.hw(y) + k * clamp((y - 58) / 6), R, { clip: n, ...o }); },
  /* cloth folds that make a top hang like cloth */
  folds: (g, P, d = .16) => { const w = P.hw; g.crease(CX - w(74) + 1, 71, CX - w(76) + 6, 77, d).crease(CX + w(74) - 1, 71, CX + w(76) - 6, 77, d).crease(CX - w(90) + .5, 90, CX - w(92) + 6, 93, d).crease(CX + w(90) - 1, 88, CX + w(92) - 7, 92, d).crease(CX - w(96) + 1, 97, CX - w(96) + 6, 96, d * .7); },
  skirt: (g, P, y0, y1, w1, R, o = {}) => { const w0 = P.hw(y0) + .8; return g.col(CX, y0, y1, y => lerp(w0, w1, Math.pow((y - y0) / (y1 - y0), o.e || .7)), R, { fold: 1.3, ...o }); },
  /* top and skirt cut from one piece: robes, coats, dresses */
  robe: (g, P, y1, w1, R, o = {}) => { const y0 = o.y0 || 90, n = o.neck || ((x, y) => y > 58.4 + 2.6 * (1 - ((x - P.m) / 6) ** 2)), k = o.k ?? 1.4; return g.col(CX, 56, y1, y => y < y0 ? P.hw(y) + k * clamp((y - 58) / 6) : lerp(P.hw(y0) + k, w1, Math.pow((y - y0) / (y1 - y0), o.e || .8)), R, { fold: 1.2, fd: .1, v: .04, ...o, clip: o.clip ? (x, y) => n(x, y) && o.clip(x, y) : n }); },
  collar: (g, P, R, h = 0) => { const m = P.m; g.poly([[m - .5, 62 + h], [m - 5.5, 56.5], [m - 8, 60], [m - 4, 66 + h]], R, { t: .8 }).poly([[m + 1, 62 + h], [m + 6, 56.5], [m + 8.5, 60], [m + 4.5, 66 + h]], R, { t: .62 }); g.crease(m - 8, 61, m - 4, 66 + h, .24).crease(m + 8, 61, m + 4, 66 + h, .24); },
  lapels: (g, P, R, y1, w = 9, y0 = 58) => { const m = P.m; g.poly([[m - 4.5, y0], [m - w, y0 + 7], [m - w + 1.4, y0 + 13], [m - .6, y1]], R, { t: .78, gy: .1 }).poly([[m + 5.5, y0], [m + w + 1, y0 + 7], [m + w - .4, y0 + 13], [m + 1.6, y1]], R, { t: .56, gy: .1 }); g.crease(m - w, y0 + 8, m - 1.5, y1, .3).crease(m + w, y0 + 8, m + 2, y1, .3); },
  row: (g, y0, y1, R, o) => g.tint((x, y) => y >= y0 && y <= y1 ? R : null, o),
  vee: (g, P, R, y0, d, k = .5) => g.tint((x, y) => y > y0 - 9 && Math.abs(x - P.m) < (d - (y - y0)) * k ? R : null),
  open: (g, P, R, w, y0 = 58, y1 = 200, k = 0) => g.tint((x, y) => y >= y0 && y <= y1 && Math.abs(x - P.m) <= w + (y - y0) * k ? R : null),
  dots: (g, x, ys, c) => { for (const y of ys) g.px(x, y, c).px(x, y + 1, c, 120); },
  belt: (g, P, y, R, buckle, h = 3) => { G.row(g, y, y + h - 1, R); g.tone((x, Y) => Math.round(Y) === y + h ? -.16 : Math.round(Y) === y ? .1 : 0); if (buckle) { g.box(P.m - 2, y - 1, 5, h + 2, buckle, { e: .24 }); g.bar(P.m - 1, y, 3, h, hex('#3a2028'), 150); } },
  shoe: (g, L, R, kind, P) => {
    const r = P.B.leg[4], big = P.g === 'f' ? .9 : 1; R = ramp(R);
    if (L.side) { // seen from the side, for running
      const c = Math.cos(L.f * RAD), n = Math.sin(L.f * RAD), at = (u, v) => [L.ax + u * c + v * n, L.ay - u * n + v * c], [hx, hy] = at(-2.4, 4), [tx, ty] = at(8.6 * big, 5.2), [mx, my] = at(2, 1.6);
      if (kind === 'boot' || kind === 'tall') g.limb([[lerp(L.kx, L.ax, kind === 'tall' ? .2 : .5), lerp(L.ky, L.ay, kind === 'tall' ? .2 : .5), P.B.leg[3] + 1.2], [L.ax, L.ay, r + 1.6]], R);
      const S = kind === 'none' ? P.skin : R; g.limb([[mx, my, 4], [tx - c * 2, ty + n * 2, 3], [tx, ty, 2.5]], S).limb([[hx, hy, 3.4], [tx, ty, 2.4]], S); if (kind !== 'none') { const [a, b] = at(-5, 7.6), [d, e] = at(10.4 * big, 7.6); g.line(a, b, d, e, kind === 'trainer' ? '#f6f2ea' : '#2c1f26', kind === 'trainer' ? .7 : .35, 2); } return;
    }
    const x = L.ax + L.s * 1.7, y = L.ay - 167.5, cl = { p: 2.2, clip: (i, j) => j < FY + y - .5 };
    if (kind === 'none') { g.ball(x, 172 + y, 4.7 * big, 4.2, P.skin, cl); for (const i of [-2, 0, 2]) g.px(x + i, 174 + y, P.skin[2], 160); return; }
    if (kind === 'boot' || kind === 'tall') { const k = kind === 'tall' ? .24 : .5, ty = lerp(L.ky, L.ay, k), tx = lerp(L.kx, L.ax, k); g.limb([[tx, ty - 4, lerp(P.B.leg[3], r, k) + 1.7], [L.ax, L.ay, r + 1.6]], R, { clip: (i, j) => j > ty }); g.ball(x, 171.4 + y, 5.8 * big, 5.4, R, cl); g.tint((i, j) => j > 173.4 + y ? '#33232b' : null); g.crease(L.ax - 3, 167 + y, L.ax + 3, 168 + y, .16); g.tone((i, j) => Math.round(j) === Math.round(ty) + 4 ? -.24 : j < ty + 4 ? .1 : 0); }
    else if (kind === 'flat') { g.ball(x, 172.2 + y, 4.8 * big, 4.2, R, cl); g.tint((i, j) => j > 174.4 + y ? '#2c1f26' : null); g.px(x - 1, 170 + y, '#ffffff', 90); }
    else if (kind === 'pump') { g.ball(x, 172.6 + y, 4.4 * big, 4, R, { ...cl, clip: (i, j) => j < FY + y - .5 && j > 170 + y + Math.max(0, 1.6 - Math.abs(i - x)) }); g.px(x - 1, 173 + y, '#ffffff', 120); }
    else { g.ball(x, 171.2 + y, 5.6 * big, 5.2, R, cl); g.tint((i, j) => j > 173.4 + y ? '#f6f2ea' : null); g.ball(x, 173 + y, 3.4, 1.6, '#f6f2ea', { on: 1 }); for (const j of [167, 169, 171]) g.bar(Math.round(x) - 1, j + y, 3, 1, '#ffffff', 200); }
  }
};

function drawFella(look, o = {}) {
  const out = new Pix(GW, GH), P = rig(look, o), { by, hy, skin, hair, B } = P;
  const F = OUTFITS[look.outfit] || OUTFITS.tee_m, W = look.wear || {}, hat = ITEMS[W.hat], H = HAIR[look.style] || HAIR.tuft;
  const cover = hat && hat.cover, on = (f, sh, soft) => layer(out.at(0, by), g => f(g, P), { sh, soft });

  if (F.back) on(F.back);
  if (H.back) layer(out.at(0, hy), g => { H.back(g, hair, P.turn); if (cover) g.cut((x, y) => y < cover - 1); });

  const arm = (a, i) => {
    layer(out.at(0, by), g => {
      const r = B.arm, up = [[a.x, a.y, r[0]], [a.ex, a.ey, r[1]], [a.ex + a.dx * 4, a.ey + a.dy * 4, r[2]], [a.wx, a.wy, r[3]]], hb = F.glove ? ramp(F.glove) : skin, h = B.hand;
      g.limb(up, skin, { g: .4 });
      if (P.fist) { g.ball(a.wx + a.dx * h, a.wy + a.dy * h, h + .5, h + .5, hb, { g: .45 }); g.crease(a.wx + a.dx * h - 2, a.wy + a.dy * h, a.wx + a.dx * h + 2, a.wy + a.dy * h, .2); }
      else { const q = (u, v) => [a.wx + a.dx * u - a.s * v * a.dy, a.wy + a.dy * u + a.s * v * a.dx]; g.limb([[a.wx, a.wy, r[3]], [...q(h * 1.1, 0), h], [...q(h * 2.1, .5), h * .8]], hb, { g: .42 }); g.limb([[...q(h * .5, h * .6), 1.2], [...q(h * 1.5, h * 1.15), 1.1]], hb, { g: .42 }); g.crease(...q(h * 1.6, .3), ...q(h * 2.6, .6), .16); }
      const [len, R, ex = 1, fl = 0] = F.sl || [0];
      if (len) {
        const [qx, qy] = P.on(a, len), pts = [[a.x, a.y, r[0] + ex]]; if (len > .5) pts.push([a.ex, a.ey, r[1] + ex], [qx, qy, lerp(r[2], r[3], len * 2 - 1) + ex + fl]); else pts.push([qx, qy, lerp(r[0], r[1], len * 2) + ex + fl]);
        const D = len > .5 ? [a.dx, a.dy] : [(a.ex - a.x) / B.ua, (a.ey - a.y) / B.ua], end = (x, y) => (x - qx) * D[0] + (y - qy) * D[1];
        const s = new Pix(GW, GH).at(0, by); s.limb(pts, R); s.cut((x, y) => end(x, y) > .6); F.pat && s.tint(F.pat);
        if (F.cuff) s.tint((x, y) => end(x, y) > -(F.cuffh || 3) ? F.cuff : null); s.tone((x, y) => { const e = end(x, y); return F.cuff && Math.abs(e + (F.cuffh || 3) + .5) < .5 ? -.2 : e > -.6 ? -.1 : 0; });
        if (F.stripe) s.limb(pts.map(([x, y, w]) => [x + a.s * w * .55, y, .9]), F.stripe, { on: 1 }); F.arm?.(s, a, P); if (len > .5) s.crease(a.ex - 3, a.ey - 1, a.ex + 2, a.ey + 1, .16);
        g.outline(); g.blit(s.outline());
      }
    }, { sh: a.far ? 0 : .13, soft: (x, y) => !F.seams && (!P.turn && y < a.y + 5 && Math.abs(x - CX) < B.sx + 2 && a.ey > a.y + 6 || Math.hypot(x - a.x, y - a.y) < B.arm[0] + 3.2 && (y < a.y + 2 || !P.turn && Math.abs(x - CX) < B.sx - 3)) });
    const it = ITEMS[W[i ? 'wr' : 'wl']]; if (it) layer(out.at(0, by), g => it.d(g, P.wrist[i], P));
  };
  if (P.turn) arm(P.arm[1], 1);

  // legs, far one first, then the hips over the top of both so they join up
  const [lk, lR, le = 1, lf = 0] = F.leg, hips = lk === 'bare' || lk === 'socks' ? skin : lR, hipE = lk === 'pants' ? le * .6 : lk === 'shorts' ? .8 : 0;
  layer(out.at(0, 0), all => {
    for (const L of [...P.leg].reverse()) {
      const g = new Pix(GW, GH), r = B.leg;
      if (lk !== 'pants') { g.limb(legPts(L, r), skin, { g: .42 }); if (!L.side) g.crease(L.kx - 2, L.ky + 2, L.kx + 2, L.ky + 2, .14); }
      if (lk === 'tights') g.limb(legPts(L, r, .3), lR); if (lk === 'socks') g.tint((x, y) => (y - L.ky) > (F.sock ?? .45) * (L.ay - L.ky) ? lR : null);
      if (lk === 'shorts') { const p = legPts(L, r, le + .6, .5), q = new Pix(GW, GH); p[p.length - 1][2] += 1 + lf; q.limb(p, lR, { clip: (x, y) => (x - L.kx) * (L.kx - L.x) / 33 + (y - L.ky) * (L.ky - L.y) / 33 < -2 }); if (!L.side) q.crease(L.kx - 3, L.ky - 9, L.kx + 3, L.ky - 7, .14); g.outline().blit(q.outline()); }
      const boot = F.shoe[0] === 'boot' || F.shoe[0] === 'tall', stop = boot ? (F.shoe[0] === 'tall' ? .24 : .5) * 29.5 + 2 : 30, sn = L.side ? Math.sin(L.f * RAD) : 0, cs = L.side ? Math.cos(L.f * RAD) : 1, q = new Pix(GW, GH), S = new Pix(GW, GH); G.shoe(S, L, F.shoe[1], F.shoe[0], P); if (!boot || lk !== 'pants') g.outline().blit(S.outline());
      if (lk === 'pants') { const p = legPts(L, r, le); p[4][2] += lf; q.limb(p, lR, { clip: (x, y) => (x - L.kx) * sn + (y - L.ky) * cs < stop + (boot || L.side ? 0 : 1 + Math.abs(x - L.ax) * .16) }); if (!L.side) q.crease(L.kx - 4, L.ky - 1, L.kx + 2, L.ky + 1, .14).crease(L.kx + 3, L.ky + 4, L.kx - 1, L.ky + 5, .12).crease(L.ax - 2, L.ay - 5, L.ax + 3, L.ay - 4, .14); F.legX?.(q, L, P); g.blit(q.outline()); if (boot) g.blit(S.outline()); }
      else F.legX?.(g, L, P);
      all.blit(g.outline());
    }
    const dy = P.by; all.col(CX, 95 + dy, 111 + dy, y => P.hw(y - dy) + hipE - Math.max(0, y - dy - 106) * 1.9, hips); if (!P.turn) all.crease(CX - 8, 110 + dy, CX - 2, 112 + dy, .16).crease(CX + 7, 110 + dy, CX + 2, 112 + dy, .12);
  });

  // body
  on(g => {
    g.col(CX + P.turn, 47, 61, y => B.neck + Math.max(0, y - 57) * .5, skin, { o: -.14 }); g.col(CX, 56, 97, P.hw, skin); if (P.g === 'm') g.crease(CX - 11, 75, CX - 3, 77, .12).crease(CX + 11, 75, CX + 3, 77, .12); g.crease(CX - 5, 60, CX - 11, 61, .12).crease(CX + 5, 60, CX + 11, 61, .12);
    F.body?.(g, P);
  }, F.body && !F.tuck ? .18 : 0, F.body && !F.tuck ? null : (x, y) => y > 95);
  for (const f of [].concat(F.over || [])) on(f, .16);
  const neck = ITEMS[W.neck]; if (neck && !neck.front) layer(out.at(0, by), g => neck.d(g, P));

  P.arm.forEach((a, i) => { if (!a.far) arm(a, i); });
  for (const f of [].concat(F.top2 || [])) on(f, .16);

  // head
  const t = P.turn * 2; out.at(0, hy);
  layer(out, g => { for (const s of [-1, 1]) if (!P.turn || s < 0) { const x = CX + s * 10.8 + t * 1.6; g.ball(x, 40.8, 2.6, 3.9, skin, { g: .36 }); g.px(x, 40, skin[2]).px(x, 41, skin[2]).px(x + s * .6, 42, skin[3]); } });
  layer(out, g => { g.scan(43, 26, 69, 53, skin, (x, y) => { const w = B.head(y), u = (x - CX) / w, v = (y - 39) / 14.4; return Math.abs(u) > 1 ? null : .5 + .3 * (-u * .52 - v * .5 + Math.sqrt(Math.max(0, 1 - Math.min(1, u * u * .9 + v * v))) * .5); }); g.tone((x, y) => y > 45 && x > CX + B.head(y) - 3.4 ? -.1 : 0); }, { sh: .22, soft: (x, y) => y > 49 && Math.abs(x - CX) < B.neck + 1 });
  face(out.at(t, hy), look, o, hair, skin, P); out.at(0, hy);
  if (neck && neck.front) layer(out.at(0, by), g => neck.d(g, P), { sh: .14 });
  out.at(0, hy);
  layer(out, g => { H.front(g, hair, P.turn); if (cover) g.cut((x, y) => y < cover); }, { seam: H.seam, sh: .12, soft: H.seam ? x => Math.abs(x - CX) > 8.6 : null });
  const fc = ITEMS[W.face]; if (fc) layer(out.at(t, hy), g => fc.d(g, P), { sh: .1 });
  out.at(0, hy); if (hat) layer(out, g => hat.d(g, P, o), { sh: .14 });
  const er = ITEMS[W.ear]; if (er) for (const s of [-1, 1]) if (!P.turn || s < 0) layer(out, g => er.d(g, CX + s * 11.4 + t * 1.6, 45, s));
  return out.at(0, 0);
}

/* little pictures made of letters, mirrored for the other side of the face */
const EYES = {
  m: ['.kkkk.', 'kwppw.', '.wpiw.', '..ss..'], f: ['..kkk.', 'kkkkk.', 'kwppw.', '.wpiw.', '.wiiw.', '..ss..'],
  blinkm: ['......', '......', 'kkkkk.', '..ss..'], blinkf: ['......', '......', '......', 'kkkkk.', '.k.s..', '......'],
  joy: ['......', '..kkk.', '.k...k', 'k.....', '......']
};
function stamp(g, rows, x, y, pal, flip) { rows.forEach((r, j) => { for (let i = 0; i < r.length; i++) { const c = pal[r[i]]; if (c) g.px(flip ? x + r.length - 1 - i : x + i, y + j, c); } }); }
function face(g, look, o, hair, skin, P) {
  const f = look.g === 'f', mood = o.mood || 'ok', ink = '#26141f', pal = { k: ink, w: '#f7efe8', p: '#4a2a22', i: look.eyes || '#7d4a2c', h: '#ffffff', s: skin[3] };
  const key = mood === 'happy' ? 'joy' : o.blink ? 'blink' + (f ? 'f' : 'm') : f ? 'f' : 'm', y = key === 'joy' ? 38 : f ? 37 : 38;
  for (const s of [-1, 1]) {
    stamp(g, EYES[key], s < 0 ? CX - 9 : CX + 3, y, pal, s > 0);
    const lift = mood === 'happy' ? 1 : 0, tilt = mood === 'sad' ? .4 : mood === 'fierce' || mood === 'blow' ? -.4 : -.1, th = f ? 1 : 2;
    for (let i = 0; i < (f ? 6 : 7); i++) for (let j = 0; j < (i > (f ? 9 : 4) ? 1 : th); j++) g.put(CX + s * (3 + i), Math.round((f ? 34.4 : 34) - lift + tilt * (i - 3) + (i > 4 ? .7 : 0)) + j, hair, .2);
    for (let j = 0; j < 2; j++) for (let i = 0; i < 4; i++) g.px(CX + s * (6 + i), 44 + j, '#ff5a5f', mood === 'happy' ? 60 : f ? 42 : 26);
  }
  g.pxs([[CX + 1, 42], [CX + 1, 43]], skin[3], 150).pxs([[CX - 1, 45], [CX, 45], [CX + 1, 45]], skin[2], 210).pxs([[CX - 2, 44], [CX + 2, 44]], skin[3], 200).px(CX, 43, skin[7], 200).px(CX, 44, skin[7]);
  const lip = f ? '#b23a4c' : skin[2], low = f ? '#dc6470' : null, L = (list, c, a) => g.pxs(list.map(([x, yy]) => [CX + x, yy]), c, a), row = (a, b, yy) => Array.from({ length: b - a + 1 }, (_, i) => [a + i, yy]);
  if (mood === 'happy') { L([[-5, 46], [5, 46]], skin[2]); L(row(-4, 4, 47), '#6d1626'); L(row(-3, 3, 47), '#fffaf2'); L(row(-3, 3, 48), '#fffaf2'); L([[-4, 48], [4, 48]], skin[2]); L(row(-2, 2, 49), '#8c2234'); L([[-3, 49], [3, 49]], skin[2]); L(row(-2, 2, 50), low || skin[2]); }
  else if (mood === 'sad') { L(row(-2, 2, 48), lip); L([[-3, 49], [3, 49]], lip); L(row(-1, 1, 50), skin[3]); }
  else if (mood === 'blow') { L(row(-1, 1, 47), lip); L([[-1, 48], [0, 48], [1, 48]], '#5a1226'); L(row(-1, 1, 49), lip); }
  else if (f) { L(row(-2, 2, 48), lip); L([[-3, 47], [3, 47]], skin[2]); L([[-1, 47], [1, 47]], low); L(row(-1, 1, 49), low); L(row(-1, 1, 51), skin[3], 120); }
  else { L(row(-3, 3, 48), lip); L([[-4, 47], [4, 47]], lip); L(row(-1, 1, 50), skin[3]); }
}
