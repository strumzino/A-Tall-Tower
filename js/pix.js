'use strict';
/* pix.js: a tiny software renderer for 24-bit pixel art.
   Every sprite in the game (fella, clothes, monsters, rooms, icons) is drawn with it.
   A "ramp" is nine tones of one colour, dark to light, with the hue shifted in shadow and light. */

const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const hex = h => { const n = parseInt(h.slice(1), 16); return [n >> 16, n >> 8 & 255, n & 255]; };

function toHsl([r, g, b]) {
  r /= 255; g /= 255; b /= 255;
  const M = Math.max(r, g, b), m = Math.min(r, g, b), l = (M + m) / 2, d = M - m;
  if (!d) return [0, 0, l];
  const s = d / (1 - Math.abs(2 * l - 1));
  const h = M === r ? ((g - b) / d + 6) % 6 : M === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h / 6, s, l];
}
function fromHsl([h, s, l]) {
  const a = s * Math.min(l, 1 - l);
  const f = n => { const k = (n + h * 12) % 12; return Math.round(255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)))); };
  return [f(0), f(8), f(4)];
}
function hueTo(h, to, by) {
  let d = ((to - h) % 1 + 1.5) % 1 - .5;
  return (h + clamp(d, -by, by) + 1) % 1;
}

const RAMPS = {};
function ramp(base) {
  if (typeof base !== 'string') return base;
  if (RAMPS[base]) return RAMPS[base];
  const [h, s, l] = toHsl(hex(base)), grey = s < .1, out = [];
  for (let i = 0; i < 9; i++) {
    const k = i < 5 ? (i - 5) / 5 : (i - 5) / 3;
    if (k < 0) out.push(fromHsl([grey ? .66 : hueTo(h, .72, -k * .09), grey ? Math.max(s, -k * .22) : l > .55 ? lerp(s, Math.min(s, .68), -k) : clamp(s * (1 - k * .12)), l * (1 + k * .66)]));
    else out.push(fromHsl([hueTo(h, .14, k * .06), clamp(s * (1 - k * .05)), l + (1 - l) * .62 * k]));
  }
  return RAMPS[base] = out;
}

/* skin keeps its saturation in check, so cheeks and chins shade warm instead of orange */
function skinRamp(base) {
  const [h, s, l] = toHsl(hex(base)), k = 'skin' + base; if (RAMPS[k]) return RAMPS[k];
  return RAMPS[k] = Object.assign(Array.from({ length: 9 }, (_, i) => {
    const d = i < 5 ? (5 - i) / 5 : 0, u = i > 5 ? (i - 5) / 3 : 0;
    return fromHsl([hueTo(h, .97, d * .035), lerp(s, Math.min(s, .5), Math.min(1, d * 1.5)), l * (1 - d * .5) + (1 - l) * .5 * u]);
  }), { d: .2 });
}

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + .5) / 16 - .5);

class Pix {
  /* z is the zoom: at 3, the same shapes are drawn with three times the pixels (used for small icons) */
  constructor(w, h, z = 1) {
    this.w = w * z; this.h = h * z; this.z = z; this.x0 = 0; this.y0 = 0; const n = this.w * this.h;
    this.c = new Uint8ClampedArray(n * 4); this.t = new Float32Array(n); this.r = new Array(n).fill(null);
  }
  at(x, y) { this.x0 = x; this.y0 = y; return this; }
  wipe() { this.c.fill(0); this.t.fill(0); return this; }
  idx(x, y) { const z = this.z, X = z > 1 ? Math.floor((x + this.x0 + .5) * z) : x + this.x0, Y = z > 1 ? Math.floor((y + this.y0 + .5) * z) : y + this.y0; return X >= 0 && Y >= 0 && X < this.w && Y < this.h ? Y * this.w + X : -1; }
  has(x, y) { const i = this.idx(x, y); return i >= 0 && this.c[i * 4 + 3] > 0; }

