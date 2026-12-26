// The chart recorder. A pen writes the grid's frequency and every street's part of the music onto moving paper.
// The same readings, kept for the whole night, become the player's own score on the last page.
import { Sim, ORDER, BLOCKS } from './sim.js';
const PAPER = '#e6e1d3', RULE = 'rgba(71,97,127,.34)', PEN = '#b3261c', LIT = '#c27a1c', INK = '#1b1f26';
export const MOOD = ['off', 'evening', 'night', 'storm', 'thin', 'dawn'];
const SAID = {
  ines: { safe: 'Ines, safe', lost: 'Ines' }, milo: { safe: 'Milo at nine', hurt: 'Milo, stuck' }, hospital: { safe: 'All four', lost: 'Three of four' }, dana: { safe: 'Dana down', dead: 'Dana' },
  fire: { out: 'Fire out', burned: 'The row' }, walk: { true: 'They walk' }, burst: { true: 'Main burst' }, oakes: { true: 'Mr. Oakes' }, report: { truth: 'Signed', storm: 'Signed' },
};
const yOf = (f, top, h, lo = 57.6, hi = 60.8) => top + h * (1 - (Math.max(lo, Math.min(hi, f)) - lo) / (hi - lo));

// the strip on the desk ------------------------------------------------------
export class Strip {
  constructor(canvas) { this.c = canvas; this.x = canvas.getContext('2d'); this.f = []; this.n = []; this.t = 0; this.last = -1; }
  clear() { this.f.length = this.n.length = 0; this.last = -1; }
  note(id, d) { this.n.push([this.t, ORDER.indexOf(id), d]); if (this.n.length > 900) this.n.splice(0, 300); }
  draw(t, f) {
    if (t < this.t) this.clear(); this.t = t; if (t - this.last > .07) { this.last = t; this.f.push([t, f]); if (this.f.length > 1600) this.f.splice(0, 400); }
    const r = this.c.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1), w = r.width, h = r.height; if (!w) return; if (this.c.width !== Math.round(w * d)) this.c.width = Math.round(w * d); if (this.c.height !== Math.round(h * d)) this.c.height = Math.round(h * d);
    const g = this.x, S = 17, X = q => w - 12 - (t - q) * S, top = 3, fh = h * .56 - 4, lt = h * .56 + 1, lane = (h - lt - 3) / 8; g.setTransform(d, 0, 0, d, 0, 0); g.fillStyle = PAPER; g.fillRect(0, 0, w, h);
    g.strokeStyle = RULE; g.lineWidth = 1; g.beginPath(); for (let q = Math.floor(t / 4) * 4; X(q) > 0; q -= 4) { const x = X(q); g.moveTo(x, 0); g.lineTo(x, h); } g.stroke();
    const y60 = yOf(60, top, fh, 58.5, 60.7); g.strokeStyle = 'rgba(71,97,127,.75)'; g.beginPath(); g.moveTo(0, y60); g.lineTo(w, y60); g.stroke();
    g.fillStyle = LIT; for (const [q, i, len] of this.n) { const x = X(q); if (x > -40 && i >= 0) g.fillRect(x, lt + i * lane, Math.max(3, Math.min(len, t - q + .15) * S), Math.max(1.6, lane - 1)); }
    g.strokeStyle = PEN; g.lineWidth = 1.7; g.lineJoin = 'round'; g.beginPath(); let on = false; for (const [q, v] of this.f) { const x = X(q); if (x < -10) continue; g[on ? 'lineTo' : 'moveTo'](x, yOf(v, top, fh, 58.5, 60.7)); on = true; } g.lineTo(X(t), yOf(f, top, fh, 58.5, 60.7)); g.stroke();
    g.fillStyle = PEN; g.beginPath(); g.arc(X(t), yOf(f, top, fh, 58.5, 60.7), 2.8, 0, 7); g.fill();
  }
}

