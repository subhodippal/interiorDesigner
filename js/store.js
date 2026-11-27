import { projectFromHTML } from './exporter.js';
import { powerKind } from './power.js';
// Project data model, history (undo/redo), persistence and geometry helpers.
// World units are metres. Plan coordinates: x right, y down (3D: x -> x, y -> z).

export const uid = () => Math.random().toString(36).slice(2, 9);
export const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

export function segProject(p, a, b) {
  const dx = b.x - a.x, dy = b.y - a.y, l2 = dx * dx + dy * dy;
  const tRaw = l2 ? ((p.x - a.x) * dx + (p.y - a.y) * dy) / l2 : 0;
  const t = Math.max(0, Math.min(1, tRaw));
  const q = { x: a.x + dx * t, y: a.y + dy * t };
  return { t, tRaw, q, d: dist(p, q) };
}
export function polyArea(pts) {
  let s = 0;
  for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; s += a.x * b.y - b.x * a.y; }
  return Math.abs(s) / 2;
}
export function polyCentroid(pts) {
  let a = 0, cx = 0, cy = 0;
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i], q = pts[(i + 1) % pts.length], f = p.x * q.y - q.x * p.y;
    a += f; cx += (p.x + q.x) * f; cy += (p.y + q.y) * f;
  }
  if (Math.abs(a) < 1e-9) return { x: pts.reduce((s, p) => s + p.x, 0) / pts.length, y: pts.reduce((s, p) => s + p.y, 0) / pts.length };
  a *= 0.5; return { x: cx / (6 * a), y: cy / (6 * a) };
}
export function pointInPoly(p, pts) {
  let inside = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const a = pts[i], b = pts[j];
    if ((a.y > p.y) !== (b.y > p.y) && p.x < ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y) + a.x) inside = !inside;
  }
  return inside;
}

/** Centre-line polyline of a wall (arc if it has a bend = sagitta in metres). */
export function wallPath(w) {
  const { a, b } = w, bend = w.bend || 0;
  const dx = b.x - a.x, dy = b.y - a.y, L = Math.hypot(dx, dy);
  if (Math.abs(bend) < 1e-3 || L < 1e-6) return [a, b];
  const s = Math.abs(bend), R = (L * L / 4 + s * s) / (2 * s), sg = Math.sign(bend);
  const nx = -dy / L, ny = dx / L, mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
  const c = bend - sg * R, C = { x: mx + nx * c, y: my + ny * c };
  const ang = p => Math.atan2(p.y - C.y, p.x - C.x), P2 = 2 * Math.PI;
  const aA = ang(a), aB = ang(b), aP = ang({ x: mx + nx * bend, y: my + ny * bend });
  const ccw = ((aB - aA) % P2 + P2) % P2, dp = ((aP - aA) % P2 + P2) % P2;
  const sweep = dp <= ccw ? ccw : ccw - P2;
  const n = Math.max(6, Math.ceil(Math.abs(sweep) * R / 0.15)), pts = [];
  for (let i = 0; i <= n; i++) { const t = aA + sweep * i / n; pts.push({ x: C.x + R * Math.cos(t), y: C.y + R * Math.sin(t) }); }
  pts[0] = a; pts[n] = b; return pts;
}
export function pathLen(pts) { let s = 0; for (let i = 1; i < pts.length; i++) s += dist(pts[i - 1], pts[i]); return s; }

const KEY = 'roomcraft-project-v1';
const COLL = { wall: 'walls', opening: 'openings', room: 'rooms', item: 'items' };

export class Store {
  constructor() {
    this.data = Store.empty();
    this.sel = null; this.multi = [];
    this.undoStack = []; this.redoStack = [];
    this.handlers = {};
    this.saveTimer = null;
  }
  static empty() {
    return { meta: { name: 'My Home', wallHeight: 2.8, wallThickness: 0.2, wallColor: '#f1ebe0' }, walls: [], openings: [], rooms: [], items: [] };
  }
  on(e, f) { (this.handlers[e] ||= []).push(f); }
  emit(e, a) { (this.handlers[e] || []).forEach(f => f(a)); }
  changed() { this.emit('change'); this.scheduleSave(); }

