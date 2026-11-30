# Ember Clash — best-two-player-fighting-game-20261129-1200

[![make.fun · best-two-player-fighting-game-20261129-1200](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/4Quaranz/best-two-player-fighting-game-20261129-1200/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/4Quaranz/best-two-player-fighting-game-20261129-1200/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)

An original two-player fighting game that runs offline in a desktop browser
from its own static files — no network, no libraries, no borrowed art. KIRA
the Ember Fox fights NOKK the Frost Wolf on a torch-lit cliff at dusk: two
fighters on one screen, health bars, a 60-second timer, best-of-three
rounds, and every round ends with a winner.

## How to play

One keyboard, two fighters. Open `game/index.html` (or serve `game/` from
any static server) and press Enter or click FIGHT.

- **Player 1 — KIRA:** A / D move, W jump, S block, F punch, G kick,
  H ember blast (needs a full meter)
- **Player 2 — NOKK:** ← / → move, ↑ jump, ↓ block, K punch, L kick,
  ; (semicolon) frost blast (needs a full meter)
- **Shared:** P pause, R restart, M mute

## The fight

- **Punch** — fast, short reach (66 px), 6 damage.
- **Kick** — slower, long reach (96 px), 10 damage and real knockback.
- **Jump kick** — press kick in the air, 8 damage.
- **Block** — hold your block key: blocked hits chip for 1 damage and build
  meter for both fighters.
- **Blast** — at a full meter, throw a fireball / frostbolt for 12 damage;
  it can be blocked. Meter builds when you land hits and when you take them.
- **Rounds** — 100 health each, 60 seconds on the clock. A KO, or the
  higher health at time-up, takes the round; first to two rounds wins the
  match. Landed hits freeze the action for a beat, shake the screen, and
  throw sparks; the loser goes down in a slow-motion KO.

## Sound and art

All sound is synthesised with WebAudio — thuds, clinks, whooshes, the
round bell and the KO sting — with no audio files. All art is drawn in
code on canvas: the dusk sky, the moon, the ridges, the braziers, and two
original fighters with walk, punch, kick, block, hit and KO poses.

## Files

- `game/index.html` + `game/src/*.js` — the whole game, plain ES modules
- `main.ts` — the make.fun hand-in program: copies `game/` and
  `screenshots/` to `/output` and writes `dossier.json` with the kit's
  vendored `vendor/makefun-game.ts`
- `screenshots/` — four real renders of the game's own code (title, fight,
  blast, KO), staged with `?shot=…` from `shots.json`
- `LICENSE` — MIT

## Play-test

Serve `game/` locally and open it in desktop Chrome. A headless Chromium
play-test drives a full round with scripted keys: movement, jumps, punches,
kicks, blocks, a blast and a KO were all verified with zero console errors
and zero network requests.
