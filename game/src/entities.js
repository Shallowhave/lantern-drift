// Lantern Drift — the things that move: the lantern, ember motes,
// shadow wisps and the sparks they leave behind. Each factory makes a
// plain object; each update step moves it one frame.

import { range, pick } from './rng.js';

export const WORLD_W = 960;
export const WORLD_H = 640;

// The lantern the player steers.
export function makePlayer(x, y) {
  return {
    kind: 'player',
    x, y,
    vx: 0, vy: 0,
    radius: 14,
    angle: 0,
    dashTime: 0,       // seconds of dash left
    dashCooldown: 0,   // seconds until the next dash
    invulnerable: 0,   // seconds of post-hit mercy
    trail: [],         // recent positions, drawn as a fading tail
  };
}

// An ember mote: food. `gold` ones are worth five times as much and
// spawn close to danger on purpose — that is the risk/reward.
export function makeEmber(rng, wave, gold) {
  return {
    kind: 'ember',
    x: range(rng, 40, WORLD_W - 40),
    y: range(rng, 60, WORLD_H - 60),
    vx: range(rng, -14, 14),
    vy: range(rng, 8, 26 + wave * 2),
    radius: gold ? 11 : 8,
    gold: !!gold,
    sway: range(rng, 0, Math.PI * 2),
    swaySpeed: range(rng, 0.8, 2.2),
    pulse: range(rng, 0, Math.PI * 2),
  };
}

// A heart: rare, restores one lantern of life.
export function makeHeart(rng) {
  return {
    kind: 'heart',
    x: range(rng, 60, WORLD_W - 60),
    y: range(rng, 80, WORLD_H - 80),
    vx: range(rng, -8, 8),
    vy: range(rng, 10, 18),
    radius: 11,
    pulse: 0,
  };
}

// A shadow wisp: the thing that ends runs. Three shapes of menace:
// drifter (slow, straight), chaser (homes on the lantern), orbiter
// (circles the middle of the screen and cuts across).
export function makeWisp(rng, wave, shape) {
  const edge = Math.floor(rng() * 4);
  let x, y;
  if (edge === 0) { x = range(rng, 0, WORLD_W); y = -24; }
  else if (edge === 1) { x = range(rng, 0, WORLD_W); y = WORLD_H + 24; }
  else if (edge === 2) { x = -24; y = range(rng, 0, WORLD_H); }
  else { x = WORLD_W + 24; y = range(rng, 0, WORLD_H); }
  const base = 34 + wave * 7 + rng() * 18;
  return {
    kind: 'wisp',
    shape: shape || pick(rng, ['drifter', 'chaser', 'orbiter']),
    x, y,
    vx: 0, vy: 0,
    speed: base,
    radius: 16,
    angle: range(rng, 0, Math.PI * 2),
    orbit: range(rng, 120, 220),
    orbitSpeed: range(rng, 0.5, 1.1) * (rng() < 0.5 ? -1 : 1),
    wobble: range(rng, 0, Math.PI * 2),
  };
}

// A spark: a short-lived particle for pickups, dashes and hits.
export function makeSpark(x, y, vx, vy, color, life, size) {
  return { kind: 'spark', x, y, vx, vy, color, life, maxLife: life, size };
}

export function burst(rng, sparks, x, y, color, n, speed) {
  for (let i = 0; i < n; i++) {
    const a = rng() * Math.PI * 2;
    const s = range(rng, speed * 0.3, speed);
    sparks.push(makeSpark(x, y, Math.cos(a) * s, Math.sin(a) * s, color, range(rng, 0.3, 0.7), range(rng, 2, 4.5)));
  }
}

// Move one ember a frame: drift down, sway side to side, wrap at the floor.
export function updateEmber(e, dt) {
  e.sway += e.swaySpeed * dt;
  e.pulse += dt * 4;
  e.x += (e.vx + Math.sin(e.sway) * 22) * dt;
  e.y += e.vy * dt;
  if (e.y > WORLD_H + 16) {
    e.y = -16;
    e.x = ((e.x % WORLD_W) + WORLD_W) % WORLD_W;
  }
  if (e.x < -16) e.x = WORLD_W + 16;
  if (e.x > WORLD_W + 16) e.x = -16;
}

export function updateHeart(h, dt) {
  h.pulse += dt * 3;
  h.x += h.vx * dt;
  h.y += h.vy * dt;
  if (h.y > WORLD_H + 16) h.y = -16;
}

// Steer one wisp a frame toward the lantern, in its own shape's way.
export function updateWisp(w, player, dt) {
  w.wobble += dt * 2;
  if (w.shape === 'chaser') {
    const dx = player.x - w.x;
    const dy = player.y - w.y;
    const d = Math.hypot(dx, dy) || 1;
    w.vx += (dx / d) * w.speed * 2.4 * dt;
    w.vy += (dy / d) * w.speed * 2.4 * dt;
    const sp = Math.hypot(w.vx, w.vy) || 1;
    const cap = w.speed * 1.25;
    if (sp > cap) { w.vx = (w.vx / sp) * cap; w.vy = (w.vy / sp) * cap; }
  } else if (w.shape === 'orbiter') {
    w.angle += w.orbitSpeed * dt;
    const cx = WORLD_W / 2;
    const cy = WORLD_H / 2;
    const tx = cx + Math.cos(w.angle) * w.orbit;
    const ty = cy + Math.sin(w.angle) * w.orbit * 0.7;
    w.vx += (tx - w.x) * 1.6 * dt;
    w.vy += (ty - w.y) * 1.6 * dt;
    const sp = Math.hypot(w.vx, w.vy) || 1;
    if (sp > w.speed) { w.vx = (w.vx / sp) * w.speed; w.vy = (w.vy / sp) * w.speed; }
  } else {
    // Drifter: a straight run with a slow wobble, aimed at where the
    // lantern was when it spawned.
    if (w.vx === 0 && w.vy === 0) {
      const dx = player.x - w.x;
      const dy = player.y - w.y;
      const d = Math.hypot(dx, dy) || 1;
      w.vx = (dx / d) * w.speed;
      w.vy = (dy / d) * w.speed;
    }
    w.vx += Math.cos(w.wobble) * 12 * dt;
    w.vy += Math.sin(w.wobble) * 12 * dt;
  }
  w.x += w.vx * dt;
  w.y += w.vy * dt;
  // Wisps that drift off-screen come back from the far side, so the
  // pressure never just walks away.
  if (w.x < -40) w.x = WORLD_W + 40;
  if (w.x > WORLD_W + 40) w.x = -40;
  if (w.y < -40) w.y = WORLD_H + 40;
  if (w.y > WORLD_H + 40) w.y = -40;
}

// Fade one spark a frame; returns false when it is spent.
export function updateSpark(s, dt) {
  s.life -= dt;
  s.x += s.vx * dt;
  s.y += s.vy * dt;
  s.vx *= 0.96;
  s.vy *= 0.96;
  return s.life > 0;
}
