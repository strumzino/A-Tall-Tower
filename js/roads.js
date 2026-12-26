'use strict';
/* roads.js: what each substance brings to the tower: its own timeline, its own words, its own bosses, its own safety note (note) or good news (tidbit).
   word: what a sentence calls it, where the name on the list would read badly. from: the first day of each of the seven stages in sky.js. first: what its opening stretch is called on the pick list.
   doc, feel and tip: the name of a stage and what it is like. Anything left empty uses the general words in sky.js.
   boss: [floor, name, look, coins], for the borders where no everyday boss stands.
   The days come from published studies where there are any. README.md names them, and says which days are a rule of thumb. */

const ROADS = {
  nicotine: {
    name: 'Smoking or vaping', word: 'nicotine', c: '#ff9d3c', from: [0, 29, 43, 85, 271, 366, 3651], doc: { 1: 'Easier breathing', 2: 'Brain reset', 3: 'Lungs clearing' },
    feel: [
      'Cravings, hunger, bad sleep and a short fuse. It peaks in the first week, and most of it is gone in two to four.',
      'The daily fight is mostly behind you. Blood flow and lungs pick up somewhere in the first 2 to 12 weeks.',
      "The brain's nicotine receptors take about 6 to 12 weeks to settle to a non-smoker's level. Until then a coffee, a break or a bad day can still set off a craving.",
      'Coughing and short breath ease off between the first month and the ninth. Whole days go by without thinking about it.',
      'The one-year mark is close. By then, the risk of heart disease is about half that of someone who still smokes.',
      'In one long study, only 2 to 4 in 100 ex-smokers a year went back between their second year and their sixth.',
      'Past ten years, fewer than 1 in 100 go back in a year, and the risk of lung cancer is about half that of someone who still smokes.'
    ],
    tip: [
      'One craving tends to pass within minutes. Keep your hands busy until it does.', 'The stairs should be getting easier. Handy, in here.', 'Swap the whole routine, not just the cigarette.',
      '"Just one" is the usual way back. Skip that one.', 'Count the money too. The Log does.', 'Someone further down could use a guide. You know the way now.', ''
    ],
    say: ["If we're hungry, that's the nicotine leaving. Snacks are allowed.", "My hands don't know what to do with themselves. Arcade?"],
    boss: [
      [28, 'The Nic Fit', { R: '#d98a3a', eyes: 2, horn: 'spike', arms: 2, teeth: 6, iris: '#7a3a1e' }, 470],
      [42, 'Coffee Break', { R: '#8a5a3c', eyes: 1, sleepy: 1, horn: 'ears', belly: '#e8cfa6', teeth: 2, w: 27 }, 545],
      [84, 'Old Routine', { R: '#6f7f8f', eyes: 2, drip: 1, horn: 'bull', stripes: '#45525f', teeth: 5, w: 27 }, 950],
      [3650, 'Ten Long Years', { R: '#8fd86a', eyes: 3, horn: 'spike', arms: 2, teeth: 8, w: 30, h: 27, grin: 1, belly: '#f0ffd0', spots: '#ffd84a', iris: '#2f7f78' }, 50000]
    ],
    tidbit: 'Patches, gum and lozenges count as clean. Free coaching to quit smoking or vaping in the US: 1-800-QUIT-NOW (1-800-784-8669).',
    src: "a 2007 review of withdrawal studies, brain scans from 2009, the World Health Organization's quitting timeline and a long-running study in Boston"
  },
  alcohol: {
    name: 'Alcohol', c: '#e2574a', from: [0, 8, 31, 91, 221, 366, 1826], doc: { 1: 'First repairs', 3: 'Early remission' },
    feel: [
      'It starts within a day of the last drink. For most people the shakes and sweats pass in two to seven days.',
      'In one study, blood pressure had dropped after a month without alcohol. Brain scans show the fastest repair between the first week and the first month.',
      'Sleep can stay off for months, and flat moods are common. It is a known stretch, not a sign that you are failing.',
      "From three months, researchers call it early remission. After about seven, scans found most of the brain's outer layer back to a typical thickness.",
      'The first birthday, the first holidays, the first awful week without it. By the end of the year you have done them all once.',
      'One to five years is what researchers call sustained remission. The climb is steadier up here.',
      'Past five years, researchers call it stable. The tower keeps going, and so do you.'
    ],
    tip: ['Shaking hard, confused or seeing things is an emergency. Call for help.', '', 'Plan your evenings. The empty ones are the hard ones.', 'Parties can still pull. Bring a plan and a way home.', '', '', ''],
    say: ['Something warm to eat, then the stairs. That is the whole plan.', "Evenings are long now. Good. More time for the arcade."],
    boss: [[220, 'Happy Hour', { R: '#e2574a', eyes: 2, horn: 'stalk', C: '#ffd23f', arms: 2, teeth: 7, w: 28, grin: 1, belly: '#ffd9a0' }, 2100]],
    note: '<b>If you drink heavily every day, talk to a doctor before you stop.</b> Stopping suddenly can cause seizures. Shaking, confusion, seeing things or a seizure is an emergency: call 911 or your local number.',
    src: "medical guides to alcohol withdrawal, scans that followed people for seven months and the remission terms of the US institute on alcohol"
  },
  cannabis: {
    name: 'Cannabis', c: '#b467d8', from: [0, 15, 29, 46, 91, 366, 1826], doc: { 1: 'Brain reset', 2: 'Sleep catches up', 4: 'Early remission' },
    feel: [
      'Grumpy, restless, not hungry, wide awake at 3am. It starts in the first three days, peaks between days 2 and 6 and mostly clears within two weeks.',
      'In scans of daily smokers, the brain receptors that cannabis works on were back to normal after about four weeks.',
      'Sleep is the slow part. Trouble sleeping has been tracked to day 45 and can run longer, and vivid dreams are common.',
      'Your body has done most of its part. What is left is habit: the times, places and people that went with it.',
      'Three months in, doctors start to call it early remission. Boredom is the one to watch from here.',
      'Doctors call this sustained remission. In a big US survey, about 97 in 100 people who had been dependent on cannabis were expected to get past it.', ''
    ],
    tip: ['Eat small, move a bit, keep the same bedtime.', 'If your head feels clearer, that may be why.', 'The dreams calm down. Keep the bedtime.', 'Give those hours something else to do.', '', '', ''],
    say: ['Weird dreams last night. A fish was my landlord.', "3am and wide awake? Same. It passes."],
    boss: [[28, 'Dream Eater', { R: '#5a4a9a', eyes: 3, sleepy: 1, horn: 'ears', spots: '#ffe6a8', teeth: 4, w: 27, h: 24 }, 470]],
    src: 'a 2003 study of cannabis withdrawal, brain scans of daily smokers and studies of sleep after quitting'
  },
  caffeine: {
    name: 'Caffeine', c: '#4fae6a', from: [0, 10, 22, 67, 121, 366, 1826], doc: { 1: 'Headache gone', 2: 'Old habits', 3: 'New habits', 4: 'Settled', 5: 'A year without it', 6: 'Five years without it' },
    feel: [
      'Headache, fog and a short temper. It starts within a day, peaks around day two and is gone in two to nine days.',
      'The headache is over, and mornings start to work without the cup.',
      'The cup was a habit as much as a fix. In one study a new daily habit took the typical person 66 days, and anywhere from 18 to 254.',
      'The new morning runs by itself on most days.', 'You have stopped counting cups. The tower has not stopped counting days.', 'A whole year of mornings, all done without it.', 'Five years. You are properly awake, and it is all you.'
    ],
    tip: ['Water, daylight and an early night.', 'Enjoy the even afternoons.', 'Put something else in that slot.', 'Tired is allowed. Sleep is the fix for it.', 'Meet people for a walk instead. The chat was the good part.', '', ''],
    say: ['My head is a drum. Is yours a drum?', 'Morning. Or something like it.'],
    boss: [
      [9, 'The Headache', { R: '#d0443a', eyes: 2, horn: 'bull', teeth: 5, spots: '#ffd23f', w: 25 }, 170],
      [66, 'Monday Morning', { R: '#93a5b4', eyes: 2, sleepy: 1, arms: 2, horn: 'ears', teeth: 3, stripes: '#5f7080' }, 790]
    ],
    src: 'a 2004 review of caffeine withdrawal and a study of how long habits take'
  },
  cocaine: {
    name: 'Cocaine', c: '#3fb8ff', from: [0, 5, 31, 181, 271, 366, 1826], first: 'Crash', doc: { 0: 'The crash', 2: 'The hidden pull' },
    feel: [
      'No energy, long sleep and a very low mood. The crash can last from about nine hours to four days.',
      'Cravings seem to fade, and that can fool you. Brain recordings show the pull of old reminders is still building.',
      'The stretch to respect. In one study the brain reacted most to reminders of cocaine between one and six months in, even when people did not feel it.',
      'That pull lets go from here. By a year, the same study saw it drop again.', '',
      'Doctors call this sustained remission. In a big US survey, about 99 in 100 people who had been dependent on cocaine were expected to get past it.', ''
    ],
    tip: ['Sleep and eat as much as you need. If the low gets very dark, talk to someone today.', 'Keep away from the people and places that went with it.', 'Low energy and flat moods can run for weeks. They pass.', '', '', '', ''],
    say: ["Sleep as long as you like. The stairs aren't going anywhere.", 'Flat day. We climb flat days too.'],
    boss: [[4, 'The Crash', { R: '#4a5f86', eyes: 2, sleepy: 1, drip: 1, horn: 'bull', teeth: 3, w: 29, h: 20 }, 75]],
    note: '<b>The low after stopping stimulants can get very dark.</b> If you think about hurting yourself, talk to someone right away: call or text 988 in the US, or your local number.',
    src: 'a 1980s study that split cocaine recovery into phases and brain recordings from 2016'
  },
  stimulants: {
    name: 'Meth or other stimulants', word: 'stimulants', c: '#ffd23f', from: [0, 11, 46, 121, 181, 366, 1826],
    feel: [
      'The comedown is worst in the first day or so, and the hard part lasts 7 to 10 days. Expect to sleep and eat a lot.',
      'Cravings start to drop from the second week, though in one study they were still around in week five. Energy and hope come back.',
      'The treatment roadmap made for stimulants calls this the wall: low energy, flat moods, foggy thinking and old cravings.',
      '', "The brain's dopamine system heals slowly. In one small study, scans taken 12 to 17 months in looked better than scans from the first six months.",
      'Getting past the first year is the big one. In one study 61 in 100 people went back during it, and only 14 in 100 in the four years after.', ''
    ],
    tip: ['If the low gets very dark, talk to someone today.', '', '', '', 'If joy comes back slowly, that is the reason. It keeps coming.', '', ''],
    say: ['Eat first, climb after. Good plan.', "Sleep as long as you like. The stairs aren't going anywhere."],
    boss: [[10, 'The Comedown', { R: '#3f7f8f', eyes: 1, drip: 1, horn: 'spike', arms: 1, teeth: 4, w: 28 }, 185]],
    note: '<b>The low after stopping stimulants can get very dark.</b> If you think about hurting yourself, talk to someone right away: call or text 988 in the US, or your local number.',
    src: 'a 2005 study of meth withdrawal, brain scans and the recovery roadmap used in the Matrix treatment programme'
  },
  opioids: {
    name: 'Opioids', c: '#2fa79b', from: [0, 21, 43, 181, 271, 366, 1826], doc: { 1: 'Low tolerance', 2: 'Lingering symptoms' },
    feel: [
      'Like a brutal flu. From heroin and other short-acting ones it lasts 4 to 10 days. From methadone and other long-acting ones, 10 to 20.',
      'The sickness is over. So is your tolerance, which means a dose that used to be normal can now be an overdose.',
      'Low mood, bad sleep and cravings can come and go for months after the sickness ends.', '', '',
      'Doctors call this sustained remission. Medicine taken as prescribed still counts.',
      'A study that followed people for 33 years found that five years clean made going back to heroin much less likely.'
    ],
    tip: ['Medicine helps a lot. Ask a doctor about it.', 'Keep naloxone close, and tell someone where it is.', 'A bad week up here is a wave, not a fall.', '', '', '', ''],
    say: ["It's a flu with a door at the end. We're walking to the door.", 'Blanket on, torch on. One floor.'],
    boss: [
      [20, 'The Long Flu', { R: '#8fb85a', eyes: 2, drip: 1, horn: 'stalk', C: '#ff7fa8', arms: 1, teeth: 3, w: 28 }, 295],
      [42, 'False Summit', { R: '#c9b8a0', eyes: 2, horn: 'spike', teeth: 6, w: 29, h: 24, grin: 1, belly: '#ffd0e0' }, 545]
    ],
    note: '<b>Medicine makes quitting opioids safer and easier.</b> Methadone or buprenorphine, taken as prescribed, counts as clean. Tolerance drops within days, so an old dose can be an overdose. Keep naloxone close.',
    src: "the World Health Organization's withdrawal guide and a study that followed people for 33 years"
  },
  benzos: {
    name: 'Benzos or sleeping pills', word: 'benzos', c: '#8b8cf0', from: [0, 99, 121, 271, 366, 450, 1911], first: 'Taper', doc: { 0: 'The taper', 1: 'After the last dose', 2: 'The waves' },
    feel: [
      'A safe plan often steps the dose down over 8 to 12 weeks, and some take longer. The last dose is often followed by about two rough weeks.',
      'The last dose is behind you, and so is the worst of the rebound.',
      'Sleep can take 6 to 12 months to settle, and worry can come back in waves.',
      'Nights get steadier. Worry keeps easing for about a year after the last dose.',
      'A year on the clock. The last of what lingered is usually on its way out.',
      'About a year since the last dose. Doctors call this sustained remission.', ''
    ],
    tip: ['Go at the pace your doctor set. Every day on the plan is a floor.', 'Enjoy the quiet. Sleep may still take its time.', 'A wave is not a step back. Let it pass.', 'Keep the same bedtime, even after a good night.', '', '', ''],
    say: ['Small steps. Slow is the right speed here.', "We don't rush these stairs. That's the plan, and it's a good one."],
    boss: [
      [98, 'The Last Step', { R: '#7a6fd0', eyes: 3, horn: 'bull', arms: 1, stripes: '#3f3780', teeth: 5, w: 28 }, 1050],
      [449, 'Night Shift', { R: '#3a4f8a', eyes: 2, horn: 'ears', iris: '#ffd23f', teeth: 4, belly: '#8fa6d8', w: 27 }, 5200],
      [1910, 'Five Quiet Years', { R: '#a8d8e8', eyes: 3, horn: 'spike', arms: 2, teeth: 8, w: 30, h: 27, grin: 1, belly: '#ffffff', spots: '#8b8cf0', iris: '#3a68c0' }, 26000]
    ],
    note: "<b>Don't stop benzos or sleeping pills suddenly.</b> It can cause seizures. A doctor can plan a taper, and a day you stick to that plan counts as a clean day here.",
    src: "the World Health Organization's advice on tapering and Heather Ashton's papers on symptoms that linger"
  },
  other: {
    name: 'Something else', word: 'the other one', c: '#ff7fa8', from: [0, 15, 46, 121, 181, 366, 1826], feel: [], tip: [], boss: [],
    note: '<b>Not sure it is safe to stop at once?</b> Ask a doctor or pharmacist first. Some drugs, like GHB, are dangerous to quit suddenly after daily use.',
    src: "the recovery roadmap used in the Matrix treatment programme, then researchers' terms for long-term remission"
  },
  private: {
    name: 'Rather not say', as: 'Your run', c: '#93a5b4', from: [0, 15, 46, 121, 181, 366, 1826], feel: [], tip: [], boss: [],
    note: '<b>Some things are dangerous to stop suddenly.</b> Heavy daily drinking, benzos, sleeping pills and GHB are the main ones. If that could be you, talk to a doctor first.',
    src: "the recovery roadmap used in the Matrix treatment programme, then researchers' terms for long-term remission"
  }
};
/* things worth knowing about a pair: [all of these, any of these, words, is it a warning] */
const PAIRS = [
  [['alcohol', 'benzos'], null, '<b>Alcohol and benzos together need a doctor.</b> Stopping both is riskier than stopping one, and it is often done in a hospital or clinic.', 1],
  [['nicotine'], ['alcohol', 'cannabis', 'cocaine', 'stimulants', 'opioids'], 'Good pairing. Across 19 trials, people in treatment who also got help to quit smoking were about 25% more likely to stay off alcohol and other drugs.']
];
const pairs = (ids, warn) => PAIRS.filter(([all, some, , w]) => !!w === !!warn && all.every(k => ids.includes(k)) && (!some || some.some(k => ids.includes(k)))).map(p => p[2]);
/* warnings first, then the things that are just good to know */
const notes = ids => [...[...pairs(ids, 1), ...new Set(ids.map(id => ROADS[id].note))].map(n => [n, '']), ...[...ids.map(id => ROADS[id].tidbit), ...pairs(ids)].map(n => [n, ' good'])].filter(n => n[0]).map(([n, c]) => `<p class="note${c}">${n}</p>`).join('');

