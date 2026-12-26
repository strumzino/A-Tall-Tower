'use strict';
/* arcade.js: four minigames that pay XP, and the breathing fight for cravings.
   Each game is a function that gets the cabinet C and returns { step(dt), draw(x), tap(px, py), move(px), num(n) }. */

const GAMES = {
  rain: { name: 'Loot Rain', need: [230, 330], lv: 1, how: 'Slide left and right. Catch the loot, dodge the goo.', keys: 'Arrow keys work too', xp: s => 10 + s * .6 },
  stack: { name: 'Brick Stack', need: [210, 300], lv: 2, how: 'Tap to drop each block. Line them up to go higher.', keys: 'Space works too', xp: s => 10 + s * 3 },
  dash: { name: 'Tower Dash', need: [230, 330], lv: 3, how: 'Tap to jump. Tap again in the air for a second jump.', keys: 'Space works too', xp: s => 10 + s * .3 },
  whack: { name: 'Craving Whack', need: [186, 320], lv: 5, how: 'Bonk every craving. Leave the hearts alone.', keys: 'Number keys 1 to 9 match the holes', xp: s => 10 + s * 1.5 }
};
const XP_CAP = 70;
/* the figures each game needs, drawn during the countdown so the first jump doesn't stutter */
const RUNS = ['run1', 'run2', 'run3', 'run4'], poses = (list, ...moods) => list.flatMap(pose => moods.map(mood => ({ pose, mood })));
const FIGURES = { rain: () => [...poses(RUNS, 'ok', 'happy', 'sad'), ...poses(['reach'], 'ok', 'sad'), { pose: 'reach', bob: 1 }, { pose: 'cheer', mood: 'happy' }], stack: () => [...poses(['jump', 'cheer'], 'ok', 'happy'), { pose: 'fall', mood: 'sad' }], dash: () => poses(RUNS, 'ok', 'sad', 'happy'), whack: () => [...poses(['hold', 'cheer'], 'ok', 'happy', 'sad'), { pose: 'hold', bob: 1 }] };

/* put the fella on the ground at x, y; flip turns a runner round */
const stand = (c, f, x, y, flip) => { x = Math.round(x); y = Math.round(y) - FY + 1; if (!flip) return c.drawImage(f, x - CX, y); c.save(); c.translate(x, y); c.scale(-1, 1); c.drawImage(f, -CX, 0); c.restore(); };
const runner = t => 'run' + (1 + (Math.floor(t) % 4 + 4) % 4);

/* small sprites, made once */
const BITS = {};
const bit = (id, w, h, f) => BITS[id] ||= (() => { const g = new Pix(w, h); layer(g, f); return g.canvas(); })();
const iconCv = id => bit('i-' + id, 20, 20, I[id]);
const mini = (R, gold) => bit('m' + R, 42, 40, q => {
  for (const s of [-1, 1]) { q.cap(21 + s * 9, 12, 21 + s * 13, 4, 2.6, 1, gold ? '#fff0b8' : '#f3e3c0'); q.ball(21 + s * 7, 36, 5, 2.6, R, { o: -.1 }); }
  q.ball(21, 22, 16, 14.5, R, { p: 2.3 }); for (const s of [-1, 1]) { q.ball(21 + s * 6, 18, 4.6, 4.6, '#fff8ea', { g: .2, o: .1 }); q.bar(21 + s * 5 - 1, 17, 3, 4, '#1b0e1a').px(21 + s * 5 - 1, 17, '#ffffff'); q.line(21 + s * 2, 15, 21 + s * 10, 12, R, .12, 2); }
  q.ball(21, 28, 7, 4, '#5a1226', { g: .1 }); q.bar(16, 25, 2, 3, '#fff6e0').bar(20, 25, 2, 3, '#fff6e0').bar(24, 25, 2, 3, '#fff6e0');
});
const bonked = R => bit('b' + R, 42, 40, q => { q.ball(21, 28, 18, 9, R, { p: 2.3 }); for (const s of [-1, 1]) for (let i = -2; i <= 2; i++) q.px(21 + s * 7 + i, 26 + i, '#1b0e1a').px(21 + s * 7 + i, 26 - i, '#1b0e1a'); q.ball(21, 33, 4, 2, '#5a1226'); });
const crateCv = () => bit('crate', 36, 36, q => { q.box(1, 1, 34, 34, '#b5713c', { t: .5 }); for (const y of [12, 23]) q.line(4, y, 32, y, '#b5713c', .3); q.line(5, 5, 30, 30, '#b5713c', .72, 3).line(5, 8, 27, 30, '#b5713c', .24); for (const k of [1, 31]) { q.box(k, 1, 4, 34, '#b5713c', { t: .68 }); q.box(1, k, 34, 4, '#b5713c', { t: k > 9 ? .5 : .78 }); } for (const x of [2, 32]) for (const y of [2, 32]) q.px(x, y, '#ffe0a8').px(x + 1, y + 1, '#5a2c14'); });
const spikesCv = () => bit('spikes', 46, 24, q => { for (let i = 0; i < 4; i++) q.poly([[1 + i * 11, 23], [6.5 + i * 11, 2], [12 + i * 11, 23]], '#c3ccd6', { t: .95, gx: .6 }); });
function block(x, X, Y, w, h, base) { const R = ramp(base), c = i => `rgb(${R[i]})`; X = Math.round(X); Y = Math.round(Y); w = Math.round(w); if (w < 2) return; x.fillStyle = '#1b0e1a'; x.fillRect(X - 1, Y, w + 2, h); x.fillStyle = c(5); x.fillRect(X, Y + 1, w, h - 2); x.fillStyle = c(7); x.fillRect(X, Y + 1, w, 3); x.fillStyle = c(3); x.fillRect(X, Y + h - 5, w, 4); x.fillStyle = c(4); for (let i = 14; i < w; i += 16) x.fillRect(X + i, Y + 4, 1, h - 9); }

