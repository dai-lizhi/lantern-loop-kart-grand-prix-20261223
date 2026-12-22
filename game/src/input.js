// input.js — keyboard (arrows/WASD, Shift drift, Space item) plus mouse:
// hold the pointer to steer toward it, click the item slot to use an item.
export class Input {
  constructor(canvas) {
    this.keys = new Set();
    this.pointer = null;
    this.itemPressed = false;
    this.anyPressed = false;
    window.addEventListener('keydown', (e) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) e.preventDefault();
      if (!e.repeat && (e.key === ' ' || e.key.toLowerCase() === 'e')) this.itemPressed = true;
      this.keys.add(e.key.toLowerCase());
      this.anyPressed = true;
    });
    window.addEventListener('keyup', (e) => this.keys.delete(e.key.toLowerCase()));
    canvas.addEventListener('pointerdown', (e) => {
      const r = canvas.getBoundingClientRect();
      const x = (e.clientX - r.left) * (canvas.width / r.width);
      const y = (e.clientY - r.top) * (canvas.height / r.height);
      this.pointer = { x, y };
      this.anyPressed = true;
      if (x > canvas.width - 190 && y < 150) this.itemPressed = true;
    });
    canvas.addEventListener('pointermove', (e) => {
      if (!this.pointer) return;
      const r = canvas.getBoundingClientRect();
      this.pointer.x = (e.clientX - r.left) * (canvas.width / r.width);
      this.pointer.y = (e.clientY - r.top) * (canvas.height / r.height);
    });
    window.addEventListener('pointerup', () => { this.pointer = null; });
  }
  read(playerScreenAngle) {
    const k = this.keys;
    let steer = 0;
    if (k.has('arrowleft') || k.has('a')) steer -= 1;
    if (k.has('arrowright') || k.has('d')) steer += 1;
    let up = k.has('arrowup') || k.has('w');
    const down = k.has('arrowdown') || k.has('s');
    if (this.pointer) {
      up = true;
      const dx = this.pointer.x - 640, dy = this.pointer.y - 360;
      if (Math.hypot(dx, dy) > 46) {
        let diff = Math.atan2(dy, dx) - playerScreenAngle;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        steer = Math.max(-1, Math.min(1, diff * 1.9));
      }
    }
    return { up, down, steer, drift: k.has('shift') };
  }
  takeItem() { const v = this.itemPressed; this.itemPressed = false; return v; }
}
