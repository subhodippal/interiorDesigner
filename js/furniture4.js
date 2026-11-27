// More models: entertainment, hallway, balcony, home décor, lighting, electronics, prayer room.
// Also re-files every item into the final category list.
import * as THREE from 'three';
import { put, box, rbox, cyl, sph, legs, GLASS, METAL, DARK, artTexture, registerDefs, DEFS, CATS } from './catalog.js';
import { mix, rng } from './materials.js';
import { hc, pivot, bush, pf, CH, GOLD, WH, EM } from './furniture2.js';
import './furniture3.js';

const D = (id, name, cat, w, d, h, color, build, x = {}) => ({ id, name, cat, w, d, h, color, build, ...x });
const MIRR = { metalness: 0.15, roughness: 0.08, emissive: '#8fb0c0', emissiveIntensity: 0.55 };
const CM = { metalness: 0.85, roughness: 0.25 };
const BRASS = { metalness: 0.8, roughness: 0.3 };
const torus = (g, R, r, c, x, y, z, arc = Math.PI * 2, o = {}) => { const m = put(g, new THREE.TorusGeometry(R, r, 8, 28, arc), c, x, y, z, { ...o }); return m; };
const flame = (g, x, y, z) => sph(g, 0.012, '#ffcc66', x, y, z, EM('#ffb23c', 2.5));

