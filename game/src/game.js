// Lantern Drift — the rules: waves, scoring, combos, lives, collisions.
// This file owns the game state; render.js only draws it.

import { makeRng, range } from './rng.js';
import {
  WORLD_W, WORLD_H,
  makePlayer, makeEmber, makeHeart, makeWisp, makeSpark, burst,
  updateEmber, updateHeart, updateWisp, updateSpark,
} from './entities.js';

export const PHASE_TITLE = 'title';
export const PHASE_PLAYING = 'playing';
export const PHASE_PAUSED = 'paused';
export const PHASE_GAMEOVER = 'gameover';

const START_LIVES = 3;
const MAX_LIVES = 5;
const DASH_SPEED = 720;
const DASH_TIME = 0.18;
const DASH_COOLDOWN = 1.1;
const MOVE_ACCEL = 2600;
const MOVE_MAX = 265;
const EMBERS_PER_WAVE = 12;

// The whole game state, fresh for every run.
export function makeGame(seed) {
  return {
    seed,
    rng: makeRng(seed),
    phase: PHASE_TITLE,
    time: 0,
    score: 0,
    bestCombo: 0,
    combo: 0,
    comboTimer: 0,
    lives: START_LIVES,
    wave: 1,
    embersCollected: 0,
    embersForWave: EMBERS_PER_WAVE,
    goldCollected: 0,
    heartsCollected: 0,
    player: makePlayer(WORLD_W / 2, WORLD_H / 2 + 80),
    embers: [],
    hearts: [],
    wisps: [],
    sparks: [],
    popups: [],       // floating "+40" score texts
    shake: 0,         // screen-shake seconds left
    flash: 0,         // red hit-flash 0..1
    waveBanner: 0,    // "WAVE 2" banner seconds left
    stars: [],        // static background stars, seeded once
    muted: false,
  };
}

// Seed the background stars once per run so the sky is stable.
export function seedStars(game) {
  const rng = makeRng(game.seed ^ 0x9e3779b9);
  game.stars = [];
  for (let i = 0; i < 110; i++) {
    game.stars.push({
      x: range(rng, 0, WORLD_W),
      y: range(rng, 0, WORLD_H),
      r: range(rng, 0.6, 2.2),
      tw: range(rng, 0, Math.PI * 2),
      twSpeed: range(rng, 0.4, 1.6),
    });
  }
}

function spawnWaveContent(game) {
  // Embers: a field of them, more as the waves climb.
  const n = 7 + game.wave;
  for (let i = 0; i < n; i++) game.embers.push(makeEmber(game.rng, game.wave, false));
  // Gold embers spawn near a wisp's path: the risk/reward.
  const golds = game.wave >= 2 ? 2 : 1;
  for (let i = 0; i < golds; i++) {
    const g = makeEmber(game.rng, game.wave, true);
    if (game.wisps.length > 0) {
      const w = game.wisps[Math.floor(game.rng() * game.wisps.length)];
      g.x = Math.max(40, Math.min(WORLD_W - 40, w.x + range(game.rng, -90, 90)));
      g.y = Math.max(70, Math.min(WORLD_H - 40, w.y + range(game.rng, -70, 70)));
    }
    game.embers.push(g);
  }
  // Wisps: one more each wave, capped, and they get faster.
  const want = Math.min(2 + game.wave, 9);
  while (game.wisps.length < want) {
    game.wisps.push(makeWisp(game.rng, game.wave));
  }
}

export function startRun(game, audio) {
  game.phase = PHASE_PLAYING;
  game.time = 0;
  game.score = 0;
  game.combo = 0;
  game.bestCombo = 0;
  game.comboTimer = 0;
  game.lives = START_LIVES;
  game.wave = 1;
  game.embersCollected = 0;
  game.embersForWave = EMBERS_PER_WAVE;
  game.goldCollected = 0;
  game.heartsCollected = 0;
  game.player = makePlayer(WORLD_W / 2, WORLD_H / 2 + 80);
  game.embers = [];
  game.hearts = [];
  game.wisps = [];
  game.sparks = [];
  game.popups = [];
  game.shake = 0;
  game.flash = 0;
  game.waveBanner = 1.6;
  seedStars(game);
  spawnWaveContent(game);
  if (audio) audio.unlock();
}

function addPopup(game, x, y, text, color) {
  game.popups.push({ x, y, text, color, life: 0.9, maxLife: 0.9 });
}