// the whole night --------------------------------------------------------------
// kept inside the saved story, so a chapter opened again carries the paper up to that point
export class Night {
  static sample(g) {
    const m = g.m, s = g.sim, T = m.tape ??= { s: [], k: [], had: [], tr: s.trips }; if (T.s.length > 9600) return; let bits = 0; ORDER.forEach((id, i) => { if (s.b[id].on && s.running) bits |= 1 << i; });
    T.s.push(Math.round(g.min), Math.round(s.f * 100), bits, Math.max(0, MOOD.indexOf(g.audio.moodName || 'off'))); const at = T.s.length / 4 - 1;
    for (const k in SAID) { const v = k === 'oakes' ? m.cold?.oldtown : m[k]; if (v === undefined || v === false || T.had.includes(k)) continue; T.had.push(k); T.k.push([at, SAID[k][v] ?? '']); }
    if (s.trips > T.tr && s.lastDrop) T.k.push([at, '', ORDER.indexOf(s.lastDrop)]); T.tr = s.trips;
  }
  constructor(tape) { this.s = tape?.s || []; this.k = tape?.k || []; this.n = this.s.length / 4; this.sim = new Sim(); this.sim.f = (this.s[1] || 0) / 100; }
  at(i) { const q = Math.max(0, Math.min(this.n - 1, i | 0)) * 4; return this.s.slice(q, q + 4); }
  secs() { return Math.max(14, Math.min(44, this.n / 14)); }
  // puts the city back the way it was at one moment
  pose(i, dt) { const [min, f, bits, mood] = this.at(i), s = this.sim; s.running = bits > 0; s.f += (f / 100 - s.f) * Math.min(1, dt * 14); s.gen = 6; ORDER.forEach((id, k) => { const b = s.b[id]; b.on = !!(bits >> k & 1); b.bright += ((b.on ? 1 : 0) - b.bright) * Math.min(1, dt * (b.on ? 6 : 12)); }); return { min, mood: MOOD[mood] }; }
  draw(c, w, h, o = {}) {
    const d = o.d || Math.min(2, devicePixelRatio || 1), g = c.getContext('2d'), wide = w > 620, L = wide ? 104 : 74, R = 14, pw = w - L - R, head = o.title ? 74 : 0, note = head + (wide ? 48 : 34), fh = (h - head) * .2, lt = note + fh + 14, lane = (h - lt - 26) / 8, X = i => L + i / Math.max(1, this.n - 1) * pw, F = (s, z) => `${s} ${z}px "Barlow Condensed",sans-serif`;
    if (c.width !== Math.round(w * d)) c.width = Math.round(w * d); if (c.height !== Math.round(h * d)) c.height = Math.round(h * d); g.setTransform(d, 0, 0, d, 0, 0); g.fillStyle = PAPER; g.fillRect(0, 0, w, h); g.textBaseline = 'middle';
    if (o.title) { g.fillStyle = INK; g.textAlign = 'left'; g.font = '400 34px Newsreader,serif'; g.fillText('One night in Port Corran', 24, 40); g.font = F(500, 18); g.textAlign = 'right'; g.fillText('COLD LOAD   coldload.pages.dev', w - 20, 42); }
    // hours
    g.textAlign = 'center'; g.font = F(500, 13); g.lineWidth = 1; let was = null, lx = -99; for (let i = 0; i < this.n; i++) { const hr = Math.floor(this.s[i * 4] / 60); if (was !== null && hr !== was) { const x = X(i); g.strokeStyle = RULE; g.beginPath(); g.moveTo(x, note); g.lineTo(x, h - 20); g.stroke(); if (x - lx > 38) { g.fillStyle = '#4a5667'; g.fillText(`${String(hr % 24).padStart(2, '0')}:00`, x, h - 10); lx = x; } } was = hr; }
    // streets
    ORDER.forEach((id, k) => { const y = lt + k * lane; g.fillStyle = INK; g.textAlign = 'right'; g.font = F(500, wide ? 15 : 12.5); g.fillText(BLOCKS[id].name, L - 9, y + lane / 2); g.strokeStyle = 'rgba(71,97,127,.22)'; g.beginPath(); g.moveTo(L, y + lane); g.lineTo(w - R, y + lane); g.stroke(); g.fillStyle = LIT; let a = -1; for (let i = 0; i <= this.n; i++) { const on = i < this.n && this.s[i * 4 + 2] >> k & 1; if (on && a < 0) a = i; if (!on && a >= 0) { g.fillRect(X(a), y + 2, Math.max(1.5, X(Math.min(i, this.n - 1)) - X(a)), lane - 4); a = -1; } } });
    // the pen
    const y60 = yOf(60, note, fh); g.strokeStyle = 'rgba(71,97,127,.7)'; g.beginPath(); g.moveTo(L, y60); g.lineTo(w - R, y60); g.stroke(); g.fillStyle = INK; g.textAlign = 'right'; g.fillText('60 Hz', L - 9, y60);
    g.strokeStyle = PEN; g.lineWidth = 1.5; g.lineJoin = 'round'; g.beginPath(); for (let i = 0; i < this.n; i++) g[i ? 'lineTo' : 'moveTo'](X(i), yOf(this.s[i * 4 + 1] / 100, note, fh)); g.stroke();
    // what was written in the margin
    const row = [-99, -99]; g.textAlign = 'left'; g.font = `italic 400 ${wide ? 16 : 13}px Newsreader,serif`; for (const [i, t, k] of this.k) { const x = X(i); if (k !== undefined) { const y = lt + k * lane + lane / 2; g.strokeStyle = PEN; g.lineWidth = 1.8; g.beginPath(); g.moveTo(x - 4, y - 4); g.lineTo(x + 4, y + 4); g.moveTo(x + 4, y - 4); g.lineTo(x - 4, y + 4); g.stroke(); continue; } if (!t) continue; const tw = g.measureText(t).width, tx = Math.min(x + 3, w - R - tw), r = row[0] < tx ? 0 : row[1] < tx ? 1 : -1; if (r < 0) continue; const under = r === 0 && x < row[1] - 4 ? wide ? 18 : 13 : 0; row[r] = tx + tw + 8; const y = head + (wide ? 13 : 9) + r * (wide ? 18 : 13); g.fillStyle = INK; g.fillText(t, tx, y); g.strokeStyle = 'rgba(27,31,38,.45)'; g.lineWidth = 1; g.beginPath(); g.moveTo(x, y + 8 + under * 1.05); g.lineTo(x, note + fh * .3); g.stroke(); }
    if (o.at !== undefined) { const x = X(o.at); g.fillStyle = 'rgba(230,225,211,.62)'; g.fillRect(x, 0, w - x, h - 20); g.fillStyle = INK; g.fillRect(x - 1, 2, 2, h - 22); }
  }
}
