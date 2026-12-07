// players.js — the players: team setup, movement with acceleration, stamina that
// drains on a sprint and recovers at a jog, and the AI that presses the carrier,
// picks a pass, shoots in range, and makes runs into space for its teammates.
import { AI, BALL, FORMATION, PITCH, PLAYER, TEAMS } from './config.js';

let nextNumber = 1;

export class Player {
  constructor(team, slotIndex, formationSlot) {
    this.team = team;
    this.role = formationSlot.role;
    this.number = nextNumber++;
    this.homeX = 0;
    this.homeY = 0;
    this.x = 0;
    this.y = 0;
    this.vx = 0;
    this.vy = 0;
    this.facing = team.attacksRight ? 0 : Math.PI;
    this.stamina = PLAYER.staminaMax;
    this.sprinting = false;
    this.slotIndex = slotIndex;
    this.formationSlot = formationSlot;
    this.decideTimer = Math.random() * AI.decideEvery;
    this.aiTarget = null; // {x, y} the AI is running towards
    this.aiPassTo = null;
    this.aiShoot = false;
  }

  get tired() {
    return this.stamina < PLAYER.tiredBelow;
  }

  topSpeed() {
    const base = this.sprinting ? PLAYER.sprintSpeed : PLAYER.walkSpeed;
    return this.tired ? base * 0.68 : base;
  }

  // Steer towards a direction vector for dt seconds, with acceleration.
  steer(dirX, dirY, dt, sprint) {
    this.sprinting = sprint && this.stamina > 1 && (dirX !== 0 || dirY !== 0);
    if (this.sprinting) this.stamina = Math.max(0, this.stamina - PLAYER.sprintDrain * dt);
    else this.stamina = Math.min(PLAYER.staminaMax, this.stamina + (sprint ? PLAYER.staminaJogRecover : PLAYER.staminaRecover) * dt);
    const speed = this.topSpeed();
    const len = Math.hypot(dirX, dirY);
    if (len > 0.01) {
      const tx = (dirX / len) * speed;
      const ty = (dirY / len) * speed;
      this.vx += (tx - this.vx) * Math.min(1, PLAYER.accel * dt / speed);
      this.vy += (ty - this.vy) * Math.min(1, PLAYER.accel * dt / speed);
      this.facing = Math.atan2(this.vy, this.vx);
    } else {
      this.vx *= Math.max(0, 1 - PLAYER.friction * dt);
      this.vy *= Math.max(0, 1 - PLAYER.friction * dt);
    }
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    this.stayOnPitch();
  }

  stayOnPitch() {
    const margin = PLAYER.radius;
    this.x = Math.max(PITCH.x - 20 + margin, Math.min(PITCH.x + PITCH.width + 20 - margin, this.x));
    this.y = Math.max(PITCH.y + margin, Math.min(PITCH.y + PITCH.height - margin, this.y));
    // The goalkeeper stays near their own goal.
    if (this.role === 'GK') {
      const goalX = this.team.attacksRight ? PITCH.x : PITCH.x + PITCH.width;
      this.x = Math.max(Math.min(this.x, goalX + 70), goalX - 70);
    }
  }

  moveToPoint(targetX, targetY, dt, sprint = false) {
    const dx = targetX - this.x;
    const dy = targetY - this.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 6) {
      this.steer(0, 0, dt, false);
      return true;
    }
    this.steer(dx / dist, dy / dist, dt, sprint && dist > 60);
    return false;
  }

  distanceTo(x, y) {
    return Math.hypot(this.x - x, this.y - y);
  }
}

export function makeTeams() {
  nextNumber = 1;
  const teams = [];
  for (const teamKey of ['home', 'away']) {
    const team = TEAMS[teamKey];
    const players = FORMATION.map((slot, i) => {
      const player = new Player(team, i, slot);
      placeAtFormation(player, slot, team);
      return player;
    });
    teams.push({ ...team, players });
  }
  return teams;
}

function placeAtFormation(player, slot, team) {
  const fx = team.attacksRight ? slot.x : 1 - slot.x;
  player.homeX = PITCH.x + PITCH.width * fx;
  player.homeY = PITCH.y + PITCH.height * slot.y;
  player.x = player.homeX;
  player.y = player.homeY;
  player.facing = team.attacksRight ? 0 : Math.PI;
}

export function resetToKickoff(teams, kickingOffTeamKey) {
  for (const team of teams) {
    for (const player of team.players) {
      placeAtFormation(player, player.formationSlot, team);
      player.vx = 0;
      player.vy = 0;
      player.stamina = PLAYER.staminaMax;
      player.aiTarget = null;
      player.aiPassTo = null;
      player.aiShoot = false;
    }
  }
  // The team that kicks off: their forward takes the centre spot.
  const kickingOff = teams.find((t) => t.key === kickingOffTeamKey) ?? teams[0];
  const forward = kickingOff.players.find((p) => p.role === 'FW');
  forward.x = PITCH.x + PITCH.width / 2 - (kickingOff.attacksRight ? 16 : -16);
  forward.y = PITCH.y + PITCH.height / 2;
}

// --- AI ---------------------------------------------------------------------

export function opponentGoal(team) {
  const mouthX = team.attacksRight ? PITCH.x + PITCH.width : PITCH.x;
  return { x: mouthX, y: PITCH.y + PITCH.height / 2 };
}

export function ownGoal(team) {
  const mouthX = team.attacksRight ? PITCH.x : PITCH.x + PITCH.width;
  return { x: mouthX, y: PITCH.y + PITCH.height / 2 };
}

