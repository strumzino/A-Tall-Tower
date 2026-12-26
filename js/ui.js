'use strict';
/* ui.js: the home scene, the four places in the dock, every popup, the title and the first run */

const $ = s => document.querySelector(s), game = $('#game'), pop = $('#pop'), popin = $('#popin'), win = $('#win'), wb = $('#wb'), act = $('#act'), intro = $('#intro');
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const any = a => a[Math.random() * a.length | 0], wait = ms => new Promise(r => setTimeout(r, ms)), dpr = () => devicePixelRatio || 1;
const party = new Party(pop.querySelector('.fx')), PREVIEW = 'preview' in document.documentElement.dataset; // a copy that is only for trying out: it never reads or keeps a save

/* textures for the wooden frames and bars */
{
  const r = document.documentElement.style, w = new Pix(24, 16);
  each(w, 0, 0, 24, 16, (x, y) => w.put(x, y, ramp('#a3603a'), !(y % 8) ? .2 : .5 + (noise(x / 7 + (y >> 3) * 9, y / 1.4) - .5) * .3 + (y % 8 === 1 ? .1 : 0)));
  r.setProperty('--f1', frameUrl('#a3603a', '#ffc62e', '#3a1b27', 3)); r.setProperty('--f2', frameUrl('#a3603a', '#ffc62e', '#2a1420', 2)); r.setProperty('--woodtex', `url(${w.url(2)})`);
  $('#purse img').src = $('#demo img').src = icon('coin'); $('#fight img').src = icon('wind'); $('#chart').src = icon('map');
}

/* ---------- the fella, as canvases ---------- */
let tryOn = null; // { slot: id } or { outfit: id } while browsing a store
const me = (o = {}) => ({ g: S.g, skin: S.skin, hair: S.hair, style: S.style, outfit: tryOn?.outfit || S.outfit, wear: tryOn && !tryOn.outfit ? { ...S.wear, ...tryOn } : S.wear, ...o });
const FR = new Map();
function frame(o = {}, look = me()) { const k = JSON.stringify(look) + [o.pose, o.mood === 'ok' ? '' : o.mood, +!!o.bob, +!!o.blink]; let c = FR.get(k); if (!c) { if (FR.size > 160) FR.clear(); c = drawFella(look, o).canvas(); FR.set(k, c); } return c; }
/* a canvas that keeps moving for as long as it is on the page. tall: the most room it may take, as a share of the screen */
function alive(cv, frames, ms = 220, look, { tall = .4, w = 90, h = 174 } = {}) {
  const all = frames.map(f => frame(f, look)), x = cv.getContext('2d'), d = dpr(), k = clamp(Math.floor(Math.min(innerHeight * tall, 360) / h * d) / d, 1, 3); cv.width = w; cv.height = h; cv.style.width = w * k + 'px'; cv.style.height = h * k + 'px'; let i = 0;
  const go = () => { if (i && !cv.isConnected) return clearInterval(t); x.clearRect(0, 0, w, h); x.drawImage(all[i++ % all.length], w / 2 - CX, h - GH + 1); }; const t = setInterval(go, ms); go();
}
const CHEER = [{ pose: 'cheer', mood: 'happy' }, { pose: 'cheer', mood: 'happy', bob: 1 }], IDLE = [{}, { bob: 1 }, {}, { bob: 1, blink: 1 }];

const where = f => STAGES[stageAt(f)].name + (f ? ', ' + height(f) : '');
/* ---------- the tower behind everything, or the place you are visiting ---------- */
const scene = {
  cv: $('#scene'), W: 0, H: 0, s: 3, fy: 0, cx: 0, room: null, key: '', t: 0, blink: 2, doing: null, at: 0, trip: null, stroll: null, motes: [], hearts: [], rooms: new Map(),
  id() { return !Opening.on && S && { shop: 'shop', outfits: 'wardrobe', arcade: 'arcade' }[game.dataset.at] || ''; }, // '' is the tower itself
  px(f = this.at) { return f ? this.cx : this.cx - 46; }, // outside, he stands beside the door
  layout() {
    const vw = game.clientWidth, vh = game.clientHeight, a = game.dataset.at, d = dpr(), id = this.id(), R = e => e.getBoundingClientRect(); if (!vw) return; const bar = Math.max(R($('#hud')).bottom, demo ? R($('#demo')).bottom : 0);
    const side = matchMedia('(min-width: 560px) and (max-height: 560px)').matches, big = vw >= 680 || side; // side: a phone lying down
    let x0 = 0, x1 = vw, y0 = 90, y1 = vh * .66, low = 0, body = 186, wide = 92; // low: how much of the legs may hide behind a window
    if (Opening.on || !S) { /* the title, the first questions and the opening share this one view */ } else if (a === 'home') {
      const p = R($('#low')), q = R($('#sign')), b = R($('#boss')), t = R($('#dock')).top - 6; y1 = p.top - 8; y0 = b.bottom + 4; body = 172; $('#buffs').style.setProperty('--n', Math.max(2, Math.floor((p.top - 13 - R($('#buffs')).top) / 53))); // one column beside the tower while it fits
      if (side) { y0 = bar; y1 = t; x0 = b.right; x1 = p.left; body = 160; wide = 64; } else if (big && Math.min((y1 - bar) / 186, (vw - q.right * 2) / 76) > (y1 - y0) / 172) { y0 = bar; x0 = q.right; x1 = vw - x0; body = 186; wide = 76; } else if (!big) low = clamp(158 - y1 + y0, 0, 80);
    } else if (!win.hidden) { const w = R(win); body = 166; if (big) { x1 = w.left - 4; y1 = R($('#dock')).top - 34; } else { y1 = w.top - 46; if (a !== 'outfits') low = 56; } y0 = bar + 6; if (a === 'outfits') low = clamp(body - y1 + y0, 0, 80); }
    low = Math.round(low); const most = id ? 5 : Math.max(1, Math.min(Math.round(vw / 265 * d), Math.floor(vh / 300 * d)) / d), s = clamp(Math.floor(Math.min((y1 - y0) / (body - low), (x1 - x0) / wide) * d) / d, 1, most), W = Math.ceil(vw / s), H = Math.ceil(vh / s), fy = Math.floor(y1 / s) - 2 + low, cx = Math.round((x0 + x1) / 2 / s), key = [id, W, H, fy, cx].join();
    if (key !== this.key) { this.key = key; Object.assign(this, { W, H, s, fy, cx }); this.cv.width = W; this.cv.height = H; this.cv.style.width = W * s + 'px'; this.cv.style.height = H * s + 'px'; this.x = this.cv.getContext('2d'); this.motes = []; if (id && !this.rooms.has(key)) { if (this.rooms.size > 5) this.rooms.delete(this.rooms.keys().next().value); this.rooms.set(key, drawRoom(id, W, H, fy, cx)); } this.room = id ? this.rooms.get(key) : null; }
    if (!id) Tower.fit({ W, H, fy, cx, top: Math.round(76 / s) });
    const p = $('#pet').style, h = R($('#home')); p.left = this.px(S?.run.floor) * s + 'px'; p.width = 60 * s + 'px'; p.height = 158 * s + 'px'; p.marginLeft = -30 * s + 'px'; p.top = (fy - 156) * s - h.top + 'px'; this.draw(0);
  },
  do(name, secs = 1.4) { this.doing = { name, t: 0, d: secs }; },
  /* up the stairs. cb runs once he is standing on the new floor */
  rise(from, to, cb) { if (calm || to <= from) { this.at = to; return cb(); } const n = Math.min(to - from, 24); this.trip = { from, to, n, cb, t: 0, out: from ? .8 : 1.15, lift: clamp(.72 + n * .17, .9, 3.6), into: .72, tick: from }; this.motes = []; game.classList.add('ride'); if (!from) Snd.play('door'); },
  /* paint what the climb will pass, one piece at a time, while the popups are up */
  async ready(from, to) { const jobs = [() => Tower.room(to), () => from || Tower.foot(1)]; for (let i = stageAt(from); i <= Math.min(6, stageAt(to) + 1); i++) jobs.push(() => Sky.tile(i), () => Sky.clouds(i), () => i && Sky.strip(i), () => Tower.wall(STAGES[i].from + 1), () => Tower.wall(STAGES[i].from + 2)); for (const f of jobs) { await wait(50); f(); } },
  /* the first walk up to the door, from the edge of the screen */
  arrive(cb) { this.at = 0; this.stroll = { t: 0, d: clamp((this.px(0) + 40) / 74, 2.2, 4.2), cb }; },
  settle() { this.at = S ? S.run.floor : 0; this.trip = this.stroll = null; game.classList.remove('ride'); },

  specks(dt, fx, flames, x0, x1, y0, y1, k = 1) {
    const { x, motes } = this, want = ({ ember: 16, drip: 20, glint: 14, dust: 22 }[fx] || 0) * k; if (calm) return;
    while (motes.length < want) { const f = flames?.length && any(flames); motes.push(fx === 'ember' && f ? { x: f[0], y: f[1], vx: (Math.random() - .5) * 9, vy: -12 - Math.random() * 20, l: Math.random() * 2, c: any(['#ffd86b', '#ff9d3c', '#f0643c']) } : { x: lerp(x0, x1, Math.random()), y: lerp(y0, y1, Math.random()), vx: (Math.random() - .5) * 4, vy: (Math.random() - .5) * 4, l: .6 + Math.random() * 3, c: fx === 'glint' ? '#fff6d0' : '#ffe9b8' }); }
    this.motes = motes.filter(m => (m.l -= dt) > 0 && m.y < y1 + 6 && m.x > x0 && m.x < x1);
    for (const m of this.motes) { m.x += m.vx * dt; m.y += m.vy * dt; x.fillStyle = m.c; x.globalAlpha = Math.min(1, m.l * 1.6) * (fx === 'dust' ? .5 : .9); if (fx === 'glint') { const k = Math.sin(m.l * 5) > .3 ? 2 : 1; x.fillRect(m.x - k | 0, m.y | 0, k * 2 + 1, 1); x.fillRect(m.x | 0, m.y - k | 0, 1, k * 2 + 1); } else x.fillRect(m.x | 0, m.y | 0, 1, 1); } x.globalAlpha = 1;
  },
  /* how he stands when nothing is happening, or while he waves, hops or cheers: [pose, height off the floor] */
  stance(dt) {
    const t = this.t, d = this.doing; let o = { bob: t % 1.15 > .58, blink: false }, up = 0; this.blink -= dt; if (this.blink < 0) { o.blink = true; if (this.blink < -.14) this.blink = 1.8 + Math.random() * 3.4; }
    if (d) { d.t += dt; if (d.t > d.d) this.doing = null; else if (d.name === 'cheer') { o = { pose: 'cheer', mood: 'happy' }; up = Math.abs(Math.sin(d.t * 8)) * 11; } else if (d.name === 'hop') { o = { pose: 'jump', mood: 'happy' }; up = Math.sin(d.t / d.d * Math.PI) * 13; } else if (d.name === 'wave') o = { pose: d.t * 3.4 % 1 > .5 ? 'wave' : 'wave2', mood: 'happy' }; else if (d.name === 'sad') o = { mood: 'sad', bob: t % 1.6 > .8 }; }
    return [o, Math.round(up)];
  },
  put(o, X, Y) { this.x.drawImage(frame(o), Math.round(X) - CX, Math.round(Y) - FY + 1); },
  draw(dt) {
    const { x, W, fy, cx, room } = this; if (!x) return; this.t += dt; const t = this.t;
    if (Opening.on) return Opening.draw(x, dt, t);
    if (room) { x.drawImage(room.canvas, 0, 0); this.specks(dt, room.fx, room.flames, 0, W, 0, fy); if (S) { const [o, up] = this.stance(dt); this.put(o, cx, fy - up); } }
    else if (!S) return Opening.far(x, t, dt);
    else if (this.trip) this.ride(dt); else this.home(dt);
    this.hearts = this.hearts.filter(h => (h.l -= dt) > 0); for (const h of this.hearts) { h.y -= 24 * dt; x.globalAlpha = Math.min(1, h.l * 3); x.drawImage(h.img, Math.round(h.x + Math.sin(h.l * 6) * 3) - 10, Math.round(h.y) - 10); } x.globalAlpha = 1;
  },
  /* standing on a floor, or outside at the foot of the tower */
  home(dt) {
    const { x, fy, at: f, stroll: w } = this, { L, TW } = Tower.V, r = f && Tower.room(f);
    Tower.draw(x, { cam: f, t: this.t, dt, open: f && { i: f, f, a: 0, b: 1 }, actors: () => {
      if (f) this.specks(dt, FX[stageAt(f)], r.flames.map(([a, b]) => [L - PAD + a, fy - FEET + b]), L + WALL, L + TW - WALL, fy - FEET + 6, fy, .5);
      if (w) { w.t += dt; const k = Math.min(1, w.t / w.d), X = lerp(-40, this.px(0), k); shadow(x, X, fy); this.put(k < 1 ? { pose: 'walk' + (1 + Math.floor(w.t * 5.6) % 4) } : { pose: 'hips' }, X, fy); const n = Math.floor(w.t * 2.8); if (k < 1 && n !== w.n) { w.n = n; Snd.play('step'); } if (w.t > w.d + .9 && !w.over) { w.over = true; w.cb?.(); } return; }
      const [o, up] = this.stance(dt); if (S.run.start > today() && !tryOn && !this.doing) o.mood = 'ok'; shadow(x, this.px(), fy); this.put(o, this.px(), fy - up);
    } });
  },
  /* between floors: out by the stairs (or in through the front door), up the outside, in by the stairs */
  ride(dt) {
    const { x, cx, fy, trip: T } = this, { L, TW } = Tower.V, { from, to, n, out, lift, into } = T, t = T.t += dt, inside = f => { x.save(); x.beginPath(); x.rect(L + WALL, 0, TW - WALL * 2, fy + 30); x.clip(); f(); x.restore(); };
    const o = { t: this.t, dt, real: i => i <= from ? i : i >= from + n ? to + i - from - n : from + Math.round((i - from) * (to - from) / n) }, run = { pose: runner(t * 11), mood: 'happy' };
    if (t < out) {
      const k = t / out; o.cam = o.sky = from; if (from) { o.open = { i: from, f: from, a: clamp((k - .76) / .24), b: 1 }; o.actors = () => k < .8 && inside(() => { const X = cx + Math.pow(k / .76, 1.5) * (TW / 2 + 26); shadow(x, X, fy); this.put(run, X, fy - Math.max(0, X - L - TW + 46) * .8); }); }
      else { o.ajar = k > .12; o.actors = () => { const k2 = clamp((k - .12) / .55), X = lerp(this.px(0), cx + DOOR.dx + 15, k2), gone = clamp((k - .68) / .26); shadow(x, X, fy - gone * 5); x.globalAlpha = Math.ceil((1 - gone) * 5) / 5; this.put(k < .12 ? {} : run, X, fy - gone * 7); x.globalAlpha = 1; }; }
    } else if (t < out + lift) {
      const e = (t - out) / lift, k = e < .5 ? 2 * e * e : 1 - (2 - 2 * e) ** 2 / 2, f = Math.round(from + (to - from) * k); o.cam = from + n * k; o.sky = from + (to - from) * k; o.ajar = !from; const m = Math.round(o.cam); if (m !== T.tick) { if (stageAt(f) !== stageAt(T.last ?? from)) Snd.play('sky', [0, 2, 4, 7, 9, 12, 16][stageAt(f)]); else Snd.play('tick', Math.min(14, m - from)); T.tick = m; T.last = f; $('#floor').textContent = 'Floor ' + f.toLocaleString(); $('#place').textContent = where(f); }
    } else {
      const k = Math.min(1, (t - out - lift) / into), e = 1 - (1 - k) ** 2; o.cam = from + n; o.sky = to; o.open = { i: from + n, f: to, a: 0, b: clamp(k / .34) }; o.actors = () => inside(() => { const X = cx - (1 - e) * (TW / 2 + 40); shadow(x, X, fy); this.put(run, X, fy); });
      if (k === 1) { this.at = to; this.trip = null; game.classList.remove('ride'); this.do('hop', .5); T.cb(); }
    }
    Tower.draw(x, o);
  }
};
let lastT = 0; const tick = t => { requestAnimationFrame(tick); if (document.hidden || !cab.hidden || t - lastT < (Opening.on || scene.trip || scene.stroll ? 15 : 45)) return; const dt = Math.min(.12, (t - lastT) / 1000); lastT = t; if (!pop.open || pop.classList.contains('quiet')) scene.draw(dt); };
let wipes = 0;
function wipe(mid) { // closes, runs mid while nothing shows, then opens
  if (calm) return mid(); const w = $('#wipe'), n = ++wipes; w.className = 'in';
  setTimeout(() => { if (n !== wipes) return; mid(); requestAnimationFrame(() => requestAnimationFrame(() => { if (n === wipes) w.className = 'out'; })); }, 190);
}

