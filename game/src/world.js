// Ember Clash — the fight itself: fighters, physics, hits, rounds.
// No drawing here and no sound here; this module only decides what happens
// when two fighters share one cliff. The renderer reads the same objects.
import {
  VIEW_W,
  GROUND_Y,
  GRAVITY,
  WALK_SPEED,
  JUMP_SPEED,
  FIGHTER_W,
  FIGHTER_H,
  MAX_HP,
  ROUND_SECONDS,
  ROUNDS_TO_WIN,
  PUNCH_RANGE,
  KICK_RANGE,
  AIR_KICK_RANGE,
  PUNCH_DAMAGE,
  KICK_DAMAGE,
  AIR_KICK_DAMAGE,
  BLAST_DAMAGE,
  BLOCK_CHIP,
  BLAST_BLOCK_CHIP,
  BLAST_SPEED,
  BLAST_COST,
  METER_ON_LAND,
  METER_ON_TAKEN,
  METER_ON_BLOCKED_HIT,
  METER_ON_BLOCKING,
  HITSTOP_PUNCH,
  HITSTOP_KICK,
  HITSTOP_BLAST,
  HITSTUN_PUNCH,
  HITSTUN_KICK,
  HITSTUN_BLAST,
  BLOCKSTUN,
  KNOCKBACK_PUNCH,
  KNOCKBACK_KICK,
  KNOCKBACK_BLAST,
  PUNCH_TIME,
  KICK_TIME,
  AIR_KICK_TIME,
  P1_START_X,
  P2_START_X,
  FIGHTERS,
} from './config.js';

export function makeFighter(side) {
  return {
    side,
    name: FIGHTERS[side].name,
    title: FIGHTERS[side].title,
    x: side === 'p1' ? P1_START_X : P2_START_X,
    y: GROUND_Y,
    vx: 0,
    vy: 0,
    facing: side === 'p1' ? 1 : -1,
    hp: MAX_HP,
    meter: 0,
    wins: 0,
    state: 'idle',
    stateTime: 0,
    attack: null,
    attackHasHit: false,
    blocking: false,
    grounded: true,
    walkPhase: 0,
    flash: 0,
  };
}

export function makeMatch() {
  return {
    phase: 'title',
    phaseTime: 0,
    round: 1,
    timer: ROUND_SECONDS,
    p1: makeFighter('p1'),
    p2: makeFighter('p2'),
    projectiles: [],
    particles: [],
    sparks: [],
    shake: 0,
    hitstop: 0,
    slowmo: 0,
    totalHits: 0,
    winner: null,
    banner: '',
    bannerTime: 0,
    frozen: false,
    shotName: null,
    time: 0,
  };
}

function resetRoundPositions(match) {
  match.p1.x = P1_START_X;
  match.p2.x = P2_START_X;
  for (const f of [match.p1, match.p2]) {
    f.y = GROUND_Y;
    f.vx = 0;
    f.vy = 0;
    f.hp = MAX_HP;
    f.meter = 0;
    f.state = 'idle';
    f.stateTime = 0;
    f.attack = null;
    f.blocking = false;
    f.grounded = true;
    f.flash = 0;
  }
  match.projectiles = [];
  match.timer = ROUND_SECONDS;
  match.hitstop = 0;
  match.slowmo = 0;
  match.shake = 0;
}

export function startMatch(match) {
  match.p1.wins = 0;
  match.p2.wins = 0;
  match.round = 1;
  match.winner = null;
  resetRoundPositions(match);
  match.phase = 'intro';
  match.phaseTime = 0;
  match.banner = `ROUND ${match.round}`;
  match.bannerTime = 0;
}

function startRound(match) {
  resetRoundPositions(match);
  match.phase = 'intro';
  match.phaseTime = 0;
  match.banner = `ROUND ${match.round}`;
  match.bannerTime = 0;
}

function endRound(match, winner, reason) {
  const loser = winner === match.p1 ? match.p2 : match.p1;
  winner.wins += 1;
  winner.state = 'win';
  winner.stateTime = 0;
  loser.state = 'ko';
  loser.stateTime = 0;
  loser.hp = Math.max(0, loser.hp);
  match.projectiles = [];
  match.slowmo = 1.1;
  match.banner = reason === 'time' ? 'TIME UP' : 'K.O.!';
  match.bannerTime = 0;
  match.phase = 'roundEnd';
  match.phaseTime = 0;
  if (winner.wins >= ROUNDS_TO_WIN) {
    match.winner = winner;
  }
}

