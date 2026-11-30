// Ember Clash — every pixel is drawn in code on one canvas: the twilight
// cliff arena, two original fighters (a fox and a wolf, drawn as vector
// shapes with walk, punch, kick, block, hit and KO poses), the HUD with
// health bars, timer, round pips and meters, and the title screen.
import { FLOOR_Y, MAX_HP, MAX_METER, PHASE, VIEW_H, VIEW_W } from './config.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
  }

  resize() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    this.canvas.width = Math.floor(VIEW_W * dpr);
    this.canvas.height = Math.floor(VIEW_H * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  draw(match, now) {
    const ctx = this.ctx;
    ctx.save();
    if (match.shake > 0.3) {
      ctx.translate((Math.random() - 0.5) * match.shake, (Math.random() - 0.5) * match.shake);
    }
    this.drawBackground(ctx, match, now);
    this.drawProjectiles(ctx, match);
    this.drawFighter(ctx, match.p2, match, now);
    this.drawFighter(ctx, match.p1, match, now);
    this.drawParticles(ctx, match);
    ctx.restore();
    this.drawHud(ctx, match);
    if (match.phase === PHASE.TITLE) this.drawTitle(ctx, match, now);
    else if (match.phase === PHASE.INTRO || match.phase === PHASE.ROUND_END) this.drawAnnounce(ctx, match, now);
    else if (match.phase === PHASE.MATCH_END) this.drawMatchEnd(ctx, match, now);
  }

  drawBackground(ctx, match, now) {
    const sky = ctx.createLinearGradient(0, 0, 0, VIEW_H);
    sky.addColorStop(0, '#1b1033');
    sky.addColorStop(0.45, '#57244a');
    sky.addColorStop(0.72, '#c65a2e');
    sky.addColorStop(1, '#2a1420');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);

    // Moon and its glow.
    ctx.save();
    ctx.fillStyle = '#ffeecf';
    ctx.shadowColor = '#ffdf9e';
    ctx.shadowBlur = 60;
    ctx.beginPath();
    ctx.arc(1060, 130, 52, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = 'rgba(255, 220, 160, 0.25)';
    ctx.beginPath();
    ctx.arc(1042, 118, 10, 0, Math.PI * 2);
    ctx.arc(1078, 146, 7, 0, Math.PI * 2);
    ctx.fill();

    // Distant ridges.
    ctx.fillStyle = '#3a1d4d';
    ctx.beginPath();
    ctx.moveTo(0, 470);
    ctx.lineTo(180, 330); ctx.lineTo(360, 440); ctx.lineTo(560, 300);
    ctx.lineTo(760, 450); ctx.lineTo(960, 330); ctx.lineTo(1140, 440);
    ctx.lineTo(1280, 360); ctx.lineTo(1280, 720); ctx.lineTo(0, 720);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#2a1538';
    ctx.beginPath();
    ctx.moveTo(0, 520);
    ctx.lineTo(220, 410); ctx.lineTo(470, 510); ctx.lineTo(700, 400);
    ctx.lineTo(940, 510); ctx.lineTo(1160, 420); ctx.lineTo(1280, 480);
    ctx.lineTo(1280, 720); ctx.lineTo(0, 720);
    ctx.closePath();
    ctx.fill();

    // Stone floor with a glowing ember seam.
    const floor = ctx.createLinearGradient(0, FLOOR_Y, 0, VIEW_H);
    floor.addColorStop(0, '#4a3448');
    floor.addColorStop(1, '#241626');
    ctx.fillStyle = floor;
    ctx.fillRect(0, FLOOR_Y, VIEW_W, VIEW_H - FLOOR_Y);
    ctx.fillStyle = '#5d4258';
    ctx.fillRect(0, FLOOR_Y, VIEW_W, 6);
    ctx.fillStyle = '#ff7a2f';
    ctx.fillRect(0, FLOOR_Y + 6, VIEW_W, 2);
    ctx.fillStyle = 'rgba(255, 122, 47, 0.16)';
    ctx.fillRect(0, FLOOR_Y + 8, VIEW_W, 10);
    // Flagstones.
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.25)';
    ctx.lineWidth = 2;
    for (let x = 90; x < VIEW_W; x += 170) {
      ctx.beginPath();
      ctx.moveTo(x, FLOOR_Y + 12);
      ctx.lineTo(x - 24, VIEW_H);
      ctx.stroke();
    }

    // Braziers at both ends, flames flickering with the clock.
    this.drawBrazier(ctx, 84, now);
    this.drawBrazier(ctx, VIEW_W - 84, now);
  }

  drawBrazier(ctx, x, now) {
    ctx.fillStyle = '#2c2130';
    ctx.fillRect(x - 26, FLOOR_Y - 34, 52, 34);
    ctx.fillStyle = '#6b4a35';
    ctx.fillRect(x - 32, FLOOR_Y - 42, 64, 10);
    const flick = Math.sin(now * 9 + x) * 4 + Math.sin(now * 23 + x * 2) * 2;
    ctx.save();
    ctx.shadowColor = '#ff9a3c';
    ctx.shadowBlur = 26;
    ctx.fillStyle = '#ff9a3c';
    ctx.beginPath();
    ctx.moveTo(x - 16, FLOOR_Y - 42);
    ctx.quadraticCurveTo(x - 20, FLOOR_Y - 78 + flick, x, FLOOR_Y - 92 + flick);
    ctx.quadraticCurveTo(x + 20, FLOOR_Y - 78 + flick, x + 16, FLOOR_Y - 42);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffd23f';
    ctx.beginPath();
    ctx.moveTo(x - 8, FLOOR_Y - 42);
    ctx.quadraticCurveTo(x - 10, FLOOR_Y - 62 + flick, x, FLOOR_Y - 70 + flick);
    ctx.quadraticCurveTo(x + 10, FLOOR_Y - 62 + flick, x + 8, FLOOR_Y - 42);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  drawProjectiles(ctx, match) {
    for (const p of match.projectiles) {
      ctx.save();
      ctx.shadowColor = p.from.def.accent;
      ctx.shadowBlur = 24;
      ctx.fillStyle = p.from.def.accent;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius * 0.45, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  drawParticles(ctx, match) {
    for (const p of match.particles) {
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  drawFighter(ctx, f, match, now) {
    const { def } = f;
    const dir = f.facing;
    const bob = f.state === 'idle' ? Math.sin(now * 2.4 + (f === match.p1 ? 0 : 2)) * 2 : 0;
    const groundY = f.y;
    ctx.save();
    ctx.translate(f.x, groundY + bob * (f.onGround ? 1 : 0));
    ctx.scale(dir, 1);

    // Shadow.
    ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
    ctx.beginPath();
    ctx.ellipse(0, 2, 44, 8, 0, 0, Math.PI * 2);
    ctx.fill();

    if (f.state === 'ko') {
      this.drawKoBody(ctx, f);
      ctx.restore();
      return;
    }

    const flash = f.flash > 0;
    const bodyColor = flash ? '#ffffff' : def.body;
    const darkColor = flash ? '#ffe9e9' : def.dark;
    const walkSwing = f.state === 'walk' ? Math.sin(f.walkCycle) * 10 : 0;
    const crouch = f.state === 'block' ? 8 : 0;
    const lean = f.state === 'hit' ? -8 : f.state === 'attack' ? 6 : 0;

    // Tail.
    ctx.strokeStyle = darkColor;
    ctx.lineWidth = 11;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-16, -58);
    const tailWave = Math.sin(now * 3 + (f === match.p1 ? 0 : 1.5)) * 8;
    if (def.tail === 'fox') {
      ctx.quadraticCurveTo(-44, -66 + tailWave, -52, -40 + tailWave);
    } else {
      ctx.quadraticCurveTo(-40, -84 + tailWave, -30, -96 + tailWave);
    }
    ctx.stroke();
    ctx.strokeStyle = def.light;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(-38, -58 + tailWave * 0.4);
    ctx.quadraticCurveTo(-48, -52 + tailWave, -52, -40 + tailWave);
    ctx.stroke();

    // Back leg, front leg.
    ctx.strokeStyle = darkColor;
    ctx.lineWidth = 13;
    ctx.beginPath();
    ctx.moveTo(-6, -52);
    ctx.lineTo(-14 - walkSwing, 0);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(8, -52);
    ctx.lineTo(16 + walkSwing, 0);
    ctx.stroke();

    // Torso.
    ctx.fillStyle = bodyColor;
    roundRect(ctx, -20, -104 + crouch, 42, 58, 14);
    ctx.fill();
    ctx.fillStyle = def.light;
    roundRect(ctx, 2, -96 + crouch, 16, 40, 8);
    ctx.fill();

    // Head with ears.
    ctx.fillStyle = bodyColor;
    ctx.beginPath();
    ctx.arc(8 + lean, -118 + crouch, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = bodyColor;
    ctx.beginPath();
    if (def.ear === 'fox') {
      ctx.moveTo(-6 + lean, -132 + crouch);
      ctx.lineTo(-2 + lean, -152 + crouch);
      ctx.lineTo(6 + lean, -134 + crouch);
      ctx.moveTo(14 + lean, -134 + crouch);
      ctx.lineTo(22 + lean, -152 + crouch);
      ctx.lineTo(28 + lean, -132 + crouch);
    } else {
      ctx.moveTo(-4 + lean, -130 + crouch);
      ctx.lineTo(0 + lean, -146 + crouch);
      ctx.lineTo(10 + lean, -132 + crouch);
      ctx.moveTo(14 + lean, -132 + crouch);
      ctx.lineTo(22 + lean, -146 + crouch);
      ctx.lineTo(28 + lean, -130 + crouch);
    }
    ctx.fill();
    // Muzzle + eye.
    ctx.fillStyle = def.light;
    ctx.beginPath();
    ctx.ellipse(24 + lean, -112 + crouch, 9, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#14101a';
    ctx.beginPath();
    ctx.arc(14 + lean, -122 + crouch, 3.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#14101a';
    ctx.beginPath();
    ctx.arc(31 + lean, -113 + crouch, 2.6, 0, Math.PI * 2);
    ctx.fill();

    // Arms: pose depends on the fighter's state.
    this.drawArms(ctx, f, bodyColor, darkColor, crouch, lean);
    ctx.restore();

    // Name tag above the fighter.
    ctx.save();
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
    const label = `${def.name} · ${def.title}`;
    const w = ctx.measureText(label).width + 16;
    roundRect(ctx, f.x - w / 2, f.y - 168, w, 20, 10);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.fillText(label, f.x, f.y - 154);
    ctx.restore();
  }

  drawArms(ctx, f, bodyColor, darkColor, crouch, lean) {
    const { def } = f;
    ctx.lineCap = 'round';
    // Rear arm, tucked.
    ctx.strokeStyle = darkColor;
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(-8, -88 + crouch);
    ctx.lineTo(-20, -62 + crouch);
    ctx.stroke();

    // Front arm.
    ctx.strokeStyle = bodyColor;
    ctx.lineWidth = 11;
    const move = f.move;
    const t = f.moveT || 0;
    if (f.state === 'block') {
      ctx.beginPath();
      ctx.moveTo(8, -88 + crouch);
      ctx.lineTo(30, -96 + crouch);
      ctx.stroke();
      ctx.strokeStyle = def.accent;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(34, -88 + crouch, 14, -1.2, 1.2);
      ctx.stroke();
      return;
    }
    if (f.state === 'attack' && move === 'punch') {
      const ext = t < 0.07 ? (t / 0.07) * 34 : 34;
      ctx.beginPath();
      ctx.moveTo(10, -88 + crouch);
      ctx.lineTo(10 + ext, -88 + crouch);
      ctx.stroke();
      ctx.fillStyle = def.light;
      ctx.beginPath();
      ctx.arc(12 + ext, -88 + crouch, 8, 0, Math.PI * 2);
      ctx.fill();
      return;
    }
    if (f.state === 'attack' && move === 'kick') {
      // Kick is a leg: draw the extended leg instead of the arm.
      ctx.beginPath();
      ctx.moveTo(10, -88 + crouch);
      ctx.lineTo(24, -64 + crouch);
      ctx.stroke();
      const ext = t < 0.13 ? (t / 0.13) * 52 : 52;
      ctx.strokeStyle = darkColor;
      ctx.lineWidth = 13;
      ctx.beginPath();
      ctx.moveTo(8, -52);
      ctx.lineTo(8 + ext, -72);
      ctx.stroke();
      ctx.fillStyle = def.light;
      ctx.beginPath();
      ctx.arc(10 + ext, -72, 8, 0, Math.PI * 2);
      ctx.fill();
      return;
    }
    if (f.state === 'airAttack') {
      ctx.beginPath();
      ctx.moveTo(10, -88 + crouch);
      ctx.lineTo(26, -70 + crouch);
      ctx.stroke();
      ctx.strokeStyle = darkColor;
      ctx.lineWidth = 13;
      ctx.beginPath();
      ctx.moveTo(8, -52);
      ctx.lineTo(52, -66);
      ctx.stroke();
      return;
    }
    if (f.state === 'attack' && move === 'blast') {
      ctx.beginPath();
      ctx.moveTo(10, -88 + crouch);
      ctx.lineTo(30, -78 + crouch);
      ctx.stroke();
      ctx.save();
      ctx.shadowColor = def.accent;
      ctx.shadowBlur = 18;
      ctx.fillStyle = def.accent;
      ctx.beginPath();
      ctx.arc(38, -78 + crouch, 9 + Math.sin(performance.now() / 40) * 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      return;
    }
    // Guard pose.
    ctx.beginPath();
    ctx.moveTo(10, -88 + crouch);
    ctx.lineTo(26, -78 + crouch);
    ctx.stroke();
  }

  drawKoBody(ctx, f) {
    const { def } = f;
    ctx.fillStyle = def.dark;
    roundRect(ctx, -52, -22, 104, 24, 12);
    ctx.fill();
    ctx.fillStyle = def.body;
    ctx.beginPath();
    ctx.arc(52, -14, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = def.light;
    ctx.beginPath();
    ctx.arc(58, -10, 7, 0, Math.PI * 2);
    ctx.fill();
    // Dizzy stars.
    ctx.fillStyle = '#ffd23f';
    for (let i = 0; i < 3; i += 1) {
      const a = (i / 3) * Math.PI * 2 + performance.now() / 500;
      ctx.beginPath();
      ctx.arc(52 + Math.cos(a) * 26, -34 + Math.sin(a) * 8, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  drawHud(ctx, match) {
    const { p1, p2 } = match;
    // Health bars.
    this.drawHealthBar(ctx, 48, 34, 470, false, p1);
    this.drawHealthBar(ctx, VIEW_W - 48 - 470, 34, 470, true, p2);

    // Timer disc.
    ctx.save();
    ctx.fillStyle = '#14101a';
    ctx.strokeStyle = '#ffd23f';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(VIEW_W / 2, 52, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = match.timer <= 10 && match.phase === PHASE.FIGHT ? '#ff5a4e' : '#ffffff';
    ctx.font = 'bold 30px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(Math.ceil(match.timer)), VIEW_W / 2, 54);
    ctx.restore();

    // Round pips under the timer.
    for (let i = 0; i < 2; i += 1) {
      ctx.fillStyle = p1.wins > i ? '#ffd23f' : 'rgba(255, 255, 255, 0.25)';
      ctx.beginPath();
      ctx.arc(VIEW_W / 2 - 52 - i * 18, 100, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = p2.wins > i ? '#7fe7ff' : 'rgba(255, 255, 255, 0.25)';
      ctx.beginPath();
      ctx.arc(VIEW_W / 2 + 52 + i * 18, 100, 6, 0, Math.PI * 2);
      ctx.fill();
    }

    // Meter bars at the bottom corners.
    this.drawMeter(ctx, 48, VIEW_H - 34, p1, false);
    this.drawMeter(ctx, VIEW_W - 48 - 220, VIEW_H - 34, p2, true);

    // Controls hint during the fight.
    if (match.phase === PHASE.FIGHT) {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
      ctx.font = '12px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('P1: A/D move · W jump · S block · F punch · G kick · H blast      P2: ←/→ move · ↑ jump · ↓ block · K punch · L kick · ; blast      P pause · R restart · M mute', VIEW_W / 2, VIEW_H - 8);
    }
  }

  drawHealthBar(ctx, x, y, w, right, f) {
    const hpFrac = Math.max(0, f.hpShown / MAX_HP);
    const hpReal = Math.max(0, f.hp / MAX_HP);
    ctx.save();
    ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
    roundRect(ctx, x - 4, y - 4, w + 8, 26, 6);
    ctx.fill();
    // Ghost (delayed) damage in pale red, real health on top.
    ctx.fillStyle = '#e8e8e8';
    const ghostX = right ? x + w * (1 - hpFrac) : x;
    ctx.fillRect(ghostX, y, w * hpFrac, 18);
    ctx.fillStyle = f.hp <= 25 ? '#ff5a4e' : '#ffd23f';
    const realX = right ? x + w * (1 - hpReal) : x;
    ctx.fillRect(realX, y, w * hpReal, 18);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.textAlign = right ? 'right' : 'left';
    ctx.fillText(f.def.name, right ? x + w : x, y + 38);
    ctx.font = '12px system-ui, sans-serif';
    ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
    ctx.fillText(f.def.title, right ? x + w : x, y + 54);
    ctx.restore();
  }

  drawMeter(ctx, x, y, f, right) {
    const frac = f.meter / MAX_METER;
    const ready = f.meter >= MAX_METER;
    ctx.save();
    ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
    roundRect(ctx, x - 4, y - 4, 228, 16, 8);
    ctx.fill();
    ctx.fillStyle = ready ? f.def.accent : f.def.body;
    const w = 220 * frac;
    if (w > 0) {
      const bx = right ? x + 220 - w : x;
      ctx.fillRect(bx, y, w, 8);
    }
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 11px system-ui, sans-serif';
    ctx.textAlign = right ? 'right' : 'left';
    ctx.fillText(ready ? 'BLAST READY' : 'METER', right ? x + 220 : x, y - 8);
    ctx.restore();
  }

  drawAnnounce(ctx, match, now) {
    if (!match.announce) return;
    ctx.save();
    ctx.textAlign = 'center';
    const pulse = 1 + Math.sin(now * 6) * 0.03;
    ctx.translate(VIEW_W / 2, 250);
    ctx.scale(pulse, pulse);
    ctx.font = 'bold 84px system-ui, sans-serif';
    ctx.shadowColor = 'rgba(0, 0, 0, 0.6)';
    ctx.shadowBlur = 18;
    ctx.fillStyle = match.phase === PHASE.ROUND_END ? '#ff5a4e' : '#ffd23f';
    ctx.fillText(match.announce, 0, 0);
    ctx.restore();
    if (match.announceSub) {
      ctx.save();
      ctx.textAlign = 'center';
      ctx.font = '20px system-ui, sans-serif';
      ctx.fillStyle = '#ffffff';
      ctx.shadowColor = 'rgba(0, 0, 0, 0.6)';
      ctx.shadowBlur = 8;
      ctx.fillText(match.announceSub, VIEW_W / 2, 292);
      ctx.restore();
    }
  }

  drawTitle(ctx, match, now) {
    ctx.save();
    ctx.fillStyle = 'rgba(10, 6, 18, 0.62)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd23f';
    ctx.font = 'bold 92px system-ui, sans-serif';
    ctx.shadowColor = '#ff7a2f';
    ctx.shadowBlur = 34;
    ctx.fillText('EMBER CLASH', VIEW_W / 2, 200);
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#ffffff';
    ctx.font = '24px system-ui, sans-serif';
    ctx.fillText('A two-player fighting game — one keyboard, one arena', VIEW_W / 2, 246);
    ctx.font = 'bold 22px system-ui, sans-serif';
    ctx.fillStyle = '#ffb347';
    ctx.fillText('KIRA · the Ember Fox', VIEW_W / 2 - 260, 310);
    ctx.fillStyle = '#7fe7ff';
    ctx.fillText('NOKK · the Frost Wolf', VIEW_W / 2 + 260, 310);
    ctx.fillStyle = '#ffffff';
    ctx.font = '17px system-ui, sans-serif';
    ctx.fillText('Player 1 — A / D move · W jump · S block · F punch · G kick · H ember blast', VIEW_W / 2, 360);
    ctx.fillText('Player 2 — ← / → move · ↑ jump · ↓ block · K punch · L kick · ; frost blast', VIEW_W / 2, 388);
    ctx.fillText('Best of three rounds · 60 seconds a round · Block to chip away nothing, fill your meter, unleash the blast', VIEW_W / 2, 416);
    // Start button.
    const bx = VIEW_W / 2 - 130;
    const by = 452;
    const glow = 0.6 + Math.sin(now * 4) * 0.4;
    ctx.save();
    ctx.shadowColor = '#ff7a2f';
    ctx.shadowBlur = 20 * glow;
    ctx.fillStyle = '#e8542f';
    roundRect(ctx, bx, by, 260, 62, 12);
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 26px system-ui, sans-serif';
    ctx.fillText('▶  FIGHT', VIEW_W / 2, by + 41);
    ctx.font = '14px system-ui, sans-serif';
    ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
    ctx.fillText('Press Enter or click FIGHT — P pause · R restart · M mute', VIEW_W / 2, by + 92);
    ctx.restore();
  }

  drawMatchEnd(ctx, match, now) {
    if (!match.winner) return;
    ctx.save();
    ctx.fillStyle = 'rgba(10, 6, 18, 0.55)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.textAlign = 'center';
    ctx.fillStyle = match.winner.def.accent;
    ctx.font = 'bold 76px system-ui, sans-serif';
    ctx.shadowColor = match.winner.def.accent;
    ctx.shadowBlur = 30;
    ctx.fillText(match.announce, VIEW_W / 2, 260);
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#ffffff';
    ctx.font = '22px system-ui, sans-serif';
    ctx.fillText(match.announceSub, VIEW_W / 2, 306);
    ctx.font = '18px system-ui, sans-serif';
    ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
    ctx.fillText('Press R for a rematch — same fighters, fresh rounds', VIEW_W / 2, 350);
    ctx.restore();
  }
}
