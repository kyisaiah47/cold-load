# COLD LOAD

![Half a city lit, half still dark](a/cover.jpg)

It is January. Ice has put out a whole city. One generator still turns, and you are the only one at the power desk. Bring the city back block by block, and listen: the machine hums, the hum sags when you ask too much of it, and people call to tell you what the dark is doing to them.

**Play:** open the page in a browser with headphones on. About 20 minutes, six chapters, saved as you go. Mouse, touch or keyboard. Every line is captioned and every important sound is also shown.

## How it plays
- **You play by ear.** A power grid hums at 60 cycles a second. The music is tuned to that hum. Overload the machine and the whole score sinks with it.
- **Cold load is real.** When a cold street gets its power back, every heater starts at once and pulls far more than usual for a while. Bring back too much too soon and something drops out.
- **The city is the orchestra.** Each block adds its own part to the music when it is lit.
- **People remember.** Who you lit, how fast, and what you promised decide which calls come in the morning.
- **Your night is kept.** A pen draws the grid and every street's part while you play. At the end you can play the whole sheet back, and save it as a picture or as music.

## How it was made
AI tools helped make this game, and most of the work was done with them.
The game has its own page about this, "How it was made", where each voice sits next to the words it was designed from.
- **Code, story and design:** written with Claude and checked over many test runs.
- **Voices:** Qwen3-TTS, run on one computer. Each voice was designed from a written description. No real person's voice was copied.
- **Pictures:** made with OpenAI image tools from written descriptions, then graded and lit in the game.
- **Music and sound effects:** no recordings. The game makes them live in the browser with the Web Audio API, from the state of the grid.

The grid is simplified. Real restoration takes many people, many hours and far more care. Port Corran and everyone in it are invented.

## Run it yourself
No build step and nothing to install:

```
python3 -m http.server 8000
```

Then open `http://localhost:8000`.

| File | What it does |
|---|---|
| `js/sim.js` | The grid: supply, demand, frequency, cold load, dropouts |
| `js/story.js` | Six chapters, calls, choices and endings |
| `js/audio.js` | Hum, score, effects, phone-line sound |
| `js/map.js` | The painted city, lit block by block |
| `js/tape.js` | The paper chart, the night played back, saving it |
| `js/made.js` | The "How it was made" page |
| `js/ui.js`, `js/game.js`, `js/main.js` | Desk, captions, saves, settings |

## Licences
Code: MIT (see `LICENSE`). Fonts: Newsreader and Barlow Condensed, SIL Open Font License, texts in `fonts/`.

## Tests
`BUILD=. node tools/bot.mjs good` plays the whole script without a browser. The other styles are `bad`, `hot` and `random`. All four reach the ending. The other files in `tools/` play the game in a real browser (they need Playwright) and make and check the voice lines.

`tools/loud.mjs` and `tools/loud.py` measure how far each sound rises above the rest of the mix. `tools/mixwords.py` writes down the words heard in the full mix and lists any spoken line that gets lost in it. These are measurements. They do not say whether the sound is good; only a listener can.