function beginAttack(fighter, kind) {
  const spec = kind === 'punch' ? PUNCH_TIME : kind === 'kick' ? KICK_TIME : AIR_KICK_TIME;
  fighter.attack = { kind, t: 0, startup: spec.startup, active: spec.active, recover: spec.recover };
  fighter.attackHasHit = false;
  fighter.state = kind === 'punch' ? 'punch' : 'kick';
  fighter.stateTime = 0;
}

function attackDamage(kind) {
  if (kind === 'punch') return PUNCH_DAMAGE;
  if (kind === 'kick') return KICK_DAMAGE;
  return AIR_KICK_DAMAGE;
}

function attackRange(kind) {
  if (kind === 'punch') return PUNCH_RANGE;
  if (kind === 'kick') return KICK_RANGE;
  return AIR_KICK_RANGE;
}

function attackHitstun(kind) {
  if (kind === 'punch') return HITSTUN_PUNCH;
  if (kind === 'kick') return HITSTUN_KICK;
  return HITSTUN_BLAST;
}

function attackHitstop(kind) {
  if (kind === 'punch') return HITSTOP_PUNCH;
  if (kind === 'kick') return HITSTOP_KICK;
  return HITSTOP_BLAST;
}

function attackKnockback(kind) {
  if (kind === 'punch') return KNOCKBACK_PUNCH;
  if (kind === 'kick') return KNOCKBACK_KICK;
  return KNOCKBACK_BLAST;
}

function gainMeter(fighter, amount) {
  fighter.meter = Math.min(100, fighter.meter + amount);
}

function spawnSparks(match, x, y, color, count) {
  for (let i = 0; i < count; i += 1) {
    const angle = Math.random() * Math.PI * 2;
    const speed = 120 + Math.random() * 320;
    match.sparks.push({
      x, y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 60,
      life: 0.22 + Math.random() * 0.2,
      maxLife: 0.42,
      color,
      size: 2 + Math.random() * 3,
    });
  }
}

function spawnDust(match, x, y, count) {
  for (let i = 0; i < count; i += 1) {
    match.particles.push({
      x: x + (Math.random() - 0.5) * 40,
      y: y - Math.random() * 6,
      vx: (Math.random() - 0.5) * 90,
      vy: -20 - Math.random() * 50,
      life: 0.4 + Math.random() * 0.3,
      maxLife: 0.7,
      size: 3 + Math.random() * 5,
      kind: 'dust',
    });
  }
}

// Resolve one melee swing: whoever stands in the arc takes the hit.
function resolveMelee(match, attacker, defender, kind) {
  const range = attackRange(kind);
  const front = attacker.x + attacker.facing * (FIGHTER_W / 2);
  const gap = (defender.x - front) * attacker.facing;
  const verticalGap = Math.abs(defender.y - attacker.y);
  if (gap < -8 || gap > range || verticalGap > 90) return 'whiff';
  const blocked = defender.blocking && defender.grounded && defender.state !== 'hit' && defender.state !== 'ko';
  const damage = blocked ? BLOCK_CHIP : attackDamage(kind);
  defender.hp = Math.max(0, defender.hp - damage);
  match.totalHits += 1;
  const hitX = front + attacker.facing * Math.min(gap, range * 0.6);
  const hitY = attacker.y - 72;
  if (blocked) {
    defender.state = 'block';
    defender.stateTime = 0;
    defender.hp = Math.max(0, defender.hp);
    gainMeter(defender, METER_ON_BLOCKING);
    gainMeter(attacker, METER_ON_BLOCKED_HIT);
    spawnSparks(match, hitX, hitY, '#9fd8ff', 6);
    match.shake = Math.max(match.shake, 2);
    return 'blocked';
  }
  defender.state = 'hit';
  defender.stateTime = 0;
  defender.flash = 0.14;
  defender.vx = attacker.facing * attackKnockback(kind) * 3;
  gainMeter(attacker, METER_ON_LAND);
  gainMeter(defender, METER_ON_TAKEN);
  spawnSparks(match, hitX, hitY, '#ffd23e', kind === 'punch' ? 10 : 16);
  match.shake = Math.max(match.shake, kind === 'punch' ? 4 : 7);
  match.hitstop = Math.max(match.hitstop, attackHitstop(kind));
  if (defender.hp <= 0) {
    defender.hp = 0;
    return 'ko';
  }
  return 'hit';
}

