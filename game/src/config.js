// Ember Clash — shared tuning constants.
// One keyboard, two fighters, one cliff at dusk. Everything the fight
// balances on lives here so the other modules stay small and honest.
export const VIEW_W = 1280;
export const VIEW_H = 720;
export const GROUND_Y = 620;
export const GRAVITY = 2400;
export const WALK_SPEED = 300;
export const JUMP_SPEED = -820;
export const FIGHTER_W = 64;
export const FIGHTER_H = 112;
export const MAX_HP = 100;
export const ROUND_SECONDS = 60;
export const ROUNDS_TO_WIN = 2;

// How far a fist or a boot reaches, measured from the attacker's front edge.
export const PUNCH_RANGE = 66;
export const KICK_RANGE = 96;
export const AIR_KICK_RANGE = 80;
export const PUNCH_DAMAGE = 6;
export const KICK_DAMAGE = 10;
export const AIR_KICK_DAMAGE = 8;
export const BLAST_DAMAGE = 12;
export const BLOCK_CHIP = 1;
export const BLAST_BLOCK_CHIP = 2;
export const BLAST_SPEED = 900;
export const BLAST_COST = 100;

// Meter: landing a hit pays the most, eating one still pays something.
export const METER_ON_LAND = 8;
export const METER_ON_TAKEN = 5;
export const METER_ON_BLOCKED_HIT = 2;
export const METER_ON_BLOCKING = 3;

// Freeze frames and shake: a landed hit stops the world for a beat.
export const HITSTOP_PUNCH = 0.055;
export const HITSTOP_KICK = 0.085;
export const HITSTOP_BLAST = 0.09;
export const HITSTUN_PUNCH = 0.22;
export const HITSTUN_KICK = 0.34;
export const HITSTUN_BLAST = 0.38;
export const BLOCKSTUN = 0.14;
export const KNOCKBACK_PUNCH = 16;
export const KNOCKBACK_KICK = 36;
export const KNOCKBACK_BLAST = 26;

// Attack timing: startup, active, recovery — all in seconds.
export const PUNCH_TIME = { startup: 0.06, active: 0.07, recover: 0.15 };
export const KICK_TIME = { startup: 0.12, active: 0.09, recover: 0.23 };
export const AIR_KICK_TIME = { startup: 0.08, active: 0.12, recover: 0.18 };

// Where the fighters stand when a round opens.
export const P1_START_X = 360;
export const P2_START_X = 920;

// The two fighters: names, colours, and the keys that drive them.
export const FIGHTERS = {
  p1: {
    name: 'KIRA',
    title: 'the Ember Fox',
    fur: '#ff7a1a',
    furDark: '#c33d0e',
    belly: '#ffd9a0',
    accent: '#ffb347',
    keys: { left: 'KeyA', right: 'KeyD', jump: 'KeyW', block: 'KeyS', punch: 'KeyF', kick: 'KeyG', blast: 'KeyH' },
  },
  p2: {
    name: 'NOKK',
    title: 'the Frost Wolf',
    fur: '#7fa8d9',
    furDark: '#33507a',
    belly: '#dfe9f5',
    accent: '#9fd8ff',
    keys: { left: 'ArrowLeft', right: 'ArrowRight', jump: 'ArrowUp', block: 'ArrowDown', punch: 'KeyK', kick: 'KeyL', blast: 'Semicolon' },
  },
};
