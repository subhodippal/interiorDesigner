// A floating, draggable ruler laid over the 2D plan. Its scale follows the plan zoom and the chosen unit,
// so you can slide it next to any wall and read the length off it.
import { UNITS, getUnit, onUnitChange } from './units.js';

export class FloatRuler {
  constructor(plan, host) {
    this.plan = plan; this.host = host; this.on = false; this.vertical = false; this.len = 520; this.pos = { x: 90, y: 120 };
    this.el = document.createElement('div'); this.el.id = 'float-ruler'; this.el.hidden = true;
    this.cv = document.createElement('canvas');
    const mk = (cls, txt, title) => { const b = document.createElement('button'); b.className = cls; b.textContent = txt; b.title = title; return b; };
    this.btnClose = mk('fr-close', '×', 'Close ruler'); this.btnRot = mk('fr-rot', '⟳', 'Rotate 90°');
    this.grip = document.createElement('div'); this.grip.className = 'fr-grip'; this.grip.title = 'Drag to make the ruler longer / shorter';
    this.el.append(this.cv, this.btnRot, this.btnClose, this.grip); host.append(this.el);

    this.btnClose.addEventListener('click', () => this.show(false));
    this.btnRot.addEventListener('click', () => { this.vertical = !this.vertical; this.layout(); });
    this.drag(this.el, e => !e.target.closest('button') && e.target !== this.grip, (dx, dy, o) => { this.pos = this.clamp({ x: o.x + dx, y: o.y + dy }); this.place(); }, () => ({ ...this.pos }));
    this.drag(this.grip, () => true, (dx, dy, o) => { this.len = Math.max(120, Math.min(2400, o + (this.vertical ? dy : dx))); this.layout(); }, () => this.len);
    plan.hooks.onZoomRuler = () => this.draw();
    onUnitChange(() => this.draw());
    window.addEventListener('resize', () => { this.pos = this.clamp(this.pos); this.place(); });
  }
  drag(el, ok, move, start) {
    el.addEventListener('pointerdown', e => {
      if (!ok(e)) return; e.preventDefault(); e.stopPropagation(); el.setPointerCapture(e.pointerId);
      const sx = e.clientX, sy = e.clientY, o = start();
      const mv = ev => move(ev.clientX - sx, ev.clientY - sy, o);
      const up = () => { el.removeEventListener('pointermove', mv); el.removeEventListener('pointerup', up); };
      el.addEventListener('pointermove', mv); el.addEventListener('pointerup', up);
    });
  }
  clamp(p) {
    const W = this.host.clientWidth, H = this.host.clientHeight, w = this.vertical ? 56 : this.len, h = this.vertical ? this.len : 56;
    return { x: Math.max(12, Math.min(Math.max(12, W - w - 14), p.x)), y: Math.max(14, Math.min(Math.max(14, H - h - 4), p.y)) };
  }
  show(on) { this.on = on; this.el.hidden = !on; if (on) { this.pos = this.clamp(this.pos); this.layout(); } document.getElementById('ruler-btn')?.classList.toggle('on', on); }
  toggle() { this.show(!this.on); }
  place() { this.el.style.left = this.pos.x + 'px'; this.el.style.top = this.pos.y + 'px'; }
  layout() {
    const T = 56, w = this.vertical ? T : this.len, h = this.vertical ? this.len : T;
    this.pos = this.clamp(this.pos); this.place();
    this.el.classList.toggle('v', this.vertical); this.el.style.width = w + 'px'; this.el.style.height = h + 'px';
    const dpr = window.devicePixelRatio || 1; this.cv.width = w * dpr; this.cv.height = h * dpr; this.cv.style.width = w + 'px'; this.cv.style.height = h + 'px';
    this.dpr = dpr; this.draw();
  }
  draw() {
    if (!this.on) return;
    const c = this.cv.getContext('2d'), T = 56, L = this.len, dpr = this.dpr || 1;
    c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, this.cv.width, this.cv.height);
    if (this.vertical) { c.translate(T, 0); c.rotate(Math.PI / 2); }
    // body
    const g = c.createLinearGradient(0, 0, 0, T); g.addColorStop(0, '#ffe08a'); g.addColorStop(1, '#f4c542');
    c.fillStyle = g; c.strokeStyle = '#b8860b'; c.lineWidth = 1.2; c.beginPath(); c.roundRect(0.5, 0.5, L - 1, T - 1, 6); c.fill(); c.stroke();
    // scale
    const u = UNITS[getUnit()], f = u.f, s = this.plan.view.s, minPx = 34, nice = [];
    for (let e = -3; e <= 5; e++) for (const m of [1, 2, 5]) nice.push(m * Math.pow(10, e));
    if (getUnit() === 'in') nice.push(3, 6, 12, 24, 36); if (getUnit() === 'ft') nice.push(0.25, 0.5);
    nice.sort((a, b) => a - b);
    const n = nice.find(v => v * f * s >= minPx) || nice.at(-1), stepPx = n * f * s;
    const mant = Math.round(n / Math.pow(10, Math.floor(Math.log10(n)))), minor = stepPx > 80 ? (mant === 2 ? 2 : 5) : 0;
    c.strokeStyle = '#5a4300'; c.fillStyle = '#3d2e00'; c.font = '600 11px Inter, system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'top';
    c.beginPath();
    const total = Math.floor(L / (stepPx / (minor || 1)));
    for (let k = 0; k <= total; k++) {
      const major = !minor || k % minor === 0, x = (k * stepPx) / (minor || 1) + 0.5; if (x > L - 1) break;
      c.moveTo(x, 0); c.lineTo(x, major ? 16 : 8);
    }
    c.stroke();
    for (let k = 0; k * stepPx <= L - 12; k++) { const x = k * stepPx; if (x < 6 && k) continue; c.fillText(String(+(k * n).toFixed(2)), Math.max(8, x + 0.5), 20); }
    c.textAlign = 'left'; c.font = '700 10px Inter, system-ui, sans-serif'; c.fillStyle = '#7a5a00';
    c.fillText(u.name, 6, 40);
    c.textAlign = 'right'; c.fillText('length ' + String(+(L / s / f).toFixed(2)) + ' ' + u.name, L - 22, 40);
  }
}
