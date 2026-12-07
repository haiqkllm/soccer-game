// ball.js — the ball: ground position, height above the pitch (a shot rises),
// velocity, friction, bounce, and who owns it. The ball's shadow shrinks as it
// climbs, which is what makes a shot read as rising.
import { BALL, PITCH } from './config.js';

export class Ball {
  constructor() {
    this.resetToCentre();
    this.owner = null; // the player carrying it, or null while it travels
    this.lastTouch = null; // team key of the last player to touch it
    this.spin = 0;
  }

  resetToCentre() {
    this.x = PITCH.x + PITCH.width / 2;
    this.y = PITCH.y + PITCH.height / 2;
    this.z = 0;
    this.vx = 0;
    this.vy = 0;
    this.vz = 0;
    this.owner = null;
  }

  get moving() {
    return Math.hypot(this.vx, this.vy) > 30 || this.owner !== null;
  }

  // Kick the ball towards a point with a given speed and lift (height velocity).
  kick(targetX, targetY, speed, lift = 0) {
    const dx = targetX - this.x;
    const dy = targetY - this.y;
    const dist = Math.hypot(dx, dy) || 1;
    this.vx = (dx / dist) * speed;
    this.vy = (dy / dist) * speed;
    this.vz = lift;
    this.owner = null;
  }

  update(dt) {
    if (this.owner) {
      // Ride just ahead of the carrier, in the direction they face.
      const facing = this.owner.facing;
      this.x = this.owner.x + Math.cos(facing) * (BALL.controlRadius + 2);
      this.y = this.owner.y + Math.sin(facing) * (BALL.controlRadius + 2);
      this.z = 0;
      this.vx = 0;
      this.vy = 0;
      this.vz = 0;
      return;
    }
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    this.z += this.vz * dt;
    const drag = this.z > 0.5 ? BALL.airFriction : BALL.friction;
    const slow = Math.max(0, 1 - drag * dt);
    this.vx *= slow;
    this.vy *= slow;
    if (this.z > 0 || this.vz !== 0) {
      this.vz -= BALL.gravity * dt;
      if (this.z <= 0) {
        // The ball is back on the grass: stop it, or bounce a hard landing.
        this.z = 0;
        this.vz = this.vz < -140 ? -this.vz * 0.35 : 0;
      }
    }
    this.spin += Math.hypot(this.vx, this.vy) * dt * 0.02;

    // Rebound off the pitch edges (the goal mouths are handled by the match).
    if (this.x < PITCH.x + BALL.radius) { this.x = PITCH.x + BALL.radius; this.vx = Math.abs(this.vx) * 0.6; }
    if (this.x > PITCH.x + PITCH.width - BALL.radius) { this.x = PITCH.x + PITCH.width - BALL.radius; this.vx = -Math.abs(this.vx) * 0.6; }
    if (this.y < PITCH.y + BALL.radius) { this.y = PITCH.y + BALL.radius; this.vy = Math.abs(this.vy) * 0.6; }
    if (this.y > PITCH.y + PITCH.height - BALL.radius) { this.y = PITCH.y + PITCH.height - BALL.radius; this.vy = -Math.abs(this.vy) * 0.6; }
  }
}

export function drawBall(ctx, ball) {
  const lift = ball.z;
  const shadowScale = Math.max(0.45, 1 - lift / 140);
  // Shadow stays on the grass and shrinks as the ball climbs.
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.beginPath();
  ctx.ellipse(ball.x, ball.y + 4, BALL.radius * shadowScale, BALL.radius * 0.55 * shadowScale, 0, 0, Math.PI * 2);
  ctx.fill();
  const drawY = ball.y - lift;
  // Motion trail so the ball reads at speed.
  if (Math.hypot(ball.vx, ball.vy) > 200) {
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(ball.x - ball.vx * 0.03, drawY - ball.vy * 0.03);
    ctx.lineTo(ball.x, drawY);
    ctx.stroke();
  }
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#1f2937';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(ball.x, drawY, BALL.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  // Rotating patches, like a ball's panels.
  const a = ball.spin;
  ctx.fillStyle = '#1f2937';
  for (let i = 0; i < 3; i++) {
    const px = ball.x + Math.cos(a + (i * Math.PI * 2) / 3) * 4.5;
    const py = drawY + Math.sin(a + (i * Math.PI * 2) / 3) * 4.5;
    ctx.beginPath();
    ctx.arc(px, py, 2.1, 0, Math.PI * 2);
    ctx.fill();
  }
}
