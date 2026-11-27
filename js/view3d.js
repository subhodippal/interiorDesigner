import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { buildItem, buildOpening } from './catalog.js';
import { floorMaterial, wallTexture } from './materials.js';
import { dist, polyCentroid, polyArea, wallPath, pathLen } from './store.js';
import { installPlayer } from './player.js';
import { powerKind } from './power.js';

function wallGeometry(w, ops, H) {
  const L = dist(w.a, w.b), ext = w.t / 2;
  const sh = new THREE.Shape();
  sh.moveTo(-ext, 0); sh.lineTo(L + ext, 0); sh.lineTo(L + ext, H); sh.lineTo(-ext, H); sh.lineTo(-ext, 0);
  for (const o of ops) {
    const cx = o.t * L;
    const x0 = Math.max(0.01, cx - o.w / 2), x1 = Math.min(L - 0.01, cx + o.w / 2);
    const y0 = Math.max(0.002, o.sill), y1 = Math.min(H - 0.05, o.sill + o.h);
    if (x1 - x0 < 0.05 || y1 - y0 < 0.05) continue;
    const p = new THREE.Path(), r = (x1 - x0) / 2, mx = (x0 + x1) / 2;
    if (o.shape === 'round') p.absarc(mx, (y0 + y1) / 2, Math.min(r, (y1 - y0) / 2), 0, Math.PI * 2, true);
    else if (o.shape === 'arch' && y1 - y0 > r) { p.moveTo(x0, y0); p.lineTo(x0, y1 - r); p.absarc(mx, y1 - r, r, Math.PI, 0, true); p.lineTo(x1, y0); p.lineTo(x0, y0); }
    else { p.moveTo(x0, y0); p.lineTo(x0, y1); p.lineTo(x1, y1); p.lineTo(x1, y0); p.lineTo(x0, y0); }
    sh.holes.push(p);
  }
  const g = new THREE.ExtrudeGeometry(sh, { depth: w.t, bevelEnabled: false });
  g.translate(0, 0, -w.t / 2);
  return g;
}

/** Curved wall: extrude the plan-view footprint of the arc. */
function curvedWallGeometry(w, H) {
  const path = wallPath(w), e = w.t / 2, left = [], right = [];
  for (let i = 0; i < path.length; i++) {
    const p0 = path[Math.max(0, i - 1)], p1 = path[Math.min(path.length - 1, i + 1)];
    const L = dist(p0, p1) || 1, tx = (p1.x - p0.x) / L, ty = (p1.y - p0.y) / L, nx = -ty, ny = tx;
    const ox = i === 0 ? -tx * e : i === path.length - 1 ? tx * e : 0, oy = i === 0 ? -ty * e : i === path.length - 1 ? ty * e : 0;
    left.push(new THREE.Vector2(path[i].x + nx * e + ox, -(path[i].y + ny * e + oy)));
    right.push(new THREE.Vector2(path[i].x - nx * e + ox, -(path[i].y - ny * e + oy)));
  }
  const g = new THREE.ExtrudeGeometry(new THREE.Shape([...left, ...right.reverse()]), { depth: H, bevelEnabled: false });
  g.rotateX(-Math.PI / 2);
  return g;
}

