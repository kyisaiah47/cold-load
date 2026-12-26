import { Game, store } from './game.js'; import { CityMap } from './map.js'; import { UI, $ } from './ui.js'; import { AudioEngine } from './audio.js'; import { CHAPTERS, PEOPLE } from './story.js'; import { ORDER } from './sim.js'; import { Strip, Night } from './tape.js'; import { made } from './made.js';
const audio = new AudioEngine(), map = new CityMap($('#map')), g = new Game({ audio, map }), ui = g.ui = new UI(g), q = new URLSearchParams(location.search), body = document.body, calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
g.via = who => PEOPLE[who].via; if (q.has('speed')) g.speed = +q.get('speed') || 1; if (q.has('test')) window.__g = g;
Object.assign(audio.vol, store.get('coldload.vol') || {}); g.easy = !!store.get('coldload.easy');
const strip = new Strip($('#strip')); let show = null, about = null;      // show: the night being played back
audio.onNote = (id, d) => { strip.note(id, d); if (calm) return; map.pulse(id); if (!show && !ui.cinema) ui.brk[id].b.querySelector('.handle').animate([{ boxShadow: '0 0 0 2px #ffd596,0 0 16px 3px #ffba5c' }, { boxShadow: '0 0 0 0 transparent,0 0 16px 3px transparent' }], { duration: 520, easing: 'ease-out' }); };
let playing = false, last = performance.now();

// small feedback -------------------------------------------------------
ui.fresh = id => { const b = ui.brk[id].b; b.classList.add('fresh'); setTimeout(() => b.classList.remove('fresh'), 2500); };
ui.jolt = id => { if (g.sim.b[id].on && !calm) map.cam.z *= 1.006; };
let st; ui.sound = (t, big) => { const s = $('#sound'); s.textContent = t; s.className = 'show' + (big ? ' big-cue' : ''); clearTimeout(st); st = setTimeout(() => s.classList.remove('show'), big ? 5000 : 3600); };
ui.ringing = on => { if (on) ui.sound('The phone is ringing'); };
ui.clicks = n => { const d = document.querySelectorAll('#clickcue i'); d[1].style.display = n > 1 ? '' : 'none'; for (let i = 0; i < n; i++) setTimeout(() => { d[i].classList.remove('on'); void d[i].offsetWidth; d[i].classList.add('on'); }, 170 + i * 360); ui.sound(n === 2 ? 'Two clicks on the radio' : 'One click on the radio', true); };

// bring the machine up by ear -------------------------------------------
const holdable = (b, set) => { b.onpointerdown = e => { e.preventDefault(); b.setPointerCapture?.(e.pointerId); set(true); b.classList.add('down'); }; b.onpointerup = b.onpointercancel = () => { set(false); b.classList.remove('down'); }; b.oncontextmenu = e => e.preventDefault(); };
ui.spinUp = async () => {
  const p = ui.panel(`<div class="read"><span id="spin">0.0</span><small>Hz</small></div><div class="track"><i></i><b></b></div><button class="gate">Hold to open the gate</button><p id="spinT">Hold the button, or the space bar.</p>`), fill = p.querySelector('i'), n = $('#spin'), t = $('#spinT'), b = p.querySelector('.gate'), band = p.querySelector('.track b'); band.style.left = 59.2 / 68 * 100 + '%'; band.style.width = 1.6 / 68 * 100 + '%';
  let f = 0, hold = false, was = false, free = 0; const snd = audio.turbine(); holdable(b, v => hold = v); ui.keyHold = v => { hold = v; b.classList.toggle('down', v); };
  const off = g.each(dt => { f = hold ? Math.min(67, f + dt * (f < 40 ? 11 : f < 54 ? 6.5 : 2.6)) : Math.max(0, f - dt * (f > 61 ? 3 : 1.5)); g.sim.f = f; snd.set(f); n.textContent = f.toFixed(1); fill.style.width = f / 68 * 100 + '%'; free = hold ? 0 : free + dt; if (hold) was = true; t.textContent = f > 61 ? 'Too fast. Let her drop.' : f > 57 && hold ? 'Close now. Listen for the wobble to stop.' : was && !hold && f < 59.2 ? 'Not there yet. Hold again.' : was ? 'Rising toward the tone.' : 'Hold the button, or the space bar.'; });
  try { await g.until(() => was && !hold && free > .12 && f > 59.2 && f < 60.8); } finally { off(); snd.stop(); ui.keyHold = null; ui.panel(null); }
  g.sim.running = true; g.sim.f = 60; g.sim.cap = 26; audio.sfx('breaker');
};

