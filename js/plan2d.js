import { dist, segProject, polyArea, polyCentroid, pointInPoly, wallPath as wallPath_, pathLen } from './store.js';
import { getDef, planImage, layerOf } from './catalog.js';
import { FLOOR_BY_ID, mix } from './materials.js';
import { fmtLen, fmtArea, getUnit, UNITS } from './units.js';

const SNAP_PX = 14, HANDLE_PX = 10, BLUE = '#2d8cff', WALL_FILL = '#9ca2aa', WALL_LINE = '#353a42';
const mm = v => Math.round(v * 1000);

export class Plan2D {
  constructor(canvas, store, hooks = {}) {
    this.cv = canvas; this.ctx = canvas.getContext('2d'); this.store = store; this.hooks = hooks;
    this.view = { x: 80, y: 80, s: 60 };
    this.roomWalls = true; this.rulers = []; this.tool = 'select'; this.placing = null; this.draft = null; this.drag = null;
    this.mouse = { x: 0, y: 0 }; this.cursor = null; this.snapOn = true; this.showDims = true; this.spaceDown = false;
    this.W = 0; this.H = 0; this.dirty = true; this.dpr = 1;
    store.on('change', () => (this.dirty = true));
    store.on('select', () => (this.dirty = true));
    canvas.addEventListener('pointerdown', e => this.onDown(e));
    canvas.addEventListener('pointermove', e => this.onMove(e));
    canvas.addEventListener('pointerup', e => this.onUp(e));
    canvas.addEventListener('pointerleave', () => { this.cursor = null; this.hovering = false; this.dirty = true; });
    canvas.addEventListener('dblclick', e => this.onDbl(e));
    canvas.addEventListener('contextmenu', e => e.preventDefault());
    canvas.addEventListener('wheel', e => this.onWheel(e), { passive: false });
    new ResizeObserver(() => this.resize()).observe(canvas.parentElement);
    this.resize(); this.loop();
  }

  // ---------- view ----------
  resize() {
    const p = this.cv.parentElement, w = p.clientWidth, h = p.clientHeight; if (!w || !h) return;
    this.dpr = window.devicePixelRatio || 1; this.W = w; this.H = h;
    this.cv.width = Math.round(w * this.dpr); this.cv.height = Math.round(h * this.dpr);
    this.cv.style.width = w + 'px'; this.cv.style.height = h + 'px'; this.dirty = true;
  }
  toWorld(px, py) { return { x: (px - this.view.x) / this.view.s, y: (py - this.view.y) / this.view.s }; }
  toScreen(p) { return { x: p.x * this.view.s + this.view.x, y: p.y * this.view.s + this.view.y }; }
  pos(e) { const r = this.cv.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }
  zoom(f, cx = this.W / 2, cy = this.H / 2) {
    const w = this.toWorld(cx, cy), s = Math.max(8, Math.min(300, this.view.s * f));
    this.view.s = s; this.view.x = cx - w.x * s; this.view.y = cy - w.y * s; this.dirty = true; this.hooks.onZoom && this.hooks.onZoom(s); this.hooks.onZoomRuler && this.hooks.onZoomRuler();
  }
  fit() {
    const d = this.store.data, pts = [];
    d.walls.forEach(w => pts.push(w.a, w.b)); d.rooms.forEach(r => pts.push(...r.pts)); d.items.forEach(i => pts.push({ x: i.x, y: i.y }));
    if (!pts.length || !this.W) { this.view = { x: this.W / 2 - 150, y: this.H / 2 - 150, s: 60 }; this.dirty = true; return; }
    const xs = pts.map(p => p.x), ys = pts.map(p => p.y);
    const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
    const s = Math.max(8, Math.min(120, Math.min((this.W - 140) / Math.max(1, x1 - x0), (this.H - 160) / Math.max(1, y1 - y0))));
    this.view = { s, x: this.W / 2 - ((x0 + x1) / 2) * s, y: this.H / 2 - ((y0 + y1) / 2) * s };
    this.dirty = true; this.hooks.onZoom && this.hooks.onZoom(s); this.hooks.onZoomRuler && this.hooks.onZoomRuler();
  }
  onWheel(e) {
    e.preventDefault(); const p = this.pos(e);
    this.zoom(Math.exp(-e.deltaY * 0.0015), p.x, p.y);
  }

  // ---------- tools ----------
  setTool(tool, placing = null) {
    this.tool = tool; this.placing = placing; this.draft = null; this.drag = null;
    this.cv.style.cursor = tool === 'select' ? 'default' : 'crosshair';
    if (tool !== 'ruler') this.rulers = [];
    this.hooks.onTool && this.hooks.onTool(tool, placing); this.dirty = true;
    this.hint();
  }
  hint() {
    const h = {
      select: 'Click to select · drag to move (Shift = smooth + align) · drag empty space to box-select · Space to pan',
      wall: this.draft ? 'Click to add wall · double-click / Esc to finish' : 'Click to start a wall',
      room: this.draft ? 'Click corners · click first point or press Enter to close room' : 'Click to place the first corner of a room',
      fence: this.draft ? 'Click to continue the fence · double-click / Esc to finish' : 'Click to start a balcony fence / grill',
      cfence: this.draft ? 'Click the end point — then drag the round handle to curve the fence' : 'Click the start point of a curved fence / grill',
      curve: this.draft ? 'Click the end point — then drag the round handle to adjust the curve' : 'Click the start point of a curved wall',
      rect: 'Click & drag (or click two corners) to draw a rectangular room',
      ruler: this.draft ? 'Click the end point to measure · Esc to finish' : 'Click a wall to measure it, or click two points · rulers disappear when you leave the tool',
      place: this.placing ? (this.placing.kind === 'opening' ? 'Hover a wall and click to place · Esc to cancel' : 'Click to place · Esc to cancel') : '',
    }[this.tool];
    this.hooks.onHint && this.hooks.onHint(h);
  }
  cancel() { if (this.draft || this.tool !== 'select') this.setTool('select'); else this.store.select(null); }
  nodes(excl) {
    const out = [];
    this.store.data.walls.forEach(w => out.push(w.a, w.b));
    this.store.data.rooms.forEach(r => out.push(...r.pts));
    return excl ? out.filter(p => !(Math.abs(p.x - excl.x) < 1e-4 && Math.abs(p.y - excl.y) < 1e-4)) : out;
  }
  snap(wp, from, excl) {
    const px = 1 / this.view.s; let best = null, bd = SNAP_PX * px;
    for (const n of this.nodes(excl)) { const d = dist(wp, n); if (d < bd) { bd = d; best = n; } }
    if (best) return { x: best.x, y: best.y, node: true };
    let x = wp.x, y = wp.y;
    if (this.snapOn) {
      x = Math.round(x / 0.1) * 0.1; y = Math.round(y / 0.1) * 0.1;
      if (from) { if (Math.abs(x - from.x) < 0.12) x = from.x; if (Math.abs(y - from.y) < 0.12) y = from.y; }
    }
    return { x: +x.toFixed(3), y: +y.toFixed(3) };
  }
  sortedItems() { return this.store.data.items.slice().sort((a, b) => layerOf(a) - layerOf(b)); }

