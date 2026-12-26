// The desk: meter, breakers, callers, choices. Plain DOM, so keyboards and screen readers work.
import { ORDER, BLOCKS } from './sim.js';
import { PEOPLE } from './story.js';
export const $ = s => document.querySelector(s);
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html !== undefined) e.innerHTML = html; return e; };

export class UI {
  constructor(g) {
    this.g = g; this.brk = {}; this.cinema = true; this.tieOn = false; this.route = false; this.showTemps = false; this.timers = new Set(); this.acts = new Map();
    const row = $('#breakers');
    ORDER.forEach((id, i) => {
      const b = el('button', 'brk', `<span class="key" aria-hidden="true">${i + 1}</span><span class="handle" aria-hidden="true"><i></i></span><span class="nm">${BLOCKS[id].name}</span><span class="pull"></span><span class="temp"></span>`);
      b.dataset.id = id; b.hidden = true; b.onclick = () => g.press(id);
      b.onpointerenter = e => { if (e.pointerType === 'mouse') this.ghost = id; }; b.onpointerleave = () => { this.ghost = null; }; b.onfocus = () => { if (b.matches(':focus-visible')) this.ghost = id; }; b.onblur = () => { this.ghost = null; };
      row.append(b); this.brk[id] = { b, pull: b.querySelector('.pull'), temp: b.querySelector('.temp'), last: '' };
    });
    this.needle = $('#needle'); this.hz = $('#hz'); this.bar = $('#bar'); this.segs = {}; for (const id of ORDER) { const s = el('i', 'seg'); this.bar.append(s); this.segs[id] = s; } this.gh = el('i', 'ghost'); this.bar.append(this.gh); this.capEl = $('#cap'); this.loadText = $('#loadtext');
    let d = ''; for (let f = 57; f <= 61.001; f += .1) { const a = this.angle(f) * Math.PI / 180, big = Math.abs(f - Math.round(f)) < .01, r = big ? 66 : 71; d += `<line x1="${100 + Math.sin(a) * r}" y1="${96 - Math.cos(a) * r}" x2="${100 + Math.sin(a) * 78}" y2="${96 - Math.cos(a) * 78}" class="${big ? 'maj' : 'min'}"/>`; if (big) d += `<text x="${100 + Math.sin(a) * 54}" y="${100 - Math.cos(a) * 54}">${Math.round(f)}</text>`; } $('#ticks').innerHTML = d;
    const arc = (a, b, r = 82) => { const p = f => { const t = this.angle(f) * Math.PI / 180; return `${100 + Math.sin(t) * r} ${96 - Math.cos(t) * r}`; }; return `M${p(a)}A${r} ${r} 0 0 1 ${p(b)}`; }; $('#zlow').setAttribute('d', arc(57, 58.7)); $('#zok').setAttribute('d', arc(59.7, 60.3));
  }
  angle(f) { return (Math.max(56.9, Math.min(61.1, f)) - 59) * 33; }
  console(on) { this.cinema = !on; document.body.classList.toggle('cinema', !on); }
  temps(on) { this.showTemps = on; }
  refresh() { for (const id of ORDER) this.brk[id].last = ''; }
  frame(sim) {
    const f = sim.running || sim.f > 1 ? sim.f : 0; this.shake = sim.running && f < 59.2 ? (Math.random() - .5) * (59.2 - f) * 3 : 0;
    this.needle.style.transform = `rotate(${(this.angle(f) + this.shake).toFixed(2)}deg)`; const hz = f.toFixed(2); if (hz !== this.lastHz) { this.hz.textContent = hz; this.lastHz = hz; } const st = !sim.running ? 'off' : f < 58.7 ? 'bad' : f < 59.3 ? 'warn' : 'ok'; if (st !== this.lastSt) { document.body.dataset.grid = st; this.lastSt = st; }
    const scale = Math.max(sim.cap, sim.load(), 20) * 1.12; let total = 0;
    for (const id of ORDER) {
      const b = sim.b[id], r = this.brk[id], p = sim.pull(id), now = Math.round(p); if (b.on) total += p; this.segs[id].style.width = (b.on ? p / scale * 100 : 0).toFixed(2) + '%';
      const ghost = !b.on && this.ghost === id && !r.b.hidden; if (ghost) { this.gh.style.width = (p / scale * 100).toFixed(2) + '%'; }
      const temp = this.showTemps && b.t !== null && !(b.empty) ? Math.round(b.t) : null, key = [b.shown, b.on, b.line, now, temp, b.locked, b.empty].join(); if (key === r.last) continue; r.last = key;
      r.b.hidden = r.b.disabled = !b.shown; r.b.ariaHidden = b.shown ? null : 'true'; r.b.setAttribute('aria-pressed', b.on); r.b.className = `brk ${b.on ? 'on' : ''} line-${b.line} ${temp !== null && temp < 48 ? 'cold' : ''}`;
      r.pull.innerHTML = b.line === 'tag' ? "Dana's tag" : b.line === 'down' ? 'Line down' : b.line === 'work' ? 'Crew on line' : b.on ? `<b>${now}</b> MW` : now > b.mw ? `<b>${now}</b> then ${b.mw}` : `<b>${b.mw}</b> MW`;
      r.temp.textContent = temp !== null ? `${temp}°` : ''; r.b.setAttribute('aria-label', `${b.name}, ${b.on ? 'on' : 'off'}, ${now} megawatts${temp !== null ? `, ${temp} degrees indoors` : ''}`);
    }
    if (!this.ghost || sim.b[this.ghost].on) this.gh.style.width = 0;
    this.capEl.style.left = (sim.cap / scale * 100).toFixed(2) + '%'; const lt = sim.running ? `<b>${Math.round(total)}</b> of ${Math.round(sim.cap)} MW` : 'No power'; if (lt !== this.lastLt) { this.loadText.innerHTML = lt; this.lastLt = lt; } this.bar.classList.toggle('over', total > sim.cap + .5);
    for (const t of this.timers) { t.fill.style.transform = `scaleX(${Math.max(0, t.left / t.total)})`; t.n.textContent = t.note; t.e.classList.toggle('late', t.left < t.total * .3); }
    for (const a of this.acts.values()) { const ok = a.when(); if (a.ok !== ok) { a.ok = ok; a.b.disabled = !ok; } }
  }
  goal(t) { const e = $('#goal'); if (t) e.textContent = t; e.classList.toggle('show', !!t); }
  note(t, bad) { const n = $('#note'); n.textContent = t; n.className = 'show' + (bad ? ' bad' : ''); clearTimeout(this.nt); this.nt = setTimeout(() => n.className = '', 4200); }
  caption(who, text) {
    const c = $('#caller'); if (!who) { c.classList.remove('show'); this.who = null; return; } const p = PEOPLE[who]; this.who = who;
    $('#who').textContent = p.name; $('#job').textContent = p.job; $('#line').textContent = text; this.face(who); c.dataset.via = p.via; c.classList.add('show');
  }
  face(who) { const sim = this.g.sim, live = { marisol: 'hospital', june: 'eastgate', grace: 'oldtown', bram: 'water', walter: 'alder' }[who]; let n = PEOPLE[who].img; if (live) n += sim.b[live].on && sim.running ? '-lit' : '-dark'; else if (who === 'dana' || who === 'teo') n += '-dark'; const src = `a/img/${n}.webp`, i = $('#face'); if (i.getAttribute('src') !== src) i.src = src; }
  ask(options, o = {}) {
    return new Promise(res => {
      const box = $('#choices'); box.innerHTML = ''; box.classList.toggle('report', !!o.report); if (o.report) box.append(el('p', 'rh', '<b>Morning report</b><span>Port Corran, January 18</span><em>Cause of failure, Alder Street:</em>'));
      options.forEach(([id, label], i) => { const b = el('button', 'choice', `<span class="key" aria-hidden="true">${'ABC'[i]}</span>${label}`); b.onclick = () => { if (this.pickN === null) return; this.pickN = null; box.classList.remove('show'); this.g.audio.sfx('select'); box.innerHTML = ''; res(id); }; box.append(b); });
      this.pickN = i => box.querySelectorAll('button')[i]?.click(); box.classList.add('show'); document.body.classList.add('asking'); this.askOpts = options;
    }).finally(() => { this.askOpts = null; document.body.classList.remove('asking'); });
  }
  clearAsk() { $('#choices').innerHTML = ''; $('#choices').classList.remove('show'); document.body.classList.remove('asking'); this.askOpts = null; this.pickN = null; }
  timer(who, label, secs) { const e = el('div', 'timer', `<span>${label}</span><small></small><i><b></b></i>`); $('#timers').append(e); const t = { who, total: secs, left: secs, note: '', e, fill: e.querySelector('b'), n: e.querySelector('small'), end: () => { this.timers.delete(t); e.classList.add('gone'); setTimeout(() => e.remove(), 700); } }; this.timers.add(t); return t; }
  action(id, label, when, cb, o = {}) {
    const old = this.acts.get(id); if (old) { old.b.remove(); this.acts.delete(id); } if (!label) return; const b = el('button', 'act' + (o.danger ? ' danger' : ''), `<i></i><span>${label}</span>${o.danger ? '<small>Hold to close</small>' : o.why ? `<small class="why">${o.why}</small>` : ''}`); const a = { b, when, ok: null, cb };
    if (o.danger) { let h = null; const down = e => { if (h || (e.key && e.key !== 'Enter' && e.key !== ' ')) return; e.preventDefault(); b.classList.add('holding'); h = setTimeout(() => { h = null; b.classList.remove('holding'); cb(); }, 1800); }, up = () => { clearTimeout(h); h = null; b.classList.remove('holding'); }; b.onpointerdown = down; b.onpointerup = b.onpointerleave = b.onpointercancel = up; b.onkeydown = down; b.onkeyup = up; }
    else b.onclick = () => { this.g.audio.sfx('select'); cb(); };
    $('#actions').append(b); this.acts.set(id, a);
  }
  clear() { this.goal(null); this.caption(null); this.clearAsk(); for (const t of [...this.timers]) t.end(); for (const k of [...this.acts.keys()]) this.action(k, null); this.route = false; this.panel(null); }
  panel(html) { const p = $('#panel'); p.innerHTML = html || ''; p.classList.toggle('show', !!html); document.body.classList.toggle('paneled', !!html); document.body.style.setProperty('--pan', p.offsetHeight + 'px'); return p; }
  async card(time, title, n) { const c = $('#card'); c.innerHTML = `<b>${time}</b><span>${title}</span>`; c.classList.add('show'); }
  uncard() { $('#card').classList.remove('show'); }
}