function fireBlast(match, fighter) {
  if (fighter.meter < BLAST_COST) return false;
  fighter.meter = 0;
  fighter.state = 'blast';
  fighter.stateTime = 0;
  fighter.attack = { kind: 'blast', t: 0, startup: 0.05, active: 0.05, recover: 0.3 };
  fighter.attackHasHit = false;
  match.projectiles.push({
    x: fighter.x + fighter.facing * (FIGHTER_W / 2 + 14),
    y: fighter.y - 74,
    vx: fighter.facing * BLAST_SPEED,
    owner: fighter.side,
    kind: fighter.side === 'p1' ? 'ember' : 'frost',
    radius: 15,
    dead: false,
  });
  return true;
}

function updateProjectiles(match, dt) {
  for (const p of match.projectiles) {
    p.x += p.vx * dt;
    if (Math.random() < 0.6) {
      match.particles.push({
        x: p.x - Math.sign(p.vx) * 12,
        y: p.y + (Math.random() - 0.5) * 16,
        vx: -Math.sign(p.vx) * 40,
        vy: -20 - Math.random() * 30,
        life: 0.3,
        maxLife: 0.3,
        size: 3 + Math.random() * 4,
        kind: p.kind === 'ember' ? 'ember' : 'frost',
      });
    }
  }
  const p1 = match.p1;
  const p2 = match.p2;
  for (const p of match.projectiles) {
    if (p.dead) continue;
    const target = p.owner === 'p1' ? p2 : p1;
    if (target.state === 'ko') continue;
    const dx = p.x - target.x;
    const dy = p.y - (target.y - 56);
    if (Math.abs(dx) < FIGHTER_W / 2 + p.radius && Math.abs(dy) < 70) {
      p.dead = true;
      match.totalHits += 1;
      const blocked = target.blocking && target.grounded && target.state !== 'hit';
      if (blocked) {
        target.hp = Math.max(0, target.hp - BLAST_BLOCK_CHIP);
        target.state = 'block';
        target.stateTime = 0;
        gainMeter(target, METER_ON_BLOCKING);
        spawnSparks(match, p.x, p.y, '#9fd8ff', 8);
      } else {
        target.hp = Math.max(0, target.hp - BLAST_DAMAGE);
        target.state = 'hit';
        target.stateTime = 0;
        target.flash = 0.14;
        target.vx = Math.sign(p.vx) * KNOCKBACK_BLAST * 3;
        gainMeter(target, METER_ON_TAKEN);
        spawnSparks(match, p.x, p.y, p.kind === 'ember' ? '#ff8c2e' : '#7fc4ff', 18);
        match.shake = Math.max(match.shake, 7);
        match.hitstop = Math.max(match.hitstop, HITSTOP_BLAST);
      }
      if (target.hp <= 0) target.hp = 0;
    }
  }
  match.projectiles = match.projectiles.filter((p) => !p.dead && p.x > -60 && p.x < VIEW_W + 60);
}

function updateParticles(match, dt) {
  for (const s of match.sparks) {
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    s.vy += 500 * dt;
    s.life -= dt;
  }
  match.sparks = match.sparks.filter((s) => s.life > 0);
  for (const p of match.particles) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.life -= dt;
  }
  match.particles = match.particles.filter((p) => p.life > 0);
}