/* ---------- small talk ---------- */
const SAY = {
  start: ["That's a lot of tower. We only need the next floor. Did we stay clean today?", "The door's rotten, the walls are worse, and I love it. Did we stay clean today?"],
  again: ["Same door, same moss. We know these stairs now. Did we stay clean today?", 'Every floor we climbed still counts. Did we stay clean today?'],
  ready: ["The stairs are right there. Did we stay clean today?", 'I packed snacks. One more floor?', "Say the word and I'm up those stairs.", 'Same deal as yesterday. One day, one floor. Did we do it?'],
  boss: ["{boss} is on the next floor. I'm not scared. You're scared.", 'I can hear {boss} snoring up there. Clean today?'],
  many: ["You're back! I kept a light on. Clean this whole time?"],
  done: ['Floor {f}, done. The stairs open again at midnight.', 'Nothing left on the list today except not doing it.', "I'm going to stand here looking brave until midnight.", "Want to play something? I'm unreasonably good at Loot Rain."],
  rest: ["Breather today. We climb again tomorrow, and now we know the way."],
  pet: ['Hey! I just did my hair.', 'That tickles.', 'Do I look taller today?', 'Again.', 'Excellent boop technique.', "I'm a professional adventurer, you know.", 'You came all the way here to do that? Worth it.'],
  sky: [["It's dark in here, but we have a torch.", 'No windows down here. They start at floor {w}.', 'Loud out there. Dry in here, mostly.'], ['Look, a window!', 'Everything is pink. I feel like I could run up the rest.'], ["It's all a bit grey up here. We climb anyway.", 'Same grey again. One floor at a time is still the deal.'], ['You can see for miles from up here.', 'I could get used to this much light.'], ['Warm stone, big windows. We earned this one.', "Remember the ground floor? I don't miss the puddles."], ['The sky does tricks at night up here.', "Cold air, clear head. That's the good stuff."], ['I can see the edge of the world from here.', 'Still no top. Good.']]
};
let typing = 0;
function say(text, instant) {
  text = text.replace('{f}', S.run.floor).replace('{w}', STAGES[1].from).replace('{boss}', bossAt(S.run.floor + 1)?.[1] || ''); clearInterval(typing); const p = $('#line'), box = $('#say'); $('#lineSr').textContent = text; box.classList.remove('end');
  const h = box.offsetHeight, a = document.createElement('span'), b = document.createElement('span'), set = n => { a.textContent = text.slice(0, n); b.textContent = text.slice(n); }; b.style.visibility = 'hidden'; p.replaceChildren(a, b);
  set(calm || instant ? text.length : 0); if (box.offsetHeight !== h) scene.layout(); if (calm || instant) return box.classList.add('end');
  let i = 0; typing = setInterval(() => { set(i += 2); if (i >= text.length) { clearInterval(typing); box.classList.add('end'); } }, 34);
}
const mood = () => { const n = pending(), f = S.run.floor; return say(any(S.run.start > today() ? SAY.rest : n > 1 ? SAY.many : n ? f === 0 ? S.run.n > 1 ? SAY.again : SAY.start : bossAt(f + 1) ? SAY.boss : SAY.ready : [...SAY.done, ...f ? SAY.sky[stageAt(f)] : [], ...road.flatMap(id => stageOn(id, f) ? [] : ROADS[id].say || [])])); };
function toast(html) { const p = document.createElement('p'); p.innerHTML = html; $('#toasts').append(p); setTimeout(() => p.remove(), 2600); }

