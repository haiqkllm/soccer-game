// crowd.js — the stands and the crowd: rows of supporters drawn around the
// pitch who wave flags, bounce when a goal goes in, and settle again after.
// The crowd is seeded, so the stands look the same on every load.
import { CANVAS_HEIGHT, CANVAS_WIDTH, PITCH } from './config.js';

const SHIRT_COLOURS = ['#f8fafc', '#fbbf24', '#38bdf8', '#f472b6', '#a78bfa', '#34d399', '#f97316', '#e2e8f0'];

function seededRandom(seed) {
  let value = seed;
  return () => {
    value = (value * 16807) % 2147483647;
    return value / 2147483647;
  };
}

// One dot of crowd per seat, built once and reused every frame.
function buildCrowd() {
  const random = seededRandom(20261207);
  const fans = [];
  const rows = [
    { y: 34, count: 92 },
    { y: 62, count: 96 },
    { y: 90, count: 100 },
    { y: 700, count: 96 },
    { y: 728, count: 100 },
    { y: 756, count: 92 },
  ];
  for (const row of rows) {
    for (let i = 0; i < row.count; i++) {
      fans.push({
        x: 24 + (i / row.count) * (CANVAS_WIDTH - 48) + (random() - 0.5) * 6,
        y: row.y + (random() - 0.5) * 8,
        colour: SHIRT_COLOURS[Math.floor(random() * SHIRT_COLOURS.length)],
        phase: random() * Math.PI * 2,
        size: 3.4 + random() * 2.2,
        flag: random() < 0.06,
      });
    }
  }
  return fans;
}

const FANS = buildCrowd();

export function drawCrowd(ctx, time, excitement) {
  // Stand backdrops.
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(0, 0, CANVAS_WIDTH, PITCH.y - 14);
  ctx.fillRect(0, PITCH.y + PITCH.height + 14, CANVAS_WIDTH, CANVAS_HEIGHT - PITCH.y - PITCH.height - 14);
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, PITCH.y - 14, CANVAS_WIDTH, 6);
  ctx.fillRect(0, PITCH.y + PITCH.height + 8, CANVAS_WIDTH, 6);

  for (const fan of FANS) {
    // A goal sets excitement to 1; the crowd bounces and waves until it fades.
    const bounce = excitement > 0.02
      ? Math.abs(Math.sin(time * 9 + fan.phase)) * 9 * excitement
      : Math.sin(time * 1.4 + fan.phase) * 0.8;
    ctx.fillStyle = fan.colour;
    ctx.beginPath();
    ctx.arc(fan.x, fan.y - bounce, fan.size, 0, Math.PI * 2);
    ctx.fill();
    if (fan.flag && excitement > 0.15) {
      ctx.strokeStyle = '#f8fafc';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(fan.x, fan.y - bounce - fan.size);
      ctx.lineTo(fan.x + 5, fan.y - bounce - fan.size - 9);
      ctx.stroke();
      ctx.fillStyle = fan.colour === '#f8fafc' ? '#2563eb' : '#f8fafc';
      ctx.beginPath();
      ctx.moveTo(fan.x, fan.y - bounce - fan.size - 9);
      ctx.lineTo(fan.x + 10, fan.y - bounce - fan.size - 6);
      ctx.lineTo(fan.x, fan.y - bounce - fan.size - 3);
      ctx.closePath();
      ctx.fill();
    }
  }

  // Advertising boards between the stands and the pitch, with the fixture
  // named on the top board.
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, PITCH.y - 12, CANVAS_WIDTH, 12);
  ctx.fillRect(0, PITCH.y + PITCH.height, CANVAS_WIDTH, 12);
  ctx.fillStyle = '#1d4ed8';
  ctx.font = 'bold 9px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('HARBOUR CITY FC  •  NORTHGATE ROVERS  •  MAKE.FUN CUP', CANVAS_WIDTH / 2, PITCH.y - 3);
}
