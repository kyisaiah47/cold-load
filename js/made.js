// "How it was made": the words the voices came from, the painting under the painting, and the desk as an instrument.
import { Sim, ORDER, BLOCKS } from './sim.js'; import { PEOPLE } from './story.js'; import { Strip } from './tape.js';
const CAST = [
  ['dana', 'eb248573', 'dana-dark', 'A woman in her late forties, power line crew chief. Low, slightly hoarse alto, dry and unhurried, tired but steady, speaking close into a handheld radio.'],
  ['walter', '71a17a0c', 'walter-lit', 'A man of seventy-nine, gentle, thin and slightly shaky tenor, polite and embarrassed to be a bother, retired school teacher. Small pauses, holding worry back.'],
  ['marisol', '6c665ec5', 'marisol-lit', 'A woman in her late thirties, charge nurse on night shift. Slight Spanish warmth in the accent, quick, precise, controlled stress, speaks low so patients cannot hear.'],
  ['june', '2c346f12', 'june-lit', 'A girl of about twelve, small clear voice, serious and brave, trying to sound older than she is, speaking softly in the dark on a phone.'],
  ['sal', 'd1e18e37', 'sal', 'A man in his sixties, late night community radio host. Warm, deep, gravelly baritone, close to the microphone, wry, slow pacing.'],
  ['grace', 'e6415f12', 'grace-lit', 'A woman of about sixty, night manager of a care home. Soft, low, with a gentle West African accent, very polite, worried but composed.'],
];
export function made(audio, onClose) {
  const e = document.querySelector('#made'), sim = new Sim(); sim.running = true; sim.f = 60; let alive = true, talk = null, t = 0, last = performance.now();
  e.innerHTML = `<div class="in"><button class="line" id="madeX">Back</button><h2>How it was made</h2><p class="lede">One person's request, and AI tools for the rest: Claude wrote the story and the code, OpenAI image generation painted the city, and Qwen3-TTS spoke the lines on a home computer. Nothing you hear was recorded.</p>
  <h3>The voices began as descriptions</h3><p>No actor and no real person's voice was copied. Each voice was made from the words below, then kept for the whole night. The radio and telephone sound is added live, as you play.</p>
  <div class="cast">${CAST.map(([id, , img, d], i) => `<button data-i="${i}"><img src="a/img/${img}.webp" alt="" loading="lazy"><span><b>${PEOPLE[id].name}</b>${d}<em>Hear the voice</em></span></button>`).join('')}</div>
  <h3>One city, painted twice</h3><p>The same view exists dark and lit. The game keeps the two exactly on top of each other and lets the light through street by street, which is why any street can be on or off at any moment.</p>
  <div class="two"><img src="a/img/city-dark.webp" alt="The city dark" loading="lazy"><img src="a/img/city-lit.webp" alt="The city lit" loading="lazy"><input type="range" min="0" max="100" value="50" aria-label="Slide between the dark and the lit painting"></div>
  <h3>The desk is an instrument</h3><p>There is no music file. The home note is the hum of a power grid, sixty cycles a second. One beat is one second. Each street adds one player, and when the grid sags, the pitch and the time sag with it. Light a few streets, then pull the machine down.</p>
  <div class="inst">${ORDER.map(id => `<button data-id="${id}" aria-pressed="false">${BLOCKS[id].name}</button>`).join('')}</div><label class="sag"><span id="sagT">60.00 Hz</span><input type="range" min="58.4" max="60" step=".02" value="60" aria-label="Frequency of the grid"></label><canvas id="strip2" aria-hidden="true"></canvas></div>`;
  e.hidden = false; e.scrollTop = 0; const $ = s => e.querySelector(s), strip = new Strip($('#strip2')), was = audio.onNote, mood = audio.moodName;
  const hush = () => { talk?.stop(); talk = null; e.querySelectorAll('.cast .on').forEach(b => b.classList.remove('on')); };
  e.querySelectorAll('.cast button').forEach(b => b.onclick = async () => { const again = b.classList.contains('on'); hush(); if (again) return; await audio.start(); const [id, key] = CAST[b.dataset.i], buf = await audio.load(key); if (!buf || !alive) return; b.classList.add('on'); const me = talk = audio.speak(buf, PEOPLE[id].via); me.done.then(() => { if (talk === me) hush(); }); });
  const two = $('.two'), cut = v => two.style.setProperty('--cut', v + '%'); $('.two input').oninput = x => cut(x.target.value); cut(50);
  e.querySelectorAll('.inst button').forEach(b => b.onclick = async () => { await audio.start(); audio.setMood('night'); audio.sfx(sim.b[b.dataset.id].on ? 'open' : 'breaker'); const s = sim.b[b.dataset.id]; s.on = !s.on; s.bright = s.on ? 1 : 0; b.setAttribute('aria-pressed', s.on); });
  let want = 60; $('.sag input').oninput = x => { want = +x.target.value; $('#sagT').textContent = want.toFixed(2) + ' Hz'; };
  audio.onNote = (id, d) => { strip.note(id, d); e.querySelector(`[data-id=${id}]`)?.animate([{ boxShadow: '0 0 0 2px #ffd596' }, { boxShadow: '0 0 0 2px transparent' }], 480); };
  const close = () => { alive = false; hush(); audio.onNote = was; audio.setMood(mood || 'off'); e.hidden = true; e.innerHTML = ''; removeEventListener('keydown', esc); onClose(); }, esc = k => { if (k.key === 'Escape') close(); }; $('#madeX').onclick = close; addEventListener('keydown', esc); $('#madeX').focus();
  return now => { const dt = Math.min(.1, (now - last) / 1000); last = now; t += dt; sim.f += (want - sim.f) * Math.min(1, dt * 5); if (audio.ctx) audio.update(sim, false); strip.draw(t, sim.f); };
}
