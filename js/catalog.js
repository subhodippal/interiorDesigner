// Procedural 3D furniture / door / window library. Every model is built from
// Three.js primitives, centred on x/z with its base at y=0 and its FRONT facing +z.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mix, rng } from './materials.js';

export const DARK = '#2b2b2e', METAL = '#a3a9b0', WHITE = '#f4f3ef', BLACK = '#17171a', WOOD = '#8a6a4a';

export function put(g, geo, color, x, y, z, o = {}) {
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color, roughness: 0.72, metalness: 0, ...o }));
  m.castShadow = !o.transparent; m.receiveShadow = true;
  m.position.set(x, y, z); g.add(m); return m;
}
export const box = (g, w, h, d, c, x = 0, y = 0, z = 0, o) => put(g, new THREE.BoxGeometry(w, h, d), c, x, y + h / 2, z, o);
export const rbox = (g, w, h, d, r, c, x = 0, y = 0, z = 0, o) =>
  put(g, new RoundedBoxGeometry(w, h, d, 3, Math.max(0.002, Math.min(r, w / 2 - 0.001, h / 2 - 0.001, d / 2 - 0.001))), c, x, y + h / 2, z, o);
export const cyl = (g, rt, rb, h, c, x = 0, y = 0, z = 0, o, seg = 28) => put(g, new THREE.CylinderGeometry(rt, rb, h, seg), c, x, y + h / 2, z, o);
export const sph = (g, r, c, x, y, z, o) => put(g, new THREE.SphereGeometry(r, 20, 14), c, x, y, z, o);
export const legs = (g, hx, hz, h, s, c) => { for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(g, s, h, s, c, sx * hx, 0, sz * hz); };
export const GLASS = { transparent: true, opacity: 0.28, roughness: 0.05, metalness: 0.1, depthWrite: false };

export function artTexture(c) {
  const cv = document.createElement('canvas'); cv.width = cv.height = 256;
  const x = cv.getContext('2d');
  x.fillStyle = mix(c, 0.6); x.fillRect(0, 0, 256, 256);
  const r = rng(parseInt(c.slice(1), 16));
  for (let i = 0; i < 14; i++) {
    x.fillStyle = `hsla(${Math.floor(r() * 360)},45%,${40 + r() * 30}%,.75)`;
    x.beginPath(); x.arc(r() * 256, r() * 256, 20 + r() * 60, 0, 7); x.fill();
  }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
}

function sofaBuild(W, D = 0.9) {
  return (g, c) => {
    const dk = mix(c, -0.1), lt = mix(c, 0.06);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) cyl(g, 0.03, 0.022, 0.12, '#3b2b20', sx * (W / 2 - 0.12), 0, sz * (D / 2 - 0.1));
    rbox(g, W, 0.28, D, 0.06, c, 0, 0.12, 0);
    rbox(g, W, 0.45, 0.24, 0.08, c, 0, 0.4, -D / 2 + 0.12);
    for (const sx of [-1, 1]) rbox(g, 0.22, 0.5, D - 0.05, 0.07, dk, sx * (W / 2 - 0.11), 0.12, 0.02);
    const n = Math.max(1, Math.round((W - 0.44) / 0.56)), cw = (W - 0.44) / n;
    for (let i = 0; i < n; i++) rbox(g, cw - 0.01, 0.14, D - 0.3, 0.05, lt, -((W - 0.44) / 2) + cw * (i + 0.5), 0.4, 0.1);
    if (W > 1.2) {
      rbox(g, 0.42, 0.4, 0.12, 0.05, mix(c, 0.35), -W / 2 + 0.5, 0.52, -0.08).rotation.x = -0.25;
      rbox(g, 0.42, 0.4, 0.12, 0.05, mix(c, -0.25), W / 2 - 0.5, 0.52, -0.08).rotation.x = -0.25;
    }
  };
}
function counterBase(kind) {
  return (g, c) => {
    box(g, 0.56, 0.1, 0.52, '#1d1d20', 0, 0, -0.02);
    box(g, 0.6, 0.76, 0.6, c, 0, 0.1, 0);
    box(g, 0.01, 0.6, 0.01, '#222', 0, 0.2, 0.305); box(g, 0.2, 0.012, 0.02, METAL, 0, 0.78, 0.315);
    box(g, 0.62, 0.04, 0.62, '#d9d6cf', 0, 0.86, 0);
    if (kind === 'sink') {
      box(g, 0.4, 0.004, 0.34, '#8d9399', 0, 0.9, 0.02);
      cyl(g, 0.014, 0.014, 0.22, METAL, 0, 0.9, -0.2); box(g, 0.012, 0.012, 0.12, METAL, 0, 1.1, -0.14);
    }
    if (kind === 'cook') {
      box(g, 0.56, 0.008, 0.5, '#101012', 0, 0.9, 0);
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) cyl(g, 0.07, 0.07, 0.006, '#3a3a3e', sx * 0.14, 0.908, sz * 0.12);
    }
  };
}

