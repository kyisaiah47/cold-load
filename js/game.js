// Runs the script: time, waiting, talking, choices, saving. No drawing here, so it can be tested without a browser.
import { Sim, ORDER, BLOCKS } from './sim.js';
import { CHAPTERS, SETUP, TRIPS } from './story.js';
import { Night } from './tape.js';

export class Stop extends Error {}
const swallow = e => { if (!(e instanceof Stop)) { console.error(e); } };
export const hash = s => { let h = 0x811c9dc5; for (const b of new TextEncoder().encode(s)) { h ^= b; h = Math.imul(h, 0x01000193) >>> 0; } return h.toString(16).padStart(8, '0'); };
const SAVE = 'coldload.v1';
export const store = { get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { } } };

export class Game {
  constructor({ audio, map }) {
    this.audio = audio; this.map = map; this.sim = new Sim(); this.m = {}; this.time = 0; this.waits = new Set(); this.steps = new Set(); this.gen = 0;
    this.paused = false; this.asking = false; this.speed = 1; this.talk = Promise.resolve(); this.min = 0; this.rate = 0; this.easy = false; this.speaking = null; this.log = [];
    this.sim.onTrip = id => this.tripped(id);
  }
  // time ---------------------------------------------------------------
  frame(real) {
    const dt = Math.min(.1, real) * this.speed; if (this.paused) return;
    this.time += dt;
    if (this.onPaper && !this.asking && this.time - (this.inked ?? -9) > 1.5) { this.inked = this.time; Night.sample(this); }
    if (!this.asking) {
      for (let left = dt; left > 0; left -= .04) { const s = Math.min(.04, left); this.sim.step(s); for (const f of this.steps) f(s); }
      if (this.capGoal) { const c = this.capGoal, d = c.rate * dt; if (Math.abs(c.to - this.sim.cap) <= d) { this.sim.cap = c.to; this.capGoal = null; } else this.sim.cap += Math.sign(c.to - this.sim.cap) * d; }
      for (const t of this.ui.timers) t.left = Math.max(0, t.left - dt / (this.easy ? 1.6 : 1));
      this.min += this.rate * dt * (this.minEnd ? Math.max(0, Math.min(1, (this.minEnd - this.min) / (this.rate * 12 || 1))) : 1);
    }
    for (const w of [...this.waits]) { let ok; try { ok = w.when(); } catch (e) { this.waits.delete(w); w.no(e); continue; } if (ok) { this.waits.delete(w); w.ok(ok); } }
  }
  hold(when) { const gen = this.gen; return new Promise((ok, no) => this.waits.add({ when, ok, no })).then(v => { if (gen !== this.gen) throw new Stop(); return v; }); }
  wait(s) { const end = this.time + s; return this.hold(() => this.time >= end); }
  async tick() { const a = this.time; await this.hold(() => this.time > a && !this.asking); const last = this.lastTick ?? a; this.lastTick = this.time; return Math.max(.001, this.time - Math.max(a, last)); }
  async until(fn, timeout) { const end = timeout ? this.time + timeout : Infinity; const r = await this.hold(() => fn() ? 'yes' : this.time > end ? 'late' : 0); return r === 'yes'; }
  untilOr(fn, s) { return this.until(fn, s); }
  each(fn) { this.steps.add(fn); return () => this.steps.delete(fn); }
  bg(fn) { fn().catch(swallow); }
  // words --------------------------------------------------------------
  say(who, text) {
    const gen = this.gen, run = async () => {
      if (gen !== this.gen) throw new Stop(); this.log.push([who, text]);
      const key = hash(who + '|' + text), buf = this.speed === 1 ? await this.audio.load(key) : null; if (gen !== this.gen) throw new Stop();
      this.ui.caption(who, text); const s = this.speaking = { over: false, at: this.time };
      const least = text.length * .058 + 1.1; let voice = null;
      if (buf) { voice = this.audio.speak(buf, this.via(who), who, { on: who === 'bram' ? this.sim.b.water.bright > .5 : who === 'walter' && this.sim.b.alder.bright > .5 && this.m.ines === 'safe' && !this.m.tank }); voice.done.then(() => { s.over = true; }); }
      try { await this.hold(() => s.over || (!buf && this.time - s.at > least)); } finally { voice?.stop(); this.speaking = null; }
      const q = this.time; await this.hold(() => this.time - q > .35);
      this.ui.caption(null); await this.hold(() => this.time - q > .5);
    };
    const p = this.talk.then(run, run); this.talk = p.catch(() => { }); return p;
  }
  skip() { if (this.speaking && this.time - this.speaking.at > .35) this.speaking.over = true; }
  // a question waits for a hand that is busy on the breakers, so it never lands in the middle of a switch
  async ask(options, o) { const gen = this.gen, busy = () => this.time - (this.lastPress ?? -9) < 1.4 || (this.sim.running && this.sim.f < 59.3); await this.talk; if (gen !== this.gen) throw new Stop(); await this.until(() => !busy(), 7); await this.talk; this.asking = true; const r = await this.ui.ask(options, o); if (gen !== this.gen) throw new Stop(); this.asking = false; this.log.push(['desk', r]); return r; }
  goal(t) { this.ui.goal(t); }
  timer(who, label, secs) { return this.ui.timer(who, label, secs); }
  action(...a) { const cb = a[3]; if (cb) a[3] = () => { const r = cb(); r?.catch?.(swallow); }; this.ui.action(...a); }
  // world --------------------------------------------------------------
  look(id, z, s) { this.map.look(id, z, s); }
  music(m) { this.audio.setMood(m); }
  dread(v) { this.dreadV = v; }
  relief() { this.dreadV = 0; this.audio.relief(); }
  // how close somebody is to running out of time, 0 to 1
  get pressure() { let v = this.dreadV || 0; for (const t of this.ui.timers) v = Math.max(v, .35 + .6 * (1 - Math.max(0, t.left) / t.total)); return v; }
  motif(big) { this.audio.playTune(big); }
  hush(s) { this.audio.hush(s); }
  fx(n) { this.audio.sfx(n); if (n === 'arc' || n === 'surge') this.map.flash = n === 'arc' ? .8 : .35; if (n === 'arc') this.ui.sound?.('An electric arc'); if (n === 'crack') this.ui.sound?.('Something heavy cracks'); if (n === 'elevator') this.ui.sound?.('An elevator motor starts'); if (n === 'saw') this.ui.sound?.('A hand saw, over the radio'); }
  clicks(n) { this.audio.clicks(n); this.ui.clicks?.(n); }
  async ring() { this.ui.ringing?.(true); this.audio.ring(2); await this.wait(2.6); this.ui.ringing?.(false); }
  unlock(id) { const b = this.sim.b[id]; if (!b.shown) { b.shown = true; b.locked = false; this.ui.fresh?.(id); } }
  capTo(mw, secs = 5) { this.capGoal = { to: mw, rate: Math.abs(mw - this.sim.cap) / secs || 1 }; }
  clock(t) { const [h, m] = t.split(':').map(Number); this.min = h * 60 + m; this.minEnd = null; }
  // the clock eases to a stop at `end`, so a long talk can never carry it past the next chapter
  clockRun(r, end) { this.rate = r; if (end) { const [h, m] = end.split(':').map(Number); this.minEnd = h * 60 + m; if (this.minEnd < this.min) this.minEnd += 1440; } }
  get clockText() { const t = Math.floor(this.min) % 1440; return `${String(t / 60 | 0).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`; }
  storm(v) { this.audio.stormLevel = v; this.map.stormy = v; }
  route(v) { this.ui.route = v; }
  tie(v) { this.ui.tieOn = v; }
  dawn(v) { this.map.dawnTo = v ? 1 : 0; }
  trip(id, silent) { if (this.sim.open(id)) this.audio.sfx('trip'); if (!silent) this.ui.note(`${this.sim.b[id].name} knocked out by the wind. Close it again when you can.`, true); }
  tripped(id) { this.audio.sfx('trip'); this.ui.note(`Overloaded. ${this.sim.b[id].name} dropped out.`, true); this.ui.jolt?.(id); if (this.onTrip?.(id)) { this.lastTrip = this.time; return; } if (this.sim.protect && this.time - (this.lastTrip ?? -99) > 25) { this.lastTrip = this.time; const i = this.m.trips = (this.m.trips ?? -1) + 1; if (TRIPS[i] && this.m.dana !== 'dead') this.bg(async () => { await this.wait(.8); await TRIPS[i](this); }); } }
  async blackout() {
    const s = this.sim; s.protect = false; for (const id of ['eastgate', 'school', 'water', 'alder', 'hospital', 'oldtown', 'harbor', 'radio']) { s.open(id); this.audio.sfx('trip'); await this.wait(id === 'harbor' ? .8 : .42); }
    s.blackout(); s.protect = true;
  }
  press(id) {
    const s = this.sim, b = s.b[id]; if (this.paused || this.done || !b.shown) return; if (this.asking) { this.audio.sfx('deny'); this.ui.note('Answer first. The city holds still while you do.'); return; } this.touched = true; this.lastPress = this.time;
    if (b.on) { s.open(id); this.audio.sfx('open'); return; }
    if (b.line === 'work' && this.onEarly) { this.onEarly(); return; }
    if (b.line !== 'ok') { this.audio.sfx('deny'); this.ui.note(b.line === 'tag' ? "Dana's tag is on that line. It isn't yours to close." : b.line === 'work' ? 'Dana is on that line.' : 'That line is on the ground.', true); return; }
    if (!s.running) { this.audio.sfx('deny'); this.ui.note('Nothing is turning yet.'); return; }
    s.close(id); this.audio.sfx('breaker'); this.audio.sfx('lit', id); this.ui.jolt?.(id);
  }
  spinUp() { return this.ui.spinUp(); }
  sync() { return this.ui.sync(); }
  tuneFor() { return this.ui.tuneFor(); }
  // chapters -----------------------------------------------------------
  stop() { this.gen++; this.onPaper = false; this.inked = -9; for (const w of this.waits) w.no(new Stop()); this.waits.clear(); this.steps.clear(); this.asking = false; this.onEarly = this.onTrip = null; this.lastPress = -9; this.capGoal = null; this.rate = 0; this.lastTick = null; this.ui.clear(); this.talk = Promise.resolve(); }
  setup(i, fresh) {
    this.done = false; this.minEnd = null;
    const c = CHAPTERS[i], u = SETUP[c.id], s = this.sim, jump = fresh || i >= 2; this.clock(c.time);
    if (jump) {
      // the board you left is the board you get, now and after a reload
      const kept = i > 1 && this.m.board, had = i > 2 && kept, t = kept?.t, want = new Set(kept ? kept.on : u.on), trips = s.trips, low = s.lowest; s.reset(); if (!fresh) { s.trips = trips; s.lowest = low; } else if (kept) { s.trips = kept.trips; s.lowest = kept.low; }
      if (i > 0) { s.running = true; s.f = 60; s.cap = u.cap; }
      for (const id of u.open) { s.b[id].shown = true; s.b[id].locked = false; }
      if (i > 1) { want.add('hospital'); if (i === 4) want.delete('alder'); for (const id of ['eastgate', 'oldtown', 'water', 'school', 'harbor', 'alder', 'radio']) if ([...want].reduce((n, k) => n + BLOCKS[k].mw, 0) > u.cap) want.delete(id); }
      for (const id of want) { const b = s.b[id]; b.on = true; b.cold = 0; b.bright = 1; b.since = 60; }
      for (const id in u.t || {}) { s.b[id].t = had ? Math.max(i > 3 ? 30 : u.t[id] - 5, Math.min(i > 3 ? 67 : 56, t[id])) : u.t[id]; if (!s.b[id].on) s.b[id].cold = .7; }
      s.gen = s.load(); if (this.m.walk ) s.b.eastgate.empty = true;
    }
    this.dreadV = 0; s.easy = this.easy; this.ui.temps(i >= 3); this.tie(false); this.route(i === 5 && this.m.dana === 'safe' ? 'kept' : false); this.map.fire = false; this.map.dawn = this.map.dawnTo = 0; this.storm([.35, .4, .5, .9, .7, .2][i]); this.ui.refresh();
  }
  async play(from = 0, m = {}) {
    this.stop(); const gen = this.gen; this.m = structuredClone(m); this.lastTrip = -99;
    try {
      for (let i = from; i < CHAPTERS.length; i++) {
        this.ch = i; if (i > 0) { this.ui.goal(null); this.ui.console(true); }
        if (i > from && i > 1) this.m.board = { on: ORDER.filter(id => this.sim.b[id].on), t: Object.fromEntries(ORDER.map(id => [id, this.sim.b[id].t])), trips: this.sim.trips, low: this.sim.lowest };
        const s = store.get(SAVE) || { snaps: {} }; s.at = i; s.snaps[i] = structuredClone(this.m); store.set(SAVE, s);
        this.ui.chapter?.(i); if (i > 0) { this.audio.hush(3.2); await this.ui.card(CHAPTERS[i].time, CHAPTERS[i].title); await this.wait(.6); }
        this.setup(i, i === from); if (i > 0) { await this.wait(2.4); this.ui.uncard(); await this.wait(.8); }
        this.onPaper = true; this.lastTick = null; await CHAPTERS[i].run(this);
        this.onPaper = false; this.steps.clear(); this.onEarly = this.onTrip = null; this.rate = 0; for (const t of [...this.ui.timers]) t.end(); await this.talk; if (gen !== this.gen) throw new Stop(); this.audio.forget();
      }
      const s = store.get(SAVE) || { snaps: {} }; s.at = null; s.done = true; store.set(SAVE, s); this.ui.ending(this);
    } catch (e) { swallow(e); if (!(e instanceof Stop)) throw e; }
  }
  static saved() { return store.get(SAVE); }
}
