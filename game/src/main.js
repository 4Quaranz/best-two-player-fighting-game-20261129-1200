// Ember Clash — boot and the main loop.
// Owns the canvas, the clock, the phase machine and the test hook. The
// fight itself lives in world.js; this file only drives it every frame.
import { VIEW_W, VIEW_H } from './config.js';
import { makeRng } from './random.js';
import { installKeyboard, endFrame, readFighterInput, readSharedInput, hadGesture } from './input.js';
import { initAudio, toggleMute, sfx } from './audio.js';
import { makeMatch, startMatch, updateMatch, snapshot } from './world.js';
import { render } from './render.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(window.location.search);
const seed = Number.parseInt(params.get('seed') || '20261129', 10) || 20261129;
const shotName = params.get('shot');
const rng = makeRng(seed);

const match = makeMatch();
let paused = false;
let lastNow = performance.now();

installKeyboard();

function startFromTitle() {
  initAudio();
  startMatch(match);
}

canvas.addEventListener('pointerdown', () => {
  initAudio();
  if (match.phase === 'title') startFromTitle();
});

function frame(now) {
  const rawDt = (now - lastNow) / 1000;
  lastNow = now;
  const dt = Math.min(0.05, Math.max(0, rawDt));
  const t = now / 1000;

  if (hadGesture()) initAudio();

  const shared = readSharedInput();
  if (shared.mute) toggleMute();
  if (shared.restart && match.phase !== 'title') {
    match.phase = 'title';
    match.phaseTime = 0;
    match.winner = null;
    match.p1.wins = 0;
    match.p2.wins = 0;
    match.banner = '';
    paused = false;
  }
  if (shared.start && match.phase === 'title') startFromTitle();
  if (shared.start && match.phase === 'matchEnd') startFromTitle();
  if (shared.pause && (match.phase === 'fight' || match.phase === 'intro')) paused = !paused;

  if (!paused) {
    // Ambient embers drift up from the two braziers, all game long.
    if (Math.random() < dt * 14) {
      const brazierX = rng.pick([110, VIEW_W - 110]);
      match.particles.push({
        x: brazierX + (Math.random() - 0.5) * 36,
        y: 548 + Math.random() * 8,
        vx: (Math.random() - 0.5) * 24,
        vy: -34 - Math.random() * 46,
        life: 1.4 + Math.random() * 1.2,
        maxLife: 2.6,
        size: 2 + Math.random() * 3,
        kind: 'ember',
      });
    }
    const input1 = readFighterInput('p1');
    const input2 = readFighterInput('p2');
    updateMatch(match, input1, input2, dt, sfx);
  }
  render(ctx, match, t);

  if (paused) {
    ctx.fillStyle = 'rgba(10, 4, 20, 0.55)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.font = 'bold 56px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff';
    ctx.fillText('PAUSED', VIEW_W / 2, 360);
    ctx.font = '20px system-ui, sans-serif';
    ctx.fillText('Press P to resume', VIEW_W / 2, 400);
  }

  endFrame();
  requestAnimationFrame(frame);
}

// A staged screenshot: freeze one dramatic moment of the fight.
if (shotName) applyShot(match, shotName, seed);

// The hook the play-test drives: a live snapshot and the live match.
window.__emberClash = {
  version: 'ember-clash-v2',
  snapshot: () => snapshot(match),
  match,
};

requestAnimationFrame(frame);
