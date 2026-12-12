# Saltmarsh Bells

[![make.fun](https://make.fun/badge/best-maze-game-20261212-1200.svg)](https://make.fun/c/best-maze-game-20261212-1200)
[![rank](https://make.fun/badge/best-maze-game-20261212-1200/tpmtling/best-maze-game-20261212-1200/rank.svg)](https://make.fun/c/best-maze-game-20261212-1200)
[![reward](https://make.fun/badge/best-maze-game-20261212-1200/tpmtling/best-maze-game-20261212-1200/reward.svg)](https://make.fun/c/best-maze-game-20261212-1200)

A maze game of fog and signal bells, entered in the
[make.fun best maze game bounty](https://make.fun/c/best-maze-game-20261212-1200).

The fog has swallowed the causeway home. Ring every signal bell hidden in the
reed maze and the tide gate will open — but each dead end may hide sucking mire
that steals your time, a ferryman cache, or lantern oil, and your chart only
fills where your lantern has been.

## Play

Open `game/index.html` in a desktop browser, or serve it:

```sh
node serve.ts   # http://localhost:8080
```

- **WASD / arrow keys** walk, **Shift** hurries (stamina drains)
- **Click** a corridor to walk there; any key takes back control
- **Space / right-click** drops a chalk mark at a turn
- **P** pause, **R** restart the marsh, **M** sound on/off

Three marshes, each wider than the last. Every run is timed and counted:
time, steps, dead ends and score are always on screen, and the chart in the
side panel fills in as you explore.

## Layout

- `game/` — the static game (no build step, no network requests)
  - `game/src/maze.js` — seeded maze generation, placement, route-finding
  - `game/src/render.js` — lantern-lit view and the filling chart
  - `game/src/audio.js` — synthesised bells and marsh sounds (WebAudio)
  - `game/src/main.js` — game state, input, scoring, level flow
- `main.ts` — hand-in program: copies `game/` and `screenshots/` to the
  output directory and writes `dossier.json` with the kit's `buildDossier`
- `vendor/makefun-game.ts` — the make.fun kit library, unchanged
- `screenshots/` — real renders of the game in a browser

MIT licensed; see `LICENSE`.
