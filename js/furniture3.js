// More models: living, dining, bedroom, kitchen, bathroom, baby & kid, home office.
import * as THREE from 'three';
import { put, box, rbox, cyl, sph, legs, GLASS, METAL, DARK, registerDefs } from './catalog.js';
import { mix, rng } from './materials.js';
import { hc, pivot, bush, CH, GOLD, WH, EM } from './furniture2.js';

const D = (id, name, cat, w, d, h, color, build, x = {}) => ({ id, name, cat, w, d, h, color, build, ...x });
const MIRR = { metalness: 0.15, roughness: 0.08, emissive: '#8fb0c0', emissiveIntensity: 0.55 };
const CM = { metalness: 0.85, roughness: 0.25 };

const tableBuild = (W, Dp, H = 0.75) => (g, c) => { rbox(g, W, 0.05, Dp, 0.02, c, 0, H - 0.05, 0); legs(g, W / 2 - 0.1, Dp / 2 - 0.08, H - 0.05, 0.07, mix(c, -0.25)); };

registerDefs([
  // ================= Living room =================
  D('sofaL', 'L-shaped sofa', 'Living room', 2.6, 1.7, 0.85, '#8f9aa6', (g, c) => {
    const dk = mix(c, -0.1), lt = mix(c, 0.06);
    rbox(g, 2.6, 0.28, 0.9, 0.06, c, 0, 0.12, -0.4); rbox(g, 0.9, 0.28, 0.8, 0.06, c, -0.85, 0.12, 0.45);
    rbox(g, 2.6, 0.45, 0.22, 0.08, c, 0, 0.4, -0.74); rbox(g, 0.22, 0.5, 1.7, 0.07, dk, 1.19, 0.12, 0); rbox(g, 0.22, 0.5, 0.8, 0.07, dk, -1.29, 0.12, 0.45);
    for (const x of [-0.05, 0.6]) rbox(g, 0.62, 0.14, 0.6, 0.05, lt, x, 0.4, -0.38);
    rbox(g, 0.78, 0.14, 0.74, 0.05, lt, -0.85, 0.4, 0.42);
    for (const [x, z, col] of [[0.95, -0.5, mix(c, 0.35)], [-1.1, -0.55, mix(c, -0.25)]]) rbox(g, 0.4, 0.4, 0.12, 0.05, col, x, 0.5, z).rotation.x = -0.25;
    for (const [x, z] of [[-1.25, 0.8], [1.15, 0.4], [-1.25, -0.8], [1.15, -0.8]]) cyl(g, 0.03, 0.022, 0.12, '#3b2b20', x, 0, z);
  }),
  D('recliner', 'Recliner chair', 'Living room', 0.9, 1.0, 1.0, '#6b4f3a', (g, c) => {
    rbox(g, 0.9, 0.3, 0.95, 0.07, c, 0, 0.1, 0); const b = rbox(g, 0.86, 0.75, 0.22, 0.08, c, 0, 0.35, -0.38); b.rotation.x = -0.22;
    for (const sx of [-1, 1]) rbox(g, 0.18, 0.5, 0.9, 0.07, mix(c, -0.12), sx * 0.36, 0.1, 0);
    const f = rbox(g, 0.62, 0.1, 0.42, 0.04, mix(c, 0.08), 0, 0.2, 0.62); f.rotation.x = 0.12; cyl(g, 0.02, 0.02, 0.1, DARK, 0, 0, 0);
  }),
  D('diwan', 'Diwan (daybed)', 'Living room', 1.9, 0.9, 0.7, '#a02f3a', (g, c) => {
    box(g, 1.9, 0.3, 0.9, '#7a5233', 0, 0.08, 0); rbox(g, 1.82, 0.14, 0.84, 0.05, c, 0, 0.38, 0);
    hc(g, 0.13, 1.76, mix(c, -0.25), 0, 0.58, -0.33, 'x'); hc(g, 0.11, 0.7, mix(c, -0.25), -0.84, 0.55, 0.05, 'z'); hc(g, 0.11, 0.7, mix(c, -0.25), 0.84, 0.55, 0.05, 'z');
    for (const x of [-0.5, 0.5]) { rbox(g, 0.38, 0.36, 0.1, 0.04, GOLD, x, 0.52, -0.2).rotation.x = -0.3; }
    legs(g, 0.88, 0.4, 0.08, 0.06, '#4a3320');
  }),
  D('consoleT', 'Console table', 'Hallway', 1.2, 0.35, 0.8, '#7b5a40', (g, c) => {
    rbox(g, 1.2, 0.04, 0.35, 0.015, c, 0, 0.76, 0); box(g, 1.1, 0.02, 0.3, mix(c, -0.1), 0, 0.22, 0); legs(g, 0.55, 0.14, 0.76, 0.04, mix(c, -0.3));
    box(g, 1.1, 0.1, 0.01, mix(c, -0.2), 0, 0.66, 0.15);
  }),
  D('beanbag', 'Bean bag', 'Living room', 0.8, 0.8, 0.6, '#d9602b', (g, c) => { sph(g, 0.4, c, 0, 0.28, 0).scale.set(1, 0.7, 1); sph(g, 0.3, mix(c, 0.1), 0, 0.5, -0.12).scale.set(1, 0.7, 0.8); }, { shape: 'round' }),
  D('displaycab', 'Display cabinet', 'Living room', 1.0, 0.4, 1.9, '#6b4f3a', (g, c) => {
    box(g, 1.0, 0.6, 0.4, c, 0, 0, 0); for (const sx of [-1, 1]) box(g, 0.03, 1.3, 0.4, c, sx * 0.485, 0.6, 0);
    box(g, 1.0, 0.03, 0.4, c, 0, 1.87, 0); box(g, 0.94, 1.27, 0.01, mix(c, -0.3), 0, 0.6, -0.195);
    for (const y of [0.9, 1.2, 1.5]) box(g, 0.94, 0.012, 0.38, '#bfe0f0', 0, y, 0.0, GLASS);
    box(g, 0.94, 1.27, 0.01, '#bfe0f0', 0, 0.6, 0.2, GLASS); box(g, 0.01, 0.55, 0.01, '#222', 0, 0.03, 0.202);
    for (const [x, y] of [[-0.25, 0.6], [0.1, 0.9], [0.3, 1.2], [-0.2, 1.5]]) { cyl(g, 0.05, 0.04, 0.14, mix('#d9b36b', (x + y) % 1 * 0.3), x, y + 0.012, 0); }
    box(g, 0.9, 0.012, 0.02, '#fff6dd', 0, 1.83, 0.15, EM('#fff6dd', 1.4));
  }),
  D('centerGlass', 'Glass centre table', 'Living room', 1.2, 0.7, 0.42, '#bfe0f0', (g, c) => {
    box(g, 1.2, 0.02, 0.7, c, 0, 0.4, 0, GLASS); box(g, 1.14, 0.02, 0.64, '#bfe0f0', 0, 0.15, 0, GLASS);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) cyl(g, 0.015, 0.015, 0.4, GOLD, sx * 0.55, 0, sz * 0.3, CM);
    box(g, 1.2, 0.015, 0.02, GOLD, 0, 0.395, 0.34, CM); box(g, 1.2, 0.015, 0.02, GOLD, 0, 0.395, -0.34, CM);
  }),
  D('eggchair', 'Hanging egg chair', 'Living room', 0.9, 0.8, 2.0, '#caa874', (g, c) => {
    const m = put(g, new THREE.SphereGeometry(0.45, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.62), c, 0, 0.95, 0, { side: THREE.DoubleSide, roughness: 0.9 }); m.rotation.x = -Math.PI / 2; m.scale.set(0.95, 0.95, 1);
    sph(g, 0.3, '#f1e6d2', 0, 0.62, 0.05).scale.set(1, 0.3, 1); cyl(g, 0.01, 0.01, 0.9, '#bbb', 0, 1.1, -0.05); box(g, 0.6, 0.04, 0.04, '#3a2a20', 0, 1.97, -0.05);
  }),

  // ================= Dining =================
  D('dtable6', '6-seater dining table', 'Dining', 2.2, 1.0, 0.75, '#7a5a3e', tableBuild(2.2, 1.0)),
  D('dtableG', 'Glass dining table', 'Dining', 1.6, 0.9, 0.75, '#bfe0f0', (g, c) => {
    box(g, 1.6, 0.02, 0.9, c, 0, 0.73, 0, GLASS); box(g, 0.1, 0.72, 0.8, '#2b2b2e', 0, 0, 0); box(g, 1.2, 0.04, 0.5, '#2b2b2e', 0, 0, 0);
  }),
  D('dbench', 'Dining bench', 'Dining', 1.4, 0.4, 0.45, '#8a6a4a', (g, c) => { rbox(g, 1.4, 0.06, 0.4, 0.02, c, 0, 0.39, 0); legs(g, 0.62, 0.15, 0.39, 0.05, mix(c, -0.3)); box(g, 1.2, 0.03, 0.04, mix(c, -0.3), 0, 0.2, 0); }),
  D('crockery', 'Crockery unit', 'Dining', 1.2, 0.45, 1.9, '#7b5a40', (g, c) => {
    box(g, 1.2, 0.8, 0.45, c, 0, 0, 0); for (const x of [-0.3, 0.3]) { box(g, 0.01, 0.7, 0.01, '#222', x, 0.05, 0.226); sph(g, 0.014, GOLD, x + 0.07, 0.4, 0.235); }
    for (const sx of [-1, 1]) box(g, 0.03, 1.1, 0.45, c, sx * 0.585, 0.8, 0); box(g, 1.2, 0.03, 0.45, c, 0, 1.87, 0); box(g, 1.14, 1.07, 0.01, mix(c, -0.3), 0, 0.8, -0.2);
    for (const y of [1.1, 1.4]) box(g, 1.14, 0.012, 0.4, '#bfe0f0', 0, y, 0, GLASS);
    box(g, 1.14, 1.07, 0.01, '#bfe0f0', 0, 0.8, 0.22, GLASS);
    for (const [x, y] of [[-0.4, 0.8], [-0.1, 0.8], [0.3, 1.1], [-0.3, 1.1], [0.1, 1.4], [0.4, 1.4]]) cyl(g, 0.09, 0.06, 0.02, '#f4f1ea', x, y + 0.012, 0).rotation.x = 0.0;
  }),
  D('barcounter', 'Bar counter', 'Dining', 1.6, 0.55, 1.1, '#3b3f46', (g, c) => {
    box(g, 1.5, 1.0, 0.3, c, 0, 0, -0.1); box(g, 1.6, 0.05, 0.55, '#d9d4c9', 0, 1.0, 0); hc(g, 0.015, 1.4, CH, 0, 0.25, 0.18, 'x', CM);
    for (let i = 0; i < 5; i++) box(g, 0.012, 0.9, 0.01, '#555', -0.6 + i * 0.3, 0.05, 0.06);
  }),
  D('dchair2', 'Cushioned dining chair', 'Dining', 0.5, 0.55, 0.95, '#6b8f8a', (g, c) => {
    legs(g, 0.2, 0.22, 0.45, 0.04, '#2f2f33'); rbox(g, 0.5, 0.1, 0.5, 0.04, c, 0, 0.45, 0.02); rbox(g, 0.48, 0.45, 0.07, 0.04, c, 0, 0.52, -0.22);
  }),

  // ================= Bedroom =================
  D('bedKing', 'King bed', 'Bedroom', 1.8, 2.1, 1.1, '#b5a58c', (g, c) => {
    box(g, 1.8, 0.3, 2.1, '#5a4636', 0, 0.1, 0); rbox(g, 1.72, 0.24, 2.0, 0.06, '#f2f0ec', 0, 0.4, 0.03); rbox(g, 1.74, 0.06, 1.3, 0.02, c, 0, 0.62, 0.4);
    rbox(g, 1.9, 1.1, 0.12, 0.04, '#5a4636', 0, 0, -1.02); for (let i = -2; i <= 2; i++) box(g, 0.01, 0.6, 0.015, mix('#5a4636', 0.25), i * 0.3, 0.35, -0.955);
    for (const x of [-0.45, 0.45]) { rbox(g, 0.62, 0.14, 0.4, 0.05, '#fff', x, 0.64, -0.75); rbox(g, 0.5, 0.12, 0.3, 0.05, mix(c, 0.3), x, 0.76, -0.68); }
    rbox(g, 1.74, 0.08, 0.4, 0.03, mix(c, -0.2), 0, 0.66, 0.1);
  }, { back: 0.12 }),
  D('wardSlide', 'Sliding wardrobe', 'Bedroom', 2.0, 0.65, 2.3, '#d6cfc3', (g, c) => {
    box(g, 2.0, 2.3, 0.65, c, 0, 0, 0); for (const [x, z] of [[-0.5, 0.33], [0.5, 0.345]]) box(g, 0.98, 2.2, 0.012, '#dfeaf0', x, 0.05, z, MIRR);
    for (const [x, z] of [[-0.05, 0.33], [0.05, 0.345]]) box(g, 0.02, 0.4, 0.02, METAL, x, 1.0, z + 0.01);
    box(g, 2.0, 0.04, 0.02, '#555', 0, 2.26, 0.33);
  }),
  D('bedBench', 'Bed-end bench', 'Bedroom', 1.4, 0.45, 0.45, '#9aa0a8', (g, c) => { rbox(g, 1.4, 0.2, 0.45, 0.06, c, 0, 0.2, 0); legs(g, 0.62, 0.17, 0.2, 0.04, '#2b2b2e'); box(g, 1.3, 0.02, 0.02, GOLD, 0, 0.395, 0.22); }),
  D('chest', 'Chest of drawers', 'Bedroom', 0.8, 0.45, 1.1, '#9b7c5e', (g, c) => {
    box(g, 0.8, 1.0, 0.45, c, 0, 0.1, 0); legs(g, 0.35, 0.18, 0.1, 0.04, DARK);
    for (let i = 0; i < 5; i++) { box(g, 0.7, 0.008, 0.01, '#2a2a2a', 0, 0.28 + i * 0.18, 0.226); sph(g, 0.014, GOLD, 0, 0.2 + i * 0.18, 0.235); }
  }),
  D('dstool', 'Dressing stool', 'Bedroom', 0.4, 0.4, 0.45, '#c97f8d', (g, c) => { cyl(g, 0.2, 0.2, 0.1, c, 0, 0.33, 0); for (let i = 0; i < 4; i++) { const a = i * 1.57 + 0.78; cyl(g, 0.02, 0.015, 0.33, GOLD, Math.cos(a) * 0.14, 0, Math.sin(a) * 0.14, CM); } }, { shape: 'round' }),

  // ================= Kitchen =================
  D('ktall', 'Tall pantry unit', 'Kitchen', 0.6, 0.6, 2.1, '#e8e4dc', (g, c) => {
    box(g, 0.56, 0.1, 0.52, '#1d1d20', 0, 0, -0.02); box(g, 0.6, 2.0, 0.6, c, 0, 0.1, 0); box(g, 0.56, 0.01, 0.01, '#222', 0, 1.0, 0.305);
    box(g, 0.01, 0.4, 0.01, '#222', 0.18, 0.2, 0.305); box(g, 0.02, 0.3, 0.02, METAL, 0.2, 0.6, 0.31); box(g, 0.02, 0.3, 0.02, METAL, 0.2, 1.3, 0.31);
  }),
  D('kdrawer', 'Drawer cabinet', 'Kitchen', 0.6, 0.6, 0.9, '#3f5a6b', (g, c) => {
    box(g, 0.56, 0.1, 0.52, '#1d1d20', 0, 0, -0.02); box(g, 0.6, 0.76, 0.6, c, 0, 0.1, 0); box(g, 0.62, 0.04, 0.62, '#d9d6cf', 0, 0.86, 0);
    for (let i = 0; i < 3; i++) { box(g, 0.5, 0.008, 0.01, '#111', 0, 0.3 + i * 0.22, 0.305); box(g, 0.2, 0.014, 0.02, METAL, 0, 0.38 + i * 0.22, 0.312); }
  }),
  D('dishwasher', 'Dishwasher', 'Kitchen', 0.6, 0.6, 0.85, '#cfd3d8', (g, c) => {
    rbox(g, 0.6, 0.85, 0.6, 0.02, c, 0, 0, 0, { metalness: 0.5, roughness: 0.35 }); box(g, 0.5, 0.04, 0.02, '#333', 0, 0.78, 0.3); box(g, 0.45, 0.02, 0.025, METAL, 0, 0.68, 0.31);
    box(g, 0.06, 0.012, 0.01, '#3dff8a', 0.2, 0.8, 0.312, EM('#3dff8a', 2));
  }),
  D('sinkdouble', 'Double-bowl sink unit', 'Kitchen', 1.2, 0.6, 0.9, '#e8e4dc', (g, c) => {
    box(g, 1.12, 0.1, 0.52, '#1d1d20', 0, 0, -0.02); box(g, 1.2, 0.76, 0.6, c, 0, 0.1, 0); box(g, 1.22, 0.04, 0.62, '#d9d6cf', 0, 0.86, 0);
    for (const x of [-0.3, 0.3]) box(g, 0.42, 0.004, 0.36, '#8d9399', x, 0.9, 0.02); cyl(g, 0.014, 0.014, 0.24, METAL, 0, 0.9, -0.22, CM); box(g, 0.012, 0.012, 0.14, METAL, 0, 1.12, -0.15);
    box(g, 0.01, 0.6, 0.01, '#222', 0, 0.2, 0.305);
  }),
  D('kettle', 'Electric kettle', 'Kitchen', 0.2, 0.2, 0.25, '#c8ccd0', (g, c) => { cyl(g, 0.08, 0.1, 0.2, c, 0, 0.02, 0, CM); cyl(g, 0.1, 0.1, 0.02, '#222', 0, 0, 0); box(g, 0.03, 0.16, 0.03, '#222', 0.1, 0.06, 0); cyl(g, 0.04, 0.08, 0.04, '#222', 0, 0.22, 0); }, { tabletop: true, shape: 'round' }),
  D('toaster', 'Toaster', 'Kitchen', 0.3, 0.18, 0.2, '#c8ccd0', (g, c) => { rbox(g, 0.3, 0.2, 0.18, 0.04, c, 0, 0, 0, CM); for (const x of [-0.06, 0.06]) box(g, 0.12, 0.01, 0.02, '#111', x, 0.2, 0); box(g, 0.02, 0.05, 0.02, '#222', 0.16, 0.1, 0); }, { tabletop: true }),
  D('coffeemach', 'Coffee machine', 'Kitchen', 0.25, 0.3, 0.35, '#1d1d20', (g, c) => {
    box(g, 0.25, 0.03, 0.3, c, 0, 0, 0); box(g, 0.25, 0.3, 0.08, c, 0, 0.03, -0.11); box(g, 0.25, 0.08, 0.2, c, 0, 0.27, -0.05); cyl(g, 0.045, 0.045, 0.1, '#d9e6ee', 0.0, 0.03, 0.05, GLASS); box(g, 0.1, 0.01, 0.1, '#444', 0, 0.03, 0.05);
  }, { tabletop: true }),
  D('trolley', 'Kitchen trolley', 'Kitchen', 0.5, 0.4, 0.9, '#2f2f33', (g, c) => {
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) { cyl(g, 0.012, 0.012, 0.85, c, sx * 0.22, 0.05, sz * 0.17, CM); sph(g, 0.03, '#111', sx * 0.22, 0.03, sz * 0.17); }
    for (const y of [0.1, 0.45, 0.85]) box(g, 0.48, 0.02, 0.38, mix('#caa882', y * 0.1), 0, y, 0);
    cyl(g, 0.05, 0.04, 0.1, '#d98a3a', -0.1, 0.46, 0); cyl(g, 0.04, 0.04, 0.12, '#3f8a42', 0.1, 0.12, 0);
  }),

  // ================= Bathroom =================
  D('freetub', 'Freestanding bathtub', 'Bathroom', 1.6, 0.8, 0.6, '#fafafa', (g, c) => {
    const o = cyl(g, 0.4, 0.34, 0.5, c, 0, 0.08, 0, undefined, 40); o.scale.x = 2; const i = cyl(g, 0.36, 0.3, 0.04, '#cfe0ea', 0, 0.55, 0, undefined, 40); i.scale.x = 1.95;
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) sph(g, 0.04, GOLD, sx * 0.5, 0.04, sz * 0.2, CM); cyl(g, 0.014, 0.014, 0.35, GOLD, 0.62, 0.3, 0, CM);
  }),
  D('wcwall', 'Wall-hung toilet', 'Bathroom', 0.4, 0.6, 1.0, '#fafafa', (g, c) => {
    box(g, 0.5, 1.0, 0.12, '#e9e9e6', 0, 0, -0.24); box(g, 0.2, 0.12, 0.01, CH, 0, 0.8, -0.175, CM);
    const b = cyl(g, 0.19, 0.14, 0.3, c, 0, 0.2, -0.0); b.scale.z = 1.5; const s = cyl(g, 0.19, 0.19, 0.03, '#f0f0f0', 0, 0.42, 0); s.scale.z = 1.5;
  }),
  D('counterbasin', 'Double wash-basin counter', 'Bathroom', 1.2, 0.5, 0.95, '#3d3f44', (g, c) => {
    box(g, 1.2, 0.7, 0.5, c, 0, 0, 0); box(g, 1.24, 0.05, 0.54, '#e0ddd5', 0, 0.7, 0);
    for (const x of [-0.3, 0.3]) { cyl(g, 0.17, 0.14, 0.1, '#fafafa', x, 0.75, 0.03); cyl(g, 0.012, 0.012, 0.18, CH, x, 0.75, -0.18, CM); box(g, 0.012, 0.012, 0.1, CH, x, 0.93, -0.13); }
    box(g, 0.01, 0.6, 0.01, '#ddd', 0, 0.05, 0.252);
  }),
  D('bathcab', 'Mirror cabinet', 'Bathroom', 0.6, 0.15, 0.7, '#e8e8e6', (g, c) => { box(g, 0.6, 0.7, 0.15, c, 0, 0, 0); box(g, 0.56, 0.66, 0.01, '#e3eef3', 0, 0.02, 0.08, MIRR); box(g, 0.02, 0.3, 0.02, METAL, 0.25, 0.2, 0.09); }, { elev: 1.4 }),
  D('laundry', 'Laundry basket', 'Bathroom', 0.4, 0.4, 0.6, '#c9a46a', (g, c) => { cyl(g, 0.2, 0.17, 0.52, c, 0, 0.0, 0); cyl(g, 0.21, 0.21, 0.06, mix(c, -0.2), 0, 0.52, 0); for (let i = 0; i < 6; i++) cyl(g, 0.205 - i * 0.004, 0.2, 0.012, mix(c, -0.3), 0, 0.05 + i * 0.08, 0); }, { shape: 'round' }),
  D('bucket', 'Bucket & mug', 'Bathroom', 0.4, 0.3, 0.3, '#3d7ab0', (g, c) => { cyl(g, 0.15, 0.12, 0.28, c, -0.06, 0, 0); cyl(g, 0.13, 0.13, 0.01, mix(c, -0.4), -0.06, 0.27, 0); cyl(g, 0.06, 0.05, 0.1, '#e8b04a', 0.14, 0, 0.04); box(g, 0.015, 0.04, 0.015, '#e8b04a', 0.2, 0.06, 0.04); }),
  D('soapdish', 'Bath accessories set', 'Bathroom', 0.3, 0.12, 0.2, '#f2f2f0', (g, c) => { cyl(g, 0.03, 0.03, 0.12, '#e8e8e8', -0.1, 0, 0, CM); cyl(g, 0.035, 0.03, 0.09, '#8fd0ea', 0, 0, 0, GLASS); box(g, 0.1, 0.02, 0.07, c, 0.1, 0, 0); sph(g, 0.03, '#d98a3a', 0.1, 0.04, 0); }, { tabletop: true }),

  // ================= Baby & kid =================
  D('crib', 'Baby crib', 'Baby & kid', 1.3, 0.7, 1.0, '#f1ead8', (g, c) => {
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(g, 0.05, 1.0, 0.05, c, sx * 0.62, 0, sz * 0.32);
    for (const z of [-0.32, 0.32]) { box(g, 1.24, 0.04, 0.04, c, 0, 0.9, z); box(g, 1.24, 0.04, 0.04, c, 0, 0.3, z); for (let i = 0; i < 11; i++) box(g, 0.012, 0.58, 0.012, c, -0.55 + i * 0.11, 0.32, z); }
    for (const sx of [-1, 1]) { box(g, 0.04, 0.04, 0.64, c, sx * 0.62, 0.9, 0); for (let i = 0; i < 5; i++) box(g, 0.012, 0.58, 0.012, c, sx * 0.62, 0.32, -0.25 + i * 0.125); }
    rbox(g, 1.18, 0.1, 0.62, 0.04, '#fff', 0, 0.3, 0); rbox(g, 0.4, 0.06, 0.28, 0.03, '#f6c6d3', -0.35, 0.4, 0);
  }),
  D('kidbed', 'Kid bed (car)', 'Baby & kid', 1.5, 0.8, 0.7, '#d63b3b', (g, c) => {
    rbox(g, 1.5, 0.3, 0.8, 0.08, c, 0, 0.1, 0); rbox(g, 1.4, 0.16, 0.7, 0.05, '#fff', 0, 0.38, 0); rbox(g, 0.1, 0.55, 0.8, 0.04, mix(c, -0.1), -0.7, 0.1, 0); rbox(g, 0.1, 0.4, 0.8, 0.04, mix(c, -0.1), 0.7, 0.1, 0);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const w = cyl(g, 0.1, 0.1, 0.06, '#222', sx * 0.45, 0, sz * 0.42); w.rotation.x = Math.PI / 2; w.position.y = 0.1; }
    sph(g, 0.04, '#ffe9a0', 0.72, 0.28, 0.2, EM('#ffe9a0', 1.5)); sph(g, 0.04, '#ffe9a0', 0.72, 0.28, -0.2, EM('#ffe9a0', 1.5));
  }, { back: 0.1 }),
  D('bunk', 'Bunk bed', 'Baby & kid', 2.0, 1.0, 1.75, '#c9a46a', (g, c) => {
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(g, 0.07, 1.75, 0.07, mix(c, -0.25), sx * 0.96, 0, sz * 0.46);
    for (const y of [0.25, 1.0]) { box(g, 1.96, 0.06, 0.96, mix(c, -0.1), 0, y, 0); rbox(g, 1.9, 0.14, 0.9, 0.05, '#f2f0ec', 0, y + 0.06, 0); }
    for (const z of [-0.46, 0.46]) { box(g, 1.9, 0.18, 0.025, c, 0, 1.2, z); box(g, 1.9, 0.18, 0.025, c, 0, 1.45, z); }
    for (let i = 0; i < 5; i++) box(g, 0.05, 0.03, 0.04, c, 0.7 + (i % 2) * 0, 0.2 + i * 0.28, 0.5).rotation.z = 0;
    box(g, 0.04, 1.2, 0.04, c, 0.64, 0.05, 0.5); box(g, 0.04, 1.2, 0.04, c, 0.84, 0.05, 0.5);
    rbox(g, 0.4, 0.1, 0.25, 0.04, '#f6b042', -0.7, 0.2, 0); rbox(g, 0.4, 0.1, 0.25, 0.04, '#6bb0d6', -0.7, 0.95, 0);
  }, { back: 0.05 }),
  D('kiddesk', 'Kids study desk', 'Baby & kid', 0.9, 0.5, 0.6, '#f6b042', (g, c) => { rbox(g, 0.9, 0.04, 0.5, 0.02, c, 0, 0.5, 0); legs(g, 0.4, 0.2, 0.5, 0.04, '#3b6fa0'); box(g, 0.3, 0.02, 0.2, '#ffe', -0.2, 0.54, 0); box(g, 0.04, 0.12, 0.04, '#d63b3b', 0.2, 0.54, 0.05); }),
  D('kidschair', 'Kids chair', 'Baby & kid', 0.3, 0.3, 0.55, '#3b6fa0', (g, c) => { legs(g, 0.12, 0.12, 0.28, 0.03, '#222'); rbox(g, 0.3, 0.04, 0.3, 0.02, c, 0, 0.28, 0); rbox(g, 0.3, 0.22, 0.03, 0.02, c, 0, 0.32, -0.13); }),
  D('toybox', 'Toy box', 'Baby & kid', 0.7, 0.4, 0.45, '#6bb0d6', (g, c) => {
    box(g, 0.7, 0.4, 0.4, c, 0, 0.0, 0); box(g, 0.72, 0.04, 0.42, mix(c, -0.2), 0, 0.4, 0); sph(g, 0.06, '#d63b3b', -0.2, 0.5, 0); box(g, 0.1, 0.1, 0.1, '#f6b042', 0.1, 0.44, 0.02); cyl(g, 0.05, 0.05, 0.1, '#3f8a42', 0.25, 0.44, -0.05);
  }),
  D('teddy', 'Teddy bear', 'Baby & kid', 0.35, 0.3, 0.45, '#b98b5e', (g, c) => {
    sph(g, 0.12, c, 0, 0.14, 0).scale.set(1, 1.1, 0.9); sph(g, 0.09, c, 0, 0.34, 0.02); for (const sx of [-1, 1]) { sph(g, 0.035, c, sx * 0.07, 0.42, 0.02); sph(g, 0.05, c, sx * 0.14, 0.17, 0.04); sph(g, 0.05, c, sx * 0.07, 0.04, 0.06); }
    sph(g, 0.03, mix(c, 0.3), 0, 0.31, 0.09); sph(g, 0.012, '#111', -0.03, 0.36, 0.09); sph(g, 0.012, '#111', 0.03, 0.36, 0.09);
  }, { tabletop: true, shape: 'round' }),
  D('rockhorse', 'Rocking horse', 'Baby & kid', 0.7, 0.3, 0.7, '#c9a46a', (g, c) => {
    for (const sx of [-1, 1]) { const r = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.015, 8, 24, Math.PI), new THREE.MeshStandardMaterial({ color: '#8a5a33' })); r.rotation.z = Math.PI; r.rotation.y = Math.PI / 2; r.position.set(sx * 0.12, 0.31, 0); r.castShadow = true; g.add(r); }
    rbox(g, 0.18, 0.2, 0.5, 0.06, c, 0, 0.3, 0); rbox(g, 0.13, 0.32, 0.12, 0.05, c, 0, 0.42, 0.28).rotation.x = 0.4; rbox(g, 0.1, 0.12, 0.18, 0.04, mix(c, 0.1), 0, 0.68, 0.36); box(g, 0.04, 0.18, 0.04, '#333', 0, 0.55, 0.22);
    for (const sz of [-1, 1]) for (const sx of [-1, 1]) box(g, 0.03, 0.26, 0.03, mix(c, -0.2), sx * 0.06, 0.1, sz * 0.18);
  }),
  D('playtent', 'Kids play tent', 'Baby & kid', 1.0, 1.0, 1.2, '#f2a3b8', (g, c) => {
    const t = cyl(g, 0.02, 0.72, 1.15, c, 0, 0.0, 0, { side: THREE.DoubleSide }, 4); t.rotation.y = Math.PI / 4;
    for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + Math.PI / 4; const p = cyl(g, 0.012, 0.012, 1.25, '#8a5a33', Math.cos(a) * 0.36, 0, Math.sin(a) * 0.36); p.rotation.z = -Math.cos(a) * 0.3; p.rotation.x = Math.sin(a) * 0.3; }
    box(g, 0.4, 0.5, 0.012, '#2b2b2e', 0, 0.02, 0.37, { transparent: true, opacity: 0.0 }); rbox(g, 0.9, 0.04, 0.9, 0.02, mix(c, 0.3), 0, 0, 0); sph(g, 0.05, '#ffe9a0', 0, 0.9, 0, EM('#ffe9a0', 1.5));
  }),

  // ================= Home office =================
  D('filecab', 'Filing cabinet', 'Home office', 0.45, 0.6, 0.7, '#8d949b', (g, c) => { box(g, 0.45, 0.7, 0.6, c, 0, 0, 0, CM); for (let i = 0; i < 2; i++) { box(g, 0.4, 0.008, 0.01, '#222', 0, 0.2 + i * 0.3, 0.302); box(g, 0.2, 0.02, 0.02, '#333', 0, 0.3 + i * 0.3 - 0.06, 0.31); } }),
  D('deskL', 'L-shaped desk', 'Home office', 1.6, 1.4, 0.75, '#5a4636', (g, c) => {
    rbox(g, 1.6, 0.04, 0.6, 0.015, c, 0, 0.71, -0.4); rbox(g, 0.6, 0.04, 0.8, 0.015, c, -0.5, 0.71, 0.3);
    for (const [x, z] of [[-0.75, -0.65], [0.75, -0.65], [-0.75, 0.65], [-0.25, 0.65], [0.75, -0.2]]) box(g, 0.04, 0.71, 0.04, '#2b2b2e', x, 0, z);
    box(g, 0.4, 0.5, 0.45, mix(c, -0.1), 0.5, 0.2, -0.4);
  }),
  D('whiteboard', 'Whiteboard', 'Home office', 1.2, 0.04, 0.9, '#f8f8f6', (g, c) => { box(g, 1.2, 0.9, 0.03, '#9aa0a6', 0, 0, 0); box(g, 1.14, 0.84, 0.01, c, 0, 0.03, 0.016); box(g, 0.4, 0.02, 0.04, '#9aa0a6', 0, 0.0, 0.03); }, { elev: 0.9 }),
]);