registerDefs([
  // ================= Entertainment =================
  D('soundbar', 'Soundbar', 'Entertainment', 1.0, 0.08, 0.07, '#1d1d20', (g, c) => { rbox(g, 1.0, 0.07, 0.08, 0.02, c, 0, 0, 0); for (let i = 0; i < 24; i++) box(g, 0.01, 0.03, 0.005, '#444', -0.46 + i * 0.04, 0.02, 0.042); box(g, 0.03, 0.008, 0.005, '#3dff8a', 0.45, 0.05, 0.042, EM('#3dff8a', 2)); }, { tabletop: true }),
  D('speaker', 'Tower speaker', 'Entertainment', 0.3, 0.3, 1.0, '#26262a', (g, c) => {
    rbox(g, 0.3, 1.0, 0.3, 0.02, c, 0, 0, 0); for (const [y, r] of [[0.75, 0.05], [0.5, 0.09], [0.22, 0.09]]) { hc(g, r + 0.012, 0.02, '#111', 0, y, 0.15, 'z'); hc(g, r, 0.03, '#555', 0, y, 0.155, 'z'); }
  }),
  D('projscreen', 'Projector screen', 'Entertainment', 2.0, 0.08, 1.5, '#f6f6f2', (g, c) => { hc(g, 0.04, 2.1, '#26262a', 0, 1.46, 0.0, 'x'); box(g, 1.96, 1.4, 0.01, c, 0, 0.06, 0.02); box(g, 1.96, 0.04, 0.03, '#26262a', 0, 0.02, 0.02); }, { elev: 1.0 }),
  D('projector', 'Ceiling projector', 'Entertainment', 0.3, 0.3, 0.15, '#e8e8e6', (g, c) => { box(g, 0.3, 0.1, 0.3, c, 0, 0.05, 0); hc(g, 0.05, 0.06, '#222', 0, 0.06, 0.16, 'z'); cyl(g, 0.02, 0.02, 0.05, '#555', 0, 0.0, 0); }, { ceiling: true, noSnap: true, layer: 2 }),
  D('pooltable', 'Pool table', 'Entertainment', 2.4, 1.3, 0.85, '#2f7d4a', (g, c) => {
    box(g, 2.4, 0.18, 1.3, '#4a2f1d', 0, 0.62, 0); box(g, 2.1, 0.03, 1.0, c, 0, 0.8, 0); for (const sx of [-1, 1]) for (const sz of [-1, 1]) { box(g, 0.2, 0.62, 0.2, '#4a2f1d', sx * 1.05, 0, sz * 0.5); cyl(g, 0.06, 0.06, 0.04, '#111', sx * 1.04, 0.8, sz * 0.5); }
    for (const sz of [-1, 1]) cyl(g, 0.055, 0.055, 0.04, '#111', 0, 0.8, sz * 0.5);
    const R = rng(3); for (let i = 0; i < 9; i++) sph(g, 0.028, `hsl(${Math.floor(R() * 360)},70%,50%)`, 0.5 + (i % 3) * 0.05, 0.84, -0.1 + Math.floor(i / 3) * 0.05); sph(g, 0.028, '#fff', -0.5, 0.84, 0);
  }),
  D('gamechair', 'Gaming chair', 'Entertainment', 0.7, 0.7, 1.3, '#1d1d20', (g, c) => {
    for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; const m = box(g, 0.3, 0.03, 0.05, '#222', Math.cos(a) * 0.15, 0.05, Math.sin(a) * 0.15); m.rotation.y = -a; sph(g, 0.03, '#111', Math.cos(a) * 0.29, 0.035, Math.sin(a) * 0.29); }
    cyl(g, 0.035, 0.035, 0.3, METAL, 0, 0.08, 0); rbox(g, 0.55, 0.1, 0.55, 0.04, c, 0, 0.4, 0.02); rbox(g, 0.5, 0.75, 0.12, 0.05, c, 0, 0.5, -0.27); rbox(g, 0.3, 0.25, 0.13, 0.05, c, 0, 1.0, -0.27);
    box(g, 0.08, 0.7, 0.13, '#d63b3b', 0, 0.52, -0.27); for (const sx of [-1, 1]) box(g, 0.06, 0.04, 0.3, '#333', sx * 0.3, 0.65, 0);
  }),
  D('gameconsole', 'Game console', 'Entertainment', 0.3, 0.25, 0.06, '#f4f4f4', (g, c) => { rbox(g, 0.3, 0.06, 0.25, 0.02, c, 0, 0, 0); box(g, 0.1, 0.005, 0.003, '#3b8fff', -0.05, 0.03, 0.126, EM('#3b8fff', 2)); }, { tabletop: true }),

  // ================= Hallway =================
  D('coatstand', 'Coat stand', 'Hallway', 0.5, 0.5, 1.8, '#4a3320', (g, c) => {
    cyl(g, 0.2, 0.22, 0.03, c, 0, 0, 0); cyl(g, 0.02, 0.02, 1.75, c, 0, 0.03, 0); for (let i = 0; i < 4; i++) { const a = i * 1.57 + 0.4; const h = cyl(g, 0.01, 0.01, 0.16, GOLD, Math.cos(a) * 0.07, 1.65, Math.sin(a) * 0.07, BRASS); h.rotation.z = Math.cos(a) * 0.9; h.rotation.x = -Math.sin(a) * 0.9; }
    box(g, 0.3, 0.5, 0.06, '#3b5a7a', 0.1, 1.05, 0.08); cyl(g, 0.12, 0.12, 0.04, '#8a6a4a', 0, 1.8, 0);
  }, { shape: 'round' }),
  D('shoebench', 'Shoe bench', 'Hallway', 1.0, 0.4, 0.55, '#8a6a4a', (g, c) => {
    rbox(g, 1.0, 0.06, 0.4, 0.02, '#c9a46a', 0, 0.45, 0); box(g, 0.04, 0.45, 0.4, c, -0.48, 0, 0); box(g, 0.04, 0.45, 0.4, c, 0.48, 0, 0); box(g, 0.92, 0.02, 0.36, c, 0, 0.1, 0); box(g, 0.92, 0.02, 0.36, c, 0, 0.25, 0);
    for (const [x, y, col] of [[-0.3, 0.12, '#222'], [0.0, 0.12, '#b5523d'], [0.3, 0.12, '#e8e4dc'], [-0.2, 0.27, '#3b5a7a'], [0.25, 0.27, '#222']]) rbox(g, 0.1, 0.07, 0.26, 0.03, col, x, y, 0);
  }),
  D('umbrellastand', 'Umbrella stand', 'Hallway', 0.25, 0.25, 0.6, '#3d3f44', (g, c) => { cyl(g, 0.11, 0.1, 0.4, c, 0, 0, 0, CM); for (const [x, h] of [[-0.03, 0.55], [0.03, 0.5]]) { cyl(g, 0.008, 0.008, h, '#222', x, 0.05, 0); torus(g, 0.02, 0.006, '#222', x + 0.02, h + 0.03, 0, Math.PI); } }, { shape: 'round' }),
  D('fullmirror', 'Full-length mirror', 'Hallway', 0.5, 0.06, 1.7, '#3a2a20', (g, c) => { const f = rbox(g, 0.5, 1.7, 0.03, 0.01, c, 0, 0, 0); box(g, 0.44, 1.64, 0.01, '#e3eef3', 0, 0.03, 0.017, MIRR); box(g, 0.04, 1.3, 0.03, c, 0.0, 0, -0.04).rotation.x = 0.3; }),
  D('doormat', 'Door mat', 'Hallway', 0.8, 0.5, 0.02, '#8a5a33', (g, c) => { box(g, 0.8, 0.02, 0.5, mix(c, -0.2), 0, 0, 0); box(g, 0.74, 0.022, 0.44, c, 0, 0, 0); for (let i = 0; i < 6; i++) box(g, 0.6, 0.024, 0.01, mix(c, 0.3), 0, 0, -0.17 + i * 0.07); }, { noSnap: true, layer: 0 }),
  D('keyholder', 'Key holder', 'Hallway', 0.25, 0.03, 0.15, '#6b4a2f', (g, c) => { box(g, 0.25, 0.15, 0.02, c, 0, 0, 0); for (let i = 0; i < 4; i++) { cyl(g, 0.008, 0.008, 0.03, GOLD, -0.08 + i * 0.053, 0.03, 0.02, BRASS).rotation.x = Math.PI / 2; } box(g, 0.03, 0.05, 0.005, '#c0c0c0', -0.08, 0.02, 0.04); }, { elev: 1.3 }),

  // ================= Balcony / outdoor =================
  D('canechair', 'Cane balcony chair', 'Balcony', 0.6, 0.6, 0.85, '#c9a46a', (g, c) => {
    legs(g, 0.24, 0.24, 0.4, 0.03, '#5a4020'); rbox(g, 0.55, 0.06, 0.55, 0.03, c, 0, 0.4, 0); rbox(g, 0.55, 0.42, 0.05, 0.03, c, 0, 0.44, -0.26).rotation.x = -0.12;
    for (const sx of [-1, 1]) box(g, 0.04, 0.04, 0.4, '#5a4020', sx * 0.28, 0.58, 0); rbox(g, 0.45, 0.07, 0.45, 0.03, '#e8d9b8', 0, 0.46, 0.02);
  }),
  D('baltable', 'Balcony round table', 'Balcony', 0.7, 0.7, 0.55, '#2f2f33', (g, c) => { cyl(g, 0.35, 0.35, 0.03, c, 0, 0.52, 0, CM); for (let i = 0; i < 3; i++) { const a = i * 2.094; cyl(g, 0.015, 0.012, 0.52, c, Math.cos(a) * 0.22, 0, Math.sin(a) * 0.22, CM); } cyl(g, 0.2, 0.2, 0.012, c, 0, 0.18, 0, CM); }, { shape: 'round' }),
  D('balbench', 'Garden bench', 'Balcony', 1.2, 0.5, 0.85, '#8a6a4a', (g, c) => {
    for (let i = 0; i < 4; i++) box(g, 1.2, 0.025, 0.1, c, 0, 0.42, -0.17 + i * 0.115); for (let i = 0; i < 3; i++) box(g, 1.2, 0.08, 0.025, c, 0, 0.55 + i * 0.12, -0.23);
    for (const sx of [-1, 1]) { box(g, 0.04, 0.42, 0.45, '#2f2f33', sx * 0.56, 0, 0); box(g, 0.04, 0.4, 0.04, '#2f2f33', sx * 0.56, 0.42, -0.23); box(g, 0.06, 0.04, 0.4, c, sx * 0.56, 0.6, 0); }
  }),
  D('plantstand', 'Tiered plant stand', 'Balcony', 0.4, 0.4, 1.0, '#2f2f33', (g, c) => {
    cyl(g, 0.015, 0.015, 0.95, c, 0, 0, 0, CM); cyl(g, 0.15, 0.15, 0.012, c, 0, 0, 0, CM);
    for (const [y, r, col, seed] of [[0.22, 0.18, '#c9704a', 1], [0.5, 0.15, '#d8d2c8', 2], [0.8, 0.12, '#b5523d', 3]]) { cyl(g, r, r * 0.75, 0.06, c, 0, y, 0, CM); cyl(g, r * 0.7, r * 0.55, 0.12, col, 0, y + 0.06, 0); bush(g, 0, y + 0.22, 0, r * 0.7, '#3f8a42', seed); }
  }, { shape: 'round' }),
  D('parasol', 'Parasol (umbrella)', 'Balcony', 2.0, 2.0, 2.4, '#e8b04a', (g, c) => {
    cyl(g, 0.2, 0.22, 0.05, '#555', 0, 0, 0); cyl(g, 0.02, 0.02, 2.2, '#8a6a4a', 0, 0.05, 0); const t = cyl(g, 0.03, 1.0, 0.3, c, 0, 2.1, 0, { side: THREE.DoubleSide }, 8); sph(g, 0.03, '#8a6a4a', 0, 2.42, 0);
  }, { shape: 'round' }),
  D('hangplant', 'Hanging planter', 'Balcony', 0.3, 0.3, 0.8, '#c9704a', (g, c) => {
    for (let i = 0; i < 3; i++) { const a = i * 2.094; const ch = cyl(g, 0.004, 0.004, 0.5, '#888', Math.cos(a) * 0.07, 0.3, Math.sin(a) * 0.07); ch.rotation.z = Math.cos(a) * 0.15; ch.rotation.x = -Math.sin(a) * 0.15; }
    cyl(g, 0.13, 0.08, 0.14, c, 0, 0.18, 0); bush(g, 0, 0.3, 0, 0.14, '#4f9a44', 7); for (let i = 0; i < 5; i++) { const a = i * 1.3; cyl(g, 0.006, 0.006, 0.18 + (i % 3) * 0.06, '#3f8a42', Math.cos(a) * 0.12, 0.0, Math.sin(a) * 0.12); }
    cyl(g, 0.004, 0.004, 0.2, '#888', 0, 0.62, 0);
  }, { ceiling: true, noSnap: true, layer: 2, shape: 'round' }),
  D('outsofa', 'Wicker outdoor sofa', 'Balcony', 1.6, 0.8, 0.8, '#6b5a48', (g, c) => {
    rbox(g, 1.6, 0.3, 0.8, 0.05, c, 0, 0.1, 0); rbox(g, 1.6, 0.4, 0.15, 0.05, c, 0, 0.4, -0.33); for (const sx of [-1, 1]) rbox(g, 0.12, 0.25, 0.8, 0.04, c, sx * 0.74, 0.4, 0);
    for (const x of [-0.38, 0.38]) rbox(g, 0.72, 0.14, 0.62, 0.05, '#e8e0d0', x, 0.4, 0.05); for (const x of [-0.5, 0.5]) rbox(g, 0.38, 0.38, 0.1, 0.04, '#3d7a8a', x, 0.52, -0.2).rotation.x = -0.2;
    legs(g, 0.7, 0.34, 0.1, 0.05, '#2b2b2e');
  }),
  D('tubpalm', 'Palm in big pot', 'Balcony', 0.55, 0.55, 1.5, '#3f8a42', (g, c) => {
    cyl(g, 0.25, 0.18, 0.4, '#b9a58c', 0, 0, 0); cyl(g, 0.04, 0.05, 0.8, '#6b4a2f', 0, 0.4, 0); const R = rng(8);
    for (let i = 0; i < 9; i++) { const a = i * 0.7; const f = box(g, 0.08, 0.01, 0.6, mix(c, (R() - 0.5) * 0.25), Math.cos(a) * 0.22, 1.25 - (i % 3) * 0.05, Math.sin(a) * 0.22); f.rotation.y = -a + Math.PI / 2; f.rotation.x = 0.4; }
  }, { shape: 'round' }),
  D('birdcage', 'Bird cage', 'Balcony', 0.35, 0.35, 0.6, '#c9a24b', (g, c) => {
    cyl(g, 0.17, 0.17, 0.02, c, 0, 0.0, 0, BRASS); for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; cyl(g, 0.004, 0.004, 0.36, c, Math.cos(a) * 0.16, 0.02, Math.sin(a) * 0.16, BRASS); }
    cyl(g, 0.01, 0.17, 0.14, c, 0, 0.38, 0, BRASS); torus(g, 0.03, 0.005, c, 0, 0.55, 0, Math.PI * 2, BRASS); sph(g, 0.03, '#f6d23a', 0, 0.1, 0); hc(g, 0.004, 0.3, '#8a6a4a', 0, 0.16, 0, 'x');
  }, { ceiling: true, noSnap: true, layer: 2, shape: 'round' }),

  // ================= Home décor =================
  D('sculpture', 'Abstract sculpture', 'Home décor', 0.3, 0.3, 0.5, '#c9a24b', (g, c) => { cyl(g, 0.12, 0.14, 0.04, '#222', 0, 0, 0); sph(g, 0.1, c, 0, 0.17, 0, BRASS); const t = torus(g, 0.12, 0.025, c, 0, 0.32, 0, Math.PI * 1.5, BRASS); t.rotation.x = Math.PI / 2; t.position.y = 0.34; }, { tabletop: true, shape: 'round' }),
  D('globe', 'Globe', 'Home décor', 0.25, 0.25, 0.35, '#3d7ab0', (g, c) => { cyl(g, 0.07, 0.08, 0.02, '#4a3320', 0, 0, 0); cyl(g, 0.008, 0.008, 0.1, '#4a3320', 0, 0.02, 0); sph(g, 0.11, c, 0, 0.23, 0); for (const [x, y, z, r] of [[0.06, 0.26, 0.07, 0.05], [-0.07, 0.22, 0.06, 0.045], [0.02, 0.3, -0.08, 0.04]]) sph(g, r, '#5a9a52', x, y, z).scale.set(1, 1, 0.3); torus(g, 0.125, 0.006, GOLD, 0, 0.23, 0, Math.PI * 2, BRASS).rotation.y = 0.5; }, { tabletop: true, shape: 'round' }),
  D('bookstack', 'Book stack', 'Home décor', 0.3, 0.2, 0.15, '#8a3b3b', (g, c) => { box(g, 0.3, 0.04, 0.2, c, 0, 0, 0); box(g, 0.27, 0.035, 0.18, '#2f4a6b', 0.01, 0.04, 0); box(g, 0.25, 0.03, 0.17, '#d9b36b', -0.01, 0.075, 0); box(g, 0.22, 0.03, 0.15, '#3f6b4a', 0, 0.105, 0); sph(g, 0.025, '#c9a24b', 0.02, 0.15, 0, BRASS); }, { tabletop: true }),
  D('candles', 'Candle set', 'Home décor', 0.3, 0.15, 0.2, '#f2ead8', (g, c) => { for (const [x, h, r] of [[-0.09, 0.14, 0.03], [0, 0.18, 0.035], [0.09, 0.1, 0.03]]) { cyl(g, r, r, h, c, x, 0, 0); flame(g, x, h + 0.015, 0); } box(g, 0.3, 0.01, 0.14, GOLD, 0, 0, 0, BRASS); }, { tabletop: true }),
  D('sunburst', 'Sunburst mirror', 'Home décor', 0.8, 0.05, 0.8, '#c9a24b', (g, c) => {
    hc(g, 0.22, 0.03, '#e3eef3', 0, 0.4, 0.0, 'z', MIRR); hc(g, 0.25, 0.02, c, 0, 0.4, -0.01, 'z', BRASS);
    for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; const r = box(g, 0.02, 0.16, 0.02, c, 0, 0, -0.005, BRASS); r.position.set(Math.sin(a) * 0.33, 0.4 + Math.cos(a) * 0.33, -0.005); r.rotation.z = -a; }
  }, { elev: 1.4, shape: 'round' }),
  D('toran', 'Toran (door garland)', 'Home décor', 1.0, 0.04, 0.5, '#f0a21a', (g, c) => {
    box(g, 1.0, 0.012, 0.01, '#3f8a42', 0, 0.48, 0); for (let i = 0; i < 9; i++) { const x = -0.45 + i * 0.1, h = 0.18 + (4 - Math.abs(i - 4)) * 0.0 + 0.06 * Math.sin(i * 1.3); cyl(g, 0.003, 0.003, h, '#3f8a42', x, 0.48 - h, 0); sph(g, 0.035, i % 2 ? c : '#e8601a', x, 0.48 - h - 0.02, 0); for (const s of [-1, 1]) { const l = sph(g, 0.03, '#4f9a44', x + s * 0.03, 0.48 - 0.04, 0); l.scale.set(1, 1.6, 0.4); } }
  }, { elev: 2.0 }),
  D('tapestry', 'Wall tapestry', 'Home décor', 1.4, 0.03, 1.0, '#c9704a', (g, c) => {
    hc(g, 0.012, 1.5, '#4a3320', 0, 1.0, 0.0, 'x'); const m = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.98), new THREE.MeshStandardMaterial({ map: artTexture(c), roughness: 1 })); m.position.set(0, 0.5, 0.012); g.add(m);
    for (let i = 0; i < 14; i++) box(g, 0.006, 0.08, 0.006, '#e8d9b8', -0.65 + i * 0.1, -0.06, 0.012);
  }, { elev: 1.0 }),
  D('wallplates', 'Decorative wall plates', 'Home décor', 1.0, 0.04, 0.4, '#3d7a8a', (g, c) => {
    for (const [x, y, r, col] of [[-0.32, 0.2, 0.15, c], [0.0, 0.2, 0.18, '#c9704a'], [0.34, 0.2, 0.14, '#e8d9b8']]) { hc(g, r, 0.02, mix(col, -0.2), x, y, 0.0, 'z'); hc(g, r * 0.8, 0.025, col, x, y, 0.004, 'z'); hc(g, r * 0.3, 0.03, GOLD, x, y, 0.008, 'z', BRASS); }
  }, { elev: 1.5 }),
  D('elephant', 'Elephant showpiece', 'Home décor', 0.35, 0.2, 0.35, '#c9a24b', (g, c) => {
    sph(g, 0.1, c, 0, 0.17, 0, BRASS).scale.set(1.2, 1, 1.5); sph(g, 0.07, c, 0, 0.23, 0.12, BRASS); cyl(g, 0.018, 0.012, 0.14, c, 0, 0.1, 0.18, BRASS); for (const sx of [-1, 1]) { sph(g, 0.04, c, sx * 0.07, 0.24, 0.1, BRASS).scale.set(0.4, 1, 1); cyl(g, 0.025, 0.025, 0.1, c, sx * 0.06, 0, sz(sx) * 0.07, BRASS); cyl(g, 0.025, 0.025, 0.1, c, sx * 0.06, 0, -sz(sx) * 0.07, BRASS); }
    box(g, 0.2, 0.012, 0.08, '#b5523d', 0, 0.27, 0.0);
    function sz(s) { return 0.07; }
  }, { tabletop: true }),
  D('urli', 'Urli (brass bowl)', 'Home décor', 0.5, 0.5, 0.2, '#c9a24b', (g, c) => {
    cyl(g, 0.25, 0.17, 0.12, c, 0, 0, 0, { ...BRASS, side: THREE.DoubleSide }, 36); cyl(g, 0.22, 0.22, 0.01, '#8fd0ea', 0, 0.1, 0, { transparent: true, opacity: 0.6 });
    for (let i = 0; i < 12; i++) { const a = i * 0.9, r = 0.06 + (i % 4) * 0.045; sph(g, 0.03, ['#f0a21a', '#e8504a', '#f6e58d'][i % 3], Math.cos(a) * r, 0.11, Math.sin(a) * r).scale.y = 0.4; } cyl(g, 0.025, 0.02, 0.03, '#f2ead8', 0, 0.1, 0); flame(g, 0, 0.14, 0);
  }, { tabletop: true, shape: 'round' }),
  D('floorlantern', 'Floor lantern', 'Home décor', 0.3, 0.3, 0.5, '#2f2f33', (g, c) => {
    box(g, 0.3, 0.03, 0.3, c, 0, 0, 0); for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(g, 0.025, 0.38, 0.025, c, sx * 0.13, 0.03, sz * 0.13);
    box(g, 0.24, 0.34, 0.24, '#ffe3a0', 0, 0.05, 0, { ...EM('#ffb23c', 0.9), transparent: true, opacity: 0.85 }); cyl(g, 0.01, 0.17, 0.08, c, 0, 0.41, 0, undefined, 4).rotation.y = Math.PI / 4; torus(g, 0.04, 0.007, c, 0, 0.5, 0, Math.PI);
  }),
  D('decorbowl', 'Decor bowl', 'Home décor', 0.3, 0.3, 0.12, '#d8d2c8', (g, c) => { cyl(g, 0.15, 0.08, 0.1, c, 0, 0, 0, { side: THREE.DoubleSide }, 32); for (const [x, z, col] of [[-0.05, 0, '#c9704a'], [0.05, 0.03, '#3d7a8a'], [0, -0.05, '#c9a24b'], [0.07, -0.04, '#8a3b3b']]) sph(g, 0.04, col, x, 0.08, z); }, { tabletop: true, shape: 'round' }),
  D('cactus', 'Cactus pot', 'Home décor', 0.15, 0.15, 0.25, '#4f8a4a', (g, c) => { cyl(g, 0.06, 0.045, 0.08, '#c9704a', 0, 0, 0); cyl(g, 0.03, 0.03, 0.15, c, 0, 0.08, 0); sph(g, 0.03, c, 0, 0.23, 0); cyl(g, 0.012, 0.012, 0.06, c, 0.045, 0.14, 0).rotation.z = 0.0; sph(g, 0.012, c, 0.045, 0.2, 0); }, { tabletop: true, shape: 'round' }),
  D('bonsai', 'Bonsai', 'Home décor', 0.35, 0.3, 0.35, '#3f7a3a', (g, c) => { box(g, 0.3, 0.05, 0.2, '#6b4a2f', 0, 0, 0); cyl(g, 0.02, 0.03, 0.15, '#5a4030', 0, 0.05, 0); bush(g, 0, 0.26, 0, 0.1, c, 4); bush(g, 0.08, 0.2, 0.02, 0.06, c, 5); box(g, 0.28, 0.006, 0.18, '#7a9a5a', 0, 0.05, 0); }, { tabletop: true }),
  D('tabvase', 'Table vase with flowers', 'Home décor', 0.2, 0.2, 0.3, '#3d7ab0', (g, c) => { cyl(g, 0.05, 0.07, 0.14, c, 0, 0, 0); cyl(g, 0.04, 0.05, 0.03, mix(c, 0.2), 0, 0.14, 0); const R = rng(2); for (let i = 0; i < 5; i++) { const a = i * 1.26; cyl(g, 0.003, 0.003, 0.15, '#3a6a2c', Math.cos(a) * 0.03, 0.15, Math.sin(a) * 0.03); sph(g, 0.03, ['#e8504a', '#f08cb0', '#ffd23a'][i % 3], Math.cos(a) * 0.045, 0.3, Math.sin(a) * 0.045); } }, { tabletop: true, shape: 'round' }),
  D('photostand', 'Table photo frame', 'Home décor', 0.2, 0.05, 0.25, '#7aa6c2', (g, c) => { pf(g, 0.2, 0.25, 0, 0, '#3a2a20', c); box(g, 0.03, 0.2, 0.01, '#3a2a20', 0, 0.02, -0.03).rotation.x = 0.4; }, { tabletop: true }),

  // ================= Lighting =================
  D('chandelier', 'Crystal chandelier', 'Lighting', 0.9, 0.9, 0.7, '#e8d9a8', (g, c) => {
    cyl(g, 0.006, 0.006, 0.3, '#888', 0, 0.45, 0); cyl(g, 0.05, 0.05, 0.2, GOLD, 0, 0.3, 0, BRASS); sph(g, 0.06, GOLD, 0, 0.28, 0, BRASS); const R = rng(5);
    for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; const arm = hc(g, 0.008, 0.38, GOLD, Math.cos(a) * 0.19, 0.27, Math.sin(a) * 0.19, 'x', BRASS); arm.rotation.set(0, -a, Math.PI / 2); sph(g, 0.04, '#fff6dd', Math.cos(a) * 0.38, 0.32, Math.sin(a) * 0.38, EM('#ffe39a', 1.6)); for (let k = 0; k < 3; k++) sph(g, 0.015, '#dff3fb', Math.cos(a) * (0.1 + k * 0.1), 0.16 - k * 0.03, Math.sin(a) * (0.1 + k * 0.1), { transparent: true, opacity: 0.7, roughness: 0.05 }); }
    cyl(g, 0.03, 0.0, 0.14, '#dff3fb', 0, 0.12, 0, { transparent: true, opacity: 0.7 });
  }, { ceiling: true, noSnap: true, layer: 2, shape: 'round' }),
  D('sconce', 'Wall sconce', 'Lighting', 0.15, 0.15, 0.25, '#e8d9a8', (g, c) => { box(g, 0.08, 0.2, 0.015, GOLD, 0, 0.02, -0.065, BRASS); hc(g, 0.008, 0.12, GOLD, 0, 0.1, -0.01, 'z', BRASS); cyl(g, 0.045, 0.07, 0.12, c, 0, 0.1, 0.04, EM('#ffd98a', 0.7)); }, { elev: 1.7 }),
  D('arclamp', 'Arc floor lamp', 'Lighting', 0.5, 1.2, 1.9, '#f1e3bd', (g, c) => {
    box(g, 0.3, 0.1, 0.3, '#e8e6e0', 0, 0, -0.45); cyl(g, 0.012, 0.012, 1.2, '#555', 0, 0.1, -0.45, CM);
    const arc = torus(g, 0.275, 0.012, '#555', 0, 1.3, -0.175, Math.PI, CM); arc.rotation.y = Math.PI / 2;
    cyl(g, 0.12, 0.2, 0.25, c, 0, 1.05, 0.1, EM('#ffd98a', 0.6));
  }, { noSnap: true }),
  D('desklamp', 'Desk lamp', 'Lighting', 0.2, 0.2, 0.45, '#2f2f33', (g, c) => { cyl(g, 0.07, 0.08, 0.02, c, 0, 0, 0); cyl(g, 0.008, 0.008, 0.25, c, 0, 0.02, 0); const a = cyl(g, 0.008, 0.008, 0.22, c, 0.05, 0.25, 0); a.rotation.z = -0.9; cyl(g, 0.03, 0.07, 0.08, '#e8e6e0', 0.11, 0.3, 0, EM('#fff2c4', 0.5)).rotation.z = -0.5; }, { tabletop: true }),
  D('lanternpend', 'Lantern pendant', 'Lighting', 0.3, 0.3, 0.9, '#2f2f33', (g, c) => { cyl(g, 0.005, 0.005, 0.5, '#111', 0, 0.4, 0); cyl(g, 0.12, 0.09, 0.06, c, 0, 0.35, 0, undefined, 6); cyl(g, 0.1, 0.1, 0.28, '#ffe3a0', 0, 0.07, 0, { ...EM('#ffb23c', 0.8), transparent: true, opacity: 0.85 }, 6); cyl(g, 0.1, 0.12, 0.04, c, 0, 0.03, 0, undefined, 6); }, { ceiling: true, noSnap: true, layer: 2, shape: 'round' }),
  D('trackspot', 'Track spot lights', 'Lighting', 1.0, 0.06, 0.14, '#26262a', (g, c) => { box(g, 1.0, 0.025, 0.04, c, 0, 0.115, 0); for (const x of [-0.35, 0, 0.35]) { box(g, 0.02, 0.05, 0.02, c, x, 0.07, 0); const s = cyl(g, 0.03, 0.04, 0.08, c, x, 0.0, 0); s.rotation.x = 0.25; sph(g, 0.025, '#fff6dd', x, 0.0, 0.01, EM('#fff6dd', 2)); } }, { ceiling: true, noSnap: true, layer: 2 }),
  D('domelight', 'Dome ceiling light', 'Lighting', 0.4, 0.4, 0.12, '#fffaf0', (g, c) => { const m = put(g, new THREE.SphereGeometry(0.2, 24, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), c, 0, 0.12, 0, { ...EM('#fffaf0', 0.9), side: THREE.DoubleSide }); m.scale.y = 0.6; cyl(g, 0.2, 0.2, 0.02, '#ddd', 0, 0.1, 0); }, { ceiling: true, noSnap: true, layer: 2, shape: 'round' }),
  D('fairylights', 'Fairy lights', 'Lighting', 1.5, 0.05, 0.12, '#ffe3a0', (g, c) => { for (let i = 0; i < 16; i++) { const x = -0.7 + i * 0.093, y = 0.1 - 0.08 * Math.sin((i / 15) * Math.PI); sph(g, 0.014, c, x, y, 0, EM('#ffcc66', 2.5)); } box(g, 1.5, 0.004, 0.004, '#333', 0, 0.1, 0); }, { elev: 2.2 }),

  // ================= Electronics =================
  D('laptop', 'Laptop', 'Electronics', 0.35, 0.25, 0.25, '#b9bec4', (g, c) => { box(g, 0.34, 0.015, 0.24, c, 0, 0, 0, CM); box(g, 0.28, 0.002, 0.1, '#222', 0, 0.016, 0.03); const s = box(g, 0.34, 0.23, 0.01, c, 0, 0.0, -0.12, CM); s.rotation.x = -0.25; s.position.y = 0.13; s.position.z = -0.14; box(g, 0.3, 0.19, 0.002, '#101820', 0, 0.0, 0, EM('#3b8fff', 0.4)).position.set(0, 0.13, -0.13); }, { tabletop: true }),
  D('printer', 'Printer', 'Electronics', 0.4, 0.35, 0.2, '#e8e8e6', (g, c) => { rbox(g, 0.4, 0.15, 0.35, 0.02, c, 0, 0, 0); box(g, 0.36, 0.05, 0.3, '#d6d6d4', 0, 0.15, -0.02); box(g, 0.3, 0.004, 0.12, '#fff', 0, 0.2, 0.05); box(g, 0.05, 0.02, 0.005, '#3dff8a', 0.15, 0.1, 0.177, EM('#3dff8a', 1.5)); }, { tabletop: true }),
  D('router', 'Wi-Fi router', 'Electronics', 0.2, 0.15, 0.2, '#1d1d20', (g, c) => { rbox(g, 0.2, 0.03, 0.14, 0.01, c, 0, 0, 0); for (const x of [-0.08, 0.08]) cyl(g, 0.006, 0.006, 0.18, c, x, 0.02, -0.04); sph(g, 0.006, '#3dff8a', 0, 0.02, 0.071, EM('#3dff8a', 2)); }, { tabletop: true }),
  D('airpurifier', 'Air purifier', 'Electronics', 0.3, 0.25, 0.6, '#f2f2f0', (g, c) => { rbox(g, 0.3, 0.6, 0.25, 0.04, c, 0, 0, 0); for (let i = 0; i < 8; i++) box(g, 0.2, 0.006, 0.004, '#aaa', 0, 0.3 + i * 0.02, 0.127); box(g, 0.1, 0.03, 0.004, '#3dff8a', 0, 0.12, 0.127, EM('#3dff8a', 1.5)); }),
  D('tablefan', 'Table fan', 'Electronics', 0.35, 0.2, 0.4, '#e8e8e6', (g, c) => { cyl(g, 0.08, 0.09, 0.03, c, 0, 0, 0); cyl(g, 0.015, 0.015, 0.18, c, 0, 0.03, 0); hc(g, 0.16, 0.02, '#ccc', 0, 0.3, 0.05, 'z').material.wireframe = true; hc(g, 0.04, 0.06, c, 0, 0.3, -0.04, 'z'); const hub = new THREE.Group(); hub.position.set(0, 0.3, 0.02); g.add(hub); g.userData.spin = { obj: hub, axis: 'z', speed: 22 }; for (let i = 0; i < 3; i++) { const b = box(hub, 0.14, 0.003, 0.05, '#bcd', 0, 0, 0); b.position.set(Math.cos(i * 2.094) * 0.06, Math.sin(i * 2.094) * 0.06, 0); b.rotation.z = i * 2.094; } }, { tabletop: true }),
  D('pedfan', 'Pedestal fan', 'Electronics', 0.45, 0.45, 1.3, '#d8d6d0', (g, c) => { cyl(g, 0.2, 0.22, 0.03, '#444', 0, 0, 0); cyl(g, 0.02, 0.02, 1.0, c, 0, 0.03, 0); hc(g, 0.2, 0.02, '#bbb', 0, 1.1, 0.06, 'z').material.wireframe = true; hc(g, 0.05, 0.08, c, 0, 1.1, -0.05, 'z'); const hub = new THREE.Group(); hub.position.set(0, 1.1, 0.03); g.add(hub); g.userData.spin = { obj: hub, axis: 'z', speed: 22 }; for (let i = 0; i < 3; i++) { const b = box(hub, 0.18, 0.003, 0.06, '#bcd', 0, 0, 0); b.position.set(Math.cos(i * 2.094) * 0.08, Math.sin(i * 2.094) * 0.08, 0); b.rotation.z = i * 2.094; } }, { shape: 'round' }),
  D('inverter', 'Inverter / UPS', 'Electronics', 0.4, 0.25, 0.5, '#2f3a4a', (g, c) => { rbox(g, 0.4, 0.5, 0.25, 0.02, c, 0, 0, 0); box(g, 0.2, 0.06, 0.005, '#101820', 0, 0.38, 0.126, EM('#3b8fff', 0.8)); for (let i = 0; i < 3; i++) sph(g, 0.012, ['#3dff8a', '#ffcc66', '#ff5a5a'][i], -0.1 + i * 0.05, 0.28, 0.13, EM(['#3dff8a', '#ffcc66', '#ff5a5a'][i], 1.5)); }),
  D('waterdisp', 'Water dispenser', 'Electronics', 0.35, 0.35, 1.0, '#e8e8e6', (g, c) => { rbox(g, 0.35, 0.95, 0.35, 0.03, c, 0, 0, 0); cyl(g, 0.12, 0.12, 0.3, '#8fd0ea', 0, 0.95, 0, { transparent: true, opacity: 0.55 }); box(g, 0.03, 0.04, 0.05, '#3b8fff', -0.06, 0.62, 0.19); box(g, 0.03, 0.04, 0.05, '#ff5a5a', 0.06, 0.62, 0.19); box(g, 0.25, 0.01, 0.12, '#444', 0, 0.35, 0.15); }, { shape: 'round' }),
  D('robotvac', 'Robot vacuum', 'Electronics', 0.35, 0.35, 0.09, '#26262a', (g, c) => { cyl(g, 0.175, 0.175, 0.08, c, 0, 0.0, 0, { roughness: 0.3 }, 36); cyl(g, 0.05, 0.05, 0.01, '#555', 0, 0.08, 0); sph(g, 0.008, '#3dff8a', 0.1, 0.08, 0.08, EM('#3dff8a', 2)); }, { shape: 'round', noSnap: true }),
  D('cctv', 'CCTV camera', 'Electronics', 0.1, 0.18, 0.1, '#e8e8e6', (g, c) => { box(g, 0.05, 0.05, 0.02, '#aaa', 0, 0.02, -0.08); hc(g, 0.012, 0.1, '#aaa', 0, 0.045, -0.04, 'z'); hc(g, 0.035, 0.12, c, 0, 0.06, 0.04, 'z'); hc(g, 0.022, 0.02, '#111', 0, 0.06, 0.105, 'z'); }, { elev: 2.3 }),

  // ================= Prayer room =================
  D('wallmandir', 'Wall-mounted mandir', 'Prayer room', 0.7, 0.25, 0.8, '#8a5a33', (g, c) => {
    const dk = mix(c, -0.25); box(g, 0.7, 0.04, 0.25, dk, 0, 0, 0); box(g, 0.64, 0.6, 0.02, '#f0d9a8', 0, 0.04, -0.115); for (const x of [-0.31, 0.31]) box(g, 0.04, 0.6, 0.22, c, x, 0.04, 0);
    box(g, 0.7, 0.04, 0.25, dk, 0, 0.64, 0); const p = cyl(g, 0.01, 0.3, 0.12, c, 0, 0.68, 0, undefined, 4); p.rotation.y = Math.PI / 4; p.scale.set(1.45, 1, 0.8); sph(g, 0.025, GOLD, 0, 0.8, 0, BRASS);
    cyl(g, 0.07, 0.09, 0.04, GOLD, 0, 0.04, -0.03, BRASS); cyl(g, 0.02, 0.06, 0.18, '#e6b84d', 0, 0.08, -0.03, BRASS); sph(g, 0.034, '#e6b84d', 0, 0.28, -0.03, BRASS);
    for (const x of [-0.18, 0.18]) { cyl(g, 0.03, 0.025, 0.02, GOLD, x, 0.04, 0.05, BRASS); flame(g, x, 0.07, 0.05); }
  }, { elev: 1.2 }),
  D('ganesha', 'Ganesha idol', 'Prayer room', 0.2, 0.15, 0.28, '#d4a93c', (g, c) => {
    cyl(g, 0.08, 0.09, 0.02, '#7a5233', 0, 0, 0); sph(g, 0.06, c, 0, 0.1, 0, BRASS).scale.set(1, 1.1, 0.9); sph(g, 0.045, c, 0, 0.2, 0.01, BRASS); for (const sx of [-1, 1]) sph(g, 0.03, c, sx * 0.05, 0.21, 0, BRASS).scale.set(0.5, 1.1, 1); cyl(g, 0.012, 0.01, 0.07, c, 0, 0.13, 0.05, BRASS); box(g, 0.05, 0.05, 0.03, c, 0, 0.25, 0, BRASS);
  }, { tabletop: true, shape: 'round' }),
  D('diyastand', 'Brass deepam stand', 'Prayer room', 0.35, 0.35, 1.2, '#c9a24b', (g, c) => {
    cyl(g, 0.15, 0.17, 0.04, c, 0, 0, 0, BRASS); cyl(g, 0.02, 0.03, 1.0, c, 0, 0.04, 0, BRASS); for (const y of [0.3, 0.6, 0.9]) torus(g, 0.03, 0.01, c, 0, y, 0, Math.PI * 2, BRASS).rotation.x = Math.PI / 2;
    for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; const x = Math.cos(a) * 0.14, z = Math.sin(a) * 0.14; hc(g, 0.006, 0.14, c, x / 2, 1.0, z / 2, 'x', BRASS).rotation.set(0, -a, Math.PI / 2); cyl(g, 0.035, 0.02, 0.03, c, x, 1.0, z, BRASS); flame(g, x, 1.05, z); }
    cyl(g, 0.04, 0.03, 0.04, c, 0, 1.0, 0, BRASS); flame(g, 0, 1.07, 0);
  }, { shape: 'round' }),
  D('poojastool', 'Pooja stool (pidi)', 'Prayer room', 0.4, 0.3, 0.2, '#8a5a33', (g, c) => { rbox(g, 0.4, 0.05, 0.3, 0.02, c, 0, 0.14, 0); for (const sx of [-1, 1]) box(g, 0.05, 0.14, 0.26, mix(c, -0.2), sx * 0.16, 0, 0); box(g, 0.32, 0.02, 0.02, GOLD, 0, 0.19, 0.14, BRASS); }),
  D('incense', 'Incense holder', 'Prayer room', 0.1, 0.1, 0.2, '#c9a24b', (g, c) => { box(g, 0.1, 0.012, 0.04, c, 0, 0, 0, BRASS); for (let i = 0; i < 3; i++) { const s = cyl(g, 0.002, 0.002, 0.18, '#7a5233', -0.03 + i * 0.03, 0.012, 0); s.rotation.z = 0.25; sph(g, 0.005, '#ff6a3a', -0.03 + i * 0.03 + 0.04, 0.19, 0, EM('#ff4a1a', 2)); } }, { tabletop: true }),
  D('thali', 'Pooja thali', 'Prayer room', 0.3, 0.3, 0.06, '#c9a24b', (g, c) => { cyl(g, 0.15, 0.12, 0.02, c, 0, 0, 0, BRASS, 36); cyl(g, 0.03, 0.025, 0.025, c, 0, 0.02, 0, BRASS); flame(g, 0, 0.055, 0); for (let i = 0; i < 8; i++) { const a = i * 0.8, r = 0.07 + (i % 3) * 0.025; sph(g, 0.017, ['#f0a21a', '#e8504a', '#f6e58d'][i % 3], Math.cos(a) * r, 0.03, Math.sin(a) * r).scale.y = 0.5; } cyl(g, 0.018, 0.018, 0.012, '#d63b3b', 0.1, 0.02, 0.08); }, { tabletop: true, shape: 'round' }),
]);

