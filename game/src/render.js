// Lantern Drift — everything the eye sees: the dark sky, the lantern,
// the embers and wisps, the HUD (score top, lives corner, wave number)
// and the title, pause and game-over screens.

import { WORLD_W, WORLD_H } from './entities.js';
import { PHASE_TITLE, PHASE_PAUSED, PHASE_GAMEOVER } from './game.js';

// Draw one small lantern (a life icon) at x, y.
function drawLanternIcon(ctx, x, y, scale, lit) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.globalAlpha = lit ? 1 : 0.22;
  ctx.fillStyle = '#ffd34d';
  ctx.beginPath();
  ctx.moveTo(0, -11);
  ctx.lineTo(7, -4);
  ctx.lineTo(7, 6);
  ctx.lineTo(-7, 6);
  ctx.lineTo(-7, -4);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#fff3c4';
  ctx.fillRect(-4, -2, 8, 6);
  ctx.fillStyle = '#8a6a2a';
  ctx.fillRect(-2, -14, 4, 3);
  ctx.restore();
}

function drawWisp(ctx, w, time) {
  const flicker = 0.75 + Math.sin(time * 6 + w.wobble) * 0.25;
  ctx.save();
  ctx.translate(w.x, w.y);
  const g = ctx.createRadialGradient(0, 0, 2, 0, 0, w.radius + 14);
  g.addColorStop(0, `rgba(150, 80, 255, ${0.55 * flicker})`);
  g.addColorStop(1, 'rgba(150, 80, 255, 0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, 0, w.radius + 14, 0, Math.PI * 2);
  ctx.fill();
  // A ragged shadow body.
  ctx.fillStyle = '#241640';
  ctx.beginPath();
  const spikes = 7;
  for (let i = 0; i <= spikes * 2; i++) {
    const a = (i / (spikes * 2)) * Math.PI * 2;
    const r = i % 2 === 0 ? w.radius : w.radius * 0.62;
    const px = Math.cos(a) * r;
    const py = Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#b06cff';
  ctx.lineWidth = 2;
  ctx.stroke();
  // Two watching eyes — the nearest threat reads at a glance.
  const ex = Math.cos(w.angle || 0) * 3;
  const ey = Math.sin(w.angle || 0) * 3;
  ctx.fillStyle = '#ff5d73';
  ctx.beginPath();
  ctx.arc(-5 + ex, -3 + ey, 2.6, 0, Math.PI * 2);
  ctx.arc(5 + ex, -3 + ey, 2.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawEmber(ctx, e, time) {
  const pulse = 0.8 + Math.sin(e.pulse) * 0.2;
  ctx.save();
  ctx.translate(e.x, e.y);
  const glow = ctx.createRadialGradient(0, 0, 1, 0, 0, e.radius + 12);
  const core = e.gold ? '255, 211, 77' : '127, 216, 255';
  glow.addColorStop(0, `rgba(${core}, ${0.7 * pulse})`);
  glow.addColorStop(1, `rgba(${core}, 0)`);
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, e.radius + 12, 0, Math.PI * 2);
  ctx.fill();
  // A four-point star mote.
  ctx.fillStyle = e.gold ? '#ffd34d' : '#8fe3ff';
  ctx.beginPath();
  ctx.moveTo(0, -e.radius);
  ctx.quadraticCurveTo(2.5, -2.5, e.radius, 0);
  ctx.quadraticCurveTo(2.5, 2.5, 0, e.radius);
  ctx.quadraticCurveTo(-2.5, 2.5, -e.radius, 0);
  ctx.quadraticCurveTo(-2.5, -2.5, 0, -e.radius);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(0, 0, e.radius * 0.28, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawHeart(ctx, h) {
  const pulse = 1 + Math.sin(h.pulse) * 0.12;
  ctx.save();
  ctx.translate(h.x, h.y);
  ctx.scale(pulse, pulse);
  ctx.fillStyle = '#ff8fb0';
  ctx.beginPath();
  ctx.moveTo(0, 8);
  ctx.bezierCurveTo(-12, -2, -8, -11, 0, -5);
  ctx.bezierCurveTo(8, -11, 12, -2, 0, 8);
  ctx.fill();
  ctx.restore();
}

function drawPlayer(ctx, p, time) {
  // The fading tail.
  for (let i = 0; i < p.trail.length; i++) {
    const t = p.trail[i];
    const a = (i / p.trail.length) * 0.35;
    ctx.fillStyle = `rgba(255, 211, 77, ${a})`;
    ctx.beginPath();
    ctx.arc(t.x, t.y, 4 + (i / p.trail.length) * 7, 0, Math.PI * 2);
    ctx.fill();
  }
  const blink = p.invulnerable > 0 && Math.floor(time * 12) % 2 === 0;
  ctx.save();
  ctx.translate(p.x, p.y);
  if (blink) ctx.globalAlpha = 0.35;
  const glow = ctx.createRadialGradient(0, 0, 4, 0, 0, 46);
  glow.addColorStop(0, 'rgba(255, 211, 77, 0.55)');
  glow.addColorStop(1, 'rgba(255, 211, 77, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, 46, 0, Math.PI * 2);
  ctx.fill();
  // The lantern body, tilted toward its motion.
  ctx.rotate(p.angle);
  ctx.fillStyle = '#ffd34d';
  ctx.beginPath();
  ctx.moveTo(12, 0);
  ctx.lineTo(-8, -10);
  ctx.lineTo(-12, 0);
  ctx.lineTo(-8, 10);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#fff3c4';
  ctx.fillRect(-6, -6, 12, 12);
  ctx.fillStyle = '#8a6a2a';
  ctx.fillRect(-2, -16, 4, 4);
  ctx.restore();
  // Dash cooldown ring under the lantern.
  if (p.dashCooldown > 0) {
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 211, 77, 0.5)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 24, -Math.PI / 2, -Math.PI / 2 + (1 - p.dashCooldown / 1.1) * Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}

function drawHud(ctx, game) {
  ctx.save();
  ctx.textBaseline = 'top';
  // Lives, top left: lantern icons, one per life.
  ctx.fillStyle = '#7d94bd';
  ctx.font = 'bold 13px "Segoe UI", Verdana, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('LIVES', 18, 16);
  for (let i = 0; i < 5; i++) {
    drawLanternIcon(ctx, 30 + i * 26, 48, 1, i < game.lives);
  }
  // Score, top center, big and bright.
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffe9a8';
  ctx.font = 'bold 34px "Segoe UI", Verdana, sans-serif';
  ctx.fillText(String(game.score).padStart(6, '0'), WORLD_W / 2, 10);
  ctx.fillStyle = '#7d94bd';
  ctx.font = 'bold 12px "Segoe UI", Verdana, sans-serif';
  ctx.fillText('S C O R E', WORLD_W / 2, 46);
  // Combo, under the score, with its shrinking timer bar.
  if (game.combo >= 2) {
    ctx.fillStyle = '#9fe8ff';
    ctx.font = 'bold 18px "Segoe UI", Verdana, sans-serif';
    ctx.fillText(`COMBO x${game.combo}`, WORLD_W / 2, 66);
    ctx.fillStyle = 'rgba(159, 232, 255, 0.25)';
    ctx.fillRect(WORLD_W / 2 - 40, 90, 80, 4);
    ctx.fillStyle = '#9fe8ff';
    ctx.fillRect(WORLD_W / 2 - 40, 90, 80 * Math.max(0, game.comboTimer / 4), 4);
  }
  // Wave, top right.
  ctx.textAlign = 'right';
  ctx.fillStyle = '#c9a7ff';
  ctx.font = 'bold 30px "Segoe UI", Verdana, sans-serif';
  ctx.fillText(`WAVE ${game.wave}`, WORLD_W - 18, 12);
  ctx.fillStyle = '#7d94bd';
  ctx.font = 'bold 12px "Segoe UI", Verdana, sans-serif';
  ctx.fillText(`${game.embersCollected} / ${game.embersForWave} EMBERS`, WORLD_W - 18, 46);
  // Mute state, bottom right, small.
  ctx.fillStyle = '#5d7196';
  ctx.font = '12px "Segoe UI", Verdana, sans-serif';
  ctx.fillText(game.muted ? 'MUTED (M)' : 'SOUND ON (M)', WORLD_W - 14, WORLD_H - 24);
  ctx.restore();
}

function centerText(ctx, text, y, font, color) {
  ctx.save();
  ctx.font = font;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(text, WORLD_W / 2, y);
  ctx.restore();
}

function drawTitle(ctx, game) {
  ctx.save();
  ctx.fillStyle = 'rgba(5, 7, 15, 0.55)';
  ctx.fillRect(0, 0, WORLD_W, WORLD_H);
  drawLanternIcon(ctx, WORLD_W / 2, 150, 3.2, true);
  centerText(ctx, 'LANTERN DRIFT', 250, 'bold 64px "Segoe UI", Verdana, sans-serif', '#ffe9a8');
  centerText(ctx, 'a little light against the dark', 300, 'italic 20px "Segoe UI", Verdana, sans-serif', '#9fb8dd');
  centerText(ctx, 'Collect ember motes. Dodge the shadow wisps.', 360, '20px "Segoe UI", Verdana, sans-serif', '#cfe3ff');
  centerText(ctx, 'Gold embers are worth 5x — they hide near the wisps.', 390, '20px "Segoe UI", Verdana, sans-serif', '#ffd34d');
  centerText(ctx, 'Dash (Space / click) through embers to score double,', 420, '20px "Segoe UI", Verdana, sans-serif', '#cfe3ff');
  centerText(ctx, 'and through wisps to burn them out.', 448, '20px "Segoe UI", Verdana, sans-serif', '#cfe3ff');
  centerText(ctx, 'Move: WASD / arrows or mouse', 505, 'bold 18px "Segoe UI", Verdana, sans-serif', '#9fe8ff');
  const blink = Math.floor(game.time * 2) % 2 === 0;
  if (blink) centerText(ctx, '— PRESS ENTER OR CLICK TO BEGIN —', 560, 'bold 22px "Segoe UI", Verdana, sans-serif', '#ffffff');
  ctx.restore();
}

function drawGameOver(ctx, game) {
  ctx.save();
  ctx.fillStyle = 'rgba(5, 7, 15, 0.72)';
  ctx.fillRect(0, 0, WORLD_W, WORLD_H);
  centerText(ctx, 'THE LIGHT FADES', 180, 'bold 56px "Segoe UI", Verdana, sans-serif', '#ff8fb0');
  centerText(ctx, 'FINAL SCORE', 260, 'bold 16px "Segoe UI", Verdana, sans-serif', '#7d94bd');
  centerText(ctx, String(game.score), 315, 'bold 72px "Segoe UI", Verdana, sans-serif', '#ffe9a8');
  centerText(ctx, `WAVE ${game.wave}  ·  ${game.embersCollected} EMBERS  ·  ${game.goldCollected} GOLD  ·  BEST COMBO x${game.bestCombo}`, 390, '20px "Segoe UI", Verdana, sans-serif', '#cfe3ff');
  const blink = Math.floor(game.time * 2) % 2 === 0;
  if (blink) centerText(ctx, '— PRESS R TO PLAY AGAIN —', 470, 'bold 22px "Segoe UI", Verdana, sans-serif', '#ffffff');
  ctx.restore();
}

function drawPaused(ctx) {
  ctx.save();
  ctx.fillStyle = 'rgba(5, 7, 15, 0.6)';
  ctx.fillRect(0, 0, WORLD_W, WORLD_H);
  centerText(ctx, 'PAUSED', WORLD_H / 2 - 20, 'bold 52px "Segoe UI", Verdana, sans-serif', '#cfe3ff');
  centerText(ctx, 'Press P to resume', WORLD_H / 2 + 40, '20px "Segoe UI", Verdana, sans-serif', '#9fb8dd');
  ctx.restore();
}

// The whole frame: sky, field, lantern, HUD, overlays.
export function render(ctx, game) {
  const time = game.time;
  ctx.save();
  if (game.shake > 0) {
    const s = game.shake * 14;
    ctx.translate((Math.random() - 0.5) * s, (Math.random() - 0.5) * s);
  }
  // Sky.
  const sky = ctx.createLinearGradient(0, 0, 0, WORLD_H);
  sky.addColorStop(0, '#0a1030');
  sky.addColorStop(0.6, '#070b1a');
  sky.addColorStop(1, '#120a24');
  ctx.fillStyle = sky;
  ctx.fillRect(-20, -20, WORLD_W + 40, WORLD_H + 40);
  // Stars.
  for (const st of game.stars) {
    ctx.globalAlpha = 0.35 + Math.sin(time * st.twSpeed + st.tw) * 0.3;
    ctx.fillStyle = '#bcd2ff';
    ctx.beginPath();
    ctx.arc(st.x, st.y, st.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  for (const e of game.embers) drawEmber(ctx, e, time);
  for (const h of game.hearts) drawHeart(ctx, h);
  for (const w of game.wisps) drawWisp(ctx, w, time);

  // Sparks.
  for (const s of game.sparks) {
    ctx.globalAlpha = Math.max(0, s.life / s.maxLife);
    ctx.fillStyle = s.color;
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Floating score popups.
  ctx.save();
  ctx.textAlign = 'center';
  ctx.font = 'bold 16px "Segoe UI", Verdana, sans-serif';
  for (const pop of game.popups) {
    ctx.globalAlpha = Math.max(0, pop.life / pop.maxLife);
    ctx.fillStyle = pop.color;
    ctx.fillText(pop.text, pop.x, pop.y);
  }
  ctx.restore();

  if (game.phase !== PHASE_TITLE) drawPlayer(ctx, game.player, time);
  drawHud(ctx, game);

  // Wave banner.
  if (game.waveBanner > 0) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, game.waveBanner);
    centerText(ctx, `WAVE ${game.wave}`, WORLD_H / 2 - 60, 'bold 48px "Segoe UI", Verdana, sans-serif', '#c9a7ff');
    ctx.restore();
  }

  // Red hit flash.
  if (game.flash > 0) {
    ctx.fillStyle = `rgba(255, 60, 90, ${game.flash * 0.22})`;
    ctx.fillRect(-20, -20, WORLD_W + 40, WORLD_H + 40);
  }

  if (game.phase === PHASE_TITLE) drawTitle(ctx, game);
  else if (game.phase === PHASE_PAUSED) drawPaused(ctx);
  else if (game.phase === PHASE_GAMEOVER) drawGameOver(ctx, game);
  ctx.restore();
}
