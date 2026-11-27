// Third-person "Minecraft style" player, walk / player collision, interaction (doors, lights, fans),
// night lighting and the outside ground. Installed onto View3D so view3d.js stays readable.
import * as THREE from 'three';
import { wallPath, dist } from './store.js';
import { getDef } from './catalog.js';
import { floorMaterial } from './materials.js';
import { powerKind, isOn } from './power.js';

const REACH = 4.5;

export function installPlayer(V) {
  const P = V.prototype;

  P.initPlayer = function () {
    this.player = { on: false, fps: false, x: 0, z: 0, y: 0, vy: 0, face: 0, yaw: 0, pitch: 0.42, lp: 0, fov: 75, dist: 4.8, walkT: 0, amp: 0, mesh: null, saved: null };
    this.joy = { x: 0, y: 0 }; this.run = false; this.col = []; this.night = false; this.lightT = 1; this._outside = null;
    this.pool = [];
    for (let i = 0; i < 6; i++) { const l = new THREE.PointLight(0xffe2b0, 0, 9, 2); l.position.set(0, -50, 0); this.scene.add(l); this.pool.push(l); }
  };

  // ---------------- outside ground ----------------
  P.setOutside = function (id) {
    id = id || 'grass'; if (id === this._outside) return; this._outside = id;
    if (this.groundMesh) { this.scene.remove(this.groundMesh); this.groundMesh.geometry.dispose(); }
    const R = 300, sh = new THREE.Shape([new THREE.Vector2(-R, -R), new THREE.Vector2(R, -R), new THREE.Vector2(R, R), new THREE.Vector2(-R, R)]);
    const geo = new THREE.ShapeGeometry(sh); geo.rotateX(-Math.PI / 2);
    const mat = id === 'plain' ? new THREE.MeshStandardMaterial({ color: '#c9d1d8', roughness: 1 }) : floorMaterial(id);
    const m = new THREE.Mesh(geo, mat); m.position.y = -0.05; m.receiveShadow = true; this.scene.add(m); this.groundMesh = m;
    if (this.grid) this.grid.visible = id === 'plain';
    if (this.scene.background) this.scene.background = new THREE.Color(this.night ? '#0d1424' : '#cfe3f3');
  };
  P.setNight = function (on) {
    this.night = !!on;
    this.scene.background = new THREE.Color(on ? '#0d1424' : '#cfe3f3');
    this.hemi.intensity = on ? 0.22 : 1.05; this.sun.intensity = on ? 0.07 : 1.9;
    this.renderer.toneMappingExposure = on ? 1.25 : 1.05; this.lightT = 1;
  };

  // ---------------- power (lights glow / fans spin) ----------------
  P.setupPower = function (rec, it) {
    rec.kind = powerKind(it.type); rec.glow = []; rec.spin = null; rec.v = 0; rec.fixture = null;
    if (!rec.kind) return;
    rec.group.traverse(o => {
      if (o.material && o.material.emissiveIntensity > 0 && !Array.isArray(o.material)) { o.material = o.material.clone(); rec.glow.push({ mat: o.material, base: o.material.emissiveIntensity }); }
      if (o.userData && o.userData.spin) rec.spin = o.userData.spin;
    });
  };
  P.applyPower = function (rec, it) {
    if (!rec.kind) return; const on = isOn(it);
    if (rec.on !== on) { rec.on = on; this.lightT = 1; }
    for (const g of rec.glow) g.mat.emissiveIntensity = on ? g.base : 0;
    if (rec.kind === 'fan' && rec.spin == null) rec.v = on ? 1 : 0;
  };
  P.updatePower = function (dt) {
    for (const rec of this.itemMap.values()) {
      if (!rec.spin) continue;
      rec.v += ((rec.on !== false ? 1 : 0) - rec.v) * Math.min(1, dt * 1.6);
      if (rec.v > 0.003) rec.spin.obj.rotation[rec.spin.axis] += rec.v * rec.spin.speed * dt;
    }
    this.lightT += dt;
    if (this.lightT > 0.3) { this.lightT = 0; this.updateLightPool(); }
  };
  /** Six real point lights are handed to the switched-on lights nearest to the viewer. */
  P.updateLightPool = function () {
    const f = this.focus(), list = [], box = new THREE.Box3(), c = new THREE.Vector3();
    for (const rec of this.itemMap.values()) {
      if (rec.kind !== 'light' || rec.on === false) continue;
      box.setFromObject(rec.group); box.getCenter(c);
      list.push({ x: c.x, y: c.y, z: c.z, d: Math.hypot(c.x - f.x, c.z - f.z) });
    }
    list.sort((a, b) => a.d - b.d);
    this.pool.forEach((l, i) => {
      const s = list[i]; if (!s) { l.intensity = 0; return; }
      l.position.set(s.x, Math.min(s.y, this.store.data.meta.wallHeight - 0.15), s.z); l.intensity = this.night ? 16 : 1.6;
    });
  };

  // ---------------- collision ----------------
  P.rebuildCollision = function () {
    this.col = []; const d = this.store.data;
    for (const w of d.walls) {
      const half = (w.t || 0.1) / 2, path = wallPath(w), L = dist(w.a, w.b);
      const ops = w.bend || w.kind === 'fence' ? null : d.openings.filter(o => o.wallId === w.id).map(o => ({ id: o.id, c: o.t * L, hw: o.w / 2 - 0.02, door: o.kind === 'door' }));
      for (let i = 1; i < path.length; i++) this.col.push({ a: path[i - 1], b: path[i], half, L, ops: i === 1 ? ops : null });
    }
  };
  P.collide = function (x, z, r) {
    const st = this.store; let ok = false;
    for (let it = 0; it < 6; it++) {
      let pushed = false;
      for (const s of this.col) {
        const dx = s.b.x - s.a.x, dz = s.b.y - s.a.y, L2 = dx * dx + dz * dz; if (L2 < 1e-9) continue;
        const t = Math.max(0, Math.min(1, ((x - s.a.x) * dx + (z - s.a.y) * dz) / L2)), px = s.a.x + dx * t, pz = s.a.y + dz * t;
        let ex = x - px, ez = z - pz; const d = Math.hypot(ex, ez), R = s.half + r;
        if (d >= R - 1e-4) continue;
        if (s.ops) { let pass = false; for (const o of s.ops) if (o.door && Math.abs(t * s.L - o.c) < o.hw) { const od = st.get('opening', o.id); if (od && (od.open || 0) > 0.5) pass = true; } if (pass) continue; }
        const Ls = Math.sqrt(L2);
        if (d < 1e-6) { ex = -dz / Ls; ez = dx / Ls; } else { ex /= d; ez /= d; }
        x = px + ex * R; z = pz + ez * R; pushed = true;
      }
      for (const m of st.data.items) {
        const def = getDef(m.type); if (!def || def.ceiling || (m.elev || 0) > 0.35 || m.h < 0.4 || m.tilt || m.roll) continue;
        const c = Math.cos(m.rot), s2 = Math.sin(m.rot), dx = x - m.x, dz = z - m.y;
        if (Math.abs(dx) > m.w + m.d + 1 || Math.abs(dz) > m.w + m.d + 1) continue;
        const lx = dx * c + dz * s2, lz = -dx * s2 + dz * c, hw = m.w / 2, hd = m.d / 2;
        const cx = Math.max(-hw, Math.min(hw, lx)), cz = Math.max(-hd, Math.min(hd, lz));
        let ex = lx - cx, ez = lz - cz; const d = Math.hypot(ex, ez); if (d >= r - 1e-4) continue;
        let nx, nz;
        if (d < 1e-6) { if (hw - Math.abs(lx) < hd - Math.abs(lz)) { nx = Math.sign(lx || 1) * (hw + r); nz = lz; } else { nx = lx; nz = Math.sign(lz || 1) * (hd + r); } }
        else { nx = cx + (ex / d) * r; nz = cz + (ez / d) * r; }
        x = m.x + nx * c - nz * s2; z = m.y + nx * s2 + nz * c; pushed = true;
      }
      if (!pushed) { ok = true; break; }
    }
    return { x, z, ok };       // ok: nothing is overlapping any more
  };
  /** Move the player by (dx, dz) in small steps; slide along walls and furniture, never get wedged in a corner. */
  P.stepMove = function (dx, dz) {
    const p = this.player, r = 0.18, n = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.05)), sx = dx / n, sz = dz / n;
    for (let i = 0; i < n; i++) {
      let q = this.collide(p.x + sx, p.z + sz, r);
      if (!q.ok) {                                         // squeezed into a corner: try each axis on its own, else stay put
        const qx = this.collide(p.x + sx, p.z, r);
        if (qx.ok) q = qx; else { const qz = this.collide(p.x, p.z + sz, r); q = qz.ok ? qz : { x: p.x, z: p.z }; }
      }
      p.x = q.x; p.z = q.z;
    }
  };

  // ---------------- interaction ----------------
  P.focus = function () { return this.player.on ? { x: this.player.x, z: this.player.z } : { x: this.camera.position.x, z: this.camera.position.z }; };
  P.say = function (m) { this.onToast && this.onToast(m); };
  P.interact = function (h) {
    if (!h) return false;
    if ((this.walk.on || this.player.on) && h.point) {
      const f = this.focus(); if (Math.hypot(h.point.x - f.x, h.point.z - f.z) > REACH) { this.say('Too far – walk closer first'); return false; }
    }
    const msg = this.store.interact(h.kind, h.id); if (msg) this.say(msg); return !!msg;
  };
  /** E key / Use button: the nearest door, window, light or fan within arm's reach. */
  P.actNearest = function () {
    const f = this.focus(), d = this.store.data; let best = null, bd = 2.6;
    for (const o of d.openings) {
      const w = d.walls.find(q => q.id === o.wallId); if (!w) continue;
      const dd = Math.hypot(w.a.x + (w.b.x - w.a.x) * o.t - f.x, w.a.y + (w.b.y - w.a.y) * o.t - f.z); if (dd < bd) { bd = dd; best = { kind: 'opening', id: o.id }; }
    }
    for (const it of d.items) if (powerKind(it.type)) { const dd = Math.hypot(it.x - f.x, it.y - f.z); if (dd < bd) { bd = dd; best = { kind: 'item', id: it.id }; } }
    if (!best) return this.say('Nothing to use nearby');
    this.say(this.store.interact(best.kind, best.id));
  };
  P.jump = function () {};     // no jumping

  // ---------------- the player ----------------
  P.buildPlayer = function () {
    const g = new THREE.Group(), skin = '#e3b08a', shirt = '#2e9ab8', pants = '#3a3f92', hair = '#4b2f1c';
    const bx = (w, h, d, c, x, y, z, par) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshStandardMaterial({ color: c, roughness: 0.85 })); m.position.set(x, y, z); m.castShadow = true; (par || g).add(m); return m; };
    const limb = (x, y, c1, c2, h1) => { const p = new THREE.Group(); p.position.set(x, y, 0); g.add(p); bx(0.2, 0.6, 0.2, c1, 0, -0.3, 0, p); if (c2) bx(0.2, h1, 0.2, c2, 0, -0.5, 0, p); return p; };
    this.legL = limb(-0.1, 0.6, pants); this.legR = limb(0.1, 0.6, pants);
    this.armL = limb(-0.3, 1.2, shirt, skin, 0.2); this.armR = limb(0.3, 1.2, shirt, skin, 0.2);
    bx(0.4, 0.6, 0.2, shirt, 0, 0.9, 0);
    bx(0.4, 0.4, 0.4, skin, 0, 1.4, 0); bx(0.42, 0.14, 0.42, hair, 0, 1.55, -0.01); bx(0.42, 0.34, 0.08, hair, 0, 1.4, -0.17);
    bx(0.07, 0.07, 0.02, '#fff', -0.1, 1.42, 0.205); bx(0.07, 0.07, 0.02, '#fff', 0.1, 1.42, 0.205);
    bx(0.04, 0.05, 0.02, '#35508a', -0.1, 1.42, 0.214); bx(0.04, 0.05, 0.02, '#35508a', 0.1, 1.42, 0.214);
    bx(0.12, 0.03, 0.02, '#a0604a', 0, 1.3, 0.205);
    g.scale.setScalar(0.72); g.visible = false; return g;
  };
  P.enterPlayer = function (fps) {
    if (this.player.on) return;
    this.exitWalk(); const p = this.player;
    p.saved = { pos: this.camera.position.clone(), target: this.controls.target.clone() };
    if (!p.mesh) { p.mesh = this.buildPlayer(); this.scene.add(p.mesh); }
    this.spawnPlayer();
    p.on = true; p.fps = !!fps; p.mesh.visible = !p.fps; this.controls.enabled = false; this.selHelper.visible = false;
    p.lp = 0; this.mode = p.fps ? 'walk' : 'player'; this.lightT = 1;
    this.updatePlayer(0.016); this.onWalkChange && this.onWalkChange(true, p.fps ? 'walk' : 'player');
  };
  /** Switch between first-person (FPS) and third-person (TPS) without moving. */
  P.setFps = function (on) {
    const p = this.player; if (!p.on) return; p.fps = !!on; p.mesh.visible = !p.fps; p.lp = 0;
    this.mode = p.fps ? 'walk' : 'player'; this.onWalkChange && this.onWalkChange(true, p.fps ? 'walk' : 'player');
  };
  P.toggleFps = function () { this.setFps(!this.player.fps); this.say(this.player.fps ? 'First-person view' : 'Third-person view'); };
  P.exitPlayer = function () {
    const p = this.player; if (!p.on) return;
    p.on = false; p.mesh.visible = false; this.controls.enabled = true; this.walk.keys.clear(); this.joy.x = this.joy.y = 0;
    this.camera.fov = 45; this.camera.updateProjectionMatrix();
    if (p.saved) { this.camera.position.copy(p.saved.pos); this.controls.target.copy(p.saved.target); }
    this.controls.update(); this.mode = 'orbit'; this.updateSelection(); this.onWalkChange && this.onWalkChange(false, 'player');
  };
  /** Start just outside the front door (looking in), or in the biggest room when there is no door. */
  P.spawnPlayer = function () {
    const p = this.player, d = this.store.data, c = this.bounds;
    const doors = d.openings.filter(o => o.kind === 'door'), door = doors.find(o => o.variant === 'main') || doors[0];
    const w = door && d.walls.find(q => q.id === door.wallId);
    if (w) {
      const L = dist(w.a, w.b), x = w.a.x + (w.b.x - w.a.x) * door.t, y = w.a.y + (w.b.y - w.a.y) * door.t;
      let nx = -(w.b.y - w.a.y) / L, ny = (w.b.x - w.a.x) / L; if (nx * (x - c.cx) + ny * (y - c.cz) < 0) { nx = -nx; ny = -ny; }
      p.x = x + nx * 1.5; p.z = y + ny * 1.5; p.face = p.yaw = Math.atan2(-nx, -ny);
    } else {
      const rooms = d.rooms.filter(r => !r.ground).sort((a, b) => b.pts.length - a.pts.length);
      p.x = c.cx; p.z = c.cz; p.face = p.yaw = Math.PI;
    }
    p.y = 0; p.vy = 0; p.pitch = 0.42;
    const q = this.collide(p.x, p.z, 0.18); p.x = q.x; p.z = q.z;
  };
  P.updatePlayer = function (dt) {
    const p = this.player, k = this.walk.keys, clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
    // keyboard: ← → turn, R / F look up / down (dragging the mouse does the same)
    const turn = (k.has('arrowleft') ? 1 : 0) - (k.has('arrowright') ? 1 : 0); if (turn) p.yaw += turn * 1.9 * dt;
    const look = (k.has('r') ? 1 : 0) - (k.has('f') ? 1 : 0);
    if (look) { if (p.fps) p.lp = clamp(p.lp + look * 1.2 * dt, -1.3, 1.3); else p.pitch = clamp(p.pitch - look * 1.2 * dt, 0.05, 1.35); }
    // keyboard: W / S or ↑ ↓ walk, A / D sidestep, Shift runs
    let ix = 0, iy = 0;
    if (k.has('w') || k.has('arrowup')) iy += 1; if (k.has('s') || k.has('arrowdown')) iy -= 1;
    if (k.has('d')) ix += 1; if (k.has('a')) ix -= 1;
    ix += this.joy.x; iy += this.joy.y; const m = Math.hypot(ix, iy); if (m > 1) { ix /= m; iy /= m; }
    const fx = Math.sin(p.yaw), fz = Math.cos(p.yaw), rx = -fz, rz = fx, mag = Math.min(1, Math.hypot(ix, iy));
    let tvx = 0, tvz = 0;
    if (mag > 0.05) {
      const top = (k.has('shift') || this.run ? 4.2 : 2.3) * mag, mx = fx * iy + rx * ix, mz = fz * iy + rz * ix, ml = Math.hypot(mx, mz) || 1;
      tvx = (mx / ml) * top; tvz = (mz / ml) * top;
    }
    const ease = Math.min(1, dt * (mag > 0.05 ? 9 : 13));          // smooth speed up / slow down
    p.vx = (p.vx || 0) + (tvx - (p.vx || 0)) * ease; p.vz = (p.vz || 0) + (tvz - (p.vz || 0)) * ease;
    const sp = Math.hypot(p.vx, p.vz);
    if (sp > 0.02) this.stepMove(p.vx * dt, p.vz * dt); else { p.vx = p.vz = 0; }
    if (sp > 0.25) {
      const tgt = Math.atan2(p.vx, p.vz); let df = tgt - p.face; df = Math.atan2(Math.sin(df), Math.cos(df)); p.face += df * Math.min(1, dt * 12);
      p.walkT += dt * sp * 3.4; p.amp += (Math.min(1, sp / 2.3) - p.amp) * Math.min(1, dt * 10);
    } else p.amp += (0 - p.amp) * Math.min(1, dt * 10);
    p.y = 0; p.vy = 0;
    const sw = Math.sin(p.walkT) * 0.9 * p.amp;
    if (p.mesh) {
      p.mesh.position.set(p.x, p.y, p.z); p.mesh.rotation.y = p.face;
      this.legL.rotation.x = sw; this.legR.rotation.x = -sw; this.armL.rotation.x = -sw; this.armR.rotation.x = sw;
    }
    const fv = p.fps ? p.fov : 60; if (Math.abs(this.camera.fov - fv) > 0.01) { this.camera.fov = fv; this.camera.updateProjectionMatrix(); }
    if (p.fps) {
      const ex = p.x, ey = p.y + 1.55, ez = p.z, cl = Math.cos(p.lp);
      this.camera.position.set(ex, ey, ez); this.camera.lookAt(ex + Math.sin(p.yaw) * cl, ey + Math.sin(p.lp), ez + Math.cos(p.yaw) * cl);
      return;
    }
    const cp = Math.cos(p.pitch), sp2 = Math.sin(p.pitch), hx = p.x, hy = p.y + 1.15, hz = p.z;
    this.camera.position.set(hx - Math.sin(p.yaw) * cp * p.dist, Math.max(0.35, hy + sp2 * p.dist), hz - Math.cos(p.yaw) * cp * p.dist);
    this.camera.lookAt(hx, hy, hz);
  };
  /** Does this wall stand between the (behind-the-player) camera and the player? Then fade it. */
  P.wallBlocks = function (r) {
    if (!r.a) return false;
    const c = this.camera.position, p = this.player, cx = c.x, cz = c.z, px = p.x, pz = p.z, a = r.a, b = r.b;
    const cr = (ax, ay, bx, by, qx, qy) => (bx - ax) * (qy - ay) - (by - ay) * (qx - ax);
    const d1 = cr(cx, cz, px, pz, a.x, a.y), d2 = cr(cx, cz, px, pz, b.x, b.y), d3 = cr(a.x, a.y, b.x, b.y, cx, cz), d4 = cr(a.x, a.y, b.x, b.y, px, pz);
    if (d1 * d2 < 0 && d3 * d4 < 0) return true;
    const dx = b.x - a.x, dz = b.y - a.y, L2 = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((cx - a.x) * dx + (cz - a.y) * dz) / L2));
    return Math.hypot(cx - (a.x + dx * t), cz - (a.y + dz * t)) < 0.7;
  };
}