  // ---------- hit testing ----------
  rotHandle(it) {
    const off = it.d / 2 + 0.4, c = Math.cos(it.rot), s = Math.sin(it.rot);
    return { x: it.x + off * s, y: it.y - off * c };
  }
  /** 8 resize handles in item-local units: corners + edge midpoints. */
  sizeHandles(it) {
    const c = Math.cos(it.rot), s = Math.sin(it.rot), out = [];
    for (const sy of [-1, 0, 1]) for (const sx of [-1, 0, 1]) {
      if (!sx && !sy) continue;
      const lx = sx * it.w / 2, ly = sy * it.d / 2;
      out.push({ sx, sy, x: it.x + lx * c - ly * s, y: it.y + lx * s + ly * c });
    }
    return out;
  }
  hitItem(it, wp, tol = 0) {
    const dx = wp.x - it.x, dy = wp.y - it.y, c = Math.cos(it.rot), s = Math.sin(it.rot);
    const lx = dx * c + dy * s, ly = -dx * s + dy * c;
    return Math.abs(lx) <= it.w / 2 + tol && Math.abs(ly) <= it.d / 2 + tol;
  }
  hitOpening(op, wp) {
    const w = this.store.get('wall', op.wallId); if (!w) return false;
    const L = dist(w.a, w.b), dx = (w.b.x - w.a.x) / L, dy = (w.b.y - w.a.y) / L;
    const rx = wp.x - w.a.x, ry = wp.y - w.a.y;
    const along = rx * dx + ry * dy, perp = -rx * dy + ry * dx;
    return Math.abs(along - op.t * L) <= op.w / 2 && Math.abs(perp) <= w.t / 2 + 0.08;
  }
  wallDist(wp, w) {
    const p = wallPath_(w); let m = Infinity;
    for (let i = 1; i < p.length; i++) m = Math.min(m, segProject(wp, p[i - 1], p[i]).d);
    return m;
  }
  bendHandle(w) {
    const L = dist(w.a, w.b) || 1, n = { x: -(w.b.y - w.a.y) / L, y: (w.b.x - w.a.x) / L }, bd = w.bend || 0;
    return { x: (w.a.x + w.b.x) / 2 + n.x * bd, y: (w.a.y + w.b.y) / 2 + n.y * bd };
  }
  hitTest(wp) {
    const px = 1 / this.view.s, st = this.store, d = st.data, sel = st.sel;
    if (sel) {
      const o = st.getSel();
      if (sel.kind === 'item' && o) for (const hd of this.sizeHandles(o)) if (dist(wp, hd) < HANDLE_PX * px) return { kind: 'size', id: o.id, sx: hd.sx, sy: hd.sy };
      if (sel.kind === 'item' && o && dist(wp, this.rotHandle(o)) < HANDLE_PX * px) return { kind: 'rot', id: o.id };
      if (sel.kind === 'wall' && o) {
        for (const n of [o.a, o.b]) if (dist(wp, n) < HANDLE_PX * px) return { kind: 'node', node: { x: n.x, y: n.y } };
        if (dist(wp, this.bendHandle(o)) < HANDLE_PX * px) return { kind: 'bend', id: o.id };
      }
      if (sel.kind === 'room' && o) for (const n of o.pts) if (dist(wp, n) < HANDLE_PX * px) return { kind: 'node', node: { x: n.x, y: n.y } };
    }
    const items = this.sortedItems();
    for (let i = items.length - 1; i >= 0; i--) if (this.hitItem(items[i], wp, 2 * px)) return { kind: 'item', id: items[i].id };
    for (const op of d.openings) if (this.hitOpening(op, wp)) return { kind: 'opening', id: op.id };
    let best = null;
    for (const w of d.walls) { const r = this.wallDist(wp, w); if (r <= w.t / 2 + 5 * px && (!best || r < best.d)) best = { d: r, id: w.id }; }
    if (best) return { kind: 'wall', id: best.id };
    for (let i = d.rooms.length - 1; i >= 0; i--) if (pointInPoly(wp, d.rooms[i].pts)) return { kind: 'room', id: d.rooms[i].id };
    return null;
  }