/** Balcony fence / grill (styles: grill, ornate, rail, glass). */
function buildFence(w) {
  const g = new THREE.Group(), path = wallPath(w), h = w.h || 1.05, style = w.style || 'grill';
  const mat = new THREE.MeshStandardMaterial({ color: w.color || '#2b2d31', roughness: 0.4, metalness: 0.65 });
  const glassMat = new THREE.MeshStandardMaterial({ color: '#a9d4ea', transparent: true, opacity: 0.3, roughness: 0.05, depthWrite: false });
  const add = (geo, m, x, y, z, ry = 0, shadow = true) => {
    const mesh = new THREE.Mesh(geo, m); mesh.position.set(x, y, z); mesh.rotation.y = ry; mesh.castShadow = shadow; mesh.receiveShadow = true; g.add(mesh); return mesh;
  };
  const total = pathLen(path);
  const at = d => { // point & heading at arclength d
    let acc = 0;
    for (let i = 1; i < path.length; i++) {
      const L = dist(path[i - 1], path[i]);
      if (d <= acc + L || i === path.length - 1) { const t = Math.min(1, Math.max(0, (d - acc) / (L || 1))); return { x: path[i - 1].x + (path[i].x - path[i - 1].x) * t, y: path[i - 1].y + (path[i].y - path[i - 1].y) * t, a: Math.atan2(path[i].y - path[i - 1].y, path[i].x - path[i - 1].x) }; }
      acc += L;
    }
  };
  // posts
  const nPosts = Math.max(1, Math.ceil(total / 1.2));
  for (let i = 0; i <= nPosts; i++) {
    const p = at((total * i) / nPosts);
    add(new THREE.BoxGeometry(0.05, h, 0.05), mat, p.x, h / 2, p.y, -p.a);
    if (style === 'ornate') add(new THREE.SphereGeometry(0.04, 12, 10), mat, p.x, h + 0.03, p.y);
  }
  // rails per segment
  for (let i = 1; i < path.length; i++) {
    const a = path[i - 1], b = path[i], L = dist(a, b), ang = -Math.atan2(b.y - a.y, b.x - a.x), cx = (a.x + b.x) / 2, cz = (a.y + b.y) / 2;
    add(new THREE.BoxGeometry(L + 0.01, 0.045, 0.06), mat, cx, h - 0.022, cz, ang);
    if (style === 'glass') { add(new THREE.BoxGeometry(L, h - 0.2, 0.012), glassMat, cx, h / 2 + 0.02, cz, ang, false); add(new THREE.BoxGeometry(L + 0.01, 0.04, 0.05), mat, cx, 0.1, cz, ang); }
    else {
      add(new THREE.BoxGeometry(L + 0.01, 0.035, 0.05), mat, cx, 0.12, cz, ang);
      if (style === 'rail') for (const f of [0.38, 0.65]) add(new THREE.BoxGeometry(L, 0.03, 0.03), mat, cx, h * f, cz, ang);
      if (style === 'ornate') add(new THREE.BoxGeometry(L + 0.01, 0.03, 0.04), mat, cx, h * 0.62, cz, ang);
    }
  }
  // balusters
  if (style === 'grill' || style === 'ornate') {
    const step = 0.11, n = Math.floor(total / step), bh = h - 0.17;
    for (let i = 1; i < n; i++) {
      const p = at((total * i) / n);
      add(new THREE.BoxGeometry(0.014, bh, 0.014), mat, p.x, 0.12 + bh / 2, p.y, -p.a);
      if (style === 'ornate' && i % 3 === 0) add(new THREE.SphereGeometry(0.03, 10, 8), mat, p.x, h * 0.62, p.y);
    }
  }
  return g;
}

export class View3D {
  constructor(host, store) {
    this.host = host; this.store = store;
    this.active = true; this.wallMode = 'auto'; this.mode = 'orbit';
    this.walk = { on: false, yaw: 0, pitch: 0, keys: new Set(), saved: null };
    this.camKeys = new Set(); this.camBtn = new Set(); this.hover = false;     // free camera: keyboard + on-screen pad (orbit / top views)
    this.showCeiling = true;

    const r = this.renderer = new THREE.WebGLRenderer({ antialias: true });
    r.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
    r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.05;
    host.appendChild(r.domElement);
    r.domElement.style.touchAction = 'none';

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#cfe3f3');
    this.camera = new THREE.PerspectiveCamera(45, 1, 0.05, 400);
    this.controls = new OrbitControls(this.camera, r.domElement);
    const oc = this.controls;
    oc.enableDamping = true; oc.dampingFactor = 0.07;              // glide after letting go
    oc.rotateSpeed = 0.75; oc.zoomSpeed = 0.9; oc.panSpeed = 0.9;
    oc.screenSpacePanning = true; oc.zoomToCursor = false;         // zoom stays on the middle of the view
    oc.maxPolarAngle = Math.PI / 2 - 0.02; oc.minDistance = 0.5; oc.maxDistance = 90;

    this.hemi = new THREE.HemisphereLight(0xffffff, 0x9aa3ad, 1.05); this.scene.add(this.hemi);
    this.sun = new THREE.DirectionalLight(0xfff4e0, 1.9);
    this.sun.castShadow = true; this.sun.shadow.mapSize.set(2048, 2048);
    this.sun.shadow.bias = -0.0004; this.sun.shadow.normalBias = 0.03;
    this.scene.add(this.sun, this.sun.target);

    this.grid = new THREE.GridHelper(200, 200, 0xb3bcc5, 0xbec7cf); this.grid.position.y = -0.049; this.scene.add(this.grid);
    this.initPlayer(); this.setOutside('grass');

    this.floors = new THREE.Group(); this.ceilings = new THREE.Group(); this.wallsG = new THREE.Group(); this.itemsG = new THREE.Group();
    this.scene.add(this.floors, this.ceilings, this.wallsG, this.itemsG);
    this.wallRecs = []; this.itemMap = new Map(); this.sig = ''; this.bounds = { cx: 3, cz: 3, r: 6 };
    this.selHelper = new THREE.BoxHelper(new THREE.Object3D(), 0x2d8cff); this.selHelper.visible = false; this.scene.add(this.selHelper);
    this.ray = new THREE.Raycaster(); this.clock = new THREE.Clock();

    this.bindPointer(); this.buildCamPad();
    new ResizeObserver(() => this.resize()).observe(host);
    store.on('change', () => this.sync());
    store.on('select', () => this.updateSelection());
    this.sync(); this.resetCamera(); this.resize();
    this.loop();
  }

