// Ember Clash — the fight itself: two fighters, physics, every move's
// timing and reach, blocking, the ember/frost meter and blast projectiles,
// particles, and the best-of-three round flow with a 60-second timer.
import {
  FLOOR_Y, GRAVITY, JUMP_SPEED, MAX_HP, MAX_METER, MOVES, PHASE, PROJECTILE,
  ROUND_TIME, ROUNDS_TO_WIN, VIEW_W, WALK_SPEED,
} from './config.js';

export { PHASE } from './config.js';

function makeFighter(def, x, facing) {
  return {
    def,
    x,
    y: FLOOR_Y,
    vx: 0,
    vy: 0,
    facing,
    hp: MAX_HP,
    hpShown: MAX_HP,
    meter: 0,
    wins: 0,
    state: 'idle',
    stateT: 0,
    move: null,
    moveT: 0,
    moveHit: false,
    blocking: false,
    onGround: true,
    walkCycle: 0,
    flash: 0,
  };
}

export class Match {
  constructor(defs, rng) {
    this.rng = rng;
    this.p1 = makeFighter(defs[0], VIEW_W * 0.32, 1);
    this.p2 = makeFighter(defs[1], VIEW_W * 0.68, -1);
    this.phase = PHASE.TITLE;
    this.phaseT = 0;
    this.round = 1;
    this.timer = ROUND_TIME;
    this.announce = '';
    this.announceSub = '';
    this.winner = null;
    this.roundWinner = null;
    this.projectiles = [];
    this.particles = [];
    this.shake = 0;
    this.time = 0;
    this.slowmo = 1;
    this.stagedFreeze = false;
    this.events = [];
    this.totalHits = 0;
  }

  startMatch() {
    this.stagedFreeze = false;
    this.p1.wins = 0;
    this.p2.wins = 0;
    this.round = 1;
    this.beginRound();
  }

  beginRound() {
    const p1x = VIEW_W * 0.32;
    const p2x = VIEW_W * 0.68;
    for (const [f, x, facing] of [[this.p1, p1x, 1], [this.p2, p2x, -1]]) {
      f.x = x;
      f.y = FLOOR_Y;
      f.vx = 0;
      f.vy = 0;
      f.facing = facing;
      f.hp = MAX_HP;
      f.hpShown = MAX_HP;
      f.state = 'idle';
      f.stateT = 0;
      f.move = null;
      f.moveT = 0;
      f.moveHit = false;
      f.blocking = false;
      f.onGround = true;
      f.flash = 0;
    }
    this.projectiles = [];
    this.particles = [];
    this.timer = ROUND_TIME;
    this.phase = PHASE.INTRO;
    this.phaseT = 0;
    this.announce = `ROUND ${this.round}`;
    this.announceSub = 'First to two rounds takes the clash';
    this.roundWinner = null;
    this.slowmo = 1;
    this.events.push('roundStart');
  }

  bodyOf(f) {
    return { x: f.x - 26, y: f.y - 108, w: 52, h: 108 };
  }

  startMove(f, name) {
    const move = MOVES[name];
    if (!move) return false;
    if (name === 'blast') {
      if (f.meter < MAX_METER) return false;
      f.meter = 0;
    }
    f.move = name;
    f.moveT = 0;
    f.moveHit = false;
    f.state = name === 'airKick' ? 'airAttack' : 'attack';
    f.stateT = 0;
    return true;
  }

  spawnBlast(f) {
    this.projectiles.push({
      x: f.x + f.facing * 44,
      y: f.y - 62,
      vx: f.facing * PROJECTILE.speed,
      from: f,
      life: PROJECTILE.life,
      radius: PROJECTILE.radius,
    });
    this.burst(f.x + f.facing * 60, f.y - 62, f.def.accent, 14, 260);
  }

  burst(x, y, color, count, speed) {
    for (let i = 0; i < count; i += 1) {
      const angle = this.rng() * Math.PI * 2;
      const v = (0.3 + this.rng() * 0.7) * speed;
      this.particles.push({
        x, y,
        vx: Math.cos(angle) * v,
        vy: Math.sin(angle) * v - 80,
        life: 0.35 + this.rng() * 0.45,
        maxLife: 0.8,
        size: 2 + this.rng() * 4,
        color,
        gravity: 500,
      });
    }
  }

