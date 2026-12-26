// Plays the whole script with no browser. node tools/bot.mjs [style] ; checks that every path reaches the end.
const B = process.env.BUILD || 'build', { Game } = await import(`../${B}/js/game.js`), { ORDER } = await import(`../${B}/js/sim.js`);
globalThis.localStorage = { d: {}, getItem(k) { return this.d[k] ?? null; }, setItem(k, v) { this.d[k] = v; } };
const style = process.argv[2] || 'good', said = new Set(); let seed = +(process.argv[3] || 1); const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
const noop = () => { }, audio = new Proxy({ load: async () => null }, { get: (t, k) => t[k] ?? noop, set: (t, k, v) => (t[k] = v, true) });
const map = { look: noop }; const g = new Game({ audio, map }); let over = null, goal = '', acts = new Map(), calls = 0, notes = [];
g.ui = { timers: new Set(), console: noop, temps: noop, refresh: noop, caption(w, t) { if (w) { said.add(w + '|' + t); if (process.env.V) console.log(g.clockText, w + ':', t); } }, goal(t) { goal = t || ''; if (t && process.env.V) console.log('   GOAL', t); }, note(t) { notes.push(g.clockText + ' ' + t); }, clear: noop, async card() { }, uncard: noop,
  timer(who, label, secs) { const t = { who, left: secs, total: secs, note: '', end() { g.ui.timers.delete(t); } }; g.ui.timers.add(t); return t; },
  action(id, label, when, cb) { acts.delete(id); if (label) acts.set(id, { when, cb }); },
  async ask(o) { const pick = { good: 0, bad: o.length - 1, hot: 1 % o.length, random: rnd() * o.length | 0 }[style] ?? 0; const steady = o.findIndex(x => x[0] === 'steady'); return o[steady >= 0 && style === 'good' ? steady : pick][0]; },
  async spinUp() { g.sim.running = true; g.sim.f = 60; }, async sync() { }, async tuneFor() { g.clicks(1); }, ending() { over = true; } };
const on = id => g.sim.b[id].on, press = id => { if (g.time - (press.t || -9) > +(process.env.GAP || .8)) { press.t = g.time; g.press(id); } };
function bot() {
  const b = g.sim.b, s = g.sim; if (style === 'idle') return;
  if (style === 'random') { if (rnd() < .012) press(ORDER[rnd() * 8 | 0]); if (rnd() < .004 && acts.size) { const a = [...acts.values()][rnd() * acts.size | 0]; if (a.when()) a.cb(); } if (g.ch !== 0 && g.ch !== 5) return; }
  const want = new Set(['radio']);
  if (/Harbor/.test(goal) && g.ch === 0) want.add('harbor');
  if (g.ch === 1) { want.add('harbor'); if (style === 'bad' && b.hospital.line === 'work') return press('hospital'); if (b.hospital.line === 'ok' && b.hospital.shown) want.add('hospital'); if (b.eastgate.shown) { if (!g.m.milo && style !== 'bad') { want.clear(); want.add('hospital'); if (s.count() <= 2 && !on('harbor') && !on('radio') && !on('alder')) want.add('eastgate'); } else if (style !== 'bad') { want.delete('harbor'); want.add('alder'); } } }
  if (g.ch === 3 && /burning/.test(goal) && style !== 'bad') { want.add('hospital'); want.add('water'); } else if (g.ch === 2 || g.ch === 3) { want.add('hospital'); if (style === 'hot') { want.add('water'); } else { if (acts.get('walk')?.when()) acts.get('walk').cb(); let room = s.cap - 3 - b.hospital.mw; if (b.water.shown && !g.m.water && b.water.since >= 0 && g.ch === 2) { want.add('water'); room -= 12; } if (b.school.shown && g.ch === 2 && !g.m.walk) { want.add('school'); room -= 8; } const cold = ['alder', 'oldtown', 'school', 'eastgate'].filter(i => b[i].line === 'ok' && b[i].shown && !b[i].empty).sort((x, y) => (b[x].t - (on(x) ? 4 : 0)) - (b[y].t - (on(y) ? 4 : 0))); for (const i of cold) if (!want.has(i) && room - b[i].mw >= 1) { want.add(i); room -= b[i].mw; } } }
  if (g.ch === 4) { want.add('hospital'); if (acts.has('hot') || acts.has('ring')) { if (style === 'hot') return acts.get('hot')?.cb(); if (style === 'good' && acts.has('call')) return acts.get('call').cb(); if (acts.get('ring')?.when()) acts.get('ring').cb(); want.delete('hospital'); } if (/Alder/.test(goal)) want.add('alder'); if (style === 'bad' && b.hospital.line === 'down' && g.ui.timers.size) return; }
  if (g.ch === 5) { want.add('hospital'); if (/home/.test(goal)) ORDER.forEach(i => want.add(i)); }
  for (const i of ORDER) if (on(i) && !want.has(i)) return press(i);
  if (s.f > 59.6 && g.time - (bot.c || -9) > 3) for (const i of ORDER) if (!on(i) && want.has(i) && b[i].line === 'ok') { bot.c = g.time; return press(i); }
}
const p = g.play(+(process.env.FROM || 0)); const lows = {}; let marks = {}, n = 0;
while (!over && g.time < 3000) { g.frame(.1); if (g.sim.tempRate) for (const i of ['alder','eastgate','school','oldtown']) if (!g.sim.b[i].empty && g.sim.b[i].line === 'ok') { const c = lows[g.ch] ??= {}; c[i] = Math.min(c[i] ?? 99, Math.round(g.sim.b[i].t)); } if (g.ch !== undefined && !(g.ch in marks)) marks[g.ch] = Math.round(g.time); if (++n % 2 === 0) bot(); await new Promise(r => setImmediate(r)); }
delete g.m.board; console.log(style, process.argv[3] || '', over ? 'ENDED' : 'STUCK at ch ' + g.ch + ' goal=' + goal, Math.round(g.time) + 's', JSON.stringify(marks), 'trips', g.sim.trips, 'low', g.sim.lowest.toFixed(2), JSON.stringify(g.m), 'LOWS', JSON.stringify(lows)); if (process.env.N) console.log(notes.join('\n'));
if (process.env.OUT) (await import('fs')).appendFileSync(process.env.OUT, [...said].join('\n') + '\n');
process.exit(over ? 0 : 1);