const FURN = [
  // ---- Living room
  { id: 'sofa3', name: '3-seat sofa', cat: 'Living room', w: 2.1, d: 0.9, h: 0.85, color: '#c8b7a3', build: sofaBuild(2.1) },
  { id: 'sofa2', name: '2-seat sofa', cat: 'Living room', w: 1.6, d: 0.9, h: 0.85, color: '#9fb0a0', build: sofaBuild(1.6) },
  { id: 'armchair', name: 'Armchair', cat: 'Living room', w: 0.9, d: 0.9, h: 0.85, color: '#b98b66', build: sofaBuild(0.9) },
  { id: 'coffee', name: 'Coffee table', cat: 'Living room', w: 1.1, d: 0.6, h: 0.4, color: '#7a5a3e', build: (g, c) => {
    rbox(g, 1.1, 0.05, 0.6, 0.02, c, 0, 0.35, 0); legs(g, 0.5, 0.25, 0.35, 0.05, DARK); box(g, 1.0, 0.02, 0.5, mix(c, -0.2), 0, 0.14, 0); } },
  { id: 'coffeeR', name: 'Round table', cat: 'Living room', w: 0.8, d: 0.8, h: 0.45, color: '#e5e1d8', shape: 'round', build: (g, c) => {
    cyl(g, 0.4, 0.4, 0.04, c, 0, 0.41, 0); cyl(g, 0.04, 0.04, 0.4, METAL, 0, 0, 0); cyl(g, 0.22, 0.22, 0.02, METAL, 0, 0, 0); } },
  { id: 'tvunit', name: 'TV unit', cat: 'Living room', w: 1.8, d: 0.45, h: 0.5, color: '#6b4f3a', build: (g, c) => {
    box(g, 1.8, 0.38, 0.45, c, 0, 0.12, 0); legs(g, 0.82, 0.18, 0.12, 0.04, DARK);
    for (const x of [-0.45, 0.45]) { box(g, 0.01, 0.34, 0.01, '#222', x, 0.14, 0.226); box(g, 0.03, 0.12, 0.02, METAL, x + 0.07, 0.3, 0.235); } } },
  { id: 'tv', name: 'TV', cat: 'Living room', w: 1.25, d: 0.2, h: 0.75, color: '#141416', tabletop: true, build: (g, c) => {
    box(g, 0.45, 0.02, 0.2, METAL, 0, 0, 0); box(g, 0.08, 0.2, 0.04, METAL, 0, 0.02, 0);
    box(g, 1.25, 0.52, 0.04, c, 0, 0.22, 0, { roughness: 0.15, metalness: 0.3 }); } },
  { id: 'bookshelf', name: 'Bookshelf', cat: 'Living room', w: 0.9, d: 0.35, h: 1.9, color: '#6f5440', build: (g, c) => {
    box(g, 0.03, 1.9, 0.35, c, -0.435, 0, 0); box(g, 0.03, 1.9, 0.35, c, 0.435, 0, 0); box(g, 0.84, 1.9, 0.01, mix(c, -0.2), 0, 0, -0.17);
    const r = rng(7);
    for (let i = 0; i < 6; i++) {
      box(g, 0.84, 0.03, 0.35, c, 0, 0.02 + i * 0.37, 0);
      if (i < 5) { let x = -0.4; while (x < 0.38) { const bw = 0.03 + r() * 0.04, bh = 0.2 + r() * 0.12; box(g, bw, bh, 0.22, `hsl(${Math.floor(r() * 360)},35%,${35 + r() * 25}%)`, x + bw / 2, 0.05 + i * 0.37, -0.03); x += bw + 0.004; if (r() > 0.8) x += 0.12; } }
    } } },
  { id: 'rug', name: 'Rug', cat: 'Living room', w: 2.4, d: 1.6, h: 0.015, color: '#8a7f73', noSnap: true, layer: 0, build: (g, c) => {
    box(g, 2.4, 0.012, 1.6, mix(c, -0.1), 0, 0, 0); box(g, 2.2, 0.014, 1.4, c, 0, 0, 0); box(g, 1.9, 0.016, 1.1, mix(c, 0.12), 0, 0, 0); } },
  // ---- Dining
  { id: 'dtable', name: 'Dining table', cat: 'Dining', w: 1.8, d: 0.9, h: 0.75, color: '#8b6544', build: (g, c) => {
    rbox(g, 1.8, 0.05, 0.9, 0.02, c, 0, 0.7, 0); legs(g, 0.8, 0.38, 0.7, 0.07, mix(c, -0.25)); } },
  { id: 'dtableR', name: 'Round dining table', cat: 'Dining', w: 1.2, d: 1.2, h: 0.75, color: '#d8d2c6', shape: 'round', build: (g, c) => {
    cyl(g, 0.6, 0.6, 0.04, c, 0, 0.71, 0); cyl(g, 0.06, 0.08, 0.7, mix(c, -0.3), 0, 0, 0); cyl(g, 0.3, 0.32, 0.03, mix(c, -0.3), 0, 0, 0); } },
  { id: 'dchair', name: 'Dining chair', cat: 'Dining', w: 0.45, d: 0.5, h: 0.9, color: '#9a8c7e', build: (g, c) => {
    legs(g, 0.19, 0.2, 0.45, 0.04, '#3d3128'); rbox(g, 0.45, 0.06, 0.46, 0.02, c, 0, 0.45, 0.02);
    rbox(g, 0.43, 0.38, 0.04, 0.02, c, 0, 0.51, -0.21); box(g, 0.04, 0.45, 0.04, '#3d3128', -0.19, 0.45, -0.21); box(g, 0.04, 0.45, 0.04, '#3d3128', 0.19, 0.45, -0.21); } },
  { id: 'sideboard', name: 'Sideboard', cat: 'Dining', w: 1.6, d: 0.45, h: 0.85, color: '#7b5a40', build: (g, c) => {
    box(g, 1.6, 0.7, 0.45, c, 0, 0.12, 0); legs(g, 0.74, 0.17, 0.12, 0.04, DARK);
    for (const x of [-0.4, 0, 0.4]) { box(g, 0.01, 0.62, 0.01, '#222', x + 0.2, 0.16, 0.226); box(g, 0.02, 0.1, 0.02, METAL, x + 0.14, 0.5, 0.235); }
    box(g, 1.64, 0.03, 0.47, mix(c, 0.1), 0, 0.82, 0); } },
  // ---- Bedroom
  { id: 'bed', name: 'Double bed', cat: 'Bedroom', w: 1.6, d: 2.0, h: 0.95, color: '#a7b4c2', back: 0.12, build: (g, c) => {
    box(g, 1.6, 0.3, 2.0, '#6b5646', 0, 0.1, 0); rbox(g, 1.52, 0.22, 1.92, 0.06, '#f2f0ec', 0, 0.4, 0.03);
    rbox(g, 1.54, 0.05, 1.25, 0.02, c, 0, 0.6, 0.38); rbox(g, 1.7, 0.95, 0.1, 0.03, '#6b5646', 0, 0, -0.97);
    rbox(g, 0.62, 0.13, 0.4, 0.05, '#fff', -0.38, 0.62, -0.72); rbox(g, 0.62, 0.13, 0.4, 0.05, '#fff', 0.38, 0.62, -0.72); } },
  { id: 'bed1', name: 'Single bed', cat: 'Bedroom', w: 0.95, d: 2.0, h: 0.9, color: '#c3a98f', back: 0.12, build: (g, c) => {
    box(g, 0.95, 0.3, 2.0, '#6b5646', 0, 0.1, 0); rbox(g, 0.9, 0.22, 1.92, 0.06, '#f2f0ec', 0, 0.4, 0.03);
    rbox(g, 0.92, 0.05, 1.25, 0.02, c, 0, 0.6, 0.38); rbox(g, 1.0, 0.9, 0.1, 0.03, '#6b5646', 0, 0, -0.97); rbox(g, 0.6, 0.13, 0.4, 0.05, '#fff', 0, 0.62, -0.72); } },
  { id: 'nightstand', name: 'Nightstand', cat: 'Bedroom', w: 0.45, d: 0.4, h: 0.5, color: '#7b5d45', build: (g, c) => {
    box(g, 0.45, 0.36, 0.4, c, 0, 0.12, 0); legs(g, 0.19, 0.16, 0.12, 0.03, DARK); box(g, 0.47, 0.02, 0.42, mix(c, 0.1), 0, 0.48, 0);
    box(g, 0.4, 0.01, 0.01, '#222', 0, 0.3, 0.2); sph(g, 0.015, METAL, 0, 0.38, 0.21); sph(g, 0.015, METAL, 0, 0.22, 0.21); } },
  { id: 'wardrobe', name: 'Wardrobe', cat: 'Bedroom', w: 1.6, d: 0.6, h: 2.2, color: '#d6cfc3', build: (g, c) => {
    box(g, 1.6, 2.2, 0.6, c, 0, 0, 0);
    for (const x of [-0.267, 0.267]) box(g, 0.012, 2.1, 0.012, '#555', x, 0.05, 0.302);
    for (const x of [-0.21, -0.32, 0.21, 0.32]) box(g, 0.02, 0.25, 0.02, METAL, x, 1.0, 0.31); } },
  { id: 'dresser', name: 'Dresser', cat: 'Bedroom', w: 1.2, d: 0.5, h: 0.8, color: '#9b7c5e', build: (g, c) => {
    box(g, 1.2, 0.68, 0.5, c, 0, 0.12, 0); legs(g, 0.55, 0.2, 0.12, 0.04, DARK);
    for (let i = 0; i < 3; i++) { box(g, 1.1, 0.008, 0.01, '#2a2a2a', 0, 0.3 + i * 0.2, 0.252); sph(g, 0.016, METAL, 0, 0.22 + i * 0.2, 0.26); } } },
  // ---- Kitchen
  { id: 'kbase', name: 'Base cabinet', cat: 'Kitchen', w: 0.6, d: 0.6, h: 0.9, color: '#e8e4dc', build: counterBase('base') },
  { id: 'ksink', name: 'Sink cabinet', cat: 'Kitchen', w: 0.6, d: 0.6, h: 0.9, color: '#e8e4dc', build: counterBase('sink') },
  { id: 'kcook', name: 'Cooktop', cat: 'Kitchen', w: 0.6, d: 0.6, h: 0.9, color: '#e8e4dc', build: counterBase('cook') },
  { id: 'wallcab', name: 'Wall cabinet', cat: 'Kitchen', w: 0.6, d: 0.35, h: 0.7, color: '#e8e4dc', elev: 1.5, noSnap: false, build: (g, c) => {
    box(g, 0.6, 0.7, 0.35, c, 0, 0, 0); box(g, 0.01, 0.62, 0.01, '#444', 0, 0.04, 0.178); box(g, 0.02, 0.15, 0.02, METAL, 0.05, 0.1, 0.19); } },
  { id: 'fridge', name: 'Refrigerator', cat: 'Kitchen', w: 0.7, d: 0.7, h: 1.8, color: '#cfd3d8', build: (g, c) => {
    rbox(g, 0.7, 1.8, 0.7, 0.03, c, 0, 0, 0, { metalness: 0.5, roughness: 0.35 }); box(g, 0.7, 0.01, 0.01, '#333', 0, 1.15, 0.355);
    box(g, 0.025, 0.5, 0.03, '#777', 0.28, 1.25, 0.38); box(g, 0.025, 0.7, 0.03, '#777', 0.28, 0.35, 0.38); } },
  { id: 'island', name: 'Kitchen island', cat: 'Kitchen', w: 1.8, d: 0.9, h: 0.92, color: '#3f5a6b', build: (g, c) => {
    box(g, 1.7, 0.86, 0.8, c, 0, 0, -0.02); box(g, 1.85, 0.06, 0.95, '#ddd9d1', 0, 0.86, 0); } },
  { id: 'stool', name: 'Bar stool', cat: 'Kitchen', w: 0.4, d: 0.4, h: 0.75, color: '#2f3135', shape: 'round', build: (g, c) => {
    cyl(g, 0.17, 0.17, 0.06, c, 0, 0.68, 0); cyl(g, 0.025, 0.025, 0.65, METAL, 0, 0.03, 0); cyl(g, 0.15, 0.15, 0.03, METAL, 0, 0, 0); } },
  // ---- Bathroom
  { id: 'toilet', name: 'Toilet', cat: 'Bathroom', w: 0.4, d: 0.7, h: 0.8, color: '#fafafa', build: (g, c) => {
    const bowl = cyl(g, 0.19, 0.14, 0.4, c, 0, 0, 0.03); bowl.scale.z = 1.7;
    const seat = cyl(g, 0.19, 0.19, 0.03, '#f0f0f0', 0, 0.4, 0.03); seat.scale.z = 1.7;
    box(g, 0.38, 0.38, 0.16, c, 0, 0.42, -0.27); } },
  { id: 'vanity', name: 'Vanity sink', cat: 'Bathroom', w: 0.6, d: 0.45, h: 0.9, color: '#cdbba5', build: (g, c) => {
    box(g, 0.6, 0.7, 0.45, c, 0, 0, 0); box(g, 0.62, 0.05, 0.47, '#f2f2f2', 0, 0.7, 0); cyl(g, 0.17, 0.14, 0.02, '#d9dee2', 0, 0.74, 0.03);
    cyl(g, 0.014, 0.014, 0.14, METAL, 0, 0.75, -0.16); box(g, 0.012, 0.012, 0.1, METAL, 0, 0.88, -0.11); } },
  { id: 'bathtub', name: 'Bathtub', cat: 'Bathroom', w: 1.7, d: 0.75, h: 0.55, color: '#fafafa', build: (g, c) => {
    rbox(g, 1.7, 0.55, 0.75, 0.1, c, 0, 0, 0); rbox(g, 1.5, 0.05, 0.58, 0.08, '#c9d3da', 0, 0.52, 0); cyl(g, 0.014, 0.014, 0.15, METAL, 0.78, 0.55, 0); } },
  { id: 'shower', name: 'Shower', cat: 'Bathroom', w: 0.9, d: 0.9, h: 2.0, color: '#eceff1', build: (g, c) => {
    box(g, 0.9, 0.06, 0.9, c, 0, 0, 0);
    box(g, 0.02, 1.9, 0.9, '#bfe0f0', 0.44, 0.06, 0, GLASS); box(g, 0.9, 1.9, 0.02, '#bfe0f0', 0, 0.06, 0.44, GLASS);
    box(g, 0.04, 1.94, 0.04, METAL, 0.44, 0.06, 0.44); cyl(g, 0.012, 0.012, 1.6, METAL, -0.4, 0.3, -0.4); sph(g, 0.07, METAL, -0.4, 1.95, -0.33); } },
  // ---- Home office
  { id: 'desk', name: 'Desk', cat: 'Home office', w: 1.4, d: 0.7, h: 0.75, color: '#caa882', build: (g, c) => {
    rbox(g, 1.4, 0.04, 0.7, 0.015, c, 0, 0.71, 0); box(g, 0.04, 0.71, 0.62, '#37393d', -0.66, 0, 0); box(g, 0.04, 0.71, 0.62, '#37393d', 0.66, 0, 0); box(g, 1.28, 0.35, 0.02, '#37393d', 0, 0.3, -0.28); } },
  { id: 'officechair', name: 'Office chair', cat: 'Home office', w: 0.6, d: 0.6, h: 1.0, color: '#222428', shape: 'round', build: (g, c) => {
    for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; const m = box(g, 0.28, 0.03, 0.04, '#333', Math.cos(a) * 0.14, 0.05, Math.sin(a) * 0.14); m.rotation.y = -a; sph(g, 0.03, '#111', Math.cos(a) * 0.27, 0.035, Math.sin(a) * 0.27); }
    cyl(g, 0.03, 0.03, 0.32, METAL, 0, 0.08, 0); rbox(g, 0.5, 0.09, 0.5, 0.04, c, 0, 0.4, 0.02); rbox(g, 0.46, 0.5, 0.07, 0.04, c, 0, 0.48, -0.24); } },
  // ---- Decor
  { id: 'lamp', name: 'Floor lamp', cat: 'Decor', w: 0.4, d: 0.4, h: 1.6, color: '#f1e3bd', shape: 'round', build: (g, c) => {
    cyl(g, 0.16, 0.18, 0.025, DARK, 0, 0, 0); cyl(g, 0.012, 0.012, 1.3, '#555', 0, 0.02, 0);
    cyl(g, 0.13, 0.2, 0.3, c, 0, 1.3, 0, { emissive: '#ffd98a', emissiveIntensity: 0.45 }); } },
  { id: 'plant', name: 'Potted plant', cat: 'Decor', w: 0.5, d: 0.5, h: 1.2, color: '#4a8a42', shape: 'round', build: (g, c) => {
    cyl(g, 0.2, 0.15, 0.3, '#c9c3b9', 0, 0, 0); cyl(g, 0.02, 0.02, 0.5, '#5a4630', 0, 0.3, 0);
    const r = rng(3); for (let i = 0; i < 9; i++) { const s = sph(g, 0.14 + r() * 0.1, mix(c, (r() - 0.5) * 0.25), (r() - 0.5) * 0.3, 0.55 + r() * 0.6, (r() - 0.5) * 0.3); s.scale.y = 0.8; } } },
  { id: 'painting', name: 'Wall painting', cat: 'Decor', w: 1.0, d: 0.05, h: 0.7, color: '#c9a46a', elev: 1.3, build: (g, c) => {
    box(g, 1.0, 0.7, 0.04, '#26221f', 0, 0, 0);
    const p = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.6), new THREE.MeshStandardMaterial({ map: artTexture(c), roughness: 0.8 }));
    p.position.set(0, 0.35, 0.021); g.add(p); } },
  { id: 'mirror', name: 'Round mirror', cat: 'Decor', w: 0.8, d: 0.05, h: 0.8, color: '#2a2a2a', elev: 1.0, shape: 'round', build: (g, c) => {
    const f = cyl(g, 0.4, 0.4, 0.04, c, 0, 0, 0); f.rotation.x = Math.PI / 2; f.position.set(0, 0.4, 0);
    const m = cyl(g, 0.36, 0.36, 0.045, '#dfeaf0', 0, 0, 0, { metalness: 0.15, roughness: 0.08, emissive: '#8fb0c0', emissiveIntensity: 0.55 }); m.rotation.x = Math.PI / 2; m.position.set(0, 0.4, 0.002); } },
  { id: 'pendant', name: 'Pendant light', cat: 'Decor', w: 0.6, d: 0.6, h: 0.9, color: '#d9c8a0', ceiling: true, noSnap: true, layer: 2, shape: 'round', build: (g, c) => {
    cyl(g, 0.006, 0.006, 0.68, '#111', 0, 0.22, 0); cyl(g, 0.06, 0.3, 0.22, c, 0, 0, 0, { emissive: '#ffe2a0', emissiveIntensity: 0.35 }); sph(g, 0.07, '#fff6dd', 0, 0.05, 0, { emissive: '#fff0c0', emissiveIntensity: 1 }); } },
];

