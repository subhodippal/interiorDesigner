// Batch 6: indoor games, consoles, plain sofas, showcases, bookshelves, sports, dining sets, window dressings, racks.
import * as THREE from 'three';
import { put, box, rbox, cyl, sph, legs, GLASS, registerDefs, CATS } from './catalog.js';
import { mix } from './materials.js';
import { hc, CH, GOLD, EM } from './furniture2.js';
import './furniture5.js';

const D = (id, name, cat, w, d, h, color, build, x = {}) => ({ id, name, cat, w, d, h, color, build, ...x });
const CM = { metalness: 0.85, roughness: 0.25 };
const BR = { metalness: 0.8, roughness: 0.3 };
const T = { tabletop: true };
const W = (e, x = {}) => ({ elev: e, ...x });
const torus = (g, R, r, c, x, y, z, arc = Math.PI * 2, o = {}) => put(g, new THREE.TorusGeometry(R, r, 8, 24, arc), c, x, y, z, o);
const BOOKC = ['#b5523d', '#3b5a7a', '#e8c35a', '#4f7a4a', '#7a4a8a', '#d6d2c8', '#2f2f33', '#c97a3a'];
/** a row of books standing on y, between x0..x1 */
const books = (g, x0, x1, y, depth, z = 0, seed = 0) => {
  let x = x0, i = seed;
  while (x < x1 - 0.03) { const w = 0.025 + ((i * 7) % 4) * 0.008, h = 0.18 + ((i * 5) % 5) * 0.025; if (x + w > x1) break; box(g, w, h, depth * 0.8, BOOKC[i % BOOKC.length], x + w / 2, y, z); x += w + 0.003; i++; }
};
const chessPieces = (g, y, x0, z0, step, col, rows) => { for (const [dx, dz, r, h] of rows) cyl(g, r, r * 1.1, h, col, x0 + dx * step, y, z0 + dz * step); };
const sofaFrame = (g, w, d, c, back = 0.2) => {
  box(g, w, 0.12, d, '#2a2a2e', 0, 0.04, 0);
  rbox(g, w, 0.22, d * 0.82, 0.06, c, 0, 0.16, d * 0.09);
  rbox(g, w, 0.45, back, 0.07, c, 0, 0.3, -d / 2 + back / 2 + 0.0);
  for (let i = 0; i < Math.round(w / 0.65); i++) { const n = Math.round(w / 0.65), cw = (w - 0.04) / n; rbox(g, cw - 0.02, 0.15, d * 0.7, 0.06, mix(c, 0.06), -w / 2 + 0.02 + cw * (i + 0.5), 0.36, d * 0.1); rbox(g, cw - 0.04, 0.32, 0.12, 0.06, mix(c, 0.04), -w / 2 + 0.02 + cw * (i + 0.5), 0.4, -d / 2 + back + 0.04).rotation.x = -0.15; }
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(g, 0.05, 0.06, 0.05, '#222', sx * (w / 2 - 0.1), 0, sz * (d / 2 - 0.1));
};
const diningChair = (g, x, z, rot, c) => {
  const gr = new THREE.Group(); gr.position.set(x, 0, z); gr.rotation.y = rot; g.add(gr);
  legs(gr, 0.19, 0.19, 0.44, 0.035, mix(c, -0.25)); rbox(gr, 0.44, 0.05, 0.44, 0.02, c, 0, 0.44, 0); rbox(gr, 0.42, 0.42, 0.04, 0.02, c, 0, 0.5, -0.2); for (const sx of [-1, 1]) box(gr, 0.035, 0.45, 0.035, mix(c, -0.25), sx * 0.19, 0.49, -0.2);
};
const rack = (g, w, d, h, tiers, c, o) => { for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(g, 0.03, h, 0.03, c, sx * (w / 2 - 0.02), 0, sz * (d / 2 - 0.02), o); for (let i = 0; i < tiers; i++) box(g, w, 0.03, d, c, 0, 0.15 + i * (h - 0.2) / Math.max(1, tiers - 1), 0, o); };
const basket = (g, w, d, h, c, x, y, z) => { rbox(g, w, h, d, 0.03, c, x, y, z); box(g, w - 0.04, 0.004, d - 0.04, mix(c, -0.3), x, y + h - 0.01, z); };
const veg = (g, x, y, z, i) => { const col = ['#d63b3b', '#8bc34a', '#f0a21a', '#7a3a8a', '#e86a3a', '#4f8a3a'][i % 6]; for (let k = 0; k < 4; k++) sph(g, 0.035, col, x + (k % 2) * 0.06 - 0.03, y + 0.035, z + Math.floor(k / 2) * 0.06 - 0.03); };
const curtainFolds = (g, w, h, c, x0, y0, z, n) => { const cw = w / n; for (let i = 0; i < n; i++) box(g, cw * 0.85, h, 0.025 + (i % 2) * 0.02, i % 2 ? mix(c, -0.08) : c, x0 + cw * (i + 0.5), y0, z + (i % 2) * 0.015); };

