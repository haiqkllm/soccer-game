// input.js — keyboard and mouse input, gathered in one place so the game loop
// reads a single clean snapshot each frame. Mouse clicks on the pitch steer the
// controlled player; clicking a teammate passes to them; right-click shoots.
export class Input {
  constructor(canvas) {
    this.keys = new Set();
    this.moveTarget = null; // {x, y} in canvas pixels, or null
    this.passTarget = null; // a player object the user clicked on, or null
    this.shootRequest = false;
    this.passRequest = false;
    this.sprintHeld = false;
    this.anyKeyPressed = false;
    this.consumeClick = null; // set by the game when a UI button was hit
    this.canvas = canvas;

    window.addEventListener('keydown', (event) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(event.key)) {
        event.preventDefault();
      }
      this.keys.add(event.key.toLowerCase());
      this.anyKeyPressed = true;
    });
    window.addEventListener('keyup', (event) => {
      this.keys.delete(event.key.toLowerCase());
    });
    window.addEventListener('blur', () => this.keys.clear());

    canvas.addEventListener('mousedown', (event) => {
      const point = this.toCanvasPoint(event);
      if (event.button === 2) {
        this.shootRequest = true;
        return;
      }
      if (event.button !== 0) return;
      // The game decides what a click means (pass target vs move target) and
      // stores the result here; default is "run towards this spot".
      this.clickedPoint = point;
    });
    canvas.addEventListener('contextmenu', (event) => event.preventDefault());
  }

  toCanvasPoint(event) {
    const rect = this.canvas.getBoundingClientRect();
    return {
      x: (event.clientX - rect.left) * (this.canvas.width / rect.width),
      y: (event.clientY - rect.top) * (this.canvas.height / rect.height),
    };
  }

  // Direction the movement keys point, as a unit vector (or zero).
  moveDirection() {
    let x = 0;
    let y = 0;
    if (this.keys.has('a') || this.keys.has('arrowleft')) x -= 1;
    if (this.keys.has('d') || this.keys.has('arrowright')) x += 1;
    if (this.keys.has('w') || this.keys.has('arrowup')) y -= 1;
    if (this.keys.has('s') || this.keys.has('arrowdown')) y += 1;
    if (x === 0 && y === 0) return { x: 0, y: 0 };
    const length = Math.hypot(x, y);
    return { x: x / length, y: y / length };
  }

  get sprint() {
    return this.keys.has('shift');
  }

  get shootPressed() {
    return this.keys.has(' ') || this.keys.has('j') || this.shootRequest;
  }

  get passPressed() {
    return this.keys.has('x') || this.keys.has('k') || this.passRequest;
  }

  get startPressed() {
    return this.keys.has('enter') || this.anyKeyPressed;
  }

  consumeShoot() {
    this.shootRequest = false;
    this.keys.delete(' ');
    this.keys.delete('j');
  }

  consumePass() {
    this.passRequest = false;
    this.keys.delete('x');
    this.keys.delete('k');
  }

  consumeStart() {
    this.anyKeyPressed = false;
    this.keys.delete('enter');
  }

  // Called once per frame after the game has read the snapshot.
  endFrame() {
    this.clickedPoint = null;
    this.shootRequest = false;
    this.passRequest = false;
  }
}
