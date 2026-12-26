'use strict';
/* rules.js: what a day is worth, what a slip costs, and where the save lives */

/* ---------- days are whole numbers in the player's own time zone ---------- */
const DAY = 864e5; let skew = 0; // skew only moves in a test save
const dnum = (d = new Date()) => Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / DAY) + skew;
const dstr = n => new Date(n * DAY).toISOString().slice(0, 10);
const dparse = s => { const [y, m, d] = String(s).split('-').map(Number); return y > 1900 && m && d ? Math.floor(Date.UTC(y, m - 1, d) / DAY) : NaN; };
const dshow = n => new Date(n * DAY).toLocaleDateString(undefined, { timeZone: 'UTC', day: 'numeric', month: 'short', year: 'numeric' });
const dow = n => new Date(n * DAY).getUTCDay();
const toMidnight = () => { const n = new Date(); return new Date(n.getFullYear(), n.getMonth(), n.getDate() + 1) - n; };
const plural = (n, w) => `${n.toLocaleString()} ${w}${n === 1 ? '' : 's'}`;

/* ---------- boons: picked after a boss, gone when the run ends ---------- */
const BOONS = {
  clear: { name: 'Clear head', text: '+20% XP from every floor', icon: 'xp', on: p => p.xp += 20 },
  pockets: { name: 'Deep pockets', text: '+30% coins from every floor', icon: 'bag', on: p => p.coin += 30 },
  lucky: { name: 'Lucky streak', text: '+8% chance of a critical floor', icon: 'clover', on: p => p.crit += 8 },
  hitter: { name: 'Heavy hitter', text: 'Critical floors pay one more multiple', icon: 'hammer', on: p => p.critx += 1 },
  hunter: { name: 'Boss hunter', text: '+50% boss loot', icon: 'skull', on: p => p.boss += 50 },
  breath: { name: 'Second wind', text: 'Breaths hit cravings 30% harder', icon: 'wind', on: p => p.hit += 30 },
  compound: { name: 'Compound interest', text: '+2 coins a floor for every boss beaten this run', icon: 'stack', on: p => p.comp += 2 },
  early: { name: 'Early riser', text: '+40 XP from every floor', icon: 'sun', on: p => p.fxp += 40 },
  twin: { name: 'Second helping', text: '15% chance a floor pays twice', icon: 'twin', on: p => p.twin += 15 },
  weekend: { name: 'Weekend warrior', text: 'Double coins on Saturdays and Sundays', icon: 'ball', on: p => p.wknd += 1 },
  thick: { name: 'Thick skin', text: 'Craving fights pay double XP', icon: 'shield', on: p => p.fight += 1 },
  round: { name: 'Round numbers', text: '+50 coins on every 5th floor', icon: 'gem', on: p => p.five += 50 },
  ticket: { name: 'Extra tickets', text: '+2 XP tickets a day in the arcade', icon: 'ticket', on: p => p.tix += 2 }
};
const PERK = { xp: v => `+${v}% XP`, coin: v => `+${v}% coins`, crit: v => `+${v}% critical chance`, boss: v => `+${v}% boss loot`, hit: v => `Breaths hit cravings ${v}% harder`, flat: v => `+${plural(v, 'coin')} every floor` };
const perkText = it => Object.entries(it.perk).map(([k, v]) => PERK[k](v)).join(', ');

/* ---------- the save ---------- */
const fresh = () => ({
  v: 1, cid: Math.random().toString(36).slice(2, 10), rev: 0, at: 0, name: '', subs: [], cost: 0, cur: '$',
  g: 'm', pool: 'b', shuffle: false, shufDay: 0, skin: SKINS[1], hair: DYES[1], style: 'tuft', outfit: 'tee_m', wear: {}, own: [],
  xp: 0, coins: 0, total: 0, peak: 0, best: 0, run: { n: 1, start: dnum(), floor: 0, boons: [], beat: 0 }, picks: [], past: [],
  crav: { n: 0, day: 0, c: 0 }, play: { day: 0, used: 0, best: {} }, buys: { day: 0, ids: [] }, snd: true
});
let S = null, held = null, demo = false; // the save being played, one waiting on the title screen, and whether S is a test save that is never written

const need = L => 150 + 50 * (L - 1);
function levelOf(xp) { let L = 1; while (xp >= need(L)) { xp -= need(L); L++; } return { L, into: xp, need: need(L) }; }
const TITLES = [[1, 'Rookie'], [3, 'Scrapper'], [6, 'Climber'], [10, 'Delver'], [15, 'Ranger'], [20, 'Knight'], [27, 'Captain'], [35, 'Champion'], [45, 'Hero'], [55, 'Legend'], [70, 'Myth']];
const titleOf = L => TITLES.filter(t => t[0] <= L).pop()[1];

function power() {
  const p = { xp: 0, coin: 0, crit: 10, critx: 2, boss: 0, hit: 0, flat: 0, fxp: 0, comp: 0, twin: 0, wknd: 0, fight: 0, five: 0, tix: 0 };
  for (const id of S.own) for (const k in ITEMS[id]?.perk) p[k] += ITEMS[id].perk[k];
  for (const b of S.run.boons) BOONS[b]?.on(p);
  return p;
}
const today = () => dnum();
const pending = () => Math.max(0, today() - S.run.start + 1 - S.run.floor);
const inPool = (x, pool = S.pool) => !x.g || pool === 'b' || x.g === pool;
const outfitOpen = o => S.peak >= o.day;
const dailyTickets = () => 5 + power().tix;
const ticketsLeft = () => Math.max(0, dailyTickets() - (S.play.day === today() ? S.play.used : 0));