/* ---------- Loot Rain ---------- */
function gameRain(C) {
  const { W, H } = C, fy = H - 24, room = stageRoom(S.run.floor, W, H, fy, W >> 1), pace = clamp((fy - 150) / 260, .62, 1.38), /* same time to react on a short screen as on a tall one */ things = []; let x = W / 2, tx = x, wait = .4, t = 0, step = 0, sad = 0, glad = 0, dir = 1;
  Object.assign(C, { time: 40, hearts: 3, combo: 0 });
  return {
    move(px) { tx = clamp(px, 22, W - 22); }, tap(px) { if (px != null) this.move(px); },
    step(dt) {
      t += dt; if (C.key) tx = clamp(x + C.key * 90, 22, W - 22); const d = clamp(tx - x, -330 * dt, 330 * dt); x += d; if (Math.abs(d) > .4) dir = d < 0 ? -1 : 1; step = Math.abs(d) > .4 ? step + dt * 13 : 0; sad -= dt; glad -= dt;
      if ((wait -= dt) < 0) { wait = Math.max(.32, .74 - t * .012); const r = Math.random(), bad = .22 + t * .003, kind = r < bad ? 'goo' : r < bad + .06 ? 'xp' : r < bad + .22 ? 'apple' : 'coin'; things.push({ kind, x: 18 + Math.random() * (W - 36), y: -14, v: (74 + t * 2.4 + Math.random() * 34) * pace, s: Math.random() * 6 }); }
      for (const o of things) {
        o.y += o.v * dt; if (o.done || Math.abs(o.x - x) > 28 || o.y < fy - 158 || o.y > fy - 40) continue; o.done = 1;
        if (o.kind === 'goo') { C.combo = 0; C.hurt(); sad = .7; C.say(o.x, o.y, 'Yuck!'); }
        else { C.combo++; const m = Math.min(4, 1 + (C.combo / 6 | 0)), n = { coin: 1, apple: 2, xp: 5 }[o.kind] * m; C.score += n; glad = .35; Snd.play('coin', Math.min(12, C.combo)); C.say(o.x, o.y, '+' + n, m > 1 ? '#ffe07a' : '#fff'); }
      }
      for (let i = things.length; i--;) if (things[i].done || things[i].y > H + 20) things.splice(i, 1);
      if ((C.time -= dt) <= 0) C.end();
    },
    draw(c) {
      c.drawImage(room.canvas, 0, 0); for (const o of things) c.drawImage(iconCv(o.kind), Math.round(o.x - 10 + Math.sin(t * 5 + o.s) * 2), Math.round(o.y - 10));
      stand(c, frame({ pose: step ? runner(step) : glad > 0 ? 'cheer' : 'reach', mood: sad > 0 ? 'sad' : glad > 0 ? 'happy' : 'ok', bob: !step && t % 1 > .5 }), x, fy, step && dir < 0);
    }
  };
}