  embers(dt) {
    if (this.rng() < dt * 14) {
      this.particles.push({
        x: 60 + this.rng() * (VIEW_W - 120),
        y: FLOOR_Y + 4,
        vx: (this.rng() - 0.5) * 30,
        vy: -30 - this.rng() * 70,
        life: 1.2 + this.rng() * 1.2,
        maxLife: 2.4,
        size: 1.5 + this.rng() * 2.5,
        color: this.rng() < 0.5 ? '#ff9a3c' : '#ffd23f',
        gravity: -40,
      });
    }
  }

  applyHit(attacker, defender, move, blocked) {
    const chip = blocked ? 1 : 0;
    const damage = blocked ? chip : move.damage;
    defender.hp = Math.max(0, defender.hp - damage);
    attacker.meter = Math.min(MAX_METER, attacker.meter + move.meter);
    defender.meter = Math.min(MAX_METER, defender.meter + (blocked ? 2 : 5));
    defender.vx = attacker.facing * move.push * (blocked ? 0.4 : 1);
    if (!blocked) {
      defender.state = 'hit';
      defender.stateT = 0;
      defender.move = null;
      defender.flash = 0.18;
      this.shake = Math.max(this.shake, move.damage >= 10 ? 7 : 4);
      this.burst(defender.x, defender.y - 70, '#ffffff', 8, 220);
      this.burst(defender.x, defender.y - 70, attacker.def.accent, 10, 280);
    } else {
      this.burst(defender.x + attacker.facing * -30, defender.y - 70, '#bfe9ff', 6, 160);
    }
    this.totalHits += 1;
    this.events.push(blocked ? 'blocked' : 'hit');
    if (defender.hp <= 0) this.endRound(attacker);
  }

  endRound(winner) {
    if (this.phase !== PHASE.FIGHT) return;
    this.roundWinner = winner;
    winner.wins += 1;
    this.phase = PHASE.ROUND_END;
    this.phaseT = 0;
    this.announce = winner.hp <= 0 ? 'DOUBLE K.O.!' : 'K.O.!';
    this.announceSub = `${winner.def.name} takes round ${this.round}`;
    this.slowmo = 0.35;
    const loser = winner === this.p1 ? this.p2 : this.p1;
    loser.state = 'ko';
    loser.stateT = 0;
    loser.move = null;
    this.burst(loser.x, loser.y - 60, winner.def.accent, 26, 420);
    this.shake = 12;
    this.events.push('ko');
  }

  endRoundTimeout() {
    if (this.phase !== PHASE.FIGHT) return;
    const [w, l] = this.p1.hp === this.p2.hp
      ? [null, null]
      : this.p1.hp > this.p2.hp ? [this.p1, this.p2] : [this.p2, this.p1];
    if (!w) {
      this.roundWinner = null;
      this.phase = PHASE.ROUND_END;
      this.phaseT = 0;
      this.announce = 'TIME UP — DRAW';
      this.announceSub = 'No one takes the round';
      this.events.push('timeoutDraw');
      return;
    }
    this.roundWinner = w;
    w.wins += 1;
    this.phase = PHASE.ROUND_END;
    this.phaseT = 0;
    this.announce = 'TIME UP';
    this.announceSub = `${w.def.name} takes round ${this.round} on health`;
    l.state = 'idle';
    l.stateT = 0;
    this.events.push('timeout');
  }