// One fighter, one frame of input. Returns 'punch' | 'kick' | 'blast' | null
// when a sound should play for a swing that left the body.
function updateFighter(match, fighter, foe, input, dt) {
  fighter.stateTime += dt;
  if (fighter.flash > 0) fighter.flash -= dt;
  if (fighter.state === 'ko' || fighter.state === 'win') {
    fighter.vx *= 0.8;
    fighter.x += fighter.vx * dt;
    return null;
  }

  // Face the foe, always.
  fighter.facing = foe.x >= fighter.x ? 1 : -1;

  // Hitstun: the fighter watches, nothing else — but gravity still applies
  // if the hit caught them in the air, so a jumped-in fighter falls.
  if (fighter.state === 'hit') {
    fighter.x += fighter.vx * dt;
    fighter.vx *= 0.82;
    if (!fighter.grounded) {
      fighter.vy += GRAVITY * dt;
      fighter.y += fighter.vy * dt;
      if (fighter.y >= GROUND_Y) {
        fighter.y = GROUND_Y;
        fighter.vy = 0;
        fighter.grounded = true;
        spawnDust(match, fighter.x, GROUND_Y, 5);
      }
    }
    if (fighter.stateTime >= (fighter.stunTime || HITSTUN_PUNCH)) {
      fighter.state = 'idle';
      fighter.stateTime = 0;
      fighter.vx = 0;
    }
    return null;
  }
  if (fighter.state === 'block' && fighter.stateTime >= BLOCKSTUN && !fighter.blocking) {
    fighter.state = 'idle';
    fighter.stateTime = 0;
  }

  // An attack in progress: advance its clock, land it in the active window.
  if (fighter.attack) {
    const a = fighter.attack;
    a.t += dt;
    // A short step-in during startup: a swing closes distance instead of
    // whiffing at the edge of its reach, as a real fighter steps into a blow.
    if ((a.kind === 'punch' || a.kind === 'kick') && a.t < a.startup && fighter.grounded) {
      fighter.x += fighter.facing * 260 * dt;
    }
    if (!fighter.attackHasHit && a.t >= a.startup && a.t <= a.startup + a.active) {
      fighter.attackHasHit = true;
      const kind = a.kind;
      if (kind !== 'blast') {
        const result = resolveMelee(match, fighter, foe, kind);
        if (result === 'ko') return 'ko';
        if (result === 'hit' || result === 'blocked') {
          foe.stunTime = result === 'blocked' ? BLOCKSTUN : attackHitstun(kind);
          return result === 'blocked' ? 'block' : kind;
        }
        return 'whiff';
      }
    }
    if (a.t >= a.startup + a.active + a.recover) {
      fighter.attack = null;
      fighter.state = 'idle';
      fighter.stateTime = 0;
    }
    if (!fighter.grounded) {
      fighter.vy += GRAVITY * dt;
      fighter.y += fighter.vy * dt;
      if (fighter.y >= GROUND_Y) {
        fighter.y = GROUND_Y;
        fighter.vy = 0;
        fighter.grounded = true;
        fighter.attack = null;
        fighter.state = 'idle';
        fighter.stateTime = 0;
        spawnDust(match, fighter.x, GROUND_Y, 5);
      }
    }
    return null;
  }

  // Grounded, free to act.
  fighter.blocking = !!input.block && fighter.grounded;
  if (fighter.blocking) {
    fighter.state = 'block';
    fighter.vx = 0;
    return null;
  }
  if (fighter.state === 'block') {
    fighter.state = 'idle';
    fighter.stateTime = 0;
  }

  if (input.jump && fighter.grounded) {
    fighter.vy = JUMP_SPEED;
    fighter.grounded = false;
    fighter.state = 'jump';
    fighter.stateTime = 0;
    spawnDust(match, fighter.x, GROUND_Y, 6);
    return 'jump';
  }

  if (!fighter.grounded) {
    fighter.vy += GRAVITY * dt;
    fighter.y += fighter.vy * dt;
    if (input.kick && fighter.state !== 'kick') {
      beginAttack(fighter, 'airkick');
      return 'whiff';
    }
    if (fighter.y >= GROUND_Y) {
      fighter.y = GROUND_Y;
      fighter.vy = 0;
      fighter.grounded = true;
      fighter.state = 'idle';
      fighter.stateTime = 0;
      spawnDust(match, fighter.x, GROUND_Y, 5);
    } else {
      fighter.state = 'jump';
    }
    return null;
  }

  if (input.blast) {
    if (fireBlast(match, fighter)) return 'blast';
    return null;
  }
  if (input.punch) {
    beginAttack(fighter, 'punch');
    return 'whiff';
  }
  if (input.kick) {
    beginAttack(fighter, 'kick');
    return 'whiff';
  }

  // Walk.
  if (input.move !== 0) {
    fighter.x += input.move * WALK_SPEED * dt;
    fighter.state = 'walk';
    fighter.walkPhase += dt * 11;
  } else if (fighter.state !== 'idle') {
    fighter.state = 'idle';
    fighter.stateTime = 0;
  }

  // Bodies never overlap: push apart, and never leave the cliff.
  fighter.x = Math.max(40, Math.min(VIEW_W - 40, fighter.x));
  return null;
}

function separateFighters(match) {
  const a = match.p1;
  const b = match.p2;
  const minGap = FIGHTER_W - 6;
  const gap = b.x - a.x;
  if (Math.abs(gap) < minGap) {
    const push = (minGap - Math.abs(gap)) / 2;
    const dir = gap >= 0 ? 1 : -1;
    a.x -= dir * push;
    b.x += dir * push;
    a.x = Math.max(40, Math.min(VIEW_W - 40, a.x));
    b.x = Math.max(40, Math.min(VIEW_W - 40, b.x));
  }
}