/* ---------- Brick Stack ---------- */
function gameStack(C) {
  const { W, H } = C, bh = 20, base = Math.min(W * .58, 150), Y0 = Math.round(H * .76), cols = ['#e2574a', '#f0a03a', '#5fb14a', '#2f9cd8', '#8a6fd8', '#f07fa8'];
  const bg = new Pix(W, H); sky(bg, H, '#2f6fd0', '#7cc4f0', '#ffe6c0'); const back = bg.canvas(), lap = Math.max(H + 60, 420), puffs = Array.from({ length: 6 }, (_, i) => { const g = new Pix(90, 50); cloud(g, 45, 30, 10 + i * 5 % 11); return { c: g.canvas(), x: (hash(i, 3) * .4 + (i % 2) * .55) * W - 40, y: i * lap / 6 }; });
  const pile = [{ x: (W - base) / 2, w: base }]; let cur = { x: -base * .4, w: base, d: 1 }, cam = 0, chip = [], hop = 0, fall = 0, streak = 0, glad = 0; C.score = 0;
  return {
    tap() {
      if (fall) return; const top = pile[pile.length - 1], off = cur.x - top.x, over = cur.w - Math.abs(off);
      if (over <= 1) { fall = .01; Snd.play('ouch'); C.shake(); return; }
      if (Math.abs(off) < 4) { streak++; cur.x = top.x; cur.w = top.w; if (streak > 1) { const g = Math.min(base - cur.w, 7); cur.w += g; cur.x -= g / 2; } C.say(cur.x + cur.w / 2, Y0 - 150, streak > 1 ? 'Perfect x' + streak : 'Perfect!', '#ffe07a'); Snd.play('crit', Math.min(12, streak)); glad = .8; }
      else { streak = 0; const cut = Math.abs(off); chip.push({ x: off > 0 ? top.x + top.w : cur.x, y: Y0 - bh, w: cut, v: -40, vx: off > 0 ? 50 : -50, c: cols[pile.length % 6] }); cur.x = Math.max(cur.x, top.x); cur.w = over; Snd.play('ok'); glad = .3; }
      pile.push({ x: cur.x, w: cur.w }); cam += bh; hop = .3; C.score++; const s = pile.length % 2 ? 1 : -1; cur = { x: s > 0 ? -cur.w * .7 : W - cur.w * .3, w: cur.w, d: s };
    },
    step(dt) {
      cam = Math.max(0, cam - dt * 90); hop -= dt; glad -= dt; if (fall) { fall += dt; if (fall > 1.1) C.end(); return; }
      cur.x += cur.d * (84 + C.score * 5.4) * dt; if (cur.x > W - cur.w * .3) cur.d = -1; if (cur.x < -cur.w * .7) cur.d = 1;
    },
    draw(c, dt) {
      c.drawImage(back, 0, 0); for (const p of puffs) c.drawImage(p.c, p.x | 0, (p.y + (C.score * 20 - cam) * .45) % lap - 50 | 0);
      for (let i = pile.length - 1, y = Y0 - cam; i >= 0 && y < H + bh; i--, y += bh) block(c, pile[i].x, y, pile[i].w, bh, cols[i % 6]);
      chip = chip.filter(k => (k.v += 500 * dt, k.y += k.v * dt, k.x += k.vx * dt, k.y < H + 30)); for (const k of chip) block(c, k.x, k.y, k.w, bh, k.c);
      const y = Y0 - bh - cam, dy = fall ? fall * fall * 330 : hop > 0 ? -Math.sin(hop / .3 * Math.PI) * 13 : 0; if (!fall) block(c, cur.x, y, cur.w, bh, cols[pile.length % 6]); else block(c, cur.x, y + dy, cur.w, bh, cols[pile.length % 6]);
      stand(c, frame(fall ? { pose: 'fall', mood: 'sad' } : { pose: hop > 0 ? 'jump' : glad > 0 ? 'cheer' : 'hips', mood: glad > 0 ? 'happy' : 'ok' }), cur.x + cur.w / 2, y + dy + (fall ? 8 : hop > 0 ? 8 : 0));
    }
  };
}

