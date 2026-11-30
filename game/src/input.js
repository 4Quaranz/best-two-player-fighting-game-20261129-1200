// Ember Clash — keyboard input.
// Holds the live key state and remembers fresh presses for one frame, so a
// punch fires once per tap and a held key never auto-fires an attack.
import { FIGHTERS } from './config.js';

const held = new Set();
const fresh = new Set();
let anyGesture = false;

export function installKeyboard() {
  window.addEventListener('keydown', (event) => {
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(event.code)) {
      event.preventDefault();
    }
    anyGesture = true;
    if (event.repeat) return;
    held.add(event.code);
    fresh.add(event.code);
  });
  window.addEventListener('keyup', (event) => {
    held.delete(event.code);
  });
  window.addEventListener('blur', () => {
    held.clear();
    fresh.clear();
  });
}

export function endFrame() {
  fresh.clear();
}

export function isDown(code) {
  return held.has(code);
}

export function wasPressed(code) {
  return fresh.has(code);
}

export function hadGesture() {
  return anyGesture;
}

// Per-fighter intent for this frame: walk direction, jump, block, attacks.
export function readFighterInput(side) {
  const keys = FIGHTERS[side].keys;
  let move = 0;
  if (isDown(keys.left)) move -= 1;
  if (isDown(keys.right)) move += 1;
  return {
    move,
    jump: wasPressed(keys.jump),
    block: isDown(keys.block),
    punch: wasPressed(keys.punch),
    kick: wasPressed(keys.kick),
    blast: wasPressed(keys.blast),
  };
}

export function readSharedInput() {
  return {
    start: wasPressed('Enter'),
    pause: wasPressed('KeyP'),
    restart: wasPressed('KeyR'),
    mute: wasPressed('KeyM'),
  };
}