  update(dt, input, sounds) {
    if (this.stagedFreeze) {
      // Staged screenshot scene: hold the pose, only the clock advances
      // (torch flames flicker from the render clock, not the match clock).
      this.time += dt;
      return;
    }
    const step = dt * this.slowmo;
    this.time += step;
    this.phaseT += step;
    if (this.shake > 0) this.shake = Math.max(0, this.shake - dt * 26);

    if (this.phase === PHASE.TITLE) {
      this.embers(step);
      this.updateParticles(step);
      this.idlePose(this.p1, step);
      this.idlePose(this.p2, step);
      return;
    }

    if (this.phase === PHASE.INTRO) {
      this.updateParticles(step);
      if (this.phaseT > 0.55 && this.announce === `ROUND ${this.round}`) {
        this.announce = 'FIGHT!';
        this.announceSub = '';
        sounds.bell();
        this.events.push('fight');
      }
      if (this.phaseT > 1.15) {
        this.phase = PHASE.FIGHT;
        this.phaseT = 0;
        this.announce = '';
      }
      return;
    }

    if (this.phase === PHASE.ROUND_END) {
      if (this.slowmo < 1) this.slowmo = Math.min(1, this.slowmo + dt * 1.4);
      this.updateParticles(step);
      this.updateFighter(this.p1, step, null, sounds, true);
      this.updateFighter(this.p2, step, null, sounds, true);
      this.updateProjectiles(step, sounds);
      if (this.phaseT > 2.1) {
        if (this.roundWinner && this.roundWinner.wins >= ROUNDS_TO_WIN) {
          this.winner = this.roundWinner;
          this.phase = PHASE.MATCH_END;
          this.phaseT = 0;
          this.announce = `${this.winner.def.name} WINS!`;
          this.announceSub = `${this.winner.def.title} — champion of the Ember Clash`;
          sounds.win();
          this.events.push('matchEnd');
        } else {
          this.round += 1;
          this.beginRound();
        }
      }
      return;
    }

    if (this.phase === PHASE.MATCH_END) {
      this.embers(step);
      this.updateParticles(step);
      this.idlePose(this.winner === this.p1 ? this.p2 : this.p1, step);
      return;
    }

    // FIGHT phase.
    this.timer -= step;
    if (this.timer <= 0) {
      this.timer = 0;
      this.endRoundTimeout();
      return;
    }
    this.embers(step);
    this.updateFighter(this.p1, step, input ? input.p1 : null, sounds, false);
    this.updateFighter(this.p2, step, input ? input.p2 : null, sounds, false);
    this.updateProjectiles(step, sounds);
    this.updateParticles(step);
    this.checkAttacks(this.p1, this.p2, sounds);
    this.checkAttacks(this.p2, this.p1, sounds);
    for (const f of [this.p1, this.p2]) {
      f.hpShown += (f.hp - f.hpShown) * Math.min(1, dt * 4);
      if (Math.abs(f.hp - f.hpShown) < 0.05) f.hpShown = f.hp;
    }
  }

  idlePose(f, dt) {
    f.stateT += dt;
    f.state = 'idle';
    f.walkCycle += dt;
  }

  updateFighter(f, dt, pad, sounds, frozen) {
    const other = f === this.p1 ? this.p2 : this.p1;
    f.stateT += dt;
    if (f.flash > 0) f.flash -= dt;
    if (f.state === 'ko') return;

    // Face the opponent whenever free to act.
    if (f.state === 'idle' || f.state === 'walk') {
      f.facing = other.x >= f.x ? 1 : -1;
    }

    if (f.state === 'hit' && f.stateT > 0.28) {
      f.state = 'idle';
      f.stateT = 0;
    }

    if (f.state === 'attack' || f.state === 'airAttack') {
      const move = MOVES[f.move];
      f.moveT += dt;
      const total = move.windup + move.active + move.recover;
      if (f.move === 'blast' && !f.moveHit && f.moveT >= move.windup) {
        f.moveHit = true;
        this.spawnBlast(f);
        sounds.blast();
      }
      if (f.moveT >= total) {
        f.move = null;
        f.state = f.onGround ? 'idle' : 'jump';
        f.stateT = 0;
      }
    }

    if (frozen || !pad) {
      this.applyPhysics(f, dt);
      return;
    }

    const busy = f.state === 'attack' || f.state === 'airAttack' || f.state === 'hit';
    f.blocking = false;
    if (!busy) {
      f.blocking = pad.block && f.onGround;
      if (f.blocking) {
        f.state = 'block';
      } else if (pad.left && !pad.right) {
        f.vx = -WALK_SPEED;
        f.state = 'walk';
        f.walkCycle += dt * 9;
      } else if (pad.right && !pad.left) {
        f.vx = WALK_SPEED;
        f.state = 'walk';
        f.walkCycle += dt * 9;
      } else {
        f.vx = 0;
        if (f.state !== 'jump') f.state = 'idle';
      }
      if (pad.jump && f.onGround) {
        f.vy = -JUMP_SPEED;
        f.onGround = false;
        f.state = 'jump';
        sounds.jump();
      }
      if (f.onGround) {
        if (pad.punch) {
          if (this.startMove(f, 'punch')) sounds.whiff();
        } else if (pad.kick) {
          if (this.startMove(f, 'kick')) sounds.whiff();
        } else if (pad.blast) {
          if (this.startMove(f, 'blast')) sounds.whiff();
        }
      } else if (pad.kick && f.state === 'jump') {
        if (this.startMove(f, 'airKick')) sounds.whiff();
      }
    }

    this.applyPhysics(f, dt);
  }

