// Real-input checks: save + reload + continue, chapter list, pause menu, and holding "Close Dana's line".
import { chromium } from './pw/node_modules/playwright-core/index.mjs';
const b = await chromium.launch({ executablePath: process.env.HOME + '/Library/Caches/ms-playwright/chromium_headless_shell-1260/chrome-headless-shell-mac-arm64/chrome-headless-shell', args: ['--autoplay-policy=no-user-gesture-required'] });
const U = (process.env.URL_ || 'http://127.0.0.1:8471/') + '?test', say = (n, ok, x = '') => console.log(ok ? 'PASS' : 'FAIL', n, x);
async function save() {
  const p = await (await b.newContext({ viewport: { width: 1280, height: 720 } })).newPage(); await p.goto(U); await p.waitForSelector('#play'); say('first visit shows no continue', await p.isHidden('#cont'));
  await p.click('#play'); await p.evaluate(() => { window.__g.play(2, { milo: 'hurt', number: '5' }); }); await p.waitForTimeout(7000); await p.reload(); await p.waitForTimeout(800);
  say('continue offered after reload', await p.isVisible('#cont'), await p.innerText('#cont')); await p.click('#cont'); await p.waitForTimeout(1500);
  const s = await p.evaluate(() => [window.__g.ch, window.__g.m]); say('continues in chapter 2 with choices kept', s[0] === 2 && s[1].milo === 'hurt', JSON.stringify(s));
  await p.waitForTimeout(5000); await p.keyboard.press('Escape'); say('escape pauses', await p.evaluate(() => document.querySelector('#menu').open && window.__g.paused)); await p.click('#menu button[value=again]'); await p.waitForTimeout(800); say('restart chapter', await p.evaluate(() => window.__g.ch === 2 && !window.__g.paused));
  await p.waitForTimeout(500); await p.click('#menuB'); await p.click('#menu button[value=quit]'); await p.waitForTimeout(1500); say("leave returns to title", await p.isVisible('#play'));
  await p.evaluate(() => { window.__g.play(3, {}); }); await p.waitForTimeout(500); await p.reload(); await p.waitForTimeout(600); say('chapter list', await p.isVisible('#chaps'), (await p.innerText('#chaps')).replace(/\n/g, ' '));
}
async function hot() {
  const p = await (await b.newContext({ viewport: { width: 1280, height: 720 } })).newPage(); await p.goto(U); await p.click('#play'); await p.evaluate(() => { window.__g.play(4, {}); window.__g.speed = 4; }); let seen = false; const t0 = Date.now();
  while (Date.now() - t0 < 70000) { await p.waitForTimeout(300); const n = await p.$$('#choices.show button'); if (n.length) { await n[0].click().catch(() => {}); continue; } const h = await p.$('button.act.danger:not([disabled])'); if (h && await h.isVisible()) { seen = true; break; } if (await p.$('#panel input')) await p.evaluate(() => { const r = document.querySelector('#panel input'); r.value = (+r.value + .03) % 1; }); }
  say('held line offered', seen, await p.evaluate(() => window.__g.clockText)); if (!seen) return; await p.evaluate(() => { window.__g.speed = 1; }); const box = await (await p.$('button.act.danger')).boundingBox();
  await p.screenshot({ path: 'shots/hold-before.jpg', type: 'jpeg' }); await p.mouse.move(box.x + 30, box.y + 15); await p.mouse.down(); await p.waitForTimeout(500); await p.mouse.up(); await p.waitForTimeout(200); say('short press does nothing', !!await p.$('button.act.danger'));
  await p.mouse.down(); await p.waitForTimeout(1000); await p.screenshot({ path: 'shots/hold-mid.jpg', type: 'jpeg' }); await p.waitForTimeout(1200); await p.mouse.up(); await p.waitForTimeout(6000); say('full hold is taken', !await p.$('button.act.danger'), JSON.stringify(await p.evaluate(() => window.__g.m))); await p.screenshot({ path: 'shots/hold-after.jpg', type: 'jpeg' });
}
const only = process.argv[2]; await Promise.all([only !== 'hot' && save(), only !== 'save' && hot()].filter(Boolean).map(x => x.catch(e => say('script', false, e.message.slice(0, 300))))); await b.close();