/* ---------- Tower Dash ---------- */
function gameDash(C) {
  const { W, H } = C, fy = H - 44, LW = 360, g = new Pix(LW, H), si = stageAt(S.run.floor), pal = STONE[si].base, sk = SKIES[si].stops, A = hex(si ? sk[3][1] : '#171420'), B = hex(si ? sk[0][1] : '#2b2733'); // no windows in the first stage, only dark alcoves
  each(g, 0, 0, LW, fy - 8, (x, y) => { const r = Math.floor(y / 10), X = (x + (r & 1) * 10) % LW, b = Math.floor(X / 20), lx = X % 20, ly = y % 10; g.put(x, y, ramp(si < 2 && noise(Math.abs(x - LW / 2) / 11 + 3, y / 8) * .7 + noise(Math.abs(x - LW / 2) / 3, y / 3) * .3 > .58 + si * .05 ? '#4d6b36' : pal), !lx || !ly ? .1 : .34 + (hash(b, r) - .5) * .16 + (ly === 1 ? .1 : 0)); });
  const tall = clamp(fy - 146, 100, 236), top = fy - 96 - tall; // windows and banners fill whatever height the screen has
  for (const x of [60, 180, 300]) arch(g, x, fy - 96, 24, tall, (X, Y) => { const s = clamp((Y - top) / tall); g.px(X, Y, A.map((v, i) => lerp(v, B[i], s))); if (si && (X === x || (Y % 22) === 0)) g.put(X, Y, ramp('#7d8894'), .3); });
  for (const [x, c] of [[120, '#c8303f'], [240, '#3a68c0'], [0, '#e0a326'], [360, '#e0a326']]) layerIn(g, q => { q.box(x - 17, top + 12, 35, 4, '#8a5a34'); q.col(x, top + 15, top + 92, () => 13, c, { fold: 1, fd: .16 }); q.cut((X, Y) => Y > top + 80 && Math.abs(X - x) < (Y - top - 80) * 1.1); q.tint((X, Y) => Y > top + 16 && Math.abs(Math.abs(X - x) - 10) < 1 ? '#ffe3a0' : null); q.poly(star5(x, top + 46, 7), '#ffe3a0', { t: .8 }); });
  each(g, 0, fy - 8, LW, H, (x, y) => { const r = Math.floor((y - fy + 8) / 13), lx = (x + (r & 1) * 15) % 30, ly = (y - fy + 8) % 13; g.put(x, y, ramp('#b08a5c'), !ly ? (r ? .15 : .9) : !lx ? .2 : .52 - r * .06 + (ly === 1 ? .1 : 0)); });
  const strip = g.canvas(), X0 = Math.round(W * .28), things = []; let dist = 0, y = 0, v = 0, jumps = 0, next = W * .9, step = 0, safe = 0, coins = 0; C.hearts = 3; C.unit = 'm';
  return {
    tap() { if (jumps < 2) { v = jumps ? -300 : -350; jumps++; Snd.play('jump', jumps * 3); } },
    step(dt) {
      const sp = Math.min(270, 128 + dist * .022); dist += sp * dt; step += dt * sp / 17; safe -= dt; v += 900 * dt; y += v * dt; if (y >= 0) { y = 0; v = 0; if (jumps) Snd.play('step'); jumps = 0; }
      if ((next -= sp * dt) < 0) { const k = Math.random(), T = W + 40; if (k < .4) things.push({ k: 'crate', x: T, w: 30, h: 34 }); else if (k < .7) things.push({ k: 'spikes', x: T, w: 38, h: 18 }); else if (k < .88) things.push({ k: 'mini', x: T, w: 26, h: 30, m: 1 }); else things.push({ k: 'crate', x: T, w: 30, h: 34 }, { k: 'crate', x: T + 35, w: 30, h: 34 }); if (Math.random() < .75) for (let i = 0; i < 3; i++) things.push({ k: 'coin', x: T - 26 + i * 26, up: 172 + (i === 1 ? 14 : 0) }); next = sp * (1.12 + Math.random() * .85); }
      for (const o of things) {
        o.x -= (sp + (o.m ? 34 : 0)) * dt; if (o.done) continue;
        if (o.k === 'coin') { if (Math.abs(o.x - X0) < 24 && o.up < 158 - y) { o.done = o.gone = 1; coins++; Snd.play('coin', coins % 8); C.say(o.x, fy - o.up, '+5', '#ffe07a'); } }
        else if (Math.abs(o.x - X0 - 4) < o.w / 2 + 8 && y > -o.h + 8) { o.done = 1; if (safe <= 0) { safe = 1.3; C.hurt(); C.say(X0, fy - 150, 'Oof!'); } }
      }
      for (let i = things.length; i--;) if (things[i].x < -50 || things[i].gone) things.splice(i, 1);
      C.score = Math.round(dist / 14) + coins * 5;
    },
    draw(c) {
      const o = Math.floor(dist) % LW; for (let x = -o; x < W; x += LW) c.drawImage(strip, x, 0);
      for (const t of things) { if (t.k === 'coin') c.drawImage(iconCv('coin'), Math.round(t.x - 10), Math.round(fy - t.up - 10)); else { const s = t.k === 'crate' ? crateCv() : t.k === 'spikes' ? spikesCv() : mini('#8a5fc0'); c.drawImage(s, Math.round(t.x - s.width / 2), fy - s.height + (t.m ? 2 - Math.abs(Math.sin(step * .6)) * 5 : 1)); } }
      c.globalAlpha = .35; c.fillStyle = '#1b0e1a'; const w = Math.round(56 + y * .24); c.fillRect(X0 - w / 2 | 0, fy, w, 3); c.globalAlpha = 1;
      if (safe > 0 && (safe * 12 | 0) % 2) return; stand(c, frame({ pose: y < 0 ? 'run1' : runner(step), mood: safe > 0 ? 'sad' : y < 0 ? 'happy' : 'ok' }), X0, fy + y);
    }
  };
}

