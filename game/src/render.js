// render.js — everything drawn on top of the pitch and the crowd: the players
// in their kits, the scoreboard and clock, the stamina bar, the controls hint,
// and the title, goal and full-time screens.
import { BALL, CANVAS_HEIGHT, CANVAS_WIDTH, PLAYER } from './config.js';

export function drawPlayer(ctx, player, isControlled, time) {
  const { x, y } = player;
  // Shadow on the grass.
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath();
  ctx.ellipse(x, y + PLAYER.radius * 0.75, PLAYER.radius, PLAYER.radius * 0.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Controlled-player ring, pulsing gently so it is easy to find.
  if (isControlled) {
    ctx.strokeStyle = `rgba(250,204,21,${0.75 + Math.sin(time * 5) * 0.25})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(x, y, PLAYER.radius + 6, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Shirt, shorts and head.
  ctx.fillStyle = player.team.shirt;
  ctx.beginPath();
  ctx.arc(x, y, PLAYER.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(x, y, PLAYER.radius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#f5d0a9';
  ctx.beginPath();
  ctx.arc(x + Math.cos(player.facing) * 4, y + Math.sin(player.facing) * 4 - 2, 5, 0, Math.PI * 2);
  ctx.fill();
  // Facing tick, so a player's direction reads at a glance.
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(x + Math.cos(player.facing) * PLAYER.radius * 0.6, y + Math.sin(player.facing) * PLAYER.radius * 0.6);
  ctx.lineTo(x + Math.cos(player.facing) * (PLAYER.radius + 6), y + Math.sin(player.facing) * (PLAYER.radius + 6));
  ctx.stroke();
  // Shirt number.
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 11px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(player.number), x, y + 1);
  ctx.textBaseline = 'alphabetic';

  // A tired player shows a small stamina puff above their head.
  if (player.tired) {
    ctx.fillStyle = '#fbbf24';
    ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.fillText('…', x, y - PLAYER.radius - 8);
  }
}

export function drawScoreboard(ctx, match) {
  const home = match.homeTeam;
  const away = match.awayTeam;
  const boardWidth = 430;
  const bx = (CANVAS_WIDTH - boardWidth) / 2;
  const by = 14;
  ctx.fillStyle = 'rgba(15,23,42,0.92)';
  roundRect(ctx, bx, by, boardWidth, 46, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.25)';
  ctx.lineWidth = 1;
  roundRect(ctx, bx, by, boardWidth, 46, 10);
  ctx.stroke();

  ctx.font = 'bold 17px system-ui, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(home.short, bx + 128, by + 30);
  ctx.textAlign = 'left';
  ctx.fillText(away.short, bx + boardWidth - 128, by + 30);
  ctx.textAlign = 'center';
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.fillText(`${match.scores.home} — ${match.scores.away}`, CANVAS_WIDTH / 2, by + 33);
  // Clock sits above the score, small and amber.
  ctx.fillStyle = '#fbbf24';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.fillText(match.clockText(), CANVAS_WIDTH / 2, by + 12);

  // Team colour chips.
  ctx.fillStyle = home.shirt;
  ctx.fillRect(bx + 138, by + 18, 12, 12);
  ctx.fillStyle = away.shirt;
  ctx.fillRect(bx + boardWidth - 150, by + 18, 12, 12);
}

export function drawStaminaBar(ctx, player) {
  if (!player) return;
  const bx = 24;
  const by = CANVAS_HEIGHT - 64;
  const width = 190;
  ctx.fillStyle = 'rgba(15,23,42,0.85)';
  roundRect(ctx, bx - 8, by - 8, width + 16, 48, 8);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`#${player.number} ${player.role} — stamina`, bx, by + 4);
  ctx.fillStyle = '#334155';
  roundRect(ctx, bx, by + 10, width, 10, 5);
  ctx.fill();
  const colour = player.stamina > 50 ? '#22c55e' : player.stamina > 25 ? '#f59e0b' : '#ef4444';
  ctx.fillStyle = colour;
  roundRect(ctx, bx, by + 10, Math.max(6, width * (player.stamina / 100)), 10, 5);
  ctx.fill();
}

export function drawControlsHint(ctx, muted) {
  ctx.fillStyle = 'rgba(15,23,42,0.85)';
  roundRect(ctx, CANVAS_WIDTH - 396, CANVAS_HEIGHT - 64, 372, 48, 8);
  ctx.fill();
  ctx.fillStyle = '#e2e8f0';
  ctx.font = '12px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('Move: WASD / arrows  •  Pass: X  •  Shoot: Space', CANVAS_WIDTH - 384, CANVAS_HEIGHT - 46);
  ctx.fillText(`Sprint: Shift (drains stamina)  •  Click: run / pass  •  M: ${muted ? 'unmute' : 'mute'}`, CANVAS_WIDTH - 384, CANVAS_HEIGHT - 30);
}

export function drawGoalBanner(ctx, match) {
  const team = match.lastGoalTeam === 'home' ? match.homeTeam : match.awayTeam;
  ctx.save();
  ctx.translate(CANVAS_WIDTH / 2, 330);
  ctx.fillStyle = 'rgba(15,23,42,0.88)';
  roundRect(ctx, -260, -58, 520, 116, 16);
  ctx.fill();
  ctx.strokeStyle = '#fbbf24';
  ctx.lineWidth = 3;
  roundRect(ctx, -260, -58, 520, 116, 16);
  ctx.stroke();
  ctx.fillStyle = '#fbbf24';
  ctx.font = 'bold 54px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('GOAL!', 0, 8);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillText(`${team.name}  ${match.scores.home} — ${match.scores.away}`, 0, 42);
  ctx.restore();
}

export function drawTitleScreen(ctx, match, time) {
  dimScreen(ctx);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 52px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('HARBOUR CITY SOCCER', CANVAS_WIDTH / 2, 260);
  ctx.fillStyle = '#fbbf24';
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.fillText(`${match.homeTeam.name}  vs  ${match.awayTeam.name}`, CANVAS_WIDTH / 2, 310);
  ctx.fillStyle = '#e2e8f0';
  ctx.font = '17px system-ui, sans-serif';
  ctx.fillText('A 2-minute match. Pass, press, sprint — but mind your stamina.', CANVAS_WIDTH / 2, 360);
  ctx.fillText('You control Harbour City (blue). The nearest player to the ball is yours.', CANVAS_WIDTH / 2, 388);
  const pulse = 0.65 + Math.sin(time * 3) * 0.35;
  ctx.fillStyle = `rgba(250,204,21,${pulse})`;
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillText('Press Enter or click to kick off', CANVAS_WIDTH / 2, 452);
  ctx.fillStyle = '#94a3b8';
  ctx.font = '14px system-ui, sans-serif';
  ctx.fillText('WASD / arrows to move  •  X pass  •  Space shoot  •  Shift sprint  •  Click a teammate to pass to them', CANVAS_WIDTH / 2, 500);
}

export function drawFullTimeScreen(ctx, match) {
  dimScreen(ctx);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 52px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('FULL TIME', CANVAS_WIDTH / 2, 250);
  ctx.font = 'bold 40px system-ui, sans-serif';
  ctx.fillStyle = '#fbbf24';
  ctx.fillText(`${match.homeTeam.short} ${match.scores.home} — ${match.scores.away} ${match.awayTeam.short}`, CANVAS_WIDTH / 2, 320);
  ctx.fillStyle = '#e2e8f0';
  ctx.font = '20px system-ui, sans-serif';
  ctx.fillText(match.leaderText(), CANVAS_WIDTH / 2, 368);
  ctx.font = '16px system-ui, sans-serif';
  ctx.fillText(`Shots — ${match.homeTeam.short} ${match.shots.home}  •  ${match.awayTeam.short} ${match.shots.away}`, CANVAS_WIDTH / 2, 404);
  const pulse = 0.65 + Math.sin(Date.now() / 300) * 0.35;
  ctx.fillStyle = `rgba(250,204,21,${pulse})`;
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillText('Press Enter or click to play again', CANVAS_WIDTH / 2, 462);
}

export function drawKickoffBanner(ctx, match) {
  ctx.fillStyle = 'rgba(15,23,42,0.8)';
  roundRect(ctx, CANVAS_WIDTH / 2 - 130, 300, 260, 44, 10);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('KICK-OFF', CANVAS_WIDTH / 2, 330);
}

function dimScreen(ctx) {
  ctx.fillStyle = 'rgba(2,6,23,0.72)';
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
}

function roundRect(ctx, x, y, width, height, radius) {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + width, y, x + width, y + height, radius);
  ctx.arcTo(x + width, y + height, x, y + height, radius);
  ctx.arcTo(x, y + height, x, y, radius);
  ctx.arcTo(x, y, x + width, y, radius);
  ctx.closePath();
}
