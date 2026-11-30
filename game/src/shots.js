// Ember Clash — staged scenes for the entry's screenshots, driven by the
// page's query string (?shot=start|fight|ko&seed=N). Each scene poses the
// real game — same fighters, same renderer, no composited art — so the
// screenshots are true renders of the game's own code.
import { PHASE } from './config.js';

export function applyShot(match, sounds) {
  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');
  if (!shot) return false;
  if (shot === 'start') {
    match.phase = PHASE.TITLE;
    return true;
  }
  if (shot === 'fight') {
    match.startMatch();
    match.phase = 'fight';
    match.phaseT = 0;
    match.announce = '';
    match.p1.x = 500;
    match.p2.x = 780;
    match.p1.hp = 68;
    match.p1.hpShown = 68;
    match.p2.hp = 82;
    match.p2.hpShown = 82;
    match.p1.meter = 64;
    match.p2.meter = 91;
    match.p1.state = 'attack';
    match.p1.move = 'kick';
    match.p1.moveT = 0.16;
    match.p2.state = 'block';
    match.p2.blocking = true;
    match.p1.facing = 1;
    match.p2.facing = -1;
    match.stagedFreeze = true;
    match.burst(640, 520, '#ffd23f', 16, 300);
    match.burst(700, 480, '#7fe7ff', 10, 220);
    return true;
  }
  if (shot === 'ko') {
    match.startMatch();
    match.phase = 'roundEnd';
    match.phaseT = 1.2;
    match.p1.x = 560;
    match.p2.x = 760;
    match.p2.hp = 0;
    match.p2.hpShown = 0;
    match.p2.state = 'ko';
    match.p1.hp = 41;
    match.p1.hpShown = 41;
    match.p1.meter = 22;
    match.p1.wins = 1;
    match.announce = 'K.O.!';
    match.announceSub = 'KIRA takes round 1';
    match.roundWinner = match.p1;
    match.stagedFreeze = true;
    match.burst(760, 540, '#ffd23f', 22, 380);
    return true;
  }
  if (shot === 'blast') {
    match.startMatch();
    match.phase = 'fight';
    match.phaseT = 0;
    match.announce = '';
    match.p1.x = 420;
    match.p2.x = 820;
    match.p1.hp = 74;
    match.p1.hpShown = 74;
    match.p2.hp = 90;
    match.p2.hpShown = 90;
    match.p1.meter = 0;
    match.p2.meter = 30;
    match.spawnBlast(match.p1);
    match.projectiles[0].x = 640;
    match.p1.state = 'attack';
    match.p1.move = 'blast';
    match.p1.moveT = 0.2;
    match.p1.moveHit = true;
    match.p2.state = 'block';
    match.p2.blocking = true;
    match.stagedFreeze = true;
    return true;
  }
  return false;
}
