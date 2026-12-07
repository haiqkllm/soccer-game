// pitch.js — draws the marked pitch: mowing stripes, boundary, halfway line,
// centre circle and spot, penalty and six-yard boxes, arcs and corner arcs,
// plus the two goals (posts, crossbar, net) at either end.
import { PITCH } from './config.js';

function line(ctx, x1, y1, x2, y2) {
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

export function drawPitch(ctx) {
  const { x, y, width, height } = PITCH;
  const cx = x + width / 2;
  const cy = y + height / 2;

  // Grass with alternating mowing stripes.
  const stripes = 10;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#3d9b4f' : '#358a45';
    ctx.fillRect(x + (width / stripes) * i, y, width / stripes + 1, height);
  }

  // White markings.
  ctx.strokeStyle = 'rgba(255,255,255,0.92)';
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  ctx.lineWidth = 3;
  ctx.strokeRect(x, y, width, height);
  line(ctx, cx, y, cx, y + height); // halfway line
  ctx.beginPath();
  ctx.arc(cx, cy, 62, 0, Math.PI * 2);
  ctx.stroke(); // centre circle
  ctx.beginPath();
  ctx.arc(cx, cy, 4, 0, Math.PI * 2);
  ctx.fill(); // centre spot

  for (const side of [0, 1]) {
    const left = side === 0;
    const gx = left ? x : x + width;
    const dir = left ? 1 : -1;
    // Penalty box and six-yard box.
    ctx.strokeRect(left ? x : x + width - 150, cy - 130, 150, 260);
    ctx.strokeRect(left ? x : x + width - 62, cy - 78, 62, 156);
    // Penalty spot and arc.
    const spotX = gx + dir * 104;
    ctx.beginPath();
    ctx.arc(spotX, cy, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(spotX, cy, 62, left ? -Math.PI / 3 : Math.PI * 1.667, left ? Math.PI / 3 : Math.PI * 1.333);
    ctx.stroke();
    // Corner arcs.
    for (const cornerY of [y, y + height]) {
      ctx.beginPath();
      ctx.arc(left ? x : x + width, cornerY, 14, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
}

export function drawGoals(ctx) {
  const { x, y, width, height, goalWidth, goalDepth } = PITCH;
  const cy = y + height / 2;
  for (const side of [0, 1]) {
    const left = side === 0;
    const mouthX = left ? x : x + width;
    const netX = left ? x - goalDepth : x + width;
    // Net: pale mesh behind the mouth.
    ctx.fillStyle = 'rgba(255,255,255,0.28)';
    ctx.fillRect(Math.min(mouthX, netX), cy - goalWidth / 2, goalDepth, goalWidth);
    ctx.strokeStyle = 'rgba(255,255,255,0.55)';
    ctx.lineWidth = 1;
    for (let i = 1; i < 5; i++) {
      line(ctx, mouthX, cy - goalWidth / 2 + (goalWidth / 5) * i, netX, cy - goalWidth / 2 + (goalWidth / 5) * i);
    }
    for (let i = 1; i < 3; i++) {
      const nx = mouthX + ((netX - mouthX) / 3) * i;
      line(ctx, nx, cy - goalWidth / 2, nx, cy + goalWidth / 2);
    }
    // Posts and crossbar.
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 5;
    line(ctx, mouthX, cy - goalWidth / 2, mouthX, cy + goalWidth / 2);
    ctx.beginPath();
    ctx.arc(mouthX, cy - goalWidth / 2, 4, 0, Math.PI * 2);
    ctx.arc(mouthX, cy + goalWidth / 2, 4, 0, Math.PI * 2);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
  }
}

export function goalMouth(side) {
  const { x, y, width, height, goalWidth } = PITCH;
  const cy = y + height / 2;
  return {
    x: side === 'left' ? x : x + width,
    top: cy - goalWidth / 2,
    bottom: cy + goalWidth / 2,
    centreY: cy,
  };
}