/* ---------- top bar, home, dock ---------- */
const left = () => { const m = Math.ceil(toMidnight() / 6e4), h = m / 60 | 0; return h ? `${h}h ${m % 60}m` : `${m}m`; };
function hud() {
  const l = levelOf(S.xp); $('#lv').textContent = 'Level ' + l.L; $('#rank').textContent = titleOf(l.L); const m = $('#lvl .meter'); m.firstChild.style.width = l.into / l.need * 100 + '%'; m.setAttribute('aria-valuenow', Math.round(l.into / l.need * 100)); m.title = `${l.into} of ${l.need} XP`;
  $('#coins').textContent = S.coins.toLocaleString(); $('#snd').innerHTML = img(S.snd ? 'sound' : 'mute', 28); $('#snd').setAttribute('aria-pressed', S.snd); Snd.on = S.snd;
  const c = $('#face canvas'), x = c.getContext('2d'); x.clearRect(0, 0, 34, 34); x.drawImage(frame({}, { ...me(), wear: S.wear, outfit: S.outfit }), -39, -25);
}
function home() {
  const r = S.run, n = pending(), nb = nextBoss(r.floor), a = lastBoss(r.floor), len = nb - a, got = r.floor - a, rest = r.start > today();
  $('#floor').textContent = r.floor ? 'Floor ' + r.floor.toLocaleString() : 'Ground floor'; $('#place').textContent = where(r.floor); $('#who').textContent = S.name || 'Fella';
  const near = n && nb - r.floor === 1; // the boss is next: its name takes the room of the progress bar
  $('#cells').innerHTML = (near ? '' : len <= 7 ? Array.from({ length: len }, (_, i) => `<i class="${i < got ? 'on' : ''}"></i>`).join('') : `<i class="long" style="--w:${got / len * 100}%"></i>`) + img('skull', 28);
  $('#next').textContent = near ? `Boss floor: ${bossAt(nb)[1]}` : `Boss in ${plural(nb - r.floor, 'floor')}`;
  const count = {}; for (const b of r.boons) count[b] = (count[b] || 0) + 1;
  $('#buffs').innerHTML = Object.keys(count).map(b => `<li><button data-boon="${b}" aria-label="${BOONS[b].name}: ${BOONS[b].text}">${img(BOONS[b].icon, 28)}</button></li>`).join('');
  const g = $('#go'), t = ticketsLeft(); g.className = 'btn big' + (n ? ' gold ready' : ' teal'); g.disabled = !n && !t; g.dataset.do = n ? 'claim' : 'play';
  g.innerHTML = n > 1 ? `I stayed clean, all ${n} days<small>Clears floors ${r.floor + 1} to ${r.floor + n}</small>` : n ? `I stayed clean today<small>Clears floor ${r.floor + 1}</small>` : `${t ? 'Play for XP' : rest ? `Run ${r.n} starts tomorrow` : 'See you tomorrow'}<small>${t ? plural(t, 'ticket') + ' left. ' : ''}${rest && t ? `Run ${r.n} starts` : 'Next floor'} in ${left()}</small>`;
  $('#oops').hidden = rest;
}
const PLACES = [['arcade', 'Arcade', 'arcade'], ['shop', 'Shop', 'shop'], ['home', 'Home', 'home'], ['outfits', 'Outfits', 'outfits'], ['log', 'Log', 'log']];
function dock() {
  const at = game.dataset.at, fresh_ = Object.values(OUTFITS).some(o => inPool(o) && o.day > (S.fitSeen || 0) && o.day <= S.peak);
  $('#dock').innerHTML = PLACES.map(([id, name, ic]) => `<button data-go="${id}"${at === id ? ' aria-current="page"' : ''}>${img(ic, 36)}<span>${name}</span>${id === 'outfits' && fresh_ && at !== id ? '<i></i><span class="sr">New outfits</span>' : ''}</button>`).join('');
}
function render() { if (!S) return; if (!scene.trip && !scene.stroll) scene.at = S.run.floor; hud(); home(); dock(); if (!win.hidden) WINS[game.dataset.at]?.(); scene.layout(); }

let heading = 'home'; // where we are going, which is ahead of dataset.at while the wipe is shut
const nav = at => { if (scene.trip || reel) return; go(at); try { if (location.hash.slice(1) !== at) location.hash = at; } catch { /* some viewers don't allow it */ } };
function go(at, quiet) {
  if (!S || !WINS[at] && at !== 'home') at = 'home'; heading = at; if (game.dataset.at === at || quiet) { wipes++; $('#wipe').className = ''; return show(at); }
  Snd.play('move'); for (const b of $('#dock').children) b.toggleAttribute('data-on', b.dataset.go === at); $('#dock').querySelector('[aria-current]')?.removeAttribute('aria-current'); wipe(() => show(at));
}
function show(at) {
  if (!S) return; tryOn = null; picked = null; if (at !== 'home') scene.settle(); game.dataset.at = at; intro.hidden = true; intro.replaceChildren(); $('#home').hidden = at !== 'home'; win.hidden = at === 'home'; $('#hud').hidden = $('#dock').hidden = false; act.hidden = true; $('#demo').hidden = !demo; game.classList.toggle('demo', demo);
  if (at === 'outfits') S.fitSeen = S.peak; render(); if (at === 'home') mood(); else wb.scrollTop = 0;
}

/* ---------- windows ---------- */
let picked = null, fitTab = 'fits';
const seg = (name, opts, on) => `<div class="seg" role="group" aria-label="${name}">${opts.map(([v, t]) => `<button data-${name}="${v}" aria-pressed="${v === on}">${t}</button>`).join('')}</div>`;
const coin = (n, cls = '') => `<em class="${cls}">${img('coin', 20)}${n.toLocaleString()}</em>`;
const THUMBS = {};
function itemImg(id, bw = 84, bh = 66) { const d = dpr(), p = itemPix(id), k = Math.max(1, Math.floor(Math.min(bw / p.w, bh / p.h, 5) * d) / d); return `<img src="${THUMBS[id] ||= p.url(1)}" alt="" style="width:${p.w * k}px;height:${p.h * k}px">`; }
const itemTile = (it, shelf) => { const own = S.own.includes(it.id), on = S.wear[it.slot] === it.id, p = priceOf(it.id, shelf), deal = !own && p < it.price; return `<button class="tile r${rarity(it.price)}" data-item="${it.id}" aria-pressed="${picked === it.id}">${itemImg(it.id)}<span>${it.name}</span>${on ? '<em class="have">Worn</em>' : own ? '<em class="have">Owned</em>' : coin(p, p > S.coins ? 'no' : '')}${deal ? '<b class="tag">-30%</b>' : ''}</button>`; };

