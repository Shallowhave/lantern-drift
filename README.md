# Lantern Drift 🏮

[![make.fun](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![make.fun rank](https://make.fun/badge/best-arcade-game-20261201-2000/Shallowhave/lantern-drift/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![make.fun reward](https://make.fun/badge/best-arcade-game-20261201-2000/Shallowhave/lantern-drift/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)

A complete 2D arcade game, built for the [make.fun best arcade game bounty](https://make.fun/bounty/best-arcade-game-20261201-2000). Original art, sounds and names — everything drawn with canvas code and WebAudio bleeps, no external assets, no network requests.

## Play

```sh
node serve.ts
# open http://localhost:8080/ in desktop Chrome
```

Or open `game/index.html` from any static server. Keyboard + mouse, offline.

## The game

- **You are a little lantern spirit** drifting through a dark sky. Steer with WASD / arrow keys or the mouse; `Space` or click dashes.
- **Collect ember motes** for points. Every pickup builds a combo multiplier (up to the streak you can hold — it decays after 4 seconds without a pickup).
- **Shadow wisps hunt you.** Three kinds: drifters that cut straight across, chasers that home in on you, and orbiters that sweep the middle of the screen. Touch one and you lose a life — the wisp burns out, so every death has a clear reason.
- **Risk pays:** gold embers are worth 5x and spawn near the wisps. Dashing through an ember scores it double; dashing through a wisp burns it out for bonus points. Dashing also grants a blink of invulnerability.
- **Waves escalate:** every 12+ embers the wave rises — more wisps, faster embers, more gold. Rare hearts restore a lost life.
- **Score at the top, lives as lanterns in the top-left corner, wave number top-right, and a game-over screen showing the final score.** Instant restart with `R`.

## Screenshot presets

The game reads `?shot=1..3` to stage a deterministic scene for screenshots:

- `?shot=1` — title screen with the lantern and embers.
- `?shot=2` — mid-play on wave 3: score 1250, combo x4, 2 lives, wisps closing in, a gold ember in reach.
- `?shot=3` — game over with final score 2480 on wave 5.

## Files

```
game/
  index.html        page shell
  style.css         page chrome around the canvas
  src/rng.js        seeded random numbers (deterministic shots)
  src/audio.js      WebAudio bleeps, no audio files
  src/entities.js   lantern, embers, wisps, sparks
  src/game.js       rules: waves, scoring, combos, lives, collisions
  src/render.js     canvas drawing + HUD + title/pause/game-over
  src/input.js      keyboard and mouse
  src/main.js       frame loop, phase keys, screenshot presets
main.ts             hands the entry in (copies game/ + screenshots/, writes dossier.json)
serve.ts            tiny static server for local playtesting (port 8080)
screenshots/        renders of the game in a browser
vendor/             make.fun dossier library (kit copy, unchanged)
```

## License

MIT — see [LICENSE](LICENSE).