function pick3() { const k = Object.keys(BOONS), out = []; while (out.length < 3) { const b = k[Math.random() * k.length | 0]; if (!out.includes(b)) out.push(b); } return out; }

/* add XP, paying coins for each level gained */
function gainXp(n) {
  const a = levelOf(S.xp); S.xp += Math.round(n); const b = levelOf(S.xp); let coins = 0;
  for (let L = a.L + 1; L <= b.L; L++) coins += 5 * L;
  S.coins += coins; return { from: a, to: b, coins };
}

/* clear n floors at once; returns everything the popups need */
function climb(n) {
  const P = power(), out = { from: S.run.floor + 1, to: S.run.floor + n, n, xp: 0, coins: 0, crits: 0, twins: 0, bosses: [], bossCoins: 0, bossXp: 0, critx: P.critx }, peak0 = S.peak;
  for (let i = 0; i < n; i++) {
    const f = ++S.run.floor, day = S.run.start + f - 1, boss = bossAt(f), rematch = f <= S.best;
    let xp = 100 + Math.min(f, 60) * 3 + P.fxp, c = 10 + Math.min(20, f >> 1) + P.flat + P.comp * S.run.beat;
    if (P.wknd && (dow(day) === 0 || dow(day) === 6)) c *= 1 + P.wknd;
    if (f % 5 === 0) c += P.five;
    xp *= 1 + P.xp / 100; c *= 1 + P.coin / 100;
    if (Math.random() * 100 < P.crit) { xp *= P.critx; c *= P.critx; out.crits++; }
    if (Math.random() * 100 < P.twin) { xp *= 2; c *= 2; out.twins++; }
    out.xp += Math.round(xp); out.coins += Math.round(c);
    if (boss) { const k = rematch ? .5 : 1; out.bosses.push(f); out.rematch = rematch; out.bossCoins += Math.round(boss[3] * k * (1 + P.boss / 100)); out.bossXp += Math.round((100 + f * 5) * k); S.run.beat++; S.picks.push(pick3()); }
    S.total++; S.best = Math.max(S.best, f);
  }
  S.peak = Math.max(S.peak, S.total); S.coins += out.coins + out.bossCoins;
  out.level = gainXp(out.xp + out.bossXp);
  out.outfits = Object.values(OUTFITS).filter(o => o.day > peak0 && o.day <= S.peak && inPool(o)).map(o => o.id);
  return out;
}

/* a slip ends the run. Coins, level, gear and outfits stay. Days before the slip still count. */
function endRun(day) {
  const r = S.run; if (r.start > today()) return null;
  day = clamp(day, r.start, today()); const clean = day - r.start; let credit = null;
  if (clean > r.floor) credit = climb(clean - r.floor); else { S.total -= r.floor - clean; r.floor = clean; }
  const rec = { n: r.n, start: r.start, floors: clean, bosses: r.beat };
  S.past.push(rec); S.past = S.past.slice(-120); S.best = Math.max(0, ...S.past.map(p => p.floors)); S.picks = [];
  S.run = { n: r.n + 1, start: day + 1, floor: 0, boons: [], beat: 0 };
  return { rec, credit };
}

/* the shop's shelf turns over at midnight: three things you don't own, 30% off. Something bought today keeps its spot */
function deals() {
  const all = Object.values(ITEMS), r = rng(today() * 7 + 3), out = [], now = S.buys.day === today() ? S.buys.ids : [];
  while (all.length && out.length < 3) { const i = all.splice(r() * all.length | 0, 1)[0]; if (inPool(i) && (!S.own.includes(i.id) || now.includes(i.id))) out.push(i.id); }
  return out;
}
const priceOf = (id, shelf = deals()) => shelf.includes(id) ? Math.round(ITEMS[id].price * .7 / 5) * 5 : ITEMS[id].price;

/* ---------- saving: this browser at once, the player's private cloud row when there is one ---------- */
const Save = {
  key: 'one-more-day', /* the game's first name. Changing it would lose the saves kept in browsers */ ref: null, ready: false, busy: false, again: false, where: 'here', last: '',
  local() { try { return JSON.parse(localStorage.getItem(this.key)); } catch { return null; } },
  put() { if (demo || !S) return; S.rev++; S.at = Date.now(); this.keep(S); this.push(); },
  keep(s) { this.last = JSON.stringify(s); try { localStorage.setItem(this.key, this.last); } catch { } },
  async push() {
    if (!this.ref || !this.ready || !this.last) return; if (this.busy) { this.again = true; return; } this.busy = true;
    try { await this.ref.set(JSON.parse(this.last)); this.where = 'cloud'; } catch (e) { if (e?.code === 'unavailable') setTimeout(() => this.push(), 4000 + Math.random() * 3000); else this.where = 'here'; }
    this.busy = false; if (this.again) { this.again = false; this.push(); }
  },
  /* calls back with the cloud save, null when there is none, or 'slow' while it can't be reached */
  async open(cb) {
    if (!self.claude?.use) return cb(null);
    const slow = setTimeout(() => cb('slow'), 10000);
    try {
      const [db, user] = await Promise.all([claude.use('db'), claude.use('user')]), id = db && user && await user.id();
      if (!id) { clearTimeout(slow); return cb(null); }
      this.ref = db.doc(`data/users/${id}/save`);
      this.ref.onSnapshot(s => { if (s.metadata.fromCache || s.metadata.hasPendingWrites) return; clearTimeout(slow); this.ready = true; this.where = 'cloud'; cb(s.exists ? JSON.parse(JSON.stringify(s.data())) : null); }, () => { clearTimeout(slow); this.ref = null; this.where = 'here'; cb(null); });
    } catch { clearTimeout(slow); cb(null); }
  }
};
const save = () => Save.put();