const WINS = {
  shop() {
    const shelf = deals(), all = Object.values(ITEMS).filter(i => inPool(i) || S.own.includes(i.id)); $('#wt').textContent = 'Power-up shop';
    keepScroll(`<p>Power-ups work as soon as you own them, worn or not. Tap one to try it on.</p>${shelf.length ? `<h3>Today's shelf</h3><p class="dim">New picks at midnight.</p><div class="tiles">${shelf.map(i => itemTile(ITEMS[i], shelf)).join('')}</div>` : ''}${SLOTS.map(([s, t]) => { const l = all.filter(i => i.slot === s && !shelf.includes(i.id)).sort((a, b) => a.price - b.price); return l.length ? `<h3>${t}</h3><div class="tiles">${l.map(i => itemTile(i, shelf)).join('')}</div>` : ''; }).join('')}`);
    const it = ITEMS[picked]; act.hidden = !it; if (!it) return; const own = S.own.includes(it.id), on = S.wear[it.slot] === it.id, p = priceOf(it.id, shelf), short = p - S.coins;
    act.innerHTML = `<div><b>${it.name}</b>${perkText(it)}</div>` + (own ? `<button class="btn sm ${on ? 'dull' : 'teal'}" data-wear="${it.id}">${on ? 'Take off' : 'Wear'}</button>` : short > 0 ? `<button class="btn sm" disabled>${short.toLocaleString()} short</button>` : `<button class="btn sm gold" data-buy="${it.id}">Buy for ${p.toLocaleString()}</button>`);
  },
  outfits() {
    $('#wt').textContent = 'Outfit store'; const top = seg('tab', [['fits', 'Outfits'], ['looks', 'Looks']], fitTab);
    if (fitTab === 'looks') { act.hidden = true; return keepScroll(top + looks()); }
    const list = Object.values(OUTFITS).filter(o => inPool(o)).sort((a, b) => a.day - b.day || (a.g > b.g ? -1 : 1));
    keepScroll(`${top}<p>Unlocked by clean days. You have <b>${S.peak.toLocaleString()}</b>.</p><div class="row wrap"><span>Clothes</span>${seg('pool', [['m', 'Male'], ['f', 'Female'], ['b', 'Both']], S.pool)}</div><div class="row"><span>New outfit every day</span><button class="btn sm ${S.shuffle ? 'teal' : 'dull'}" data-shuffle aria-pressed="${S.shuffle}" aria-label="New outfit every day">${S.shuffle ? 'On' : 'Off'}</button></div><div class="tiles fit">${list.map(o => { const open = outfitOpen(o); return `<button class="tile ${open ? 'r1' : 'shut'}" data-fit="${o.id}" aria-pressed="${picked === o.id}"><canvas width="92" height="166"></canvas><span>${o.name}</span>${S.outfit === o.id ? '<em class="have">Worn</em>' : open ? '<em class="have">Unlocked</em>' : `<em class="no">Day ${o.day}</em><div class="meter"><i style="width:${S.peak / o.day * 100}%"></i></div>`}</button>`; }).join('')}</div>`);
    inTurns(wb.querySelectorAll('[data-fit]'), b => { const o = OUTFITS[b.dataset.fit], c = b.querySelector('canvas').getContext('2d'); if (outfitOpen(o)) c.drawImage(frame({}, { ...me(), outfit: o.id, wear: {} }), -10, -12); else { c.drawImage(shade(o.id), -10, -12); c.imageSmoothingEnabled = false; c.drawImage(iconCv('lock'), 26, 62, 40, 40); } });
    const o = OUTFITS[picked]; act.hidden = !o; if (o) act.innerHTML = `<div><b>${o.name}</b>${outfitOpen(o) ? o.day ? `Earned on day ${o.day}` : 'Yours from the start' : `Unlocks after ${plural(o.day - S.peak, 'more clean day')}`}</div>` + (S.outfit === o.id ? '<button class="btn sm" disabled>Wearing</button>' : outfitOpen(o) ? `<button class="btn sm teal" data-dress="${o.id}">Wear</button>` : `<button class="btn sm" disabled>Locked</button>`);
  },
  arcade() {
    $('#wt').textContent = 'Arcade'; const L = levelOf(S.xp).L, t = ticketsLeft(), n = dailyTickets();
    keepScroll(`<div class="tix">${Array.from({ length: n }, (_, i) => `<img class="${i < t ? '' : 'off'}" src="${icon('ticket')}" width="32" height="32" alt="">`).join('')}<span>${t ? `${plural(t, 'XP ticket')} left today` : 'No XP tickets left today. You can still play for high scores.'}</span></div><ul class="games">${Object.entries(GAMES).map(([id, g]) => `<li><canvas data-thumb="${id}"></canvas><b>${g.name}</b><p>${g.how}</p><div class="row"><span class="dim">${S.play.best[id] ? 'Best: ' + S.play.best[id].toLocaleString() : 'No score yet'}</span>${L >= g.lv ? `<button class="btn sm ${t ? 'gold' : 'teal'}" data-play="${id}">${t ? 'Play' : 'Play for fun'}</button>` : `<button class="btn sm" disabled>Reach level ${g.lv}</button>`}</div></li>`).join('')}<li><canvas data-thumb="fight"></canvas><b>Craving fight</b><p>For when it hits for real. Breathe with your fella until the craving gives up.</p><div class="row"><span class="dim">${plural(S.crav.n, 'craving')} beaten</span><button class="btn sm" data-fight>Fight</button></div></li></ul>`);
    inTurns(wb.querySelectorAll('[data-thumb]'), c => { const k = c.dataset.thumb + JSON.stringify(me()); PICS.size > 20 && PICS.clear(); PICS.has(k) || PICS.set(k, thumb(c.dataset.thumb)); c.width = c.height = 152; c.style.imageRendering = 'auto'; c.getContext('2d').drawImage(PICS.get(k), 0, 0); });
  },
  log() {
    $('#wt').textContent = 'Log'; const r = S.run, p = power(), runs = [...S.past].reverse().slice(0, 12), top = Math.max(1, S.best, r.floor), old = $('#old'), bar = (n, f, now) => `<li><span>Run ${n}</span><i style="--w:${f / top}"></i><span>${f ? plural(f, 'floor') : 'Day 1'}${now ? ', now' : ''}</span></li>`;
    const perks = [['xp', p.xp], ['coin', p.coin], ['flat', p.flat], ['crit', p.crit], ['boss', p.boss], ['hit', p.hit]].filter(k => k[1]).map(([k, v]) => PERK[k](v));
    keepScroll(`<ul class="stats"><li><b>${S.total.toLocaleString()}</b>clean ${S.total === 1 ? 'day' : 'days'} in all</li><li><b>${S.best.toLocaleString()}</b>${S.best === 1 ? 'floor' : 'floors'}, best run</li><li><b>${S.crav.n.toLocaleString()}</b>${S.crav.n === 1 ? 'craving' : 'cravings'} beaten</li><li>${S.cost ? `<b>${esc(S.cur)}${Math.round(S.cost * S.total).toLocaleString()}</b>not spent` : `<b>${S.own.length}</b>power-ups owned`}</li></ul>
      <h3>Run ${r.n}</h3><p>${r.start > today() ? 'Starts tomorrow.' : `Day 1 was ${dshow(r.start)}.`} ${r.boons.length ? 'Boons last until this run ends.' : 'Beat a boss to pick your first boon.'}</p>${r.boons.length ? `<ul class="list">${r.boons.map(b => `<li>${img(BOONS[b].icon, 34)}<span><b>${BOONS[b].name}</b><br>${BOONS[b].text}</span></li>`).join('')}</ul>` : ''}
      <h3>The tower</h3><p>You are under ${STAGES[stageAt(r.floor)].name.replace('The ', 'the ')}.${road.length > 1 ? ' A new sky comes once the slowest one gets there.' : ''}</p>${standing(r.floor)}<div class="row left"><button class="btn sm teal" data-map>Tower map</button><button class="btn sm dull" data-film>Watch the opening</button></div>
      <h3>Your power</h3><p>${perks.join('. ')}.</p>
      <h3>Every run</h3><ul class="runs">${bar(r.n, r.floor, 1)}${runs.map(x => bar(x.n, x.floors)).join('')}</ul>
      <h3>If you need a person</h3><p>Withdrawal, a bad night, or just talking it through.</p><button class="btn sm blue" data-help>Show help lines</button>
      <h3>Settings</h3><ul class="list"><li><span><b>What you're quitting</b><br><small>${esc(subName())}</small></span><button class="btn sm dull" data-edit>Change</button></li><li><span><b>Your save</b><br><small>${demo ? 'Test save, nothing is kept' : Save.where === 'cloud' ? 'Saved to your account. Only you can read it.' : 'Saved in this browser only'}</small></span></li><li><span><b>Test save</b><br><small>Starts from the first screen, with days you can skip. ${demo ? 'This one goes, a new one starts.' : 'Your own save stays as it is.'}</small></span><button class="btn sm teal" data-trial>${demo ? 'Start over' : 'Start fresh'}</button></li>${demo ? '' : '<li><span><b>Start from nothing</b><br><small>Deletes every coin, floor and outfit</small></span><button class="btn sm dull" data-reset>Delete save</button></li>'}</ul>
      ${r.start > today() ? '' : '<button class="link" data-slip>I slipped</button>'}`);
  }
};
/* draw a list of pictures without freezing the page: whatever fits in a frame, then the next lot */
let turn = 0; const PICS = new Map();
function inTurns(list, draw) { const q = [...list], n = ++turn, f = () => { if (n !== turn) return; const t = performance.now(); while (q.length && performance.now() - t < 14) draw(q.shift()); if (q.length) requestAnimationFrame(f); }; f(); }
function keepScroll(html) { const y = wb.scrollTop; wb.innerHTML = html; wb.scrollTop = y; }
const SHADES = {}; const shade = id => SHADES[id + S.g + S.style] ||= drawFella({ ...me(), outfit: id, wear: {} }).flat('#2e1420').canvas();
const hairName = () => HAIR[S.style].name;
const looks = () => `<h3>Body</h3>${seg('body', [['m', 'Male'], ['f', 'Female']], S.g)}<h3>Skin</h3><div class="sw">${SKINS.map((c, i) => `<button data-skin="${c}" style="--k:${c}" aria-pressed="${S.skin === c}" aria-label="Skin ${i + 1}"></button>`).join('')}</div><h3>Hair</h3><div class="row"><button class="btn sm dull" data-style="-1" aria-label="Previous hair style">Back</button><span style="text-align:center">${hairName()}</span><button class="btn sm dull" data-style="1" aria-label="Next hair style">Next</button></div><div class="sw" style="margin-top:12px">${DYES.map((c, i) => `<button data-dye="${c}" style="--k:${c}" aria-pressed="${S.hair === c}" aria-label="Hair colour ${i + 1}"></button>`).join('')}</div><h3>Name</h3><input id="rename" maxlength="14" autocomplete="off" aria-label="Your fella's name" value="${esc(S.name)}">`;

/* ---------- popups ---------- */
function card(html, cls = '', after) {
  return new Promise(res => {
    popin.innerHTML = html; pop.className = cls; if (!pop.open) pop.showModal(); popin.scrollTop = 0; party.size();
    const end = v => { popin.onclick = pop.oncancel = null; res(v); };
    popin.onclick = e => { const b = e.target.closest('[data-v]'); if (b && !b.disabled) { Snd.play('tap'); end(b.dataset.v); } }; pop.oncancel = e => { e.preventDefault(); const b = popin.querySelector('[data-esc]'); if (b || cls === 'hot') end(b?.dataset.v); };
    after?.(popin, end); popin.querySelector('.btn:not([disabled])')?.focus({ preventScroll: true });
  });
}
const shut = () => { if (pop.open) pop.close(); popin.innerHTML = ''; };
const RAYS = '<div class="rays"></div>', shake = () => { popin.classList.remove('shake'); void popin.offsetWidth; popin.classList.add('shake'); };
function count(el, to, ms = 800, up = 0) { if (calm || !to) { el.textContent = '+' + to.toLocaleString(); return Promise.resolve(); } return new Promise(r => { const t0 = performance.now(); let k = -1; const f = t => { const u = clamp((t - t0) / ms), n = Math.round(to * (1 - (1 - u) ** 2.4)), q = u * 11 | 0; el.textContent = '+' + n.toLocaleString(); if (q !== k) { k = q; Snd.play('tick', up + q); } u < 1 && el.isConnected ? requestAnimationFrame(f) : r(); }; requestAnimationFrame(f); }); }

async function bossCard(f, r) {
  const [, name, look] = bossAt(f), ok = monster(look).canvas(), ow = monster(look, 1).canvas();
  await card(`${RAYS}<div class="card"><p class="sub">Boss of floor ${f}</p><h2>${name}</h2><canvas class="foe" width="76" height="70"></canvas><div class="hp"><i style="width:100%"></i></div><button class="btn big" id="hit">Hit it!</button></div>`, 'hot', (p, end) => {
    const cv = p.querySelector('.foe'), x = cv.getContext('2d'), b = p.querySelector('#hit'), c = p.querySelector('.card'); let hp = 5; const put = s => { x.clearRect(0, 0, 76, 70); x.drawImage(s, 0, 0); }; put(ok);
    b.onclick = async () => {
      if (hp <= 0) return; hp--; Snd.play(hp ? 'hit' : 'ko', (5 - hp) * 2); Snd.buzz(hp ? 18 : [30, 40, 80]); put(ow); shake(); p.querySelector('.hp i').style.width = hp * 20 + '%'; party.burst(hp ? 14 : 90, { y: .4, cols: hp ? ['#fff', '#ffcf3f', '#ff8b7a'] : PARTY, pow: hp ? .7 : 1.3 });
      const d = document.createElement('b'); d.className = 'dmg'; d.textContent = hp ? 20 + Math.random() * 70 | 0 : 'KO!'; d.style.cssText = `left:${28 + Math.random() * 40}%;top:${120 + Math.random() * 60}px`; c.append(d); setTimeout(() => d.remove(), 700); setTimeout(() => hp && put(ok), 170);
      if (hp) return; b.disabled = true; b.textContent = 'Down it goes!'; await wait(850); if (!cv.isConnected) return;
      c.innerHTML = `<p class="sub">${name} dropped something</p><h2>Boss beaten!</h2><canvas class="chest wob" width="52" height="46"></canvas><button class="btn big gold">Open the chest</button>`; const cc = c.querySelector('canvas').getContext('2d'); cc.drawImage(chest(0).canvas(), 0, 0); const o = c.querySelector('button'); o.focus({ preventScroll: true });
      o.onclick = async () => { o.disabled = true; o.textContent = `+${r.bossCoins.toLocaleString()} coins`; c.querySelector('canvas').classList.remove('wob'); cc.clearRect(0, 0, 52, 46); cc.drawImage(chest(1).canvas(), 0, 0); Snd.play('chest'); shake(); party.burst(46, { y: .45, up: 1, pow: 1.5, img: iconCv('coin') }); party.burst(50, { y: .45, pow: 1.1 }); await wait(1200); if (cc.canvas.isConnected) end(); };
    };
  });
}
function lootCard(r) {
  const many = r.n > 1, l = r.level, after = levelOf(S.xp), extra = [r.bossCoins && `Boss loot: +${r.bossCoins.toLocaleString()} coins, +${r.bossXp.toLocaleString()} XP${r.rematch ? ' (rematch, half loot)' : ''}`, r.twins && (many ? `Second helping paid ${plural(r.twins, 'floor')} twice` : 'Second helping: this floor paid twice'), many && r.crits && `${plural(r.crits, 'critical floor')}`].filter(Boolean);
  return card(`${RAYS}<div class="card"><canvas class="fella"></canvas><h2>${many ? `Floors ${r.from} to ${r.to} cleared!` : `Floor ${r.to} cleared!`}</h2>${r.crits && !many ? `<div class="stamp">CRITICAL!<br>x${r.critx}</div>` : ''}<ul class="loot"><li>${img('xp', 44)}<span id="lx">+0</span><small>XP</small></li><li class="c">${img('coin', 44)}<span id="lc">+0</span></li></ul>${extra.length ? `<ul class="extra">${extra.map(e => `<li>${e}</li>`).join('')}</ul>` : ''}<div class="gauge"><p><span>Level ${after.L}</span><span>${after.into} / ${after.need} XP</span></p><div class="meter"><i></i></div></div><button class="btn big gold" data-v="ok" data-esc>Collect</button></div>`, 'win', async p => {
    alive(p.querySelector('.fella'), CHEER); Snd.play(r.crits ? 'crit' : 'clear'); party.rain(70); party.burst(70, { y: .3 }); if (r.crits && !many) setTimeout(() => { Snd.play('crit', 5); shake(); party.burst(60, { x: .75, y: .28 }); }, 620);
    setTimeout(() => { const i = p.querySelector('.gauge i'); if (i) i.style.width = after.into / after.need * 100 + '%'; }, 300); await count(p.querySelector('#lx'), r.xp + r.bossXp); await count(p.querySelector('#lc'), r.coins + r.bossCoins, 700, 5); Snd.play('coin');
  });
}
function levelCard(l) {
  const a = l.from.L, b = l.to.L, nt = titleOf(b), news = Object.values(GAMES).filter(g => g.lv > a && g.lv <= b).map(g => `${g.name} is open in the arcade`);
  return card(`${RAYS}<div class="card"><canvas class="fella"></canvas><h2>Level ${b}!</h2><p class="sub">${nt !== titleOf(a) ? `${esc(S.name)} is now a ${nt}.` : b - a > 1 ? `Up from level ${a}.` : `${esc(S.name)} the ${nt} gets stronger.`}</p><ul class="loot"><li class="c">${img('coin', 44)}<span id="lc">+0</span></li></ul>${news.length ? `<ul class="extra">${news.map(e => `<li>${e}</li>`).join('')}</ul>` : ''}<button class="btn big gold" data-v="ok" data-esc>Onwards</button></div>`, 'lvl', p => { alive(p.querySelector('.fella'), [{ pose: 'jump', mood: 'happy' }, ...CHEER], 260); Snd.play('level'); Snd.buzz([20, 40, 20, 40, 60]); shake(); party.burst(110, { y: .32, pow: 1.3 }); party.rain(50); setTimeout(() => p.querySelector('#lc') && count(p.querySelector('#lc'), l.coins, 600, 7), 500); });
}
async function outfitCard(ids) {
  const v = await card(`${RAYS}<div class="card"><h2>${ids.length > 1 ? 'New outfits!' : 'New outfit!'}</h2><div class="${ids.length > 1 ? 'duo' : ''}">${ids.map(i => `<div class="card"><canvas class="fella" data-i="${i}"></canvas><b class="sub">${OUTFITS[i].name}</b><button class="btn ${ids.length > 1 ? 'sm' : 'big'} teal" style="min-width:0" data-v="${i}">Wear it</button></div>`).join('')}</div><button class="link" data-v="" data-esc>Leave it in the wardrobe</button></div>`, 'wear', p => { p.querySelectorAll('[data-i]').forEach(c => alive(c, CHEER, 300, me({ outfit: c.dataset.i, wear: {} }), ids.length > 1 ? { tall: .32, w: 84 } : {})); Snd.play('boon'); party.burst(80, { y: .4 }); });
  if (v) { S.outfit = v; save(); }
}
async function picks() {
  const all = S.picks.length; while (S.picks.length) {
    const three = S.picks[0], v = await card(`${RAYS}<div class="card"><h2>Pick a boon</h2><p class="sub">It lasts until this run ends.${all > 1 ? ` ${plural(S.picks.length, 'pick')} to go.` : ''}</p><div class="boons">${three.map(b => `<button data-v="${b}">${img(BOONS[b].icon, 62)}<span><b>${BOONS[b].name}</b>${BOONS[b].text}</span></button>`).join('')}</div></div>`, 'boon', p => p.querySelector('.boons button').focus({ preventScroll: true }));
    S.run.boons.push(v); S.picks.shift(); save(); Snd.play('boon'); party.burst(40, { y: .5, cols: ['#c58ae0', '#fff', '#ffcf3f'] });
  }
}
let busy = false;
async function claim() {
  if (busy || scene.trip) return; const n = pending(); if (!n) return; busy = true; const from = S.run.floor, r = climb(n); save(); scene.ready(from, S.run.floor);
  try { if (r.bosses.length) await bossCard(r.bosses[r.bosses.length - 1], r); await lootCard(r); if (r.level.to.L > r.level.from.L) await levelCard(r.level); if (r.outfits.length) await outfitCard(r.outfits.slice(-2)); await picks(); } finally { busy = false; shut(); }
  $('#purse').classList.add('jig'); setTimeout(() => $('#purse').classList.remove('jig'), 700); hud(); const to = S.run.floor, a = stageAt(from), b = stageAt(to), past = road.filter(id => stageOn(id, from) !== stageOn(id, to));
  busy = true; scene.rise(from, to, async () => { render(); mood(); if (a !== b || !from && S.run.n === 1) await skyCard(b, a, past); else if (past.length) await moveCard(past); shut(); busy = false; });
}

/* ---------- the seven skies ---------- */
/* a slice of one sky with the tower in it. up: how far above the bottom of that sky to look */
const LOOK = [0, 14, 236, 8, 56, 0, 236];
function vista(i, W, H, k = .42, up = LOOK[i]) {
  const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'), g = new Pix(W, Math.max(H + up, 470)), h = g.h, yy = v => h - v, y0 = h - up - H, cx = W / 2, e = Math.max(30, (W - Tower.tw * k) / 2); gradient(g, 0, h, SKIES[i].stops); SIGHTS[i](g, yy, e); x.drawImage(g.canvas(), 0, -y0);
  if (i < 6) for (let j = 0; j < 2 + H / 130; j++) { const q = Sky.sheet(i)[2 + j % 2]; x.drawImage(q, Math.round((j & 1 ? .8 : .16) * W + (hash(j, i) - .5) * 30 - q.width / 2), Math.round(H * (.12 + .27 * j % .8))); }
  if (i === 5) { const V = Sky.V; Sky.V = { ...V, W }; x.save(); Sky.aurora(x, v => H * .42 - (v - Sky.base(5) - 222), 9); x.restore(); Sky.V = V; }
  const w = (Tower.tw + PAD * 2) * k, f = FH * k, a = STAGES[i].from; let b = H; if (!i) { const l = land(W, 150); x.drawImage(l, 0, H - 26 - LAND); const m = Tower.foot(); x.imageSmoothingQuality = 'high'; b = H - 12 - (FEET - 9) * k; x.drawImage(m, cx - m.width * k / 2, b, m.width * k, m.height * k); }
  x.imageSmoothingQuality = 'high'; for (let n = 1; b > 0; n++) { b -= f; x.drawImage(Tower.wall(a + n), cx - w / 2, b, w, f + .6); } if (i && H > 90) Sky.roll(x, Sky.strip(i)[1], H - 34, i * 60, W); return c;
}
const and = l => l.join(', ').replace(/, ([^,]*)$/, ' and $1'), tint = i => pop.style.setProperty('--sky', SKIES[i].stops.map(([k, q]) => `color-mix(in srgb, ${q} 62%, #1b0e1a) ${Math.round(k * 100)}%`).join(', '));
/* where each substance stands on a floor: its own stage, its own days. Tap one to read what that stretch is like */
const gemOf = (id, s = 24) => img('gem', s, '', ROADS[id].c);
const standing = (f, open = []) => `<div class="roads">${road.map(id => { const t = told(stageOn(id, f), id); return `<details style="--k:${ROADS[id].c}"${open.includes(id) ? ' open' : ''}><summary>${gemOf(id, 26)}<span><b>${roadName(id)}</b>${t.doc}, <span>${t.when.toLowerCase()}</span></span></summary><p>${t.feel} ${t.tip}</p></details>`; }).join('')}</div>`;
async function skyCard(i, was, past) {
  const s = STAGES[i], one = only(), t = told(i, one), under = STAGES.slice(was, i);
  await card(`${RAYS}<div class="card"><p class="sub">${i ? 'New sky' : 'The first sky'}</p><h2>${s.name}</h2><canvas class="vista"></canvas>${one ? `<p class="doc"><b>${t.doc}</b><span>${t.when}</span></p><p class="tell">${t.feel} ${t.tip}</p>` : `<p class="doc"><b>${road.length > 2 ? `All ${road.length}` : 'Both'} together</b><span>${t.when}</span></p><p class="tell">${i ? 'Everything you are quitting has made it this far.' : 'This sky lasts until the slowest one is through it.'} Here is where each one stands. Tap one to read more.</p>${standing(S.run.floor, past)}`}${under.length > 1 ? `<p class="sub">You came up through ${and(under.map(p => p.name.replace('The ', 'the ')))}.</p>` : ''}<button class="btn big gold" data-v="ok" data-esc>${i ? 'Keep climbing' : 'One floor at a time'}</button></div>`, 'sky', p => {
    const c = p.querySelector('.vista'), v = vista(i, 236, 128); c.width = 236; c.height = 128; c.getContext('2d').drawImage(v, 0, 0); tint(i); Snd.play('boon'); party.burst(70, { y: .34 });
  });
}
/* quitting several at once: one has moved on, but the sky waits for the slowest */
async function moveCard(ids) {
  const f = S.run.floor, id = ids[0], i = Math.max(...ids.map(k => stageOn(k, f))), t = told(stageOn(id, f), id), slow = and(road.filter(k => stageOn(k, f) === stageAt(f)).map(k => ROADS[k].word || ROADS[k].name.toLowerCase()));
  await card(`${RAYS}<div class="card">${ids.length > 1 ? `<h2>Moving on</h2>${standing(f, ids)}` : `<p class="sub">${ROADS[id].name}</p><h2>${t.doc}</h2>${gemOf(id, 100)}<p class="doc"><b>New stage</b><span>${t.when}</span></p><p class="tell">${t.feel} ${t.tip}</p>`}<p class="sub">The sky itself waits for ${slow}.</p><button class="btn big gold" data-v="ok" data-esc>Keep climbing</button></div>`, 'sky', () => { tint(i); Snd.play('boon'); party.burst(70, { y: .34 }); });
}
/* the whole tower as one tall picture, top of the known sky first. Bosses stand at even steps, so a short sky has room for them all */
async function towerMap() {
  if (busy || scene.trip) return; const f = S.run.floor, now = stageAt(f), one = only(), foes = STAGES.map((_, i) => ring.filter(b => stageAt(b[0]) === i));
  const part = (q, i) => { const a = STAGES[i].from, m = [i ? a - 1 : 0, ...foes[i].map(b => b[0])], n = m.length - 1; if (!n) return clamp((q - a) / Math.max(1825, f - a)); let k = 0; while (k < n - 1 && q > m[k + 1]) k++; return clamp((k + (q - m[k]) / (m[k + 1] - m[k])) / n); };
  const v = await card(`<div class="card map"><h2>The tower</h2><p>${f ? `You are on floor ${f.toLocaleString()}, ${height(f)}.` : 'You are at the foot of it.'}${S.best > f ? ` Your best is floor ${S.best.toLocaleString()}.` : ''}${one ? '' : ' Each sky lasts until the slowest one is through it.'}</p><ol>${STAGES.map((s, i) => { const t = told(i, one); return `<li class="${i === now ? 'now' : i < now ? 'past' : ''}" style="min-height:${Math.max(190, foes[i].length * 25 + 24)}px"><div class="pic"><canvas></canvas>${i === now ? `<i class="me" style="--y:${part(f, i)}"><canvas width="34" height="34"></canvas></i>` : ''}${S.best > f && stageAt(S.best) === i ? `<img class="best" style="--y:${part(S.best, i)}" src="${icon('flag')}" alt="" title="Your best floor">` : ''}${foes[i].map(b => `<img class="${b[0] <= f ? 'won' : ''}" style="--y:${part(b[0], i)}" src="${icon('skull')}" alt="" title="${b[1]}, floor ${b[0]}">`).join('')}</div><div><h3>${s.name}</h3>${one ? `<p class="doc"><b>${t.doc}</b><span>${t.when}</span></p><p>${t.feel}</p><p class="dim">${t.tip}</p>` : `<p class="doc"><b>${t.when}</b></p>${road.map(id => { const q = told(i, id); return `<p class="by">${gemOf(id, 20)}<span><b>${roadName(id)}</b><br>${q.doc}, <span>${q.when.toLowerCase()}</span></span></p>`; }).join('')}`}${demo && i !== now ? `<button class="btn sm teal" data-v="${i}">Visit this sky</button>` : ''}</div></li>`; }).reverse().join('')}</ol><p class="dim">These are rough guides, and people move at their own pace. ${one ? `The days come from ${ROADS[one].src}.` : `Where the days come from. ${road.map(id => `${roadName(id)}: ${ROADS[id].src}.`).join(' ')}`}</p><div class="step"><button class="btn gold" data-v="ok" data-esc>Back to the climb</button></div></div>`, 'quiet', p => {
    const k = 4 / 3; p.querySelectorAll('li').forEach((li, n) => { const i = 6 - n, c = li.querySelector('.pic > canvas'), v = vista(i, Math.round(c.clientWidth / k), Math.ceil(li.clientHeight / k), .32, 0); c.width = v.width; c.height = v.height; c.getContext('2d').drawImage(v, 0, 0); });
    p.querySelector('.me canvas').getContext('2d').drawImage(frame({}, { ...me(), wear: S.wear, outfit: S.outfit }), -39, -25); const li = p.querySelector('.now'); popin.scrollTop = Math.max(0, li.offsetTop + li.offsetHeight / 2 - popin.clientHeight / 2);
  }); shut(); if (demo && STAGES[v]) visit(+v);
}
/* test save only: stand a couple of floors into another sky, with the next floor ready to claim */
function visit(i) { const f = i && STAGES[i].from + 2; S.run = { ...S.run, start: today() - f, floor: f, beat: ring.filter(b => b[0] <= f).length }; S.total = S.peak = S.best = Math.max(S.peak, f); S.picks = []; Snd.play('sky', i * 2); go('home'); if (game.dataset.at === 'home') wipe(() => show('home')); }
async function buy(id) {
  const p = priceOf(id), it = ITEMS[id]; if (S.coins < p || S.own.includes(id)) return Snd.play('no'); S.buys = { day: today(), ids: [...(S.buys.day === today() ? S.buys.ids : []), id] }; S.coins -= p; S.own.push(id); S.wear = { ...S.wear, [it.slot]: id }; tryOn = null; save(); render();
  await card(`${RAYS}<div class="card"><canvas class="fella"></canvas><h2>${it.name}!</h2><p class="sub">${perkText(it)}, starting now.</p><button class="btn big gold" data-v="ok" data-esc>Looking good</button></div>`, 'wear', q => { alive(q.querySelector('.fella'), CHEER, 260); Snd.play('buy'); setTimeout(() => Snd.play('boon'), 240); party.burst(90, { y: .35 }); }); shut(); scene.do('cheer', 1.2); render();
}
async function play(id) {
  if (busy) return; busy = true; const paid = ticketsLeft() > 0; if (paid) { S.play = { ...S.play, day: today(), used: (S.play.day === today() ? S.play.used : 0) + 1 }; save(); }
  const sc = await playGame(id); busy = false; if (sc == null) { if (paid) { S.play.used--; save(); } return render(); }
  const old = S.play.best[id] || 0, best = sc > old && sc > 0, base = Math.min(XP_CAP, GAMES[id].xp(sc)) + (best && old ? 15 : 0), xp = paid && sc > 0 ? Math.round(base * (1 + power().xp / 100)) : 0, l = xp ? gainXp(xp) : null; if (best) S.play.best = { ...S.play.best, [id]: sc }; save(); const t = ticketsLeft(), now = levelOf(S.xp);
  const v = await card(`${xp ? RAYS : ''}<div class="card"><canvas class="fella"></canvas><h2>${best ? 'New best!' : sc ? 'Nice run!' : 'Unlucky!'}</h2><p class="sub">${GAMES[id].name}: ${sc.toLocaleString()}${id === 'dash' ? ' m' : ''}${best || !old ? '' : `. Best is ${old.toLocaleString()}`}</p>${xp ? `<ul class="loot"><li>${img('xp', 44)}<span id="lx">+0</span><small>XP</small></li></ul>` : `<p class="sub">${paid ? 'No XP this time.' : 'Out of tickets, so no XP. Fresh ones at midnight.'}</p>`}<div class="gauge"><p><span>Level ${now.L}</span><span>${now.into} / ${now.need} XP</span></p><div class="meter"><i></i></div></div><div class="step"><button class="btn dull" data-v="" data-esc style="min-width:0">Done</button><button class="btn gold" data-v="again" style="min-width:0">Again${t ? ` (${plural(t, 'ticket')})` : ''}</button></div></div>`, best ? 'lvl' : 'win', p => { alive(p.querySelector('.fella'), sc ? CHEER : [{ mood: 'sad' }, { mood: 'sad', bob: 1 }]); Snd.play(best ? 'level' : 'clear'); if (sc) party.burst(best ? 100 : 40, { y: .3 }); setTimeout(() => { const i = p.querySelector('.gauge i'); if (i) i.style.width = now.into / now.need * 100 + '%'; }, 300); if (xp) count(p.querySelector('#lx'), xp); });
  if (l && l.to.L > l.from.L) await levelCard(l); shut(); render(); if (v === 'again') play(id);
}
async function fight() {
  if (busy) return; busy = true; const r = await fightCraving(); busy = false; if (!r) return render();
  const d = today(), c = S.crav, k = c.day === d ? c.c : 0, paid = k < 3, xp = paid ? Math.round(40 * (1 + power().fight) * (1 + power().xp / 100)) : 0; S.crav = { n: c.n + 1, day: d, c: k + 1 }; const l = xp ? gainXp(xp) : null; if (paid) S.coins += 5; save();
  const v = await card(`${RAYS}<div class="card"><canvas class="fella"></canvas><h2>Craving beaten!</h2><p class="sub">${esc(r.foe.name)} lasted ${plural(r.breaths, 'breath')}. That's ${plural(S.crav.n, 'craving')} you've seen off.</p>${paid ? `<ul class="loot"><li>${img('xp', 44)}<span id="lx">+0</span><small>XP</small></li><li class="c">${img('coin', 44)}<span id="lc">+0</span></li></ul>` : ''}<div class="step"><button class="btn dull" style="min-width:0" data-v="more">Still there</button><button class="btn gold" style="min-width:0" data-v="ok" data-esc>I'm good</button></div></div>`, 'win', async p => { alive(p.querySelector('.fella'), CHEER); Snd.play('clear'); party.burst(90, { y: .3 }); if (paid) { await count(p.querySelector('#lx'), xp); await count(p.querySelector('#lc'), 5, 300, 6); } });
  if (l && l.to.L > l.from.L) await levelCard(l); shut(); render(); if (v === 'more') { const w = await card(`<div class="card"><h2>That one's stubborn</h2><p>Another round is fine, there's no limit. It can also help to change something: stand up, get cold water, go outside, text someone.</p><div class="step"><button class="btn blue" data-v="person">Talk to a person</button><button class="btn" data-v="again" data-esc>Another round</button></div></div>`, 'quiet'); shut(); w === 'person' ? help() : fight(); } else scene.do('cheer', 1.2);
}

/* ---------- slips, help, health ---------- */
const subName = () => S.subs.map(id => ROADS[id].name).join(', ') || 'Not set';
/* the pick list, and a small row of skies under it that shows what the choice does to the tower */
const pickList = () => `<div class="subs" role="group" aria-label="What you're quitting">${Object.entries(ROADS).map(([id, r]) => `<button type="button" data-sub="${id}" style="--k:${r.c}"><i>${gemOf(id, 26)}</i><span>${r.name}</span><small>${r.first || 'Withdrawal'}<b>${r.from[1] - 1} days</b></small></button>`).join('')}</div>`;
const skyRow = () => `<div class="skies"><p></p><ol>${STAGES.map(s => `<li><canvas width="96" height="84"></canvas><span class="sr">${s.name}: day </span><b></b></li>`).join('')}</ol></div>`;
/* bring both to life inside a box. cb hears the list now and after every tap */
function picker(box, list, cb) {
  const rows = box.querySelector('.subs'), bar = box.querySelector('.skies'), show = () => {
    for (const b of rows.children) b.setAttribute('aria-pressed', list.includes(b.dataset.sub));
    slowest(list).forEach((d, i) => { const b = bar.querySelectorAll('b')[i], t = year(d) ? year(d) + ' yr' : (d || 1).toLocaleString(); if (b.textContent && b.textContent !== t) { b.classList.remove('new'); void b.offsetWidth; b.classList.add('new'); } b.textContent = t; });
    bar.querySelector('p').textContent = list.length > 1 ? 'The slowest one sets each sky' : 'The day each sky starts'; cb(list);
  };
  inTurns(bar.querySelectorAll('canvas'), c => { const i = [...bar.querySelectorAll('canvas')].indexOf(c); c.getContext('2d').drawImage(vista(i, 96, 84, .2, [0, 40, 236, 30, 70, 30, 236][i]), 0, 0); });
  rows.onclick = e => { const b = e.target.closest('[data-sub]'); if (!b) return; list = flip(list, b.dataset.sub); Snd.play(list.includes(b.dataset.sub) ? 'ok' : 'tap'); show(); }; show();
}
async function help() {
  await card(`<div class="card"><h2>Talk to a person</h2><ul class="list"><li><span><b>Emergency</b><br>Overdose, a seizure, or someone who won't wake up: call 911, 999, 112 or your local number.</span></li><li><span><b>SAMHSA helpline (US)</b><br><a href="tel:18006624357">1-800-662-4357</a>. Free, private, all day and night. Treatment and support near you.</span></li><li><span><b>988 Lifeline (US)</b><br>Call or text <a href="tel:988">988</a> for any crisis, including substance use.</span></li><li><span><b>Quitting smoking or vaping (US)</b><br><a href="tel:18007848669">1-800-784-8669</a></span></li><li><span><b>Everywhere else</b><br><a href="https://findahelpline.com" target="_blank" rel="noopener">findahelpline.com</a> lists free lines by country.</span></li></ul>${notes(S?.subs || [])}<button class="btn big blue" data-v="ok" data-esc>Back to the tower</button></div>`, 'quiet'); shut();
}
async function slip() {
  if (busy || S.run.start > today()) return; busy = true; const t = today(); scene.do('sad', 2);
  const v = await card(`<div class="card"><h2>It happens</h2><p>Slips are part of quitting for a lot of people. This run ends, and the next one starts with everything you've earned.</p>${S.subs.length > 1 ? "<p>One run covers everything you're quitting, so a slip on any of them starts a new one.</p>" : ''}${S.subs.some(k => /nicotine|opioids|benzos/.test(k)) ? '<p class="dim">Medicine you were prescribed, or patches and gum, is not a slip.</p>' : ''}<label>When was it?<input type="date" id="when" value="${dstr(t)}" min="${dstr(S.run.start)}" max="${dstr(t)}"></label><div class="step"><button class="btn dull" data-v="" data-esc>Never mind</button><button class="btn" data-v="end">End run ${S.run.n}</button></div></div>`, 'quiet', p => { p.querySelector('#when').onchange = e => slipDay = dparse(e.target.value); slipDay = t; });
  if (!v) { busy = false; return shut(); }
  const before = JSON.stringify(S), r = endRun(Number.isFinite(slipDay) ? slipDay : t); save(); Snd.play('rest'); const c = r.credit;
  const w = await card(`<div class="card"><h2>Run ${r.rec.n}: ${plural(r.rec.floors, 'floor')}</h2>${c ? `<p>The ${plural(c.n, 'day')} before it still count: +${(c.xp + c.bossXp).toLocaleString()} XP and +${(c.coins + c.bossCoins).toLocaleString()} coins.</p>` : ''}<p>You keep all of this:</p><ul class="keep"><li>${img('xp', 28)}Level ${levelOf(S.xp).L}</li><li>${img('coin', 28)}${plural(S.coins, 'coin')}</li><li>${img('shop', 28)}${plural(S.own.length, 'power-up')}</li><li>${img('outfits', 28)}Every outfit</li><li>${img('tick', 28)}${plural(S.total, 'clean day')} in all</li></ul>${S.subs.includes('opioids') ? notes(['opioids']) : ''}<p>Run ${S.run.n} starts ${S.run.start > t ? 'tomorrow' : S.run.start === t ? 'today' : dshow(S.run.start)}.</p><div class="step"><button class="btn dull" data-v="undo">Undo, that was a mistake</button><button class="btn gold" data-v="ok" data-esc>Start run ${S.run.n}</button></div><button class="link" data-v="help">I want to talk to someone</button></div>`, 'quiet');
  if (w === 'undo') { const rev = S.rev; S = JSON.parse(before); S.rev = rev; save(); } busy = false; shut(); go('home', true); scene.do(w === 'undo' ? 'hop' : 'wave', 1.6); if (w === 'help') help();
}
let slipDay = 0;
async function edit() {
  let subs = S.subs; const f = await card(`<div class="card"><h2>What you're quitting</h2><p>Pick as many as you like. Your floors, coins and level stay as they are.</p>${pickList()}${skyRow()}<div class="notes"></div>${costField()}<div class="step"><button class="btn dull" data-v="" data-esc>Cancel</button><button class="btn gold" data-v="ok">Save</button></div></div>`, 'quiet', p => picker(p, subs, l => { subs = l; p.querySelector('[data-v=ok]').disabled = !l.length; p.querySelector('.notes').innerHTML = notes(l); }));
  if (f) { const v = q => popin.querySelector(q).value; Object.assign(S, { subs, cost: +v('#cost') || 0, cur: v('#cur') }); setRoad(subs); save(); } shut(); render();
}
async function wipeSave() { const v = await card(`<div class="card"><h2>Delete your save?</h2><p>${plural(S.total, 'clean day')}, level ${levelOf(S.xp).L} and ${plural(S.own.length, 'power-up')} will be gone for good.</p><div class="step"><button class="btn dull" data-v="" data-esc>Keep it</button><button class="btn" data-v="yes">Delete it</button></div></div>`, 'quiet'); shut(); if (!v) return; const rev = S.rev; S = { ...fresh(), rev, empty: true }; save(); begin(); }

/* ---------- the title, then the first run: body, clothes, look, what you're quitting, run ---------- */
let D = null; // the character being made
const CURS = ['$', '£', '€', '¥', '₹', 'R$', 'kr', 'zł', 'R'];
const costField = () => `<label>What did it cost you a day? (optional)<span class="money"><select id="cur" aria-label="Currency">${CURS.map(c => `<option${(D || S).cur === c ? ' selected' : ''}>${c}</option>`).join('')}</select><input id="cost" type="number" inputmode="decimal" min="0" step="any" placeholder="0" value="${(D || S).cost || ''}"></span></label>`;
function begin(d) { D = { ...fresh(), step: 1, day: dstr(today()), ...d }; game.dataset.at = 'intro'; S = null; busy = false; scene.settle(); intro.classList.toggle('test', demo); $('#home').hidden = win.hidden = $('#hud').hidden = $('#dock').hidden = $('#demo').hidden = true; intro.hidden = false; scene.layout(); make(); }
const DL = (o = {}) => ({ g: D.g, skin: D.skin, hair: D.hair, style: D.style, outfit: D.outfit, wear: {}, ...o });
const HE = { g: 'm', skin: SKINS[1], hair: DYES[1], style: 'tuft', outfit: 'tee_m', wear: {} }, SHE = { g: 'f', skin: SKINS[2], hair: DYES[2], style: 'pony', outfit: 'tee_f', wear: {} };
function make() {
  const st = D.step; intro.scrollTop = 0; intro.dataset.step = st;
  if (st === 0) {
    const s = held, f = s.run.floor;
    intro.innerHTML = `<div><h1 class="logo">A Tall<br>Tower</h1><canvas class="fella"></canvas><p class="lead"><b>${esc(s.name || 'Your fella')}</b>, level ${levelOf(s.xp).L}<br>${f ? 'Floor ' + f.toLocaleString() : 'Ground floor'}, ${STAGES[stageAt(f)].name}</p><div class="menu"><button class="btn big gold" data-on>Continue</button><button class="btn big teal" data-trial>Fresh test save<small>From the first screen. Your own save is safe.</small></button></div></div>`;
    alive(intro.querySelector('.fella'), IDLE, 520, { g: s.g, skin: s.skin, hair: s.hair, style: s.style, outfit: s.outfit, wear: s.wear }, { w: 90, h: 172, tall: innerWidth >= 560 && innerHeight <= 690 ? .6 : .34 });
  } else if (st === 1) {
    intro.innerHTML = `<div><h1 class="logo">A Tall<br>Tower</h1><p class="lead">One clean day climbs one floor.</p><h2>Choose your fella</h2><div class="duo"><button class="pickme" data-g="m"><canvas></canvas>Male</button><button class="pickme" data-g="f"><canvas></canvas>Female</button></div>${PREVIEW ? '' : demo ? `<button class="link" data-leave>${kept ? 'Back to my own save' : 'Leave the test save'}</button>` : '<button class="link" data-trial>Try it in a test save first</button>'}</div>`;
    intro.querySelectorAll('.pickme canvas').forEach((c, i) => alive(c, IDLE, 560, i ? SHE : HE, { w: 72, h: 164, tall: .4 }));
  } else if (st === 2) {
    const rows = [['m', 'Male', 'Hoodies, armour, a tuxedo', ['hoodie', 'knight', 'tux']], ['f', 'Female', 'Dresses, plate, a biker jacket', ['polka', 'valkyrie', 'biker']], ['b', 'Both', 'Everything goes in rotation', ['wizard', 'witch', 'astro']]];
    intro.innerHTML = `<div><h2>Which clothes go in rotation?</h2><p class="lead">This sets what the stores stock. You can switch it whenever you like.</p><div class="trio">${rows.map(([v, t, d]) => `<button data-pool="${v}"><span>${t}<small>${d}</small></span><span><canvas width="72" height="154"></canvas><canvas width="72" height="154"></canvas><canvas width="72" height="154"></canvas></span></button>`).join('')}</div><button class="btn sm dull" data-step="1">Back</button></div>`;
    intro.querySelectorAll('.trio button').forEach((b, r) => b.querySelectorAll('canvas').forEach((c, i) => c.getContext('2d').drawImage(frame({}, DL({ outfit: rows[r][3][i] })), 36 - CX, 154 - GH + 2)));
  } else if (st === 3) {
    intro.innerHTML = `<div><h2>Make them yours</h2><canvas class="fella"></canvas><div class="panel"><label>Name<input id="nm" maxlength="14" autocomplete="off" placeholder="Pip" value="${esc(D.name)}"></label><div class="field">Skin<div class="sw">${SKINS.map((c, i) => `<button data-skin="${c}" style="--k:${c}" aria-pressed="${D.skin === c}" aria-label="Skin ${i + 1}"></button>`).join('')}</div></div><div class="field"><div class="row"><button class="btn sm dull" data-style="-1" aria-label="Previous hair style">Back</button><span style="text-align:center">Hair: ${HAIR[D.style].name}</span><button class="btn sm dull" data-style="1" aria-label="Next hair style">Next</button></div><div class="sw" style="margin-top:12px">${DYES.map((c, i) => `<button data-dye="${c}" style="--k:${c}" aria-pressed="${D.hair === c}" aria-label="Hair colour ${i + 1}"></button>`).join('')}</div></div></div><div class="step"><button class="btn dull" data-step="2">Back</button><button class="btn gold" data-step="4">Next</button></div></div>`;
    alive(intro.querySelector('.fella'), IDLE, 520, DL(), { w: 76, h: 168, tall: .3 }); intro.querySelector('#nm').oninput = e => D.name = e.target.value;
  } else if (st === 4) {
    intro.innerHTML = `<div><h2>What are you quitting?</h2><p class="lead">Pick as many as you like. Each one changes the tower.</p>${pickList()}<div class="foot">${skyRow()}<div class="step"><button class="btn dull" data-step="3">Back</button><button class="btn gold" data-step="5"></button></div></div></div>`;
    const next = intro.querySelector('[data-step="5"]'); picker(intro, D.subs, l => { D.subs = l; next.disabled = !l.length; next.textContent = l.length ? 'Next' : 'Pick at least one'; });
  } else {
    const n = D.subs.length; intro.innerHTML = `<form><h2>Set up your run</h2><p class="lead">Every clean day, ${esc(D.name.trim() || 'Pip')} climbs one floor of the tower.</p><div class="notes">${notes(D.subs)}</div><div class="panel"><label>First clean day${n > 1 ? ', without any of them' : ''}<input id="d1" type="date" max="${dstr(today())}" value="${D.day}"></label><p class="dim" id="dn" style="margin-top:-8px"></p>${costField()}</div><div class="step"><button class="btn dull" type="button" data-step="4">Back</button><button class="btn gold">Start the climb</button></div></form>`;
    const f = intro.querySelector('form'), sync = () => { D.day = $('#d1').value; D.cost = +$('#cost').value || 0; D.cur = $('#cur').value; const n = today() - dparse(D.day) + 1; $('#dn').textContent = !(n >= 1) ? 'Pick today or an earlier date.' : n > 1 ? `That's ${n.toLocaleString()} days already. You'll be paid for all of them.` : 'Already a few days in? Set the date back and every day counts.'; return n >= 1 && n < 36500; }; f.oninput = sync; sync();
    f.onsubmit = e => { e.preventDefault(); if (!sync()) return Snd.play('no'); const { step, day, set, ...rest } = D; S = { ...rest, rev: Save.last ? JSON.parse(Save.last).rev : 0, name: D.name.trim() || 'Pip', run: { n: 1, start: dparse(D.day), floor: 0, boons: [], beat: 0 } }; D = null; setRoad(S.subs); save(); Snd.play('clear'); film(); };
  }
}
intro.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b || !D) return; const d = b.dataset;
  if (d.g) { const o = d.g === 'm' ? HE : SHE; if (D.g !== d.g || !D.set) Object.assign(D, { g: o.g, skin: o.skin, hair: o.hair, style: o.style, outfit: o.outfit, set: 1 }); D.step = 2; Snd.play('ok'); make(); }
  else if (d.pool) { D.pool = d.pool; if (d.pool !== 'b') D.outfit = d.pool === 'm' ? 'tee_m' : 'tee_f'; else D.outfit = D.g === 'm' ? 'tee_m' : 'tee_f'; D.step = 3; Snd.play('ok'); make(); }
  else if (d.step) { D.step = +d.step; Snd.play('tap'); make(); } else if (d.skin) { D.skin = d.skin; redo(); } else if (d.dye) { D.hair = d.dye; redo(); } else if (d.style) { const l = HAIR_FOR[D.g]; D.style = l[(l.indexOf(D.style) + +d.style + l.length) % l.length]; redo(); } else if ('on' in d) { Snd.play('ok'); carry(held); } else if ('trial' in d) { Snd.play('ok'); tryOut(); } else if ('leave' in d) { Snd.play('tap'); leaveTest(); }
});
const redo = () => { const y = intro.scrollTop; Snd.play('tap'); make(); intro.scrollTop = y; };

