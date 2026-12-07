// main.js — the game loop and the glue: possession and tackling, passing and
// shooting, switching control to the nearest player, and the URL scenes the
// screenshots use (?shot=kickoff|play|goal|fulltime, ?demo=1 to let the AI play
// both sides). A window error is recorded on the page so a headless check can
// see it: document.body.dataset.jsError.
import { BALL, CANVAS_HEIGHT, CANVAS_WIDTH, GOAL_CELEBRATION_SECONDS, MATCH_LENGTH_SECONDS, PITCH, PLAYER } from './config.js';
import { Ball, drawBall } from './ball.js';
import { Input } from './input.js';
import { SoundBank } from './audio.js';
import { drawPitch, drawGoals } from './pitch.js';
import { drawCrowd } from './crowd.js';
import { makeTeams, resetToKickoff, updateAiPlayers, opponentGoal } from './players.js';
import { Match } from './match.js';
import {
  drawPlayer, drawScoreboard, drawStaminaBar, drawControlsHint,
  drawGoalBanner, drawTitleScreen, drawFullTimeScreen, drawKickoffBanner,
} from './render.js';

window.addEventListener('error', (event) => {
  document.body.dataset.jsError = String(event.message || event.error || 'error');
});

const canvas = document.getElementById('game');
canvas.width = CANVAS_WIDTH;
canvas.height = CANVAS_HEIGHT;
const ctx = canvas.getContext('2d');

const sounds = new SoundBank();
const input = new Input(canvas);
const teams = makeTeams();
const ball = new Ball();
const match = new Match(teams, ball, sounds);

let controlled = match.controlledPlayer();
let time = 0;
let lastTimestamp = performance.now();
let demoMode = false;
let shootCooldown = 0;
let passCooldown = 0;

function params() {
  return new URLSearchParams(window.location.search);
}

function applyScene() {
  const query = params();
  demoMode = query.get('demo') === '1';
  const shot = query.get('shot');
  if (shot === 'play' || shot === 'goal' || shot === 'fulltime' || demoMode) {
    match.startMatch();
    match.state = 'play';
    match.clock = shot === 'play' ? 41 : 0;
  }
  if (shot === 'play') {
    // A live attack: the home forward carries the ball up the right wing.
    const forward = match.homeTeam.players.find((p) => p.role === 'FW');
    forward.x = PITCH.x + PITCH.width * 0.66;
    forward.y = PITCH.y + PITCH.height * 0.3;
    ball.owner = forward;
    ball.lastTouch = 'home';
  }
  if (shot === 'goal') {
    match.scores.home = 1;
    match.scores.away = 0;
    match.clock = 37;
    match.lastGoalTeam = 'home';
    match.goalScorer = 'home';
    match.state = 'goal';
    match.stateTimer = GOAL_CELEBRATION_SECONDS;
    match.goalFlash = 1;
    ball.x = PITCH.x + PITCH.width - 4;
    ball.y = PITCH.y + PITCH.height / 2 - 12;
    ball.z = 18;
    ball.owner = null;
  }
  if (shot === 'fulltime') {
    match.scores.home = 2;
    match.scores.away = 1;
    match.shots = { home: 9, away: 6 };
    match.clock = MATCH_LENGTH_SECONDS;
    match.state = 'fulltime';
  }
  if (shot === 'kickoff') {
    match.startMatch();
    // Hold the kick-off moment so the formation and banner can be seen.
    match.stateTimer = 30;
  }
  controlled = match.controlledPlayer();
}

applyScene();

// --- actions ---------------------------------------------------------------

function tryPass() {
  if (!ball.owner || ball.owner !== controlled) return;
  const carrier = controlled;
  const mate = pickPassReceiver(carrier);
  if (!mate) return;
  ball.kick(mate.x, mate.y, BALL.passSpeed, 0);
  ball.lastTouch = carrier.team.key;
  sounds.playPass();
  passCooldown = 0.35;
}

function pickPassReceiver(carrier) {
  // A mouse click on a teammate passes to them; otherwise the best teammate
  // roughly in the direction the carrier faces.
  if (input.passTarget) return input.passTarget;
  let best = null;
  let bestScore = -Infinity;
  for (const mate of match.homeTeam.players) {
    if (mate === carrier || mate.role === 'GK') continue;
    const dx = mate.x - carrier.x;
    const dy = mate.y - carrier.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 30 || dist > 560) continue;
    const facing = Math.atan2(dy, dx);
    let angleDiff = Math.abs(facing - carrier.facing);
    if (angleDiff > Math.PI) angleDiff = Math.PI * 2 - angleDiff;
    const score = -angleDiff * 220 - dist * 0.35 + (mate.x - carrier.x) * (carrier.team.attacksRight ? 0.25 : -0.25);
    if (score > bestScore) { bestScore = score; best = mate; }
  }
  return best;
}

