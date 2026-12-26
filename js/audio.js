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
const TRIM = { music: 1.5, voice: .56, fx: .85 };   // so voices sit about 5 dB over the score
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
    this.hushUntil = 0; this.cache = new Map(); this.manifest = {}; this.motifOn = 0; this.freq = 60; this.stormLevel = .4; this.tempo = 1; this.due = [];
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
    for (const id of ORDER) { const g = this.layers[id] = new GainNode(c, { gain: 0 }); g.connect(this.score); const s = new GainNode(c, { gain: .5 }); g.connect(s).connect(this.verbIn); }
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
    set(this.wind.gain, (.1 + .26 * this.stormLevel) * (n ? 1 - n * .05 : 1.5), 1.2);
    for (const id of ORDER) set(this.layers[id].gain, sim.b[id].bright > .5 ? 1 : 0, .35);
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
    const kind = this.mood.chords, bar = Math.floor(beat / 4) % 4, b = beat % 4, ch = CHORDS[kind][bar], on = id => sim.b[id].on, L = this.layers, maj = kind === 'major';
    const down = b === 0, r = Math.random, mark = (id, d, late = 0) => this.due.push([t + late, id, d]);
    if (down) this.bass(st(ch[0] % 12), t, 4.2, .2, this.score);
    if (on('harbor') && down) { mark('harbor', 3.4); this.pad([ch[0] + 12, ch[2] + 12], t, 4.6, .055, L.harbor, 480); if (bar === 0 && beat % 32 === 0) this.horn(st(0), t + 1, L.harbor); }
    if (on('radio') && [.5, 1.5, 2.5, 3.5].includes(b)) { mark('radio', .22); this.pluck(st(ch[(b * 2 + bar | 0) % 4] + 24), t, .075, L.radio); }
    if (on('hospital') && Number.isInteger(b)) { mark('hospital', b === 0 ? .3 : .12); this.blip(st(ch[2] + 24), t, b === 0 ? .075 : .04, L.hospital); }
    if (on('alder')) { if (down || b === 2 || b === 3) mark('alder', down ? 1.4 : .6); if (down) for (const k of [0, 1, 2]) this.piano(st(ch[k] + 12), t + k * .02, 3.6, .06, L.alder); if (b === 2 || b === 3) this.piano(st(ch[b === 2 ? 3 : 1] + 24), t, 2, .055, L.alder); }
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
      case 'breaker': this.hit(t, .05, 2400, .9, F, 'bandpass', .8); this.tone('sine', 140, 42, .28, .8, t, .5); this.hit(t + .045, .16, 600, .55, F); for (const f of [312, 517, 893]) this.tone('sine', f, f * .99, .4, .05, t + .02, .6); break;
      case 'open': this.hit(t, .06, 1700, .6, F, 'bandpass', .8); this.tone('sine', 95, 38, .2, .5, t, .3); break;
      case 'trip': this.hit(t, .5, 900, .8, F); this.hit(t, .3, 2000, .5, w, 'bandpass'); this.tone('sine', 120, 26, .8, 1, t, .8); this.tone('sawtooth', 120, 34, .7, .14, t); break;
      case 'crack': this.hit(t, .05, 3800, 1, F, 'highpass'); this.hit(t + .06, .12, 2600, .8, F, 'bandpass'); this.hit(t + .02, 1.2, 1200, .5, w); for (let i = 0; i < 9; i++) this.hit(t + .2 + Math.random() * .9, .05, 5000 + Math.random() * 3000, .14, F, 'bandpass', 5); break;
      case 'arc': for (let i = 0; i < 16; i++) this.hit(t + i * .035 + Math.random() * .02, .03, 3000 + Math.random() * 3000, .5, F, 'highpass'); { const e = this.env(t, .01, .3, .7, F); const o = new OscillatorNode(this.ctx, { type: 'sawtooth', frequency: 120 }); const b = new BiquadFilterNode(this.ctx, { type: 'bandpass', frequency: 1500, Q: 1 }); o.connect(b).connect(e); o.start(t); o.stop(t + .8); } this.tone('sine', 80, 24, 1, .8, t, .8); break;
      case 'surge': this.tone('sawtooth', 120, 200, .6, .16, t, .4); this.tone('sine', 60, 92, .6, .4, t); break;
      case 'elevator': this.tone('sine', 58, 86, 1.2, .3, t, .2); this.hit(t, 1.2, 300, .25, F); break;
      case 'elevatorStop': this.hit(t, .14, 380, .6, F); this.tone('sine', 86, 40, .5, .35, t, .4); break;
      case 'ding': this.bellFx(880, t, .18); this.bellFx(660, t + .45, .16); break;
      case 'select': this.hit(t, .02, 3200, .16, F, 'bandpass', 2); break;
      case 'deny': this.tone('triangle', 130, 98, .16, .3, t); break;
      case 'key': this.hit(t, .018, 2600 + Math.random() * 900, .12, F, 'bandpass', 3); break;
      case 'clunkback': this.tone('sine', 70, 28, .9, 1, t, .9); this.hit(t, .4, 500, .9, F); break;
    }
  }
  bellFx(f, t, v) { for (const [k, a, d] of [[1, 1, 1.8], [2.76, .3, .9], [5.4, .12, .4]]) { const e = this.env(t, .003, v * a, d, this.fx); const w = new GainNode(this.ctx, { gain: .5 }); e.connect(w).connect(this.fxVerb); const o = new OscillatorNode(this.ctx, { frequency: f * k }); o.connect(e); o.start(t); o.stop(t + d + .1); } }
  clicks(n) { if (!this.ctx) return; const t = this.now + .05; this.hit(t - .04, .5 + n * .3, 1900, .055, this.fx, 'bandpass', .8); for (let i = 0; i < n; i++) { const x = t + .12 + i * .36; this.hit(x, .028, 1500, 1.5, this.fx, 'bandpass', 1.4); this.hit(x + .012, .1, 2100, .3, this.fx, 'bandpass', .9); this.tone('square', 210, 170, .03, .22, x); } }
  ring(times = 2) { if (!this.ctx) return; const t = this.now; for (let r = 0; r < times; r++) for (let i = 0; i < 20; i++) { const x = t + r * 1.5 + i * .045; for (const [f, v] of [[1040, .07], [1310, .055], [2650, .018]]) { const e = this.env(x, .001, v, .13, this.fx); const o = new OscillatorNode(this.ctx, { frequency: f }); o.connect(e); o.start(x); o.stop(x + .16); } } }

  // continuous sources for the hands-on moments --------------------------
  turbine() { const c = this.ctx, g = new GainNode(c, { gain: 0 }), l = new BiquadFilterNode(c, { type: 'lowpass', frequency: 900 }); g.connect(this.fx); l.connect(g); const os = [[2, 'sawtooth', .22], [4, 'triangle', .2], [1, 'sine', .5]].map(([k, type, v]) => { const o = new OscillatorNode(c, { type, frequency: 10 }), a = new GainNode(c, { gain: v }); o.connect(a).connect(l); o.start(); o.k = k; return o; }); const n = new AudioBufferSourceNode(c, { buffer: this.noise, loop: true }), nf = new BiquadFilterNode(c, { type: 'lowpass', frequency: 400 }), ng = new GainNode(c, { gain: .12 }); n.connect(nf).connect(ng).connect(g); n.start();
    const ref = new GainNode(c, { gain: 0 }); ref.connect(this.fx); const rs = [120, 240, 360].map((f, i) => { const o = new OscillatorNode(c, { frequency: f }), a = new GainNode(c, { gain: [.16, .1, .03][i] }); o.connect(a).connect(ref); o.start(); return o; }); ref.gain.setTargetAtTime(.8, this.now, .4);
    return { set: (f, on) => { const t = this.now; for (const o of os) o.frequency.setTargetAtTime(Math.max(6, f) * o.k, t, .05); nf.frequency.setTargetAtTime(200 + f * 14, t, .1); g.gain.setTargetAtTime(f > 1 ? .22 + .3 * f / 60 : 0, t, .1); }, stop: () => { const t = this.now; g.gain.setTargetAtTime(0, t, .5); ref.gain.setTargetAtTime(0, t, .4); setTimeout(() => { for (const o of [...os, ...rs, n]) o.stop(); g.disconnect(); ref.disconnect(); }, 3000); } }; }
  beatPair() { const c = this.ctx, g = new GainNode(c, { gain: 0 }); g.connect(this.fx); g.gain.setTargetAtTime(.5, this.now, .4); const mk = v => [2, 4].map(k => { const o = new OscillatorNode(c, { type: 'sine', frequency: 60 * k }), a = new GainNode(c, { gain: v / k * 1.4 }); o.connect(a).connect(g); o.start(); o.k = k; return o; }); const all = [...mk(.4)]; const amp = new GainNode(c, { gain: 1 }); const shim = new OscillatorNode(c, { type: 'triangle', frequency: 240 }), sg = new GainNode(c, { gain: .16 }); shim.connect(sg).connect(amp).connect(g); shim.start();
    return { set: (phase, f) => { const swell = .5 + .5 * Math.cos(phase); g.gain.setTargetAtTime(.06 + .55 * swell, this.now, .025); amp.gain.setTargetAtTime(swell, this.now, .025); for (const o of all) o.frequency.setTargetAtTime((60 + (f - 60) * 2.5) * o.k, this.now, .05); }, stop: () => { g.gain.setTargetAtTime(0, this.now, .3); setTimeout(() => { for (const o of [...all, shim]) o.stop(); g.disconnect(); }, 1500); } }; }
  staticRadio() { const c = this.ctx, g = new GainNode(c, { gain: .3 }), n = new AudioBufferSourceNode(c, { buffer: this.noise, loop: true }), b = new BiquadFilterNode(c, { type: 'bandpass', frequency: 1800, Q: .7 }); n.connect(b).connect(g).connect(this.fx); n.start(); return { set: q => { g.gain.setTargetAtTime(.3 - .26 * q, this.now, .05); b.frequency.setTargetAtTime(2600 - 1300 * q, this.now, .05); }, stop: () => { g.gain.setTargetAtTime(0, this.now, .15); setTimeout(() => { n.stop(); g.disconnect(); }, 900); } }; }

  // voices --------------------------------------------------------------
  async load(key) { const f = this.manifest[key]; if (!f || !this.ctx) return null; if (!this.cache.has(key)) this.cache.set(key, fetch('a/v/' + f).then(r => { if (!r.ok) throw 0; return r.arrayBuffer(); }).then(b => this.ctx.decodeAudioData(b)).catch(() => { this.cache.delete(key); return null; })); return this.cache.get(key); }
  forget() { if (this.cache.size > 60) for (const k of [...this.cache.keys()].slice(0, 25)) this.cache.delete(k); }
  speak(buf, via) {
    const c = this.ctx, src = new AudioBufferSourceNode(c, { buffer: buf }), g = new GainNode(c, { gain: 0 }); let node = src; const add = n => { node.connect(n); node = n; };
    const F = (type, frequency, Q = .7, gain = 0) => add(new BiquadFilterNode(c, { type, frequency, Q, gain }));
    let bed = null;
    if (via === 'radio') { F('highpass', 380); F('lowpass', 3000); F('peaking', 1500, 1, 5); const w = new WaveShaperNode(c, { oversample: '2x' }); const cv = new Float32Array(512); for (let i = 0; i < 512; i++) { const x = i / 256 - 1; cv[i] = Math.tanh(x * 2.6) / 1.25; } w.curve = cv; add(w); bed = .035; }
    else if (via === 'phone') { F('highpass', 280); F('lowpass', 3700); F('peaking', 1900, .9, 3); bed = .008; }
    else if (via === 'air') { F('highpass', 110); F('lowshelf', 180, .7, 3); F('lowpass', 5600); }
    add(g); g.connect(this.voice); const t = this.now; g.gain.setTargetAtTime(1, t, .012); src.start(t + .02);
    if (via === 'radio') this.hit(t, .05, 1800, .22, this.fx, 'bandpass');
    let n; if (bed) { n = new AudioBufferSourceNode(c, { buffer: this.noise, loop: true }); const b = new BiquadFilterNode(c, { type: 'bandpass', frequency: 1900, Q: .6 }), ng = new GainNode(c, { gain: bed }); n.connect(b).connect(ng).connect(this.voice); n.start(t); }
    this.duck.gain.setTargetAtTime(.5, t, .12);
    let over = false; const end = () => { if (over) return; over = true; const x = this.now; g.gain.setTargetAtTime(0, x, .02); try { src.stop(x + .12); } catch {} n?.stop(x + .1); if (via === 'radio') this.hit(x + .03, .07, 1700, .22, this.fx, 'bandpass'); this.duck.gain.setTargetAtTime(1, x + .15, .4); done(); };
    let done; const p = new Promise(r => done = r); src.onended = end; return { stop: end, done: p };
  }
}
