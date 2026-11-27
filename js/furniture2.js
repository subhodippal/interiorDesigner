// Extra models: wall decor, bathroom fittings, lighting, appliances, kitchen gadgets,
// plants, aquarium, curtains, balcony items … (Indian-home oriented).
import * as THREE from 'three';
import { put, box, rbox, cyl, sph, legs, GLASS, artTexture, registerDefs } from './catalog.js';
import { mix, rng } from './materials.js';

export const CH = '#c8ccd0', GOLD = '#d4a93c', DK = '#2b2b2e', WH = '#f4f3ef';
export const EM = (c, i = 1) => ({ emissive: c, emissiveIntensity: i });
/** cylinder lying along x or z, centred at (x,y,z) */
export const hc = (g, r, len, c, x, y, z, axis = 'x', o) => {
  const m = put(g, new THREE.CylinderGeometry(r, r, len, 18), c, x, y, z, o);
  if (axis === 'x') m.rotation.z = Math.PI / 2; else m.rotation.x = Math.PI / 2;
  return m;
};
export const pivot = (g, ry, x = 0, y = 0, z = 0) => { const p = new THREE.Group(); p.position.set(x, y, z); p.rotation.y = ry; g.add(p); return p; };
export const pf = (g, w, h, x, y, fc, pc, z = 0) => {
  box(g, w, h, 0.03, fc, x, y, z); box(g, w - 0.05, h - 0.05, 0.032, '#f4f1ea', x, y + 0.025, z);
  const p = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.11, h - 0.11), new THREE.MeshStandardMaterial({ map: artTexture(pc), roughness: 0.7 }));
  p.position.set(x, y + h / 2, z + 0.0165); g.add(p);
};
export const bush = (g, x, y, z, r, c, seed = 1) => {
  const R = rng(seed);
  for (let i = 0; i < 6; i++) { const s = sph(g, r * (0.55 + R() * 0.35), mix(c, (R() - 0.5) * 0.25), x + (R() - 0.5) * r * 1.2, y + (R() - 0.2) * r, z + (R() - 0.5) * r * 1.2); s.scale.y = 0.85; }
};
export const fish = (g, x, y, z, s = 1, c = '#ff8a2a') => {
  const b = sph(g, 0.022 * s, c, x, y, z); b.scale.set(1.8, 1, 0.7);
  const t = cyl(g, 0, 0.018 * s, 0.03 * s, c, x - 0.04 * s, y - 0.015 * s, z, undefined, 8); t.rotation.z = -Math.PI / 2;
};

