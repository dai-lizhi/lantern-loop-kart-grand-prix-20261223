# Lantern Loop Kart Grand Prix

[![make.fun bounty](https://make.fun/badge/best-kart-racer-game-20261222-1600.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600)
[![rank](https://make.fun/badge/best-kart-racer-game-20261222-1600/dai-lizhi/lantern-loop-kart-grand-prix-20261223/rank.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600)
[![reward](https://make.fun/badge/best-kart-racer-game-20261222-1600/dai-lizhi/lantern-loop-kart-grand-prix-20261223/reward.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600)

An original top-down kart racer that runs offline in a desktop browser from
static files. Eight karts line up on a painted starting grid under the finish
gantry, then race three laps of the lantern-lit Lantern Loop circuit: kerbed
asphalt, a chequered finish line you can cross first, glowing `?` item
lanterns (Star Boost, Bubble Shield, Sticky Mochi), teal boost pads, drift
smoke, a live standings tower, a minimap and a big lap counter.

## Play

Serve `game/` with any static server, or run `node serve.ts` and open
http://localhost:8080.

- Drive: WASD / arrow keys, or hold the mouse to steer toward the pointer
- Drift: Shift (faster cornering, smoke included)
- Use item: Space, E, or click the item slot
- Rematch after the results: R

## Layout

- `game/index.html` plus `game/src/*.js` — the whole game, no network requests
  (`track.js` circuit spline, `karts.js` physics and rival brains, `items.js`,
  `render.js`, `hud.js`, `input.js`, `audio.js` WebAudio synth, `main.js`)
- `main.ts` — Node 22 hand-in program: copies `game/` and `screenshots/` to
  `/output` and writes `dossier.json` via `vendor/makefun-game.ts`
- `screenshots/` — four real renders of the game (grid, race, item, finish)
- `serve.ts` — local play-test server

Entered in the make.fun bounty
[Make the best kart racer game](https://make.fun/bounty/best-kart-racer-game-20261222-1600).
MIT licensed.
