// How far does each sound stand out from what is already playing? Records the final mix before and during each one.
// node tools/loud.mjs URL OUTDIR
import { chromium } from './pw/node_modules/playwright-core/index.mjs'; import fs from 'fs';
const [url, out] = process.argv.slice(2); fs.mkdirSync(out, { recursive: true });
const b = await chromium.launch({ executablePath: process.env.HOME + '/Library/Caches/ms-playwright/chromium_headless_shell-1260/chrome-headless-shell-mac-arm64/chrome-headless-shell', args: ['--autoplay-policy=no-user-gesture-required'] });
const p = await b.newPage(); p.on('pageerror', e => console.log('ERR', e.message)); await p.goto(url + '?test'); await p.waitForSelector('#play'); await p.waitForTimeout(800); await p.click('#play');
const r = await p.evaluate(async () => {
  const g = window.__g, A = g.audio, W = s => new Promise(k => setTimeout(k, s * 1000)); await W(1); g.stop(); const s = g.sim; s.reset?.(); for (const id of ['harbor', 'radio', 'hospital']) { s.b[id].shown = true; s.b[id].on = true; s.b[id].bright = 1; } s.running = true; s.f = 60; s.cap = 26; A.setMood('night'); A.stormLevel = .4; A.hushUntil = 0;
  const N = A.ctx.createScriptProcessor(4096, 2, 1), rate = A.ctx.sampleRate; let buf = []; N.onaudioprocess = e => { const l = e.inputBuffer.getChannelData(0), r = e.inputBuffer.getChannelData(1), m = new Float32Array(l.length); for (let i = 0; i < l.length; i++) m[i] = (l[i] + r[i]) / 2; buf.push(m); }; A.out.connect(N); N.connect(A.ctx.destination);
  setInterval(() => { s.f = 60; A.update(s, false); }, 16); await W(5);
  const enc = () => { const n = buf.reduce((a, x) => a + x.length, 0), f = new Float32Array(n); let o = 0; for (const x of buf) { f.set(x, o); o += x.length; } buf = []; const u = new Uint8Array(f.buffer); let t = ''; for (let i = 0; i < u.length; i += 8192) t += String.fromCharCode(...u.subarray(i, i + 8192)); return btoa(t); };
  const res = { rate, s: {} }, L = { bed: () => { }, clicks1: () => A.clicks(1), clicks2: () => A.clicks(2), ring: () => A.ring(1), tone: () => { if (/case 'tone'/.test(A.sfx)) { A.sfx('tone'); setTimeout(() => A.refOff?.(), 2600); } else { const t = A.turbine(); setTimeout(() => t.stop(), 2600); } } };
  for (const k of ['breaker', 'open', 'trip', 'crack', 'arc', 'elevator', 'elevatorStop', 'ding', 'saw']) L[k] = () => A.sfx(k);
  for (const id of ['harbor', 'radio', 'hospital', 'alder', 'eastgate', 'water', 'school', 'oldtown']) L['lit ' + id] = () => A.sfx('lit', id);
  for (const k in L) { buf = []; await W(2); L[k](); await W(3); res.s[k] = enc(); await W(1.6); } return res;
});
for (const k in r.s) fs.writeFileSync(`${out}/${k.replace(' ', '_')}.f32`, Buffer.from(r.s[k], 'base64')); fs.writeFileSync(out + '/rate', String(r.rate)); await b.close();