  /* one pixel: ramp R at tone t (0 dark, 1 light), ordered dither between tones */
  raw(X, Y, R, t, a) {
    if (X < 0 || Y < 0 || X >= this.w || Y >= this.h) return;
    const i = Y * this.w + X, q = clamp(Math.round(t * 8 + BAYER[(Y & 3) * 4 + (X & 3)] * (R.d ?? .34)), 0, 8);
    this.t[i] = t; this.r[i] = R; this.rgb(i * 4, R[q], a);
  }
  put(x, y, R, t, a = 255) {
    const z = this.z; if (z === 1) return this.raw(x + this.x0, y + this.y0, R, t, a);
    const X = Math.round((x + this.x0) * z), Y = Math.round((y + this.y0) * z); for (let j = 0; j < z; j++) for (let i = 0; i < z; i++) this.raw(X + i, Y + j, R, t, a);
  }
  rgb(j, c, a) {
    const d = this.c;
    if (a >= 255 || !d[j + 3]) { d[j] = c[0]; d[j + 1] = c[1]; d[j + 2] = c[2]; d[j + 3] = Math.max(a, d[j + 3]); return; }
    const k = a / 255; for (let n = 0; n < 3; n++) d[j + n] = d[j + n] * (1 - k) + c[n] * k;
  }
  px(x, y, col, a = 255) {
    const z = this.z, c = typeof col === 'string' ? hex(col) : col, X = Math.round((z > 1 ? x : Math.round(x)) * z) + this.x0 * z, Y = Math.round((z > 1 ? y : Math.round(y)) * z) + this.y0 * z;
    for (let j = 0; j < z; j++) for (let i = 0; i < z; i++) { const A = X + i, B = Y + j; if (A < 0 || B < 0 || A >= this.w || B >= this.h) continue; const k = B * this.w + A; if (a >= 255) this.r[k] = null; this.rgb(k * 4, c, a); }
    return this;
  }
  pxs(list, col, a) { for (const [x, y] of list) this.px(x, y, col, a); return this; }
  bar(x, y, w, h, col, a) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.px(x + i, y + j, col, a); return this; }

  scan(x0, y0, x1, y1, R, fn, o = {}) {
    R = ramp(R); const z = this.z, a = o.a ?? 255, off = o.o || 0;
    for (let Y = Math.floor(y0 * z); Y <= Math.ceil(y1 * z) + z - 1; Y++) for (let X = Math.floor(x0 * z); X <= Math.ceil(x1 * z) + z - 1; X++) {
      const x = z === 1 ? X : (X + .5) / z - .5, y = z === 1 ? Y : (Y + .5) / z - .5;
      if (o.clip && !o.clip(x, y)) continue;
      if (o.on && !this.has(x, y)) continue;
      const t = fn(x, y); if (t === null || t !== t) continue;
      this.raw(X + this.x0 * z, Y + this.y0 * z, R, t + off, a);
    }
    return this;
  }
  /* lit ellipse; o.p is the superellipse power, o.g the light strength, o.o a tone offset */
  ball(cx, cy, rx, ry, R, o = {}) {
    const p = o.p || 2, g = o.g ?? .5;
    return this.scan(cx - rx, cy - ry, cx + rx, cy + ry, R, (x, y) => {
      const u = (x - cx) / rx, v = (y - cy) / ry;
      if (Math.abs(u) ** p + Math.abs(v) ** p > 1) return null;
      const z = Math.sqrt(Math.max(0, 1 - Math.min(1, u * u + v * v)));
      return .44 + g * (-u * .5 - v * .62 + z * .5);
    }, o);
  }
  /* a bending limb: points of [x, y, radius], joined smoothly and lit as one piece */
  limb(pts, R, o = {}) {
    let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (const [x, y, r] of pts) { a = Math.min(a, x - r); b = Math.min(b, y - r); c = Math.max(c, x + r); d = Math.max(d, y + r); }
    const g = o.g ?? .5, n = pts.length - 1;
    return this.scan(a, b, c, d, R, (x, y) => {
      let best = 1.0001, U = 0, V = 0, K = 0;
      for (let i = 0; i < n; i++) { const [x1, y1, r1] = pts[i], [x2, y2, r2] = pts[i + 1], dx = x2 - x1, dy = y2 - y1, k = clamp(((x - x1) * dx + (y - y1) * dy) / (dx * dx + dy * dy || 1)), r = lerp(r1, r2, k), u = (x - x1 - dx * k) / r, v = (y - y1 - dy * k) / r, q = u * u + v * v; if (q < best) { best = q; U = u; V = v; K = (i + k) / n; } }
      return best > 1 ? null : .44 + g * (-U * .55 - V * .42 + Math.sqrt(1 - best) * .5) + (o.k ? (K - .5) * o.k : 0);
    }, o);
  }
  /* upright solid of revolution: hw(y) is the half width of each row, cx may bend with y */
  col(cx, y0, y1, hw, R, o = {}) {
    const g = o.g ?? .5, W = typeof hw === 'number' ? () => hw : hw, C = typeof cx === 'number' ? () => cx : cx; let m = 0; for (let y = Math.round(y0); y <= Math.round(y1); y++) m = Math.max(m, Math.abs(C(y) - C(y0)) + W(y));
    const c0 = C(y0); let py = NaN, w = 0, c = 0, v = 0;
    return this.scan(c0 - m - 1, Math.round(y0), c0 + m + 1, Math.round(y1), R, (x, y) => {
      if (y !== py) { py = y; w = W(y); c = C(y); v = (y - y0) / Math.max(1, y1 - y0); }
      if (x < c - w || x > c + w) return null; const u = clamp((x - c) / Math.max(.6, w), -1, 1);
      let t = .42 + g * (-u * .5 + Math.sqrt(1 - u * u) * .55) - v * (o.v ?? .1);
      if (o.fold) t += Math.sin((x - c) * o.fold / Math.max(1, w / 10)) * (o.fd ?? .13) * (.35 + v * .65);
      return t;
    }, o);
  }
  cap(x1, y1, x2, y2, r1, r2, R, o = {}) {
    const dx = x2 - x1, dy = y2 - y1, L = dx * dx + dy * dy || 1, m = Math.max(r1, r2), g = o.g ?? .5;
    return this.scan(Math.min(x1, x2) - m, Math.min(y1, y2) - m, Math.max(x1, x2) + m, Math.max(y1, y2) + m, R, (x, y) => {
      const k = clamp(((x - x1) * dx + (y - y1) * dy) / L), r = lerp(r1, r2, k);
      const u = (x - x1 - dx * k) / r, v = (y - y1 - dy * k) / r, d = u * u + v * v;
      if (d > 1) return null;
      return .44 + g * (-u * .5 - v * .5 + Math.sqrt(1 - d) * .5) + (o.k ? (k - .5) * o.k : 0);
    }, o);
  }
  poly(pts, R, o = {}) {
    let a = 1e9, b = 1e9, c = -1e9, d = -1e9;
    for (const [x, y] of pts) { a = Math.min(a, x); b = Math.min(b, y); c = Math.max(c, x); d = Math.max(d, y); }
    return this.scan(a, b, c, d, R, (x, y) => {
      let s = false;
      for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
        const [xi, yi] = pts[i], [xj, yj] = pts[j];
        if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) s = !s;
      }
      if (!s) return null;
      if (o.like) { const u = (x - o.like[0]) / o.like[2], v = (y - o.like[1]) / o.like[3]; return .44 + .55 * (-u * .5 - v * .62 + Math.sqrt(Math.max(0, 1 - Math.min(1, u * u + v * v))) * .5); }
      return (o.t ?? .66) - (o.gx ?? .22) * (x - a) / Math.max(1, c - a) - (o.gy ?? .16) * (y - b) / Math.max(1, d - b);
    }, o);
  }
  box(x, y, w, h, R, o = {}) {
    const e = o.e ?? .2;
    return this.scan(x, y, x + w - 1, y + h - 1, R, (i, j) => {
      let t = (o.t ?? .56) - .1 * (j - y) / h;
      if (j === y || i === x) t += e; else if (j === y + h - 1 || i === x + w - 1) t -= e;
      return t;
    }, o);
  }
  ring(cx, cy, rx, ry, th, R, o = {}) {
    return this.scan(cx - rx, cy - ry, cx + rx, cy + ry, R, (x, y) => {
      const u = (x - cx) / rx, v = (y - cy) / ry, a = (x - cx) / Math.max(.1, rx - th), b = (y - cy) / Math.max(.1, ry - th);
      if (u * u + v * v > 1 || a * a + b * b < 1) return null;
      return .55 - u * .22 - v * .3;
    }, o);
  }
  line(x1, y1, x2, y2, R, t = .5, w = 1) {
    R = ramp(R); const n = Math.max(1, Math.ceil(Math.max(Math.abs(x2 - x1), Math.abs(y2 - y1))));
    for (let i = 0; i <= n; i++) for (let j = 0; j < w; j++) {
      const x = Math.round(lerp(x1, x2, i / n)), y = Math.round(lerp(y1, y2, i / n));
      Math.abs(x2 - x1) > Math.abs(y2 - y1) ? this.put(x, y + j, R, t) : this.put(x + j, y, R, t);
    }
    return this;
  }
  each(fn) { const { w, h, z } = this; for (let Y = 0, i = 0; Y < h; Y++) for (let X = 0; X < w; X++, i++) if (this.c[i * 4 + 3]) fn((z === 1 ? X : (X + .5) / z - .5) - this.x0, (z === 1 ? Y : (Y + .5) / z - .5) - this.y0, i, X, Y); return this; }
  /* repaint pixels already drawn, keeping their light: patterns, stripes, trims */
  tint(fn, o = 0) { return this.each((x, y, i, X, Y) => { const R = fn(x, y, this.t[i]); if (R) this.raw(X, Y, ramp(R), this.t[i] + o, 255); }); }
  /* make pixels lighter or darker without changing their colour: folds, muscle, shadow */
  shift(i, d, X = i % this.w, Y = i / this.w | 0) { const R = this.r[i]; if (R) return this.raw(X, Y, R, this.t[i] + d, 255); const k = 1 + d * 1.1, c = this.c; for (let n = 0; n < 3; n++) c[i * 4 + n] *= k; }
  tone(fn) { return this.each((x, y, i, X, Y) => { const d = fn(x, y, this.t[i]); if (d) this.shift(i, d, X, Y); }); }
  crease(x1, y1, x2, y2, d = .2) { const n = Math.max(1, Math.ceil(Math.max(Math.abs(x2 - x1), Math.abs(y2 - y1)))); for (let i = 0; i <= n; i++) { const x = Math.round(lerp(x1, x2, i / n)), y = Math.round(lerp(y1, y2, i / n)), k = Math.sin((i + .7) / (n + 1.4) * Math.PI) * .6 + .4; for (const [q, e] of [[0, -d], [1, d * .55]]) { const j = this.idx(x + (Math.abs(x2 - x1) > Math.abs(y2 - y1) ? 0 : q), y + (Math.abs(x2 - x1) > Math.abs(y2 - y1) ? q : 0)); if (j >= 0 && this.c[j * 4 + 3]) this.shift(j, e * k); } } return this; }
  cut(fn) { return this.each((x, y, i) => { if (fn(x, y)) this.c[i * 4 + 3] = 0; }); }
  /* dark edge that takes its hue from the pixel it hugs */
  outline(ink) {
    const { w, h, c } = this, add = [];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4; if (c[i + 3] > 60) continue;
      let n = -1;
      if (y < h - 1 && c[i + w * 4 + 3] > 254) n = i + w * 4; else if (x < w - 1 && c[i + 7] > 254) n = i + 4;
      else if (x && c[i - 1] > 254) n = i - 4; else if (y && c[i - w * 4 + 3] > 254) n = i - w * 4;
      if (n >= 0) add.push(i, n);
    }
    for (let k = 0; k < add.length; k += 2) {
      const i = add[k], n = add[k + 1];
      const I = ink ? hex(ink) : [c[n] * .2 + 14, c[n + 1] * .16 + 6, c[n + 2] * .22 + 14];
      c[i] = I[0]; c[i + 1] = I[1]; c[i + 2] = I[2]; c[i + 3] = 254; this.r[i >> 2] = null;
    }
    return this;
  }
  blit(g, dx = 0, dy = 0, a = 1) {
    for (let y = 0; y < g.h; y++) { const Y = y + dy; if (Y < 0 || Y >= this.h) continue;
      for (let x = 0; x < g.w; x++) {
        const X = x + dx, i = (y * g.w + x) * 4, al = g.c[i + 3]; if (!al || X < 0 || X >= this.w) continue;
        const j = (Y * this.w + X) * 4, k = al / 255 * a;
        if (k > .99) { this.c[j] = g.c[i]; this.c[j + 1] = g.c[i + 1]; this.c[j + 2] = g.c[i + 2]; this.c[j + 3] = a === 1 ? al : 255; }
        else this.rgb(j, [g.c[i], g.c[i + 1], g.c[i + 2]], k * 255);
        this.t[Y * this.w + X] = g.t[y * g.w + x]; this.r[Y * this.w + X] = g.r[y * g.w + x];
      } }
    return this;
  }
  bounds() {
    let a = this.w, b = this.h, c = -1, d = -1;
    for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) if (this.c[(y * this.w + x) * 4 + 3]) { a = Math.min(a, x); b = Math.min(b, y); c = Math.max(c, x); d = Math.max(d, y); }
    return c < 0 ? [0, 0, 1, 1] : [a, b, c - a + 1, d - b + 1];
  }
  crop(x, y, w, h) {
    const g = new Pix(w, h);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const X = x + i, Y = y + j; if (X < 0 || Y < 0 || X >= this.w || Y >= this.h) continue;
      const s = (Y * this.w + X) * 4, e = (j * w + i) * 4; for (let n = 0; n < 4; n++) g.c[e + n] = this.c[s + n]; g.t[j * w + i] = this.t[Y * this.w + X]; g.r[j * w + i] = this.r[Y * this.w + X];
    }
    return g;
  }
  trim() { return this.crop(...this.bounds()); }
  flat(col) { const [r, g, b] = hex(col); for (let i = 0; i < this.c.length; i += 4) if (this.c[i + 3]) { this.c[i] = r; this.c[i + 1] = g; this.c[i + 2] = b; } return this; }
  canvas(scale = 1) {
    const a = document.createElement('canvas'); a.width = this.w; a.height = this.h;
    a.getContext('2d').putImageData(new ImageData(this.c, this.w, this.h), 0, 0);
    if (scale === 1) return a;
    const b = document.createElement('canvas'); b.width = this.w * scale; b.height = this.h * scale;
    const x = b.getContext('2d'); x.imageSmoothingEnabled = false; x.drawImage(a, 0, 0, b.width, b.height); return b;
  }
  url(scale = 1) { return this.canvas(scale).toDataURL(); }
}

