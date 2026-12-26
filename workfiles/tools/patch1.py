import re
def ed(p,prs):
    s=open(p).read()
    for a,b in prs:
        assert s.count(a)==1,(p,s.count(a),a[:70]); s=s.replace(a,b)
    open(p,'w').write(s)
ed('next/js/story.js',[
("Feel her lean? Every block you close leans on the machine. Let her stand back up before you ask again.","Feel her lean? A cold street pulls hardest in the first few seconds. That's the big number on the label. Let her stand back up before you ask again."),
("Alder's seven. Harbor's five. You can do that sum.","Alder wants thirteen to start and seven to keep. Harbor's five. You can do that sum."),
# elevator: progress is kept, wording is right, advice follows the board
("tj.note = `Moving. ${Math.ceil(Math.max(0, 7 - elevator))} seconds to a floor`;","tj.note = `Moving. ${secs(7 - elevator)} to a floor`;"),
("else if (moved) { moved = false; elevator = 0; g.fx('elevatorStop'); tj.note = 'Stopped between floors'; }","else if (moved) { moved = false; g.fx('elevatorStop'); tj.note = `Stopped between floors. ${secs(7 - elevator)} to go`; }"),
("  let up = false, moved = false;\n","""  let up = false, moved = false, warmed = false;
  g.onTrip = id => {
    if (id !== 'eastgate' || up || warmed || Object.values(sim.b).some(b => b.on && b.id !== 'hospital')) return false;
    warmed = true; g.bg(async () => { await g.wait(.8); await g.say('dana', "That was the cold in the walls. Every try warms them a little, so the next one pulls less. Let her stand back up to sixty, then go again."); });
    return true;
  };
"""),
("""        hint = true; g.bg(() => g.say('dana', "Eastgate's twelve, and hungrier when it's cold. You haven't got it. Unless you put out everything but the hospital, just for a breath."));""",
"""        hint = true;
        if (Object.values(sim.b).some(b => b.on && b.id !== 'hospital' && b.id !== 'eastgate')) g.bg(() => g.say('dana', "Eastgate's twelve, and hungrier when it's cold. You haven't got it. Unless you put out everything but the hospital, just for a breath."));"""),
("""        else await g.say('walter', "Oh. There's the lamp. And there she goes, the machine, I can hear it breathing.");""",
"""        else { await g.say('walter', "Oh. There's the lamp. And there she goes, the machine, I can hear it breathing."); await g.say('walter', "It fills the little tank while it runs. So any time you can give us is a help."); }"""),
("""        await g.say('walter', "Then good night to you. We'll leave the porch lamp switched on, so you'll know us when you see us.");""",
"""        if (lit(g, 'alder')) await g.say('walter', "Then good night to you. We'll leave the porch lamp switched on, so you'll know us when you see us.");
        else await g.say('walter', "Then good night to you. It's dark on the street again, but I've left the porch lamp switched on. You'll know us when it comes back.");"""),
("  stopWatch(); g.goal(null); g.action('sal', null);\n  await g.wait(1.5);","""  stopWatch(); g.goal(null); g.action('sal', null); g.onTrip = null;
  const home = () => lit(g, 'hospital') && (m.tank || m.ines === 'lost' || lit(g, 'alder'));
  if (!home()) {
    if (!lit(g, 'hospital')) g.goal("Close St. Brennan's again.");
    else { g.goal('Light Alder Street again.'); g.bg(() => g.say('dana', "Don't leave Alder dark. That little tank won't see her to morning.")); }
    if (!await g.until(() => home() && steady(g), 50) && !home()) {
      if (m.ines === 'safe' && !lit(g, 'alder')) { m.tank = true; await g.say('walter', "There's a man at my door with a tank under his coat. I taught him fractions."); }
    }
    g.goal(null);
  }
  await g.wait(1.5);"""),
("const steady = g =>","const secs = s => { const n = Math.max(1, Math.ceil(s)); return n === 1 ? '1 second' : n + ' seconds'; };\nconst steady = g =>"),
# reasons on greyed buttons
("""    tank = 38;
  });""","""    tank = 38;
  }, { why: 'Sal needs Radio Hill lit' });"""),
("""and walk over together.");
  });""","""and walk over together.");
    if (!m.surge) g.goal('Eastgate is at the school now. Keep the School, Alder Street and Old Town above 45°F.');
  }, { why: 'Light Radio Hill and the School first' });"""),
("    g.goal('The ring is closed. Now close St. Brennan\\'s.');\n  });","    g.goal('The ring is closed. Now close St. Brennan\\'s.');\n  }, { why: 'Open every breaker but Radio Hill first' });"),
# water chapter: a second problem instead of a lull
("g.clockRun(80 / 150);","g.clockRun(80 / 132);"),("while (t < 150) {","while (t < 132) {"),
("called = false, sald = false;\n","called = false, sald = false, graced = false;\n"),
("t > 62 && !called","t > 50 && !called"),
("""Spend it on somebody else."); }""","""Spend it on somebody else."); if (!m.surge) g.goal(`The Waterworks can go dark now. Keep ${m.walk ? 'the School, Alder Street and Old Town' : 'every home'} above 45°F.`); }"""),
("""    await coldCheck(g);
  }
  if (!m.water)""","""    if (t > 74 && !m.surge) {
      m.surge = true; await g.ring(); g.look('hospital', 1.2, 4);
      await g.say('marisol', "It's Marisol. People are walking in out of the cold, and I've plugged in every heater we own. We'll pull five more for the next hour. I'm not turning anyone away.");
      sim.b.hospital.mw += 5; sim.tempRate = 1.25; g.ui.refresh(); g.look(null, 1, 4);
      g.goal("St. Brennan's needs five more for an hour. Some streets have to go dark. Take turns, and keep them above 45°F.");
    }
    if (t > 100 && !graced && !m.cold?.oldtown) {
      graced = true; await g.ring();
      if (lit(g, 'oldtown')) {
        await g.say('grace', "It's Grace. The heat's come round to us. Mister Oakes would like to know how long we get.");
        await g.ask([['turn', 'Until somebody else is colder.'], ['long', "I can't promise you anything."]]);
        await g.say('grace', "Then I'll fill every hot water bottle in the building.");
      } else await g.say('grace', "It's Grace. We're all in the one room now. Mister Oakes says he's been colder than this, at sea. He's ninety-one.");
    }
    await coldCheck(g);
  }
  if (!m.water)"""),
("There's slush in the intake. You're going to lose the second gate again.","There's slush in the intake, and it's going to choke that second gate. You'll be back to thirty-one."),
("Ten to three. This is the long part.","Three o'clock. This is the long part."),
])
ed('next/js/game.js',[
("  async ask(options, o) { const gen = this.gen; await this.talk; if (gen !== this.gen) throw new Stop(); this.asking","  // a question waits for a hand that is busy on the breakers, so it never lands in the middle of a switch\n  async ask(options, o) { const gen = this.gen, busy = () => this.time - (this.lastPress ?? -9) < 1.4 || (this.sim.running && this.sim.f < 59.3); await this.talk; if (gen !== this.gen) throw new Stop(); await this.until(() => !busy(), 7); await this.talk; this.asking"),
("if (this.paused || this.asking || this.done || !b.shown) return; this.touched = true;","if (this.paused || this.done || !b.shown) return; if (this.asking) { this.audio.sfx('deny'); this.ui.note('Answer first. The city holds still while you do.'); return; } this.touched = true; this.lastPress = this.time;"),
("this.ui.jolt?.(id); if (this.sim.protect","this.ui.jolt?.(id); if (this.onTrip?.(id)) { this.lastTrip = this.time; return; } if (this.sim.protect"),
("this.asking = false; this.onEarly = null; this.capGoal","this.asking = false; this.onEarly = this.onTrip = null; this.lastPress = -9; this.capGoal"),
("this.steps.clear(); this.onEarly = null; this.rate","this.steps.clear(); this.onEarly = this.onTrip = null; this.rate"),
])
ed('next/js/ui.js',[
("""aria-hidden="true">${i + 1}</span>${label}`""","""aria-hidden="true">${'ABC'[i]}</span>${label}`"""),
("""'<small>Hold to close</small>' : ''}`)""","""'<small>Hold to close</small>' : o.why ? `<small class="why">${o.why}</small>` : ''}`)"""),
])
ed('next/js/main.js',[
("if (ui.askOpts && n >= 0) { ui.pickN?.(n); return; }","const pick = 'abc'.indexOf(e.key.toLowerCase()); if (ui.askOpts && pick >= 0) { ui.pickN?.(pick); return; }"),
("ui.sound = t => { const s = $('#sound'); s.textContent = t; s.className = 'show'; clearTimeout(st); st = setTimeout(() => s.className = '', 2600); };","ui.sound = (t, big) => { const s = $('#sound'); s.textContent = t; s.className = 'show' + (big ? ' big-cue' : ''); clearTimeout(st); st = setTimeout(() => s.classList.remove('show'), big ? 5000 : 3600); };"),
("ui.sound(n === 2 ? 'Two clicks on the radio' : 'One click on the radio')","ui.sound(n === 2 ? 'Two clicks on the radio' : 'One click on the radio', true)"),
])
ed('next/style.css',[
("#sound{position:absolute;right:22px;top:84px;font-style:italic;color:#c4d0df;opacity:0;transition:opacity .4s;text-shadow:0 1px 6px #000}","#sound{position:absolute;right:22px;top:84px;font-size:19px;color:var(--ice);background:rgba(8,13,21,.86);padding:7px 13px;border-radius:3px;opacity:0;transition:opacity .4s;pointer-events:none}#sound.big-cue{right:auto;left:50%;top:calc(38% + 34px);transform:translateX(-50%);font-size:25px;padding:9px 18px;white-space:nowrap}"),
(".act.danger{border-color",".act small.why{color:#a9b8ca;font-size:15px}.act:not(:disabled) .why{display:none}\n.act.danger{border-color"),
(".brk .nm{font-weight:600;font-size:20px;white-space:nowrap}",".brk .nm{font-weight:600;font-size:19px;letter-spacing:-.005em;white-space:nowrap}"),
(".brk{padding-left:36px;padding-right:4px}.brk .nm{font-size:18px}",".brk{padding-left:34px;padding-right:6px}.brk .nm{font-size:17px}"),
("font-size:17px}#sound{right:14px;top:14px;right:76px}","font-size:17px}#sound{top:96px;right:10px;font-size:17px}#sound.big-cue{font-size:21px}"),
])
for f in ['tools/lines.py','tools/pack.py']:
    s=open(f).read(); s=s.replace("open('build/js/story.js')","open(os.environ.get('BUILD','build')+'/js/story.js')") if 'lines' in f else s.replace("'build/a/v'","V").replace("'build/a/v/manifest.json'","V+'/manifest.json'").replace("'build/a/v/'+f","V+'/'+f").replace("f'build/a/v/{k}.m4a'","f'{V}/{k}.m4a'").replace("os.makedirs(V","V=os.environ.get('BUILD','build')+'/a/v'; os.makedirs(V"); open(f,'w').write(s)
s=open('tools/bot.mjs').read(); s=s.replace("'../build/js/game.js'","`../${B}/js/game.js`").replace("'../build/js/sim.js'","`../${B}/js/sim.js`")
s=s.replace("import { Game, store } from `../${B}/js/game.js`; import { ORDER } from `../${B}/js/sim.js`;","const B = process.env.BUILD || 'build', { Game, store } = await import(`../${B}/js/game.js`), { ORDER } = await import(`../${B}/js/sim.js`);").replace("let room = s.cap - 17","let room = s.cap - 3 - b.hospital.mw"); open('tools/bot.mjs','w').write(s)