export const OPENINGS = [
  { id: 'door1', kind: 'door', variant: 'single', name: 'Door (flush)', w: 0.9, h: 2.05, sill: 0 },
  { id: 'doorB', kind: 'door', variant: 'single', name: 'Bathroom door', w: 0.75, h: 2.0, sill: 0 },
  { id: 'doorP', kind: 'door', variant: 'panel', name: 'Panel door (wood)', w: 0.9, h: 2.1, sill: 0 },
  { id: 'doorG', kind: 'door', variant: 'glassdoor', name: 'Glass-panel door', w: 0.9, h: 2.1, sill: 0 },
  { id: 'doorM', kind: 'door', variant: 'main', name: 'Main door (carved)', w: 1.5, h: 2.3, sill: 0 },
  { id: 'door2', kind: 'door', variant: 'double', name: 'Double door', w: 1.6, h: 2.1, sill: 0 },
  { id: 'doorF', kind: 'door', variant: 'french', name: 'French door', w: 1.5, h: 2.2, sill: 0 },
  { id: 'slide', kind: 'door', variant: 'sliding', name: 'Sliding glass door', w: 2.2, h: 2.2, sill: 0 },
  { id: 'doorBf', kind: 'door', variant: 'bifold', name: 'Folding door', w: 1.8, h: 2.1, sill: 0 },
  { id: 'doorBarn', kind: 'door', variant: 'barn', name: 'Barn door', w: 1.0, h: 2.1, sill: 0 },
  { id: 'doorW', kind: 'door', variant: 'woodplank', name: 'Wooden door (planks)', w: 0.9, h: 2.1, sill: 0 },
  { id: 'doorW2', kind: 'door', variant: 'woodplank', name: 'Wooden door (wide)', w: 1.0, h: 2.2, sill: 0 },
  { id: 'doorPvc', kind: 'door', variant: 'pvcdoor', name: 'PVC door', w: 0.75, h: 2.0, sill: 0 },
  { id: 'doorPvc2', kind: 'door', variant: 'pvcdoor', name: 'PVC door (bathroom)', w: 0.7, h: 1.95, sill: 0 },
  { id: 'doorA', kind: 'door', variant: 'archdoor', shape: 'arch', name: 'Arched door', w: 0.95, h: 2.25, sill: 0 },
  { id: 'win1', kind: 'window', variant: 'window', name: 'Window', w: 1.2, h: 1.2, sill: 0.9 },
  { id: 'win2', kind: 'window', variant: 'window', name: 'Large window', w: 2.0, h: 1.4, sill: 0.7 },
  { id: 'winSl', kind: 'window', variant: 'slidewin', name: 'Sliding window', w: 1.5, h: 1.2, sill: 0.9 },
  { id: 'winC', kind: 'window', variant: 'casement', name: 'Casement window', w: 1.0, h: 1.3, sill: 0.85 },
  { id: 'winP', kind: 'window', variant: 'picture', name: 'Picture window', w: 2.4, h: 1.5, sill: 0.6 },
  { id: 'winG', kind: 'window', variant: 'grillwin', name: 'Grill window', w: 1.2, h: 1.2, sill: 0.9 },
  { id: 'winV', kind: 'window', variant: 'ventilator', name: 'Ventilator (louvre)', w: 0.5, h: 0.45, sill: 1.9 },
  { id: 'winS', kind: 'window', variant: 'window', name: 'Small window', w: 0.6, h: 0.6, sill: 1.5 },
  { id: 'winF', kind: 'window', variant: 'window', name: 'French window', w: 1.2, h: 2.1, sill: 0.05 },
  { id: 'winA', kind: 'window', variant: 'archwin', shape: 'arch', name: 'Arched window', w: 0.9, h: 1.5, sill: 0.8 },
  { id: 'winR', kind: 'window', variant: 'roundwin', shape: 'round', name: 'Round window', w: 0.8, h: 0.8, sill: 1.3 },
];