/* the opening: the road, the look up, the walk to the door. Then the screen fills in around him */
let reel = null; // set while it runs. Calling it ends the opening at once
function film(again) {
  if (busy || reel) return; busy = true; clearInterval(typing); let leaving = false;
  const off = () => { reel = null; busy = false; Opening.stop(); scene.stroll = null; $('#cine').hidden = true; game.classList.remove('cine'); }, reveal = () => { if (!reel) return; off(); scene.settle(); render(); mood(); scene.do('wave', 1.8); setTimeout(() => { if (document.activeElement === document.body) $('#go').focus({ preventScroll: true }); }, 300); };
  const home = then => { if (leaving) return; leaving = true; wipe(() => { if (!reel) return; Opening.stop(); try { show('home'); then(); } catch (e) { reveal(); throw e; } }); }, done = () => again && S.run.floor ? wipe(reveal) : reveal(); reel = off;
  $('#skip').onclick = () => { if (Opening.on) home(reveal); else if (scene.stroll && !scene.stroll.over) { scene.stroll.over = true; done(); } };
  const roll = () => { if (!reel) return; intro.hidden = win.hidden = true; Opening.play(today() - S.run.start + 1, () => home(calm ? reveal : () => scene.arrive(done))); scene.layout(); }; again ? wipe(roll) : roll();
}
addEventListener('keydown', e => { if (e.key === 'Escape' && !$('#cine').hidden) $('#skip').click(); });

