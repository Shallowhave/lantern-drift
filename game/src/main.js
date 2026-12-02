// Lantern Drift — bootstrap: the frame loop, phase keys, and the
// deterministic ?shot= presets the screenshots are taken from.

import { makeRng, range } from './rng.js';
import { makeAudio } from './audio.js';
import { makeInput } from './input.js';
import { makeGame, seedStars, startRun, updateGame, PHASE_TITLE, PHASE_PLAYING, PHASE_PAUSED, PHASE_GAMEOVER } from './game.js';
import { makeEmber, makeWisp, WORLD_W, WORLD_H } from './entities.js';
import { render } from './render.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const audio = makeAudio();
const input = makeInput(canvas);
const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');

const game = makeGame(20261201);
seedStars(game);

// Exposed for headless play-testing only; the game never reads it.
window.__lanternDrift = { game };

// ---- deterministic screenshot presets ---------------------------------
// Each shot seeds its own rng, so the same URL always stages the same
// scene. Shot 1 is the title screen, shot 2 is mid-play on wave 3,
// shot 3 is the game-over screen with a final score.
function applyShot(n) {
  if (n === 1) {
    game.phase = PHASE_TITLE;
    game.time = 1.2;
    game.rng = makeRng(101);
    game.player.x = WORLD_W / 2;
    game.player.y = WORLD_H / 2 + 60;
    game.embers = [];
    for (let i = 0; i < 9; i++) game.embers.push(makeEmber(game.rng, 1, false));
    game.embers[0].x = 220; game.embers[0].y = 200;
    game.embers[1].x = 700; game.embers[1].y = 180;
    game.wisps = [];
    game.score = 0;
    game.wave = 1;
    game.lives = 3;
  } else if (n === 2) {
    startRun(game, null);
    game.rng = makeRng(202);
    game.score = 1250;
    game.combo = 4;
    game.comboTimer = 3.2;
    game.bestCombo = 6;
    game.wave = 3;
    game.lives = 2;
    game.embersCollected = 31;
    game.embersForWave = 40;
    game.waveBanner = 0;
    game.time = 74.5;
    game.player.x = 470;
    game.player.y = 380;
    game.player.angle = -0.4;
    game.embers = [];
    const spots = [[300, 220], [560, 180], [640, 300], [380, 460], [720, 430], [180, 350], [520, 520], [800, 250]];
    for (const [x, y] of spots) {
      const e = makeEmber(game.rng, 3, false);
      e.x = x; e.y = y;
      game.embers.push(e);
    }
    const gold = makeEmber(game.rng, 3, true);
    gold.x = 610; gold.y = 330;
    game.embers.push(gold);
    game.wisps = [];
    const w1 = makeWisp(game.rng, 3, 'chaser');
    w1.x = 660; w1.y = 380; w1.vx = -30; w1.vy = 10;
    const w2 = makeWisp(game.rng, 3, 'drifter');
    w2.x = 240; w2.y = 300; w2.vx = 40; w2.vy = 20;
    const w3 = makeWisp(game.rng, 3, 'orbiter');
    w3.x = 780; w3.y = 520; w3.vx = -20; w3.vy = -30;
    game.wisps = [w1, w2, w3];
  } else if (n === 3) {
    startRun(game, null);
    game.phase = PHASE_GAMEOVER;
    game.score = 2480;
    game.wave = 5;
    game.embersCollected = 87;
    game.embersForWave = 96;
    game.goldCollected = 9;
    game.bestCombo = 11;
    game.lives = 0;
    game.waveBanner = 0;
    game.time = 12.4;
    game.player.x = WORLD_W / 2;
    game.player.y = WORLD_H / 2 + 40;
    game.embers = [];
    for (let i = 0; i < 5; i++) game.embers.push(makeEmber(game.rng, 5, false));
    game.wisps = [];
  }
}

if (shot) {
  const n = parseInt(shot, 10);
  if (n >= 1 && n <= 3) applyShot(n);
}

// ---- phase keys ---------------------------------------------------------
function handleKeys() {
  for (const key of input.pressed) {
    if (key === 'enter' || key === 'click') {
      if (game.phase === PHASE_TITLE) startRun(game, audio);
    } else if (key === 'r') {
      if (game.phase === PHASE_GAMEOVER || game.phase === PHASE_PAUSED) startRun(game, audio);
    } else if (key === 'p' || key === 'escape') {
      if (game.phase === PHASE_PLAYING) game.phase = PHASE_PAUSED;
      else if (game.phase === PHASE_PAUSED) game.phase = PHASE_PLAYING;
    } else if (key === 'm') {
      game.muted = audio.toggleMute();
    }
  }
  // A click also starts the game from the title screen; in play it is
  // already the dash, handled by input.dashQueued.
  input.pressed.clear();
}

// ---- the frame loop ------------------------------------------------------
let last = performance.now();

function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  handleKeys();
  // In a ?shot= preset the clock is frozen on title/game-over screens,
  // so the blinking "press to start" line is always lit in the shot.
  if ((game.phase === PHASE_TITLE || game.phase === PHASE_GAMEOVER) && !shot) {
    game.time += dt;
  } else if (game.phase === PHASE_PLAYING) {
    updateGame(game, input, dt, audio);
  }
  render(ctx, game);
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