  // ---- history
  checkpoint() {
    this.undoStack.push(JSON.stringify(this.data));
    if (this.undoStack.length > 100) this.undoStack.shift();
    this.redoStack = [];
    this.emit('history');
  }
  undo() {
    if (!this.undoStack.length) return;
    this.redoStack.push(JSON.stringify(this.data));
    this.data = JSON.parse(this.undoStack.pop());
    this.fixSel(); this.changed(); this.emit('history');
  }
  redo() {
    if (!this.redoStack.length) return;
    this.undoStack.push(JSON.stringify(this.data));
    this.data = JSON.parse(this.redoStack.pop());
    this.fixSel(); this.changed(); this.emit('history');
  }

  // ---- selection
  collection(kind) { return this.data[COLL[kind]]; }
  get(kind, id) { return this.collection(kind).find(o => o.id === id); }
  getSel() { return this.sel ? this.get(this.sel.kind, this.sel.id) : null; }
  select(kind, id) {
    if (kind && !this.get(kind, id)) kind = null;
    const same = (!kind && !this.sel) || (this.sel && this.sel.kind === kind && this.sel.id === id);
    const hadMulti = this.multi.length > 0; this.multi = [];
    this.sel = kind ? { kind, id } : null;
    if (!same || hadMulti) this.emit('select');
  }
  fixSel() {
    if (this.sel && !this.get(this.sel.kind, this.sel.id)) { this.sel = null; this.emit('select'); }
    if (this.multi.length) { const n = this.multi.filter(m => this.get(m.kind, m.id)); if (n.length !== this.multi.length) { this.multi = n; this.emit('select'); } }
  }
  /** Select several things at once (box select). */
  selectMany(list) {
    list = list.filter(m => this.get(m.kind, m.id));
    this.sel = null; this.multi = list.length > 1 ? list : [];
    if (list.length === 1) this.sel = { kind: list[0].kind, id: list[0].id };
    this.emit('select');
  }
  removeMany(list) {
    for (const m of list) {
      if (m.kind === 'wall') this.data.openings = this.data.openings.filter(o => o.wallId !== m.id);
      this.data[COLL[m.kind]] = this.data[COLL[m.kind]].filter(o => o.id !== m.id);
    }
    this.multi = []; this.sel = null; this.emit('select'); this.changed();
  }

  // ---- walls
  wallLen(w) { return dist(w.a, w.b); }
  covered(a, b, kind = 'wall') {
    return this.data.walls.some(w => !w.bend && (w.kind || 'wall') === kind && segProject(a, w.a, w.b).d < 0.005 && segProject(b, w.a, w.b).d < 0.005);
  }
  /** o: { kind:'wall'|'fence', bend, h, style } */
  addWall(a, b, t, o = {}) {
    const kind = o.kind || 'wall';
    if (dist(a, b) < 0.05 || (!o.bend && this.covered(a, b, kind))) return null;
    const m = this.data.meta, fence = kind === 'fence';
    const w = { id: uid(), a: { x: a.x, y: a.y }, b: { x: b.x, y: b.y }, t: t || (fence ? 0.06 : m.wallThickness), color: fence ? '#2b2d31' : m.wallColor, kind };
    if (o.bend) w.bend = o.bend;
    if (fence) { w.h = o.h || 1.05; w.style = o.style || 'grill'; }
    this.data.walls.push(w);
    return w;
  }
  moveNode(from, to) {
    const eq = p => Math.abs(p.x - from.x) < 1e-4 && Math.abs(p.y - from.y) < 1e-4;
    for (const w of this.data.walls) {
      if (eq(w.a)) w.a = { x: to.x, y: to.y };
      if (eq(w.b)) w.b = { x: to.x, y: to.y };
    }
    for (const r of this.data.rooms) r.pts = r.pts.map(p => (eq(p) ? { x: to.x, y: to.y } : p));
  }
  setWallLength(w, len) {
    const L = this.wallLen(w); if (L < 1e-6 || len < 0.1) return;
    const nb = { x: w.a.x + ((w.b.x - w.a.x) / L) * len, y: w.a.y + ((w.b.y - w.a.y) / L) * len };
    this.moveNode(w.b, nb);
  }
  /** opts.openable: only straight, non-fence walls (doors/windows). */
  findWallNear(p, maxD, opts = {}) {
    let best = null;
    for (const w of this.data.walls) {
      if (opts.openable && (w.bend || w.kind === 'fence')) continue;
      const path = wallPath(w);
      for (let i = 1; i < path.length; i++) {
        const r = segProject(p, path[i - 1], path[i]);
        if (r.d <= maxD && (!best || r.d < best.d)) best = { wall: w, t: path.length === 2 ? r.t : (i - 1 + r.t) / (path.length - 1), d: r.d, q: r.q };
      }
    }
    return best;
  }
  roomWalls(room) {
    return this.data.walls.filter(w => (w.kind || 'wall') === 'wall' && !w.bend).filter(w => {
      const m = { x: (w.a.x + w.b.x) / 2, y: (w.a.y + w.b.y) / 2 };
      return room.pts.some((p, i) => segProject(m, p, room.pts[(i + 1) % room.pts.length]).d < 0.01);
    });
  }