function nearestOpponentToBall(ball, teams, teamKey) {
  let best = null;
  let bestDist = Infinity;
  for (const team of teams) {
    if (team.key === teamKey) continue;
    for (const player of team.players) {
      const d = player.distanceTo(ball.x, ball.y);
      if (d < bestDist) { bestDist = d; best = player; }
    }
  }
  return { player: best, distance: bestDist };
}

// One AI decision tick for a team that does not own the ball's carrier control.
export function decideAi(player, ball, teams, dt) {
  player.decideTimer -= dt;
  if (player.decideTimer > 0) return;
  player.decideTimer = AI.decideEvery;
  const myTeam = teams.find((t) => t.key === player.team.key);
  const carrier = ball.owner;
  const weHaveBall = carrier && carrier.team.key === player.team.key;
  const goal = opponentGoal(player.team);
  const own = ownGoal(player.team);

  if (player.role === 'GK') {
    // With the ball, distribute it upfield to an open teammate at once: a
    // goalkeeper who holds the ball stalls the match.
    if (ball.owner === player) {
      player.aiPassTo = pickPassTarget(player, myTeam);
      player.aiTarget = { x: own.x + (player.team.attacksRight ? 60 : -60), y: PITCH.y + PITCH.height / 2 };
      return;
    }
    // Track the ball along the goal line, and rush a close shot.
    const ballClose = Math.abs(ball.x - own.x) < 260;
    player.aiTarget = {
      x: own.x + (player.team.attacksRight ? 26 : -26),
      y: PITCH.y + PITCH.height / 2 + (ball.y - (PITCH.y + PITCH.height / 2)) * 0.42,
    };
    if (ballClose && ball.owner && ball.owner.team.key !== player.team.key) {
      player.aiTarget = { x: ball.x, y: ball.y };
    }
    return;
  }

  // Loose ball: the nearest outfielders of each team chase it, the rest hold
  // their shape. Without this a dead ball stalls the match, nobody going to
  // fetch it.
  if (!ball.owner) {
    const chasers = [...myTeam.players]
      .filter((p) => p.role !== 'GK')
      .sort((a, b) => a.distanceTo(ball.x, ball.y) - b.distanceTo(ball.x, ball.y))
      .slice(0, 2);
    if (chasers.includes(player)) {
      player.aiTarget = { x: ball.x, y: ball.y };
    } else {
      player.aiTarget = { x: player.homeX, y: player.homeY };
    }
    return;
  }

  if (weHaveBall) {
    if (carrier === player) {
      // With the ball: drive at goal, pass if pressed, shoot in range.
      const distGoal = player.distanceTo(goal.x, goal.y);
      const { distance: pressDist } = nearestOpponentToBall(ball, teams, player.team.key);
      const angle = Math.abs(Math.atan2(goal.y - player.y, goal.x - player.x) - player.facing);
      player.aiShoot = distGoal < AI.shootRange && angle < 1.1;
      if (pressDist < AI.passWhenPressedWithin) {
        player.aiPassTo = pickPassTarget(player, myTeam);
      } else {
        player.aiPassTo = null;
      }
      // Aim at the far post when shooting, otherwise run into space.
      player.aiTarget = player.aiShoot
        ? { x: goal.x, y: goal.y + (player.y < goal.y ? 30 : -30) }
        : { x: goal.x, y: player.y + (goal.y - player.y) * 0.1 };
    } else {
      // Off the ball: make a run ahead of the carrier, into space.
      const forward = player.team.attacksRight ? 1 : -1;
      player.aiTarget = {
        x: Math.max(PITCH.x + 40, Math.min(PITCH.x + PITCH.width - 40, carrier.x + forward * (70 + player.slotIndex * 55))),
        y: PITCH.y + PITCH.height * (0.2 + 0.15 * player.slotIndex),
      };
    }
    return;
  }

  // Defending: the nearest two press the carrier, the rest hold a goal-side shape.
  const pressers = [...myTeam.players]
    .filter((p) => p.role !== 'GK')
    .sort((a, b) => a.distanceTo(ball.x, ball.y) - b.distanceTo(ball.x, ball.y))
    .slice(0, AI.pressCount);
  if (pressers.includes(player) && ball.owner) {
    player.aiTarget = { x: ball.owner.x, y: ball.owner.y };
  } else {
    const goalSideX = own.x + (player.team.attacksRight ? 1 : -1) * (90 + player.slotIndex * 45);
    player.aiTarget = {
      x: (goalSideX + ball.x) / 2,
      y: player.homeY * 0.6 + ball.y * 0.4,
    };
  }
}

function pickPassTarget(carrier, team) {
  // The most open teammate ahead of the carrier, preferring one nearer goal.
  const forward = carrier.team.attacksRight ? 1 : -1;
  let best = null;
  let bestScore = -Infinity;
  for (const mate of team.players) {
    if (mate === carrier || mate.role === 'GK') continue;
    const ahead = (mate.x - carrier.x) * forward;
    const dist = carrier.distanceTo(mate.x, mate.y);
    if (dist < 40 || dist > 520) continue;
    const score = ahead * 0.8 - dist * 0.25 + Math.random() * 40;
    if (score > bestScore) { bestScore = score; best = mate; }
  }
  return best;
}

// Run the AI steering for every player the human does not control.
export function updateAiPlayers(teams, ball, dt, controlled) {
  for (const team of teams) {
    for (const player of team.players) {
      if (player === controlled) continue;
      decideAi(player, ball, teams, dt);
      if (player.aiTarget) {
        const sprint = ball.owner === player || (ball.owner && ball.owner.team.key !== player.team.key && player.distanceTo(ball.x, ball.y) < 160);
        player.moveToPoint(player.aiTarget.x, player.aiTarget.y, dt, sprint);
      }
    }
  }
}
