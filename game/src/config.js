// Ember Clash — shared constants for the arena, the fighters and every move.
// One screen, two fighters, best of three rounds, 60 seconds a round.
export const VIEW_W = 1280;
export const VIEW_H = 720;
export const FLOOR_Y = 612;
export const GRAVITY = 2100;
export const WALK_SPEED = 300;
export const JUMP_SPEED = 820;
export const ROUND_TIME = 60;
export const ROUNDS_TO_WIN = 2;
export const MAX_HP = 100;
export const MAX_METER = 100;

// A move: windup / active / recover in seconds, reach in px, damage, pushback.
export const MOVES = {
  punch: { windup: 0.07, active: 0.09, recover: 0.14, reach: 66, damage: 6, push: 130, height: 34, meter: 9 },
  kick: { windup: 0.13, active: 0.11, recover: 0.22, reach: 96, damage: 10, push: 260, height: 30, meter: 13 },
  airKick: { windup: 0.0, active: 0.22, recover: 0.12, reach: 84, damage: 8, push: 220, height: 30, meter: 11 },
  blast: { windup: 0.16, active: 0.08, recover: 0.30, reach: 70, damage: 4, push: 120, height: 30, meter: 0 },
};

export const PROJECTILE = { speed: 620, damage: 12, radius: 16, life: 1.6 };

export const PHASE = {
  TITLE: 'title',
  INTRO: 'intro',
  FIGHT: 'fight',
  ROUND_END: 'roundEnd',
  MATCH_END: 'matchEnd',
};

export const FIGHTERS = {
  kira: {
    id: 'kira',
    name: 'KIRA',
    title: 'the Ember Fox',
    body: '#e8542f',
    dark: '#8f2a12',
    light: '#ffb347',
    accent: '#ffd23f',
    ear: 'fox',
    tail: 'fox',
  },
  nokk: {
    id: 'nokk',
    name: 'NOKK',
    title: 'the Frost Wolf',
    body: '#3f8fd2',
    dark: '#1d4e89',
    light: '#a8d8ff',
    accent: '#7fe7ff',
    ear: 'wolf',
    tail: 'wolf',
  },
};

export const CONTROLS = {
  p1: { left: 'KeyA', right: 'KeyD', jump: 'KeyW', block: 'KeyS', punch: 'KeyF', kick: 'KeyG', blast: 'KeyH' },
  p2: { left: 'ArrowLeft', right: 'ArrowRight', jump: 'ArrowUp', block: 'ArrowDown', punch: 'KeyK', kick: 'KeyL', blast: 'Semicolon' },
};