  // ---------- pointer ----------
  onDown(e) {
    this.cv.setPointerCapture(e.pointerId);
    const p = this.pos(e), wp = this.toWorld(p.x, p.y); this.mouse = p;
    if (e.button === 1 || e.button === 2 || (e.button === 0 && this.spaceDown)) {
      this.drag = { type: 'pan', sx: p.x, sy: p.y, vx: this.view.x, vy: this.view.y, moved: false, button: e.button }; return;
    }
    if (this.store.preview) { const hh = this.hitTest(wp); if (hh && (hh.kind === 'opening' || hh.kind === 'item') && e.button === 0) { const m = this.store.interact(hh.kind, hh.id); if (m) { this.hooks.onToast && this.hooks.onToast(m); return; } } this.drag = { type: 'pan', sx: p.x, sy: p.y, vx: this.view.x, vy: this.view.y, moved: false, button: e.button }; return; }
    if (e.button !== 0) return;
    const sp = this.snap(wp, this.draft && this.draft.pts ? this.draft.pts.at(-1) : null);
    switch (this.tool) {
      case 'wall': case 'fence': return this.wallClick(sp);
      case 'curve': case 'cfence': return this.curveClick(sp);
      case 'room': return this.roomClick(sp, p);
      case 'rect': return this.rectDown(sp);
      case 'ruler': return this.rulerClick(sp, wp);
      case 'place': return this.placeClick(wp);
      default: return this.selectDown(wp, p, e.shiftKey);
    }
  }
  inMulti(h) { return this.store.multi.some(m => m.kind === h.kind && m.id === h.id); }
  /** Collect the actual objects to move for a list of {kind,id}. */
  groupOf(list) {
    const st = this.store, g = { items: [], walls: [], rooms: [] };
    for (const m of list) {
      const o = st.get(m.kind, m.id); if (!o) continue;
      if (m.kind === 'item') g.items.push({ o, x: o.x, y: o.y });
      else if (m.kind === 'wall') g.walls.push({ o, a: { ...o.a }, b: { ...o.b } });
      else if (m.kind === 'room') g.rooms.push({ o, pts: o.pts.map(q => ({ ...q })) });
    }
    return g;
  }
  /** Everything that belongs to a room: its walls and the furniture standing inside it. */
  roomGroup(r) {
    const st = this.store, list = [{ kind: 'room', id: r.id }]; if (r.ground) return list;
    for (const w of st.roomWalls(r)) list.push({ kind: 'wall', id: w.id });
    for (const it of st.data.items) if (pointInPoly({ x: it.x, y: it.y }, r.pts)) list.push({ kind: 'item', id: it.id });
    return list;
  }
  startGroup(list, wp) { this.drag = { type: 'group', start: wp, g: this.groupOf(list), moved: false }; }
  moveGroup(g, dx, dy) {
    for (const i of g.items) { i.o.x = +(i.x + dx).toFixed(4); i.o.y = +(i.y + dy).toFixed(4); }
    for (const w of g.walls) { w.o.a = { x: +(w.a.x + dx).toFixed(4), y: +(w.a.y + dy).toFixed(4) }; w.o.b = { x: +(w.b.x + dx).toFixed(4), y: +(w.b.y + dy).toFixed(4) }; }
    for (const r of g.rooms) r.o.pts = r.pts.map(q => ({ x: +(q.x + dx).toFixed(4), y: +(q.y + dy).toFixed(4) }));
  }
  marqueeSelect(a, b) {
    const x0 = Math.min(a.x, b.x), x1 = Math.max(a.x, b.x), y0 = Math.min(a.y, b.y), y1 = Math.max(a.y, b.y), d = this.store.data, list = [];
    const inn = q => q.x >= x0 && q.x <= x1 && q.y >= y0 && q.y <= y1;
    for (const it of d.items) if (inn(it)) list.push({ kind: 'item', id: it.id });
    for (const w of d.walls) if (inn(w.a) && inn(w.b)) list.push({ kind: 'wall', id: w.id });
    for (const r of d.rooms) if (r.pts.every(inn)) list.push({ kind: 'room', id: r.id });
    this.store.selectMany(list);
  }
  selectDown(wp, p, shift) {
    const st = this.store, h = this.hitTest(wp);
    if (!h || (shift && h.kind !== 'rot' && h.kind !== 'size')) { this.drag = { type: 'marquee', a: wp, b: wp, moved: false }; return; }
    if (st.multi.length && ['item', 'wall', 'room'].includes(h.kind) && this.inMulti(h)) { this.startGroup(st.multi, wp); return; }
    if (h.kind === 'room') { const r = st.get('room', h.id); st.select('room', h.id); this.startGroup(this.roomGroup(r), wp); return; }
    if (h.kind === 'size') {
      const it = st.get('item', h.id), c = Math.cos(it.rot), s = Math.sin(it.rot), ax = -h.sx * it.w / 2, ay = -h.sy * it.d / 2;
      this.drag = { type: 'size', id: h.id, sx: h.sx, sy: h.sy, ratio: it.w / it.d, anchor: { x: it.x + ax * c - ay * s, y: it.y + ax * s + ay * c }, moved: false }; return;
    }
    if (h.kind === 'rot') { this.drag = { type: 'rot', id: h.id, moved: false }; return; }
    if (h.kind === 'node') { this.drag = { type: 'node', cur: h.node, moved: false }; return; }
    if (h.kind === 'bend') { this.drag = { type: 'bend', id: h.id, moved: false }; return; }
    st.select(h.kind, h.id);
    if (h.kind === 'item') { const it = st.get('item', h.id); this.drag = { type: 'item', id: h.id, off: { x: wp.x - it.x, y: wp.y - it.y }, moved: false }; }
    else if (h.kind === 'opening') this.drag = { type: 'opening', id: h.id, moved: false };
    else if (h.kind === 'wall') {
      const w = st.get('wall', h.id);
      this.drag = { type: 'wall', id: h.id, start: wp, a: { ...w.a }, b: { ...w.b }, ca: { ...w.a }, cb: { ...w.b }, moved: false };
    } else this.drag = { type: 'pan', sx: p.x, sy: p.y, vx: this.view.x, vy: this.view.y };
  }
  onMove(e) {
    const p = this.pos(e), wp = this.toWorld(p.x, p.y); this.mouse = p; this.hovering = true;
    this.hooks.onCoords && this.hooks.onCoords(wp);
    const d = this.drag, st = this.store;
    if (d) {
      if (d.type === 'pan') {
        if (Math.hypot(p.x - d.sx, p.y - d.sy) > 3) d.moved = true;
        this.view.x = d.vx + (p.x - d.sx); this.view.y = d.vy + (p.y - d.sy);
      } else if (d.type === 'size') {
        const it = st.get('item', d.id); if (!it) return;
        if (!d.moved) { st.checkpoint(); d.moved = true; }
        const c = Math.cos(it.rot), s = Math.sin(it.rot), dx = wp.x - d.anchor.x, dy = wp.y - d.anchor.y;
        const lx = dx * c + dy * s, ly = -dx * s + dy * c, g = v => (this.snapOn ? Math.round(v * 20) / 20 : v);
        let nw = d.sx ? Math.max(0.1, g(d.sx * lx)) : it.w, nd = d.sy ? Math.max(0.1, g(d.sy * ly)) : it.d;
        if (d.sx && d.sy && (e.shiftKey || this.store.data.keepRatio)) { if (nw / nd > d.ratio) nw = nd * d.ratio; else nd = nw / d.ratio; }
        const lcx = d.sx ? d.sx * nw / 2 : 0, lcy = d.sy ? d.sy * nd / 2 : 0;
        it.x = d.anchor.x + lcx * c - lcy * s; it.y = d.anchor.y + lcx * s + lcy * c;
        it.w = nw; it.d = nd; st.autoElev(it); st.changed();
      } else if (d.type === 'marquee') {
        d.b = wp; if (Math.hypot(wp.x - d.a.x, wp.y - d.a.y) * this.view.s > 4) d.moved = true;
      } else if (d.type === 'group') {
        let dx = wp.x - d.start.x, dy = wp.y - d.start.y;
        if (!d.moved && Math.hypot(dx, dy) * this.view.s < 4) return;
        if (!d.moved) { st.checkpoint(); d.moved = true; }
        if (this.snapOn) { dx = Math.round(dx * 20) / 20; dy = Math.round(dy * 20) / 20; }
        this.moveGroup(d.g, dx, dy); st.changed();
      } else if (d.type === 'rot') {
        const it = st.get('item', d.id); if (!it) return;
        if (!d.moved) { st.checkpoint(); d.moved = true; }
        let rot = Math.atan2(wp.y - it.y, wp.x - it.x) + Math.PI / 2;
        if (this.snapOn) { const k = Math.PI / 12, r = Math.round(rot / k) * k; if (Math.abs(r - rot) < 0.07) rot = r; }
        it.rot = rot; st.changed();
      } else if (d.type === 'bend') {
        const w = st.get('wall', d.id); if (!w) return;
        if (!d.moved) { st.checkpoint(); d.moved = true; st.data.openings = st.data.openings.filter(o => o.wallId !== w.id); }
        const L = dist(w.a, w.b) || 1, nx = -(w.b.y - w.a.y) / L, ny = (w.b.x - w.a.x) / L;
        let b = (wp.x - (w.a.x + w.b.x) / 2) * nx + (wp.y - (w.a.y + w.b.y) / 2) * ny;
        if (this.snapOn) b = Math.round(b * 20) / 20;
        b = Math.max(-L * 0.5, Math.min(L * 0.5, b));
        if (Math.abs(b) < 0.06) delete w.bend; else w.bend = b;
        st.changed();
      } else if (d.type === 'node') {
        const sp = this.snap(wp, null, d.cur);
        if (!d.moved) { st.checkpoint(); d.moved = true; }
        st.moveNode(d.cur, sp); d.cur = { x: sp.x, y: sp.y }; st.changed();
      } else if (d.type === 'item') {
        const it = st.get('item', d.id); if (!it) return;
        if (!d.moved) { st.checkpoint(); d.moved = true; }
        let x = wp.x - d.off.x, y = wp.y - d.off.y;
        if (this.snapOn && !e.shiftKey) { x = Math.round(x * 20) / 20; y = Math.round(y * 20) / 20; }
        it.x = x; it.y = y; if (e.shiftKey) st.snapAssist(it); else if (this.snapOn && !e.altKey) st.snapItem(it);
        st.autoElev(it);
        st.changed();
      } else if (d.type === 'opening') {
        const op = st.get('opening', d.id); if (!op) return;
        const near = st.findWallNear(wp, 0.7); if (!near) return;
        if (!d.moved) { st.checkpoint(); d.moved = true; }
        const w = near.wall, L = dist(w.a, w.b);
        const raw = ((wp.x - w.a.x) * (w.b.x - w.a.x) + (wp.y - w.a.y) * (w.b.y - w.a.y)) / (L * L);
        op.wallId = w.id; op.t = st.clampT(w, op.w, raw); st.changed();
      } else if (d.type === 'wall') {
        const dx = wp.x - d.start.x, dy = wp.y - d.start.y;
        if (!d.moved && Math.hypot(dx, dy) * this.view.s < 4) return;
        if (!d.moved) { st.checkpoint(); d.moved = true; }
        const g = v => (this.snapOn ? Math.round(v * 20) / 20 : v);
        const na = { x: g(d.a.x + dx), y: g(d.a.y + dy) }, nb = { x: g(d.b.x + dx), y: g(d.b.y + dy) };
        st.moveNode(d.ca, na); st.moveNode(d.cb, nb); d.ca = na; d.cb = nb; st.changed();
      }
    } else {
      const from = this.draft && this.draft.pts ? this.draft.pts.at(-1) : this.draft && this.draft.a;
      this.cursor = this.snap(wp, from);
      if (this.draft && this.draft.a) { this.draft.cur = this.cursor; if (Math.hypot(p.x - this.draft.sp.x, p.y - this.draft.sp.y) > 6) this.draft.moved = true; }
    }
    this.dirty = true;
  }
  onUp(e) {
    const d = this.drag; this.drag = null;
    try { this.cv.releasePointerCapture(e.pointerId); } catch {}
    if (d && d.type === 'marquee') { if (d.moved) this.marqueeSelect(d.a, d.b); else this.store.select(null); this.dirty = true; }
    if (d && d.type === 'pan' && d.button === 2 && !d.moved && this.draft) { this.draft = null; this.hint(); this.dirty = true; }
    if (this.tool === 'rect' && this.draft && this.draft.a && this.draft.moved) this.finishRect();
    if (this.tool === 'ruler' && this.draft && this.draft.a && this.draft.moved && dist(this.draft.a, this.cursor || this.draft.cur) > 0.05) this.finishRuler(this.cursor || this.draft.cur);
  }
  onDbl() {
    if (this.tool === 'wall' || this.tool === 'fence') { this.draft = null; this.hint(); this.dirty = true; }
    else if (this.tool === 'room' && this.draft && this.draft.pts.length >= 3) this.finishRoom();
  }

