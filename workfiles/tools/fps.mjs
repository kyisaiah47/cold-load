// how many pictures a second the game really draws, per browser and window size
import { chromium } from './pw/node_modules/playwright-core/index.mjs';
const PW = process.env.HOME + '/Library/Caches/ms-playwright/', full = PW + 'chromium-1260/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing', shell = PW + 'chromium_headless_shell-1260/chrome-headless-shell-mac-arm64/chrome-headless-shell';
for (const [n, exe, w, h, args] of [['shell', shell, 1920, 1080, []], ['new', full, 1920, 1080, ['--headless=new']], ['new-gpu', full, 1920, 1080, ['--headless=new', '--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist']], ['new-gpu-720', full, 1280, 720, ['--headless=new', '--use-angle=metal', '--enable-gpu']]]) {
  const b = await chromium.launch({ executablePath: exe, args: [...args, '--autoplay-policy=no-user-gesture-required'] }), p = await b.newPage({ viewport: { width: w, height: h } });
  await p.goto('http://127.0.0.1:8472/?test'); await p.waitForSelector('#play'); await p.waitForTimeout(900); await p.click('#play'); await p.evaluate(() => { window.__g.play(2); }); await p.waitForTimeout(3000);
  const r = await p.evaluate(() => new Promise(ok => { let n = 0, t = performance.now(), L = t, w = 0; const f = q => { n++; w = Math.max(w, q - L); L = q; q - t > 6000 ? ok([Math.round(n / 6), Math.round(w)]) : requestAnimationFrame(f); }; requestAnimationFrame(f); }));
  const gl = await p.evaluate(() => { const g = document.createElement('canvas').getContext('webgl'); const e = g?.getExtension('WEBGL_debug_renderer_info'); return e ? g.getParameter(e.UNMASKED_RENDERER_WEBGL) : 'none'; });
  console.log(n, w + 'x' + h, 'fps', r[0], 'slowest gap ms', r[1], gl); await b.close();
}