  resize() {
    const w = this.host.clientWidth, h = this.host.clientHeight; if (!w || !h) return;
    this.renderer.setSize(w, h, false);
    this.renderer.domElement.style.width = '100%'; this.renderer.domElement.style.height = '100%';
    this.camera.aspect = w / h; this.camera.updateProjectionMatrix();
  }

  // ---------- scene sync ----------
  sync() {
    const d = this.store.data;
    this.setOutside(d.meta.outside || 'grass');
    const sig = JSON.stringify([d.walls, d.openings.map(({ open, ...o }) => o), d.rooms, d.meta.wallHeight]);
    if (sig !== this.sig) { this.sig = sig; this.rebuildStructure(); }
    this.syncItems(); this.updateSelection();
  }

  computeBounds() {
    const d = this.store.data, pts = [];
    d.walls.forEach(w => pts.push(w.a, w.b)); d.rooms.filter(r => !r.ground).forEach(r => pts.push(...r.pts));
    if (!pts.length) return { cx: 3, cz: 3, r: 6 };
    const xs = pts.map(p => p.x), ys = pts.map(p => p.y);
    const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
    return { cx: (x0 + x1) / 2, cz: (y0 + y1) / 2, r: Math.max(4, Math.hypot(x1 - x0, y1 - y0) / 2) };
  }

  clearGroup(g, mats = true) {
    for (const c of [...g.children]) {
      g.remove(c);
      c.traverse(o => { if (o.geometry) o.geometry.dispose(); if (mats && o.material) o.material.dispose(); });
    }
  }

  rebuildStructure() {
    this.clearGroup(this.floors, false); this.clearGroup(this.ceilings); this.clearGroup(this.wallsG);
    this.wallRecs = [];
    const d = this.store.data, H = d.meta.wallHeight;
    for (const room of d.rooms) {
      if (room.pts.length < 3) continue;
      const shape = new THREE.Shape(room.pts.map(p => new THREE.Vector2(p.x, -p.y)));
      const geo = new THREE.ShapeGeometry(shape); geo.rotateX(-Math.PI / 2);
      const m = new THREE.Mesh(geo, floorMaterial(room.floor)); m.receiveShadow = true; if (room.ground) m.position.y = -0.015;
      m.userData = { kind: 'room', id: room.id }; this.floors.add(m);
      if (room.ground) continue;
      const cm = new THREE.Mesh(geo.clone(), new THREE.MeshStandardMaterial({ color: '#f6f4ef', side: THREE.BackSide, roughness: 1 }));
      cm.position.y = H; cm.userData.ownMat = true; this.ceilings.add(cm);
    }
    const c = this.computeBounds(); this.bounds = c;
    for (const w of d.walls) {
      const L = dist(w.a, w.b); if (L < 0.05) continue;
      const fence = w.kind === 'fence', curved = !!w.bend;
      const mid = { x: (w.a.x + w.b.x) / 2, y: (w.a.y + w.b.y) / 2 };
      let nx = -(w.b.y - w.a.y) / L, ny = (w.b.x - w.a.x) / L;
      if (nx * (mid.x - c.cx) + ny * (mid.y - c.cz) < 0) { nx = -nx; ny = -ny; }
      if (fence) {
        const fg = buildFence(w); fg.userData = { kind: 'wall', id: w.id }; this.wallsG.add(fg);
        this.wallRecs.push({ id: w.id, grp: fg, mesh: fg, mat: null, opGroups: [], mid, n: { x: nx, y: ny }, opacity: 1, faded: false, fence: true }); continue;
      }
      const ops = curved ? [] : d.openings.filter(o => o.wallId === w.id);
      const tex = w.finish ? wallTexture(w.finish) : null;
      const mat = new THREE.MeshStandardMaterial({ color: tex ? '#ffffff' : w.color || '#f1ebe0', map: tex, roughness: 0.92, transparent: true });
      const mesh = new THREE.Mesh(curved ? curvedWallGeometry(w, w.h || H) : wallGeometry(w, ops, w.h || H), mat);
      mesh.castShadow = true; mesh.receiveShadow = true; mesh.userData = { kind: 'wall', id: w.id, ownMat: true };
      const grp = new THREE.Group();
      if (!curved) { grp.position.set(w.a.x, 0, w.a.y); grp.rotation.y = -Math.atan2(w.b.y - w.a.y, w.b.x - w.a.x); }
      grp.add(mesh);
      const opGroups = [];
      for (const o of ops) {
        const og = buildOpening(o, w.t); og.position.set(o.t * L, 0, 0); og.userData = { kind: 'opening', id: o.id };
        og.__cur = o.open || 0; if (og.setOpen) og.setOpen(og.__cur);
        grp.add(og); opGroups.push(og);
      }
      this.wallsG.add(grp);
      this.wallRecs.push({ id: w.id, grp, mesh, mat, opGroups, mid, a: w.a, b: w.b, n: { x: nx, y: ny }, opacity: 1, faded: false });
    }
    // sun & shadow frustum
    const r = c.r * 1.3;
    this.sun.position.set(c.cx + r * 0.55, r * 1.5, c.cz + r * 0.35); this.sun.target.position.set(c.cx, 0, c.cz);
    const sc = this.sun.shadow.camera; sc.left = -r; sc.right = r; sc.top = r; sc.bottom = -r; sc.near = 0.5; sc.far = r * 5; sc.updateProjectionMatrix();
    this.ceilings.visible = this.showCeiling; this.rebuildCollision(); this.lightT = 1;
  }

