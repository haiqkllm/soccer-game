[![make.fun · best-soccer-game-20261207-1600](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/haiqkllm/soccer-game/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/haiqkllm/soccer-game/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)

# Harbour City Soccer

A complete, original 2D soccer game that runs offline in a desktop browser from
static files — no build step, no network requests, no libraries.

**Harbour City FC (blue) vs Northgate Rovers (red)**, a 2-minute match on a
marked pitch with two goals, a scoreboard and a clock. You control Harbour City;
the nearest player to the ball is yours, and control switches as the play moves.

## How to play

| Input | Action |
| --- | --- |
| WASD / arrow keys | Move the controlled player |
| Shift | Sprint (drains stamina; rest to recover) |
| X or K | Pass to the teammate in front of you |
| Space or J | Shoot at goal (the shot rises) |
| Mouse click on the pitch | Run to that spot |
| Mouse click on a teammate | Pass to them |
| Mouse right-click | Shoot at goal |
| Enter / click | Kick off, or play again after full time |
| D | Toggle demo mode (the AI plays both sides) |
| F | Fast-forward the clock 10 seconds (demo) |
| M | Mute / unmute |

## What the game has

- **Passing** — aimed passes to a teammate, or click a teammate to pass to them.
- **Pressing** — the AI sends two defenders at the ball carrier and holds a
  goal-side shape behind them; teammates make runs into space.
- **Shooting** — shots rise off the grass (watch the ball's shadow shrink) and
  the goalkeeper tracks the ball and rushes close shots.
- **Stamina** — sprinting drains it, jogging recovers it; a tired player is
  slower, so shaping a move beats chasing the ball.
- **Crowd** — the stands bounce and wave flags when a goal goes in, with a
  synthesised cheer; all sounds are WebAudio oscillators, no audio files.
- **A match that ends** — the clock counts up to full time (2:00), then a
  full-time screen shows the final score and shots, with a restart option.

## Screenshots

`?shot=kickoff` opens at kick-off, `?shot=play` mid-attack, `?shot=goal`
during a goal celebration, `?shot=fulltime` on the full-time screen;
`?demo=1` lets the AI play both sides. The screenshots in `screenshots/`
were taken from those real renders in headless Chrome.

## Play it

Serve `game/` with any static server and open `index.html`, for example:

```sh
python3 -m http.server 8080 --directory game
```

## Files

- `game/index.html` — the page; `game/styles.css` — the page around the canvas.
- `game/src/config.js` — constants: pitch, teams, physics, tuning.
- `game/src/input.js` — keyboard and mouse input.
- `game/src/audio.js` — synthesised sounds (kick, pass, whistle, crowd cheer).
- `game/src/pitch.js` — pitch markings and goals.
- `game/src/ball.js` — ball physics, lift and shadow.
- `game/src/players.js` — players, stamina, and the AI.
- `game/src/match.js` — match state, clock, goals, full time.
- `game/src/crowd.js` — the stands and their goal reaction.
- `game/src/render.js` — players, scoreboard, banners and screens.
- `game/src/main.js` — the game loop and the glue.
- `main.ts` — hands the game in: copies `game/` and `screenshots/` to
  `/output` (or `$MAKEFUN_OUTPUT_DIR`) and writes `dossier.json`.

Built for the make.fun best-soccer-game bounty
(`best-soccer-game-20261207-1600`). Original names, art and code; nothing is
copied from a commercial game.