  // ---- rooms
  addRoomPoly(pts, o = {}) {
    const r = { id: uid(), name: o.name || 'Room ' + (this.data.rooms.length + 1), floor: o.floor || 'wood-oak', pts: pts.map(p => ({ x: p.x, y: p.y })) };
    this.data.rooms.push(r);
    if (o.walls !== false) for (let i = 0; i < pts.length; i++) this.addWall(pts[i], pts[(i + 1) % pts.length]);
    return r;
  }

  // ---- openings
  clampT(wall, w, t) {
    const L = this.wallLen(wall);
    if (L < w + 0.1) return 0.5;
    const m = (w / 2 + 0.05) / L;
    return Math.max(m, Math.min(1 - m, t));
  }
  addOpening(wallId, t, def) {
    const wall = this.get('wall', wallId); if (!wall) return null;
    const o = { id: uid(), wallId, t: this.clampT(wall, def.w, t), w: def.w, h: def.h, sill: def.sill, kind: def.kind, variant: def.variant, shape: def.shape, name: def.name, flip: false, hinge: false };
    this.data.openings.push(o);
    return o;
  }
  addOpeningAt(def, x, y) {
    const near = this.findWallNear({ x, y }, 1.2, { openable: true });
    return near ? this.addOpening(near.wall.id, near.t, def) : null;
  }

  // ---- furniture
  addItem(def, x, y, o = {}) {
    const it = {
      id: uid(), type: def.id, x, y, rot: o.rot || 0,
      w: o.w || def.w, d: o.d || def.d, h: o.h || def.h,
      elev: o.elev != null ? o.elev : def.ceiling ? this.data.meta.wallHeight - (o.h || def.h) : def.elev || 0,
      color: o.color || def.color, snap: !def.noSnap, top: !!def.tabletop,
    };
    this.data.items.push(it);
    if (it.top && o.elev == null) this.autoElev(it);
    return it;
  }
  /** Tabletop items (oven, lamp, fish bowl…) rest on whatever furniture is below them. */
  autoElev(it) {
    if (!it.top) return;
    let top = 0;
    for (const o of this.data.items) {
      if (o === it || o.top || (o.elev || 0) > 1.2) continue;
      const dx = it.x - o.x, dy = it.y - o.y, c = Math.cos(o.rot), s = Math.sin(o.rot);
      if (Math.abs(dx * c + dy * s) <= o.w / 2 && Math.abs(-dx * s + dy * c) <= o.d / 2) top = Math.max(top, (o.elev || 0) + o.h);
    }
    it.elev = top;
  }
  duplicateItem(id) {
    const s = this.get('item', id); if (!s) return null;
    const c = { ...s, id: uid(), x: s.x + 0.3, y: s.y + 0.3 };
    this.data.items.push(c); return c;
  }
  /** Snap an item against the nearest wall face (aligns back to the wall). */
  snapItem(it) {
    if (it.snap === false) return;
    const near = this.findWallNear({ x: it.x, y: it.y }, 1.6);
    if (!near) return;
    const dx = it.x - near.q.x, dy = it.y - near.q.y, len = Math.hypot(dx, dy);
    if (len < 1e-6) return;
    const target = near.wall.t / 2 + it.d / 2;
    if (Math.abs(len - target) > 0.18) return;
    const nx = dx / len, ny = dy / len;
    it.rot = Math.atan2(-nx, ny);
    it.x = near.q.x + nx * target; it.y = near.q.y + ny * target;
  }