// match two machines, then close ----------------------------------------
ui.sync = async () => {
  let df = -.42, ph = 2, done = false, miss = 0; const snd = audio.beatPair();
  const p = ui.panel(`<div class="sy"><button id="slow">Slower</button><svg viewBox="-90 -90 180 180" aria-hidden="true"><circle r="84" fill="#e4e0d3"/><path d="M0-82A82 82 0 0 1 26-78L20-60A64 64 0 0 0-20-60L-26-78A82 82 0 0 1 0-82" fill="#47617f"/><text y="-36" text-anchor="middle" font-family="Barlow Condensed" font-weight="600" font-size="15" fill="#1b1f26">together</text><g id="hand"><path d="M0 14L0-66" stroke="#b3261c" stroke-width="5" stroke-linecap="round"/></g><circle r="8" fill="#1b1f26"/></svg><button id="fast">Faster</button></div><button class="gate" id="tie">Close the tie</button><p id="syT"></p>`), hand = $('#hand'), t = $('#syT');
  const nudge = d => { df = Math.max(-.7, Math.min(.7, df + d)); audio.sfx('select'); }; $('#slow').onclick = () => nudge(-.07); $('#fast').onclick = () => nudge(.07);
  const close = () => { const a = Math.atan2(Math.sin(ph), Math.cos(ph)); if (Math.abs(df) < .13 && Math.abs(a) < .55 + miss * .12) done = true; else { miss++; audio.sfx('clunkback'); t.textContent = Math.abs(df) >= .13 ? 'Thrown back. The hand was turning too fast.' : 'Thrown back. Wait until the hand points straight up.'; nudge(df > 0 ? .03 : -.03); ph += 1.2; hush = 1.9; } };
  $('#tie').onclick = close; ui.keySync = k => k === 'ArrowLeft' ? nudge(-.07) : k === 'ArrowRight' ? nudge(.07) : close(); let hush = 0;
  const off = g.each(dt => { ph += df * Math.PI * 2 * dt; hush -= dt; g.sim.f = 60 + df; snd.set(ph, 60 + df); hand.setAttribute('transform', `rotate(${(ph * 180 / Math.PI) % 360})`); if (hush <= 0) t.textContent = Math.abs(df) < .13 ? 'Slow enough. Close it as the hand comes to the top.' : df < 0 ? 'Ours is behind. Bring it up.' : 'Ours is ahead. Ease it down.'; });
  try { await g.until(() => done); } finally { off(); snd.stop(); ui.keySync = null; ui.panel(null); }
  g.sim.f = 60;
};

// search the static for one click ------------------------------------------
ui.tuneFor = async () => {
  const at = Math.random() < .5 ? .22 + Math.random() * .1 : .7 + Math.random() * .12, snd = audio.staticRadio(); let since = 1.4, heard = 0;
  const p = ui.panel('<p>Dana isn\'t answering. Turn the dial and listen for her under the static.</p><input type="range" min="0" max="1" step=".005" value=".5" aria-label="Radio dial"><p id="tuT"></p>'), r = p.querySelector('input'), t = $('#tuT'); r.focus();
  const off = g.each(dt => { const c = Math.max(0, 1 - Math.abs(r.value - at) / .22), k = c * c; snd.set(k); since += dt; t.textContent = c > .8 ? 'Something is there. Hold still.' : c > .35 ? 'Clearer.' : 'Only static.'; if (c > .8 && since > 1.7) { since = 0; heard++; g.clicks(1); } });
  try { await g.until(() => heard > 1, 32); await g.wait(.9); } finally { off(); snd.stop(); ui.panel(null); }
};