/* ---------- test saves: always from the first screen, with days you can skip. Nothing is written anywhere ---------- */
let kept = null; // the player's own save, put aside while a test save is on
function tryOut() { if (!demo) kept = S || held; S = held = null; demo = true; skew = 0; begin(); }
function leaveTest() { demo = false; skew = 0; S = null; held = kept; kept = null; try { location.hash = 'home'; } catch { } title(); }
/* the first thing on screen: carry on, or see the beginning again */
function title() { if (held) { setRoad(held.subs); begin({ step: 0 }); } else PREVIEW ? tryOut() : begin(); }

/* ---------- input ---------- */
document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b || b.disabled || !S || intro.contains(b) || pop.contains(b) || cab.contains(b)) return; const d = b.dataset;
  if (d.go) nav(d.go);
  else if (b.id === 'go') d.do === 'claim' ? claim() : nav('arcade'); else if (b.id === 'face') nav('log'); else if (b.id === 'fight' || 'fight' in d) fight(); else if (b.id === 'oops' || 'slip' in d) slip();
  else if (b.id === 'snd') { S.snd = !S.snd; Snd.on = S.snd; Snd.play('ok'); save(); hud(); }
  else if (b.id === 'pet') { scene.do('hop', .5); Snd.play('pet'); Snd.buzz(10); say(any(SAY.pet)); for (let i = 0; i < 3; i++) scene.hearts.push({ x: scene.cx - 20 + i * 20, y: scene.fy - 146 - i % 2 * 8, l: .8 + i * .16, img: iconCv('heart') }); }
  else if (d.boon) toast(`${img(BOONS[d.boon].icon, 28)}<span><b>${BOONS[d.boon].name}</b>: ${BOONS[d.boon].text}</span>`);
  else if (d.item) { const it = ITEMS[d.item]; picked = d.item; tryOn = { [it.slot]: d.item }; Snd.play('tap'); scene.do('hop', .4); render(); refocus(`[data-item="${d.item}"]`); }
  else if (d.buy) buy(d.buy); else if (d.wear) { const s = ITEMS[d.wear].slot, w = { ...S.wear }; if (w[s] === d.wear) delete w[s]; else w[s] = d.wear; S.wear = w; tryOn = null; Snd.play('ok'); save(); render(); }
  else if (d.fit) { picked = d.fit; tryOn = outfitOpen(OUTFITS[d.fit]) ? { outfit: d.fit } : null; Snd.play(tryOn ? 'tap' : 'move'); if (tryOn) scene.do('hop', .4); render(); refocus(`[data-fit="${d.fit}"]`); }
  else if (d.dress) { S.outfit = d.dress; S.shuffle = false; tryOn = null; Snd.play('boon'); scene.do('cheer', 1); save(); render(); }
  else if (d.tab) { fitTab = d.tab; picked = tryOn = null; Snd.play('tap'); wb.scrollTop = 0; render(); refocus(`[data-tab="${d.tab}"]`); }
  else if (d.pool) { S.pool = d.pool; picked = tryOn = null; Snd.play('tap'); save(); render(); refocus(`[data-pool="${d.pool}"]`); }
  else if ('shuffle' in d) { S.shuffle = !S.shuffle; S.shufDay = 0; shuffle(); Snd.play('tap'); save(); render(); refocus('[data-shuffle]'); }
  else if (d.body) { S.g = d.body; Snd.play('ok'); save(); render(); refocus(`[data-body="${d.body}"]`); } else if (d.skin) { S.skin = d.skin; Snd.play('tap'); save(); render(); refocus(`[data-skin="${d.skin}"]`); } else if (d.dye) { S.hair = d.dye; Snd.play('tap'); save(); render(); refocus(`[data-dye="${d.dye}"]`); }
  else if (d.style) { const l = HAIR_FOR[S.g]; S.style = l[(l.indexOf(S.style) + +d.style + l.length) % l.length]; Snd.play('tap'); save(); render(); refocus(`[data-style="${d.style}"]`); }
  else if (d.play) play(d.play); else if ('help' in d) help(); else if ('edit' in d) edit(); else if ('trial' in d) tryOut(); else if ('reset' in d) wipeSave(); else if ('map' in d || b.id === 'map') towerMap(); else if ('film' in d) film(1);
  else if (d.demo) { if (d.demo === 'exit') leaveTest(); else if (d.demo === 'coins') { S.coins += 500; Snd.play('coin'); render(); } else { skew += +d.demo; Snd.play('ok'); shuffle(); game.dataset.at === 'home' ? go('home', true) : render(); } }
});
const refocus = s => win.querySelector(s)?.focus({ preventScroll: true });
wb.addEventListener('input', e => { if (e.target.id === 'rename') { S.name = e.target.value.trim() || 'Pip'; save(); } });
function shuffle() { if (!S?.shuffle || S.shufDay === today()) return; const l = Object.values(OUTFITS).filter(o => outfitOpen(o) && inPool(o)); S.shufDay = today(); S.outfit = l[Math.floor(hash(today(), 7) * l.length)].id; save(); }
addEventListener('hashchange', () => { const at = location.hash.slice(1) || 'home'; if (S && at !== heading && !scene.trip && !reel) go(at); });
addEventListener('resize', () => S ? render() : scene.layout()); document.fonts?.ready.then(() => S ? render() : scene.layout());
let lastDay = dnum(); setInterval(() => { if (!S || document.hidden || pop.open || !cab.hidden) return; if (dnum() !== lastDay) { lastDay = dnum(); shuffle(); render(); if (game.dataset.at === 'home') mood(); } else if (game.dataset.at === 'home') home(); }, 15000);
document.addEventListener('visibilitychange', () => { if (!document.hidden && S && !pop.open && cab.hidden) { shuffle(); render(); } });