  wallClick(sp) {
    if (!this.draft) { this.draft = { pts: [sp] }; this.hint(); return; }
    const last = this.draft.pts.at(-1); if (dist(last, sp) < 0.05) return;
    this.store.checkpoint(); this.store.addWall(last, sp, null, { kind: this.tool === 'fence' ? 'fence' : 'wall' }); this.store.changed();
    this.draft.pts.push(sp);
    if (this.draft.pts.length > 2 && dist(sp, this.draft.pts[0]) < 1e-3) { this.draft = null; this.hint(); }
  }
  curveClick(sp) {
    if (!this.draft) { this.draft = { pts: [sp] }; this.hint(); return; }
    const a = this.draft.pts[0], L = dist(a, sp); if (L < 0.3) return;
    this.store.checkpoint(); const w = this.store.addWall(a, sp, null, { bend: L * 0.3, kind: this.tool === 'cfence' ? 'fence' : 'wall' }); this.store.changed();
    this.draft = null; if (w) this.store.select('wall', w.id); this.hint(); this.dirty = true;
  }
  roomClick(sp, p) {
    if (!this.draft) { this.draft = { pts: [sp] }; this.hint(); return; }
    const first = this.draft.pts[0];
    if (this.draft.pts.length >= 3 && Math.hypot(...[this.toScreen(first).x - p.x, this.toScreen(first).y - p.y]) < SNAP_PX) return this.finishRoom();
    if (dist(this.draft.pts.at(-1), sp) < 0.05) return;
    this.draft.pts.push(sp);
  }
  finishRoom() {
    const pts = this.draft.pts; this.draft = null;
    if (pts.length < 3 || polyArea(pts) < 0.5) return;
    this.store.checkpoint();
    const r = this.store.addRoomPoly(pts, this.roomOpts()); this.store.changed(); this.store.select('room', r.id);
    this.hint(); this.dirty = true;
  }
  rectDown(sp) {
    if (!this.draft) { this.draft = { a: sp, cur: sp, moved: false, sp: { ...this.mouse } }; return; }
    this.draft.cur = sp; this.finishRect();
  }
  finishRect() {
    const { a, cur } = this.draft; this.draft = null;
    if (Math.abs(cur.x - a.x) < 0.5 || Math.abs(cur.y - a.y) < 0.5) return;
    const pts = [{ x: a.x, y: a.y }, { x: cur.x, y: a.y }, { x: cur.x, y: cur.y }, { x: a.x, y: cur.y }];
    if ((cur.x - a.x) * (cur.y - a.y) < 0) pts.reverse();
    this.store.checkpoint();
    const r = this.store.addRoomPoly(pts, this.roomOpts()); this.store.changed(); this.store.select('room', r.id); this.dirty = true;
  }
  roomOpts() { return this.roomWalls ? {} : { walls: false, name: 'Open floor ' + (this.store.data.rooms.length + 1), floor: 'paver' }; }
  placeClick(wp) {
    const pl = this.placing, st = this.store; if (!pl) return;
    if (pl.kind === 'opening') {
      const near = st.findWallNear(wp, 0.6); if (!near) return;
      st.checkpoint(); const op = st.addOpening(near.wall.id, near.t, pl.def); st.changed();
      this.setTool('select'); st.select('opening', op.id);
    } else this.dropItem(pl.def, wp, true);
  }
  dropItem(def, wp, snap = true) {
    const st = this.store; st.checkpoint();
    let x = wp.x, y = wp.y; if (this.snapOn) { x = Math.round(x * 20) / 20; y = Math.round(y * 20) / 20; }
    const it = st.addItem(def, x, y); if (snap && this.snapOn) st.snapItem(it);
    st.changed(); this.setTool('select'); st.select('item', it.id);
  }
  dropAt(clientX, clientY, drag) {
    const r = this.cv.getBoundingClientRect(), wp = this.toWorld(clientX - r.left, clientY - r.top);
    if (drag.kind === 'item') this.dropItem(drag.def, wp);
    else {
      const near = this.store.findWallNear(wp, 0.8); if (!near) return false;
      this.store.checkpoint(); const op = this.store.addOpening(near.wall.id, near.t, drag.def); this.store.changed(); this.store.select('opening', op.id);
    }
    return true;
  }
  onKey(e) {
    const k = e.key;
    if (k === 'Escape') { this.cancel(); return true; }
    if (k === 'Enter' && this.draft) { if (this.tool === 'room' && this.draft.pts.length >= 3) this.finishRoom(); else { this.draft = null; this.hint(); this.dirty = true; } return true; }
    return false;
  }

