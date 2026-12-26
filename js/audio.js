// Everything you hear except the voices is made here, live. The score's home note is 60 cycles,
// one beat is one second at 60 Hz, and both follow the real frequency of the grid.
import { ORDER } from './sim.js';

const st = n => 60 * Math.pow(2, n / 12);            // semitones above 60 Hz
const CHORDS = {
  minor: [[0, 3, 7, 10], [8, 12, 15, 19], [3, 7, 10, 14], [10, 14, 17, 21]],
  storm: [[0, 3, 7, 10], [5, 8, 12, 15], [8, 12, 15, 19], [7, 10, 14, 17]],
  major: [[0, 4, 7, 14], [9, 12, 16, 19], [5, 9, 12, 16], [7, 11, 14, 17]],
};
// The tune Sal always finishes on. [semitone, beats]; four bars of four.
const TUNE = {
  minor: [[7, 1.5], [10, .5], [12, 2], [10, 1], [8, 1], [7, 2], [3, 1.5], [5, .5], [7, 2], [5, 1], [3, 1], [2, 2]],
  major: [[7, 1.5], [11, .5], [12, 2], [11, 1], [9, 1], [7, 2], [4, 1.5], [5, .5], [9, 2], [7, 1], [5, 1], [2, 2]],
};
const TRIM = { music: 1.5, voice: .56, fx: 1.05 };   // so voices sit about 5 dB over the score
// when somebody is running out of time the warm chords go, and what is left leans on the home note
const TENSE = [[0, 7, 12, 13], [0, 6, 12, 15], [0, 7, 12, 13], [-1, 6, 11, 12]];
// where each street sits in your ears: the same place it sits on the map
const PAN = { harbor: -.6, radio: .55, hospital: -.1, alder: .3, eastgate: .75, water: -.75, school: .15, oldtown: -.4 };
const MOODS = {
  off:     { chords: 'minor', level: 0 },
  evening: { chords: 'major', level: .85 },
  night:   { chords: 'minor', level: 1.25 },
  storm:   { chords: 'storm', level: 1.25 },
  thin:    { chords: 'minor', level: 1 },
  dawn:    { chords: 'major', level: .95 },
};