// ---------------------------------------------------------------- final category assignment
CATS.splice(0, CATS.length, 'Living room', 'Dining', 'Bedroom', 'Kitchen', 'Bathroom', 'Baby & kid', 'Home office', 'Entertainment', 'Hallway', 'Balcony', 'Home décor', 'Lighting', 'Electronics', 'Prayer room');
const RECAT = {
  lamp: 'Lighting', pendant: 'Lighting', tablelamp: 'Lighting', tubelight: 'Lighting', bulb: 'Lighting', ledpanel: 'Lighting',
  ceilingfan: 'Electronics', ac: 'Electronics', cooler: 'Electronics', washer: 'Electronics', switchboard: 'Electronics', tv: 'Entertainment',
  clock: 'Home décor', frame: 'Home décor', frameset: 'Home décor', wallshelf: 'Home décor', painting: 'Home décor', mirror: 'Home décor', plant: 'Home décor',
  snakeplant: 'Home décor', moneyplant: 'Home décor', vase: 'Home décor', fishbowl: 'Home décor', aquarium: 'Home décor', curtain: 'Home décor',
  mandir: 'Prayer room', tulsi: 'Prayer room', jhula: 'Balcony', planter: 'Balcony', clothstand: 'Balcony',
  rug: 'Living room', desk: 'Home office', pctable: 'Home office', officechair: 'Home office', stool: 'Kitchen',
};
for (const d of DEFS) if (RECAT[d.id]) d.cat = RECAT[d.id];