/* ---------- Craving Whack ---------- */
function gameWhack(C) {
  const { W, H } = C, top = Math.round(H * .1), cw = Math.min(82, (W - 16) / 3), fit = (H - top - 162) / 2, duck = clamp((44 - fit) * 2, 0, 62), chh = Math.min(82, fit + duck / 2), X = i => W / 2 + (i % 3 - 1) * cw, Y = i => top + (i / 3 | 0) * chh + 40, g = new Pix(W, H);
  each(g, 0, 0, W, H, (x, y) => { const s = (Math.floor(x / 16) + Math.floor(y / 16)) & 1; g.put(x, y, ramp('#6fae4f'), (s ? .5 : .42) + (noise(x / 3, y / 3) - .5) * .16); });
  for (let i = 0; i < 9; i++) layerIn(g, q => q.ball(X(i), Y(i), Math.min(29, cw * .43), 10, '#4a2a22', { g: .1, o: -.2 })); const back = g.canvas(), R = ['#8a5fc0', '#e2574a', '#3f8fe0', '#f07fc0'];
  const holes = Array(9).fill(null); let wait = .5, t = 0, bonk = 0, bx = W / 2, sad = 0; Object.assign(C, { time: 35, combo: 0 });
  const hit = i => { const o = holes[i]; if (!o || o.hit || o.t < .06) return; o.hit = .32; if (o.k === 'heart') { C.combo = 0; C.time -= 3; sad = .8; Snd.play('ouch'); C.shake(); C.say(X(i), Y(i) - 30, '-3 sec'); } else { C.combo++; const n = (o.k === 'gold' ? 4 : 1) + (C.combo % 10 === 0 ? 3 : 0); C.score += n; bonk = .3; bx = X(i); Snd.play('hit', C.combo % 8); Snd.buzz(12); C.say(X(i), Y(i) - 34, '+' + n, o.k === 'gold' ? '#ffe07a' : '#fff'); } };
  return {
    tap(px, py) { if (px == null) return; for (let i = 0; i < 9; i++) if (Math.abs(px - X(i)) < cw / 2 && py > Y(i) - chh * .72 && py < Y(i) + chh * .3) return hit(i); }, num(n) { hit(n - 1); },
    step(dt) {
      t += dt; bonk -= dt; sad -= dt; if ((wait -= dt) < 0) { wait = Math.max(.34, .82 - t * .015); const free = holes.map((h, i) => h ? -1 : i).filter(i => i >= 0); if (free.length > 2) { const r = Math.random(); holes[free[Math.random() * free.length | 0]] = { t: 0, d: Math.max(.72, 1.35 - t * .017), k: r < .17 ? 'heart' : r < .23 ? 'gold' : 'c', R: R[Math.random() * 4 | 0] }; } }
      holes.forEach((o, i) => { if (!o) return; o.t += dt; if (o.hit) { if ((o.hit -= dt) <= 0) holes[i] = null; } else if (o.t > o.d) { if (o.k === 'c') C.combo = 0; holes[i] = null; } }); if ((C.time -= dt) <= 0) C.end();
    },
    draw(c) {
      c.drawImage(back, 0, 0); holes.forEach((o, i) => { if (!o) return; const up = o.hit ? 1 : Math.min(1, o.t / .1, (o.d - o.t) / .1), x = Math.round(X(i)), y = Y(i); c.save(); c.beginPath(); c.rect(x - 32, y - 60, 64, 63); c.clip(); if (o.k === 'heart') { c.drawImage(iconCv('heart'), x - 20, Math.round(y + 2 - 42 * up), 40, 40); } else { const s = o.hit ? bonked(o.k === 'gold' ? '#ffc62e' : o.R) : mini(o.k === 'gold' ? '#ffc62e' : o.R, o.k === 'gold'); c.drawImage(s, x - 21, Math.round(y + 3 - 40 * up)); } c.restore(); });
      stand(c, frame({ pose: bonk > 0 ? 'cheer' : 'hold', mood: sad > 0 ? 'sad' : bonk > 0 ? 'happy' : 'ok', bob: t % 1 > .5 }), W / 2, H + 58 + duck - (bonk > 0 ? 7 : 0));
      if (bonk > 0) { const s = iconCv('hammer'); c.drawImage(s, Math.round(bx - 4), Math.round((holes.find(o => o?.hit) ? Y(holes.findIndex(o => o?.hit)) : top) - 62 + bonk * 40), 40, 40); }
    }
  };
}
const START = { rain: gameRain, stack: gameStack, dash: gameDash, whack: gameWhack };

/* ---------- the cabinet every game runs in ---------- */
const cab = document.getElementById('cab');
let cabOpen = null; // closes whatever is running when the page state changes underneath it