export const CATS = ['Living room', 'Dining', 'Bedroom', 'Kitchen', 'Bathroom', 'Home office', 'Wall decor', 'Lighting & appliances', 'Decor & plants', 'Balcony'];
const RECAT = { lamp: 'Lighting & appliances', pendant: 'Lighting & appliances', painting: 'Wall decor', mirror: 'Wall decor', plant: 'Decor & plants' };
FURN.forEach(d => { if (RECAT[d.id]) d.cat = RECAT[d.id]; });
export const DEFS = FURN;
const DEF_MAP = Object.fromEntries(FURN.map(d => [d.id, d]));
/** Add more model definitions (used by furniture2.js). */
export function registerDefs(list) { for (const d of list) { if (!DEF_MAP[d.id]) { FURN.push(d); DEF_MAP[d.id] = d; } } }
const OP_MAP = Object.fromEntries(OPENINGS.map(d => [d.id, d]));
export const getDef = id => DEF_MAP[id];
export const getOpeningDef = id => OP_MAP[id];
export const layerOf = it => { const d = DEF_MAP[it.type]; return d && d.layer != null ? d.layer : it.elev > 0.9 ? 2 : 1; };

export function buildItem(item) {
  const g = new THREE.Group();
  const d = DEF_MAP[item.type]; if (!d) return g;
  const inner = new THREE.Group();
  d.build(inner, item.color);
  inner.scale.set(item.w / d.w, item.h / d.h, item.d / d.d);
  g.add(inner);
  g.userData = { kind: 'item', id: item.id };
  return g;
}

