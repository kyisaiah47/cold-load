// The night, chapter by chapter. Each chapter is one async function that reads like a script.
// g.say lines are literal so tools/lines.py can find them and voice them.

export const PEOPLE = {
  dana:    { name: 'Dana Voss',      job: 'Line crew, truck seven',  via: 'radio', img: 'dana' },
  teo:     { name: 'Teo',            job: 'Apprentice, truck seven', via: 'radio', img: 'tag' },
  marisol: { name: 'Marisol Quint',  job: "Charge nurse, St. Brennan's", via: 'phone', img: 'marisol' },
  walter:  { name: 'Walter Pike',    job: '14 Alder Street',         via: 'phone', img: 'walter' },
  june:    { name: 'June',           job: 'Middle tower, Eastgate',  via: 'phone', img: 'june' },
  sal:     { name: 'Sal',            job: 'On air, 91.3',            via: 'air',   img: 'sal' },
  cole:    { name: 'Cole Harker',    job: 'Regional control',        via: 'phone', img: 'cole' },
  bram:    { name: 'Bram',           job: 'Waterworks',              via: 'phone', img: 'bram' },
  grace:   { name: 'Grace',          job: 'Care home, Old Town',     via: 'phone', img: 'grace' },
};

export const CHAPTERS = [
  { id: 'start', title: 'Black start',  time: '21:40', run: blackStart },
  { id: 'waits', title: 'Who waits',    time: '22:20', run: whoWaits },
  { id: 'water', title: 'Water',        time: '00:40', run: water },
  { id: 'october', title: 'October',    time: '02:50', run: october },
  { id: 'tag',   title: 'The tag',      time: '04:50', run: tag },
  { id: 'sixty', title: 'Sixty',        time: '06:25', run: sixty },
];

// What the city looks like when a chapter begins, so any chapter can be replayed.
export const SETUP = {
  start:   { on: [], cap: 0, open: [] },
  waits:   { on: ['harbor', 'radio'], cap: 26, open: ['harbor', 'radio'] },
  water:   { on: ['radio', 'hospital', 'alder'], cap: 26, open: ['harbor', 'radio', 'hospital', 'alder', 'eastgate'], t: { alder: 58, eastgate: 55, school: 50, oldtown: 54 } },
  october: { on: ['radio', 'hospital', 'alder', 'school'], cap: 40, open: ['harbor', 'radio', 'hospital', 'alder', 'eastgate', 'water', 'school', 'oldtown'], t: { alder: 57, eastgate: 54, school: 55, oldtown: 55 } },
  tag:     { on: ['radio', 'hospital', 'school'], cap: 31, open: ['harbor', 'radio', 'hospital', 'alder', 'eastgate', 'water', 'school', 'oldtown'], t: { alder: 50, eastgate: 51, school: 56, oldtown: 52 } },
  sixty:   { on: ['radio', 'hospital'], cap: 31, open: ['harbor', 'radio', 'hospital', 'alder', 'eastgate', 'water', 'school', 'oldtown'], t: { alder: 47, eastgate: 48, school: 52, oldtown: 48 } },
};

const lit = (g, id) => g.sim.b[id].on;
const secs = s => { const n = Math.max(1, Math.ceil(s)); return n === 1 ? '1 second' : n + ' seconds'; };
const steady = g => g.sim.f > 59.75;
async function sal(g, fn) { if (lit(g, 'radio')) await fn(); }