function tryShoot() {
  if (!ball.owner || ball.owner !== controlled) return;
  const shooter = controlled;
  const goal = opponentGoal(shooter.team);
  // Aim for the far corner, with a little human error so not every shot is
  // perfect; the shot rises off the grass.
  const corner = shooter.y < goal.y ? 1 : -1;
  const aimY = goal.y + corner * 44 + (Math.random() - 0.5) * 36;
  const lift = 240 + Math.random() * 120;
  ball.kick(goal.x, aimY, BALL.shootSpeed, lift);
  ball.lastTouch = shooter.team.key;
  match.shots[shooter.team.key] += 1;
  sounds.playKick(1);
  shootCooldown = 0.6;
}

function updatePossession(dt) {
  // A loose ball is trapped by the first player close enough to it. A hard
  // shot beats the keeper: the goalkeeper can only trap a ball under 500
  // pixels a second, an outfielder one under 700 — so a 780 shot on target
  // goes in unless the keeper is right on its line.
  if (ball.owner || ball.z > 26) return;
  const speed = Math.hypot(ball.vx, ball.vy);
  let best = null;
  let bestDist = Infinity;
  for (const team of teams) {
    for (const player of team.players) {
      const d = player.distanceTo(ball.x, ball.y);
      if (d < bestDist) { bestDist = d; best = player; }
    }
  }
  if (best && bestDist < BALL.controlRadius + PLAYER.radius) {
    const cap = best.role === 'GK' ? 500 : 700;
    if (speed <= cap) {
      ball.owner = best;
      ball.lastTouch = best.team.key;
      if (speed > 240) sounds.playKick(0.6);
      ball.vx = 0;
      ball.vy = 0;
    } else if (best.role === 'GK' && bestDist < 24) {
      // A parry: the keeper gets a glove to the hard shot and pushes it away.
      ball.vx = -ball.vx * 0.45 + (Math.random() - 0.5) * 120;
      ball.vy = (Math.random() - 0.5) * 320;
      ball.vz = 130;
      ball.lastTouch = best.team.key;
      sounds.playKick(0.7);
    }
  }
}

function updateControlSwitch() {
  if (demoMode) { controlled = null; return; }
  const next = match.controlledPlayer();
  if (next && next !== controlled) {
    controlled = next;
    sounds.playSwitch();
  }
}

function handleMouseClick() {
  if (!input.clickedPoint) return;
  const point = input.clickedPoint;
  if (match.state === 'title' || match.state === 'fulltime') {
    match.startMatch();
    controlled = match.controlledPlayer();
    return;
  }
  if (match.state !== 'play' || !controlled) return;
  // Clicking near a teammate passes to them; anywhere else sets a run target.
  let nearestMate = null;
  let nearestDist = Infinity;
  for (const mate of match.homeTeam.players) {
    if (mate === controlled) continue;
    const d = mate.distanceTo(point.x, point.y);
    if (d < nearestDist) { nearestDist = d; nearestMate = mate; }
  }
  if (nearestMate && nearestDist < 42) {
    input.passTarget = nearestMate;
    tryPass();
    input.passTarget = null;
  } else {
    input.moveTarget = point;
  }
}

function updateControlledPlayer(dt) {
  if (!controlled || match.state !== 'play') return;
  const dir = input.moveDirection();
  let sprint = input.sprint;
  if (input.moveTarget) {
    const arrived = controlled.moveToPoint(input.moveTarget.x, input.moveTarget.y, dt, input.sprint);
    if (arrived) input.moveTarget = null;
  } else if (dir.x !== 0 || dir.y !== 0) {
    input.moveTarget = null;
    controlled.steer(dir.x, dir.y, dt, sprint);
  } else {
    controlled.steer(0, 0, dt, false);
  }
  if (ball.owner === controlled) {
    if (input.passPressed && passCooldown <= 0) tryPass();
    if (input.shootPressed && shootCooldown <= 0) tryShoot();
  }
}

