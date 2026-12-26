# Submission text (draft, not sent)

**Title:** COLD LOAD
**Category:** Games, Interactive Narrative
**Play:** https://coldload.pages.dev/ (no download, no sign-in, about 20 minutes, headphones help)

## One line
One night, one generator, one frozen city, and you decide who gets the power.

## Short description
It is January and ice has put out a whole city. You are the only person at the power desk. One machine still turns, and it can carry about a third of the streets. You bring the city back a street at a time, while people phone to tell you what the dark is doing to them.

You play by ear. The machine hums at 60 cycles a second, and the whole score is tuned to that hum. Ask too much of it and the music itself sinks. Every street plays its own part when it is lit, so turning a street off to save someone also takes its instrument away. In the morning the people you lit, or did not, call back. Then your night comes out of the desk as one sheet of paper, and you can play it, watch the city do it again, and keep the music.

## Full description
**What you do.** Six chapters, 21:40 to dawn. You start the machine by matching its sound to a tone. You learn that a cold street pulls extra power for its first seconds, up to nearly twice as much, which is what engineers call cold load. Then you never have enough. A nurse has four people on ventilators. A six-year-old is stuck in an elevator that needs seven seconds of power. A retired teacher is watching the needle on his wife's oxygen tank. A line worker talks to you in clicks: two means clear, one means not clear, none means you don't know, so you don't touch it. Late in the night the short way to save the hospital is the line that worker is standing on.

**What choices change.** Who lives, who calls, and what they say. The last page names each loss and the chapter where it could have gone another way, and you can go back to it.

**The one idea.** The power switch is the tool, the choice and the instrument. Almost everything that matters in the night is decided with it.

**Sound.** There are no music files. The game writes the score as you play from the state of the grid: one beat is one second, the home note is the hum, and each of the eight streets adds one player. When someone is running out of time the harmony tightens and the warm piano goes away until they are safe. Voices pass through radio, telephone or broadcast sound, added live, and you hear the room each caller is in: ventilators, an oxygen machine, wind in an elevator shaft. Every line is captioned and every important sound is also shown, so the game works muted.

**How AI was used.** AI tools did most of the making, and the game says so on its own page, "How it was made", where you can hear each voice next to the written description it came from.
- Claude: story, dialogue, code and test players.
- OpenAI image generation: the city, painted twice (dark and lit) from the same view, and the portraits.
- Qwen3-TTS, an open model run on one home computer: every voice, designed from a written description. No real person's voice was copied.
- Music and effects are not AI recordings. They are made live by the game's own code.

**What was tested.** Automatic players finished the whole game with four styles: careful, careless, reckless and random. It was run on desktop, phone and sideways phone.

**What is simplified.** Real restoration takes many people and many hours. Port Corran and everyone in it are invented.

## Tools list
Claude (Claude Code), OpenAI image generation (Codex), Qwen3-TTS, Web Audio API, HTML canvas. Hosted on Cloudflare Pages.

## Before sending, check
- All 134 spoken lines are voiced (checked Dec 26).
- No person has listened to the sound yet. Do not claim otherwise.
- Add the gameplay video link when the video exists.