/* 1 ------------------------------------------------------------------ */
async function blackStart(g) {
  const { sim, m } = g;
  sim.allOn(); g.ui.console(false); g.look(null, 1.0); g.music('evening');
  await g.wait(1);
  await g.say('sal', "Ninety-one point three, this is Sal, on Radio Hill. Twenty to ten on a Sunday. It's been raining ice since supper, so you stay where you are, and I'll stay where I am.");
  await g.wait(.3);
  await g.say('sal', "Here's the one we always finish on.");
  g.motif(); g.look('oldtown', 1.12, 14);
  await g.wait(6);
  g.fx('crack'); g.look('tie', 1.25, 2); await g.wait(1.1);
  g.fx('surge'); await g.wait(.5);
  g.look(null, 1.0, 4);
  await g.blackout();
  await g.wait(3.4);
  g.ui.console(true); g.clockRun(.2, '22:12');
  g.clicks(2); await g.wait(1.4);
  await g.say('dana', "Desk, this is Dana, truck seven. Tell me it's just my street.");
  await g.ask([['whole', "It's the whole city, Dana."], ['only', "I can't see one light from here."]]);
  await g.say('dana', "Okay. Then it's you and me and whoever's awake.");
  await g.say('dana', "The line to Regional is on the ground up in the pass. Nobody can start us from outside, so Tidewater has to start itself.");
  g.look('plant', 1.35, 3); g.fx('tone');
  await g.say('dana', "Hold the gate open and listen. There's a tone in the desk, sixty cycles. Bring the machine up until it sounds like the tone, then let go.");
  g.goal('Hold the gate. Let go when the machine matches the tone at 60.');
  await g.spinUp();
  sim.cap = 26;
  g.goal(null);
  await g.say('dana', "There she is. That's sixty. Whatever you do tonight, you keep her there.");
  g.unlock('harbor'); g.look('harbor', 1.2, 3);
  g.goal('Close the Harbor breaker.');
  g.bg(() => g.say('dana', "Now give her something to push. Harbor's small. Close Harbor."));
  await g.until(() => lit(g, 'harbor'));
  g.goal(null);
  await g.wait(2.5);
  await g.say('dana', "Feel her lean? A cold street pulls hardest in the first few seconds. That's the big number on the label. Let her stand back up before you ask again.");
  await g.until(() => steady(g), 8);
  g.unlock('radio'); g.look('radio', 1.25, 3);
  g.goal('Close Radio Hill.');
  await g.until(() => lit(g, 'radio'));
  g.goal(null); await g.wait(2);
  g.ui.note('Every street you light plays its own part. The pen on the desk writes it down.');
  await g.say('sal', "Hello? Well. There's a light on my board. This is Sal, on Radio Hill. If you can hear this, you've got batteries, and you've got company.");
  g.look('hospital', 1.1, 5);
  await g.say('dana', "Trust Sal to be first. Now listen. I'm going under a dead line in a minute, and I won't have hands for this radio.");
  await g.say('dana', "So. Two clicks, I'm clear of the line. One click, I'm not. No clicks, you don't know, so you don't touch it. Say it back.");
  const c = await g.ask([['right', 'Two, clear. One, not clear. Nothing, I wait.'], ['go', 'Two clicks means go.']]);
  if (c === 'go') await g.say('dana', "No. Two means I'm clear. Go is your word. Don't put that one on me.");
  else await g.say('dana', "Good. That's the job. The rest is weather.");
  m.rule = c;
}

