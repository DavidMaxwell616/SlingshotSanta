// Original ActionScript uses a 0.5 time step at 25 frames/second.
const FPS = 25;
const RAVINE = Object.freeze({ left: 885, right: 1315 });
class Flight {
  constructor(x, speed) {
    this.x = x; this.y = 165; this.vx = speed * Math.cos(Math.PI / 6);
    this.vy = -speed * Math.sin(Math.PI / 6); this.state = 'flying'; this.distance = 0; this.bounces = 0;
  }
  step() {
    if (this.state === 'done') return;
    if (this.state === 'sliding') {
      if (this.vx > 0.5) { this.x += this.vx * 0.5; this.vx *= 0.9; }
      else this.state = 'done';
      if (this.x > RAVINE.left - 50 && this.x < RAVINE.right) this.state = 'falling';
    } else {
      this.x += this.vx * 0.5; this.vy += 1.5; this.y += this.vy * 0.5;
      if (this.state === 'falling') {
        if (this.x > RAVINE.right) { this.x = RAVINE.right; this.vx = -Math.abs(this.vx); }
        if (this.x < RAVINE.left) { this.x = RAVINE.left; this.vx = Math.abs(this.vx); }
        if (this.y >= 1035) { this.y = 1035; this.state = 'done'; }
      } else if (this.y > 250) {
        if (this.x > RAVINE.left && this.x < RAVINE.right) this.state = 'falling';
        else if (Math.abs(this.vy) < 9) { this.y = 250; this.state = 'sliding'; }
        else if (this.vy > 0) { this.vx *= 0.7; this.vy *= -0.65; this.bounces++; }
      }
    }
    this.distance = Math.max(this.distance, (this.x - RAVINE.right) / 10, 0);
  }
}