function collectEmber(game, audio, ember, index) {
  const base = ember.gold ? 50 : 10;
  const mult = Math.max(1, game.combo);
  const points = base * mult;
  game.score += points;
  game.combo += 1;
  game.comboTimer = 4;
  if (game.combo > game.bestCombo) game.bestCombo = game.combo;
  game.embersCollected += 1;
  if (ember.gold) game.goldCollected += 1;
  addPopup(game, ember.x, ember.y - 12, `+${points}`, ember.gold ? '#ffd34d' : '#9fe8ff');
  burst(game.rng, game.sparks, ember.x, ember.y, ember.gold ? '#ffd34d' : '#7fd8ff', ember.gold ? 16 : 8, ember.gold ? 220 : 140);
  if (audio) {
    if (ember.gold) audio.gold();
    else audio.pickup(game.combo);
  }
  game.embers.splice(index, 1);
  // Keep the field stocked.
  game.embers.push(makeEmber(game.rng, game.wave, false));
  if (game.rng() < 0.05 && game.hearts.length === 0 && game.lives < MAX_LIVES) {
    game.hearts.push(makeHeart(game.rng));
  }
  // Wave up: every quota of embers, the field gets meaner.
  if (game.embersCollected >= game.embersForWave) {
    game.wave += 1;
    game.embersForWave += EMBERS_PER_WAVE + game.wave * 2;
    game.waveBanner = 1.8;
    spawnWaveContent(game);
    if (audio) audio.waveClear();
  }
}

function hitByWisp(game, audio, wisp, index) {
  const p = game.player;
  if (p.invulnerable > 0 || p.dashTime > 0) return;
  game.lives -= 1;
  game.combo = 0;
  game.comboTimer = 0;
  game.shake = 0.45;
  game.flash = 1;
  p.invulnerable = 2;
  // The wisp burns out on the hit — a clear reason for the death, and
  // a beat of breathing room.
  burst(game.rng, game.sparks, wisp.x, wisp.y, '#b06cff', 22, 260);
  game.wisps.splice(index, 1);
  addPopup(game, p.x, p.y - 26, 'HIT!', '#ff6b81');
  if (audio) audio.hit();
  if (game.lives <= 0) {
    game.phase = PHASE_GAMEOVER;
    game.waveBanner = 0;
    burst(game.rng, game.sparks, p.x, p.y, '#ffd34d', 40, 320);
    if (audio) audio.gameOver();
  }
}