/* 2 ------------------------------------------------------------------ */
async function whoWaits(g) {
  const { sim, m } = g;
  g.music('night'); g.look('hospital', 1.25, 4); g.clockRun(.12, '22:58');
  await g.wait(1.5); await g.ring();
  await g.say('marisol', "Third floor at Saint Brennan's, this is Marisol Quint. Generator one never started. Generator two is coughing.");
  await g.say('marisol', "I have four people on ventilators. Give me a number I can write on my hand.");
  m.number = await g.ask([['5', 'Five minutes.'], ['10', 'Ten minutes.'], ['none', "I don't know yet."]]);
  if (m.number === 'none') await g.say('marisol', "All right. Then I'll write that.");
  await g.say('dana', "I'm on the hospital feeder. There's a branch through it as thick as my leg. Don't you close until you hear me.");
  g.unlock('hospital'); sim.b.hospital.line = 'work';
  g.goal('Dana is on the hospital line. Wait for two clicks, then close St. Brennan\'s.');
  let early = false;
  g.onEarly = () => { early = true; };
  g.dread(.55); g.fx('saw');
  await g.untilOr(() => early, 4.2); if (!early) { g.dread(.8); g.clicks(1); await g.untilOr(() => early, 2.4); if (!early) { g.fx('saw'); await g.untilOr(() => early, 3.6); } }
  if (early) {
    m.early = true; g.fx('arc'); await g.wait(1.2);
    await g.say('dana', "Open! Open it! That was my line.");
    await g.wait(1);
    await g.say('dana', "I'm all right. I felt that in my teeth. One is not two, Desk. Nothing is not two.");
    await g.wait(5);
  }
  g.onEarly = null; sim.b.hospital.line = 'ok'; g.clicks(2);
  g.goal('Two clicks. Dana is clear. Close St. Brennan\'s.');
  await g.until(() => lit(g, 'hospital') && sim.b.hospital.since > 3 && sim.f > 59.3);
  g.goal(null); g.relief();
  if (m.number === '5') await g.say('marisol', "You said five. It was seven. I squeezed a bag by hand for the difference. Next time give me the ugly number.");
  else if (m.number === '10') await g.say('marisol', "You said ten and it was seven. I'll take that all night long.");
  else await g.say('marisol', "It was seven minutes. Thank you for not making one up.");
  await g.say('dana', "That's Tidewater near the top. Twenty-six megawatts, and not one more. You can't give everybody everything tonight.");
  g.unlock('alder'); g.look('alder', 1.3, 4);
  await g.ring();
  await g.say('walter', "Hello? Oh, good. A person. I'm sorry to trouble you. My name is Walter Pike, I'm on Alder Street.");
  await g.say('walter', "It's my wife, Ines. Her oxygen machine runs off the wall, and the wall has stopped. There's a little tank. The needle's in the red, but only just.");
  const tw = g.timer('walter', "Ines's tank", 165);
  g.unlock('eastgate'); g.look('eastgate', 1.3, 4);
  await g.ring();
  await g.say('june', "Hi. It's June. I'm in the middle tower on Eastgate. The elevator stopped, and my brother's in it.");
  await g.say('june', "He's six. He's singing, so he's not scared yet. The man here says it only needs a few seconds of power to reach a floor.");
  const tj = g.timer('june', 'Milo in the elevator', 150);
  g.look(null, 1, 4);
  g.goal('Alder Street: hold it lit. Eastgate: seven seconds is enough. Drop others to make room.');
  let elevator = 0, held = 0, asked = false, tank = 0, hint = false;
  g.action('sal', 'Ask Sal to find an oxygen tank', () => lit(g, 'radio'), async () => {
    asked = true; g.action('sal', null);
    await g.say('sal', "This is Sal. I need somebody near Alder Street who has a spare oxygen tank. Not in the morning. Put your boots on now.");
    tank = 38;
  }, { why: 'Sal needs Radio Hill lit' });
  g.bg(async () => { await g.wait(6); await g.say('dana', "Alder wants thirteen to start and seven to keep. Harbor's five. You can do that sum."); });
  let up = false, moved = false, warmed = false;
  g.onTrip = id => {
    if (id !== 'eastgate' || up || warmed || Object.values(sim.b).some(b => b.on && b.id !== 'hospital')) return false;
    warmed = true; g.bg(async () => { await g.wait(.8); await g.say('dana', "That was the cold in the walls. Every try warms them a little, so the next one pulls less. Let her stand back up to sixty, then go again."); });
    return true;
  };
  const stopWatch = g.each(dt => {
    if (!m.milo && !up) {
      if (lit(g, 'eastgate')) { if (!moved) { moved = true; g.fx('elevator'); } elevator += dt; tj.note = `Moving. ${secs(7 - elevator)} to a floor`; if (elevator >= 7) { up = true; g.fx('ding'); } }
      else if (moved) { moved = false; g.fx('elevatorStop'); tj.note = `Stopped between floors. ${secs(7 - elevator)} to go`; }
    }
    if (!m.ines) { if (lit(g, 'alder') && sim.f > 58.9) { held += dt; tw.note = 'Her machine is starting'; } else { held = Math.max(0, held - dt * 3); tw.note = ''; } if (asked && tank > 0) { tank -= dt; if (tank <= 0) m.tank = true; } }
  });
  while (!(m.ines && m.milo)) {
    await g.tick();
    if (!m.milo) {
      if (up) {
        m.milo = 'safe'; tj.end(); g.relief(); g.goal(m.ines ? null : 'Now hold Alder Street lit. Drop others to make room.');
        await g.say('june', "It moved! The doors are, hang on. Milo. Milo, come here.");
        await g.say('june', "He says it hummed. He wants to know if that was you.");
      } else if (tj.left <= 0) {
        m.milo = 'hurt'; tj.end(); g.goal(m.ines ? null : 'Now hold Alder Street lit. Drop others to make room.');
        await g.say('june', "He stopped singing. I'm going to keep talking to the door until the fire people come.");
      } else if (!hint && tj.left < 105) {
        hint = true;
        if (Object.values(sim.b).some(b => b.on && b.id !== 'hospital' && b.id !== 'eastgate')) g.bg(() => g.say('dana', "Eastgate's twelve, and hungrier when it's cold. You haven't got it. Unless you put out everything but the hospital, just for a breath."));
      }
    }
    if (!m.ines) {
      if (held > 9 || m.tank) {
        m.ines = 'safe'; tw.end(); g.relief(); g.action('sal', null); g.goal(m.milo ? null : 'Eastgate: seven seconds is enough. Drop others to make room.');
        if (m.tank) await g.say('walter', "There's a man at my door with a tank under his coat. I taught him fractions.");
        else { await g.say('walter', "Oh. There's the lamp. And there she goes, the machine, I can hear it breathing."); await g.say('walter', "It fills the little tank while it runs. So any time you can give us is a help."); }
        await g.say('walter', "Thank you. Who do I say thank you to?");
        await g.ask([['desk', 'Desk. Everybody just says Desk.'], ['awake', "Somebody who's awake."]]);
        if (lit(g, 'alder')) await g.say('walter', "Then good night to you. We'll leave the porch lamp switched on, so you'll know us when you see us.");
        else await g.say('walter', "Then good night to you. It's dark on the street again, but I've left the porch lamp switched on. You'll know us when it comes back.");
      } else if (tw.left <= 0 && !tw.late) {
        tw.late = true; tw.end();
        await g.say('walter', "The needle's on the pin. I'm holding her up. She breathes better when I hold her up.");
        g.goal('Light Alder Street now.');
        const ok = await g.until(() => lit(g, 'alder') || m.tank, 40);
        if (ok) held = 9; else {
          m.ines = 'lost'; g.action('sal', null); g.hush(6);
          await g.wait(3);
          await g.say('walter', "Desk? You can stop hurrying now. Thank you. You can see to somebody else.");
        }
      }
    }
  }
  stopWatch(); g.goal(null); g.action('sal', null); g.onTrip = null;
  const home = () => lit(g, 'hospital') && (m.tank || m.ines === 'lost' || lit(g, 'alder'));
  if (!home()) {
    if (!lit(g, 'hospital')) g.goal("Close St. Brennan's again.");
    else { g.goal('Light Alder Street again.'); g.bg(() => g.say('dana', "Don't leave Alder dark. That little tank won't see her to morning.")); }
    if (!await g.until(() => home() && steady(g), 50) && !home()) {
      if (m.ines === 'safe' && !lit(g, 'alder')) { m.tank = true; await g.say('walter', "There's a man at my door with a tank under his coat. I taught him fractions."); }
    }
    g.goal(null);
  }
  await g.wait(1.5);
  await sal(g, () => g.say('sal', "Somebody just asked me what the Desk looks like. I've no idea. I picture a lamp, and a hand, and nobody saying thank you. So, thank you."));
  await g.wait(1);
}