/* draw a part on its own sheet, outline it, then lay it over the picture.
   o.sh: how dark a shadow it drops on what is under it. o.soft: where to leave the line out */
const SHEETS = {};
function layer(dst, draw, o = {}) {
  const k = dst.w + 'x' + dst.h, g = (SHEETS[k] ||= new Pix(dst.w, dst.h)).wipe().at(dst.x0, dst.y0), w = dst.w;
  draw(g); if (o.line !== false) g.outline(o.ink);
  if (o.seam) for (let i = 0, n = (o.seam + dst.y0) * w * 4; i < n; i += 4) if (g.c[i + 3] === 254) g.c[i + 3] = 0; // no line where hair meets hair
  if (o.soft) for (let y = 0, i = 0; y < dst.h; y++) for (let x = 0; x < w; x++, i++) if (g.c[i * 4 + 3] === 254 && dst.c[i * 4 + 3] === 255 && o.soft(x - dst.x0, y - dst.y0)) g.c[i * 4 + 3] = 0; // no line where two parts are one piece of cloth
  if (o.sh) { const done = new Uint8Array(w * dst.h); for (let y = 0, i = 0; y < dst.h - 2; y++) for (let x = 0; x < w; x++, i++) if (g.c[i * 4 + 3]) for (const j of x < w - 1 ? [i + w, i + w * 2 + 1] : [i + w]) if (!done[j] && !g.c[j * 4 + 3] && dst.c[j * 4 + 3] === 255) { done[j] = 1; dst.shift(j, -o.sh); } }
  dst.blit(g, 0, 0, o.a ?? 1);
}

/* repeatable randomness and smooth noise */
function rng(seed) { let s = (seed * 2654435761 >>> 0) || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
const hash = (x, y = 0) => { let n = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263); n = Math.imul(n ^ n >>> 13, 1274126177); return ((n ^ n >>> 16) >>> 0) / 4294967296; };
function noise(x, y) {
  const X = Math.floor(x), Y = Math.floor(y), u = x - X, v = y - Y, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v);
  return lerp(lerp(hash(X, Y), hash(X + 1, Y), a), lerp(hash(X, Y + 1), hash(X + 1, Y + 1), a), b);
}