const archPath = (P, R, cy, y0) => { P.moveTo(-R, y0); P.lineTo(-R, cy); P.absarc(0, cy, R, Math.PI, 0, true); P.lineTo(R, y0); P.closePath(); return P; };
const extr = (shape, depth) => { const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false }); g.translate(0, 0, -depth / 2); return g; };

/** Door/window model in wall-local space: x along the wall (centred), y up, z across. */
export function buildOpening(op, wt) {
  const g = new THREE.Group();
  const w = op.w, h = op.h, s = op.sill, fw = 0.05, fd = wt + 0.03, v = op.variant, door = op.kind === 'door';
  const woody = ['main', 'panel', 'barn', 'archdoor', 'glassdoor', 'woodplank'].includes(v);
  const fc = door ? (woody ? '#7a4d2b' : '#f3f1ec') : '#26282b', leaf = woody ? '#a8724a' : '#efece6', leafD = mix(leaf, -0.2);
  const hx = op.hinge ? -1 : 1, zoff = op.flip ? 0.025 : -0.025;
  const glass = (gw, gh, x, y, z = 0) => { const m = box(g, gw, gh, 0.012, '#a9d4ea', x, y, z, GLASS); m.castShadow = false; return m; };
  const handle = (x, y, z, col = METAL) => { box(g, 0.12, 0.025, 0.035, col, x, y, z + 0.035); box(g, 0.12, 0.025, 0.035, col, x, y, z - 0.035); };
  const bar = (bw, bh, x, y, z = 0, c = fc) => box(g, bw, bh, 0.03, c, x, y, z);
  const R = w / 2, cy = h - R;

  // ---- frame
  if (op.shape === 'arch') {
    let geo;
    if (door) {
      const P = new THREE.Shape(); P.moveTo(-R, 0); P.lineTo(-R, cy); P.absarc(0, cy, R, Math.PI, 0, true); P.lineTo(R, 0); P.lineTo(R - fw, 0); P.lineTo(R - fw, cy); P.absarc(0, cy, R - fw, 0, Math.PI, false); P.lineTo(-R + fw, 0); P.closePath();
      geo = extr(P, fd);
    } else {
      const P = archPath(new THREE.Shape(), R, cy, 0); P.holes.push(archPath(new THREE.Path(), R - fw, cy, fw)); geo = extr(P, fd);
    }
    put(g, geo, fc, 0, s, 0);
  } else if (op.shape === 'round') {
    const P = new THREE.Shape(); P.absarc(0, 0, R, 0, Math.PI * 2, false); const H = new THREE.Path(); H.absarc(0, 0, R - fw, 0, Math.PI * 2, true); P.holes.push(H);
    put(g, extr(P, fd), fc, 0, s + R, 0);
  } else if (v !== 'barn') {
    box(g, fw, h, fd, fc, -w / 2 + fw / 2, s, 0); box(g, fw, h, fd, fc, w / 2 - fw / 2, s, 0); box(g, w, fw, fd, fc, 0, s + h - fw, 0);
    if (!door) { box(g, w, fw, fd, fc, 0, s, 0); box(g, w + 0.12, 0.03, wt + 0.1, '#e9e7e2', 0, s - 0.03, 0.02); }
  }

  const nf = g.children.length;
  switch (v) {
    case 'window':
      glass(w - fw * 2, h - fw * 2, 0, s + fw);
      if (w > 1.0) box(g, 0.04, h - fw * 2, 0.05, fc, 0, s + fw, 0);
      if (h > 1.8) box(g, w - fw * 2, 0.04, 0.05, fc, 0, s + h * 0.65, 0);
      break;
    case 'slidewin':
      for (const sx of [-1, 1]) {
        const pw = (w - fw * 2) / 2 + 0.02, x0 = sx * ((w - fw * 2) / 4), z = sx * 0.02, y0 = s + fw, hh = h - fw * 2;
        box(g, pw, 0.035, 0.035, fc, x0, y0, z); box(g, pw, 0.035, 0.035, fc, x0, y0 + hh - 0.035, z);
        box(g, 0.035, hh, 0.035, fc, x0 - pw / 2 + 0.0175, y0, z); box(g, 0.035, hh, 0.035, fc, x0 + pw / 2 - 0.0175, y0, z);
        glass(pw - 0.05, hh - 0.05, x0, y0 + 0.025, z);
      }
      break;
    case 'casement':
      glass(w - fw * 2, h - fw * 2, 0, s + fw); box(g, 0.045, h - fw * 2, 0.05, fc, 0, s + fw, 0);
      for (const sx of [-1, 1]) { box(g, 0.02, 0.1, 0.03, METAL, sx * 0.05, s + h / 2, 0.03); box(g, w / 2 - fw - 0.03, 0.025, 0.03, fc, sx * (w / 4 - 0.005), s + h * 0.35, 0); }
      break;
    case 'picture':
      glass(w - fw * 2, h - fw * 2, 0, s + fw);
      break;
    case 'grillwin': {
      glass(w - fw * 2, h - fw * 2, 0, s + fw); if (w > 1.0) box(g, 0.04, h - fw * 2, 0.05, fc, 0, s + fw, 0);
      const zg = wt / 2 + 0.025, n = Math.floor((w - fw * 2) / 0.1);
      for (let i = 0; i <= n; i++) box(g, 0.014, h - fw * 2, 0.014, '#1d1e20', -(w - fw * 2) / 2 + i * (w - fw * 2) / n, s + fw, zg, { metalness: 0.6, roughness: 0.4 });
      for (const f of [0.2, 0.5, 0.8]) box(g, w - fw * 2, 0.018, 0.018, '#1d1e20', 0, s + fw + (h - fw * 2) * f, zg);
      break; }
    case 'ventilator': {
      const n = Math.max(2, Math.floor((h - fw * 2) / 0.06));
      for (let i = 0; i < n; i++) { const m = box(g, w - fw * 2, 0.008, 0.1, '#d6d8da', 0, s + fw + i * ((h - fw * 2) / n) + 0.02, 0); m.rotation.x = 0.7; }
      break; }
    case 'archwin': {
      const m = new THREE.Mesh(new THREE.ShapeGeometry(archPath(new THREE.Shape(), R - fw, cy, fw)), new THREE.MeshStandardMaterial({ ...GLASS, color: '#a9d4ea' }));
      m.position.set(0, s, 0); g.add(m); box(g, 0.04, h - fw - 0.1, 0.05, fc, 0, s + fw, 0); box(g, w - fw * 2, 0.04, 0.05, fc, 0, s + cy - 0.02, 0);
      break; }
    case 'roundwin': {
      const m = new THREE.Mesh(new THREE.CircleGeometry(R - fw, 40), new THREE.MeshStandardMaterial({ ...GLASS, color: '#a9d4ea' }));
      m.position.set(0, s + R, 0); g.add(m); box(g, 0.035, w - fw * 2, 0.04, fc, 0, s + fw, 0); box(g, w - fw * 2, 0.035, 0.04, fc, 0, s + R - 0.0175, 0);
      break; }
    case 'double': {
      const pw = (w - fw * 2) / 2 - 0.004;
      for (const sx of [-1, 1]) box(g, pw, h - fw - 0.01, 0.045, leaf, sx * (pw / 2 + 0.002), 0.01, zoff);
      handle(-0.07, 1.0, zoff); handle(0.07, 1.0, zoff);
      break; }
    case 'french': {
      const pw = (w - fw * 2) / 2 - 0.004, hh = h - fw - 0.01;
      for (const sx of [-1, 1]) {
        const x0 = sx * (pw / 2 + 0.002);
        box(g, pw, 0.06, 0.04, fc, x0, 0.01, zoff); box(g, pw, 0.05, 0.04, fc, x0, hh - 0.04, zoff);
        box(g, 0.05, hh, 0.04, fc, x0 - pw / 2 + 0.025, 0.01, zoff); box(g, 0.05, hh, 0.04, fc, x0 + pw / 2 - 0.025, 0.01, zoff);
        glass(pw - 0.1, hh - 0.14, x0, 0.07, zoff);
        box(g, 0.02, hh - 0.14, 0.03, fc, x0, 0.07, zoff); for (const f of [0.25, 0.5, 0.75]) box(g, pw - 0.1, 0.02, 0.03, fc, x0, 0.07 + (hh - 0.14) * f, zoff);
      }
      handle(-0.06, 1.0, zoff, GOLD_); handle(0.06, 1.0, zoff, GOLD_);
      break; }
    case 'sliding':
      for (const sx of [-1, 1]) {
        const pw = (w - fw * 2) / 2 + 0.03;
        box(g, pw, 0.04, 0.04, '#2a2c2f', sx * (pw / 2 - 0.03), 0.01, sx * 0.025); box(g, pw, 0.04, 0.04, '#2a2c2f', sx * (pw / 2 - 0.03), h - fw - 0.04, sx * 0.025);
        box(g, 0.04, h - fw - 0.01, 0.04, '#2a2c2f', sx * (w / 2 - fw - 0.02), 0.01, sx * 0.025);
        const m = box(g, pw - 0.04, h - fw - 0.09, 0.012, '#a9d4ea', sx * (pw / 2 - 0.03), 0.05, sx * 0.025, GLASS); m.castShadow = false;
      }
      break;
    case 'bifold': {
      const n = 4, pw = (w - fw * 2) / n;
      for (let i = 0; i < n; i++) {
        const m = box(g, pw * 0.97, h - fw - 0.03, 0.025, i % 2 ? leaf : mix(leaf, -0.06), -(w - fw * 2) / 2 + pw * (i + 0.5) * 0.93 + 0.04, 0.015, (i % 2 ? 1 : -1) * 0.035);
        m.rotation.y = (i % 2 ? 1 : -1) * 0.38;
        for (let k = 0; k < 8; k++) { const l = box(g, pw * 0.8, 0.008, 0.01, mix(leaf, -0.25), 0, 0.2 + k * 0.22, 0.014); l.parent.remove(l); m.add(l); l.position.set(0, -((h - fw - 0.03) / 2) + 0.2 + k * 0.22, 0.014); }
      }
      break; }
    case 'barn': {
      const zb = wt / 2 + 0.045, lw = w + 0.1, lh = h - 0.02;
      box(g, lw, lh, 0.04, leaf, 0, 0.01, zb);
      for (let i = 1; i < 6; i++) box(g, 0.006, lh - 0.02, 0.006, leafD, -lw / 2 + (lw * i) / 6, 0.02, zb + 0.022);
      const br = box(g, Math.hypot(lw, lh) - 0.2, 0.08, 0.02, '#1d1e20', 0, lh / 2 - 0.04, zb + 0.03); br.rotation.z = Math.atan2(lh, lw) * 0.96;
      box(g, lw, 0.08, 0.02, '#1d1e20', 0, lh - 0.08, zb + 0.03); box(g, lw, 0.08, 0.02, '#1d1e20', 0, 0.12, zb + 0.03);
      hc(g, 0.012, w * 2.1, '#1d1e20', 0, lh + 0.1, zb + 0.04, 'x'); for (const x of [-lw * 0.33, lw * 0.33]) { box(g, 0.04, 0.12, 0.012, '#1d1e20', x, lh - 0.0, zb + 0.03); sph(g, 0.03, '#2b2b2e', x, lh + 0.1, zb + 0.04); }
      box(g, 0.03, 0.4, 0.04, METAL, lw * 0.32, 0.9, zb + 0.05);
      break; }
    case 'panel': {
      box(g, w - fw * 2, h - fw - 0.01, 0.045, leaf, 0, 0.01, zoff);
      const iw = (w - fw * 2 - 0.2) / 2, ih = (h - 0.3) / 2 - 0.06;
      for (const zs of [-1, 1]) for (const cxp of [-1, 1]) for (const [yy, hh] of [[0.18, ih * 1.0], [0.18 + ih + 0.1, ih * 1.02]]) box(g, iw, hh, 0.012, leafD, cxp * (iw / 2 + 0.04), yy + 0.02, zoff + zs * 0.0265);
      handle(hx * (w / 2 - 0.1), 1.0, zoff, GOLD_);
      break; }
    case 'glassdoor': {
      const ww = w - fw * 2, hh = h - fw - 0.01, gy = hh * 0.45;
      box(g, ww, gy, 0.045, leaf, 0, 0.01, zoff);
      box(g, 0.08, hh - gy, 0.045, leaf, -ww / 2 + 0.04, 0.01 + gy, zoff); box(g, 0.08, hh - gy, 0.045, leaf, ww / 2 - 0.04, 0.01 + gy, zoff);
      box(g, ww, 0.09, 0.045, leaf, 0, 0.01 + hh - 0.09, zoff); box(g, ww, 0.07, 0.045, leaf, 0, 0.01 + gy, zoff);
      glass(ww - 0.16, hh - gy - 0.16, 0, 0.01 + gy + 0.07, zoff); box(g, 0.02, hh - gy - 0.16, 0.03, leaf, 0, 0.01 + gy + 0.07, zoff);
      box(g, ww - 0.3, gy - 0.3, 0.012, leafD, 0, 0.16, zoff + (op.flip ? 0.0265 : -0.0265));
      handle(hx * (w / 2 - 0.1), 1.0, zoff, GOLD_);
      break; }
    case 'woodplank': {
      const ww = w - fw * 2, hh = h - fw - 0.01, n = Math.max(4, Math.round(ww / 0.12)), pw = ww / n;
      for (let i = 0; i < n; i++) box(g, pw - 0.004, hh, 0.045, i % 2 ? mix(leaf, -0.08) : leaf, -ww / 2 + pw * (i + 0.5), 0.01, zoff);
      const zb = zoff + (op.flip ? 0.03 : -0.03);
      for (const y of [0.2, hh - 0.3]) box(g, ww - 0.1, 0.12, 0.018, leafD, 0, y, zb);
      const dg = box(g, ww - 0.1, 0.1, 0.018, leafD, 0, hh / 2 - 0.05, zb); dg.rotation.z = Math.atan2(hh - 0.5, ww - 0.1);
      handle(hx * (w / 2 - 0.1), 1.0, zoff, '#2a2a2e');
      break; }
    case 'pvcdoor': {
      const ww = w - fw * 2, hh = h - fw - 0.01, pv = '#e9dfc8', pd = mix(pv, -0.1);
      box(g, ww, hh, 0.04, pv, 0, 0.01, zoff);
      for (const zs of [-1, 1]) for (const [yy, ph] of [[0.15, hh * 0.38], [0.15 + hh * 0.42, hh * 0.38]]) box(g, ww - 0.2, ph, 0.01, pd, 0, yy, zoff + zs * 0.024);
      for (let i = 0; i < 6; i++) box(g, ww - 0.22, 0.006, 0.012, mix(pv, 0.1), 0, 0.2 + i * 0.06, zoff + (op.flip ? 0.03 : -0.03));
      handle(hx * (w / 2 - 0.1), 1.0, zoff, '#bbb');
      break; }
    case 'main': {
      const pw = (w - fw * 2) / 2 - 0.004, hh = h - fw - 0.01;
      for (const sx of [-1, 1]) {
        const x0 = sx * (pw / 2 + 0.002);
        box(g, pw, hh, 0.05, leaf, x0, 0.01, zoff);
        for (const zs of [-1, 1]) for (const cc of [-1, 1]) for (let r = 0; r < 4; r++) {
          const ph = r === 3 ? 0.4 : r === 0 ? 0.45 : 0.36; const y = 0.15 + [0, 0.5, 0.92, 1.35][r] + 0.05;
          if (y + ph < hh) box(g, pw / 2 - 0.1, ph, 0.016, leafD, x0 + cc * (pw / 4), y, zoff + zs * 0.032);
        }
        for (let k = 0; k < 5; k++) for (const zs of [-1, 1]) sph(g, 0.012, GOLD_, x0, 0.25 + k * 0.4, zoff + zs * 0.036);
      }
      for (const zs of [-1, 1]) { sph(g, 0.03, GOLD_, -0.09, 1.05, zoff + zs * 0.05); sph(g, 0.03, GOLD_, 0.09, 1.05, zoff + zs * 0.05); box(g, 0.02, 0.35, 0.03, GOLD_, -0.045, 0.9, zoff + zs * 0.045); box(g, 0.02, 0.35, 0.03, GOLD_, 0.045, 0.9, zoff + zs * 0.045); }
      break; }
    case 'archdoor': {
      const P = archPath(new THREE.Shape(), R - fw - 0.004, cy, 0.01);
      put(g, extr(P, 0.045), leaf, 0, 0, zoff);
      box(g, 0.012, 1.2, 0.02, leafD, 0, 0.3, zoff - 0.026); handle(hx * (w / 2 - 0.12), 1.0, zoff, GOLD_);
      break; }
    default: // 'single'
      box(g, w - fw * 2, h - fw - 0.01, 0.045, leaf, 0, 0.01, zoff);
      box(g, w - fw * 2 - 0.2, h - 0.5, 0.012, '#e2ded6', 0, 0.2, zoff + (op.flip ? 0.026 : -0.026));
      handle(hx * (w / 2 - 0.1), 1.0, zoff);
  }
  // ---- open / close: move the leaf parts (everything added after the frame) onto hinges / rails
  const SW = ['single', 'panel', 'glassdoor', 'archdoor', 'window', 'casement', 'grillwin', 'archwin', 'main', 'double', 'french'];
  const SL = ['sliding', 'slidewin', 'barn'];
  const parts = g.children.slice(nf);
  if (parts.length && (SW.includes(v) || SL.includes(v) || v === 'bifold')) {
    parts.forEach(p => g.remove(p));
    const two = ['main', 'double', 'french', 'casement', 'sliding', 'slidewin'].includes(v) || (['window', 'grillwin'].includes(v) && w > 1.0);
    const side = op.flip ? 1 : -1, hin = w / 2 - fw;
    const mk = (list, hx) => { const pv = new THREE.Group(); pv.position.set(hx, 0, 0); list.forEach(p => { p.position.x -= hx; pv.add(p); }); g.add(pv); return { pv, hx }; };
    const leaves = two
      ? [mk(parts.filter(p => p.position.x < -1e-6), -hin), mk(parts.filter(p => p.position.x >= -1e-6), hin)]
      : [mk(parts, op.hinge ? hin : -hin)];
    g.setOpen = t => {
      leaves.forEach((lf, i) => {
        if (SW.includes(v)) lf.pv.rotation.y = -side * (lf.hx < 0 ? 1 : -1) * 1.5 * t;
        else if (v === 'bifold') lf.pv.scale.x = Math.max(0.05, 1 - 0.78 * t);
        else if (v === 'barn') lf.pv.position.x = lf.hx + (op.hinge ? -1 : 1) * (w + 0.05) * t;
        else lf.pv.position.x = lf.hx + (i === 1 ? -1 : 0) * (w / 2 - 0.05) * t; // sliding: right panel slides over the left
      });
    };
  }
  return g;
}
const GOLD_ = '#c9a24b';
function hc(g, r, len, c, x, y, z, axis = 'x') { const m = put(g, new THREE.CylinderGeometry(r, r, len, 14), c, x, y, z); if (axis === 'x') m.rotation.z = Math.PI / 2; return m; }