// One frame of play. `input` is {mx, my, keys, dashQueued, mouseActive}.
export function updateGame(game, input, dt, audio) {
  if (game.phase !== PHASE_PLAYING) return;
  game.time += dt;
  const p = game.player;

  if (game.shake > 0) game.shake = Math.max(0, game.shake - dt);
  if (game.flash > 0) game.flash = Math.max(0, game.flash - dt * 2.2);
  if (game.waveBanner > 0) game.waveBanner = Math.max(0, game.waveBanner - dt);
  if (p.invulnerable > 0) p.invulnerable = Math.max(0, p.invulnerable - dt);
  if (p.dashCooldown > 0) p.dashCooldown = Math.max(0, p.dashCooldown - dt);

  // Combo decays: 4 seconds without a pickup and the streak is gone.
  if (game.combo > 0) {
    game.comboTimer -= dt;
    if (game.comboTimer <= 0) game.combo = 0;
  }

  // Steering: keys win; otherwise the lantern drifts toward the mouse.
  let ax = 0, ay = 0;
  if (input.keys.has('arrowleft') || input.keys.has('a')) ax -= 1;
  if (input.keys.has('arrowright') || input.keys.has('d')) ax += 1;
  if (input.keys.has('arrowup') || input.keys.has('w')) ay -= 1;
  if (input.keys.has('arrowdown') || input.keys.has('s')) ay += 1;
  if (ax === 0 && ay === 0 && input.mouseActive) {
    const dx = input.mx - p.x;
    const dy = input.my - p.y;
    const d = Math.hypot(dx, dy);
    if (d > 6) { ax = dx / d; ay = dy / d; }
  }
  if (ax !== 0 || ay !== 0) {
    const len = Math.hypot(ax, ay);
    ax /= len; ay /= len;
    p.angle = Math.atan2(ay, ax);
  }

  // Dash: a burst of speed and a blink of invulnerability. Dashing
  // through an ember scores it double — the risk move.
  if (input.dashQueued && p.dashCooldown <= 0 && p.dashTime <= 0) {
    p.dashTime = DASH_TIME;
    p.dashCooldown = DASH_COOLDOWN;
    if (audio) audio.dash();
    for (let i = 0; i < 8; i++) {
      game.sparks.push(makeSpark(p.x, p.y, -ax * 120 + range(game.rng, -40, 40), -ay * 120 + range(game.rng, -40, 40), '#ffd34d', 0.4, 3));
    }
  }
  input.dashQueued = false;

  const speed = p.dashTime > 0 ? DASH_SPEED : MOVE_MAX;
  if (p.dashTime > 0) {
    p.dashTime = Math.max(0, p.dashTime - dt);
    p.vx = ax * speed;
    p.vy = ay * speed;
    if (ax === 0 && ay === 0) {
      p.vx = Math.cos(p.angle) * speed;
      p.vy = Math.sin(p.angle) * speed;
    }
  } else {
    p.vx += ax * MOVE_ACCEL * dt;
    p.vy += ay * MOVE_ACCEL * dt;
    const sp = Math.hypot(p.vx, p.vy);
    if (sp > MOVE_MAX) { p.vx = (p.vx / sp) * MOVE_MAX; p.vy = (p.vy / sp) * MOVE_MAX; }
    p.vx *= 0.92;
    p.vy *= 0.92;
  }
  p.x = Math.max(16, Math.min(WORLD_W - 16, p.x + p.vx * dt));
  p.y = Math.max(48, Math.min(WORLD_H - 16, p.y + p.vy * dt));
  p.trail.push({ x: p.x, y: p.y });
  if (p.trail.length > 14) p.trail.shift();

  // Embers drift; a touch collects one.
  for (let i = game.embers.length - 1; i >= 0; i--) {
    const e = game.embers[i];
    updateEmber(e, dt);
    const d = Math.hypot(e.x - p.x, e.y - p.y);
    if (d < e.radius + p.radius + 2) {
      // A dash pickup pays double — the reward for the risk.
      if (p.dashTime > 0) {
        const before = game.score;
        collectEmber(game, audio, e, i);
        game.score += (game.score - before);
      } else {
        collectEmber(game, audio, e, i);
      }
    }
  }

  // Hearts restore a life.
  for (let i = game.hearts.length - 1; i >= 0; i--) {
    const h = game.hearts[i];
    updateHeart(h, dt);
    if (Math.hypot(h.x - p.x, h.y - p.y) < h.radius + p.radius + 2) {
      game.lives = Math.min(MAX_LIVES, game.lives + 1);
      game.heartsCollected += 1;
      addPopup(game, h.x, h.y - 12, '+1 LIFE', '#ff8fb0');
      burst(game.rng, game.sparks, h.x, h.y, '#ff8fb0', 14, 180);
      if (audio) audio.heart();
      game.hearts.splice(i, 1);
    }
  }

  // Wisps hunt; a touch costs a life unless the lantern is dashing
  // or freshly hit — dashing through a wisp burns it out instead.
  for (let i = game.wisps.length - 1; i >= 0; i--) {
    const w = game.wisps[i];
    updateWisp(w, p, dt);
    const d = Math.hypot(w.x - p.x, w.y - p.y);
    if (d < w.radius + p.radius - 2) {
      if (p.dashTime > 0) {
        game.score += 25 * Math.max(1, game.combo);
        addPopup(game, w.x, w.y - 14, `+${25 * Math.max(1, game.combo)} DASH!`, '#c9a7ff');
        burst(game.rng, game.sparks, w.x, w.y, '#b06cff', 18, 240);
        game.wisps.splice(i, 1);
        if (audio) audio.gold();
      } else {
        hitByWisp(game, audio, w, i);
        if (game.phase !== PHASE_PLAYING) return;
      }
    }
  }

  // Wisps trickle back in so the field never thins out.
  if (game.wisps.length < Math.min(2 + game.wave, 9) && game.rng() < dt * 0.5) {
    game.wisps.push(makeWisp(game.rng, game.wave));
  }

  for (let i = game.sparks.length - 1; i >= 0; i--) {
    if (!updateSpark(game.sparks[i], dt)) game.sparks.splice(i, 1);
  }
  for (let i = game.popups.length - 1; i >= 0; i--) {
    const pop = game.popups[i];
    pop.life -= dt;
    pop.y -= 34 * dt;
    if (pop.life <= 0) game.popups.splice(i, 1);
  }
}
