// config.js — every shared constant for Harbour City Soccer: pitch size, teams,
// match length, physics and tuning knobs. One place, so the other modules agree.
export const CANVAS_WIDTH = 1280;
export const CANVAS_HEIGHT = 800;

// The pitch lives inside the stands; goals sit on the left and right ends.
export const PITCH = {
  x: 90,
  y: 150,
  width: 1100,
  height: 500,
  goalWidth: 110, // mouth height in pitch units
  goalDepth: 26,
};

export const MATCH_LENGTH_SECONDS = 120; // a 2-minute match, so it can reach full time
export const GOAL_CELEBRATION_SECONDS = 3.5;
export const KICKOFF_COUNTDOWN_SECONDS = 1.2;

export const TEAMS = {
  home: {
    key: 'home',
    name: 'Harbour City FC',
    short: 'HAR',
    shirt: '#2563eb',
    shorts: '#ffffff',
    socks: '#2563eb',
    attacksRight: true,
  },
  away: {
    key: 'away',
    name: 'Northgate Rovers',
    short: 'NOR',
    shirt: '#dc2626',
    shorts: '#111827',
    socks: '#dc2626',
    attacksRight: false,
  },
};

// Formation slots as fractions of the pitch (x from own goal, y across the pitch).
// Five players a side: goalkeeper, two defenders, a midfielder, a forward.
export const FORMATION = [
  { role: 'GK', x: 0.04, y: 0.5 },
  { role: 'DF', x: 0.22, y: 0.28 },
  { role: 'DF', x: 0.22, y: 0.72 },
  { role: 'MF', x: 0.48, y: 0.5 },
  { role: 'FW', x: 0.68, y: 0.5 },
];

export const PLAYER = {
  radius: 13,
  walkSpeed: 165, // pixels per second
  sprintSpeed: 265,
  accel: 900,
  friction: 6.5,
  staminaMax: 100,
  sprintDrain: 26, // per second while sprinting
  staminaRecover: 13, // per second while not sprinting
  staminaJogRecover: 7,
  tiredBelow: 25, // under this, top speed falls away
};

export const BALL = {
  radius: 8,
  friction: 1.15, // ground drag per second
  airFriction: 0.25,
  gravity: 520, // pulls the ball's height back down, pixels per second squared
  controlRadius: 22, // how close a player must be to own the ball
  passSpeed: 520,
  shootSpeed: 780,
  maxShotHeight: 70,
};

export const AI = {
  shootRange: 260, // shoot when closer than this to the goal
  shootAngle: 0.45, // and roughly in front of it
  passWhenPressedWithin: 70,
  pressCount: 2, // how many defenders chase the carrier
  decideEvery: 0.45, // seconds between AI decisions
};
