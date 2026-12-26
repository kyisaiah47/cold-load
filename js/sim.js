// The grid. One machine, a set of blocks, and the frequency that ties them together.
export const NOMINAL = 60;
const H = 22;          // inertia: MW-seconds per hertz
const DROOP = 7;       // how hard the governor pushes back, MW per hertz
const TRIP_AT = 58.7;

export const BLOCKS = {
  harbor:   { name: 'Harbor',        mw: 5,  coldMax: .5,  temp: null },
  radio:    { name: 'Radio Hill',    mw: 3,  coldMax: .2,  temp: null },
  hospital: { name: "St. Brennan's", mw: 14, coldMax: .15, temp: null },
  alder:    { name: 'Alder Street',  mw: 7,  coldMax: .8,  temp: 64, loss: .115 },
  eastgate: { name: 'Eastgate',      mw: 12, coldMax: .3,  temp: 66, loss: .085 },
  water:    { name: 'Waterworks',    mw: 12, coldMax: .4,  temp: null },
  school:   { name: 'School',        mw: 8,  coldMax: .5,  temp: 58, loss: .06 },
  oldtown:  { name: 'Old Town',      mw: 10, coldMax: .7,  temp: 63, loss: .125 },
};
export const ORDER = Object.keys(BLOCKS);

export class Sim {
  constructor() { this.on = {}; this.reset(); }
  reset() {
    this.f = 0; this.gen = 0; this.cap = 0; this.running = false; this.low = 0;
    this.lowest = 60; this.trips = 0; this.easy = false; this.protect = true; this.tempRate = 0; this.warm = .3; this.lastDrop = null;
    this.b = {};
    for (const id of ORDER) {
      const d = BLOCKS[id];
      this.b[id] = { id, ...d, on: false, shown: false, locked: true, line: 'ok', cold: 0, extra: 0, bright: 0, since: 0, t: d.temp };
    }
    this.seq = 0;
  }
  allOn() {
    this.running = true; this.f = 60; this.cap = 90;
    for (const b of Object.values(this.b)) { b.on = true; b.bright = 1; }
    this.gen = this.load();
  }
  blackout() {
    this.running = false; this.gen = 0; this.cap = 0;
    for (const b of Object.values(this.b)) { b.on = false; b.extra = 0; b.cold = .6; }
  }
  load() { let s = 0; for (const b of Object.values(this.b)) if (b.on) s += b.mw + b.extra; return s; }
  pull(id) { const b = this.b[id]; return b.on ? b.mw + b.extra : b.mw * (1 + b.coldMax * b.cold); }
  close(id) {
    const b = this.b[id]; if (b.on || !this.running) return false;
    b.on = true; b.extra = b.mw * b.coldMax * b.cold; b.since = 0; b.seq = ++this.seq; return true;
  }
  open(id) { const b = this.b[id]; if (!b.on) return false; b.on = false; b.extra = 0; b.since = 0; return true; }
  count() { let n = 0; for (const b of Object.values(this.b)) if (b.on) n++; return n; }

  step(dt) {
    for (const b of Object.values(this.b)) {
      b.since += dt;
      if (b.on) { b.extra *= Math.exp(-dt / 8); b.cold = Math.max(0, b.cold - dt / 10); }
      else b.cold = Math.min(1, b.cold + dt / 110);
      const target = b.on && this.running ? 1 : 0;
      b.bright += (target - b.bright) * Math.min(1, dt * (target ? 2.6 : 7));
      if (b.t !== null && this.tempRate) {
        if (b.on) b.t = Math.min(67, b.t + this.warm * this.tempRate * dt);
        else b.t = Math.max(30, b.t - b.loss * this.tempRate * dt);
      }
    }
    if (!this.running) { this.f = Math.max(0, this.f - dt * 14); return; }
    const L = this.load() * (1 + .02 * (this.f - 60));
    const want = Math.max(0, Math.min(this.cap, L + DROOP * (60 - this.f)));
    const diff = want - this.gen;
    this.gen += Math.max(-10 * dt, Math.min(5.5 * dt, diff * 2.2 * dt));
    this.f += (this.gen - L) / H * dt;
    this.f = Math.max(56, Math.min(61.6, this.f));
    if (this.count() && this.f < this.lowest) this.lowest = this.f;
    if (this.protect && this.f < TRIP_AT) {
      this.low += dt;
      if (this.low > (this.easy ? 3.5 : 1.8)) { this.low = -1.5; this.shed(); }
    } else if (this.low > 0) this.low = Math.max(0, this.low - dt * 2);
    else this.low = Math.min(0, this.low + dt);
  }
  shed() {
    let pick = null;
    for (const b of Object.values(this.b)) if (b.on && (!pick || b.seq > pick.seq)) pick = b;
    if (!pick) return;
    this.open(pick.id); this.trips++; this.lastDrop = pick.id;
    this.onTrip?.(pick.id);
  }
}