  applyPhysics(f, dt) {
    f.vy += GRAVITY * dt;
    f.x += f.vx * dt;
    f.y += f.vy * dt;
    // Friction on the ground when not walking.
    if (f.onGround && f.state !== 'walk') f.vx *= Math.max(0, 1 - dt * 10);
    if (f.y >= FLOOR_Y) {
      f.y = FLOOR_Y;
      f.vy = 0;
      if (!f.onGround && f.state === 'jump') f.state = 'idle';
      if (!f.onGround && f.state === 'airAttack') { f.state = 'idle'; f.move = null; }
      f.onGround = true;
    } else {
      f.onGround = false;
    }
    const minX = 56;
    const maxX = VIEW_W - 56;
    f.x = Math.max(minX, Math.min(maxX, f.x));
    // Fighters cannot pass through each other.
    const other = f === this.p1 ? this.p2 : this.p1;
    if (Math.abs(f.x - other.x) < 52 && Math.abs(f.y - other.y) < 90) {
      const push = f.x < other.x ? -1 : 1;
      f.x = other.x + push * 52;
      f.x = Math.max(minX, Math.min(maxX, f.x));
    }
  }

  updateProjectiles(dt, sounds) {
    for (const p of this.projectiles) {
      p.x += p.vx * dt;
      p.life -= dt;
      if (this.rng() < 0.6) {
        this.particles.push({
          x: p.x, y: p.y + (this.rng() - 0.5) * 20,
          vx: -p.vx * 0.05, vy: (this.rng() - 0.5) * 40,
          life: 0.3, maxLife: 0.3, size: 2 + this.rng() * 3,
          color: p.from.def.accent, gravity: 0,
        });
      }
      const target = p.from === this.p1 ? this.p2 : this.p1;
      const body = this.bodyOf(target);
      if (p.x > body.x - p.radius && p.x < body.x + body.w + p.radius
        && p.y > body.y - p.radius && p.y < body.y + body.h + p.radius) {
        const blocked = target.blocking && target.facing === -Math.sign(p.vx);
        this.applyHit(p.from, target, { damage: PROJECTILE.damage, push: 200, meter: 0 }, blocked);
        if (blocked) sounds.block(); else sounds.punch();
        p.life = 0;
      }
    }
    this.projectiles = this.projectiles.filter((p) => p.life > 0 && p.x > -40 && p.x < VIEW_W + 40);
  }

  checkAttacks(attacker, defender, sounds) {
    if (!attacker.move || attacker.moveHit) return;
    const move = MOVES[attacker.move];
    if (attacker.moveT < move.windup || attacker.moveT > move.windup + move.active) return;
    const reach = move.reach;
    const front = attacker.x + attacker.facing * reach;
    const top = attacker.y - 96;
    const bottom = attacker.y - 96 + move.height + 26;
    const body = this.bodyOf(defender);
    const hitX = attacker.facing === 1
      ? front >= body.x && attacker.x <= body.x + body.w
      : front <= body.x + body.w && attacker.x >= body.x;
    const hitY = bottom >= body.y && top <= body.y + body.h;
    if (!hitX || !hitY) return;
    attacker.moveHit = true;
    const blocked = defender.blocking && defender.facing === -attacker.facing;
    this.applyHit(attacker, defender, move, blocked);
    if (blocked) sounds.block();
    else if (attacker.move === 'kick' || attacker.move === 'airKick') sounds.kick();
    else sounds.punch();
  }

  updateParticles(dt) {
    for (const p of this.particles) {
      p.vy += p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;
    }
    this.particles = this.particles.filter((p) => p.life > 0);
  }

  // Readable snapshot for the play-test and for debugging.
  snapshot() {
    const s = (f) => ({
      name: f.def.name, x: Math.round(f.x), y: Math.round(f.y),
      hp: f.hp, meter: Math.round(f.meter), wins: f.wins,
      state: f.state, move: f.move, facing: f.facing, blocking: f.blocking,
    });
    return {
      phase: this.phase, round: this.round,
      timer: Math.round(this.timer * 10) / 10,
      p1: s(this.p1), p2: s(this.p2),
      winner: this.winner ? this.winner.def.name : null,
      projectiles: this.projectiles.length,
      particles: this.particles.length,
      totalHits: this.totalHits,
    };
  }
}