const MORE = [
  // ================= Wall decor =================
  { id: 'clock', name: 'Wall clock', cat: 'Wall decor', w: 0.4, d: 0.05, h: 0.4, color: '#2b2623', elev: 1.9, shape: 'round', build: (g, c) => {
    hc(g, 0.2, 0.04, c, 0, 0.2, -0.005, 'z'); hc(g, 0.18, 0.045, '#f8f6f0', 0, 0.2, -0.002, 'z');
    for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; const t = box(g, 0.012, i % 3 ? 0.025 : 0.04, 0.006, '#222', Math.sin(a) * 0.15, 0.2 + Math.cos(a) * 0.15 - 0.0125, 0.022); t.rotation.z = -a; }
    const hand = (len, w, ang) => { const p = new THREE.Group(); p.position.set(0, 0.2, 0.024); p.rotation.z = -ang; g.add(p); box(p, w, len, 0.006, '#222'); };
    hand(0.1, 0.014, 0.9); hand(0.145, 0.008, 3.6); sph(g, 0.012, '#c33', 0, 0.2, 0.026); } },
  { id: 'frame', name: 'Photo frame', cat: 'Wall decor', w: 0.4, d: 0.03, h: 0.5, color: '#7aa6c2', elev: 1.4, build: (g, c) => pf(g, 0.4, 0.5, 0, 0, '#3a2a20', c) },
  { id: 'frameset', name: 'Photo frame set', cat: 'Wall decor', w: 1.2, d: 0.03, h: 0.6, color: '#c98f6a', elev: 1.3, build: (g, c) => {
    pf(g, 0.3, 0.4, -0.45, 0.1, '#2b2623', mix(c, -0.1)); pf(g, 0.4, 0.5, 0, 0.05, '#caa86a', c); pf(g, 0.3, 0.4, 0.45, 0.12, '#2b2623', mix(c, 0.2)); pf(g, 0.2, 0.2, -0.22, 0.4, '#e8e4dc', '#8fb08a'); } },
  { id: 'wallshelf', name: 'Wall shelf', cat: 'Wall decor', w: 1.0, d: 0.22, h: 0.3, color: '#8a6a4a', elev: 1.5, build: (g, c) => {
    box(g, 1.0, 0.035, 0.22, c, 0, 0.08, 0); for (const x of [-0.4, 0.4]) box(g, 0.02, 0.08, 0.16, '#333', x, 0, -0.02);
    box(g, 0.05, 0.2, 0.14, '#a33', -0.38, 0.115, 0); box(g, 0.05, 0.17, 0.14, '#36a', -0.33, 0.115, 0); box(g, 0.06, 0.19, 0.14, '#3a7', -0.27, 0.115, 0);
    cyl(g, 0.04, 0.03, 0.07, '#c9c3b9', 0.1, 0.115, 0); bush(g, 0.1, 0.22, 0, 0.05, '#3f7a3a'); box(g, 0.12, 0.15, 0.015, '#222', 0.36, 0.115, 0.04); } },

  // ================= Living room =================
  { id: 'tvcabinet', name: 'TV cabinet (wall unit)', cat: 'Living room', w: 2.4, d: 0.45, h: 2.0, color: '#6b4f3a', build: (g, c) => {
    const dk = mix(c, -0.3);
    box(g, 2.4, 0.5, 0.45, c, 0, 0, 0); box(g, 1.6, 0.3, 0.45, c, 0, 1.7, 0); box(g, 1.6, 1.2, 0.03, dk, 0, 0.5, -0.21);
    box(g, 1.5, 0.012, 0.03, '#fff6dd', 0, 1.69, 0.18, EM('#fff6dd', 1.4));
    for (const sx of [-1, 1]) {
      box(g, 0.4, 2.0, 0.45, c, sx * 1.0, 0, 0);
      box(g, 0.34, 1.2, 0.01, '#9bbfd6', sx * 1.0, 0.65, 0.228, GLASS);
      for (const y of [0.9, 1.3]) box(g, 0.36, 0.015, 0.4, dk, sx * 1.0, y, 0);
      box(g, 0.34, 0.45, 0.01, mix(c, 0.1), sx * 1.0, 1.52, 0.228); box(g, 0.01, 0.4, 0.012, '#222', sx * 1.0, 0.06, 0.228);
      sph(g, 0.015, GOLD, sx * 1.0 - 0.06, 0.3, 0.235);
    }
    for (const x of [-0.4, 0, 0.4, 0.8]) box(g, 0.01, 0.46, 0.01, '#222', x - 0.4 + 0.0, 0.02, 0.228);
    for (const x of [-0.6, 0.0, 0.6]) sph(g, 0.015, GOLD, x + 0.07, 0.35, 0.235); } },
  { id: 'sidetable', name: 'Small round table', cat: 'Living room', w: 0.5, d: 0.5, h: 0.55, color: '#8b6544', shape: 'round', build: (g, c) => {
    cyl(g, 0.25, 0.25, 0.03, c, 0, 0.52, 0); cyl(g, 0.2, 0.2, 0.02, mix(c, -0.2), 0, 0.2, 0);
    for (let i = 0; i < 3; i++) { const a = i * 2.094; cyl(g, 0.015, 0.012, 0.52, '#2b2b2e', Math.cos(a) * 0.18, 0, Math.sin(a) * 0.18); } } },
  { id: 'pouf', name: 'Pouf / puff', cat: 'Living room', w: 0.45, d: 0.45, h: 0.4, color: '#d9a05b', shape: 'round', build: (g, c) => {
    cyl(g, 0.22, 0.21, 0.36, c, 0, 0, 0); cyl(g, 0.2, 0.2, 0.03, mix(c, 0.15), 0, 0.36, 0); } },
  { id: 'shoerack', name: 'Shoe rack', cat: 'Living room', w: 0.8, d: 0.3, h: 0.9, color: '#8a6a4a', build: (g, c) => {
    box(g, 0.8, 0.9, 0.3, c, 0, 0, 0); for (let i = 0; i < 5; i++) box(g, 0.7, 0.012, 0.006, '#2a2018', 0, 0.12 + i * 0.16, 0.153);
    box(g, 0.01, 0.84, 0.006, '#2a2018', 0, 0.03, 0.153); sph(g, 0.014, GOLD, -0.05, 0.5, 0.16); sph(g, 0.014, GOLD, 0.05, 0.5, 0.16); } },
  { id: 'mandir', name: 'Mandir (pooja unit)', cat: 'Living room', w: 0.9, d: 0.45, h: 1.6, color: '#8a5a33', build: (g, c) => {
    const dk = mix(c, -0.25);
    box(g, 0.9, 0.7, 0.45, c, 0, 0, 0); box(g, 0.01, 0.6, 0.012, '#222', 0, 0.05, 0.228); sph(g, 0.016, GOLD, -0.05, 0.35, 0.235); sph(g, 0.016, GOLD, 0.05, 0.35, 0.235);
    box(g, 0.94, 0.04, 0.5, dk, 0, 0.7, 0); box(g, 0.84, 0.62, 0.02, '#f0d9a8', 0, 0.74, -0.2);
    for (const x of [-0.41, 0.41]) box(g, 0.04, 0.62, 0.4, c, x, 0.74, 0);
    for (const x of [-0.33, 0.33]) cyl(g, 0.022, 0.022, 0.62, GOLD, x, 0.74, 0.17);
    box(g, 0.94, 0.05, 0.5, dk, 0, 1.36, 0);
    const p = cyl(g, 0.01, 0.46, 0.17, c, 0, 1.41, 0, undefined, 4); p.rotation.y = Math.PI / 4; p.scale.set(1.4, 1, 0.9);
    sph(g, 0.03, GOLD, 0, 1.6, 0).scale.y = 1.3;
    cyl(g, 0.09, 0.11, 0.05, GOLD, 0, 0.74, -0.06); cyl(g, 0.025, 0.07, 0.2, '#e6b84d', 0, 0.79, -0.06); sph(g, 0.038, '#e6b84d', 0, 1.02, -0.06);
    cyl(g, 0.035, 0.03, 0.02, GOLD, -0.22, 0.74, 0.1); sph(g, 0.014, '#ffcc66', -0.22, 0.785, 0.1, EM('#ffb23c', 2));
    cyl(g, 0.035, 0.03, 0.02, GOLD, 0.22, 0.74, 0.1); sph(g, 0.014, '#ffcc66', 0.22, 0.785, 0.1, EM('#ffb23c', 2)); } },

  // ================= Bedroom / office =================
  { id: 'dressing', name: 'Dressing table', cat: 'Bedroom', w: 1.0, d: 0.45, h: 1.65, color: '#d6cfc3', build: (g, c) => {
    box(g, 1.0, 0.04, 0.45, c, 0, 0.72, 0); box(g, 0.04, 0.72, 0.4, c, -0.48, 0, 0);
    box(g, 0.34, 0.68, 0.4, c, 0.3, 0.04, 0); for (const y of [0.15, 0.3, 0.45]) { box(g, 0.3, 0.008, 0.01, '#444', 0.3, y + 0.04, 0.202); sph(g, 0.014, GOLD, 0.3, y + 0.1, 0.208); }
    box(g, 0.7, 0.85, 0.03, '#3a2a20', 0, 0.8, -0.2); box(g, 0.64, 0.79, 0.01, '#e3eef3', 0, 0.83, -0.18, { metalness: 0.15, roughness: 0.08, emissive: '#8fb0c0', emissiveIntensity: 0.55 });
    for (const x of [-0.38, 0.38]) sph(g, 0.03, '#fff3d0', x, 1.25, -0.17, EM('#fff3d0', 1.2));
    box(g, 0.2, 0.01, 0.12, '#cc6677', -0.25, 0.76, 0.05); cyl(g, 0.03, 0.03, 0.1, '#bba', 0.0, 0.76, 0.05); } },
  { id: 'tablelamp', name: 'Table lamp', cat: 'Lighting & appliances', w: 0.3, d: 0.3, h: 0.45, color: '#f3e1b5', tabletop: true, shape: 'round', build: (g, c) => {
    cyl(g, 0.07, 0.08, 0.02, DK, 0, 0, 0); cyl(g, 0.03, 0.05, 0.2, '#b98b55', 0, 0.02, 0); cyl(g, 0.1, 0.15, 0.2, c, 0, 0.23, 0, EM('#ffd98a', 0.6)); } },
  { id: 'pctable', name: 'Computer table', cat: 'Home office', w: 1.2, d: 0.6, h: 1.25, color: '#b9926a', build: (g, c) => {
    box(g, 1.2, 0.03, 0.6, c, 0, 0.72, 0); box(g, 0.03, 0.72, 0.55, mix(c, -0.25), -0.585, 0, 0); box(g, 0.03, 0.72, 0.55, mix(c, -0.25), 0.585, 0, 0);
    box(g, 1.14, 0.35, 0.02, mix(c, -0.25), 0, 0.3, -0.27); box(g, 0.2, 0.42, 0.42, '#1c1c20', 0.45, 0.02, 0.0); box(g, 0.012, 0.012, 0.01, '#3dff8a', 0.5, 0.4, 0.215, EM('#3dff8a', 2));
    box(g, 0.5, 0.02, 0.26, mix(c, -0.1), -0.1, 0.6, 0.12); box(g, 0.42, 0.015, 0.14, '#222', -0.1, 0.62, 0.12); box(g, 0.06, 0.02, 0.1, '#222', 0.2, 0.62, 0.12);
    cyl(g, 0.1, 0.1, 0.012, '#222', -0.1, 0.75, -0.15); box(g, 0.04, 0.13, 0.03, '#222', -0.1, 0.75, -0.18);
    box(g, 0.58, 0.35, 0.025, '#101012', -0.1, 0.87, -0.18, EM('#1a3a6a', 0.5)); } },

  // ================= Bathroom =================
  { id: 'handshower', name: 'Toilet hand shower', cat: 'Bathroom', w: 0.1, d: 0.12, h: 0.5, color: CH, elev: 0.8, build: (g, c) => {
    box(g, 0.07, 0.07, 0.02, c, 0, 0.42, -0.05, { metalness: 0.8, roughness: 0.2 });
    cyl(g, 0.007, 0.007, 0.36, '#bfc4c8', 0, 0.08, -0.03, { metalness: 0.8 }); box(g, 0.05, 0.03, 0.035, c, 0, 0.1, -0.03);
    cyl(g, 0.012, 0.02, 0.1, c, 0, 0, 0.0, { metalness: 0.8, roughness: 0.2 }); sph(g, 0.012, '#333', 0, 0.0, 0.0); } },
  { id: 'showerhead', name: 'Wall shower', cat: 'Bathroom', w: 0.26, d: 0.4, h: 0.35, color: CH, elev: 2.0, build: (g, c) => {
    const m = { metalness: 0.85, roughness: 0.2 };
    cyl(g, 0.03, 0.03, 0.015, c, 0, 0.3, -0.19, m).rotation.x = Math.PI / 2;
    hc(g, 0.011, 0.3, c, 0, 0.3, -0.04, 'z', m);
    const h = cyl(g, 0.13, 0.13, 0.025, c, 0, 0.0, 0.12, m, 32); h.position.set(0, 0.26, 0.12); h.rotation.x = -0.25;
    sph(g, 0.014, c, 0, 0.3, 0.1, m); cyl(g, 0.006, 0.006, 0.05, c, 0, 0.27, 0.1, m); } },
  { id: 'wallbasin', name: 'Wall-hung basin', cat: 'Bathroom', w: 0.55, d: 0.45, h: 0.3, color: WH, elev: 0.8, build: (g, c) => {
    rbox(g, 0.55, 0.16, 0.45, 0.06, c, 0, 0.1, 0); box(g, 0.4, 0.01, 0.3, '#d3dade', 0, 0.255, 0.03);
    cyl(g, 0.013, 0.013, 0.1, CH, 0, 0.26, -0.17, { metalness: 0.8 }); hc(g, 0.01, 0.07, CH, 0, 0.35, -0.13, 'z', { metalness: 0.8 });
    cyl(g, 0.018, 0.018, 0.1, CH, 0, 0, -0.05, { metalness: 0.8 }); } },
  { id: 'standbasin', name: 'Pedestal basin', cat: 'Bathroom', w: 0.5, d: 0.4, h: 0.95, color: WH, build: (g, c) => {
    cyl(g, 0.07, 0.09, 0.7, c, 0, 0, -0.06); rbox(g, 0.5, 0.15, 0.4, 0.06, c, 0, 0.7, 0); box(g, 0.36, 0.01, 0.27, '#d3dade', 0, 0.855, 0.02);
    cyl(g, 0.012, 0.012, 0.1, CH, 0, 0.85, -0.15, { metalness: 0.8 }); hc(g, 0.009, 0.07, CH, 0, 0.94, -0.11, 'z', { metalness: 0.8 }); } },
  { id: 'bathmirror', name: 'Bathroom mirror', cat: 'Bathroom', w: 0.6, d: 0.04, h: 0.8, color: '#cfd4d8', elev: 1.2, build: (g, c) => {
    rbox(g, 0.6, 0.8, 0.03, 0.01, c, 0, 0, 0); box(g, 0.54, 0.74, 0.01, '#e3eef3', 0, 0.03, 0.012, { metalness: 0.15, roughness: 0.08, emissive: '#8fb0c0', emissiveIntensity: 0.55 }); box(g, 0.4, 0.025, 0.03, '#fff', 0, 0.84 - 0.04, 0.02, EM('#fff', 1)); } },
  { id: 'geyser', name: 'Water heater (geyser)', cat: 'Bathroom', w: 0.38, d: 0.38, h: 0.6, color: '#f2f2f2', elev: 1.8, shape: 'round', build: (g, c) => {
    cyl(g, 0.17, 0.17, 0.46, c, 0, 0.1, 0); cyl(g, 0.175, 0.175, 0.03, '#6a7a88', 0, 0.08, 0); cyl(g, 0.175, 0.175, 0.03, '#6a7a88', 0, 0.55, 0);
    cyl(g, 0.012, 0.012, 0.08, '#4a8fd8', -0.06, 0, 0); cyl(g, 0.012, 0.012, 0.08, '#d84a4a', 0.06, 0, 0); box(g, 0.1, 0.05, 0.02, '#222', 0, 0.35, 0.17); sph(g, 0.01, '#ff3b3b', 0.02, 0.375, 0.185, EM('#ff3b3b', 2)); } },
  { id: 'towelrail', name: 'Towel rail', cat: 'Bathroom', w: 0.6, d: 0.12, h: 0.5, color: '#3d7ab0', elev: 1.2, build: (g, c) => {
    for (const x of [-0.28, 0.28]) box(g, 0.02, 0.03, 0.1, CH, x, 0.42, -0.02);
    hc(g, 0.009, 0.6, CH, 0, 0.45, 0.03, 'x', { metalness: 0.85 }); box(g, 0.44, 0.38, 0.025, c, 0, 0.09, 0.03); box(g, 0.44, 0.03, 0.03, mix(c, 0.3), 0, 0.09, 0.03); } },
  { id: 'indiantoilet', name: 'Indian toilet', cat: 'Bathroom', w: 0.5, d: 0.65, h: 0.12, color: WH, build: (g, c) => {
    rbox(g, 0.5, 0.12, 0.65, 0.03, c, 0, 0, 0); const p = cyl(g, 0.12, 0.08, 0.125, '#c4c9cd', 0, 0, -0.02); p.scale.z = 1.6;
    box(g, 0.1, 0.125, 0.12, '#eee', -0.14, 0, 0.18); box(g, 0.1, 0.125, 0.12, '#eee', 0.14, 0, 0.18); } },

  // ================= Lighting & appliances =================
  { id: 'tubelight', name: 'Tube light (wall)', cat: 'Lighting & appliances', w: 1.2, d: 0.07, h: 0.08, color: '#fffbe8', elev: 2.0, build: (g, c) => {
    box(g, 1.2, 0.025, 0.07, '#e6e6e6', 0, 0.0, -0.0); hc(g, 0.017, 1.15, c, 0, 0.045, 0.0, 'x', EM('#fffbe8', 1.8));
    for (const x of [-0.58, 0.58]) box(g, 0.03, 0.06, 0.04, '#cfcfcf', x, 0.01, 0); } },
  { id: 'bulb', name: 'Hanging bulb', cat: 'Lighting & appliances', w: 0.12, d: 0.12, h: 0.3, color: '#fff2c4', ceiling: true, noSnap: true, shape: 'round', layer: 2, build: (g, c) => {
    cyl(g, 0.004, 0.004, 0.14, '#111', 0, 0.16, 0); cyl(g, 0.022, 0.022, 0.05, '#333', 0, 0.12, 0); sph(g, 0.05, c, 0, 0.07, 0, EM('#ffe39a', 1.6)); } },
  { id: 'ceilingfan', name: 'Ceiling fan', cat: 'Lighting & appliances', w: 1.2, d: 1.2, h: 0.4, color: '#e8e4dc', ceiling: true, noSnap: true, shape: 'round', layer: 2, build: (g, c) => {
    cyl(g, 0.012, 0.012, 0.2, '#222', 0, 0.2, 0); cyl(g, 0.09, 0.1, 0.07, c, 0, 0.1, 0); cyl(g, 0.06, 0.06, 0.04, mix(c, -0.3), 0, 0.06, 0);
    const hub = new THREE.Group(); hub.position.set(0, 0.12, 0); g.add(hub); g.userData.spin = { obj: hub, axis: 'y', speed: 9 };
    for (let i = 0; i < 3; i++) { const p = pivot(hub, i * 2.094, 0, 0, 0); box(p, 0.3, 0.01, 0.13, '#8a7a66', 0.4, 0, 0); box(p, 0.08, 0.02, 0.05, '#333', 0.18, -0.005, 0); }
    sph(g, 0.05, '#fff6dd', 0, 0.04, 0, EM('#fff0c0', 0.8)); } },
  { id: 'ac', name: 'Split AC', cat: 'Lighting & appliances', w: 0.95, d: 0.22, h: 0.3, color: '#f4f6f8', elev: 2.1, build: (g, c) => {
    rbox(g, 0.95, 0.3, 0.22, 0.06, c, 0, 0, 0); box(g, 0.85, 0.035, 0.03, '#c9ced4', 0, 0.04, 0.1); box(g, 0.84, 0.012, 0.01, '#9aa2aa', 0, 0.025, 0.11);
    for (let i = 0; i < 6; i++) box(g, 0.8, 0.004, 0.008, '#d4d8dc', 0, 0.12 + i * 0.025, 0.11);
    box(g, 0.05, 0.012, 0.006, '#3dff8a', 0.38, 0.2, 0.111, EM('#3dff8a', 2)); } },
  { id: 'cooler', name: 'Air cooler', cat: 'Lighting & appliances', w: 0.5, d: 0.45, h: 0.95, color: '#8fb3c9', build: (g, c) => {
    box(g, 0.5, 0.82, 0.45, c, 0, 0.1, 0); box(g, 0.54, 0.04, 0.49, mix(c, -0.25), 0, 0.92, 0); box(g, 0.54, 0.04, 0.49, '#44525c', 0, 0.06, 0);
    for (let i = 0; i < 9; i++) box(g, 0.4, 0.012, 0.01, '#2a3238', 0, 0.35 + i * 0.05, 0.228);
    box(g, 0.04, 0.2, 0.01, '#eaf6ff', 0.2, 0.15, 0.228); box(g, 0.12, 0.04, 0.01, '#222', -0.1, 0.84, 0.228);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) sph(g, 0.03, '#222', sx * 0.2, 0.03, sz * 0.17); } },
  { id: 'washer', name: 'Washing machine', cat: 'Lighting & appliances', w: 0.6, d: 0.6, h: 0.85, color: '#f4f4f2', build: (g, c) => {
    rbox(g, 0.6, 0.85, 0.6, 0.02, c, 0, 0, 0); box(g, 0.6, 0.12, 0.01, '#e0e3e6', 0, 0.72, 0.3);
    hc(g, 0.22, 0.03, '#cfd4d8', 0, 0.38, 0.3, 'z'); hc(g, 0.18, 0.04, '#38434c', 0, 0.38, 0.305, 'z', { roughness: 0.1, metalness: 0.4 });
    sph(g, 0.025, '#333', 0.2, 0.78, 0.31); sph(g, 0.012, '#3dff8a', -0.15, 0.78, 0.31, EM('#3dff8a', 2)); box(g, 0.14, 0.04, 0.005, '#222', -0.05, 0.76, 0.306); } },
  { id: 'ledpanel', name: 'LED panel light', cat: 'Lighting & appliances', w: 0.6, d: 0.6, h: 0.04, color: '#fffdf4', ceiling: true, noSnap: true, layer: 2, build: (g, c) => {
    box(g, 0.6, 0.04, 0.6, '#e6e6e6', 0, 0, 0); box(g, 0.56, 0.01, 0.56, c, 0, -0.003, 0, EM('#fffdf4', 2)); } },
  { id: 'switchboard', name: 'Switch board', cat: 'Lighting & appliances', w: 0.16, d: 0.03, h: 0.16, color: '#fafafa', elev: 1.2, build: (g, c) => {
    rbox(g, 0.16, 0.16, 0.025, 0.01, c, 0, 0, 0);
    for (let i = 0; i < 3; i++) box(g, 0.028, 0.04, 0.01, '#ddd', -0.05 + i * 0.05, 0.1, 0.016); hc(g, 0.022, 0.01, '#ddd', 0, 0.045, 0.016, 'z'); } },

  // ================= Kitchen gadgets =================
  { id: 'oven', name: 'Oven / microwave', cat: 'Kitchen', w: 0.5, d: 0.4, h: 0.3, color: '#2f3237', tabletop: true, build: (g, c) => {
    rbox(g, 0.5, 0.3, 0.4, 0.02, c, 0, 0, 0, { metalness: 0.4, roughness: 0.4 }); box(g, 0.33, 0.22, 0.01, '#0e0f11', -0.06, 0.04, 0.2, { roughness: 0.1 });
    box(g, 0.3, 0.012, 0.012, CH, -0.06, 0.27, 0.215); for (const y of [0.06, 0.15, 0.23]) sph(g, 0.018, CH, 0.185, y, 0.205); } },
  { id: 'airfryer', name: 'Air fryer', cat: 'Kitchen', w: 0.3, d: 0.35, h: 0.35, color: '#1d1d20', tabletop: true, build: (g, c) => {
    rbox(g, 0.3, 0.35, 0.35, 0.07, c, 0, 0, 0); box(g, 0.2, 0.04, 0.02, '#3b3b40', 0, 0.12, 0.178); box(g, 0.2, 0.025, 0.02, CH, 0, 0.18, 0.178, { metalness: 0.8 });
    box(g, 0.1, 0.03, 0.005, '#3dff8a', 0, 0.3, 0.176, EM('#3dff8a', 1)); cyl(g, 0.03, 0.03, 0.01, '#444', 0.08, 0.35, 0.0); } },
  { id: 'induction', name: 'Induction cooktop', cat: 'Kitchen', w: 0.38, d: 0.38, h: 0.04, color: '#101013', tabletop: true, build: (g, c) => {
    rbox(g, 0.38, 0.04, 0.38, 0.01, c, 0, 0, 0, { roughness: 0.1, metalness: 0.3 }); for (const r of [0.1, 0.07]) { const m = cyl(g, r, r, 0.002, '#5a5a62', 0, 0.04, -0.03, undefined, 32); m.material.wireframe = false; }
    box(g, 0.2, 0.002, 0.04, '#3dff8a', 0, 0.041, 0.15, EM('#3dff8a', 0.8)); } },
  { id: 'chimney', name: 'Kitchen chimney', cat: 'Kitchen', w: 0.9, d: 0.5, h: 0.9, color: '#c4c8cc', elev: 1.6, build: (g, c) => {
    const h = cyl(g, 0.25, 0.64, 0.22, c, 0, 0, 0, { metalness: 0.75, roughness: 0.3 }, 4); h.rotation.y = Math.PI / 4; h.scale.z = 0.56;
    box(g, 0.3, 0.68, 0.28, c, 0, 0.22, -0.11, { metalness: 0.75, roughness: 0.3 });
    for (const x of [-0.25, 0.25]) box(g, 0.08, 0.01, 0.08, '#fff6dd', x, -0.001, 0.0, EM('#fff6dd', 1.5));
    box(g, 0.3, 0.03, 0.01, '#111', 0, 0.06, 0.22 * 0.9); } },
  { id: 'gasstove', name: 'Gas stove', cat: 'Kitchen', w: 0.7, d: 0.45, h: 0.12, color: '#15151a', tabletop: true, build: (g, c) => {
    rbox(g, 0.7, 0.07, 0.45, 0.01, c, 0, 0.03, 0, { roughness: 0.1, metalness: 0.3 }); box(g, 0.7, 0.03, 0.45, '#cfd3d7', 0, 0, 0, { metalness: 0.8 });
    for (const x of [-0.17, 0.17]) { cyl(g, 0.07, 0.07, 0.012, '#8a8f95', x, 0.1, -0.03); cyl(g, 0.035, 0.035, 0.02, '#333', x, 0.1, -0.03); box(g, 0.2, 0.01, 0.01, '#333', x, 0.115, -0.03); box(g, 0.01, 0.01, 0.2, '#333', x, 0.115, -0.03); }
    for (const x of [-0.17, 0.17]) sph(g, 0.022, '#222', x, 0.05, 0.225); } },
  { id: 'gascyl', name: 'Gas cylinder', cat: 'Kitchen', w: 0.32, d: 0.32, h: 0.5, color: '#c0392b', shape: 'round', build: (g, c) => {
    cyl(g, 0.15, 0.15, 0.4, c, 0, 0.03, 0, undefined, 24); sph(g, 0.15, c, 0, 0.43, 0).scale.y = 0.45; cyl(g, 0.16, 0.16, 0.03, mix(c, -0.3), 0, 0, 0); cyl(g, 0.03, 0.03, 0.05, '#333', 0, 0.45, 0); cyl(g, 0.152, 0.152, 0.03, '#eee', 0, 0.2, 0); } },
  { id: 'mixer', name: 'Mixer grinder', cat: 'Kitchen', w: 0.22, d: 0.22, h: 0.38, color: '#9aa0a6', tabletop: true, shape: 'round', build: (g, c) => {
    cyl(g, 0.1, 0.11, 0.16, c, 0, 0, 0, { metalness: 0.5 }); sph(g, 0.02, '#222', 0, 0.1, 0.11); cyl(g, 0.07, 0.065, 0.2, '#d9e6ee', 0, 0.16, 0, GLASS); cyl(g, 0.075, 0.075, 0.02, '#333', 0, 0.36, 0); } },
  { id: 'ro', name: 'Water purifier (RO)', cat: 'Kitchen', w: 0.3, d: 0.18, h: 0.45, color: '#f4f6f8', elev: 1.2, build: (g, c) => {
    rbox(g, 0.3, 0.45, 0.18, 0.03, c, 0, 0, 0); box(g, 0.2, 0.3, 0.01, '#4aa0e0', 0, 0.1, 0.092, { transparent: true, opacity: 0.8 }); cyl(g, 0.012, 0.012, 0.04, CH, 0, 0.04, 0.1); } },

  // ================= Decor & plants =================
  { id: 'fishbowl', name: 'Fish bowl', cat: 'Decor & plants', w: 0.3, d: 0.3, h: 0.32, color: '#9fd6f2', tabletop: true, shape: 'round', build: (g, c) => {
    cyl(g, 0.1, 0.11, 0.025, '#8a6a4a', 0, 0, 0); sph(g, 0.14, '#dff3fb', 0, 0.18, 0, GLASS); sph(g, 0.125, c, 0, 0.17, 0, { transparent: true, opacity: 0.3, depthWrite: false, roughness: 0.1 });
    cyl(g, 0.1, 0.1, 0.02, '#cdbd9a', 0, 0.03, 0); fish(g, 0.04, 0.2, 0.02, 1.2); fish(g, -0.04, 0.14, -0.04, 0.9, '#ffd23a');
    for (let i = 0; i < 4; i++) box(g, 0.006, 0.1 + i * 0.01, 0.006, '#3f8a42', -0.07 + i * 0.015, 0.05, 0.03); } },
  { id: 'aquarium', name: 'Aquarium with stand', cat: 'Decor & plants', w: 1.0, d: 0.4, h: 1.15, color: '#5a4636', build: (g, c) => {
    box(g, 1.0, 0.65, 0.4, c, 0, 0, 0); box(g, 0.01, 0.58, 0.01, '#222', 0, 0.03, 0.202); sph(g, 0.014, GOLD, -0.05, 0.3, 0.208); sph(g, 0.014, GOLD, 0.05, 0.3, 0.208);
    box(g, 1.02, 0.03, 0.42, '#1b1b1e', 0, 0.65, 0); box(g, 0.96, 0.44, 0.36, '#bfe6f5', 0, 0.68, 0, GLASS);
    box(g, 0.94, 0.36, 0.34, '#5ab4dc', 0, 0.7, 0, { transparent: true, opacity: 0.3, depthWrite: false }); box(g, 0.94, 0.04, 0.34, '#cdbd9a', 0, 0.68, 0);
    sph(g, 0.09, '#7b7f85', -0.25, 0.74, -0.05).scale.set(1, 0.7, 0.9); bush(g, 0.3, 0.8, -0.08, 0.07, '#2f8a44', 4); bush(g, -0.38, 0.8, 0.05, 0.06, '#3f9a4a', 5);
    fish(g, 0.1, 0.95, 0.05, 1.6); fish(g, -0.1, 0.85, -0.05, 1.3, '#ffd23a'); fish(g, 0.3, 0.9, 0.08, 1.2, '#e8504a');
    box(g, 1.02, 0.04, 0.42, '#1b1b1e', 0, 1.12, 0); box(g, 0.9, 0.006, 0.3, '#e8f4ff', 0, 1.115, 0, EM('#e8f4ff', 1.2)); } },
  { id: 'snakeplant', name: 'Snake plant', cat: 'Decor & plants', w: 0.35, d: 0.35, h: 0.8, color: '#3e7d43', shape: 'round', build: (g, c) => {
    cyl(g, 0.15, 0.11, 0.25, '#d8d2c8', 0, 0, 0); const R = rng(11);
    for (let i = 0; i < 12; i++) { const a = R() * 6.28, r = R() * 0.07, l = 0.35 + R() * 0.35; const m = box(g, 0.035, l, 0.012, mix(c, (R() - 0.5) * 0.3), Math.cos(a) * r, 0.25, Math.sin(a) * r); m.rotation.y = a; m.rotation.z = (R() - 0.5) * 0.2; } } },
  { id: 'moneyplant', name: 'Money plant (jar)', cat: 'Decor & plants', w: 0.25, d: 0.25, h: 0.5, color: '#2f8a44', tabletop: true, shape: 'round', build: (g, c) => {
    cyl(g, 0.09, 0.08, 0.2, '#cfeaf5', 0, 0, 0, GLASS); cyl(g, 0.08, 0.075, 0.13, '#8fd0ea', 0, 0.01, 0, { transparent: true, opacity: 0.35, depthWrite: false });
    const R = rng(5); for (let i = 0; i < 9; i++) { const y = 0.2 + i * 0.03, a = i * 1.1; const l = sph(g, 0.04, mix(c, (R() - 0.5) * 0.3), Math.cos(a) * 0.07, y + 0.05, Math.sin(a) * 0.07); l.scale.set(1.3, 0.35, 1); l.rotation.y = a; }
    cyl(g, 0.005, 0.005, 0.3, '#3a6a2c', 0, 0.05, 0); } },
  { id: 'tulsi', name: 'Tulsi plant (Vrindavan)', cat: 'Decor & plants', w: 0.45, d: 0.45, h: 1.0, color: '#4f8f3e', build: (g, c) => {
    box(g, 0.34, 0.06, 0.34, '#b9a58c', 0, 0, 0); box(g, 0.28, 0.34, 0.28, '#cdb99d', 0, 0.06, 0); box(g, 0.2, 0.18, 0.02, '#6b4c36', 0, 0.14, 0.141);
    box(g, 0.36, 0.04, 0.36, '#b9a58c', 0, 0.4, 0); box(g, 0.3, 0.1, 0.3, '#7a5a40', 0, 0.44, 0); bush(g, 0, 0.72, 0, 0.18, c, 9);
    cyl(g, 0.01, 0.01, 0.4, '#8a6a4a', 0.0, 0.5, 0); } },
  { id: 'vase', name: 'Flower vase', cat: 'Decor & plants', w: 0.3, d: 0.3, h: 0.8, color: '#3f7cac', shape: 'round', build: (g, c) => {
    cyl(g, 0.08, 0.1, 0.12, c, 0, 0, 0); cyl(g, 0.12, 0.08, 0.16, c, 0, 0.12, 0); cyl(g, 0.05, 0.12, 0.1, c, 0, 0.28, 0); cyl(g, 0.06, 0.05, 0.06, mix(c, 0.2), 0, 0.38, 0);
    const R = rng(21); for (let i = 0; i < 6; i++) { const a = i * 1.05, tl = 0.25 + R() * 0.12; const s = cyl(g, 0.004, 0.004, tl, '#3a6a2c', Math.cos(a) * 0.06 * 0, 0.42, 0); s.rotation.z = Math.cos(a) * 0.35; s.rotation.x = Math.sin(a) * 0.35; s.position.set(Math.cos(a) * 0.05 + tl * 0.18 * Math.cos(a), 0.42 + tl / 2, Math.sin(a) * 0.05 + tl * 0.18 * Math.sin(a)); sph(g, 0.035, ['#e8504a', '#ffd23a', '#f08cb0'][i % 3], Math.cos(a) * (0.05 + tl * 0.36), 0.42 + tl, Math.sin(a) * (0.05 + tl * 0.36)); } } },
  { id: 'curtain', name: 'Curtains', cat: 'Decor & plants', w: 1.6, d: 0.12, h: 2.4, color: '#b86a5a', elev: 0.1, build: (g, c) => {
    hc(g, 0.012, 1.7, '#2b2b2e', 0, 2.3, 0.0, 'x'); sph(g, 0.025, GOLD, -0.85, 2.3, 0); sph(g, 0.025, GOLD, 0.85, 2.3, 0);
    for (const sx of [-1, 1]) for (let i = 0; i < 9; i++) { const x = sx * (0.8 - i * 0.07), z = (i % 2 ? 0.035 : -0.035); box(g, 0.075, 2.2, 0.03, mix(c, i % 2 ? 0.08 : -0.06), x, 0.0, z); } } },

  // ================= Balcony =================
  { id: 'jhula', name: 'Jhula (swing)', cat: 'Balcony', w: 1.4, d: 0.65, h: 2.0, color: '#c98f4a', build: (g, c) => {
    box(g, 1.4, 0.05, 0.05, '#3a2a20', 0, 1.95, 0); box(g, 1.2, 0.05, 0.55, c, 0, 0.45, 0); box(g, 1.2, 0.4, 0.03, c, 0, 0.5, -0.26).rotation.x = -0.15;
    for (const x of [-0.6, 0.6]) { box(g, 0.04, 0.25, 0.5, mix(c, -0.2), x, 0.5, 0); cyl(g, 0.006, 0.006, 1.5, '#bbb', x, 0.5, 0.25, { metalness: 0.8 }); cyl(g, 0.006, 0.006, 1.5, '#bbb', x, 0.5, -0.25, { metalness: 0.8 }); }
    rbox(g, 1.1, 0.08, 0.5, 0.04, '#e9d9bd', 0, 0.5, 0.0); rbox(g, 0.35, 0.3, 0.1, 0.04, '#b0453a', -0.35, 0.58, -0.15).rotation.x = -0.2; rbox(g, 0.35, 0.3, 0.1, 0.04, '#3d7a8a', 0.35, 0.58, -0.15).rotation.x = -0.2; } },
  { id: 'planter', name: 'Planter box', cat: 'Balcony', w: 0.8, d: 0.3, h: 0.45, color: '#3f8a44', build: (g, c) => {
    box(g, 0.8, 0.2, 0.3, '#a65f3d', 0, 0, 0); box(g, 0.82, 0.03, 0.32, '#8a4a2d', 0, 0.2, 0); box(g, 0.74, 0.01, 0.24, '#3a2a1e', 0, 0.23, 0);
    for (let i = 0; i < 4; i++) bush(g, -0.28 + i * 0.19, 0.3, 0, 0.09, c, 30 + i);
    for (const [x, col] of [[-0.2, '#f08cb0'], [0.1, '#ffd23a'], [0.3, '#e8504a']]) sph(g, 0.03, col, x, 0.42, 0.05); } },
  { id: 'clothstand', name: 'Cloth drying stand', cat: 'Balcony', w: 0.7, d: 0.5, h: 1.4, color: '#b9bec4', build: (g, c) => {
    const m = { metalness: 0.7, roughness: 0.35 };
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const l = cyl(g, 0.01, 0.01, 1.4, c, sx * 0.33, 0, sz * 0.2, m); l.rotation.x = -sz * 0.0; }
    for (const y of [1.35, 1.1, 0.85]) for (const sz of [-1, 1]) hc(g, 0.009, 0.68, c, 0, y, sz * 0.2, 'x', m);
    for (const sx of [-1, 1]) hc(g, 0.009, 0.4, c, sx * 0.33, 0.25, 0, 'z', m);
    box(g, 0.3, 0.45, 0.01, '#d84a7a', -0.1, 0.9, 0.2); box(g, 0.25, 0.4, 0.01, '#4a8fd8', 0.2, 0.95, -0.2); } },
];

registerDefs(MORE.filter(d => !d.skip));