function checkRoundEnd(match) {
  if (match.p1.hp <= 0 && match.p2.hp <= 0) {
    // A double KO: nobody takes the round, it is fought again.
    match.banner = 'DRAW';
    match.bannerTime = 0;
    match.phase = 'roundEnd';
    match.phaseTime = 0;
    match.p1.state = 'ko';
    match.p1.stateTime = 0;
    match.p2.state = 'ko';
    match.p2.stateTime = 0;
    match.projectiles = [];
    match.slowmo = 1.1;
    return true;
  }
  if (match.p1.hp <= 0) {
    endRound(match, match.p2, 'ko');
    return true;
  }
  if (match.p2.hp <= 0) {
    endRound(match, match.p1, 'ko');
    return true;
  }
  if (match.timer <= 0) {
    if (match.p1.hp === match.p2.hp) {
      match.banner = 'DRAW';
      match.bannerTime = 0;
      match.phase = 'roundEnd';
      match.phaseTime = 0;
      match.p1.state = 'idle';
      match.p2.state = 'idle';
      match.slowmo = 0;
      return true;
    }
    endRound(match, match.p1.hp > match.p2.hp ? match.p1 : match.p2, 'time');
    return true;
  }
  return false;
}

export function updateMatch(match, input1, input2, dt, sounds) {
  match.time += dt;
  if (match.bannerTime < 10) match.bannerTime += dt;
  if (match.frozen) {
    updateParticles(match, dt);
    return;
  }

  // Hit-stop freezes the fighters, not the sparks.
  if (match.hitstop > 0) {
    match.hitstop -= dt;
    updateParticles(match, dt * 0.4);
    return;
  }
  if (match.slowmo > 0) {
    match.slowmo -= dt;
    dt *= 0.35;
  }

  match.phaseTime += dt;

  if (match.phase === 'intro') {
    if (match.phaseTime < 0.55) {
      match.banner = `ROUND ${match.round}`;
    } else {
      match.banner = 'FIGHT!';
    }
    if (match.phaseTime >= 1.0) {
      match.phase = 'fight';
      match.phaseTime = 0;
      match.banner = '';
      if (sounds) sounds.bell();
    }
    updateParticles(match, dt);
    return;
  }

  if (match.phase === 'roundEnd') {
    updateParticles(match, dt);
    if (match.phaseTime >= 2.4) {
      if (match.winner) {
        match.phase = 'matchEnd';
        match.phaseTime = 0;
        match.banner = `${match.winner.name} WINS`;
        match.bannerTime = 0;
        if (sounds) sounds.roundWin();
      } else if (match.banner === 'DRAW') {
        startRound(match);
      } else {
        match.round += 1;
        startRound(match);
      }
    }
    return;
  }

  if (match.phase !== 'fight') {
    updateParticles(match, dt);
    return;
  }

  match.timer -= dt;
  const s1 = updateFighter(match, match.p1, match.p2, input1, dt);
  const s2 = updateFighter(match, match.p2, match.p1, input2, dt);
  separateFighters(match);
  updateProjectiles(match, dt);
  updateParticles(match, dt);
  if (match.shake > 0) match.shake = Math.max(0, match.shake - dt * 26);

  if (sounds) {
    for (const s of [s1, s2]) {
      if (!s) continue;
      if (s === 'punch' || s === 'kick') sounds[s === 'punch' ? 'punch' : 'kick']();
      else if (s === 'block') sounds.block();
      else if (s === 'whiff') sounds.whiff();
      else if (s === 'blast') sounds.blast();
      else if (s === 'jump') sounds.jump();
      else if (s === 'ko') sounds.ko();
    }
  }

  checkRoundEnd(match);
}

export function snapshot(match) {
  const slim = (f) => ({
    x: Math.round(f.x),
    y: Math.round(f.y),
    hp: f.hp,
    meter: Math.round(f.meter),
    state: f.state,
    wins: f.wins,
  });
  return {
    phase: match.phase,
    round: match.round,
    timer: Math.max(0, Math.round(match.timer * 10) / 10),
    totalHits: match.totalHits,
    projectiles: match.projectiles.length,
    p1: slim(match.p1),
    p2: slim(match.p2),
  };
}