// ---------- thumbnails & plan symbols (offscreen renderer) ----------
let R = null, iconScene = null;
function getR() {
  if (!R) {
    R = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
    R.setClearColor(0x000000, 0);
    iconScene = new THREE.Scene();
    iconScene.add(new THREE.HemisphereLight(0xffffff, 0x8a8fa0, 1.5));
    const d = new THREE.DirectionalLight(0xffffff, 2.2); d.position.set(2, 5, 3); iconScene.add(d);
    const f = new THREE.DirectionalLight(0xffffff, 0.6); f.position.set(-3, 2, -2); iconScene.add(f);
  }
  return R;
}
function renderIso(group, size) {
  const r = getR(); r.setSize(size, size, false);
  iconScene.add(group);
  const box3 = new THREE.Box3().setFromObject(group), c = box3.getCenter(new THREE.Vector3());
  const rad = box3.getSize(new THREE.Vector3()).length() / 2 || 1;
  const cam = new THREE.PerspectiveCamera(30, 1, 0.05, 100);
  cam.position.copy(c).add(new THREE.Vector3(1, 0.85, 1.25).normalize().multiplyScalar(rad * 3.7));
  cam.lookAt(c);
  r.render(iconScene, cam);
  iconScene.remove(group);
  return r.domElement.toDataURL('image/png');
}
const thumbs = new Map();
export function thumb(def, kind) {
  const key = kind + def.id; if (thumbs.has(key)) return thumbs.get(key);
  const g = new THREE.Group();
  if (kind === 'item') def.build(g, def.color);
  else g.add(buildOpening(def, 0.2));
  const url = renderIso(g, 160); thumbs.set(key, url); return url;
}

const planCache = new Map();
/** Top-down rendering of an item, used as its 2D plan symbol. */
export function planImage(item) {
  const d = DEF_MAP[item.type]; if (!d) return null;
  const key = item.type + item.color; if (planCache.has(key)) return planCache.get(key);
  const g = new THREE.Group(); d.build(g, item.color);
  const W = Math.max(8, Math.min(512, Math.round(d.w * 140))), H = Math.max(8, Math.min(512, Math.round(d.d * 140)));
  const r = getR(); r.setSize(W, H, false);
  iconScene.add(g);
  const cam = new THREE.OrthographicCamera(-d.w / 2, d.w / 2, d.d / 2, -d.d / 2, 0.1, 50);
  cam.position.set(0, 10, 0); cam.up.set(0, 0, -1); cam.lookAt(0, 0, 0);
  r.render(iconScene, cam);
  iconScene.remove(g);
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  cv.getContext('2d').drawImage(r.domElement, 0, 0);
  planCache.set(key, cv); return cv;
}