registerDefs([
  // ================= Indoor games =================
  D('chessboard', 'Chess board (with pieces)', 'Games & sports', 0.45, 0.45, 0.08, '#3a2a20', (g, c) => {
    rbox(g, 0.45, 0.025, 0.45, 0.005, c); for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) box(g, 0.048, 0.003, 0.048, (i + j) % 2 ? '#e8d9b8' : '#7a4d2b', -0.168 + i * 0.048, 0.025, -0.168 + j * 0.048);
    for (let i = 0; i < 8; i++) { cyl(g, 0.012, 0.015, 0.03, '#f6f2e6', -0.168 + i * 0.048, 0.028, 0.12); cyl(g, 0.012, 0.015, 0.03, '#26262a', -0.168 + i * 0.048, 0.028, -0.12); }
    for (const [i, h] of [[0, 0.05], [1, 0.045], [2, 0.055], [3, 0.07], [4, 0.08], [5, 0.055], [6, 0.045], [7, 0.05]]) { cyl(g, 0.014, 0.017, h, '#f6f2e6', -0.168 + i * 0.048, 0.028, 0.168); cyl(g, 0.014, 0.017, h, '#26262a', -0.168 + i * 0.048, 0.028, -0.168); }
  }, T),
  D('chessmid', 'Chess game in progress', 'Games & sports', 0.45, 0.45, 0.08, '#3a2a20', (g, c) => {
    rbox(g, 0.45, 0.025, 0.45, 0.005, c); for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) box(g, 0.048, 0.003, 0.048, (i + j) % 2 ? '#d8c9a4' : '#6a4a2a', -0.168 + i * 0.048, 0.025, -0.168 + j * 0.048);
    const pos = [[1, 2, 'w', 0.05], [3, 3, 'w', 0.08], [4, 4, 'b', 0.07], [2, 5, 'b', 0.045], [5, 1, 'w', 0.045], [6, 6, 'b', 0.055], [0, 6, 'b', 0.045], [7, 2, 'w', 0.05]];
    for (const [i, j, s, h] of pos) cyl(g, 0.014, 0.017, h, s === 'w' ? '#f6f2e6' : '#26262a', -0.168 + i * 0.048, 0.028, -0.168 + j * 0.048);
  }, T),
  D('chesstable', 'Chess table (with stools)', 'Games & sports', 0.9, 0.9, 0.75, '#6b4a2f', (g, c) => {
    box(g, 0.55, 0.04, 0.55, c, 0, 0.7, 0); for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) box(g, 0.075, 0.003, 0.075, (i + j) % 2 ? '#e8d9b8' : '#4a2f1d', -0.1875 + i * 0.075, 0.74, -0.1875 + j * 0.075);
    legs(g, 0.23, 0.23, 0.7, 0.045, mix(c, -0.2)); for (const [x, z] of [[-0.42, 0], [0.42, 0]]) { cyl(g, 0.15, 0.15, 0.04, '#8a5a33', x, 0.4, z); cyl(g, 0.02, 0.025, 0.4, '#4a2f1d', x, 0.0, z); }
  }),
  D('ludo', 'Ludo board', 'Games & sports', 0.4, 0.4, 0.04, '#f6f2e6', (g, c) => {
    rbox(g, 0.4, 0.015, 0.4, 0.004, '#8a5a33'); box(g, 0.38, 0.003, 0.38, c, 0, 0.015, 0);
    for (const [sx, sz, col] of [[-1, -1, '#d63b3b'], [1, -1, '#3b8f4a'], [1, 1, '#e8c35a'], [-1, 1, '#2a6fa8']]) { box(g, 0.15, 0.004, 0.15, col, sx * 0.115, 0.016, sz * 0.115); box(g, 0.1, 0.005, 0.1, '#fff', sx * 0.115, 0.017, sz * 0.115); for (const [dx, dz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) cyl(g, 0.012, 0.012, 0.006, col, sx * 0.115 + dx * 0.025, 0.018, sz * 0.115 + dz * 0.025); box(g, 0.05, 0.005, 0.05, mix(col, 0.2), sx * 0.04, 0.016, sz * 0.04); }
    for (let i = 0; i < 4; i++) cyl(g, 0.012, 0.015, 0.03, ['#d63b3b', '#3b8f4a', '#e8c35a', '#2a6fa8'][i], -0.22 + i * 0.03, 0.0, 0.25).visible = false;
    const d = box(g, 0.03, 0.03, 0.03, '#fff', 0.0, 0.0, 0.0); d.position.set(0.0, 0.03, 0.0);
  }, T),
  D('carrom', 'Carrom board', 'Games & sports', 0.75, 0.75, 0.05, '#c9a46a', (g, c) => {
    box(g, 0.75, 0.035, 0.75, '#5a3a22'); box(g, 0.68, 0.004, 0.68, c, 0, 0.035, 0); for (const sx of [-1, 1]) for (const sz of [-1, 1]) cyl(g, 0.022, 0.022, 0.006, '#17171a', sx * 0.32, 0.036, sz * 0.32);
    torus(g, 0.08, 0.002, '#7a4d2b', 0, 0.04, 0).rotation.x = Math.PI / 2; cyl(g, 0.02, 0.02, 0.006, '#d63b3b', 0, 0.038, 0);
    for (let i = 0; i < 9; i++) { const a = i * 0.7; cyl(g, 0.015, 0.015, 0.008, i % 2 ? '#222' : '#f2e6c8', Math.cos(a) * 0.045, 0.038, Math.sin(a) * 0.045); }
    for (const [x, z] of [[-0.2, 0.28], [0.2, 0.28]]) cyl(g, 0.02, 0.02, 0.008, '#d63b3b', x, 0.038, z);
  }, T),
  D('carromstand', 'Carrom board on stand', 'Games & sports', 0.8, 0.8, 0.75, '#c9a46a', (g, c) => {
    box(g, 0.8, 0.04, 0.8, '#5a3a22', 0, 0.7, 0); box(g, 0.72, 0.004, 0.72, c, 0, 0.74, 0); for (const sx of [-1, 1]) for (const sz of [-1, 1]) { cyl(g, 0.022, 0.022, 0.006, '#17171a', sx * 0.34, 0.744, sz * 0.34); box(g, 0.04, 0.7, 0.04, '#3a2a20', sx * 0.36, 0, sz * 0.36); }
    box(g, 0.76, 0.03, 0.03, '#3a2a20', 0, 0.35, 0.36); box(g, 0.76, 0.03, 0.03, '#3a2a20', 0, 0.35, -0.36);
  }),
  D('football', 'Football', 'Games & sports', 0.23, 0.23, 0.23, '#f6f6f2', (g, c) => { sph(g, 0.11, c, 0, 0.11, 0); for (const [x, y, z] of [[0, 0.22, 0], [0.1, 0.16, 0.05], [-0.1, 0.16, 0.05], [0, 0.16, -0.1], [0.07, 0.04, 0.08], [-0.07, 0.04, 0.08], [0, 0.11, 0.108], [0.108, 0.11, 0], [-0.108, 0.11, 0]]) sph(g, 0.03, '#17171a', x, y, z).scale.set(1, 1, 0.5); }, { ...T, shape: 'round' }),
  D('basketball', 'Basketball', 'Games & sports', 0.24, 0.24, 0.24, '#e8742a', (g, c) => { sph(g, 0.12, c, 0, 0.12, 0); for (let i = 0; i < 2; i++) torus(g, 0.121, 0.003, '#222', 0, 0.12, 0).rotation.y = i * Math.PI / 2; torus(g, 0.121, 0.003, '#222', 0, 0.12, 0).rotation.x = Math.PI / 2; }, { ...T, shape: 'round' }),
  D('cricketset', 'Cricket set (bat, ball, stumps)', 'Games & sports', 0.9, 0.45, 0.9, '#c9a46a', (g, c) => {
    const bat = new THREE.Group(); bat.position.set(-0.25, 0.0, 0); bat.rotation.z = 0.12; g.add(bat);
    rbox(bat, 0.11, 0.55, 0.04, 0.012, c, 0, 0.3, 0); cyl(bat, 0.014, 0.014, 0.3, '#2a2a2e', 0, 0.84, 0); cyl(bat, 0.017, 0.017, 0.12, '#d63b3b', 0, 0.84, 0);
    for (const x of [0.15, 0.2, 0.25]) cyl(g, 0.01, 0.01, 0.7, '#e8d9b8', x, 0.0, 0); box(g, 0.065, 0.01, 0.01, '#8a6a4a', 0.175, 0.7, 0); box(g, 0.065, 0.01, 0.01, '#8a6a4a', 0.225, 0.7, 0);
    sph(g, 0.036, '#c0392b', 0.4, 0.036, 0.1); torus(g, 0.036, 0.002, '#f6f6f2', 0.4, 0.036, 0.1).rotation.x = Math.PI / 2;
  }),
  D('cricketbat', 'Cricket bat', 'Games & sports', 0.12, 0.05, 0.9, '#c9a46a', (g, c) => { rbox(g, 0.11, 0.55, 0.04, 0.012, c, 0, 0.0, 0); cyl(g, 0.014, 0.014, 0.3, '#2a2a2e', 0, 0.54, 0); cyl(g, 0.017, 0.017, 0.12, '#d63b3b', 0, 0.54, 0); }, W(0.0)),
  D('badminton', 'Badminton racquets & shuttle', 'Games & sports', 0.7, 0.3, 0.1, '#2a2a2e', (g, c) => { for (const [x, col] of [[-0.18, '#d63b3b'], [0.18, '#2a6fa8']]) { const t = torus(g, 0.09, 0.008, col, x, 0.01, 0.0); t.scale.y = 1.25; t.rotation.x = Math.PI / 2; t.position.set(x, 0.015, -0.1); cyl(g, 0.008, 0.008, 0.28, '#222', x, 0.0, 0.14).rotation.x = Math.PI / 2; } sph(g, 0.03, '#f6f6f2', 0.0, 0.03, 0.12); }, T),
  D('tabletennis', 'Table tennis table', 'Games & sports', 2.74, 1.52, 0.9, '#1f5a8a', (g, c) => { box(g, 2.74, 0.04, 1.52, c, 0, 0.72, 0); box(g, 2.7, 0.005, 0.01, '#fff', 0, 0.76, 0); box(g, 0.01, 0.005, 1.5, '#fff', 0, 0.76, 0); box(g, 0.01, 0.15, 1.7, '#222', 0, 0.76, 0).scale.set(1, 1, 0.9); for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(g, 0.06, 0.72, 0.06, '#26262a', sx * 1.2, 0, sz * 0.62, CM); box(g, 0.01, 0.15, 1.52, '#f6f6f2', 0, 0.76, 0, { transparent: true, opacity: 0.6 }); }),
  D('dartboard', 'Dart board', 'Games & sports', 0.45, 0.04, 0.45, '#26262a', (g, c) => { const d = cyl(g, 0.225, 0.225, 0.04, c, 0, 0, 0); d.rotation.x = Math.PI / 2; d.position.y = 0.225; for (let i = 0; i < 4; i++) { const r = cyl(g, 0.2 - i * 0.045, 0.2 - i * 0.045, 0.005, i % 2 ? '#d63b3b' : '#3b8f4a', 0, 0, 0.022); r.rotation.x = Math.PI / 2; r.position.y = 0.225; } cyl(g, 0.012, 0.012, 0.006, '#d63b3b', 0, 0, 0.03).rotation.x = Math.PI / 2; }, W(1.5, { shape: 'round' })),
  D('boardgames', 'Board games stack', 'Games & sports', 0.4, 0.3, 0.14, '#d63b3b', (g, c) => { box(g, 0.4, 0.04, 0.28, '#2a6fa8'); box(g, 0.38, 0.04, 0.27, c, 0, 0.04, 0); box(g, 0.36, 0.04, 0.26, '#e8c35a', 0, 0.08, 0); box(g, 0.2, 0.002, 0.14, '#fff', 0, 0.12, 0); }, T),

  // ================= Consoles =================
  D('ps5', 'PlayStation 5 (upright)', 'Games & sports', 0.26, 0.1, 0.42, '#f4f4f6', (g, c) => {
    box(g, 0.1, 0.01, 0.1, '#17171a'); for (const s of [-1, 1]) { const w = rbox(g, 0.024, 0.4, 0.1, 0.012, c, s * 0.06, 0.01, 0); w.rotation.z = 0; w.scale.set(1, 1, 1); }
    rbox(g, 0.05, 0.4, 0.09, 0.02, '#1a1a1f', 0, 0.01, 0); box(g, 0.025, 0.002, 0.07, '#3b8fff', 0, 0.41, 0, EM('#3b8fff', 2));
    for (const s of [-1, 1]) box(g, 0.1, 0.012, 0.1, '#17171a', s * 0.0, 0.0, 0).visible = false;
  }, T),
  D('ps5set', 'PS5 + gamepad + headset', 'Games & sports', 0.6, 0.3, 0.42, '#f4f4f6', (g, c) => {
    box(g, 0.1, 0.01, 0.1, '#17171a', -0.18, 0, 0); for (const s of [-1, 1]) rbox(g, 0.024, 0.4, 0.1, 0.012, c, -0.18 + s * 0.06, 0.01, 0); rbox(g, 0.05, 0.4, 0.09, 0.02, '#1a1a1f', -0.18, 0.01, 0);
    rbox(g, 0.16, 0.04, 0.1, 0.02, c, 0.12, 0.0, 0.05); box(g, 0.1, 0.004, 0.035, '#17171a', 0.12, 0.04, 0.05); for (const s of [-1, 1]) cyl(g, 0.022, 0.022, 0.012, '#17171a', 0.12 + s * 0.045, 0.04, 0.05); box(g, 0.02, 0.003, 0.006, '#3b8fff', 0.12, 0.042, 0.1, EM('#3b8fff', 2));
    torus(g, 0.07, 0.01, '#17171a', 0.12, 0.08, -0.07, Math.PI).rotation.x = 0; rbox(g, 0.035, 0.07, 0.05, 0.015, c, 0.05, 0.0, -0.07); rbox(g, 0.035, 0.07, 0.05, 0.015, c, 0.19, 0.0, -0.07);
  }, T),
  D('gamepad', 'Game controller (gamepad)', 'Games & sports', 0.16, 0.11, 0.05, '#f4f4f6', (g, c) => {
    rbox(g, 0.15, 0.03, 0.09, 0.025, c, 0, 0, 0); for (const s of [-1, 1]) { const h = rbox(g, 0.04, 0.03, 0.07, 0.018, '#1a1a1f', s * 0.06, -0.005, 0.045); h.rotation.y = s * 0.35; cyl(g, 0.011, 0.011, 0.008, '#222', s * 0.04, 0.03, 0.01); }
    box(g, 0.07, 0.002, 0.04, '#222', 0, 0.03, -0.01); for (const [x, z, col] of [[0.05, -0.03, '#d63b3b'], [0.065, -0.015, '#3b8fff'], [0.035, -0.015, '#e86a9a'], [0.05, 0.0, '#3dff8a']]) cyl(g, 0.006, 0.006, 0.004, col, x, 0.03, z);
    box(g, 0.02, 0.003, 0.02, '#222', -0.05, 0.03, -0.02); sph(g, 0.004, '#3b8fff', 0, 0.03, 0.03, EM('#3b8fff', 2));
  }, T),
  D('gamepad2', 'Gamepads (pair)', 'Games & sports', 0.3, 0.12, 0.05, '#1a1a1f', (g, c) => { for (const [x, col] of [[-0.08, '#f4f4f6'], [0.08, '#1a1a1f']]) { rbox(g, 0.13, 0.03, 0.08, 0.022, col, x, 0, 0); for (const s of [-1, 1]) rbox(g, 0.035, 0.028, 0.06, 0.015, mix(col, 0.05), x + s * 0.05, 0, 0.04).rotation.y = s * 0.35; cyl(g, 0.01, 0.01, 0.008, '#555', x - 0.03, 0.03, 0.01); cyl(g, 0.01, 0.01, 0.008, '#555', x + 0.03, 0.03, 0.01); } }, T),
  D('joystick', 'Joystick / arcade stick', 'Games & sports', 0.3, 0.2, 0.12, '#26262a', (g, c) => { rbox(g, 0.3, 0.04, 0.2, 0.01, c); cyl(g, 0.006, 0.006, 0.06, '#aaa', -0.08, 0.04, 0); sph(g, 0.022, '#d63b3b', -0.08, 0.11, 0); for (let i = 0; i < 6; i++) cyl(g, 0.016, 0.016, 0.01, ['#d63b3b', '#e8c35a', '#3b8fff'][i % 3], 0.02 + (i % 3) * 0.045, 0.04, -0.03 + Math.floor(i / 3) * 0.05); }, T),
  D('vrheadset', 'VR headset', 'Games & sports', 0.2, 0.15, 0.1, '#f4f4f6', (g, c) => { rbox(g, 0.18, 0.09, 0.1, 0.03, c, 0, 0.0, 0); box(g, 0.16, 0.05, 0.005, '#17171a', 0, 0.02, 0.052); torus(g, 0.08, 0.01, '#222', 0, 0.045, -0.05, Math.PI).rotation.x = 0; }, T),
  D('gamingdesk', 'Gaming desk setup', 'Games & sports', 1.4, 0.7, 1.1, '#1a1a1f', (g, c) => { box(g, 1.4, 0.04, 0.7, c, 0, 0.72, 0); legs(g, 0.65, 0.3, 0.72, 0.05, '#333'); box(g, 0.6, 0.012, 0.25, '#222', 0, 0.76, 0.05); box(g, 0.4, 0.2, 0.002, '#fff', 0, 0, 0).visible = false; cyl(g, 0.08, 0.1, 0.01, '#222', 0, 0.76, -0.2); box(g, 0.03, 0.12, 0.02, '#222', 0, 0.77, -0.22); rbox(g, 0.65, 0.36, 0.025, 0.01, '#17171a', 0, 0.9, -0.22); box(g, 0.62, 0.33, 0.003, '#101828', 0, 0.91, -0.206, EM('#6a3bff', 0.7)); box(g, 0.01, 1.0, 0.01, '#6a3bff', -0.68, 0.0, -0.3).visible = false; }),

  // ================= Sofas (plain) =================
  D('sofaplain3', 'Plain sofa 3-seat (no armrest)', 'Living room', 2.0, 0.85, 0.8, '#7a8a9a', (g, c) => sofaFrame(g, 2.0, 0.85, c)),
  D('sofaplain2', 'Plain sofa 2-seat (no armrest)', 'Living room', 1.5, 0.85, 0.8, '#b08968', (g, c) => sofaFrame(g, 1.5, 0.85, c)),
  D('sofaplain4', 'Plain sofa 4-seat (no armrest)', 'Living room', 2.6, 0.9, 0.8, '#5a6a5a', (g, c) => sofaFrame(g, 2.6, 0.9, c)),
  D('sofabench', 'Backless sofa bench', 'Living room', 1.6, 0.6, 0.45, '#8a6a8a', (g, c) => { rbox(g, 1.6, 0.18, 0.6, 0.06, c, 0, 0.18, 0); rbox(g, 1.5, 0.1, 0.55, 0.05, mix(c, 0.08), 0, 0.3, 0); for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(g, 0.04, 0.18, 0.04, '#2a2a2e', sx * 0.7, 0, sz * 0.24, CM); }),
  D('sofacube', 'Modular sofa (cube, no arms)', 'Living room', 2.2, 0.9, 0.75, '#c9b79a', (g, c) => { for (let i = 0; i < 3; i++) { rbox(g, 0.72, 0.4, 0.88, 0.08, c, -0.74 + i * 0.74, 0.08, 0); rbox(g, 0.7, 0.2, 0.18, 0.06, mix(c, 0.05), -0.74 + i * 0.74, 0.46, -0.34); } }),
  // ================= Storage / display =================
  D('wallalmirah', 'Wall almirah (hanging)', 'Bedroom', 1.2, 0.4, 0.8, '#d9d4c8', (g, c) => { rbox(g, 1.2, 0.8, 0.4, 0.01, mix(c, -0.12)); for (let i = 0; i < 3; i++) { box(g, 0.38, 0.74, 0.015, c, -0.4 + i * 0.4, 0.03, 0.205); box(g, 0.012, 0.15, 0.02, GOLD, -0.4 + i * 0.4 + 0.15, 0.35, 0.225, BR); } }, W(1.5)),
  D('wallalmirah2', 'Wall almirah (long loft)', 'Bedroom', 2.0, 0.45, 0.7, '#a8794a', (g, c) => { rbox(g, 2.0, 0.7, 0.45, 0.01, mix(c, -0.15)); for (let i = 0; i < 4; i++) { box(g, 0.48, 0.64, 0.015, c, -0.75 + i * 0.5, 0.03, 0.23); box(g, 0.012, 0.12, 0.02, GOLD, -0.75 + i * 0.5 + 0.18, 0.3, 0.25, BR); } }, W(1.7)),
  D('wallalmirah3', 'Wall almirah (glass door)', 'Living room', 0.9, 0.35, 0.9, '#6b4a2f', (g, c) => { rbox(g, 0.9, 0.9, 0.35, 0.01, c); for (const s of [-1, 1]) { box(g, 0.42, 0.84, 0.012, '#d8ecf2', s * 0.215, 0.03, 0.18, GLASS); box(g, 0.44, 0.03, 0.015, mix(c, -0.1), s * 0.215, 0.03, 0.18); box(g, 0.44, 0.03, 0.015, mix(c, -0.1), s * 0.215, 0.84, 0.18); } for (const y of [0.3, 0.6]) box(g, 0.86, 0.015, 0.3, mix(c, 0.1), 0, y, 0); }, W(1.2)),
  D('showcase', 'Showcase (tall, glass)', 'Living room', 0.9, 0.4, 1.9, '#5a3a22', (g, c) => {
    box(g, 0.9, 1.9, 0.4, c, 0, 0, 0); box(g, 0.82, 1.5, 0.02, '#d9d6cc', 0, 0.35, -0.16);
    for (const y of [0.35, 0.7, 1.05, 1.4, 1.75]) box(g, 0.82, 0.015, 0.36, '#d8ecf2', 0, y, 0.02, GLASS);
    for (const s of [-1, 1]) { box(g, 0.4, 1.4, 0.012, '#d8ecf2', s * 0.205, 0.38, 0.205, GLASS); box(g, 0.4, 0.3, 0.015, mix(c, 0.1), s * 0.205, 0.02, 0.205); box(g, 0.012, 0.15, 0.02, GOLD, s * 0.02, 1.0, 0.22, BR); }
    for (const [x, y, k] of [[-0.25, 0.7, 0], [0.1, 0.7, 1], [0.3, 1.05, 2], [-0.2, 1.4, 3], [0.2, 0.35, 4]]) { cyl(g, 0.04, 0.045, 0.15, ['#c9a24b', '#b5523d', '#3b5a7a', '#e8e4dc', '#4f7a4a'][k], x, y + 0.01, 0); }
  }),
  D('showcase2', 'Showcase (wide, 2 level)', 'Living room', 1.5, 0.4, 1.2, '#d9d4c8', (g, c) => { box(g, 1.5, 0.45, 0.4, c, 0, 0, 0); for (let i = 0; i < 3; i++) box(g, 0.48, 0.4, 0.012, mix(c, 0.06), -0.5 + i * 0.5, 0.03, 0.205); box(g, 1.5, 0.03, 0.4, mix(c, -0.1), 0, 0.45, 0); for (const sx of [-1, 1]) box(g, 0.03, 0.72, 0.4, c, sx * 0.735, 0.48, 0); box(g, 1.44, 0.72, 0.012, '#d8ecf2', 0, 0.48, 0.19, GLASS); box(g, 1.5, 0.03, 0.4, c, 0, 1.17, 0); box(g, 1.44, 0.02, 0.38, '#d8ecf2', 0, 0.82, 0, GLASS); for (let i = 0; i < 5; i++) cyl(g, 0.04, 0.045, 0.12, ['#c9a24b', '#b5523d', '#3b5a7a', '#e8e4dc', '#4f7a4a'][i], -0.55 + i * 0.27, 0.49, 0); }),
  D('showcasewall', 'Wall showcase (shadow box)', 'Home décor', 0.8, 0.12, 0.8, '#26262a', (g, c) => { box(g, 0.8, 0.8, 0.12, c); box(g, 0.74, 0.74, 0.02, '#e8e4dc', 0.0, 0.03, 0.05); for (const y of [0.26, 0.5]) box(g, 0.74, 0.015, 0.1, '#bbb', 0, y, 0.04); box(g, 0.76, 0.76, 0.01, '#d8ecf2', 0, 0.02, 0.06, GLASS); for (const [x, y] of [[-0.2, 0.06], [0.15, 0.06], [-0.1, 0.28], [0.22, 0.52]]) cyl(g, 0.04, 0.045, 0.14, '#c9a24b', x, y, 0.0); }, W(1.0)),
  D('bookshelf2', 'Bookcase (full of books)', 'Living room', 0.9, 0.3, 1.9, '#6b4a2f', (g, c) => { box(g, 0.03, 1.9, 0.3, c, -0.435, 0, 0); box(g, 0.03, 1.9, 0.3, c, 0.435, 0, 0); box(g, 0.84, 1.88, 0.01, mix(c, -0.2), 0, 0.0, -0.145); for (let i = 0; i < 6; i++) { box(g, 0.84, 0.025, 0.3, c, 0, i * 0.37, 0); if (i < 5) books(g, -0.4, 0.4, i * 0.37 + 0.025, 0.28, 0, i * 3); } box(g, 0.9, 0.025, 0.3, c, 0, 1.875, 0); }),
  D('bookshelfladder', 'Ladder bookshelf', 'Living room', 0.7, 0.4, 1.7, '#8a6a4a', (g, c) => { for (const sx of [-1, 1]) { const r = box(g, 0.04, 1.75, 0.04, c, sx * 0.33, 0, 0); } for (const sx of [-1, 1]) box(g, 0.04, 1.7, 0.04, c, sx * 0.33, 0, -0.18).rotation.x = 0; for (let i = 0; i < 5; i++) { const z = -0.18 + (1 - i / 4) * 0.2 * 0 + (i * 0.04); box(g, 0.66, 0.025, 0.2 + i * 0.04, c, 0, 0.1 + i * 0.35, -0.08 + i * 0.02); if (i < 4) books(g, -0.3, 0.3, 0.125 + i * 0.35, 0.18, -0.08 + i * 0.02, i * 2); } }),
  D('bookshelfwall', 'Floating wall bookshelf', 'Home décor', 1.2, 0.25, 0.8, '#d9d4c8', (g, c) => { for (const y of [0.0, 0.38, 0.76]) { box(g, 1.2, 0.03, 0.22, c, 0, y, 0); if (y < 0.7) books(g, -0.55, 0.45, y + 0.03, 0.2, 0, Math.round(y * 10)); } }, W(1.2)),
  D('bookshelfcube', 'Cube bookshelf (3×3)', 'Living room', 1.1, 0.35, 1.1, '#f0ece2', (g, c) => { box(g, 1.1, 0.03, 0.35, c, 0, 0, 0); box(g, 1.1, 0.03, 0.35, c, 0, 1.07, 0); for (let i = 0; i < 4; i++) { box(g, 0.03, 1.1, 0.35, c, -0.535 + i * 0.357, 0, 0); if (i > 0 && i < 3) box(g, 1.1, 0.03, 0.35, c, 0, i * 0.357, 0); } box(g, 1.1, 1.1, 0.01, mix(c, -0.1), 0, 0, -0.17); for (const [r, cc, k] of [[0, 0, 0], [1, 2, 1], [2, 1, 2], [0, 2, 3]]) books(g, -0.52 + cc * 0.357 + 0.02, -0.52 + cc * 0.357 + 0.33, 0.03 + r * 0.357, 0.3, 0, k * 2); }),
  D('bookshelfdesk', 'Desktop book rack', 'Home office', 0.6, 0.2, 0.3, '#8a6a4a', (g, c) => { box(g, 0.6, 0.02, 0.2, c); box(g, 0.02, 0.28, 0.2, c, -0.29, 0, 0); box(g, 0.02, 0.28, 0.2, c, 0.29, 0, 0); box(g, 0.56, 0.02, 0.2, c, 0, 0.14, 0); books(g, -0.27, 0.27, 0.02, 0.2, 0, 1); }, T),

  // ================= Dining =================
  D('dtablewood', 'Wooden dining table (6 seat)', 'Dining', 1.8, 0.9, 0.76, '#8a5a33', (g, c) => { rbox(g, 1.8, 0.05, 0.9, 0.02, c, 0, 0.71, 0); box(g, 1.6, 0.1, 0.7, mix(c, -0.2), 0, 0.6, 0); for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(g, 0.09, 0.71, 0.09, mix(c, -0.12), sx * 0.8, 0, sz * 0.38); }),
  D('dtablewoodr', 'Wooden round dining table', 'Dining', 1.2, 1.2, 0.76, '#7a4d2b', (g, c) => { cyl(g, 0.6, 0.6, 0.05, c, 0, 0.71, 0); cyl(g, 0.1, 0.14, 0.68, mix(c, -0.2), 0, 0.03, 0); cyl(g, 0.4, 0.42, 0.04, mix(c, -0.2), 0, 0, 0); }, { shape: 'round' }),
  D('dtableglass2', 'Glass-top dining table (4 seat)', 'Dining', 1.3, 0.8, 0.76, '#bde3f0', (g, c) => { box(g, 1.3, 0.012, 0.8, '#cfe9f2', 0, 0.74, 0, { ...GLASS, opacity: 0.35 }); box(g, 1.3, 0.004, 0.8, '#fff', 0, 0.752, 0).visible = false; for (const sx of [-1, 1]) { box(g, 0.05, 0.72, 0.05, '#b8bcc2', sx * 0.55, 0.0, 0.3, CM); box(g, 0.05, 0.72, 0.05, '#b8bcc2', sx * 0.55, 0.0, -0.3, CM); box(g, 0.05, 0.03, 0.62, '#b8bcc2', sx * 0.55, 0.69, 0, CM); } }),
  D('dtableglass6', 'Glass dining table (6 seat, wood base)', 'Dining', 1.8, 0.9, 0.76, '#bde3f0', (g, c) => { box(g, 1.8, 0.015, 0.9, '#cfe9f2', 0, 0.74, 0, { ...GLASS, opacity: 0.35 }); for (const sx of [-1, 1]) { box(g, 0.12, 0.72, 0.6, '#6b4a2f', sx * 0.6, 0, 0); box(g, 0.5, 0.05, 0.1, '#6b4a2f', sx * 0.6, 0.0, 0); } box(g, 1.3, 0.04, 0.1, '#6b4a2f', 0, 0.35, 0); }),
  D('dtableglassr', 'Round glass dining table', 'Dining', 1.1, 1.1, 0.76, '#bde3f0', (g, c) => { cyl(g, 0.55, 0.55, 0.015, '#cfe9f2', 0, 0.74, 0, { ...GLASS, opacity: 0.35 }); cyl(g, 0.06, 0.06, 0.72, '#b8bcc2', 0, 0.0, 0, CM); cyl(g, 0.3, 0.3, 0.02, '#b8bcc2', 0, 0.0, 0, CM); }, { shape: 'round' }),
  D('dset4wood', 'Dining set – wood table + 4 chairs', 'Dining', 1.8, 1.8, 0.9, '#8a5a33', (g, c) => { rbox(g, 1.2, 0.05, 0.8, 0.02, c, 0, 0.71, 0); box(g, 1.0, 0.1, 0.6, mix(c, -0.2), 0, 0.6, 0); for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(g, 0.08, 0.71, 0.08, mix(c, -0.12), sx * 0.52, 0, sz * 0.32); for (const [x, z, r] of [[-0.3, 0.6, 0], [0.3, 0.6, 0], [-0.3, -0.6, Math.PI], [0.3, -0.6, Math.PI]]) diningChair(g, x, z, r, '#b88a5a'); }),
  D('dset6glass', 'Dining set – glass table + 6 chairs', 'Dining', 2.4, 1.8, 0.95, '#bde3f0', (g, c) => { box(g, 1.8, 0.015, 0.9, '#cfe9f2', 0, 0.74, 0, { ...GLASS, opacity: 0.35 }); for (const sx of [-1, 1]) box(g, 0.1, 0.72, 0.6, '#b8bcc2', sx * 0.6, 0, 0, CM); for (const x of [-0.55, 0, 0.55]) { diningChair(g, x, 0.7, 0, '#3a3a40'); diningChair(g, x, -0.7, Math.PI, '#3a3a40'); } diningChair(g, 1.1, 0, -Math.PI / 2, '#3a3a40'); diningChair(g, -1.1, 0, Math.PI / 2, '#3a3a40'); }),
  D('dset6wood', 'Dining set – wood table + 6 chairs', 'Dining', 2.4, 1.8, 0.95, '#8a5a33', (g, c) => { rbox(g, 1.8, 0.05, 0.9, 0.02, c, 0, 0.71, 0); box(g, 1.6, 0.1, 0.7, mix(c, -0.2), 0, 0.6, 0); for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(g, 0.09, 0.71, 0.09, mix(c, -0.12), sx * 0.8, 0, sz * 0.38); for (const x of [-0.55, 0, 0.55]) { diningChair(g, x, 0.7, 0, '#b88a5a'); diningChair(g, x, -0.7, Math.PI, '#b88a5a'); } diningChair(g, 1.1, 0, -Math.PI / 2, '#b88a5a'); diningChair(g, -1.1, 0, Math.PI / 2, '#b88a5a'); }),

  // ================= Window dressing =================
  D('wcurtain', 'Window curtain (pair + rod)', 'Home décor', 2.0, 0.15, 2.2, '#b08968', (g, c) => { hc(g, 0.012, 2.1, '#3a2a20', 0, 2.15, 0, 'x'); for (const s of [-1, 1]) sph(g, 0.022, GOLD, s * 1.06, 2.15, 0, BR); curtainFolds(g, 0.75, 2.05, c, -1.0, 0.0, 0, 6); curtainFolds(g, 0.75, 2.05, c, 0.25, 0.0, 0, 6); for (let i = 0; i < 16; i++) torus(g, 0.012, 0.003, GOLD, -1.0 + i * 0.133, 2.15, 0.0).rotation.y = Math.PI / 2; }, W(0.2)),
  D('wcurtainsheer', 'Sheer curtain + heavy curtain', 'Home décor', 2.2, 0.2, 2.3, '#e8dcc8', (g, c) => { hc(g, 0.012, 2.2, '#222', 0, 2.25, 0.0, 'x', CM); hc(g, 0.012, 2.2, '#222', 0, 2.25, 0.08, 'x', CM); box(g, 2.0, 2.15, 0.01, '#f4f1ea', 0, 0.05, -0.03, { transparent: true, opacity: 0.45 }); curtainFolds(g, 0.55, 2.15, '#6a4a5a', -1.1, 0.05, 0.1, 5); curtainFolds(g, 0.55, 2.15, '#6a4a5a', 0.55, 0.05, 0.1, 5); }, W(0.1)),
  D('wcurtainpelmet', 'Curtain with valance (pelmet)', 'Home décor', 1.8, 0.2, 2.1, '#2f5a6a', (g, c) => { box(g, 1.9, 0.22, 0.14, mix(c, 0.12), 0, 1.9, 0); for (let i = 0; i < 7; i++) sph(g, 0.06, mix(c, 0.12), -0.8 + i * 0.27, 1.85, 0.07).scale.y = 0.7; curtainFolds(g, 0.8, 1.9, c, -0.9, 0.0, 0.0, 6); curtainFolds(g, 0.8, 1.9, c, 0.1, 0.0, 0.0, 6); }, W(0.2)),
  D('wcurtainshort', 'Short window curtain (cafe)', 'Home décor', 1.3, 0.1, 0.8, '#e8c35a', (g, c) => { hc(g, 0.01, 1.3, '#3a2a20', 0, 0.75, 0, 'x'); curtainFolds(g, 1.25, 0.7, c, -0.625, 0.0, 0, 8); for (let i = 0; i < 8; i++) box(g, 0.14, 0.04, 0.005, '#fff', -0.55 + i * 0.16, 0.0, 0.02); }, W(0.9)),
  D('romanblind', 'Roman blind', 'Home décor', 1.2, 0.08, 1.4, '#c9b79a', (g, c) => { box(g, 1.2, 0.06, 0.07, '#4a3a2a', 0, 1.34, 0); for (let i = 0; i < 6; i++) rbox(g, 1.16, 0.2, 0.03 + (i % 2) * 0.012, 0.01, i % 2 ? mix(c, -0.06) : c, 0, 1.2 - i * 0.2, 0); }, W(0.8)),
  D('venetian', 'Venetian blind (slats)', 'Home décor', 1.2, 0.06, 1.4, '#f4f4f0', (g, c) => { box(g, 1.2, 0.05, 0.05, '#bbb', 0, 1.35, 0); for (let i = 0; i < 26; i++) { const s = box(g, 1.16, 0.004, 0.05, c, 0, 1.32 - i * 0.05, 0); s.rotation.x = 0.4; } cyl(g, 0.004, 0.004, 0.9, '#999', 0.5, 0.4, 0.03); }, W(0.8)),
  D('rollerblind', 'Roller blind', 'Home décor', 1.2, 0.08, 1.4, '#e8e4dc', (g, c) => { hc(g, 0.035, 1.2, '#999', 0, 1.35, 0, 'x'); box(g, 1.18, 0.9, 0.012, c, 0, 0.5, 0); box(g, 1.18, 0.02, 0.025, '#888', 0, 0.48, 0); }, W(0.8)),
  D('bayblind', 'Zebra / day-night blind', 'Home décor', 1.2, 0.08, 1.4, '#e8e4dc', (g, c) => { hc(g, 0.03, 1.2, '#888', 0, 1.36, 0, 'x'); for (let i = 0; i < 14; i++) box(g, 1.18, 0.05, 0.012, i % 2 ? '#d8ecf2' : '#f6f2e6', 0, 1.25 - i * 0.07, 0, i % 2 ? { transparent: true, opacity: 0.5 } : undefined); }, W(0.8)),

  // ================= Racks =================
  D('dishrack2', 'Dish rack (2-tier, steel)', 'Kitchen', 0.6, 0.35, 0.5, '#c8ccd0', (g, c) => { rack(g, 0.6, 0.35, 0.45, 2, c, CM); for (let i = 0; i < 8; i++) { const p = cyl(g, 0.11, 0.11, 0.006, '#f6f6f2', -0.25 + i * 0.07, 0.19, 0); p.rotation.z = Math.PI / 2; p.scale.set(1, 1, 1); } for (let i = 0; i < 4; i++) cyl(g, 0.04, 0.035, 0.07, '#bde3f0', -0.2 + i * 0.12, 0.33, 0.0); }, T),
  D('dishrackwall', 'Wall dish rack (stainless)', 'Kitchen', 0.8, 0.3, 0.7, '#c8ccd0', (g, c) => { for (const y of [0.0, 0.35]) { box(g, 0.8, 0.012, 0.3, c, 0, y, 0, CM); for (let i = 0; i < 17; i++) box(g, 0.005, 0.005, 0.3, c, -0.4 + i * 0.05, y + 0.012, 0, CM); } for (const x of [-0.39, 0.39]) box(g, 0.02, 0.7, 0.02, c, x, 0, -0.14, CM); for (let i = 0; i < 9; i++) { const p = cyl(g, 0.11, 0.11, 0.006, '#f6f6f2', -0.32 + i * 0.08, 0.46, 0); p.rotation.z = Math.PI / 2; } for (let i = 0; i < 5; i++) cyl(g, 0.04, 0.035, 0.07, '#e8c35a', -0.3 + i * 0.14, 0.012, 0); }, W(1.3)),
  D('dishrackcab', 'Pull-out dish rack (cabinet)', 'Kitchen', 0.8, 0.5, 0.25, '#c8ccd0', (g, c) => { box(g, 0.8, 0.02, 0.5, c, 0, 0, 0, CM); for (let i = 0; i < 17; i++) box(g, 0.004, 0.004, 0.5, c, -0.4 + i * 0.05, 0.02, 0, CM); for (let i = 0; i < 9; i++) { const p = cyl(g, 0.11, 0.11, 0.006, '#f6f6f2', -0.32 + i * 0.08, 0.14, 0); p.rotation.z = Math.PI / 2; } box(g, 0.8, 0.22, 0.012, c, 0, 0.0, 0.25, CM); }, T),
  D('vegrack', 'Vegetable rack (3-tier trolley)', 'Kitchen', 0.5, 0.35, 0.95, '#2f3338', (g, c) => { rack(g, 0.5, 0.35, 0.8, 3, c, CM); const cols = ['#d63b3b', '#8bc34a', '#e8742a']; for (let t = 0; t < 3; t++) { basket(g, 0.42, 0.28, 0.12, ['#c9a46a', '#6a8a4a', '#c9a46a'][t], 0, 0.18 + t * 0.3, 0); veg(g, -0.1, 0.28 + t * 0.3, 0, t * 2); veg(g, 0.1, 0.28 + t * 0.3, 0, t * 2 + 1); } for (const sx of [-1, 1]) for (const sz of [-1, 1]) cyl(g, 0.025, 0.025, 0.04, '#111', sx * 0.22, 0, sz * 0.15).rotation.z = 0; }),
  D('vegrack2', 'Vegetable rack (wooden, tiered)', 'Kitchen', 0.55, 0.4, 0.85, '#a8794a', (g, c) => { for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(g, 0.035, 0.85, 0.035, mix(c, -0.2), sx * 0.255, 0, sz * 0.18); for (let t = 0; t < 3; t++) { for (let i = 0; i < 6; i++) box(g, 0.5, 0.012, 0.055, c, 0, 0.1 + t * 0.3 + 0.0, -0.165 + i * 0.066); veg(g, -0.12, 0.11 + t * 0.3, 0, t); veg(g, 0.1, 0.11 + t * 0.3, 0.05, t + 3); } }),
  D('vegbasket', 'Vegetable basket (hanging, 3-tier)', 'Kitchen', 0.35, 0.35, 0.7, '#c8ccd0', (g, c) => { cyl(g, 0.004, 0.004, 0.65, '#888', 0, 0.05, 0, CM); for (let i = 0; i < 3; i++) { cyl(g, 0.16, 0.12, 0.08, i % 2 ? '#8a6a4a' : '#6a8a4a', 0, 0.04 + i * 0.22, 0); veg(g, 0, 0.1 + i * 0.22, 0, i + 1); torus(g, 0.16, 0.006, '#888', 0, 0.12 + i * 0.22, 0).rotation.x = Math.PI / 2; } }, { ceiling: true, noSnap: true, layer: 2, shape: 'round' }),
  D('vegbin', 'Onion-potato basket stand', 'Kitchen', 0.5, 0.4, 0.45, '#8a6a4a', (g, c) => { for (const [x, col, o] of [[-0.12, '#c9a46a', '#e8c9a0'], [0.12, '#a06a3a', '#c9a46a']]) { cyl(g, 0.11, 0.1, 0.3, col, x, 0.1, 0); sph(g, 0.06, o, x, 0.42, 0).scale.y = 0.8; sph(g, 0.06, o, x + 0.05, 0.4, 0.04).scale.y = 0.8; } box(g, 0.5, 0.03, 0.3, '#5a3a22', 0, 0.07, 0); for (const sx of [-1, 1]) box(g, 0.04, 0.07, 0.3, '#5a3a22', sx * 0.22, 0, 0); }, T),
  D('spicerack', 'Spice rack', 'Kitchen', 0.45, 0.12, 0.35, '#8a6a4a', (g, c) => { box(g, 0.45, 0.02, 0.12, c, 0, 0.0, 0); box(g, 0.45, 0.02, 0.12, c, 0, 0.17, 0); box(g, 0.45, 0.02, 0.12, c, 0, 0.33, 0); for (const [x, y] of [[-0.18, 0.02], [-0.06, 0.02], [0.06, 0.02], [0.18, 0.02], [-0.12, 0.19], [0.0, 0.19], [0.12, 0.19]]) { cyl(g, 0.035, 0.035, 0.1, '#d8ecf2', x, y, 0, { transparent: true, opacity: 0.6 }); cyl(g, 0.036, 0.036, 0.02, ['#d63b3b', '#e8c35a', '#8a6a4a', '#4f7a4a'][(x * 10 | 0) & 3 || 0] || '#b5523d', x, y + 0.1, 0); } }, W(1.3)),
]);

if (!CATS.includes('Games & sports')) CATS.splice(CATS.indexOf('Entertainment') + 1, 0, 'Games & sports');