/* tap one on or off. "Rather not say" stands alone. The list keeps the order above */
const flip = (list, id) => { const on = new Set(list.includes(id) ? list.filter(k => k !== id) : id === 'private' ? [id] : [...list.filter(k => k !== 'private'), id]); return Object.keys(ROADS).filter(k => on.has(k)); };
const roadName = id => ROADS[id].as || ROADS[id].name;

/* ---------- the tower that comes out of it ---------- */
/* with more than one substance the slowest sets the sky, so it only changes once all of them are through */
const slowest = ids => STAGES.map((_, i) => Math.max(...(ids.length ? ids : ['private']).map(id => ROADS[id].from[i])));
let road = ['private']; // what the run on screen is quitting
function setRoad(ids = []) {
  road = ids.filter(id => ROADS[id]); if (!road.length) road = ['private']; slowest(road).forEach((f, i) => STAGES[i].from = f); Tower.rooms.clear();
  const own = new Map(); for (const id of road) for (const b of ROADS[id].boss) if (!own.has(b[0])) own.set(b[0], b); ring = [...BOSSES, ...own.values()].sort((a, b) => a[0] - b[0]);
}
const only = () => road.length === 1 ? road[0] : null; // a single substance can use its own words everywhere
/* the stage one substance is in on a floor, whatever the sky is doing */
const stageOn = (id, f) => { const a = ROADS[id].from; let i = a.length - 1; while (i && a[i] > f) i--; return i; };
/* a stage's days in words. Day 366 opens the second year, so it reads as one year done */
const year = d => d > 365 && (d - 1) % 365 === 0 ? (d - 1) / 365 : 0;
const span = (from, i) => { const a = from[i] || 1, b = from[i + 1], y = year(a), z = b && year(b); return !b ? y ? `${y} years and up` : `Day ${a.toLocaleString()} and up` : y && z ? `Years ${y} to ${z}` : `Days ${a.toLocaleString()} to ${(b - 1).toLocaleString()}`; };
/* everything there is to say about a stage: a substance's own words, or the general ones when there is no id */
const told = (i, id) => { const r = ROADS[id], s = STAGES[i]; return { doc: r?.doc?.[i] || s.doc, when: span(r ? r.from : STAGES.map(q => q.from), i), feel: r?.feel[i] || s.feel, tip: r?.tip[i] || s.tip }; };