/* shared: rotation ---------------------------------------------------- */
const HOMES = ['alder', 'eastgate', 'school', 'oldtown'];
async function coldCheck(g) {
  const { sim, m } = g; m.cold ??= {};
  const h = sim.b.hospital;
  if (!h.on && h.since > 9 && !m.dark1) { m.dark1 = true; await g.say('marisol', "We're on batteries again up here. Desk, I can't take a turn. I have four people who can't take a turn."); return true; }
  if (!h.on && h.since > 40 && m.dark1 && !m.dark2) { m.dark2 = true; await g.say('marisol', "I'm squeezing a bag by hand again and I'm counting out loud so you can hear it. One. Two. Put us back."); return true; }
  for (const id of HOMES) {
    const b = sim.b[id];
    if (b.t < 45 && !m.cold[id] && !b.empty) {
      m.cold[id] = true;
      if (id === 'alder') await (m.ines === 'lost'
        ? g.say('walter', "It's gone very cold in here. I don't much mind it.")
        : g.say('walter', "I can see my breath, Desk, and I can see hers. I'd rather not see hers."));
      if (id === 'eastgate') await g.say('june', "There's ice on the inside of the windows. We've got all the coats on. Is it going to come back?");
      if (id === 'school') await g.say('dana', "They're bringing people out of the school. It's colder in that gym than it is in the truck.");
      if (id === 'oldtown') await g.say('grace', "It's Grace again. Mister Oakes has stopped shivering. I know that isn't good. Please.");
      return true;
    }
  }
}

