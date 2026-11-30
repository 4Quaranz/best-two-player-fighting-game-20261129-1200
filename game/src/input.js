// Ember Clash — keyboard state for both players plus the shared keys
// (pause, restart, mute, start) and a click position for the title button.
import { CONTROLS } from './config.js';

export class Input {
  constructor() {
    this.down = new Set();
    this.pressed = new Set();
    this.click = null;
    this.onKeyDown = (event) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) {
        event.preventDefault();
      }
      if (!event.repeat) this.pressed.add(event.code);
      this.down.add(event.code);
    };
    this.onKeyUp = (event) => {
      this.down.delete(event.code);
    };
    this.onMouseDown = (event) => {
      const rect = event.target.getBoundingClientRect();
      this.click = { x: event.clientX - rect.left, y: event.clientY - rect.top };
    };
    this.onBlur = () => {
      this.down.clear();
      this.pressed.clear();
    };
  }

  attach(canvas) {
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onBlur);
    canvas.addEventListener('mousedown', this.onMouseDown);
  }

  detach(canvas) {
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.onBlur);
    canvas.removeEventListener('mousedown', this.onMouseDown);
  }

  held(code) {
    return this.down.has(code);
  }

  wasPressed(code) {
    return this.pressed.has(code);
  }

  // Per-player view: movement, block and attack edges for one side.
  player(side) {
    const map = CONTROLS[side];
    return {
      left: this.held(map.left),
      right: this.held(map.right),
      jump: this.wasPressed(map.jump),
      block: this.held(map.block),
      punch: this.wasPressed(map.punch),
      kick: this.wasPressed(map.kick),
      blast: this.wasPressed(map.blast),
    };
  }

  endFrame() {
    this.pressed.clear();
    this.click = null;
  }
}