/* need: the smallest field the game plays well in; the picture is as big as that allows */
function tube(html, foot, need) {
  cab.innerHTML = `<header><p>${html}</p><button class="btn sm dull" id="quit">Stop</button></header><div id="tube"><canvas></canvas></div><footer>${foot}</footer>`; cab.hidden = false;
  const el = cab.querySelector('#tube'), cv = el.firstChild, dpr = devicePixelRatio || 1, w = el.clientWidth, h = el.clientHeight, s = Math.max(1, Math.floor(Math.min(w / need[0], h / need[1]) * dpr) / dpr);
  cv.width = Math.ceil(w / s); cv.height = Math.ceil(h / s); cv.style.width = cv.width * s + 'px'; cv.style.height = cv.height * s + 'px';
  const x = cv.getContext('2d'); x.imageSmoothingEnabled = false; return { el, x, s, W: cv.width, H: cv.height };
}

function playGame(id) {
  return new Promise(done => {
    const meta = GAMES[id], T = tube(`<span>${img('xp')}<b id="sc">0</b></span><span id="hp"></span><span id="tm"></span>`, `${meta.how} <span class="dim">${matchMedia('(pointer:fine)').matches ? meta.keys + '.' : ''}</span>`, meta.need), { el, x, s } = T, $ = i => cab.querySelector(i);
    let live = true, over = false, dead = false, last = 0, held = 0;
    const C = { W: T.W, H: T.H, score: 0, key: 0,
      say(px, py, txt, col) { const d = document.createElement('b'); d.className = 'dmg'; d.textContent = txt; d.style.cssText = `left:${clamp(px * s - 30, 4, el.clientWidth - 130)}px;top:${Math.max(4, py * s - 30)}px;font-size:36px;color:${col || '#fff'}`; el.append(d); setTimeout(() => d.remove(), 700); },
      shake() { el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake'); }, hurt() { this.hearts--; Snd.play('ouch'); Snd.buzz(40); this.shake(); if (this.hearts <= 0) this.end(); }, end() { over = true; } };
    const G = START[id](C), at = e => { const r = el.getBoundingClientRect(); return [(e.clientX - r.left) / s, (e.clientY - r.top) / s]; };
    const hud = () => { $('#sc').textContent = C.score + (C.unit || ''); $('#hp').innerHTML = C.hearts == null ? '' : img('heart').repeat(Math.max(0, C.hearts)); $('#tm').textContent = C.time == null ? '' : Math.max(0, Math.ceil(C.time)) + 's'; };
    const down = e => { e.preventDefault(); held = 1; if (live) G.tap(...at(e)); }, move = e => { if (G.move && (held || e.pointerType === 'mouse')) G.move(at(e)[0]); }, up = () => held = 0;
    const key = e => { const on = e.type === 'keydown'; if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { C.key = on ? e.key === 'ArrowLeft' ? -1 : 1 : 0; e.preventDefault(); } else if (on && !e.repeat && [' ', 'ArrowUp', 'Enter'].includes(e.key) && e.target.id !== 'quit') { e.preventDefault(); if (!over && last) G.tap(null); } else if (on && +e.key) G.num?.(+e.key); else if (on && e.key === 'Escape') over = true; };
    el.addEventListener('pointerdown', down); el.addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('keydown', key); addEventListener('keyup', key); $('#quit').onclick = () => over = true;
    const stop = () => { live = false; dead = true; cabOpen = null; removeEventListener('pointerup', up); removeEventListener('keydown', key); removeEventListener('keyup', key); cab.hidden = true; cab.innerHTML = ''; }; cabOpen = () => { stop(); done(null); };
    hud(); G.draw(x, 0); live = false; const n = document.createElement('div'); n.className = 'shout'; el.append(n); let c = 3;
    const q = FIGURES[id](), warm = () => { if (q.length && !dead) { frame(q.shift()); setTimeout(warm, 20); } }; warm();
    const count = () => { if (dead) return; if (over) { stop(); return done(null); } if (c) { n.innerHTML = `${c}<small></small>`; n.lastChild.textContent = meta.how; Snd.play('move', 12 - c * 4); c--; return setTimeout(count, 620); } n.remove(); Snd.play('ok'); live = true; requestAnimationFrame(loop); };
    const loop = t => { if (!live) return; const dt = last ? Math.min(.045, (t - last) / 1000) : .016; last = t; if (!over) G.step(dt); G.draw(x, dt); hud(); if (over) { const sc = C.score; live = false; Snd.play('ko'); return setTimeout(() => { if (!dead) { stop(); done(sc); } }, 480); } requestAnimationFrame(loop); };
    count();
  });
}

/* ---------- the craving fight: breathe in to charge, breathe out to hit ---------- */
const GRUMBLES = [['Hey! Look at me!', 'I am very loud today.', 'Is anyone listening?'], ['Why is it windy in here?', 'Stop breathing at me!', 'That tickles. Stop it.'], ['Am I getting smaller?', 'This is embarrassing.', 'I had a speech ready and everything.'], ['Fine. FINE.', 'I might go and lie down.', 'You win this one.']];
function fightCraving() {
  return new Promise(done => {
    const foe = CRAVINGS[Math.random() * CRAVINGS.length | 0], T = tube(`<span id="foe"></span><span class="hp" style="flex:1"><i style="width:100%"></i></span>`, `<div id="breath"><button class="btn big" id="puff">Hold to breathe in</button><button class="link" id="person">I need to talk to a person</button></div>`, [230, 330]), { el, x, W, H, s } = T, $ = i => cab.querySelector(i);
    $('#foe').textContent = foe.name; const fy = Math.round(H * .8), fx_ = Math.round(W * .27), room = stageRoom(S.run.floor, W, H, fy, fx_), ok = monster(foe).canvas(), ouch = monster(foe, 1).canvas(), hitBy = 17 * (1 + power().hit / 100), btn = $('#puff');
    let hp = 100, st = 'wait', t = 0, held = false, taps = false, power_ = 0, live = true, last = 0, clock = 0, gusts = [], dealt = 0, dead = 0, breaths = 0, line = 0;
    const talk = document.createElement('div'); talk.className = 'shout'; talk.style.cssText = 'place-content:start center;padding-top:14px'; talk.innerHTML = '<small></small>'; el.append(talk);
    const grumble = () => { const k = clamp((100 - hp) / 26 | 0, 0, 3); talk.firstChild.textContent = `${foe.name}: “${GRUMBLES[k][line++ % 3]}”`; }; grumble();
    const label = v => { if (btn.textContent !== v) btn.textContent = v; };
    const stop = r => { live = false; cabOpen = null; removeEventListener('keydown', kd); removeEventListener('keyup', ku); removeEventListener('pointerup', rel); cab.hidden = true; cab.innerHTML = ''; done(r); };
    const start = () => { if (st !== 'wait' || dead) return; st = 'in'; t = 0; held = true; taps = false; Snd.play('inhale'); btn.classList.add('down'); }, blow = () => { power_ = clamp(t / 4, .15, 1); st = 'out'; t = 0; dealt = 0; breaths++; Snd.play('exhale'); Snd.buzz(20); btn.classList.remove('down'); grumble(); };
    const rel = () => { if (st !== 'in' || !held) return; held = false; if (t < .3) taps = true; else blow(); }; // a quick tap breathes in for you
    const kd = e => { if (e.key === 'Escape') return stop(null); if ((e.key === ' ' || e.key === 'Enter') && !e.repeat && !['quit', 'person'].includes(e.target.id)) { e.preventDefault(); start(); } }, ku = e => { if (e.key === ' ' || e.key === 'Enter') rel(); };
    btn.addEventListener('pointerdown', e => { e.preventDefault(); start(); }); el.addEventListener('pointerdown', start); addEventListener('pointerup', rel); addEventListener('keydown', kd); addEventListener('keyup', ku); btn.oncontextmenu = el.oncontextmenu = e => e.preventDefault(); $('#quit').onclick = () => stop(null); $('#person').onclick = () => { stop(null); help(); }; cabOpen = () => stop(null);
    const loop = now => {
      if (!live) return; const dt = last ? Math.min(.05, (now - last) / 1000) : .016; last = now; t += dt; clock += dt;
      if (st === 'wait') label(breaths ? 'Again. Hold to breathe in' : 'Hold to breathe in');
      if (st === 'in') { label(t < 3.9 ? `Breathe in… ${Math.max(1, Math.ceil(4 - t))}` : 'Let go'); if (t >= (taps ? 4 : 4.8)) { held = false; blow(); } }
      if (st === 'out') {
        label(`Breathe out slowly… ${Math.max(1, Math.ceil(6 - t))}`); const want = hitBy * power_ * clamp(t / 5); hp = Math.max(0, hp - (want - dealt)); dealt = want; $('.hp i').style.width = hp + '%'; if (t < 5 && Math.random() < dt * 26) gusts.push({ x: fx_ + 6, y: fy - 129 + (Math.random() - .5) * 5, s: .34 + Math.random() * .5, v: 90 + Math.random() * 70, a: Math.random() * 6, l: 5 + Math.random() * 12 });
        if (hp <= 0 && !dead) { dead = .01; Snd.play('ko'); Snd.buzz([30, 40, 60]); talk.firstChild.textContent = `${foe.name} gave up.`; } else if (t >= 6 && !dead) { st = 'wait'; t = 0; }
      }
      if (dead && (dead += dt) > 1.5) return stop({ foe, breaths });
      x.drawImage(room.canvas, 0, 0); const hurt = st === 'out' && t < 5, big = lerp(.8, 1.85, hp / 100), mx = W * .73, mw = Math.round(76 * big), mh = Math.round(70 * big), sh = hurt ? Math.round(Math.sin(clock * 40) * 1.6) : 0;
      if (!dead || (dead * 10 | 0) % 2 && dead < 1) x.drawImage(hurt || dead ? ouch : ok, Math.round(mx - mw / 2 + sh), Math.round(fy + 3 - mh - (st === 'wait' ? Math.abs(Math.sin(clock * 2.4)) * 5 : 0) + dead * 26), mw, mh);
      const k = st === 'in' ? clamp(t / 4) : st === 'out' ? 1 - clamp(t / 5) : 0, f = frame({ pose: st === 'in' ? 'hips' : hurt ? 'hips' : dead ? 'cheer' : 'hold', mood: dead ? 'happy' : hurt ? 'blow' : 'ok', bob: st === 'wait' && clock % 1.2 > .6, blink: st === 'in' }), up = Math.round(k * 5); x.drawImage(f, fx_ - CX - Math.round(up / 2), fy - FY + 1 - up, GW + up, GH + up);
      gusts = gusts.filter(g => (g.y += g.v * g.s * dt, g.x += g.v * dt) < mx + 14); for (const g of gusts) { x.fillStyle = g.a > 3 ? '#bff4ff' : '#6fd6ee'; x.fillRect(Math.round(g.x), Math.round(g.y + Math.sin(g.x / 11 + g.a) * 3), Math.round(g.l), 2); }
      const by = 58, bw = Math.min(150, W - 40), bx = Math.round((W - bw) / 2); x.fillStyle = '#1b0e1a'; x.fillRect(bx - 2, by - 2, bw + 4, 14); x.fillStyle = '#4a2734'; x.fillRect(bx, by, bw, 10); x.fillStyle = st === 'out' ? '#6fd6ee' : '#ffcf3f'; x.fillRect(bx, by, Math.round(bw * k), 10); x.fillStyle = 'rgba(255,255,255,.45)'; x.fillRect(bx, by, Math.round(bw * k), 3);
      requestAnimationFrame(loop);
    }; requestAnimationFrame(loop);
  });
}

/* cabinet pictures for the arcade list */
function thumb(id) {
  const n = 152, c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d'), g = new Pix(n, n), at = (k, X, Y, z = 1) => x.drawImage(iconCv(k), X, Y, 20 * z, 20 * z), floor = (y, wall, alt, R) => { brick(g, 0, y, wall, { alt }); each(g, 0, y, n, n, (X, Y) => g.put(X, Y, ramp(R), Y === y ? .9 : (Y - y) % 13 ? .5 : .2)); x.drawImage(g.canvas(), 0, 0); }; x.imageSmoothingEnabled = false;
  if (id === 'rain') { floor(140, '#3f78a0', '#4f8fb0', '#6b7a90'); stand(x, frame({ pose: 'reach', mood: 'happy' }), 76, 176); at('coin', 4, 40, 2); at('xp', 108, 12, 2); at('goo', 112, 84, 2); at('apple', 10, 96, 2); at('coin', 24, 2, 2); }
  if (id === 'stack') { sky(g, n, '#2f6fd0', '#7cc4f0', '#ffe6c0'); x.drawImage(g.canvas(), 0, 0); stand(x, frame({ pose: 'cheer', mood: 'happy' }), 84, 164); ['#e2574a', '#f0a03a'].forEach((k, i) => block(x, 34 - i * 16, 104 + i * 24, 96 + i * 20, 25, k)); }
  if (id === 'dash') { floor(136, '#8a6552', '#a07860', '#b08a5c'); x.drawImage(crateCv(), 112, 100); at('coin', 108, 30, 2); stand(x, frame({ pose: 'run1', mood: 'happy' }), 56, 140); }
  if (id === 'whack') { each(g, 0, 0, n, n, (X, Y) => g.put(X, Y, ramp('#6fae4f'), ((X >> 5) + (Y >> 5)) & 1 ? .52 : .42)); for (const [a, b] of [[42, 72], [108, 138]]) layerIn(g, q => q.ball(a, b, 36, 12, '#4a2a22', { g: .1, o: -.2 })); x.drawImage(g.canvas(), 0, 0); x.drawImage(mini('#e2574a'), 0, -4, 84, 80); x.drawImage(mini('#8a5fc0'), 66, 60, 84, 80); at('hammer', 92, 4, 3); }
  if (id === 'fight') { floor(140, '#6a4a8a', '#7a5a9a', '#5a4a70'); x.drawImage(monster(CRAVINGS[0]).canvas(), 74, 72); stand(x, frame({ pose: 'hips', mood: 'blow' }), 40, 176); x.fillStyle = '#8fe9ff'; for (const [X, Y, w] of [[52, 50, 22], [62, 60, 32], [56, 70, 18]]) x.fillRect(X, Y, w, 3); }
  return c;
}