// the last page -------------------------------------------------------------
ui.ending = () => {
  playing = false; const m = g.m, s = g.sim, L = [
    m.ines === 'lost' ? 'Ines Pike died on Alder Street before the light came.' : m.tank ? 'Ines Pike slept through it. A former pupil carried the oxygen up the hill.' : 'Ines Pike slept through it.',
    m.milo === 'hurt' ? 'Milo waited three hours in the elevator, in the dark.' : 'Milo reached the ninth floor and told everybody about the hum.',
    m.hospital === 'lost' ? 'Three of four patients on ventilators lived.' : "All four patients on St. Brennan's third floor lived.",
    m.dana === 'dead' ? 'Dana Voss died on the Alder span, under her own tag.' : 'Dana Voss came down off the pole at 05:20.',
    m.cold?.oldtown ? 'Mr. Oakes died in Old Town, a little after four.' : 'The care home in Old Town ran out of tea, and nothing else.',
    m.burst ? 'Two water mains burst.' : 'The water never stopped.', ...(m.fire ? [m.fire === 'out' ? 'One kitchen burned in Old Town. The row is still standing.' : 'A row of houses burned in Old Town. Everybody got out.'] : []), m.walk ? 'Three towers walked to the school together.' : 'Eastgate waited out the night in its coats.',
    m.report === 'truth' ? 'The report gives the cause as a deferred limb trim. It has two sets of initials.' : 'The report gives the cause as an ice storm.'];
  // roads not taken tonight, each one a door back into its chapter
  const F = [[!m.tank, 1, 'Sal could have asked the city for oxygen.'], [m.milo === 'hurt', 1, 'Milo needed seven seconds.'], [!m.walk, 2, 'There was one warm gym across the river.'], [!m.first, 2, 'Harker was watching how steady you ran.'], [m.fire === 'burned', 3, 'The hoses needed twenty seconds of water.'], [m.order !== 'own', 3, 'Teo asked whose initials those were.'], [m.stay === 'clear', 3, 'Walter had something to tell you.'], [m.dana === 'dead' || m.hospital === 'lost', 4, 'There was a second way into the hospital.'], [m.dana === 'safe' && m.order === 'own', 4, "Dana's line was the short way in."], [m.report !== 'truth', 5, 'The report had another answer.'], [true, 1, 'Marisol wrote your number on her hand.']].filter(x => x[0]).slice(0, 3);
  const night = new Night(m.tape), e = $('#end'); e.hidden = false; e.innerHTML = `<div class="in"><h2>Port Corran, morning</h2><p class="nums">Lowest the machine ran: ${s.lowest.toFixed(2)} Hz. Times it dropped a street: ${s.trips}.</p>${night.n > 20 ? `<figure id="score"><canvas role="img" aria-label="The whole night on one sheet of paper: the frequency of the grid, and which streets were lit when."></canvas><figcaption>Your night, as the desk wrote it down. The red pen is the machine. Each street that was lit was playing its own part, so this is also a piece of music. Nobody else has this one.</figcaption></figure><div class="go"><button class="big" id="hear">Hear your night</button><button class="line" id="keep">Save the paper</button><a class="line" id="keepS" hidden>Save the music</a></div>` : ''}<ul>${L.map(x => `<li>${x}</li>`).join('')}</ul><p>Some of this could have gone another way.</p><div class="forks">${F.map(x => `<button data-i="${x[1]}"><b>${CHAPTERS[x[1]].time}</b>${x[2]}</button>`).join('')}</div><div class="go"><button class="big" id="again">Go back to a chapter</button><button class="line" id="how2">How it was made</button></div><div class="cr"><p>COLD LOAD is fiction. The work is real: after a full blackout, a city is restarted one block at a time from a machine that can start itself, streets that have gone cold pull far more power when they return, and nobody closes a line that carries someone else's tag.</p><p>Made with AI tools, at one person's request: story and code with Claude, paintings with OpenAI image generation, voices designed from written descriptions with Qwen3-TTS. No real person's voice was copied. The hum, the score and every sound effect are generated live in your browser from the state of the grid. Typefaces: Newsreader and Barlow Condensed, SIL Open Font License.</p></div></div>`; e.scrollTop = 0;
  const paper = $('#score canvas'), ink = () => { if (e.hidden || !paper) return; const r = paper.getBoundingClientRect(); night.draw(paper, r.width, r.height); };
  if (paper) {
    document.fonts.ready.then(ink); ui.reink = ink; $('#hear').onclick = () => playBack(night);
    $('#keep').onclick = () => { const c = document.createElement('canvas'); night.draw(c, 1600, 760, { d: 1.5, title: true }); c.toBlob(b => save(b, 'my-night-in-port-corran.png')); };
  }
  for (const b of e.querySelectorAll('.forks button')) b.onclick = () => { const i = +b.dataset.i; begin(i, Game.saved()?.snaps[i]); };
  $('#how2').onclick = openMade; $('#again').onclick = () => { e.hidden = true; leave(); $('#again')?.blur(); };
};
const save = (blob, name) => { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 9000); };
addEventListener('resize', () => ui.reink?.());