  // ---------- drawing ----------
  loop() { requestAnimationFrame(() => this.loop()); if (this.dirty && this.W) { this.dirty = false; this.draw(); } }
  screen() { this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0); }
  world() { const { s, x, y } = this.view, d = this.dpr; this.ctx.setTransform(d * s, 0, 0, d * s, d * x, d * y); }
  px(n) { return n / this.view.s; }
  text(str, wx, wy, o = {}) {
    const c = this.ctx, p = this.toScreen({ x: wx, y: wy });
    this.screen(); c.save(); c.translate(p.x, p.y); c.rotate(o.angle || 0);
    c.font = `${o.weight || 500} ${o.size || 11}px Inter, system-ui, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle';
    if (o.bg) { const w = c.measureText(str).width + 8; c.fillStyle = o.bg; c.fillRect(-w / 2, -(o.size || 11) / 2 - 2, w, (o.size || 11) + 4); }
    c.fillStyle = o.color || '#3a3f47'; c.fillText(str, 0, 0); c.restore();
  }
  draw() {
    const c = this.ctx, st = this.store, d = st.data, s = this.view.s;
    this.screen(); c.fillStyle = '#f7f8fa'; c.fillRect(0, 0, this.W, this.H);
    this.drawGrid();
    this.world();
    // rooms
    for (const r of d.rooms) {
      c.beginPath(); r.pts.forEach((p, i) => (i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y))); c.closePath();
      const f = FLOOR_BY_ID[r.floor] || FLOOR_BY_ID['wood-oak'];
      c.fillStyle = mix(f.base, 0.25); c.fill();
    }
    // walls (outline pass, then fill pass to merge junctions)
    const wallPath = w => {
      const L = dist(w.a, w.b) || 1, dx = (w.b.x - w.a.x) / L, dy = (w.b.y - w.a.y) / L, e = w.t / 2, nx = -dy * e, ny = dx * e;
      const ax = w.a.x - dx * e, ay = w.a.y - dy * e, bx = w.b.x + dx * e, by = w.b.y + dy * e;
      c.beginPath(); c.moveTo(ax + nx, ay + ny); c.lineTo(bx + nx, by + ny); c.lineTo(bx - nx, by - ny); c.lineTo(ax - nx, ay - ny); c.closePath();
    };
    const strokePath = w => { const p = wallPath_(w); c.beginPath(); p.forEach((q, i) => (i ? c.lineTo(q.x, q.y) : c.moveTo(q.x, q.y))); };
    const solid = d.walls.filter(w => w.kind !== 'fence');
    c.lineJoin = 'round'; c.strokeStyle = WALL_LINE; c.fillStyle = WALL_FILL;
    for (const w of solid) {
      if (w.bend) { strokePath(w); c.lineCap = 'square'; c.lineWidth = w.t + this.px(3.2); c.strokeStyle = WALL_LINE; c.stroke(); }
      else { c.lineWidth = this.px(1.6); wallPath(w); c.fill(); c.stroke(); }
    }
    for (const w of solid) {
      if (w.bend) { strokePath(w); c.lineCap = 'square'; c.lineWidth = w.t; c.strokeStyle = WALL_FILL; c.stroke(); }
      else wallPath(w), c.fill();
    }
    c.lineCap = 'butt';
    for (const op of d.openings) this.drawOpening(op);
    for (const w of d.walls) if (w.kind === 'fence') this.drawFence(w, strokePath);
    for (const it of this.sortedItems()) this.drawItem(it, 1);
    // labels
    this.screen();
    for (const r of d.rooms) {
      if (r.pts.length < 3) continue;
      let cen = polyCentroid(r.pts);
      if (r.ground) { const ys = r.pts.map(q => q.y), xs = r.pts.map(q => q.x); cen = { x: (Math.min(...xs) + Math.max(...xs)) / 2, y: Math.min(...ys) + 0.7 }; } // keep the label clear of the house
      const fs = Math.max(8, Math.min(14, s * 0.22));
      this.text(r.name, cen.x, cen.y - this.px(fs * 0.65), { size: fs, weight: 600, color: '#2b2f36' });
      this.text(fmtArea(polyArea(r.pts)), cen.x, cen.y + this.px(fs * 0.75), { size: fs - 1.5, color: '#666d77' });
    }
    if (this.showDims && s > 22) for (const w of d.walls) this.drawDim(w);
    this.drawRulers();
    this.drawSelection();
    this.drawDraft();
    this.drawGhost();
  }
  drawGrid() {
    const c = this.ctx, s = this.view.s, { x, y } = this.view;
    const step = s >= 28 ? 0.5 : s >= 14 ? 1 : 5;
    const sp = step * s, ox = ((x % sp) + sp) % sp, oy = ((y % sp) + sp) % sp;
    c.lineWidth = 1;
    for (let gx = ox, i = Math.round((ox - x) / sp); gx < this.W; gx += sp, i++) {
      c.strokeStyle = Math.abs(i * step % 5) < 1e-6 ? '#d4d9e0' : '#e8ebf0';
      c.beginPath(); c.moveTo(Math.round(gx) + 0.5, 0); c.lineTo(Math.round(gx) + 0.5, this.H); c.stroke();
    }
    for (let gy = oy, i = Math.round((oy - y) / sp); gy < this.H; gy += sp, i++) {
      c.strokeStyle = Math.abs(i * step % 5) < 1e-6 ? '#d4d9e0' : '#e8ebf0';
      c.beginPath(); c.moveTo(0, Math.round(gy) + 0.5); c.lineTo(this.W, Math.round(gy) + 0.5); c.stroke();
    }
  }
  drawDim(w) {
    const path = wallPath_(w), L = pathLen(path); if (L < 0.4) return;
    const i = Math.floor((path.length - 1) / 2), a = path[i], b = path[i + 1];
    const mid = path.length % 2 === 0 ? { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 } : path[(path.length - 1) / 2];
    let ang = Math.atan2(b.y - a.y, b.x - a.x);
    const nx = -Math.sin(ang), ny = Math.cos(ang), off = w.t / 2 + this.px(11);
    if (ang > Math.PI / 2 || ang < -Math.PI / 2) ang += Math.PI;
    this.text(fmtLen(L), mid.x + nx * off, mid.y + ny * off, { angle: ang, size: 10, color: '#7b838e' });
  }
  /** Pick a tick step (in metres) for the current unit so labels stay ~40px apart; finer ticks appear as you zoom in. */
  rulerStep() {
    const u = getUnit(), f = UNITS[u].f, min = 40 / this.view.s;
    const nice = [];
    for (let e = -3; e <= 5; e++) for (const m of [1, 2, 5]) nice.push(m * Math.pow(10, e));
    if (u === 'in') nice.push(3, 6, 12, 24, 36);
    if (u === 'ft') nice.push(0.25, 0.5);
    nice.sort((a, b) => a - b);
    for (const n of nice) if (n * f >= min) return { step: n * f, n, f };
    return { step: nice.at(-1) * f, n: nice.at(-1), f };
  }
  /** Draw one measuring ruler: a line with ticks + numbers (1, 2, 3 …) in the chosen unit, denser the more you zoom. */
  drawRulerPath(path, off = 0) {
    path = path.slice(); const L = pathLen(path); if (L < 1e-6) return;
    const f0 = path[0], f1 = path.at(-1); if (f0.x > f1.x + 1e-6 || (Math.abs(f0.x - f1.x) <= 1e-6 && f0.y > f1.y)) path.reverse(); // count left→right / top→bottom
    const c = this.ctx, { step, n, f } = this.rulerStep(), px = this.px(1), cnt = Math.floor(L / step + 1e-6), AMB = '#e08a00';
    this.world(); c.lineCap = 'round'; c.lineJoin = 'round';
    // the measured line
    c.strokeStyle = AMB; c.lineWidth = px * 2.4; c.beginPath(); path.forEach((q, i) => (i ? c.lineTo(q.x, q.y) : c.moveTo(q.x, q.y))); c.stroke();
    const at = d => { let acc = 0; for (let i = 1; i < path.length; i++) { const sl = dist(path[i - 1], path[i]); if (d <= acc + sl + 1e-9) { const t = (d - acc) / (sl || 1), a = path[i - 1], b = path[i]; return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, ang: Math.atan2(b.y - a.y, b.x - a.x) }; } acc += sl; } const a = path.at(-2), b = path.at(-1); return { x: b.x, y: b.y, ang: Math.atan2(b.y - a.y, b.x - a.x) }; };
    const end = (p, big) => { const nx = Math.sin(p.ang), ny = -Math.cos(p.ang), len = px * (big ? 12 : 6); c.moveTo(p.x + nx * (off - len), p.y + ny * (off - len)); c.lineTo(p.x + nx * (off + len), p.y + ny * (off + len)); };
    c.lineWidth = px * 1.3; c.beginPath(); end(at(0), true); end(at(L), true);
    const minorDiv = step * this.view.s > 90 ? ((Math.round(n / Math.pow(10, Math.floor(Math.log10(n)))) === 2) ? 2 : 5) : 0, labels = [];
    if (cnt * (minorDiv || 1) <= 600) for (let k = 1; k <= cnt * (minorDiv || 1) + (minorDiv || 0); k++) {
      const major = !minorDiv || k % minorDiv === 0, d = minorDiv ? (k * step) / minorDiv : k * step; if (d > L + 1e-6) break;
      const p = at(d), nx = Math.sin(p.ang), ny = -Math.cos(p.ang), len = px * (major ? 7 : 3.5);
      c.moveTo(p.x + nx * off, p.y + ny * off); c.lineTo(p.x + nx * (off + len), p.y + ny * (off + len));
      if (major) labels.push({ x: p.x + nx * (off + px * 16), y: p.y + ny * (off + px * 16), ang: p.ang, v: d / f });
    }
    c.stroke();
    for (const l of labels) { let a = l.ang; if (a > Math.PI / 2 || a < -Math.PI / 2) a += Math.PI; this.text(String(+l.v.toFixed(2)), l.x, l.y, { angle: a, size: 10, color: '#7a5a1a', weight: 600 }); }
    // total length
    const m = at(L / 2), nx = -Math.sin(m.ang), ny = Math.cos(m.ang); let a = m.ang; if (a > Math.PI / 2 || a < -Math.PI / 2) a += Math.PI;
    this.text(fmtLen(L, true), m.x + nx * (px * 16 - off), m.y + ny * (px * 16 - off), { angle: a, size: 12, weight: 700, color: '#fff', bg: AMB });
  }
  drawRulers() {
    for (const r of this.rulers) this.drawRulerPath(r.path, r.off || 0);
    const d = this.draft;
    if (this.tool === 'ruler' && d && d.a && d.cur && dist(d.a, d.cur) > 0.02) this.drawRulerPath([d.a, d.cur]);
  }
  rulerClick(sp, wp) {
    const st = this.store;
    if (!this.draft) {
      const near = st.findWallNear(wp, Math.max(0.12, this.px(8)));
      if (near) { const w = near.wall; this.rulers.push({ path: wallPath_(w), off: w.t / 2 + this.px(3) }); this.dirty = true; return; }
      this.draft = { a: sp, cur: sp, moved: false, sp: { ...this.mouse } }; return;
    }
    this.finishRuler(sp);
  }
  finishRuler(sp) {
    const a = this.draft.a; this.draft = null;
    if (dist(a, sp) > 0.02) this.rulers.push({ path: [a, sp], off: 0 });
    this.dirty = true;
  }
  drawFence(w, strokePath) {
    const c = this.ctx, px = this.px(1), glass = w.style === 'glass';
    this.world(); c.lineCap = 'butt'; c.lineJoin = 'round';
    strokePath(w); c.strokeStyle = glass ? '#7fc4e8' : w.color || '#2b2d31'; c.lineWidth = Math.max(w.t, px * 3.2); c.stroke();
    strokePath(w); c.strokeStyle = glass ? 'rgba(255,255,255,.7)' : 'rgba(255,255,255,.55)'; c.lineWidth = px * 0.8; c.stroke();
    const p = wallPath_(w); let acc = 0, next = 0; const posts = [];
    for (let i = 1; i < p.length; i++) {
      const len = dist(p[i - 1], p[i]);
      while (next <= acc + len + 1e-6) { const t = (next - acc) / (len || 1); posts.push({ x: p[i - 1].x + (p[i].x - p[i - 1].x) * t, y: p[i - 1].y + (p[i].y - p[i - 1].y) * t }); next += 1.2; }
      acc += len;
    }
    posts.push(p.at(-1));
    c.fillStyle = w.color || '#2b2d31';
    for (const q of posts) { const r = Math.max(0.045, px * 3.2); c.fillRect(q.x - r, q.y - r, r * 2, r * 2); }
  }
  drawItem(it, alpha, ghost) {
    const c = this.ctx, def = getDef(it.type); if (!def) return;
    this.world(); c.save(); c.globalAlpha = alpha; c.translate(it.x, it.y); c.rotate(it.rot);
    const img = planImage(it);
    if (def.shape === 'round') { c.beginPath(); c.ellipse(0, 0, it.w / 2, it.d / 2, 0, 0, Math.PI * 2); c.save(); c.clip(); if (img) c.drawImage(img, -it.w / 2, -it.d / 2, it.w, it.d); c.restore(); c.lineWidth = this.px(1.1); c.strokeStyle = 'rgba(40,45,55,.6)'; c.stroke(); }
    else {
      if (img) c.drawImage(img, -it.w / 2, -it.d / 2, it.w, it.d);
      c.lineWidth = this.px(1.1); c.strokeStyle = 'rgba(40,45,55,.6)'; c.strokeRect(-it.w / 2, -it.d / 2, it.w, it.d);
    }
    c.restore();
    if (!ghost && it.w * this.view.s > 46 && layerOf(it) !== 0) { /* name label is intentionally omitted to keep the plan clean */ }
  }
  drawOpening(op) {
    const c = this.ctx, w = this.store.get('wall', op.wallId); if (!w) return;
    const ang = Math.atan2(w.b.y - w.a.y, w.b.x - w.a.x), cx = w.a.x + (w.b.x - w.a.x) * op.t, cy = w.a.y + (w.b.y - w.a.y) * op.t, W = op.w, t = w.t;
    this.world(); c.save(); c.translate(cx, cy); c.rotate(ang);
    c.fillStyle = '#f7f8fa'; c.fillRect(-W / 2, -t / 2 - 0.004, W, t + 0.008);
    c.lineWidth = this.px(1.4); c.strokeStyle = WALL_LINE;
    c.beginPath(); c.moveTo(-W / 2, -t / 2); c.lineTo(-W / 2, t / 2); c.moveTo(W / 2, -t / 2); c.lineTo(W / 2, t / 2); c.stroke();
    const arc = (hx, r, side, hinge) => {
      const a0 = hinge ? Math.PI : 0, a1 = side * Math.PI / 2;
      const delta = ((((a1 - a0 + Math.PI) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI)) - Math.PI;
      c.strokeStyle = WALL_LINE; c.beginPath(); c.moveTo(hx, 0); c.lineTo(hx, side * r); c.stroke();
      c.strokeStyle = '#8a9099'; c.lineWidth = this.px(1); c.beginPath(); c.arc(hx, 0, r, a0, a1, delta < 0); c.stroke(); c.lineWidth = this.px(1.4);
    };
    const side = op.flip ? 1 : -1;
    if (op.kind === 'window') {
      c.strokeStyle = '#4a8fd8'; c.beginPath();
      for (const k of [-1, 0, 1]) { c.moveTo(-W / 2, k * t / 4); c.lineTo(W / 2, k * t / 4); }
      c.stroke(); c.strokeStyle = WALL_LINE; c.strokeRect(-W / 2, -t / 2, W, t);
    } else if (['double', 'french', 'main'].includes(op.variant)) { arc(-W / 2, W / 2, side, false); arc(W / 2, W / 2, side, true); }
    else if (['sliding', 'barn', 'bifold'].includes(op.variant)) {
      c.strokeStyle = '#4a8fd8'; c.beginPath(); c.moveTo(-W / 2, -t / 6); c.lineTo(W * 0.05, -t / 6); c.moveTo(-W * 0.05, t / 6); c.lineTo(W / 2, t / 6); c.stroke();
    } else arc(op.hinge ? W / 2 : -W / 2, W, side, op.hinge);
    c.restore();
  }
  drawMulti() {
    const c = this.ctx, st = this.store, px = this.px(1); this.world();
    c.lineWidth = px * 2; c.strokeStyle = BLUE; let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    const ext = q => { x0 = Math.min(x0, q.x); y0 = Math.min(y0, q.y); x1 = Math.max(x1, q.x); y1 = Math.max(y1, q.y); };
    for (const m of st.multi) {
      const o = st.get(m.kind, m.id); if (!o) continue;
      if (m.kind === 'item') {
        c.save(); c.translate(o.x, o.y); c.rotate(o.rot); c.setLineDash([px * 5, px * 4]); c.strokeRect(-o.w / 2, -o.d / 2, o.w, o.d); c.restore(); c.setLineDash([]);
        ext({ x: o.x - o.w / 2, y: o.y - o.d / 2 }); ext({ x: o.x + o.w / 2, y: o.y + o.d / 2 });
      } else if (m.kind === 'wall') { const p = wallPath_(o); c.beginPath(); p.forEach((q, i) => { (i ? c.lineTo(q.x, q.y) : c.moveTo(q.x, q.y)); ext(q); }); c.stroke(); }
      else if (m.kind === 'room') { c.beginPath(); o.pts.forEach((q, i) => { (i ? c.lineTo(q.x, q.y) : c.moveTo(q.x, q.y)); ext(q); }); c.closePath(); c.fillStyle = 'rgba(45,140,255,.10)'; c.fill(); c.stroke(); }
    }
    if (x1 > x0) { c.setLineDash([px * 6, px * 4]); c.lineWidth = px * 1.2; c.strokeRect(x0 - 0.1, y0 - 0.1, x1 - x0 + 0.2, y1 - y0 + 0.2); c.setLineDash([]); }
  }
  drawMarquee() {
    const d = this.drag; if (!d || d.type !== 'marquee' || !d.moved) return;
    const c = this.ctx, px = this.px(1); this.world();
    c.fillStyle = 'rgba(45,140,255,.12)'; c.strokeStyle = BLUE; c.lineWidth = px * 1.2; c.setLineDash([px * 4, px * 3]);
    c.fillRect(d.a.x, d.a.y, d.b.x - d.a.x, d.b.y - d.a.y); c.strokeRect(d.a.x, d.a.y, d.b.x - d.a.x, d.b.y - d.a.y); c.setLineDash([]);
  }
  drawSelection() {
    this.drawMarquee();
    if (this.store.multi.length) return this.drawMulti();
    const c = this.ctx, st = this.store, o = st.getSel(); if (!o) return;
    this.world(); c.lineWidth = this.px(2.2); c.strokeStyle = BLUE; c.fillStyle = '#fff';
    const dot = p => { c.beginPath(); c.arc(p.x, p.y, this.px(6), 0, Math.PI * 2); c.fill(); c.stroke(); };
    if (st.sel.kind === 'item') {
      c.save(); c.translate(o.x, o.y); c.rotate(o.rot);
      c.setLineDash([this.px(5), this.px(4)]); c.strokeRect(-o.w / 2 - 0.03, -o.d / 2 - 0.03, o.w + 0.06, o.d + 0.06); c.setLineDash([]);
      c.beginPath(); c.moveTo(0, -o.d / 2); c.lineTo(0, -o.d / 2 - 0.4); c.stroke(); c.restore();
      dot(this.rotHandle(o));
      c.fillStyle = BLUE; c.lineWidth = this.px(1.5); c.strokeStyle = '#fff';
      for (const hd of this.sizeHandles(o)) { const r = this.px(4.5); c.save(); c.translate(hd.x, hd.y); c.rotate(o.rot); c.fillRect(-r, -r, 2 * r, 2 * r); c.strokeRect(-r, -r, 2 * r, 2 * r); c.restore(); }
      c.fillStyle = '#fff'; c.strokeStyle = BLUE;
    } else if (st.sel.kind === 'wall') {
      const p = wallPath_(o); c.beginPath(); p.forEach((q, i) => (i ? c.lineTo(q.x, q.y) : c.moveTo(q.x, q.y))); c.stroke(); dot(o.a); dot(o.b);
      const bh = this.bendHandle(o); c.fillStyle = BLUE; c.beginPath(); c.arc(bh.x, bh.y, this.px(6.5), 0, Math.PI * 2); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = this.px(1.6); c.stroke(); c.fillStyle = '#fff';
    } else if (st.sel.kind === 'room') {
      c.beginPath(); o.pts.forEach((p, i) => (i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y))); c.closePath(); c.stroke(); o.pts.forEach(dot);
    } else if (st.sel.kind === 'opening') {
      const w = st.get('wall', o.wallId); if (!w) return;
      const ang = Math.atan2(w.b.y - w.a.y, w.b.x - w.a.x);
      c.save(); c.translate(w.a.x + (w.b.x - w.a.x) * o.t, w.a.y + (w.b.y - w.a.y) * o.t); c.rotate(ang);
      c.strokeRect(-o.w / 2, -w.t / 2 - 0.04, o.w, w.t + 0.08); c.restore();
    }
  }
  drawDraft() {
    const c = this.ctx, dr = this.draft, cur = this.cursor; if (!dr) return;
    this.world(); c.lineWidth = this.px(2); c.strokeStyle = BLUE; c.fillStyle = 'rgba(45,140,255,.12)';
    if (dr.pts) {
      let pts = cur ? [...dr.pts, cur] : dr.pts;
      if ((this.tool === 'curve' || this.tool === 'cfence') && cur && dist(dr.pts[0], cur) > 0.05) pts = wallPath_({ a: dr.pts[0], b: cur, bend: dist(dr.pts[0], cur) * 0.3 });
      c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y)));
      if (this.tool === 'room') { c.fill(); }
      c.stroke();
      dr.pts.forEach(p => { c.beginPath(); c.arc(p.x, p.y, this.px(4), 0, 7); c.fillStyle = BLUE; c.fill(); });
      if (cur && dr.pts.length) {
        const a = dr.pts.at(-1); this.screen();
        this.text(fmtLen(dist(a, cur)), (a.x + cur.x) / 2, (a.y + cur.y) / 2 - this.px(14), { size: 11, weight: 600, color: BLUE, bg: 'rgba(255,255,255,.9)' });
      }
    } else if (dr.a && cur) {
      c.fillRect(dr.a.x, dr.a.y, cur.x - dr.a.x, cur.y - dr.a.y); c.strokeRect(dr.a.x, dr.a.y, cur.x - dr.a.x, cur.y - dr.a.y);
      this.text(`${fmtLen(Math.abs(cur.x - dr.a.x))} × ${fmtLen(Math.abs(cur.y - dr.a.y))}`, (dr.a.x + cur.x) / 2, (dr.a.y + cur.y) / 2, { size: 12, weight: 600, color: BLUE, bg: 'rgba(255,255,255,.9)' });
    }
  }
  drawGhost() {
    if (this.tool === 'select' || !this.cursor && !this.mouse) return;
    const wp = this.toWorld(this.mouse.x, this.mouse.y), c = this.ctx;
    if (this.tool === 'wall' || this.tool === 'fence' || this.tool === 'curve' || this.tool === 'cfence' || this.tool === 'room' || this.tool === 'rect') {
      if (this.cursor && !this.draft) { this.world(); c.fillStyle = BLUE; c.beginPath(); c.arc(this.cursor.x, this.cursor.y, this.px(4.5), 0, 7); c.fill(); }
      return;
    }
    if (this.tool !== 'place' || !this.placing || !this.hovering) return;
    const pl = this.placing;
    if (pl.kind === 'item') {
      let x = wp.x, y = wp.y; if (this.snapOn) { x = Math.round(x * 20) / 20; y = Math.round(y * 20) / 20; }
      const ghost = { type: pl.def.id, x, y, rot: 0, w: pl.def.w, d: pl.def.d, h: pl.def.h, elev: 0, color: pl.def.color, snap: !pl.def.noSnap };
      if (this.snapOn) this.store.snapItem.call({ findWallNear: (p, d) => this.store.findWallNear(p, d) }, ghost);
      this.drawItem(ghost, 0.6, true);
    } else {
      const near = this.store.findWallNear(wp, 0.6); if (!near) return;
      const ghost = { id: 'ghost', wallId: near.wall.id, t: this.store.clampT(near.wall, pl.def.w, near.t), w: pl.def.w, kind: pl.def.kind, variant: pl.def.variant, flip: false, hinge: false };
      this.ctx.globalAlpha = 0.65; this.drawOpening(ghost); this.ctx.globalAlpha = 1;
    }
  }
}
