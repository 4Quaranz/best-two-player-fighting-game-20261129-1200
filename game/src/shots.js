// Ember Clash — staged screenshots.
// ?shot=start stages the title, ?shot=fight a mid-fight exchange, ?shot=blast
// a fireball in flight, ?shot=ko the loser on the cliff floor. Each scene is
// built from the same match objects the live game uses, then frozen so the
// camera catches exactly that moment.
import { GROUND_Y, MAX_HP } from './config.js';
import { makeRng } from './random.js';

function poseFighter(f, x, hp, meter, wins, state, stateTime) {
  f.x = x;
  f.y = GROUND_Y;
  f.hp = hp;
  f.meter = meter;
  f.wins = wins;
  f.state = state;
  f.stateTime = stateTime;
  f.vx = 0;
  f.vy = 0;
  f.grounded = true;
  f.attack = null;
  f.blocking = state === 'block';
  f.flash = 0;
}

export function applyShot(match, name, seed) {
  const rng = makeRng(seed * 31 + 7);
  match.shotName = name;
  match.frozen = true;
  match.time = 1.2;
  match.banner = '';
  match.projectiles = [];
  match.sparks = [];
  match.particles = [];

  // A few embers already in the air so the stage feels alive.
  for (let i = 0; i < 14; i += 1) {
    const brazierX = rng.pick([110, 1170]);
    match.particles.push({
      x: brazierX + rng.range(-30, 30),
      y: rng.range(420, 560),
      vx: rng.range(-12, 12),
      vy: rng.range(-50, -20),
      life: rng.range(0.8, 2.2),
      maxLife: 2.6,
      size: rng.range(2, 5),
      kind: 'ember',
    });
  }

  if (name === 'start') {
    match.phase = 'title';
    poseFighter(match.p1, 360, MAX_HP, 0, 0, 'idle', 0);
    poseFighter(match.p2, 920, MAX_HP, 0, 0, 'idle', 0);
    match.timer = 60;
    match.round = 1;
    return;
  }

  if (name === 'fight') {
    match.phase = 'fight';
    match.round = 1;
    match.timer = 47.3;
    poseFighter(match.p1, 560, 72, 64, 0, 'punch', 0.05);
    match.p1.attack = { kind: 'punch', t: 0.05, startup: 0.06, active: 0.07, recover: 0.15 };
    poseFighter(match.p2, 700, 68, 41, 0, 'hit', 0.08);
    match.p2.flash = 0.12;
    match.totalHits = 5;
    for (let i = 0; i < 12; i += 1) {
      const angle = rng.range(0, Math.PI * 2);
      match.sparks.push({
        x: 640 + Math.cos(angle) * rng.range(4, 26),
        y: 548 + Math.sin(angle) * rng.range(4, 20),
        vx: Math.cos(angle) * rng.range(80, 260),
        vy: Math.sin(angle) * rng.range(40, 200) - 60,
        life: 0.3,
        maxLife: 0.42,
        color: '#ffd23e',
        size: rng.range(2, 5),
      });
    }
    return;
  }

  if (name === 'blast') {
    match.phase = 'fight';
    match.round = 2;
    match.timer = 31.8;
    poseFighter(match.p1, 470, 58, 0, 1, 'blast', 0.12);
    match.p1.attack = { kind: 'blast', t: 0.12, startup: 0.05, active: 0.05, recover: 0.3 };
    poseFighter(match.p2, 830, 64, 88, 0, 'block', 0.1);
    match.projectiles.push({
      x: 660,
      y: GROUND_Y - 74,
      vx: 900,
      owner: 'p1',
      kind: 'ember',
      radius: 15,
      dead: false,
    });
    match.totalHits = 9;
    return;
  }

  if (name === 'ko') {
    match.phase = 'roundEnd';
    match.round = 2;
    match.timer = 12.4;
    match.banner = 'K.O.!';
    match.bannerTime = 0.4;
    poseFighter(match.p1, 560, 81, 32, 1, 'win', 0.5);
    poseFighter(match.p2, 760, 0, 12, 0, 'ko', 0.9);
    match.winner = null;
    match.totalHits = 17;
    for (let i = 0; i < 16; i += 1) {
      const angle = rng.range(0, Math.PI * 2);
      match.sparks.push({
        x: 760 + Math.cos(angle) * rng.range(10, 60),
        y: 590 + Math.sin(angle) * rng.range(4, 24),
        vx: Math.cos(angle) * rng.range(60, 220),
        vy: -Math.abs(Math.sin(angle)) * rng.range(40, 160),
        life: 0.35,
        maxLife: 0.42,
        color: i % 2 ? '#ffd23e' : '#ff8c2e',
        size: rng.range(2, 5),
      });
    }
  }
}