/* 3 ------------------------------------------------------------------ */
async function water(g) {
  const { sim, m } = g;
  g.music('night'); g.look('water', 1.3, 4); g.clockRun(.42, '02:28');
  await g.say('dana', "We've got the ice off Tidewater's second gate. That gives you forty, if she holds.");
  g.capTo(40);
  g.unlock('water');
  await g.ring();
  await g.say('bram', "Bram, at the waterworks. My pumps have been down three hours, and it's nineteen degrees out. The mains start to freeze about now.");
  await g.say('bram', "Once they freeze, they burst. Then it's not tonight's trouble. It's April's.");
  const tb = g.timer('bram', 'Mains freezing', 60);
  g.goal('Close the Waterworks and keep it running.');
  const ok = await g.until(() => lit(g, 'water') && sim.b.water.since > 3, 60);
  tb.end(); if (ok) g.relief();
  if (ok) await g.say('bram', "There's pressure. God, that's a good noise. Give me an hour of that, and then you can have it back.");
  else { m.burst = true; await g.say('bram', "That's the first one gone. I heard it go, under the street. Put me on anyway. Save the rest."); }
  g.unlock('oldtown'); g.look('oldtown', 1.25, 4);
  await g.ring();
  await g.say('grace', "This is Grace, at the care home in Old Town. I have five residents and every blanket we own. Is there a list we can be on?");
  g.unlock('school'); g.look('school', 1.25, 4);
  await g.say('june', "It's June. The heat's off in all three towers and there's a lot of little kids. Somebody said go to the school. But the school's dark too.");
  g.look(null, 1, 4);
  sim.tempRate = 1.7; g.ui.temps(true);
  g.goal('Keep every home above 45°F. You can\'t light them all. Take turns.');
  await g.say('dana', "So take turns. But a street that's been dark comes back hungry. The colder it got, the harder it pulls. Never bring back two at once.");
  g.action('walk', 'Ask Sal to walk Eastgate to the school', () => lit(g, 'radio') && lit(g, 'school'), async () => {
    g.action('walk', null); m.walk = true; sim.b.eastgate.empty = true;
    await g.say('sal', "Eastgate, this is Sal. The school gym has lights and it has heat. Knock on the door next to yours, and walk over together.");
    if (!m.surge) g.goal('Eastgate is at the school now. Keep the School, Alder Street and Old Town above 45°F.');
  }, { why: 'Light Radio Hill and the School first' });
  let t = 0, wet = 0, told = false, called = false, sald = false, graced = false;
  const trips0 = sim.trips; g.each(dt => { if (lit(g, 'water')) wet += dt; });
  while (t < 132) {
    const dt = await g.tick(); t += dt;
    if (wet > 62 && !told) { told = true; m.water = 'ok'; await g.say('bram', "That's my hour. She'll hold warm till morning. Spend it on somebody else."); if (!m.surge) g.goal(`The Waterworks can go dark now. Keep ${m.walk ? 'the School, Alder Street and Old Town' : 'every home'} above 45°F.`); }
    if (t > 26 && !sald) { sald = true; await sal(g, () => g.say('sal', "If your lights are off, it's because somebody else's are on. That's the deal tonight. Yours will come round.")); }
    if (t > 50 && !called) {
      called = true; await g.ring();
      await g.say('cole', "Desk, this is Harker, at Regional. We'll have a line through the pass by morning. I've sixty megawatts to lend, and nine other cities asking. Tell me why you're first.");
      m.harker = await g.ask([['hospital', 'I have a hospital hanging on one machine.'], ['steady', "Because I'll be at sixty when you call."], ['die', 'Because people are going to die here.']]);
      const clean = sim.trips - trips0 < 2;
      if (m.harker === 'steady' && clean) { m.first = true; await g.say('cole', "I've been watching your trace. It's cleaner than mine. All right. You're first, if you're still standing."); }
      else if (m.harker === 'steady') await g.say('cole', "I've been watching your trace. It looks like somebody falling down stairs. Steady it, and we'll see.");
      else if (m.harker === 'hospital') { m.first = clean; await g.say('cole', "So do four of the nine. But I've written it down."); }
      else await g.say('cole', "They're going to die in all of them. Give me something I can use.");
    }
    if (t > 74 && !m.surge) {
      m.surge = true; await g.ring(); g.look('hospital', 1.2, 4);
      await g.say('marisol', "It's Marisol. People are walking in out of the cold, and I've plugged in every heater we own. We'll pull five more for the next hour. I'm not turning anyone away.");
      sim.b.hospital.mw += 5; sim.tempRate = 2.1; g.ui.refresh(); g.look(null, 1, 4);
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
  if (!m.water) { m.water = wet > 35 ? 'ok' : 'burst'; if (m.water === 'burst') m.burst = true; }
  sim.tempRate = 0; g.clockRun(0); g.goal(null); g.action('walk', null);
  await g.say('dana', "You're getting the feel of it. I can hear it in the wires from here.");
  await g.wait(1);
}

/* 4 ------------------------------------------------------------------ */
async function october(g) {
  const { sim, m } = g;
  g.music('storm'); g.storm(1); g.look('plant', 1.25, 4); g.ui.temps(true);
  await g.wait(1.5);
  await g.say('dana', "Here comes the second half of it. There's slush in the intake, and it's going to choke that second gate. You'll be back to thirty-one.");
  g.capTo(31, 14);
  g.goal('Tidewater is failing back to 31. Keep turning the city through it.');
  g.look(null, 1, 4); sim.tempRate = 2.7; sim.warm = .22; g.clockRun(.42, '04:42');
  let t = 0, wet = 0, tf = null; const done = {};
  g.each(dt => { if (tf && lit(g, 'water') && sim.f > 58.9) { wet += dt; tf.note = `Water on it. ${secs(20 - wet)} more`; } else if (tf) tf.note = wet ? 'The hoses have gone soft' : ''; });
  const at = (k, s) => t > s && !done[k] && (done[k] = true);
  while (t < 168 || tf) {
    const dt = await g.tick(); t += dt;
    if (at('sal', 16)) await sal(g, () => g.say('sal', "Three o'clock. This is the long part. If you're sitting up with somebody, you're doing it right."));
    if (at('gust', 28)) {
      const id = ['school', 'oldtown', 'eastgate', 'harbor', 'water'].find(k => lit(g, k));
      if (id) { g.fx('crack'); await g.wait(.5); g.trip(id); g.look(id, 1.2, 1.5); g.bg(async () => { await g.wait(4); g.look(null, 1, 4); }); }
    }
    if (at('teo', 40)) {
      g.clicks(1); await g.wait(1);
      await g.say('teo', "Desk? It's Teo. The apprentice. Dana's up the pole. I found something in the truck and I don't know who to ask.");
      await g.say('teo', "It's a work order. October ninth. Trim the limbs over the Alder line. It says deferred. It's got your initials on it.");
      m.order = await g.ask([['own', 'Those are my initials.'], ['money', "There wasn't money for it."], ['later', 'Not now, Teo.']]);
      if (m.order === 'own') await g.say('teo', "Okay. I just thought it would be somebody I'd never met.");
      if (m.order === 'money') await g.say('teo', "It says that too. It says forty-one hundred dollars.");
      if (m.order === 'later') await g.say('teo', "Right. Sorry. Right.");
    }
    if (at('limb', 66)) {
      g.look('alder', 1.35, 2); await g.wait(1); g.fx('crack'); await g.wait(.35); g.fx('arc');
      sim.b.alder.line = 'down'; g.trip('alder', true); g.ui.refresh();
      await g.wait(1.6);
      await g.say('dana', "That's the limb. That's the Alder limb. It's taken the whole span down with it.");
      if (m.order === 'own') await g.say('dana', "I wrote that order, Desk. I could have walked it upstairs and stood there. I didn't. So that's two of us.");
      else await g.say('dana', "I wrote that order. I know what it says.");
      sim.b.alder.empty = true; g.look(null, 1, 5);
    }
    if (at('walter', 86)) {
      await g.ring();
      if (m.ines === 'lost') await g.say('walter', "It's Walter Pike. I'm not calling for anything. I only didn't want to sit here with it so quiet.");
      else await g.say('walter', "It's only Walter. No emergency. The street's gone dark again, but a neighbor brought us a full tank, and Ines is asleep. I'm just sitting up.");
      m.stay = await g.ask([['stay', 'Stay on the line, Walter.'], ['clear', 'I have to keep this line clear.']]);
      if (m.stay === 'stay') {
        await g.say('walter', "I taught at that school for thirty-eight years. I had nearly every child on this street.");
        await g.say('walter', "At night I'd look out, and I could tell you who was still up. The Okafors. The Dunns. And one at the corner who never slept, and went to work for the power company.");
        await g.say('walter', "I've wondered, tonight, if that was you.");
        m.corner = await g.ask([['yes', 'That was me.'], ['no', "It's a big company, Walter."]]);
        if (m.corner === 'yes') await g.say('walter', "Well. You got your sums right in the end. I'll let you work.");
        else await g.say('walter', "Yes. I expect it is. I'll let you work.");
      } else await g.say('walter', "Of course. Of course you do. Good night.");
    }
    if (at('fire', 108)) {
      g.map.fire = true; g.look('oldtown', 1.3, 3); await g.ring();
      await g.say('bram', "It's Bram. There's a kitchen on fire in Old Town, somebody's candle. The engine's standing there, and the hydrant's dry. I need my pumps for half a minute.");
      g.look(null, 1, 4); tf = g.timer('bram', 'Fire in Old Town', 62);
      g.goal('Old Town is burning. The hoses need the Waterworks. Decide who goes dark for it.');
    }
    if (tf && (wet >= 20 || tf.left <= 0)) {
      m.fire = wet >= 20 ? 'out' : 'burned'; tf.end(); tf = null; g.goal('Keep the homes above 45°F until morning. Take turns.');
      if (m.fire === 'out') { g.relief(); g.map.fire = false; await g.say('bram', "That's got it. It took one kitchen. It was going to take the whole row."); }
      else { await g.say('bram', "It's through the roof. They got everybody out. They're standing in the road in blankets, watching it go."); g.map.fire = false; }
    }
    await coldCheck(g);
  }
  sim.tempRate = 0; g.clockRun(0); g.goal(null);
  await g.wait(1);
}

/* 5 ------------------------------------------------------------------ */
async function tag(g) {
  const { sim, m } = g;
  g.music('thin'); g.storm(.7); g.clockRun(.06, '05:04'); sim.tempRate = 1.2; g.look('alder', 1.35, 5); g.ui.temps(true);
  sim.b.alder.line = 'tag'; sim.b.alder.empty = true; g.ui.refresh();
  await g.wait(1.5);
  await g.say('dana', "Desk, Teo and I are on the Alder span. My tag's on the switch. That line belongs to me until I say so.");
  await g.ask([['yours', "It's yours. I won't touch it."]]);
  await g.say('dana', "Good. Going quiet now. I need both hands."); g.dread(.4);
  g.look(null, 1, 6);
  await g.wait(9);
  g.fx('crack'); await g.wait(.6); g.look('hospital', 1.4, 1.5);
  sim.b.hospital.line = 'down'; g.trip('hospital', true); g.fx('arc'); g.ui.refresh();
  g.hush(4); await g.wait(3);
  await g.ring();
  await g.say('marisol', "We've gone dark. The batteries on the ventilators say six minutes, and they always lie.");
  const tm = g.timer('marisol', 'Ventilator batteries', 95);
  g.route(true);
  g.goal('Two ways into St. Brennan\'s. The short way is the line Dana is standing on.');
  let ring = false, hot = false, called = false, spoke = false;
  const others = () => Object.values(sim.b).filter(b => b.on && b.id !== 'radio' && b.id !== 'hospital');
  g.action('call', 'Call Dana', () => true, async () => {
    called = true; g.action('call', null);
    await g.tuneFor();
    g.goal('One click.');
  });
  g.action('ring', 'Close the ring, the long way round', () => others().length === 0, () => {
    ring = true; g.action('ring', null); g.fx('breaker'); sim.b.hospital.line = 'ok'; g.route('ring'); g.action('hot', null); g.action('call', null); sim.b.hospital.mw += 4; g.ui.refresh();
    g.goal('The ring is closed. The long way costs four more, all night. Close St. Brennan\'s.');
  }, { why: 'Open every breaker but Radio Hill first' });
  g.action('hot', "Close Dana's line", () => true, () => { hot = true; }, { danger: true });
  g.bg(async () => {
    await g.wait(16); if (ring || hot) return;
    await sal(g, () => g.say('sal', "This is Sal. The Desk may put us all in the dark now, on purpose. It'll be for the hospital. So find a hand, and hold on to it."));
  });
  g.bg(async () => { await g.wait(48); if (!ring && !hot) g.goal('The ring needs every home dark first. The short line needs nothing but your hand.'); });
  while (!hot && !(ring && lit(g, 'hospital') && sim.b.hospital.since > 2.5) && !(tm.left <= 0 && spoke)) {
    await g.tick();
    if (tm.left <= 0 && !spoke) {
      spoke = true; m.hospital = 'lost'; tm.end();
      await g.say('marisol', "They're flat. We're squeezing by hand. I have four patients and three pairs of hands.");
      await g.until(() => hot || (ring && lit(g, 'hospital') && sim.b.hospital.since > 2.5), 60);
    }
  }
  g.goal(null); for (const k of ['call', 'ring', 'hot']) g.action(k, null);
  tm.end();
  if (hot) {
    m.dana = 'dead'; g.dread(0); g.route(false); sim.tempRate = 0; g.clockRun(.6, '05:20');
    sim.b.hospital.line = 'ok'; sim.close('hospital'); g.fx('breaker'); await g.wait(.25);
    g.fx('arc'); g.look('alder', 1.5, 1); g.hush(26);
    await g.wait(6);
    g.clicks(1); await g.wait(3);
    await g.say('teo', "Desk.");
    await g.wait(1.2);
    await g.say('teo', "Desk, she was still on it.");
    await g.wait(2.5);
    await g.say('teo', "I'm with her. I'm not leaving her. Please don't turn anything else on.");
    await g.wait(3);
    if (m.hospital !== "lost") await g.say("marisol", "We have power. All four. What did that cost you? You've gone very quiet.");
    await g.wait(2);
    return;
  }
  g.dread(0); g.look('hospital', 1.3, 3); g.route('kept'); sim.tempRate = 0; g.clockRun(1.1, '05:20');
  if (!lit(g, 'hospital')) { sim.b.hospital.line = 'ok'; for (const b of others()) sim.open(b.id); sim.close('hospital'); }
  if (m.hospital === 'lost') await g.say('marisol', "I had four. I have three. Don't say anything. Just keep it on.");
  else { m.hospital = 'safe'; g.relief(); await g.say('marisol', "Lights. Lights. I have all four. I have all four of them."); }
  g.look('alder', 1.35, 6); g.hush(9);
  await g.wait(8);
  g.clicks(2); await g.wait(2.2);
  m.dana = 'safe';
  if (called) {
    await g.say('dana', "Desk. I heard you calling. I had both hands on the wire and one finger free.");
    await g.say('dana', "One finger. One click.");
    await g.ask([['heard', 'I heard it.'], ['almost', 'I almost closed it, Dana.']]).then(async c => {
      if (c === 'almost') await g.say('dana', "I know. I've sat at that desk. You didn't.");
      else await g.say('dana', "I hoped you would. It's a small noise.");
    });
  } else await g.say('dana', "Desk. We're both down, and we're both cold. You kept off my line. Thank you.");
  await g.say('dana', "The tag's in my pocket. Alder's yours again.");
  sim.b.alder.line = 'ok'; sim.b.alder.empty = false; g.ui.refresh(); g.goal('Close Alder Street.');
  await g.until(() => lit(g, 'alder') && sim.b.alder.since > 3, 40);
  g.goal(null); await g.wait(2);
}

/* 6 ------------------------------------------------------------------ */
async function sixty(g) {
  const { sim, m } = g;
  const guide = m.dana === 'dead' ? 'teo' : 'dana';
  g.storm(.15); g.music('thin'); g.look('tie', 1.3, 5); g.clockRun(.2, '07:04');
  sim.b.alder.line = 'ok'; sim.b.alder.empty = false; sim.b.hospital.line = 'ok'; g.ui.refresh();
  await g.wait(1.5); await g.ring();
  if (m.first) await g.say('cole', "Desk, it's Harker. The line through the pass is standing, and you're still at sixty. I said first. Bring your machine up to meet mine.");
  else { g.clock('07:05'); g.clockRun(.05, '07:09'); await g.say('cole', "Desk, it's Harker. You weren't first. But the line is standing, and it's your turn. Bring your machine up to meet mine."); }
  if (guide === 'dana') await g.say('dana', "You'll hear two machines. When they disagree, they throb. Nudge ours until the throb goes slow, then close at the top of the swell.");
  else await g.say('teo', "Dana told me how this goes. You'll hear two machines. When they disagree, they throb. Nudge ours until it goes slow, then close at the top of the swell.");
  g.goal('Slow the throb. Close the tie at the top of the swell.');
  await g.sync();
  g.goal(null); g.fx('breaker'); g.tie(true); g.capTo(91, 3);
  await g.wait(1.5);
  await g.say('cole', "There you are. You have sixty from me. Go and wake them up.");
  g.music('dawn'); g.dawn(true); g.look(null, 1, 6);
  for (const id of Object.keys(sim.b)) g.unlock(id);
  sim.b.eastgate.empty = false; g.ui.refresh();
  g.goal('Bring them all home.');
  await g.until(() => sim.count() === 8 && sim.f > 59.6);
  g.done = true; g.goal(null); g.motif(); sim.warm = .3; sim.tempRate = 1.6;
  await g.wait(9);
  g.clock('07:10');
  await g.ring();
  g.look('hospital', 1.15, 8);
  if (m.hospital === 'lost') await g.say('marisol', "It's shift change. I'm going to go and sit with a family now. I wanted to hear somebody who was up all night too.");
  else await g.say('marisol', "It's shift change. I washed the writing off my hand. I thought you'd like to know that.");
  g.look('eastgate', 1.15, 8);
  if (m.milo === 'hurt') await g.say('june', "They got Milo out at one o'clock. He's okay. He isn't talking yet. I told him the lights are on, and he looked.");
  else await g.say('june', "The whole tower came on at once. Milo counted down from ten and it worked. He thinks he did it.");
  g.look('water', 1.15, 8);
  if (m.burst) await g.say('bram', "I've lost two mains. We'll be digging till April. But I've got lights to dig by.");
  else await g.say('bram', "Pressure's good on every street. I'm going to go and sit down on something.");
  g.look('oldtown', 1.15, 8);
  if (m.cold?.oldtown) await g.say('grace', "Mister Oakes died, a little after four. He wasn't alone. I wanted somebody over there to know his name.");
  else await g.say('grace', "All five of them have had tea. I've never seen anyone so pleased with tea.");
  g.look(null, 1, 6); await g.wait(1);
  m.report = await g.ask([['truth', 'Limb trim deferred in October. My initials.'], ['storm', 'Ice storm.']], { report: true });
  if (guide === 'dana') {
    if (m.report === 'truth') await g.say('dana', "I read your report. You didn't have to put that. I'm trimming it Thursday. Come and hold the ladder.");
    else await g.say('dana', "I read your report. Yeah. It was some storm.");
  } else {
    if (m.report === 'truth') await g.say('teo', "I read your report. You put her name in it, and you put yours. She'd have wanted it straight.");
    else await g.say('teo', "I read your report. It doesn't say her name.");
  }
  g.look('alder', 1.45, 9);
  await g.ring();
  if (m.ines === 'lost') await g.say('walter', "It's Walter. The porch lamp came on. She always said I'd forget to switch it off.");
  else await g.say('walter', "It's Walter. It's light out, so I know you don't need it. But the porch lamp's on.");
  await g.wait(2.5);
  g.look(null, 1, 10);
  await g.say('sal', "Ninety-one point three. The sun's on the harbor, and I can see every one of you from here. This is the one we always finish on.");
  g.motif(true);
  await g.wait(10);
}

export const TRIPS = [
  g => g.say('dana', "You lost one. Let her settle, then try it again with less on."),
  g => g.say('dana', "Too much at once. Drop something first."),
  g => g.say('dana', "There's no shame in it. Close slower."),
];