  syncItems() {
    const items = this.store.data.items, seen = new Set();
    for (const it of items) {
      seen.add(it.id);
      const sig = `${it.type}|${it.color}|${it.w}|${it.d}|${it.h}`;
      let rec = this.itemMap.get(it.id);
      if (!rec || rec.sig !== sig) {
        if (rec) { this.itemsG.remove(rec.group); this.disposeItem(rec.group); }
        rec = { group: buildItem(it), sig }; this.itemMap.set(it.id, rec); this.itemsG.add(rec.group); this.setupPower(rec, it);
      }
      this.applyPower(rec, it);
      rec.group.position.set(it.x, it.elev || 0, it.y);
      rec.group.rotation.order = 'YXZ';
      rec.group.rotation.set(it.tilt || 0, -it.rot, it.roll || 0);
      rec.group.scale.x = it.flip ? -1 : 1;
    }
    for (const [id, rec] of this.itemMap) if (!seen.has(id)) { this.itemsG.remove(rec.group); this.disposeItem(rec.group); this.itemMap.delete(id); }
  }
  disposeItem(g) { g.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) { o.material.map && o.material.map.dispose(); o.material.dispose(); } }); }

  updateSelection() {
    const s = this.store.sel; let obj = null;
    if (s) {
      if (s.kind === 'item') obj = this.itemMap.get(s.id)?.group;
      else if (s.kind === 'wall') obj = this.wallRecs.find(r => r.id === s.id)?.mesh;
      else if (s.kind === 'room') obj = this.floors.children.find(m => m.userData.id === s.id);
      else if (s.kind === 'opening') { for (const r of this.wallRecs) { const g = r.opGroups.find(o => o.userData.id === s.id); if (g) obj = g; } }
    }
    this.selHelper.visible = !!obj;
    if (obj) { this.selHelper.setFromObject(obj); }
    this.selObj = obj;
  }

  // ---------- camera ----------
  resetCamera() {
    this.exitWalk(); this.exitPlayer();
    const c = this.bounds = this.computeBounds();
    this.camera.fov = 45; this.camera.updateProjectionMatrix();
    this.controls.target.set(c.cx, 0.8, c.cz);
    const k = this.camera.aspect < 1 ? 1.9 : 1.45;
    this.camera.position.set(c.cx + c.r * 0.95 * k, c.r * 1.1 * k, c.cz + c.r * 1.3 * k);
    this.controls.update(); this.mode = 'orbit';
  }
  setView(v) {
    if (v === 'player' || v === 'walk') return this.player.on ? this.setFps(v === 'walk') : this.enterPlayer(v === 'walk');
    if (this.player.on) this.exitPlayer();
    if (this.walk.on) this.exitWalk();
    const c = this.bounds = this.computeBounds();
    this.camera.fov = 45; this.camera.updateProjectionMatrix();
    if (v === 'top') {
      this.controls.target.set(c.cx, 0, c.cz); this.camera.position.set(c.cx, c.r * 2.6, c.cz + 0.001);
    } else this.resetCamera();
    this.controls.update(); this.mode = v;
  }
  enterWalk() {
    if (this.walk.on) return;
    this.walk.saved = { pos: this.camera.position.clone(), target: this.controls.target.clone() };
    let start = { x: this.bounds.cx, y: this.bounds.cz };
    const rooms = [...this.store.data.rooms].sort((a, b) => polyArea(b.pts) - polyArea(a.pts));
    if (rooms.length) start = polyCentroid(rooms[0].pts);
    this.walk.on = true; this.controls.enabled = false;
    this.camera.fov = 70; this.camera.updateProjectionMatrix();
    this.camera.position.set(start.x, 1.6, start.y);
    this.walk.yaw = Math.PI * 0.75; this.walk.pitch = -0.05;
    this.camera.rotation.order = 'YXZ'; this.camera.rotation.set(this.walk.pitch, this.walk.yaw, 0);
    this.ceilings.visible = this.showCeiling; this.mode = 'walk'; this.lightT = 1;
    this.selHelper.visible = false;
    this.onWalkChange && this.onWalkChange(true, 'walk');
  }
  exitWalk() {
    if (!this.walk.on) return;
    this.walk.on = false; this.controls.enabled = true; this.walk.keys.clear();
    this.camera.fov = 45; this.camera.updateProjectionMatrix();
    this.camera.rotation.order = 'XYZ';
    if (this.walk.saved) { this.camera.position.copy(this.walk.saved.pos); this.controls.target.copy(this.walk.saved.target); }
    this.controls.update(); this.mode = 'orbit';
    this.updateSelection();
    this.onWalkChange && this.onWalkChange(false, 'walk');
  }
  setWallMode(m) { this.wallMode = m; }
  setCeiling(on) { this.showCeiling = on; this.ceilings.visible = on; }
  setShadows(on) { this.renderer.shadowMap.enabled = on; this.sun.castShadow = on; this.scene.traverse(o => { if (o.material) o.material.needsUpdate = true; }); }

  // keys are tracked by physical position (works on any keyboard layout, and Shift never "sticks" a letter)
  keyName(e) { return e.code.startsWith('Key') ? e.code.slice(3).toLowerCase() : e.code.startsWith('Arrow') ? e.code.toLowerCase() : e.code.startsWith('Shift') ? 'shift' : e.key.toLowerCase(); }
  keyDown(e) { this.walk.keys.add(this.keyName(e)); }
  keyUp(e) { const n = this.keyName(e); this.walk.keys.delete(n); this.camKeys.delete(n); }
  /** On-screen camera pad (hold a button): rotate up / down / left / right, and move forward / back / left / right / up / down. */
  buildCamPad() {
    const pad = this.camPad = document.createElement('div'); pad.className = 'campad'; pad.setAttribute('aria-label', 'Camera controls');
    const cluster = (title, cells) => '<div class="cp-group"><div class="cp-grid">' + cells.map(c => c ? '<button type="button" data-k="' + c[0] + '" title="' + c[2] + '">' + c[1] + '</button>' : '<i></i>').join('') + '</div></div>';
    pad.innerHTML = cluster('', [['pageup', '⤒', 'Up (Page Up)'], ['w', '▲', 'Forward (W)'], ['pagedown', '⤓', 'Down (Page Down)'], ['a', '◀', 'Left (A)'], null, ['d', '▶', 'Right (D)'], null, ['s', '▼', 'Backward (S)'], null]);
    const press = (b, on) => { this.fly = null; on ? this.camBtn.add(b.dataset.k) : this.camBtn.delete(b.dataset.k); b.classList.toggle('on', on); };
    pad.addEventListener('pointerdown', e => { const b = e.target.closest('button'); if (!b) return; e.preventDefault(); e.stopPropagation(); b.setPointerCapture(e.pointerId); press(b, true); });
    for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) pad.addEventListener(ev, e => { const b = e.target.closest('button'); if (b) press(b, false); });
    pad.addEventListener('pointerdown', e => e.stopPropagation());
    this.host.appendChild(pad);
    const el = this.renderer.domElement;
    el.addEventListener('pointerenter', () => { this.hover = true; }); el.addEventListener('pointerleave', () => { this.hover = false; });
  }
  updateCamKeys(dt) {
    const k = this.camKeys, b = this.camBtn;
    if (!k.size && !b.size) { if (this._camMoved) { this._camMoved = false; this.recenterPivot(); } return; }
    this._camMoved = true;
    const has = n => k.has(n) || b.has(n), fast = k.has('shift') ? 2.2 : 1, cam = this.camera, tgt = this.controls.target;
    const turn = (has('arrowright') ? 1 : 0) - (has('arrowleft') ? 1 : 0), tilt = (has('arrowdown') ? 1 : 0) - (has('arrowup') ? 1 : 0);
    if (turn || tilt) {                                              // orbit around the point you are looking at
      const off = cam.position.clone().sub(tgt), sph = new THREE.Spherical().setFromVector3(off);
      sph.theta += turn * 1.5 * dt * fast; sph.phi = Math.max(0.04, Math.min(this.controls.maxPolarAngle, sph.phi + tilt * 1.1 * dt * fast));
      off.setFromSpherical(sph); cam.position.copy(tgt).add(off);
    }
    const fwd = (has('w') ? 1 : 0) - (has('s') ? 1 : 0), side = (has('d') ? 1 : 0) - (has('a') ? 1 : 0), rise = (has('pageup') ? 1 : 0) - (has('pagedown') ? 1 : 0);
    if (fwd || side || rise) {                                       // travel: the camera and its target move together
      const dir = tgt.clone().sub(cam.position); dir.y = 0;
      if (dir.lengthSq() < 1e-10) dir.set(0, 0, -1).applyQuaternion(cam.quaternion).setY(0);
      dir.normalize(); const right = new THREE.Vector3(-dir.z, 0, dir.x);
      const spd = Math.max(1.5, Math.min(12, cam.position.distanceTo(tgt) * 0.6)) * fast * dt;
      const mv = dir.multiplyScalar(fwd * spd).addScaledVector(right, side * spd); mv.y += rise * spd;
      if (cam.position.y + mv.y < 0.2) mv.y = 0.2 - cam.position.y; if (tgt.y + mv.y < 0) mv.y = -tgt.y;
      cam.position.add(mv); tgt.add(mv);
    }
  }
  /** Make the point in the middle of the screen the pivot for rotating: the view does not change, but dragging
   *  now always turns the scene around whatever you see at the centre (after moving, panning or zooming). */
  recenterPivot() {
    if (this.walk.on || this.player.on || this.fly) return;
    this.ray.setFromCamera(new THREE.Vector2(0, 0), this.camera);
    const objs = [...this.itemsG.children, ...this.floors.children];
    for (const r of this.wallRecs) if (!r.faded && r.grp.visible) objs.push(r.grp);
    const hit = this.ray.intersectObjects(objs, true)[0];
    let p = hit ? hit.point : null;
    if (!p) { p = new THREE.Vector3(); if (!this.ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.4), p)) return; }
    const d = p.distanceTo(this.camera.position);
    if (d < 0.9 || d > 100) return;
    this.controls.target.copy(p);
  }
  /** Fly the orbit camera smoothly to a close-up of one piece of furniture. */
  focusItem(id) {
    const rec = this.itemMap.get(id); if (!rec || this.walk.on || this.player.on) return;
    const box = new THREE.Box3().setFromObject(rec.group), c = box.getCenter(new THREE.Vector3()), size = box.getSize(new THREE.Vector3());
    const dir = this.camera.position.clone().sub(c); if (dir.lengthSq() < 1e-4) dir.set(1, 0.6, 1);
    dir.y = Math.max(dir.y, dir.length() * 0.3); dir.normalize();
    const dist = Math.max(1.1, Math.min(14, (size.length() / 2) / Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2)) * 1.3));
    this.fly = { t: 0, dur: 0.75, fromT: this.controls.target.clone(), toT: c, fromP: this.camera.position.clone(), toP: c.clone().addScaledVector(dir, dist) };
  }

  // ---------- picking & dragging ----------
  ndc(e) {
    const r = this.renderer.domElement.getBoundingClientRect();
    return new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
  }
  pick(e) {
    this.ray.setFromCamera(this.ndc(e), this.camera);
    const objs = [...this.itemsG.children, ...this.floors.children];
    for (const r of this.wallRecs) if (!r.faded && r.grp.visible) objs.push(r.grp);
    const hits = this.ray.intersectObjects(objs, true);
    for (const h of hits) {
      let o = h.object; while (o && !o.userData.kind) o = o.parent;
      if (o) return { kind: o.userData.kind, id: o.userData.id, point: h.point };
    }
    return null;
  }
  floorPoint(e) {
    this.ray.setFromCamera(this.ndc(e), this.camera);
    const p = new THREE.Vector3();
    return this.ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), p) ? p : null;
  }
  bindPointer() {
    const el = this.renderer.domElement;
    this.ptrs = new Map(); this.lastTap = { t: 0, x: 0, y: 0 };
    this.zoomPlayer = k => { const p = this.player; if (p.fps) p.fov = Math.max(22, Math.min(95, p.fov * k)); else p.dist = Math.max(1.4, Math.min(16, p.dist * k)); };
    el.addEventListener('wheel', () => { this.fly = null; clearTimeout(this._wt); this._wt = setTimeout(() => this.recenterPivot(), 160); }, { passive: true });
    el.addEventListener('wheel', e => { if (this.player.on) { e.preventDefault(); this.zoomPlayer(Math.exp(e.deltaY * 0.001)); } }, { passive: false });
    el.addEventListener('dblclick', e => {                          // double-click a piece of furniture: fly in for a close look
      if (this.walk.on || this.player.on || this.store.preview) return;
      const hit = this.pick(e); if (hit && hit.kind === 'item') this.focusItem(hit.id);
    });
    el.addEventListener('pointerdown', e => {
      this.fly = null;                                               // grabbing the view cancels a camera flight
      if (!this.walk.on && !this.player.on) this.recenterPivot();    // rotate around what is in the middle of the screen
      if (e.button !== 0) return;
      this.down = { x: e.clientX, y: e.clientY };
      this.ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (this.walk.on || this.player.on) { this.look = { x: e.clientX, y: e.clientY }; el.setPointerCapture(e.pointerId); return; }
      if (this.store.preview) return;
      const hit = this.pick(e);
      if (hit && hit.kind === 'item') {
        this.store.select('item', hit.id);
        const it = this.store.get('item', hit.id), p = this.floorPoint(e);
        this.drag = { id: hit.id, off: p ? { x: it.x - p.x, y: it.y - p.z } : { x: 0, y: 0 }, moved: false };
        this.controls.enabled = false; el.setPointerCapture(e.pointerId);
      }
    });
    el.addEventListener('pointermove', e => {
      if (this.ptrs.has(e.pointerId)) this.ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (this.player.on && this.ptrs.size >= 2) {
        const [a, b] = [...this.ptrs.values()], dd = Math.hypot(a.x - b.x, a.y - b.y);
        if (this.pinch) this.zoomPlayer(this.pinch / dd); this.pinch = dd; this.look = null; return;
      }
      if (this.look && this.player.on) {
        const p = this.player; p.yaw -= (e.clientX - this.look.x) * 0.005;
        if (p.fps) p.lp = Math.max(-1.3, Math.min(1.3, p.lp - (e.clientY - this.look.y) * 0.004)); else p.pitch = Math.max(0.05, Math.min(1.35, p.pitch + (e.clientY - this.look.y) * 0.004));
        this.look = { x: e.clientX, y: e.clientY }; return;
      }
      if (this.look) {
        this.walk.yaw -= (e.clientX - this.look.x) * 0.004;
        this.walk.pitch = Math.max(-1.2, Math.min(1.2, this.walk.pitch - (e.clientY - this.look.y) * 0.004));
        this.look = { x: e.clientX, y: e.clientY };
        this.camera.rotation.set(this.walk.pitch, this.walk.yaw, 0); return;
      }
      if (!this.drag) return;
      const it = this.store.get('item', this.drag.id), p = this.floorPoint(e); if (!it || !p) return;
      if (!this.drag.moved) { this.store.checkpoint(); this.drag.moved = true; }
      if (e.shiftKey) { it.x = p.x + this.drag.off.x; it.y = p.z + this.drag.off.y; this.store.snapAssist(it); }
      else { it.x = Math.round((p.x + this.drag.off.x) * 20) / 20; it.y = Math.round((p.z + this.drag.off.y) * 20) / 20; this.store.snapItem(it); } this.store.autoElev(it); this.store.changed();
    });
    const up = e => {
      this.ptrs.delete(e.pointerId); if (this.ptrs.size < 2) this.pinch = 0;
      if (this.look) {
        this.look = null;
        if (this.down && Math.hypot(e.clientX - this.down.x, e.clientY - this.down.y) < 5) this.interact(this.pick(e));
        return;
      }
      if (this.drag) { this.drag = null; this.controls.enabled = !this.walk.on; return; }
      if (this.walk.on || !this.down || e.button !== 0) return;
      if (Math.hypot(e.clientX - this.down.x, e.clientY - this.down.y) < 5) {
        const hit = this.pick(e);
        if (this.store.preview) { this.interact(hit); return; }
        const now = performance.now(), L = this.lastTap;
        if (now - L.t < 380 && Math.hypot(e.clientX - L.x, e.clientY - L.y) < 24 && hit && (hit.kind === 'opening' || (hit.kind === 'item' && powerKind((this.store.get('item', hit.id) || {}).type)))) { this.lastTap = { t: 0, x: 0, y: 0 }; this.interact(hit); return; }
        this.lastTap = { t: now, x: e.clientX, y: e.clientY };
        hit ? this.store.select(hit.kind, hit.id) : this.store.select(null);
      }
    };
    el.addEventListener('pointerup', up);

    el.addEventListener('pointercancel', e => { this.ptrs.delete(e.pointerId); this.look = null; this.drag = null; this.controls.enabled = !this.walk.on; });
  }

  // ---------- render loop ----------
  updateWalls(dt) {
    const mode = this.walk.on ? 'full' : this.wallMode, cam = this.camera.position, c = this.bounds;
    const elev = Math.atan2(cam.y, Math.hypot(cam.x - c.cx, cam.z - c.cz) + 1e-6);
    for (const r of this.wallRecs) {
      if (r.fence) { r.grp.visible = mode !== 'hidden' || true; continue; }
      let target = 1;
      if (mode === 'hidden') target = 0;
      else if (mode === 'transparent') target = 0.18;
      else if (mode === 'auto' && this.player.on) { target = !this.player.fps && this.wallBlocks(r) ? 0.1 : 1; }
      else if (mode === 'auto' && elev < 1.2) {
        if ((cam.x - r.mid.x) * r.n.x + (cam.z - r.mid.y) * r.n.y > 0) target = 0.1;
      }
      r.opacity += (target - r.opacity) * Math.min(1, dt * 10);
      if (Math.abs(target - r.opacity) < 0.01) r.opacity = target;
      const solid = r.opacity > 0.98;
      r.mat.opacity = r.opacity;
      if (r.mat.depthWrite !== r.opacity > 0.5) { r.mat.depthWrite = r.opacity > 0.5; r.mat.needsUpdate = true; }
      r.faded = target < 0.5;
      r.grp.visible = r.opacity > 0.02;
      for (const og of r.opGroups) og.visible = solid || r.opacity > 0.5;
      r.mesh.castShadow = target > 0.5;
    }
  }
  updateWalk(dt) {
    const w = this.walk, k = w.keys; if (!k.size && !this.joy.x && !this.joy.y) return;
    const sp = (k.has('shift') ? 4 : 1.8) * dt;
    const fx = -Math.sin(w.yaw), fz = -Math.cos(w.yaw), rx = Math.cos(w.yaw), rz = -Math.sin(w.yaw);
    let mx = 0, mz = 0;
    if (k.has('w') || k.has('arrowup')) { mx += fx; mz += fz; }
    if (k.has('s') || k.has('arrowdown')) { mx -= fx; mz -= fz; }
    if (k.has('d')) { mx += rx; mz += rz; }
    if (k.has('a')) { mx -= rx; mz -= rz; }
    if (k.has('arrowleft')) w.yaw += dt * 1.6;
    if (k.has('arrowright')) w.yaw -= dt * 1.6;
    mx += this.joy.x * rx + this.joy.y * fx; mz += this.joy.x * rz + this.joy.y * fz;
    const q = this.collide(this.camera.position.x + mx * sp, this.camera.position.z + mz * sp, 0.2); this.camera.position.x = q.x; this.camera.position.z = q.z;
    this.camera.rotation.set(w.pitch, w.yaw, 0);
  }
  /** Ease every door / window toward its open (1) or closed (0) state. */
  animateOpenings(dt) {
    for (const r of this.wallRecs) for (const og of r.opGroups) {
      if (!og.setOpen) continue;
      const o = this.store.get('opening', og.userData.id), tgt = o ? o.open || 0 : 0;
      if (Math.abs(og.__cur - tgt) > 0.001) { og.__cur += (tgt - og.__cur) * Math.min(1, dt * 7); if (Math.abs(og.__cur - tgt) < 0.004) og.__cur = tgt; og.setOpen(og.__cur); }
    }
  }
  loop() {
    requestAnimationFrame(() => this.loop());
    if (!this.active || !this.host.clientWidth) return;
    const dt = Math.min(this.clock.getDelta(), 0.1);
    if (this.walk.on) this.updateWalk(dt); else if (this.player.on) this.updatePlayer(dt);
    else {
      const f = this.fly;
      if (f) {                                                       // eased camera flight to the focused item
        f.t = Math.min(1, f.t + dt / f.dur); const k = 1 - Math.pow(1 - f.t, 3);
        this.controls.target.lerpVectors(f.fromT, f.toT, k); this.camera.position.lerpVectors(f.fromP, f.toP, k);
        if (f.t >= 1) this.fly = null;
      }
      this.updateCamKeys(dt);
      this.controls.update();
    }
    if (this.camPad) { const show = !this.walk.on && !this.player.on; if (this.camPad.hidden === show) this.camPad.hidden = !show; }
    this.updateWalls(dt); this.animateOpenings(dt); this.updatePower(dt);
    if (this.selHelper.visible && this.selObj) this.selHelper.setFromObject(this.selObj);
    this.renderer.render(this.scene, this.camera);
  }
  screenshot() {
    const h = this.selHelper.visible; this.selHelper.visible = false;
    this.renderer.render(this.scene, this.camera);
    const url = this.renderer.domElement.toDataURL('image/png');
    this.selHelper.visible = h; return url;
  }
}

installPlayer(View3D);