export class AudioEngine {
  constructor() {
    this.vol = { music: .8, voice: 1, fx: .9 }; this.mood = MOODS.off; this.layers = {}; this.beat = 0; this.nextT = 0;
    this.hushUntil = 0; this.cache = new Map(); this.manifest = {}; this.motifOn = 0; this.freq = 60; this.stormLevel = .4; this.tempo = 1; this.due = []; this.tenseTo = this.tense = 0; this.bed = null;
  }
  async start() {
    if (this.ctx) { await this.ctx.resume(); return; }
    const c = this.ctx = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' });
    const comp = this.comp = new DynamicsCompressorNode(c, { threshold: -16, ratio: 3.5, attack: .008, release: .25, knee: 14 });
    this.out = new DynamicsCompressorNode(c, { threshold: -5, ratio: 20, attack: .001, release: .12, knee: 2 }); comp.connect(new GainNode(c, { gain: .56 })).connect(this.out).connect(c.destination);
    const bus = k => { const v = this.vol[k] * TRIM[k]; const g = new GainNode(c, { gain: v }); g.connect(comp); return g; };
    this.voice = bus('voice'); this.fx = bus('fx'); this.music = bus('music');
    this.duck = new GainNode(c, { gain: 1 }); this.duck.connect(this.music);
    this.score = new GainNode(c, { gain: 0 }); this.score.connect(this.duck);
    // a cold stone room, built from decaying noise
    const len = c.sampleRate * 3.6 | 0, ir = c.createBuffer(2, len, c.sampleRate);
    for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); let lp = 0; for (let i = 0; i < len; i++) { const k = i / len; lp += ((Math.random() * 2 - 1) - lp) * (.5 - .42 * k); d[i] = lp * Math.pow(1 - k, 3.2) * (i < 900 ? i / 900 : 1); } }
    this.verb = new ConvolverNode(c, { buffer: ir }); const vg = new GainNode(c, { gain: 1.5 }); this.verb.connect(vg).connect(this.duck);
    this.fxVerb = new ConvolverNode(c, { buffer: ir }); const fg = new GainNode(c, { gain: .8 }); this.fxVerb.connect(fg).connect(this.fx);
    this.verbIn = new GainNode(c, { gain: 0 }); this.verbIn.connect(this.verb);
    this.bend = new ConstantSourceNode(c, { offset: 0 }); this.bend.start();
    // noise source shared by wind, static and impacts
    const nb = this.noise = c.createBuffer(1, c.sampleRate * 4, c.sampleRate); const nd = nb.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
    // hum of the grid
    this.hum = new GainNode(c, { gain: 0 }); const hl = new BiquadFilterNode(c, { type: 'lowpass', frequency: 520, Q: .3 }); this.hum.connect(hl).connect(this.duck);
    this.humOsc = [[1, .34], [2, .3], [3, .07], [4, .11], [6, .035], [8, .02]].map(([k, g]) => { const o = new OscillatorNode(c, { frequency: 60 * k }); const a = new GainNode(c, { gain: g }); o.connect(a).connect(this.hum); o.start(); o.k = k; return o; });
    // the strain you hear when the machine is overloaded
    this.strain = new GainNode(c, { gain: 0 }); const so = this.strainOsc = new OscillatorNode(c, { type: 'sawtooth', frequency: 90 }); const sf = new BiquadFilterNode(c, { type: 'bandpass', frequency: 420, Q: 2.4 }); so.connect(sf).connect(this.strain).connect(this.fx); so.start();
    // wind and sleet
    this.wind = new GainNode(c, { gain: 0 }); this.wind.connect(this.fx);
    for (const [f, q, g, rate, r] of [[260, .9, .5, .07, .7], [620, 2.2, .22, .11, 1.1], [5200, .6, .05, .05, 1.3]]) {
      const n = new AudioBufferSourceNode(c, { buffer: nb, loop: true, playbackRate: r }); const b = new BiquadFilterNode(c, { type: 'bandpass', frequency: f, Q: q }); const a = new GainNode(c, { gain: g });
      const l = new OscillatorNode(c, { frequency: rate }); const ld = new GainNode(c, { gain: f * .35 }); l.connect(ld).connect(b.frequency); l.start(); const l2 = new OscillatorNode(c, { frequency: rate * 1.7 }); const l3 = new GainNode(c, { gain: g * .5 }); l2.connect(l3).connect(a.gain); l2.start();
      n.connect(b).connect(a).connect(this.wind); n.start();
    }
    for (const id of ORDER) { const g = this.layers[id] = new GainNode(c, { gain: 0 }); g.connect(new StereoPannerNode(c, { pan: PAN[id] })).connect(this.score); const s = new GainNode(c, { gain: .5 }); g.connect(s).connect(this.verbIn); }
    this.lead = new GainNode(c, { gain: 1 }); this.lead.connect(this.score); const ls = new GainNode(c, { gain: .7 }); this.lead.connect(ls).connect(this.verbIn);
    this.analyser = new AnalyserNode(c, { fftSize: 256 }); this.voice.connect(this.analyser);
    this.nextT = c.currentTime + .1;
    try { this.manifest = await (await fetch('a/v/manifest.json')).json(); } catch { this.manifest = {}; }
    await c.resume();
  }
  get now() { return this.ctx.currentTime; }
  setVol(k, v) { this.vol[k] = v; if (this.ctx) ({ music: this.music, voice: this.voice, fx: this.fx })[k].gain.setTargetAtTime(v * TRIM[k], this.now, .05); }
  setMood(m) { this.mood = MOODS[m]; if (m !== this.moodName) { this.moodName = m; this.beat = Math.ceil(this.beat / 16) * 16; } }
  hush(s) { this.hushUntil = this.now + s; }

  // called every frame with the state of the grid
  update(sim, paused) {
    if (!this.ctx) return; const t = this.now, f = sim.f; this.freq = f;
    const set = (p, v, k = .12) => p.setTargetAtTime(v, t, k);
    const live = sim.running && f > 20, n = sim.count();
    const bent = Math.max(8, 60 + (f - 60) * (live ? 2.6 : 1));     // drift is exaggerated so it can be heard on a phone
    for (const o of this.humOsc) set(o.frequency, bent * o.k, .06);
    set(this.bend.offset, live ? 1200 * Math.log2(bent / 60) : 0, .08);
    const hushed = t < this.hushUntil;
    set(this.hum.gain, live ? (.13 + n * .012) * (hushed ? .35 : 1) : (f > 2 ? .15 * f / 60 : 0), live ? .3 : .1);
    set(this.score.gain, live && !hushed ? this.mood.level : (live ? 0 : 0), hushed ? .5 : .5);
    set(this.verbIn.gain, live && !hushed ? this.mood.level * .8 : 0, .5);
    const strain = live ? Math.max(0, Math.min(1, (59.5 - f) / .9)) : 0; set(this.strain.gain, strain * .32, .08); set(this.strainOsc.frequency, 60 + bent * .6, .06);
    set(this.wind.gain, (.2 + .42 * this.stormLevel) * (n ? 1 - n * .04 : 1.35), 1.2);
    for (const id of ORDER) set(this.layers[id].gain, sim.b[id].bright > .5 ? 1 : 0, .35);
    this.tense += (this.tenseTo - this.tense) * (this.tenseTo > this.tense ? .02 : .06);
    if (this.bed) { if (t > this.bed.end) this.leave(); else while (this.bed.beat && this.bed.next < t + .1) { this.bed.beat(Math.max(t, this.bed.next), this.bed.i++); this.bed.next += this.bed.every; } }
    // notes are planned a moment ahead; tell the desk about each one as it sounds
    if (this.due.length) this.due = this.due.filter(([at, id, d]) => { if (at > t) return true; if (t - at < .4) this.onNote?.(id, d); return false; });
    if (!paused) this.sequence(sim, live); else this.nextT = Math.max(this.nextT, t + .05);
  }
  sequence(sim, live) {
    const t = this.now; if (this.nextT < t - .3) this.nextT = t + .05;
    while (this.nextT < t + .22) {
      if (live && this.mood.level) this.play(this.beat, this.nextT, sim);
      this.nextT += .5 * (live ? Math.min(1.35, Math.pow(60 / Math.max(50, this.freq), 6)) : 1) / this.tempo; this.beat += .5;
    }
  }
  play(beat, t, sim) {
    const x = this.motifOn ? 0 : this.tense, held = x > .3, kind = this.mood.chords, bar = Math.floor(beat / 4) % 4, b = beat % 4, ch = (held ? TENSE : CHORDS[kind])[bar], on = id => sim.b[id].on, L = this.layers, maj = kind === 'major';
    const down = b === 0, r = Math.random, mark = (id, d, late = 0) => this.due.push([t + late, id, d]);
    if (down) this.bass(st(ch[0] % 12), t, 4.2, held ? .26 : .2, this.score);
    if (held) {     // a pulse under the floor, closer together as the time goes
      if (x > .75 || Number.isInteger(b) && (x > .5 || b % 2 === 0)) { this.thump(t, .3 + .25 * x); this.thump(t + .19, .16 + .16 * x); }
      if (down) this.pad([ch[3] + 24, ch[2] + 24], t, 4.4, .012 + .016 * x, this.score, 2600);
    }
    if (on('harbor') && down) { mark('harbor', 3.4); this.pad([ch[0] + 12, ch[2] + 12], t, 4.6, .055, L.harbor, 480); if (bar === 0 && beat % 32 === 0) this.horn(st(0), t + 1, L.harbor); }
    if (on('radio') && [.5, 1.5, 2.5, 3.5].includes(b)) { mark('radio', .22); this.pluck(st(ch[(b * 2 + bar | 0) % 4] + 24), t, .075, L.radio); }
    if (on('hospital') && Number.isInteger(b)) { mark('hospital', b === 0 ? .3 : .12); this.blip(st(ch[2] + 24), t, b === 0 ? .075 : .04, L.hospital); }
    if (on('alder')) { if (down || b === 2 || b === 3) mark('alder', down ? 1.4 : .6); if (down) for (const k of held ? [0] : [0, 1, 2]) this.piano(st(ch[k] + 12), t + k * .02, 3.6, .06, L.alder); if (!held && (b === 2 || b === 3)) this.piano(st(ch[b === 2 ? 3 : 1] + 24), t, 2, .055, L.alder); }
    if (on('eastgate') && r() < .55) { mark('eastgate', .16); this.bell(st(ch[r() * 4 | 0] + 36), t + r() * .08, .028 + r() * .014, L.eastgate); }
    if (on('water')) mark('water', .3); if (on('water')) this.harp(st(ch[[0, 1, 2, 3, 2, 1, 2, 3][b * 2 | 0]] + 24), t, .045, L.water);
    if (on('school') && down) mark('school', 3.4); if (on('school') && down) this.strings([ch[1] + 24, ch[2] + 24, ch[0] + 24], t, 4.6, .024, L.school);
    if (on('oldtown') && b === 0 && bar % 2 === 0) this.bell(st(ch[0] + 12), t, .1, L.oldtown, 5.5);
    if (on('oldtown') && (b === 2 || (down && bar % 2 === 0))) mark('oldtown', down ? 1 : 1.6); if (on('oldtown') && b === 2) this.pad([ch[1] + 24, ch[3] + 24], t, 2.6, .022, L.oldtown, 1400);
    if (this.motifOn && beat % 16 === 0) {
      const big = this.motifOn > 1; let q = 0; for (const [n, d] of TUNE[maj ? 'major' : 'minor']) { this.piano(st(n + 24), t + q, d + 1.6, .17, this.lead); if (big) { this.strings([n + 24, n + 36], t + q, d + .5, .035, this.lead); this.piano(st(n + 12), t + q, d + 1, .07, this.lead); } q += d / this.tempo; }
      this.motifOn = big ? 2 : 0;
    }
  }
  thump(t, v) { const e = this.env(t, .006, v, .26, this.score), o = new OscillatorNode(this.ctx, { frequency: 96 }); o.frequency.exponentialRampToValueAtTime(46, t + .12); o.connect(e); o.start(t); o.stop(t + .34); this.hit(t, .05, 420, v * .5, e); }
  // somebody is safe: the warmth comes back all at once
  relief() { if (!this.ctx) return; this.tenseTo = this.tense = 0; const t = this.now + .1; this.pad([12, 16, 19, 26], t, 5, .05, this.score, 1500); this.bass(st(0), t, 5, .26, this.score); [12, 19, 24, 28, 31, 36].forEach((n, i) => this.piano(st(n), t + i * .17, 4, .085, this.score)); this.beat = Math.ceil(this.beat / 16) * 16; this.nextT = Math.max(this.nextT, t + 3.4); }
  playTune(big) { this.motifOn = big ? 2 : 1; this.beat = Math.ceil(this.beat / 16) * 16; }

  // keeps what is heard, so a player can take their own night with them
  record() {
    const type = ['audio/mp4', 'audio/webm;codecs=opus', 'audio/ogg'].find(x => window.MediaRecorder?.isTypeSupported?.(x)); if (!type || !this.ctx) return null;
    const to = new MediaStreamAudioDestinationNode(this.ctx), parts = []; this.out.connect(to); const r = new MediaRecorder(to.stream, { mimeType: type, audioBitsPerSecond: 160000 }); r.ondataavailable = e => e.data.size && parts.push(e.data); r.start();
    return () => new Promise(ok => { r.onstop = () => { this.out.disconnect(to); ok({ blob: new Blob(parts, { type }), ext: type.includes('mp4') ? 'm4a' : type.includes('webm') ? 'webm' : 'ogg' }); }; r.stop(); });
  }

  // instruments -------------------------------------------------------
  env(t, a, peak, d, out) { const g = new GainNode(this.ctx, { gain: 0 }); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(.0004, t + a + d); g.gain.linearRampToValueAtTime(0, t + a + d + .03); g.connect(out); return g; }
  osc(type, f, t, end, to, det = 0) { const o = new OscillatorNode(this.ctx, { type, frequency: f, detune: det }); this.bend.connect(o.detune); o.connect(to); o.start(t); o.stop(end); o.onended = () => { this.bend.disconnect(o.detune); o.disconnect(); }; return o; }
  piano(f, t, d, v, out) { const e = this.env(t, .006, v, d, out), l = new BiquadFilterNode(this.ctx, { type: 'lowpass', frequency: 1500, Q: .2 }); l.frequency.setValueAtTime(Math.min(5200, f * 9), t); l.frequency.exponentialRampToValueAtTime(Math.max(300, f * 1.6), t + d * .7); l.connect(e); const x = t + d + .05; this.osc('triangle', f, t, x, l, -3); this.osc('triangle', f, t, x, l, 4); const g = new GainNode(this.ctx, { gain: .35 }); g.connect(l); this.osc('sine', f * 2.003, t, x, g); const h = new GainNode(this.ctx, { gain: .14 }); h.connect(l); this.osc('sine', f * 3.01, t, t + d * .5, h); this.hit(t, .025, 900, v * .5, e); }
  pad(ns, t, d, v, out, cut) { const g = new GainNode(this.ctx, { gain: 0 }); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + d * .35); g.gain.setValueAtTime(v, t + d * .65); g.gain.linearRampToValueAtTime(0, t + d * 1.15); const l = new BiquadFilterNode(this.ctx, { type: 'lowpass', frequency: cut, Q: .4 }); l.connect(g).connect(out); for (const n of ns) { this.osc('sawtooth', st(n), t, t + d * 1.2, l, -6); this.osc('sawtooth', st(n), t, t + d * 1.2, l, 7); } }
  strings(ns, t, d, v, out) { this.pad(ns, t, d, v, out, 1900); }
  bass(f, t, d, v, out) { const e = this.env(t, .05, v, d, out); this.osc('sine', f, t, t + d + .1, e); const g = new GainNode(this.ctx, { gain: .3 }); g.connect(e); this.osc('triangle', f * 2, t, t + d + .1, g); }
  pluck(f, t, v, out) { const e = this.env(t, .004, v, .7, out), l = new BiquadFilterNode(this.ctx, { type: 'lowpass', frequency: 2600, Q: 1.5 }); l.frequency.setValueAtTime(3000, t); l.frequency.exponentialRampToValueAtTime(400, t + .4); l.connect(e); this.osc('sawtooth', f, t, t + .8, l); }
  harp(f, t, v, out) { const e = this.env(t, .004, v, 1.5, out); this.osc('triangle', f, t, t + 1.6, e); const g = new GainNode(this.ctx, { gain: .25 }); g.connect(e); this.osc('sine', f * 2, t, t + 1.2, g); }
  blip(f, t, v, out) { const e = this.env(t, .012, v, .32, out); this.osc('sine', f, t, t + .4, e); }
  bell(f, t, v, out, d = 2.8) { for (const [k, a, x] of [[1, 1, 1], [2.756, .35, .55], [5.4, .16, .3]]) { const e = this.env(t, .003, v * a, d * x, out); this.osc('sine', f * k, t, t + d * x + .1, e); } }
  horn(f, t, out) { const g = new GainNode(this.ctx, { gain: 0 }); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.12, t + .5); g.gain.setValueAtTime(.12, t + 2); g.gain.linearRampToValueAtTime(0, t + 3); const l = new BiquadFilterNode(this.ctx, { type: 'lowpass', frequency: 420 }); l.connect(g).connect(out); this.osc('sawtooth', f * 1.5, t, t + 3.1, l); this.osc('sawtooth', f * 2, t, t + 3.1, l, 5); }
  hit(t, d, cut, v, out, type = 'lowpass', q = .7) { const n = new AudioBufferSourceNode(this.ctx, { buffer: this.noise }); const b = new BiquadFilterNode(this.ctx, { type, frequency: cut, Q: q }); const e = this.env(t, .002, v, d, out); n.connect(b).connect(e); n.start(t, Math.random() * 3, d + .1); }
  tone(type, f0, f1, d, v, t = this.now, wet = 0) { const e = this.env(t, .004, v, d, this.fx); if (wet) { const w = new GainNode(this.ctx, { gain: wet }); e.connect(w).connect(this.fxVerb); } const o = new OscillatorNode(this.ctx, { type, frequency: f0 }); o.frequency.exponentialRampToValueAtTime(Math.max(12, f1), t + d); o.connect(e); o.start(t); o.stop(t + d + .1); }

  // effects -----------------------------------------------------------
  sfx(name, a) {
    if (!this.ctx) return; const t = this.now, w = this.fxVerb, F = this.fx;
    switch (name) {
      case 'breaker': this.hit(t, .05, 2400, 2.2, F, 'bandpass', .8); this.hit(t + .012, .03, 4200, .8, F, 'highpass'); this.hit(t + .02, .35, 1500, .5, w, 'bandpass'); this.tone('sine', 140, 42, .28, .8, t, .5); this.hit(t + .045, .16, 600, .55, F); for (const f of [312, 517, 893]) this.tone('sine', f, f * .99, .4, .05, t + .02, .6); break;
      case 'open': this.hit(t, .06, 1700, 2, F, 'bandpass', .8); this.hit(t + .06, .05, 2800, 1, F, 'bandpass', 1.2); this.tone('sine', 95, 38, .2, .5, t, .3); break;
      case 'trip': this.hit(t, .06, 2600, 1.6, F, 'bandpass', .7); this.hit(t + .07, .05, 1600, 1.1, F, 'bandpass', .8); this.tone('sawtooth', 480, 60, 1.1, .12, t + .05, .5); this.tone('triangle', 720, 90, 1.2, .16, t + .05, .5); this.hit(t, .5, 900, .9, F); this.hit(t, .3, 2000, .5, w, 'bandpass'); this.tone('sine', 120, 26, .8, 1, t, .8); this.tone('sawtooth', 120, 34, .7, .14, t); break;
      case 'crack': this.hit(t, .05, 3800, 1, F, 'highpass'); this.hit(t + .06, .12, 2600, .8, F, 'bandpass'); this.hit(t + .02, 1.2, 1200, .5, w); for (let i = 0; i < 9; i++) this.hit(t + .2 + Math.random() * .9, .05, 5000 + Math.random() * 3000, .14, F, 'bandpass', 5); break;
      case 'arc': for (let i = 0; i < 16; i++) this.hit(t + i * .035 + Math.random() * .02, .03, 3000 + Math.random() * 3000, .5, F, 'highpass'); { const e = this.env(t, .01, .3, .7, F); const o = new OscillatorNode(this.ctx, { type: 'sawtooth', frequency: 120 }); const b = new BiquadFilterNode(this.ctx, { type: 'bandpass', frequency: 1500, Q: 1 }); o.connect(b).connect(e); o.start(t); o.stop(t + .8); } this.tone('sine', 80, 24, 1, .8, t, .8); break;
      case 'surge': this.tone('sawtooth', 120, 200, .6, .16, t, .4); this.tone('sine', 60, 92, .6, .4, t); break;
      case 'elevator': { this.lift?.(); const c = this.ctx, g = new GainNode(c, { gain: 0 }), l = new BiquadFilterNode(c, { type: 'lowpass', frequency: 1300 }); l.connect(g).connect(F); const v = new GainNode(c, { gain: .3 }); g.connect(v).connect(w);
        const os = [[58, 88, 'sawtooth', .3], [116, 176, 'triangle', .35], [348, 528, 'triangle', .1]].map(([a, b, type, k]) => { const o = new OscillatorNode(c, { type, frequency: a }), q = new GainNode(c, { gain: k }); o.frequency.exponentialRampToValueAtTime(b, t + 1.3); o.connect(q).connect(l); o.start(t); o.stop(t + 14); return o; });
        const n = new AudioBufferSourceNode(c, { buffer: this.noise, loop: true }), nb = new BiquadFilterNode(c, { type: 'bandpass', frequency: 700, Q: 1 }), ng = new GainNode(c, { gain: .3 }); n.connect(nb).connect(ng).connect(l); n.start(t); n.stop(t + 14);
        g.gain.setTargetAtTime(.6, t + .1, .25); this.hit(t, .08, 1500, 1.2, F, 'bandpass'); this.hit(t + .1, .2, 500, .8, F);
        for (let i = 1; i < 8; i++) this.hit(t + i * 1.15, .04, 2100, .0001 + .3, g, 'bandpass', 3);
        this.lift = () => { const x = this.now; g.gain.cancelScheduledValues(x); g.gain.setTargetAtTime(0, x, .1); for (const o of os) { o.frequency.cancelScheduledValues(x); o.frequency.setTargetAtTime(40, x, .15); o.stop(x + .8); } n.stop(x + .8); this.lift = null; }; break; }
      case 'elevatorStop': this.lift?.(); this.hit(t, .14, 380, 1, F); this.hit(t, .06, 1800, 2.2, F, 'bandpass'); this.hit(t + .16, .05, 1300, 1.6, F, 'bandpass'); this.tone('sine', 86, 40, .5, .45, t, .4); break;
      case 'ding': this.lift?.(); this.hit(t, .1, 600, .8, F); this.bellFx(880, t + .1, .42); this.bellFx(660, t + .6, .38); this.hit(t + 1.2, .9, 900, .3, F, 'bandpass', .7); this.hit(t + 2.1, .06, 700, .7, F); break;
      case 'tone': { if (this.refOff) break; const c = this.ctx, g = new GainNode(c, { gain: 0 }); g.connect(F); const os = [60, 120, 240, 360].map((f, i) => { const o = new OscillatorNode(c, { frequency: f }), a = new GainNode(c, { gain: [.12, .34, .36, .2][i] }); o.connect(a).connect(g); o.start(); return o; }); g.gain.setTargetAtTime(.7, t, .4); this.refOff = () => { g.gain.setTargetAtTime(0, this.now, .4); for (const o of os) o.stop(this.now + 3); this.refOff = null; }; break; }
      case 'saw': for (let i = 0; i < 9; i++) this.scrape(t + .1 + i * .34, i % 2 ? .2 : .26, i % 2 ? 1500 : 2100, .55); break;
      case 'lit': this.arrive(a, t + .28); break;
      case 'select': this.hit(t, .02, 3200, .16, F, 'bandpass', 2); break;
      case 'deny': this.tone('triangle', 130, 98, .16, .3, t); break;
      case 'key': this.hit(t, .018, 2600 + Math.random() * 900, .12, F, 'bandpass', 3); break;
      case 'clunkback': this.tone('sine', 70, 28, .9, 1, t, .9); this.hit(t, .4, 500, .9, F); break;
    }
  }
  bellFx(f, t, v) { for (const [k, a, d] of [[1, 1, 1.8], [2.76, .3, .9], [5.4, .12, .4]]) { const e = this.env(t, .003, v * a, d, this.fx); const w = new GainNode(this.ctx, { gain: .5 }); e.connect(w).connect(this.fxVerb); const o = new OscillatorNode(this.ctx, { frequency: f * k }); o.connect(e); o.start(t); o.stop(t + d + .1); } }
  scrape(t, d, f, v) { const n = new AudioBufferSourceNode(this.ctx, { buffer: this.noise }), b = new BiquadFilterNode(this.ctx, { type: 'bandpass', frequency: f, Q: 1.6 }), g = new GainNode(this.ctx, { gain: 0 }); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + d * .5); g.gain.linearRampToValueAtTime(0, t + d); n.connect(b).connect(g).connect(this.fx); n.start(t, Math.random() * 3, d + .05); }
  // what comes on when a street comes on
  arrive(id, t) {
    const F = this.fx, W = this.fxVerb, beep = (f, x, d, v, to = F) => { const e = this.env(x, .008, v, d, to), o = new OscillatorNode(this.ctx, { frequency: f }); o.connect(e); o.start(x); o.stop(x + d + .1); };
    switch (id) {
      case 'harbor': for (const [f, v] of [[120, .3], [180, .3], [240, .22], [361, .14]]) { beep(f, t + .1, 1.7, v); beep(f * 1.006, t + .1, 1.6, v, W); } break;
      case 'radio': this.scrape(t, .7, 1700, .5); beep(900, t + .1, .16, .1); beep(1400, t + .3, .12, .1); beep(2100, t + .45, .1, .08); break;
      case 'hospital': for (let i = 0; i < 3; i++) beep(980, t + .15 + i * .55, .13, .22); break;
      case 'alder': this.hit(t, .04, 1900, .5, F, 'bandpass', 2); beep(120, t + .05, 1.8, .3); beep(240, t + .05, 1.7, .28); beep(480, t + .05, 1.5, .1); break;
      case 'eastgate': for (let i = 0; i < 7; i++) this.hit(t + i * .11, .035, 1500 + i * 220, .7, F, 'bandpass', 2.5); break;
      case 'water': { for (const [f, v] of [[1, .35], [2, .3], [4.02, .12]]) { const e = this.env(t, .9, v, 2.6, F), o = new OscillatorNode(this.ctx, { type: 'triangle', frequency: 22 * f }); o.frequency.exponentialRampToValueAtTime(74 * f, t + 1.4); o.connect(e); o.start(t); o.stop(t + 3.7); } this.scrape(t + .6, 3, 800, .5); this.scrape(t + 1, 2.8, 2300, .22); break; }
      case 'school': for (const x of [0, .16, .22, .5]) { this.hit(t + x, .03, 3600, .45, F, 'bandpass', 4); beep(240, t + x, .1, .14); } beep(240, t + .6, 1.2, .1); beep(480, t + .6, 1.1, .05); break;
      case 'oldtown': for (const [k, v] of [[1, .3], [2.76, .1], [5.4, .04]]) { beep(330 * k, t + .1, 2 / k, v); beep(330 * k, t + .1, 2 / k, v * .8, W); } this.hit(t + .1, .03, 1500, .4, F, 'bandpass'); break;
    }
  }
  clicks(n) { if (!this.ctx) return; const t = this.now + .05; this.duck.gain.cancelScheduledValues(t); this.duck.gain.setTargetAtTime(.22, t - .04, .06); this.duck.gain.setTargetAtTime(1, t + .9 + n * .4, .5); this.hit(t - .04, .75 + n * .4, 1700, .2, this.fx, 'bandpass', .8); for (let i = 0; i < n; i++) { const x = t + .3 + i * .42; this.hit(x, .03, 1500, 3, this.fx, 'bandpass', 1.2); this.hit(x, .02, 3200, 1.2, this.fx, 'bandpass', 1); this.hit(x + .012, .12, 1300, .6, this.fx, 'bandpass', .9); this.tone('square', 230, 170, .035, .34, x); } }
  ring(times = 2) { if (!this.ctx) return; const t = this.now; for (let r = 0; r < times; r++) for (let i = 0; i < 20; i++) { const x = t + r * 1.5 + i * .045; for (const [f, v] of [[1040, .13], [1310, .1], [2650, .04]]) { const e = this.env(x, .001, v, .13, this.fx); const o = new OscillatorNode(this.ctx, { frequency: f }); o.connect(e); o.start(x); o.stop(x + .16); } } }

  // continuous sources for the hands-on moments --------------------------
  turbine() { const c = this.ctx, g = new GainNode(c, { gain: 0 }), l = new BiquadFilterNode(c, { type: 'lowpass', frequency: 900 }); g.connect(this.fx); l.connect(g); const os = [[2, 'sawtooth', .22], [4, 'triangle', .2], [1, 'sine', .5]].map(([k, type, v]) => { const o = new OscillatorNode(c, { type, frequency: 10 }), a = new GainNode(c, { gain: v }); o.connect(a).connect(l); o.start(); o.k = k; return o; }); const n = new AudioBufferSourceNode(c, { buffer: this.noise, loop: true }), nf = new BiquadFilterNode(c, { type: 'lowpass', frequency: 400 }), ng = new GainNode(c, { gain: .12 }); n.connect(nf).connect(ng).connect(g); n.start();
    this.sfx('tone');
    return { set: (f, on) => { const t = this.now; for (const o of os) o.frequency.setTargetAtTime(Math.max(6, f) * o.k, t, .05); nf.frequency.setTargetAtTime(200 + f * 14, t, .1); g.gain.setTargetAtTime(f > 1 ? .4 + .4 * f / 60 : 0, t, .1); }, stop: () => { const t = this.now; g.gain.setTargetAtTime(0, t, .5); this.refOff?.(); setTimeout(() => { for (const o of [...os, n]) o.stop(); g.disconnect(); }, 3000); } }; }
  beatPair() { const c = this.ctx, g = new GainNode(c, { gain: 0 }); g.connect(this.fx); g.gain.setTargetAtTime(.5, this.now, .4); const mk = v => [2, 4].map(k => { const o = new OscillatorNode(c, { type: 'sine', frequency: 60 * k }), a = new GainNode(c, { gain: v / k * 1.4 }); o.connect(a).connect(g); o.start(); o.k = k; return o; }); const all = [...mk(.4)]; const amp = new GainNode(c, { gain: 1 }); const shim = new OscillatorNode(c, { type: 'triangle', frequency: 240 }), sg = new GainNode(c, { gain: .16 }); shim.connect(sg).connect(amp).connect(g); shim.start();
    return { set: (phase, f) => { const swell = .5 + .5 * Math.cos(phase); g.gain.setTargetAtTime(.06 + .55 * swell, this.now, .025); amp.gain.setTargetAtTime(swell, this.now, .025); for (const o of all) o.frequency.setTargetAtTime((60 + (f - 60) * 2.5) * o.k, this.now, .05); }, stop: () => { g.gain.setTargetAtTime(0, this.now, .3); setTimeout(() => { for (const o of [...all, shim]) o.stop(); g.disconnect(); }, 1500); } }; }
  staticRadio() { const c = this.ctx, g = new GainNode(c, { gain: .3 }), n = new AudioBufferSourceNode(c, { buffer: this.noise, loop: true }), b = new BiquadFilterNode(c, { type: 'bandpass', frequency: 1800, Q: .7 }); n.connect(b).connect(g).connect(this.fx); n.start(); return { set: q => { g.gain.setTargetAtTime(.3 - .26 * q, this.now, .05); b.frequency.setTargetAtTime(2600 - 1300 * q, this.now, .05); }, stop: () => { g.gain.setTargetAtTime(0, this.now, .15); setTimeout(() => { n.stop(); g.disconnect(); }, 900); } }; }

  // voices --------------------------------------------------------------
  async load(key) { const f = this.manifest[key]; if (!f || !this.ctx) return null; if (!this.cache.has(key)) this.cache.set(key, fetch('a/v/' + f).then(r => { if (!r.ok) throw 0; return r.arrayBuffer(); }).then(b => this.ctx.decodeAudioData(b)).catch(() => { this.cache.delete(key); return null; })); return this.cache.get(key); }
  forget() { if (this.cache.size > 60) for (const k of [...this.cache.keys()].slice(0, 25)) this.cache.delete(k); }
  // the room behind each caller, so you know where they are before they say it
  enter(who, via, now = {}) {
    const c = this.ctx, t = this.now; if (this.bed?.who === who && this.bed.on === !!now.on) { this.bed.end = 1e9; return; } this.leave();
    const out = new GainNode(c, { gain: 0 }), hp = new BiquadFilterNode(c, { type: 'highpass', frequency: via === 'radio' ? 450 : 170 }), lp = new BiquadFilterNode(c, { type: 'lowpass', frequency: via === 'radio' ? 2700 : 3600 }); hp.connect(lp).connect(out).connect(this.voice); out.gain.setTargetAtTime(1, t, .15);
    const src = [], bed = this.bed = { who, on: !!now.on, out, src, end: 1e9, next: t + .25, i: 0, every: 1, beat: null };
    const air = (f, Q, v, wob = 0, rate = .2) => { const n = new AudioBufferSourceNode(c, { buffer: this.noise, loop: true }), b = new BiquadFilterNode(c, { type: 'bandpass', frequency: f, Q }), a = new GainNode(c, { gain: v }); n.connect(b).connect(a).connect(hp); n.start(t, Math.random() * 3); src.push(n); if (wob) { const o = new OscillatorNode(c, { frequency: rate }), d = new GainNode(c, { gain: f * wob }), d2 = new GainNode(c, { gain: v * .7 }); o.connect(d).connect(b.frequency); o.connect(d2).connect(a.gain); o.start(t); src.push(o); } };
    const hum = (f, v, type = 'sine') => { const o = new OscillatorNode(c, { type, frequency: f }), a = new GainNode(c, { gain: v }); o.connect(a).connect(hp); o.start(t); src.push(o); };
    const puff = (x, d, f, v) => { const n = new AudioBufferSourceNode(c, { buffer: this.noise }), b = new BiquadFilterNode(c, { type: 'bandpass', frequency: f, Q: .8 }), g = new GainNode(c, { gain: 0 }); g.gain.setValueAtTime(0, x); g.gain.linearRampToValueAtTime(v, x + d * .4); g.gain.linearRampToValueAtTime(0, x + d); n.connect(b).connect(g).connect(hp); n.start(x, Math.random() * 3, d + .05); };
    const beep = (x, f, v, d = .11) => { const e = this.env(x, .006, v, d, hp), o = new OscillatorNode(c, { frequency: f }); o.connect(e); o.start(x); o.stop(x + d + .1); };
    switch (who) {
      case 'marisol': air(500, .6, .03); bed.every = .75; bed.beat = (x, i) => { beep(x, 960, .055); if (i % 4 === 0) { puff(x + .05, 1.1, 1100, .2); this.hit(x + 1.2, .03, 1400, .22, hp, 'bandpass', 2); puff(x + 1.35, 1, 600, .12); } }; break;
      case 'walter': if (now.on) { hum(120, .05); hum(240, .03, 'triangle'); bed.every = 1.2; bed.beat = (x, i) => { if (i % 2) puff(x, .7, 900, .2); else { this.hit(x, .06, 700, .5, hp, 'bandpass', 1.5); puff(x + .06, .8, 1700, .24); } }; } else { air(350, .8, .035, .3, .13); bed.every = 1; bed.beat = (x, i) => this.hit(x, .018, i % 2 ? 2300 : 2900, .2, hp, 'bandpass', 5); } break;
      case 'june': air(480, 5, .32, .35, .19); air(900, 6, .14, .3, .31); break;
      case 'bram': if (now.on) { hum(98, .13, 'triangle'); hum(196, .09, 'triangle'); hum(294, .035, 'sawtooth'); air(700, .6, .16, .1, 1.6); } else { air(300, .7, .05); bed.every = .83; bed.beat = (x, i) => { if (i % 3 !== 1) { beep(x + (i * 7 % 5) * .05, 900 + (i * 131 % 500), .1, .06); } }; } break;
      case 'grace': air(300, .8, .05, .4, .1); bed.every = 1.1; bed.beat = (x, i) => this.hit(x, .025, 1300, .1, hp, 'bandpass', 4); break;
      case 'cole': hum(180, .02); air(900, .5, .035); bed.every = .37; bed.beat = (x, i) => { if ((i * 7 % 11) < 5) this.hit(x, .015, 2600, .12, hp, 'bandpass', 3); }; break;
      case 'dana': case 'teo': air(620, 1.4, .2, .4, .23); air(1500, .8, .06, .2, .4); break;
      case 'sal': air(2500, .5, .008); bed.every = .21; bed.beat = (x, i) => { if (Math.random() < .5) this.hit(x + Math.random() * .2, .004, 3000, .1, hp, 'highpass'); }; break;
    }
  }
  quiet() { if (!this.ctx) return; this.leave(); this.refOff?.(); this.lift?.(); this.tenseTo = this.tense = 0; }
  leave() { const b = this.bed; if (!b) return; this.bed = null; const t = this.now; b.out.gain.setTargetAtTime(0, t, .22); for (const n of b.src) n.stop(t + 1.6); setTimeout(() => b.out.disconnect(), 4000); }
  speak(buf, via, who, here) {
    const c = this.ctx, src = new AudioBufferSourceNode(c, { buffer: buf }), g = new GainNode(c, { gain: 0 }); let node = src; const add = n => { node.connect(n); node = n; };
    const F = (type, frequency, Q = .7, gain = 0) => add(new BiquadFilterNode(c, { type, frequency, Q, gain }));
    let bed = null;
    if (via === 'radio') { F('highpass', 480); F('lowpass', 2600); F('peaking', 1500, 1, 6); const w = new WaveShaperNode(c, { oversample: '2x' }); const cv = new Float32Array(512); for (let i = 0; i < 512; i++) { const x = i / 256 - 1; cv[i] = Math.tanh(x * 3.4) / 1.35; } w.curve = cv; add(w); bed = .06; }
    else if (via === 'phone') { F('highpass', 220); F('lowpass', 4300); F('peaking', 2100, .8, 2.5); bed = .008; }
    else if (via === 'air') { F('highpass', 110); F('lowshelf', 180, .7, 3); F('lowpass', 5600); }
    add(g); g.connect(this.voice); const t = this.now; g.gain.setTargetAtTime(1, t, .012); src.start(t + .02);
    if (who) this.enter(who, via, here);
    if (via === 'radio') this.hit(t, .09, 1800, .6, this.fx, 'bandpass');
    let n; if (bed) { n = new AudioBufferSourceNode(c, { buffer: this.noise, loop: true }); const b = new BiquadFilterNode(c, { type: 'bandpass', frequency: 1900, Q: .6 }), ng = new GainNode(c, { gain: bed }); n.connect(b).connect(ng).connect(this.voice); n.start(t); }
    this.duck.gain.setTargetAtTime(.5, t, .12);
    let over = false; const end = () => { if (over) return; over = true; const x = this.now; g.gain.setTargetAtTime(0, x, .02); try { src.stop(x + .12); } catch {} n?.stop(x + .1); if (via === 'radio') { this.hit(x + .03, .2, 1700, .55, this.fx, 'bandpass'); } if (who && this.bed?.who === who) this.bed.end = x + 1.5; this.duck.gain.setTargetAtTime(1, x + .15, .4); done(); };
    let done; const p = new Promise(r => done = r); src.onended = end; return { stop: end, done: p };
  }
}
