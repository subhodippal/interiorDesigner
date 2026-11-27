// On-screen controls for touch devices: a joystick to walk, plus Jump / Run / Use buttons.
export class TouchControls {
  constructor(view3d, root) {
    this.v = view3d; this.root = root;
    this.joy = root.querySelector('#joy'); this.knob = root.querySelector('#joy-knob');
    const R = 46; let id = null, cx = 0, cy = 0;
    const set = (x, y) => {
      const d = Math.hypot(x, y), k = d > R ? R / d : 1; x *= k; y *= k;
      this.knob.style.transform = `translate(${x}px, ${y}px)`;
      view3d.joy.x = x / R; view3d.joy.y = -y / R;
    };
    const end = () => { id = null; set(0, 0); };
    this.joy.addEventListener('pointerdown', e => {
      e.preventDefault(); e.stopPropagation(); id = e.pointerId; this.joy.setPointerCapture(id);
      const r = this.joy.getBoundingClientRect(); cx = r.left + r.width / 2; cy = r.top + r.height / 2; set(e.clientX - cx, e.clientY - cy);
    });
    this.joy.addEventListener('pointermove', e => { if (e.pointerId === id) set(e.clientX - cx, e.clientY - cy); });
    this.joy.addEventListener('pointerup', end); this.joy.addEventListener('pointercancel', end);
    const btn = (sel, fn) => root.querySelector(sel).addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); fn(e.currentTarget); });
    btn('#tc-act', () => view3d.actNearest());
    btn('#tc-view', () => { view3d.toggleFps(); if (view3d.onWalkChange) view3d.syncUi && view3d.syncUi(); });
    btn('#tc-run', b => { view3d.run = !view3d.run; b.classList.toggle('on', view3d.run); });
  }
  show(on) { this.root.hidden = !on; if (!on) { this.v.joy.x = this.v.joy.y = 0; this.knob.style.transform = ''; } }
}