// the night played back: the city, the paper and the music, in under a minute ----
async function playBack(night) {
  if (show) return; await audio.start(); const e = $('#end'), box = $('#replay'); e.hidden = true; box.hidden = false; const desk = !ui.cinema; ui.console(false); ui.route = false; ui.tieOn = false; map.fire = false; map.cam = { x: 887, y: 443, z: 1 }; map.to = { ...map.cam }; map.dawn = map.dawnTo = 0; body.classList.add('replaying');
  audio.tenseTo = audio.tense = 0; audio.leave(); audio.tempo = 2.4; audio.beat = 0; audio.due = []; const stop = audio.record(); show = { night, t: 0, len: night.secs(), tail: 8, clock: '' };
  await new Promise(ok => { show.done = ok; $('#stopR').onclick = ok; }); const full = show.t >= show.len; show = null; audio.tempo = 1; audio.due = []; audio.setMood('dawn'); audio.motifOn = 0; body.classList.remove('replaying'); box.hidden = true; e.hidden = false; if (desk) ui.console(true); map.dawnTo = 1; ui.reink?.();
  const got = await stop?.(); if (got?.blob.size && full) { const a = $('#keepS'); a.hidden = false; a.href = URL.createObjectURL(got.blob); a.download = 'my-night-in-port-corran.' + got.ext; $('#hear').textContent = 'Hear it again'; }
}
function replayFrame(dt) {
  const s = show, n = s.night, k = Math.min(1, s.t / s.len), i = k * (n.n - 1), p = n.pose(i, dt); s.t += dt;
  if (s.t > s.len && !s.end) { s.end = true; audio.setMood('dawn'); audio.playTune(true); } if (!s.end && p.mood !== s.mood) { s.mood = p.mood; audio.setMood(p.mood === 'off' ? 'night' : p.mood); }
  audio.stormLevel = map.stormy = s.end ? .15 : { storm: .9, thin: .6 }[p.mood] ?? .4; map.dawnTo = s.end || p.mood === 'dawn' ? 1 : 0;
  map.draw(n.sim, dt, ui); audio.update(n.sim, false); const c = $('#replay canvas'), r = c.getBoundingClientRect(); n.draw(c, r.width, r.height, { at: i });
  const m = p.min % 1440, t = `${String(m / 60 | 0).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`; if (t !== s.clock) $('#replay time').textContent = s.clock = t;
  if (s.t > s.len + s.tail) s.done();
}
ui.chapter = i => { ui.chapterAt = i; };
const openMade = () => { const from = $('#end').hidden ? null : $('#end'); if (from) from.hidden = true; about = made(audio, () => { about = null; if (from) { from.hidden = false; audio.setMood('dawn'); } }); }; $('#how').onclick = openMade;

// start, leave, pause ---------------------------------------------------------
async function begin(i, m) {
  body.classList.remove('titling'); $('#end').hidden = true; await audio.start(); for (const k in audio.vol) audio.setVol(k, audio.vol[k]); playing = true; last = performance.now(); setPaused(false); document.activeElement?.blur(); audio.quiet(); g.play(i, m);
}
function leave() { audio.quiet(); g.stop(); playing = false; g.sim.reset(); audio.setMood('off'); ui.console(false); ui.uncard(); body.classList.add('titling'); front(); }
function front() {
  const s = Game.saved(), c = $('#cont'), nav = $('#chaps'); c.hidden = !(s && s.at > 0); if (s?.at > 0) { c.textContent = `Go on from ${CHAPTERS[s.at].time}, ${CHAPTERS[s.at].title}`; c.onclick = () => begin(s.at, s.snaps[s.at]); $('#play').textContent = 'Start the night again'; } else $('#play').textContent = 'Sit down at the desk';
  const have = s ? Object.keys(s.snaps).map(Number) : []; nav.hidden = have.length < 2; nav.innerHTML = ''; for (const i of have) { const b = document.createElement('button'); b.innerHTML = `<b>${CHAPTERS[i].time}</b>${CHAPTERS[i].title}`; b.onclick = () => begin(i, s.snaps[i]); nav.append(b); }
}
function setPaused(v) { g.paused = v; if (audio.ctx) v ? audio.ctx.suspend() : audio.ctx.resume(); }
const menu = $('#menu'); const openMenu = () => { if (!playing || menu.open) return; setPaused(true); for (const k of ['voice', 'music', 'fx']) $('#v-' + k).value = audio.vol[k]; $('#easy').checked = g.easy; menu.returnValue = ''; menu.showModal(); };
for (const k of ['voice', 'music', 'fx']) $('#v-' + k).oninput = e => { audio.setVol(k, +e.target.value); store.set('coldload.vol', audio.vol); };
$('#easy').onchange = e => { g.easy = g.sim.easy = e.target.checked; store.set('coldload.easy', g.easy); };
$('#menuB').onclick = openMenu; menu.onclose = () => { const v = menu.returnValue; setPaused(false); if (v === 'again') begin(g.ch, Game.saved()?.snaps[g.ch]); if (v === 'quit') leave(); };
document.addEventListener('visibilitychange', () => { if (document.hidden && !q.has('test')) openMenu(); }); $('#play').onclick = () => begin(0, {}); $('#caller').onclick = () => g.skip();