  /**
   * Shift-drag helper: smooth movement that clings to walls and neighbouring furniture.
   * 1) flush against a nearby wall and parallel to it (else parallel to the nearest wall / 90°),
   * 2) touches or lines up edges with aligned neighbours so pieces merge into tidy runs.
   */
  snapAssist(it) {
    if (it.snap === false) return;
    let flush = false;
    const near = this.findWallNear({ x: it.x, y: it.y }, 1.4);
    if (near) {
      const dx = it.x - near.q.x, dy = it.y - near.q.y, len = Math.hypot(dx, dy), target = near.wall.t / 2 + it.d / 2;
      if (len > 1e-6 && Math.abs(len - target) < 0.45) {
        const nx = dx / len, ny = dy / len; it.rot = Math.atan2(-nx, ny); it.x = near.q.x + nx * target; it.y = near.q.y + ny * target; flush = true;
      }
    }
    if (!flush) { // stay parallel to the closest wall, or to the 90° grid
      let best = null;
      for (const w of this.data.walls) {
        if (w.bend) continue; const a = Math.atan2(w.b.y - w.a.y, w.b.x - w.a.x);
        const mid = { x: (w.a.x + w.b.x) / 2, y: (w.a.y + w.b.y) / 2 }; if (Math.hypot(mid.x - it.x, mid.y - it.y) > 6) continue;
        let d = (it.rot - a) % (Math.PI / 2); if (d > Math.PI / 4) d -= Math.PI / 2; if (d < -Math.PI / 4) d += Math.PI / 2;
        if (Math.abs(d) < 0.3 && (!best || Math.abs(d) < Math.abs(best))) best = d;
      }
      if (best != null) it.rot -= best;
    }
    const c = Math.cos(it.rot), s = Math.sin(it.rot); let bx = null, by = null;
    for (const o of this.data.items) {
      if (o === it) continue;
      const diff = o.rot - it.rot, k = Math.round(diff / (Math.PI / 2)); if (Math.abs(diff - k * Math.PI / 2) > 0.08) continue;
      const odd = Math.abs(k) % 2 === 1, hw = (odd ? o.d : o.w) / 2, hd = (odd ? o.w : o.d) / 2;
      const ddx = o.x - it.x, ddy = o.y - it.y, lx = ddx * c + ddy * s, ly = -ddx * s + ddy * c;
      const hx = it.w / 2, hy = it.d / 2;
      if (Math.abs(ly) <= hy + hd + 0.1) for (const t of [hx + hw, -(hx + hw), hx - hw, -(hx - hw)]) { const dl = lx - t; if (Math.abs(dl) < 0.16 && (bx == null || Math.abs(dl) < Math.abs(bx))) bx = dl; }
      if (!flush && Math.abs(lx) <= hx + hw + 0.1) for (const t of [hy + hd, -(hy + hd), hy - hd, -(hy - hd)]) { const dl = ly - t; if (Math.abs(dl) < 0.16 && (by == null || Math.abs(dl) < Math.abs(by))) by = dl; }
    }
    const mx = bx || 0, my = by || 0;
    it.x += mx * c - my * s; it.y += mx * s + my * c;
    it.x = +it.x.toFixed(4); it.y = +it.y.toFixed(4);
  }

