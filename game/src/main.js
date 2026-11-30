// Ember Clash — entry point: the loop, the state machine around the match
// (title, intro, fight, round end, match end), the shared keys, and the
// play-test hook (window.__emberClash) that reports the live state.
import { FIGHTERS, PHASE } from './config.js';
import { Input } from './input.js';
import { Match } from './world.js';
import { Renderer } from './render.js';
import { SoundBank } from './audio.js';
import { applyShot } from './shots.js';
import { mulberry32 } from './random.js';

const canvas = document.getElementById('game');
const statusEl = document.getElementById('status');
const seedParam = Number(new URLSearchParams(window.location.search).get('seed') || 20261129);
const rng = mulberry32(seedParam);

const input = new Input();
input.attach(canvas);
const sounds = new SoundBank();
const renderer = new Renderer(canvas);
renderer.resize();
window.addEventListener('resize', () => renderer.resize());

const match = new Match([FIGHTERS.kira, FIGHTERS.nokk], rng);
const staged = applyShot(match, sounds);
let paused = false;
let lastStatus = '';

window.__emberClash = {
  match,
  snapshot: () => match.snapshot(),
  staged,
  version: 'ember-clash-1.0.0',
};

function setStatus(text) {
  if (text !== lastStatus) {
    lastStatus = text;
    statusEl.textContent = text;
  }
}

function startFight() {
  sounds.ensure();
  match.startMatch();
  setStatus('Round 1. Kira versus Nokk. Fight!');
}

let last = performance.now();
let nowSec = 0;

function frame(nowMs) {
  const rawDt = Math.min(0.05, (nowMs - last) / 1000 || 0.016);
  last = nowMs;
  nowSec = nowMs / 1000;

  if (input.wasPressed('KeyM')) {
    const muted = sounds.toggleMute();
    setStatus(muted ? 'Sound muted.' : 'Sound on.');
  }
  if (input.wasPressed('KeyP') && match.phase === PHASE.FIGHT) {
    paused = !paused;
    setStatus(paused ? 'Paused. Press P to resume.' : 'Fight!');
  }
  if (input.wasPressed('KeyR') && match.phase !== PHASE.TITLE) {
    paused = false;
    startFight();
  }
  if (input.wasPressed('Enter') && match.phase === PHASE.TITLE) {
    startFight();
  }
  if (match.phase === PHASE.TITLE && input.click) {
    const scaleX = window.innerWidth / 1280;
    const scaleY = window.innerHeight / 720;
    const cx = input.click.x / scaleX;
    const cy = input.click.y / scaleY;
    if (cx >= 510 && cx <= 770 && cy >= 452 && cy <= 514) startFight();
  }
  if (input.down.size > 0) sounds.ensure();

  if (!paused) {
    const pads = {
      p1: input.player('p1'),
      p2: input.player('p2'),
    };
    match.update(rawDt, pads, sounds);
  }
  renderer.draw(match, nowSec);

  if (match.phase === PHASE.FIGHT) {
    setStatus(`Round ${match.round}. Kira ${Math.max(0, Math.round(match.p1.hp))} health, Nokk ${Math.max(0, Math.round(match.p2.hp))} health, ${Math.ceil(match.timer)} seconds left.`);
  } else if (match.phase === PHASE.MATCH_END && match.winner) {
    setStatus(`${match.winner.def.name} wins the match. Press R for a rematch.`);
  } else if (match.phase === PHASE.TITLE) {
    setStatus('Ember Clash. Two-player fighting game. Press Enter or click Fight to start.');
  }

  input.endFrame();
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