// The AI's decisions to pass or shoot, carried out for every AI-controlled
// carrier — including the away team, and both teams in demo mode.
function executeAiBallActions() {
  for (const team of teams) {
    for (const player of team.players) {
      if (player === controlled || ball.owner !== player) continue;
      if (player.aiShoot) {
        const goal = opponentGoal(player.team);
        const corner = player.y < goal.y ? 1 : -1;
        const aimY = goal.y + corner * 44 + (Math.random() - 0.5) * 80;
        ball.kick(goal.x, aimY, BALL.shootSpeed, 260);
        ball.lastTouch = player.team.key;
        match.shots[player.team.key] += 1;
        sounds.playKick(1);
        player.aiShoot = false;
      } else if (player.aiPassTo) {
        ball.kick(player.aiPassTo.x, player.aiPassTo.y, BALL.passSpeed, 0);
        ball.lastTouch = player.team.key;
        sounds.playPass();
        player.aiPassTo = null;
      }
    }
  }
}

function update(dt) {
  shootCooldown = Math.max(0, shootCooldown - dt);
  passCooldown = Math.max(0, passCooldown - dt);
  match.update(dt);
  if (match.state === 'title' || match.state === 'fulltime') {
    if (input.startPressed || input.clickedPoint) {
      sounds.unlock();
      match.startMatch();
      controlled = match.controlledPlayer();
      input.consumeStart();
    }
    input.endFrame();
    return;
  }
  if (input.keys.has('m')) {
    sounds.toggleMute();
    input.keys.delete('m');
  }
  if (input.keys.has('f')) {
    // Fast-forward: a demo affordance for testing the full-time screen.
    match.clock = Math.min(MATCH_LENGTH_SECONDS, match.clock + 10);
    input.keys.delete('f');
  }
  if (input.keys.has('d')) {
    demoMode = !demoMode;
    input.keys.delete('d');
  }
  if (match.state === 'play') {
    sounds.unlock();
    handleMouseClick();
    updateControlledPlayer(dt);
    updateAiPlayers(teams, ball, dt, demoMode ? null : controlled);
    executeAiBallActions();
    ball.update(dt);
    updatePossession(dt);
    updateControlSwitch();
    // Keep the carrier's teammates and opponents separated: no overlaps.
    separatePlayers();
  } else {
    // Kick-off and goal celebration: the players hold their places and the
    // ball only settles, so the moment reads cleanly.
    ball.update(dt);
  }
  input.consumeShoot();
  input.consumePass();
  input.endFrame();
}

function separatePlayers() {
  const all = teams.flatMap((t) => t.players);
  for (let i = 0; i < all.length; i++) {
    for (let j = i + 1; j < all.length; j++) {
      const a = all[i];
      const b = all[j];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const dist = Math.hypot(dx, dy);
      const min = PLAYER.radius * 2 - 2;
      if (dist > 0.01 && dist < min) {
        const push = (min - dist) / 2;
        const nx = dx / dist;
        const ny = dy / dist;
        a.x -= nx * push;
        a.y -= ny * push;
        b.x += nx * push;
        b.y += ny * push;
      }
    }
  }
}

// --- render ---------------------------------------------------------------

function render() {
  ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  drawCrowd(ctx, time, match.goalFlash);
  drawPitch(ctx);
  drawGoals(ctx);
  // Draw the ball under the players when it is on the ground, over them when
  // it is in the air, so a rising shot reads as above the play.
  const players = teams.flatMap((t) => t.players).sort((a, b) => a.y - b.y);
  if (ball.z < 12) drawBall(ctx, ball);
  for (const player of players) drawPlayer(ctx, player, player === controlled && match.state === 'play', time);
  if (ball.z >= 12) drawBall(ctx, ball);
  drawScoreboard(ctx, match);
  if (match.state === 'play' || match.state === 'kickoff' || match.state === 'goal') {
    drawStaminaBar(ctx, controlled);
    drawControlsHint(ctx, sounds.muted);
  }
  if (match.state === 'title') drawTitleScreen(ctx, match, time);
  if (match.state === 'kickoff') drawKickoffBanner(ctx, match);
  if (match.state === 'goal') drawGoalBanner(ctx, match);
  if (match.state === 'fulltime') drawFullTimeScreen(ctx, match);
}

function frame(timestamp) {
  const dt = Math.min(0.05, (timestamp - lastTimestamp) / 1000 || 0.016);
  lastTimestamp = timestamp;
  time += dt;
  update(dt);
  render();
  requestAnimationFrame(frame);
}

// A read-only handle for automated checks (state, score, ball position).
window.__game = { match, ball, teams, get controlled() { return controlled; } };

requestAnimationFrame(frame);