/* ---------- boot ---------- */
/* a save from an older version gets whatever it is missing */
const tidy = s => { const f = fresh(), t = { ...f, ...s, run: { ...f.run, ...s.run }, crav: { ...f.crav, ...s.crav }, play: { ...f.play, ...s.play }, buys: { ...f.buys, ...s.buys } }; t.subs = (s.subs || [s.sub]).filter(id => ROADS[id]); delete t.sub; if (!OUTFITS[t.outfit]) t.outfit = 'tee_' + t.g; if (!HAIR[t.style]) t.style = 'tuft'; return t; };
const carry = (s, hot) => { S = s; held = D = null; setRoad(S.subs); start(hot); };
let prepared = false;
function prep() { if (prepared) return; prepared = true; const q = Object.keys(ITEMS), f = () => { if (document.hidden || pop.open || !cab.hidden) return setTimeout(f, 900); const id = q.shift(); if (id) { itemImg(id); setTimeout(f, 50); } }; setTimeout(f, 1500); }
function start(hot) { reel?.(); prep(); shuffle(); go(hot?.at || location.hash.slice(1) || 'home', true); if (S.picks.length && !busy) { busy = true; picks().finally(() => { busy = false; shut(); render(); }); } }
function boot(hot) {
  requestAnimationFrame(tick); if (PREVIEW) { $('#demo [data-demo=exit]').textContent = 'Restart'; return tryOut(); }
  const mine = Save.local(), back = hot?.at === 'home' || WINS[hot?.at]; // back: the page only reloaded for an update, so nobody needs the title again
  if (mine?.run && !mine.empty) { const s = tidy(mine); Save.last = JSON.stringify(s); if (back) carry(s, hot); else { held = s; title(); } } else if (hot?.D?.step) begin(hot.D);
  else { intro.hidden = false; game.dataset.at = 'intro'; $('#home').hidden = $('#hud').hidden = $('#dock').hidden = true; intro.innerHTML = '<div><h1 class="logo">A Tall<br>Tower</h1><p class="lead">Loading your save</p></div>'; scene.layout(); }
  Save.open(c => {
    if (c === 'slow') { if (!S && !D) { begin(); toast("Can't reach your saved game yet. If you have one, it will load when it's back."); } return; }
    const own = demo ? kept : S || held, newer = c?.run && (!own || c.cid !== own.cid && !c.empty || c.rev > own.rev);
    if (newer && !c.empty) { const s = tidy(c); Save.keep(s); if (demo) kept = s; else if (S || back) carry(s, hot); else { held = s; title(); } }
    else if (newer && own) { Save.keep(c); if (demo) kept = null; else { held = null; begin(); } } // deleted on another device
    else if (own) { if (!c || c.rev < own.rev) Save.push(); } else { if (c?.empty) Save.keep(c); if (!D) begin(); } // a new save counts on from the deleted one
  });
}
{ const h = self.claude?.hot; h?.snapshot?.(() => demo ? {} : { at: game.dataset.at, D }); h?.ready ? h.ready(boot) : boot(h?.data || {}); }
