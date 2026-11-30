// Ember Clash — everything the eye sees, drawn on one canvas.
// The world module decides what happens; this module decides what it looks
// like: a dusk cliff, two braziers, and two fighters drawn from code.
import { VIEW_W, VIEW_H, GROUND_Y, FIGHTER_W, FIGHTER_H, MAX_HP, FIGHTERS } from './config.js';
import { makeRng } from './random.js';

const skyStars = [];
{
  const rng = makeRng(20261129);
  for (let i = 0; i < 70; i += 1) {
    skyStars.push({ x: rng.range(0, VIEW_W), y: rng.range(0, 300), r: rng.range(0.6, 1.8), tw: rng.range(0, Math.PI * 2) });
  }
}

const ridgeFar = [];
const ridgeNear = [];
{
  const rng = makeRng(777);
  let x = -40;
  while (x < VIEW_W + 80) {
    ridgeFar.push({ x, y: rng.range(330, 420) });
    x += rng.range(90, 180);
  }
  x = -40;
  while (x < VIEW_W + 80) {
    ridgeNear.push({ x, y: rng.range(430, 500) });
    x += rng.range(70, 150);
  }
}

function limb(ctx, x1, y1, x2, y2, w, color) {
  ctx.strokeStyle = color;
  ctx.lineWidth = w;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

function flame(ctx, x, y, size, t, seed) {
  const wob = Math.sin(t * 7 + seed) * size * 0.12;
  const grad = ctx.createRadialGradient(x, y - size * 0.4, 2, x, y - size * 0.4, size);
  grad.addColorStop(0, '#fff3b0');
  grad.addColorStop(0.45, '#ffb347');
  grad.addColorStop(1, 'rgba(230, 60, 10, 0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(x - size * 0.55, y);
  ctx.quadraticCurveTo(x - size * 0.7 + wob, y - size * 0.7, x + wob * 0.5, y - size * 1.15);
  ctx.quadraticCurveTo(x + size * 0.6 + wob, y - size * 0.6, x + size * 0.55, y);
  ctx.closePath();
  ctx.fill();
}

function drawBackground(ctx, match, t) {
  const sky = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  sky.addColorStop(0, '#241239');
  sky.addColorStop(0.45, '#5b2350');
  sky.addColorStop(0.75, '#c65a2e');
  sky.addColorStop(1, '#2a1608');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  for (const s of skyStars) {
    const a = 0.35 + 0.4 * Math.abs(Math.sin(t * 0.8 + s.tw));
    ctx.fillStyle = `rgba(255, 255, 255, ${a.toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    ctx.fill();
  }

  // The low moon, half-hidden by dusk.
  const moon = ctx.createRadialGradient(1010, 130, 10, 1010, 130, 90);
  moon.addColorStop(0, 'rgba(255, 240, 200, 0.95)');
  moon.addColorStop(0.5, 'rgba(255, 220, 160, 0.55)');
  moon.addColorStop(1, 'rgba(255, 220, 160, 0)');
  ctx.fillStyle = moon;
  ctx.beginPath();
  ctx.arc(1010, 130, 90, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffeec2';
  ctx.beginPath();
  ctx.arc(1010, 130, 46, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(220, 190, 140, 0.7)';
  ctx.beginPath();
  ctx.arc(995, 118, 9, 0, Math.PI * 2);
  ctx.arc(1024, 142, 6, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#3a2050';
  ctx.beginPath();
  ctx.moveTo(0, 470);
  for (const p of ridgeFar) ctx.lineTo(p.x, p.y);
  ctx.lineTo(VIEW_W, 470);
  ctx.lineTo(VIEW_W, VIEW_H);
  ctx.lineTo(0, VIEW_H);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#2a1535';
  ctx.beginPath();
  ctx.moveTo(0, 540);
  for (const p of ridgeNear) ctx.lineTo(p.x, p.y);
  ctx.lineTo(VIEW_W, 540);
  ctx.lineTo(VIEW_W, VIEW_H);
  ctx.lineTo(0, VIEW_H);
  ctx.closePath();
  ctx.fill();

  // The cliff floor.
  const ground = ctx.createLinearGradient(0, GROUND_Y - 6, 0, VIEW_H);
  ground.addColorStop(0, '#4a2c17');
  ground.addColorStop(0.25, '#33200f');
  ground.addColorStop(1, '#160b04');
  ctx.fillStyle = ground;
  ctx.fillRect(0, GROUND_Y, VIEW_W, VIEW_H - GROUND_Y);
  ctx.fillStyle = '#6b4a26';
  ctx.fillRect(0, GROUND_Y - 4, VIEW_W, 5);
  ctx.fillStyle = 'rgba(255, 150, 60, 0.25)';
  ctx.fillRect(0, GROUND_Y - 4, VIEW_W, 2);

  // Grass tufts and pebbles, seeded so they never move.
  const rng = makeRng(4242);
  ctx.strokeStyle = 'rgba(120, 90, 50, 0.8)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 26; i += 1) {
    const gx = rng.range(30, VIEW_W - 30);
    const gy = rng.range(GROUND_Y + 14, VIEW_H - 12);
    ctx.beginPath();
    ctx.moveTo(gx, gy);
    ctx.lineTo(gx - 4, gy - 9);
    ctx.moveTo(gx + 3, gy);
    ctx.lineTo(gx + 6, gy - 8);
    ctx.stroke();
  }

  drawBrazier(ctx, 110, GROUND_Y, t, 1);
  drawBrazier(ctx, VIEW_W - 110, GROUND_Y, t, 2.4);
}

function drawBrazier(ctx, x, groundY, t, seed) {
  ctx.fillStyle = '#1d1208';
  ctx.fillRect(x - 26, groundY - 66, 52, 66);
  ctx.fillStyle = '#3d2a16';
  ctx.fillRect(x - 30, groundY - 72, 60, 10);
  ctx.fillStyle = '#54371c';
  ctx.beginPath();
  ctx.moveTo(x - 34, groundY - 70);
  ctx.lineTo(x + 34, groundY - 70);
  ctx.lineTo(x + 24, groundY - 46);
  ctx.lineTo(x - 24, groundY - 46);
  ctx.closePath();
  ctx.fill();
  flame(ctx, x, groundY - 66, 34, t, seed);
  flame(ctx, x - 8, groundY - 66, 22, t, seed + 1.7);
  flame(ctx, x + 9, groundY - 66, 20, t, seed + 3.1);
  const glow = ctx.createRadialGradient(x, groundY - 80, 4, x, groundY - 80, 120);
  glow.addColorStop(0, 'rgba(255, 150, 50, 0.20)');
  glow.addColorStop(1, 'rgba(255, 150, 50, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(x, groundY - 80, 120, 0, Math.PI * 2);
  ctx.fill();
}

function drawFighter(ctx, f, t) {
  const spec = FIGHTERS[f.side];
  const bob = f.state === 'idle' ? Math.sin(t * 2.4 + (f.side === 'p1' ? 0 : 2)) * 2 : 0;
  ctx.save();
  ctx.translate(f.x, f.y);
  if (f.state === 'ko') {
    // Down on the cliff, on his back, one arm thrown out.
    ctx.translate(0, -14);
    ctx.rotate(f.facing * 0.12);
    ctx.scale(f.facing, 1);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
    ctx.beginPath();
    ctx.ellipse(6, 12, 58, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    limb(ctx, -30, -8, 34, -4, 20, spec.furDark);
    limb(ctx, -34, -6, -52, 6, 13, spec.fur);
    limb(ctx, 30, -6, 52, 2, 13, spec.fur);
    ctx.fillStyle = spec.fur;
    ctx.beginPath();
    ctx.arc(52, -10, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = spec.belly;
    ctx.beginPath();
    ctx.arc(54, -6, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }

  ctx.scale(f.facing, 1);
  const lean = f.state === 'hit' ? -0.22 : f.state === 'punch' || f.state === 'kick' ? 0.14 : f.state === 'block' ? -0.08 : 0;
  ctx.rotate(lean);

  // Shadow.
  ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
  ctx.beginPath();
  ctx.ellipse(0, 2, 42, 7, 0, 0, Math.PI * 2);
  ctx.fill();

  const hipY = -58 + bob * 0.4;
  const chestY = -96 + bob;
  const headY = -112 + bob;

  // Tail: a fox brush for Kira, a wolf brush for Nokk.
  ctx.strokeStyle = spec.fur;
  ctx.lineWidth = f.side === 'p1' ? 13 : 10;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-16, hipY + 6);
  const wag = Math.sin(t * 3 + (f.side === 'p1' ? 1 : 0)) * 6;
  ctx.quadraticCurveTo(-44, hipY - 6 + wag, -52, hipY - 34 + wag);
  ctx.stroke();
  ctx.strokeStyle = spec.belly;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(-44, hipY - 12 + wag);
  ctx.quadraticCurveTo(-50, hipY - 22 + wag, -52, hipY - 34 + wag);
  ctx.stroke();

  // Legs.
  const walkSwing = f.state === 'walk' ? Math.sin(f.walkPhase) * 16 : 0;
  const airTuck = !f.grounded ? 14 : 0;
  if (f.state === 'kick') {
    // The striking leg drives straight out, the standing leg holds.
    limb(ctx, -6, hipY, -14, -2, 13, spec.furDark);
    limb(ctx, 6, hipY, 52, chestY + 22, 14, spec.fur);
    ctx.fillStyle = spec.accent;
    ctx.beginPath();
    ctx.arc(56, chestY + 22, 8, 0, Math.PI * 2);
    ctx.fill();
  } else {
    limb(ctx, -8, hipY, -14 + walkSwing, -2 - airTuck, 13, spec.furDark);
    limb(ctx, 8, hipY, 16 - walkSwing, -2 - airTuck, 13, spec.fur);
  }

  // Torso with a belt and a pale chest.
  ctx.fillStyle = spec.fur;
  ctx.beginPath();
  ctx.moveTo(-20, hipY);
  ctx.quadraticCurveTo(-24, chestY + 8, -14, chestY);
  ctx.lineTo(14, chestY);
  ctx.quadraticCurveTo(24, chestY + 8, 20, hipY);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = spec.belly;
  ctx.beginPath();
  ctx.ellipse(6, chestY + 14, 11, 18, 0.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = spec.furDark;
  ctx.fillRect(-21, hipY - 8, 42, 7);

  // Back arm, tucked in guard.
  limb(ctx, -10, chestY + 6, -24, chestY + 26, 10, spec.furDark);

  // Front arm: the pose is the state.
  if (f.state === 'punch') {
    const reach = 46 + Math.sin(Math.min(1, f.stateTime / 0.06) * Math.PI * 0.5) * 6;
    limb(ctx, 10, chestY + 6, reach, chestY + 2, 11, spec.fur);
    ctx.fillStyle = spec.accent;
    ctx.beginPath();
    ctx.arc(reach + 4, chestY + 2, 8, 0, Math.PI * 2);
    ctx.fill();
  } else if (f.state === 'blast') {
    limb(ctx, 10, chestY + 6, 48, chestY - 6, 11, spec.fur);
    ctx.fillStyle = f.side === 'p1' ? '#ffb347' : '#9fd8ff';
    ctx.beginPath();
    ctx.arc(52, chestY - 6, 9, 0, Math.PI * 2);
    ctx.fill();
  } else if (f.state === 'block') {
    limb(ctx, 10, chestY + 6, 30, chestY + 12, 11, spec.fur);
    limb(ctx, -8, chestY + 4, 26, chestY + 20, 10, spec.furDark);
  } else if (f.state === 'win') {
    limb(ctx, 10, chestY + 6, 34, chestY - 34, 11, spec.fur);
    ctx.fillStyle = spec.accent;
    ctx.beginPath();
    ctx.arc(36, chestY - 38, 8, 0, Math.PI * 2);
    ctx.fill();
  } else if (f.state === 'hit') {
    limb(ctx, 10, chestY + 6, 26, chestY + 30, 10, spec.fur);
  } else {
    const guardBob = Math.sin(t * 2.4 + (f.side === 'p1' ? 0 : 2)) * 2;
    limb(ctx, 10, chestY + 6, 28, chestY + 16 + guardBob, 11, spec.fur);
  }

  // Head: ears, muzzle, eye. Kira's ears are tall fox ears; Nokk's are
  // shorter wolf ears with a longer snout.
  const earH = f.side === 'p1' ? 20 : 15;
  ctx.fillStyle = spec.fur;
  ctx.beginPath();
  ctx.moveTo(-12, headY - 8);
  ctx.lineTo(-8, headY - 8 - earH);
  ctx.lineTo(-2, headY - 10);
  ctx.closePath();
  ctx.moveTo(6, headY - 10);
  ctx.lineTo(12, headY - 8 - earH);
  ctx.lineTo(16, headY - 8);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = spec.furDark;
  ctx.beginPath();
  ctx.moveTo(-9, headY - 10);
  ctx.lineTo(-7, headY - 8 - earH + 5);
  ctx.lineTo(-4, headY - 11);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.arc(2, headY, 17, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = spec.belly;
  const snout = f.side === 'p1' ? 10 : 13;
  ctx.beginPath();
  ctx.ellipse(12, headY + 5, snout, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1a1210';
  ctx.beginPath();
  ctx.arc(20, headY + 3, 3, 0, Math.PI * 2);
  ctx.fill();
  // Eye: open and bright, or a squeezed-shut line when hit.
  if (f.state === 'hit' || f.state === 'ko') {
    ctx.strokeStyle = '#1a1210';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(2, headY - 4);
    ctx.lineTo(10, headY - 4);
    ctx.stroke();
  } else {
    ctx.fillStyle = f.side === 'p1' ? '#fff3b0' : '#dff1ff';
    ctx.beginPath();
    ctx.arc(7, headY - 4, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1a1210';
    ctx.beginPath();
    ctx.arc(9, headY - 4, 2.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // A brief white flash right after taking a hit, tight on the torso.
  if (f.flash > 0) {
    ctx.globalAlpha = Math.min(0.35, f.flash * 2.5);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(0, chestY + 4, 30, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}

function drawProjectiles(ctx, match) {
  for (const p of match.projectiles) {
    const isEmber = p.kind === 'ember';
    const glow = ctx.createRadialGradient(p.x, p.y, 2, p.x, p.y, 34);
    glow.addColorStop(0, isEmber ? 'rgba(255, 240, 170, 0.95)' : 'rgba(220, 240, 255, 0.95)');
    glow.addColorStop(0.4, isEmber ? 'rgba(255, 140, 46, 0.7)' : 'rgba(127, 196, 255, 0.7)');
    glow.addColorStop(1, 'rgba(255, 140, 46, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = isEmber ? '#ff8c2e' : '#7fc4ff';
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff8e0';
    ctx.beginPath();
    ctx.arc(p.x - 3, p.y - 3, 5, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawSparks(ctx, match) {
  for (const s of match.sparks) {
    const a = Math.max(0, s.life / s.maxLife);
    ctx.strokeStyle = s.color;
    ctx.globalAlpha = a;
    ctx.lineWidth = s.size;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(s.x, s.y);
    ctx.lineTo(s.x - s.vx * 0.03, s.y - s.vy * 0.03);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

function drawParticles(ctx, match) {
  for (const p of match.particles) {
    const a = Math.max(0, p.life / p.maxLife);
    if (p.kind === 'dust') {
      ctx.fillStyle = `rgba(180, 140, 100, ${(a * 0.5).toFixed(3)})`;
    } else if (p.kind === 'ember') {
      ctx.fillStyle = `rgba(255, 150, 60, ${a.toFixed(3)})`;
    } else {
      ctx.fillStyle = `rgba(160, 210, 255, ${a.toFixed(3)})`;
    }
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size * a + 1, 0, Math.PI * 2);
    ctx.fill();
  }
}

// A white ghost trails the health bar: damage just taken drains slowly,
// so a heavy hit reads at a glance even after the bar has settled.
const shownHp = { p1: MAX_HP, p2: MAX_HP };

function healthBar(ctx, x, y, w, hp, shown, facing, color) {
  ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
  ctx.fillRect(x - 3, y - 3, w + 6, 22);
  ctx.fillStyle = '#3a0d0d';
  ctx.fillRect(x, y, w, 16);
  const frac = Math.max(0, hp / MAX_HP);
  const ghostFrac = Math.max(0, shown / MAX_HP);
  const grad = ctx.createLinearGradient(x, y, x + w, y);
  grad.addColorStop(0, color);
  grad.addColorStop(1, '#ffd23e');
  ctx.fillStyle = grad;
  if (facing > 0) {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
    ctx.fillRect(x + w * frac, y, w * Math.max(0, ghostFrac - frac), 16);
    ctx.fillStyle = grad;
    ctx.fillRect(x, y, w * frac, 16);
  } else {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
    ctx.fillRect(x + w * (1 - ghostFrac), y, w * Math.max(0, ghostFrac - frac), 16);
    ctx.fillStyle = grad;
    ctx.fillRect(x + w * (1 - frac), y, w * frac, 16);
  }
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
  ctx.lineWidth = 2;
  ctx.strokeRect(x - 3, y - 3, w + 6, 22);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
  ctx.fillRect(x, y, w, 5);
}

function meterBar(ctx, x, y, w, meter, facing) {
  ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
  ctx.fillRect(x - 2, y - 2, w + 4, 10);
  ctx.fillStyle = '#1c2438';
  ctx.fillRect(x, y, w, 6);
  const frac = Math.max(0, Math.min(1, meter / 100));
  const full = frac >= 1;
  ctx.fillStyle = full ? '#ffd23e' : '#ff8c2e';
  if (facing > 0) ctx.fillRect(x, y, w * frac, 6);
  else ctx.fillRect(x + w * (1 - frac), y, w * frac, 6);
  if (full) {
    ctx.fillStyle = '#fff3b0';
    ctx.font = 'bold 11px system-ui, sans-serif';
    ctx.textAlign = facing > 0 ? 'left' : 'right';
    ctx.fillText('BLAST READY', facing > 0 ? x : x + w, y + 20);
  }
}

function drawHud(ctx, match) {
  ctx.textBaseline = 'alphabetic';
  // Names.
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffb347';
  ctx.fillText('KIRA', 40, 44);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#9fd8ff';
  ctx.fillText('NOKK', VIEW_W - 40, 44);
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(255, 255, 255, 0.65)';
  ctx.textAlign = 'left';
  ctx.fillText('the Ember Fox', 40, 62);
  ctx.textAlign = 'right';
  ctx.fillText('the Frost Wolf', VIEW_W - 40, 62);

  // The ghost bar eases toward the real health, a little every frame.
  shownHp.p1 += (match.p1.hp - shownHp.p1) * 0.06;
  shownHp.p2 += (match.p2.hp - shownHp.p2) * 0.06;
  if (Math.abs(shownHp.p1 - match.p1.hp) < 0.4) shownHp.p1 = match.p1.hp;
  if (Math.abs(shownHp.p2 - match.p2.hp) < 0.4) shownHp.p2 = match.p2.hp;
  healthBar(ctx, 40, 70, 480, match.p1.hp, shownHp.p1, 1, '#ff5a1f');
  healthBar(ctx, VIEW_W - 520, 70, 480, match.p2.hp, shownHp.p2, -1, '#4f9be0');
  meterBar(ctx, 40, 100, 200, match.p1.meter, 1);
  meterBar(ctx, VIEW_W - 240, 100, 200, match.p2.meter, -1);

  // Timer in the middle.
  ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
  ctx.beginPath();
  ctx.arc(VIEW_W / 2, 82, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 30px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(String(Math.ceil(Math.max(0, match.timer))), VIEW_W / 2, 93);

  // Round pips.
  for (let i = 0; i < 2; i += 1) {
    ctx.fillStyle = i < match.p1.wins ? '#ffd23e' : 'rgba(255,255,255,0.25)';
    ctx.beginPath();
    ctx.arc(560 + i * 18, 132, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = i < match.p2.wins ? '#ffd23e' : 'rgba(255,255,255,0.25)';
    ctx.beginPath();
    ctx.arc(VIEW_W - 560 - i * 18, 132, 6, 0, Math.PI * 2);
    ctx.fill();
  }
}

function bigText(ctx, text, y, size, color, glow) {
  ctx.font = `bold ${size}px system-ui, sans-serif`;
  ctx.textAlign = 'center';
  if (glow) {
    ctx.shadowColor = glow;
    ctx.shadowBlur = 26;
  }
  ctx.fillStyle = color;
  ctx.fillText(text, VIEW_W / 2, y);
  ctx.shadowBlur = 0;
}

function drawOverlays(ctx, match, t) {
  if (match.phase === 'title') {
    ctx.fillStyle = 'rgba(10, 4, 20, 0.45)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    bigText(ctx, 'EMBER CLASH', 250, 92, '#ffb347', '#ff5a1f');
    ctx.font = 'bold 24px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff';
    ctx.fillText('KIRA the Ember Fox  vs  NOKK the Frost Wolf', VIEW_W / 2, 300);
    ctx.font = '20px system-ui, sans-serif';
    ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.fillText('Best of three rounds  ·  60 seconds  ·  first to two round wins takes the match', VIEW_W / 2, 336);
    const pulse = 0.65 + 0.35 * Math.sin(t * 3);
    ctx.globalAlpha = pulse;
    bigText(ctx, 'PRESS ENTER OR CLICK FIGHT', 420, 34, '#ffffff', '#ffb347');
    ctx.globalAlpha = 1;
    ctx.font = '17px system-ui, sans-serif';
    ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
    ctx.fillText('P1 — A/D move · W jump · S block · F punch · G kick · H ember blast', VIEW_W / 2, 480);
    ctx.fillText('P2 — ←/→ move · ↑ jump · ↓ block · K punch · L kick · ; frost blast', VIEW_W / 2, 508);
    ctx.fillText('P pause · R restart · M mute', VIEW_W / 2, 536);
    return;
  }
  if (match.phase === 'intro' || match.banner) {
    if (match.banner) {
      const scale = match.banner === 'FIGHT!' ? 1.15 : 1;
      bigText(ctx, match.banner, 330, Math.round(64 * scale), match.banner === 'K.O.!' ? '#ff3b30' : '#ffffff', '#ff8c2e');
    }
  }
  if (match.phase === 'roundEnd' && match.banner === 'DRAW') {
    bigText(ctx, 'DRAW — FIGHT AGAIN', 330, 56, '#ffffff', '#9fd8ff');
  }
  if (match.phase === 'matchEnd' && match.winner) {
    ctx.fillStyle = 'rgba(10, 4, 20, 0.5)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    bigText(ctx, `${match.winner.name} WINS`, 300, 72, '#ffd23e', '#ff8c2e');
    ctx.font = '22px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(`${match.winner.name} ${match.winner.title} takes the match ${Math.max(match.p1.wins, match.p2.wins)}–${Math.min(match.p1.wins, match.p2.wins)}.`, VIEW_W / 2, 350);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
    ctx.fillText('Press R to fight again', VIEW_W / 2, 390);
  }
}

export function render(ctx, match, t) {
  ctx.save();
  if (match.shake > 0) {
    const s = match.shake;
    ctx.translate((Math.random() - 0.5) * s, (Math.random() - 0.5) * s);
  }
  drawBackground(ctx, match, t);
  drawParticles(ctx, match);
  drawFighter(ctx, match.p2, t);
  drawFighter(ctx, match.p1, t);
  drawProjectiles(ctx, match);
  drawSparks(ctx, match);
  ctx.restore();
  drawHud(ctx, match);
  drawOverlays(ctx, match, t);
}