// keys and touch -----------------------------------------------------------------
addEventListener('keydown', e => {
  if (!playing || menu.open || e.metaKey || e.ctrlKey) return; const n = '12345678'.indexOf(e.key);
  if (e.key === 'Escape' || e.key === 'p') { e.preventDefault(); openMenu(); return; }
  const pick = 'abc'.indexOf(e.key.toLowerCase()); if (ui.askOpts && pick >= 0) { ui.pickN?.(pick); return; }
  if (ui.keyHold && e.key === ' ') { e.preventDefault(); if (!e.repeat) ui.keyHold(true); return; }
  if (ui.keySync && ['ArrowLeft', 'ArrowRight', ' '].includes(e.key)) { e.preventDefault(); if (!e.repeat) ui.keySync(e.key); return; }
  if (e.key === ' ' && !e.target.closest?.('button,input')) { e.preventDefault(); g.skip(); return; }
  if (n >= 0 && !e.repeat) g.press(ORDER[n]);
});
addEventListener('keyup', e => { if (e.key === ' ' && ui.keyHold) { e.preventDefault(); ui.keyHold(false); } }); addEventListener('blur', () => ui.keyHold?.(false));
let down = null; const cv = $('#map'); cv.onpointerdown = e => { down = { x: e.clientX, y: e.clientY, l: e.clientX, d: 0 }; }; cv.onpointermove = e => { if (down && e.buttons) { map.drag(e.clientX - down.l); down.d += Math.abs(e.clientX - down.l); down.l = e.clientX; } else { const r = cv.getBoundingClientRect(), id = map.pick(e.clientX - r.left, e.clientY - r.top); map.hot = id && g.sim.b[id].shown && !ui.cinema ? id : null; ui.ghost = map.hot; cv.style.cursor = map.hot ? 'pointer' : ''; } };
cv.onpointerup = e => { if (down && down.d < 8) { const r = cv.getBoundingClientRect(), id = map.pick(e.clientX - r.left, e.clientY - r.top); if (id && !ui.cinema && playing) g.press(id); } down = null; if (e.pointerType !== 'mouse') { map.hot = null; ui.ghost = null; } }; cv.onpointerleave = () => { map.hot = null; };

// frame ------------------------------------------------------------------------------
// draws every frame on a quick machine, and half as often once frames start arriving late
const TEST = /[?&]test(?!=film)/.test(location.search); let clock = '', facet = 0, wait = 0, avg = .016, slow = false; function frame(now) { requestAnimationFrame(frame); const dt = Math.min(.1, (now - last) / 1000); last = now; if (about) { about(now); return; } if (show) { replayFrame(dt); return; } if (playing) g.frame(dt); if (!g.paused && !body.classList.contains('titling')) { avg += (dt - avg) * .02; if (!slow && avg > .024) { slow = true; map.dmax = 1; } wait += dt; if (wait >= (TEST ? .095 : slow ? .03 : 0)) { map.draw(g.sim, wait, ui); wait = 0; } ui.frame(g.sim); if (!ui.cinema) strip.draw(g.time, g.sim.f); if (g.clockText !== clock) $('#clock').textContent = clock = g.clockText; if (ui.who && (facet += dt) > .3) { facet = 0; ui.face(ui.who); } } if (audio.ctx && !g.paused && !(!playing && $('#end').hidden)) { audio.tenseTo = g.pressure; audio.update(g.sim, g.asking); } }
map.load().then(() => requestAnimationFrame(frame)); front();
