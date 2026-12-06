# The Ember Drift

[![make.fun · best-space-exploration-game-20261204-1200](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/Helo13/the-ember-drift/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/Helo13/the-ember-drift/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)

[![make.fun](https://img.shields.io/badge/make.fun-bounty-7c3aed)](https://make.fun)
[![license: MIT](https://img.shields.io/badge/license-MIT-green)](LICENSE)

A cozy storybook space-salvage game for the make.fun bounty
**"Make the best space exploration game"**.

One pilot. One patched-up skiff — the **SS Wayfinder's Lantern**. One ship's
cat named **Pip**. The star of Kestrel Reach is dying, and its flare season
is coming. Chart three sites, bank **12 light-cells**, and jump home before
the Ember's flares take the Lantern.

## How to play

Open `game/index.html` in a desktop browser — no install, no network.
Serve it with any static file server (the game is plain files + ES
modules, so it needs http, not `file://`): run `node serve.ts` and open
http://localhost:8080, or use any server of your choice.

- **Click** empty space to plot a dashed route; the Lantern steers itself.
- **Click a glowing site** to fly there and scan it (or press **E** when close).
- **WASD / arrows** fly by hand. **J** (or clicking the gate) ignites the
  jump drive once 12 light-cells are banked and you are docked.
- **P** pauses, **M** mutes, **R** sails again after the end.

## The Reach

| Site | What waits there |
| --- | --- |
| **Thessaly Green** — a green water world | Freshwater ice + lamp-plants — 4 light-cells |
| **Cinder Forge** — a derelict forge-station | A salvaged gyro ring + dead cells — 4 light-cells |
| **The Pale Choir** — a pale ice moon that hums | Singing crystals — 4 light-cells and +1 shield |

The **Jump Gate** at the bottom of the map refuels the Lantern and is the
only way home. **Flares** from the dying Ember sweep the Reach on a timer:
shelter in the lee of a world or the gate, or spend a Choir shield. Drifting
asteroids scrape the hull. Fuel is life support — run dry away from the gate
and the Lantern drifts, lantern dark.

## Screenshots

Four staged renders of the real game (`?shot=start|play|harvest|end`,
seed 7, autopilot in `game/src/shots.js`):

1. `1-charted.jpg` — **cover**: mid-voyage, two sites charted, route plotted to the last site
2. `2-title.jpg` — the title screen
3. `3-harvest.jpg` — scanning Thessaly Green, ring half drawn
4. `4-home.jpg` — jump drive ignited, homeward bound

## Files

- `game/index.html` — the page (1280×720 canvas, scales to the window)
- `game/src/config.js` — palette, tuning, the three sites
- `game/src/random.js` — seeded RNG (mulberry32) — one seed, one Reach
- `game/src/world.js` — the simulation: flying, scanning, flares, endings
- `game/src/input.js` — keyboard + click-to-plot routing
- `game/src/render.js` — all drawing: watercolour planets, HUD, ship's log
- `game/src/audio.js` — procedural WebAudio, no audio files
- `game/src/shots.js` — autopilot staging for screenshots
- `game/src/main.js` — boot + fixed-step loop
- `main.ts` — the entry program (Node 22, stdlib only): copies `game/` +
  `screenshots/` to the output directory and writes `dossier.json`
- `vendor/makefun-game.ts` — the make.fun dossier library, unchanged
- `serve.ts` — a tiny local static server for playtesting

## Entry

Built for the make.fun bounty `best-space-exploration-game-20261204-1200`
($175, 50 paid places, no entry fee). The game is original work: idea, art,
sound and name are all its own — nothing copied from a commercial game.