  /** Tap on a door / window / light / fan. Returns a short message, or '' when nothing is switchable. */
  interact(kind, id) {
    if (kind === 'opening') { const o = this.get('opening', id); if (!o) return ''; this.toggleOpening(id); return (o.kind === 'door' ? 'Door ' : 'Window ') + (o.open > 0.5 ? 'opened' : 'closed'); }
    if (kind === 'item') { const it = this.get('item', id), k = it && powerKind(it.type); if (!k) return ''; it.on = it.on === false; this.changed(); return (k === 'fan' ? 'Fan ' : 'Light ') + (it.on ? 'on' : 'off'); }
    return '';
  }
  toggleOpening(id) { const o = this.get('opening', id); if (!o) return; o.open = (o.open || 0) > 0.5 ? 0 : 1; this.changed(); }
  /** A big floor-only area (lawn, gravel, paving…) around everything drawn so far. */
  addGround(floor = 'grass', margin = 3) {
    const pts = []; this.data.walls.forEach(w => pts.push(w.a, w.b)); this.data.rooms.filter(r => !r.ground).forEach(r => pts.push(...r.pts));
    let g = this.data.rooms.find(r => r.ground);
    if (g) { g.floor = floor; return g; }
    const xs = pts.map(p => p.x), ys = pts.map(p => p.y);
    const x0 = (pts.length ? Math.min(...xs) : 0) - margin, x1 = (pts.length ? Math.max(...xs) : 6) + margin, y0 = (pts.length ? Math.min(...ys) : 0) - margin, y1 = (pts.length ? Math.max(...ys) : 5) + margin;
    g = { id: uid(), name: 'Garden / ground', floor, ground: true, pts: [{ x: x0, y: y0 }, { x: x1, y: y0 }, { x: x1, y: y1 }, { x: x0, y: y1 }] };
    this.data.rooms.unshift(g); return g;
  }
  /** Fence along every edge of a room / ground area. */
  fenceAround(room, style = 'grill') {
    const n = room.pts.length; let made = 0;
    for (let i = 0; i < n; i++) { const w = this.addWall(room.pts[i], room.pts[(i + 1) % n], null, { kind: 'fence', style }); if (w) made++; }
    return made;
  }

  // ---- removal / reset
  remove(kind, id) {
    const key = COLL[kind];
    if (kind === 'wall') this.data.openings = this.data.openings.filter(o => o.wallId !== id);
    this.data[key] = this.data[key].filter(o => o.id !== id);
    this.fixSel(); this.changed();
  }
  loadData(d) {
    const e = Store.empty();
    this.data = { meta: { ...e.meta, ...(d.meta || {}) }, walls: d.walls || [], openings: d.openings || [], rooms: d.rooms || [], items: d.items || [] };
    this.sel = null; this.multi = []; this.emit('select'); this.emit('load'); this.changed();
  }
  reset(build) {
    this.checkpoint();
    this.data = Store.empty();
    build && build(this);
    this.sel = null; this.emit('select'); this.emit('load'); this.changed();
  }

  // ---- persistence
  scheduleSave() {
    clearTimeout(this.saveTimer);
    this.saveTimer = setTimeout(() => this.saveLocal(), 400);
  }
  saveLocal() {
    if (window.__RC_VIEWER || this.noLocal) return false;
    try { localStorage.setItem(KEY, JSON.stringify(this.data)); return true; } catch { return false; }
  }
  loadLocal() {
    try {
      const raw = localStorage.getItem(KEY); if (!raw) return false;
      const d = JSON.parse(raw);
      if (!Array.isArray(d.walls) || !Array.isArray(d.items)) return false;
      this.loadData(d); this.undoStack = []; this.redoStack = []; return true;
    } catch { return false; }
  }
  exportJSON() { return JSON.stringify(this.data, null, 2); }
  importJSON(text) {
    if (/<script id="roomcraft-project"/.test(text)) text = projectFromHTML(text);
    const d = JSON.parse(text);
    if (!Array.isArray(d.walls) || !Array.isArray(d.rooms)) throw new Error('Not a RoomCraft project file');
    this.checkpoint(); this.loadData(d);
  }
}
