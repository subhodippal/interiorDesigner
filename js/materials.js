import * as THREE from 'three';

/** Mix a #rrggbb color toward white (amt>0) or black (amt<0). */
export function mix(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  let r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  const t = amt < 0 ? 0 : 255, k = Math.min(1, Math.abs(amt));
  r = Math.round(r + (t - r) * k);
  g = Math.round(g + (t - g) * k);
  b = Math.round(b + (t - b) * k);
  return '#' + ((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1);
}

export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const S = 512;

// ---------------------------------------------------------------- pattern painters (ctx, rng, base, ...)
function wood(c, r, base, rows = 8) {
  c.fillStyle = mix(base, -0.45); c.fillRect(0, 0, S, S);
  const h = S / rows;
  for (let i = 0; i < rows; i++) {
    let x = -r() * S * 0.6;
    while (x < S) {
      const w = S * (0.35 + r() * 0.45);
      c.fillStyle = mix(base, (r() - 0.5) * 0.22); c.fillRect(x + 1, i * h + 1, w - 2, h - 2);
      c.strokeStyle = 'rgba(0,0,0,0.07)'; c.lineWidth = 1;
      for (let k = 0; k < 5; k++) { const y = i * h + 4 + r() * (h - 8); c.beginPath(); c.moveTo(x + 2, y); c.lineTo(x + w - 2, y + (r() - 0.5) * 3); c.stroke(); }
      x += w;
    }
  }
}
function herring(c, r, base) {
  c.fillStyle = mix(base, -0.5); c.fillRect(0, 0, S, S);
  for (let row = -1; row < S / 16 + 1; row++) for (let col = 0; col < S / 32; col++) {
    const x = col * 32, y = row * 16; c.fillStyle = mix(base, (r() - 0.5) * 0.24); c.beginPath();
    if (col % 2) { c.moveTo(x, y); c.lineTo(x + 32, y + 16); c.lineTo(x + 32, y + 32); c.lineTo(x, y + 16); }
    else { c.moveTo(x, y + 16); c.lineTo(x + 32, y); c.lineTo(x + 32, y + 16); c.lineTo(x, y + 32); }
    c.closePath(); c.fill();
  }
}
function parquet(c, r, base) {
  c.fillStyle = mix(base, -0.5); c.fillRect(0, 0, S, S);
  for (let x = 0; x < S; x += 64) for (let y = 0; y < S; y += 64) {
    const horiz = ((x + y) / 64) % 2 === 0;
    for (let k = 0; k < 4; k++) { c.fillStyle = mix(base, (r() - 0.5) * 0.2); if (horiz) c.fillRect(x + 1, y + k * 16 + 1, 62, 14); else c.fillRect(x + k * 16 + 1, y + 1, 14, 62); }
  }
}
function tile(c, r, base, n = 4, grout = '#b9b6b0', vary = 0.05) {
  c.fillStyle = grout; c.fillRect(0, 0, S, S); const t = S / n;
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { c.fillStyle = mix(base, (r() - 0.5) * vary); c.fillRect(i * t + 2, j * t + 2, t - 4, t - 4); }
}
function checker(c, r, base, base2, n = 8) {
  const t = S / n;
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { c.fillStyle = (i + j) % 2 ? base2 : base; c.fillRect(i * t, j * t, t, t); }
  c.strokeStyle = 'rgba(0,0,0,.18)'; c.lineWidth = 1;
  for (let i = 0; i <= n; i++) { c.beginPath(); c.moveTo(i * t, 0); c.lineTo(i * t, S); c.moveTo(0, i * t); c.lineTo(S, i * t); c.stroke(); }
}
function hexTile(c, r, base, grout = '#a9a69f') {
  c.fillStyle = grout; c.fillRect(0, 0, S, S);
  const R = 32, w = Math.sqrt(3) * R;
  for (let row = -1; row < S / (R * 1.5) + 1; row++) for (let col = -1; col < S / w + 1; col++) {
    const cx = col * w + (row % 2 ? w / 2 : 0), cy = row * R * 1.5;
    c.fillStyle = mix(base, (r() - 0.5) * 0.08); c.beginPath();
    for (let k = 0; k < 6; k++) { const a = Math.PI / 6 + (k * Math.PI) / 3; c.lineTo(cx + (R - 2) * Math.cos(a), cy + (R - 2) * Math.sin(a)); }
    c.closePath(); c.fill();
  }
}
function mosaic(c, r, base, palette) {
  const n = 32, t = S / n; c.fillStyle = '#d8d6d0'; c.fillRect(0, 0, S, S);
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { c.fillStyle = mix(palette ? palette[Math.floor(r() * palette.length)] : base, (r() - 0.5) * 0.18); c.fillRect(i * t + 1, j * t + 1, t - 2, t - 2); }
}
function marble(c, r, base, vein = 'rgba(80,85,95,', tiles = 2, grout = null) {
  tile(c, r, base, tiles, grout || mix(base, -0.25), 0.02);
  for (let i = 0; i < 22; i++) {
    c.strokeStyle = `${vein}${0.05 + r() * 0.25})`; c.lineWidth = 0.5 + r() * 2.5;
    c.beginPath(); c.moveTo(r() * S, r() * S); c.bezierCurveTo(r() * S, r() * S, r() * S, r() * S, r() * S, r() * S); c.stroke();
  }
}
function noise(c, r, base, count, size, alpha) {
  c.fillStyle = base; c.fillRect(0, 0, S, S);
  for (let i = 0; i < count; i++) { c.fillStyle = r() > 0.5 ? `rgba(0,0,0,${r() * alpha})` : `rgba(255,255,255,${r() * alpha})`; c.fillRect(r() * S, r() * S, 1 + r() * size, 1 + r() * size); }
}
function granite(c, r, base) {
  noise(c, r, base, 14000, 2.5, 0.35);
  for (let i = 0; i < 1500; i++) { c.fillStyle = `rgba(255,255,255,${r() * 0.5})`; c.fillRect(r() * S, r() * S, 1, 1); }
}
function brick(c, r, base, mortar = '#cfc9c0', rows = 16) {
  c.fillStyle = mortar; c.fillRect(0, 0, S, S); const h = S / rows, w = h * 2.4;
  for (let j = 0; j < rows; j++) { let x = (j % 2 ? -w / 2 : 0); while (x < S) { c.fillStyle = mix(base, (r() - 0.5) * 0.22); c.fillRect(x + 1.5, j * h + 1.5, w - 3, h - 3); x += w; } }
}
function flagstone(c, r, base) {
  c.fillStyle = mix(base, -0.45); c.fillRect(0, 0, S, S); let y = 0;
  while (y < S) { const h = 70 + r() * 70; let x = -r() * 60; while (x < S) { const w = 80 + r() * 110; c.fillStyle = mix(base, (r() - 0.5) * 0.25); c.fillRect(x + 2, y + 2, w - 4, Math.min(h, S - y) - 4); x += w; } y += h; }
  for (let i = 0; i < 4000; i++) { c.fillStyle = `rgba(0,0,0,${r() * 0.08})`; c.fillRect(r() * S, r() * S, 2, 2); }
}
function slats(c, r, base) {
  c.fillStyle = mix(base, -0.6); c.fillRect(0, 0, S, S);
  for (let x = 0; x < S; x += 32) { c.fillStyle = mix(base, (r() - 0.5) * 0.15); c.fillRect(x + 3, 0, 26, S); c.fillStyle = 'rgba(0,0,0,.06)'; for (let k = 0; k < 4; k++) c.fillRect(x + 5 + k * 6, 0, 1, S); }
}
function wainscot(c, r, base) {
  c.fillStyle = base; c.fillRect(0, 0, S, S);
  for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) {
    const x = i * 256 + 40, y = j * 256 + 40;
    c.strokeStyle = mix(base, -0.18); c.lineWidth = 6; c.strokeRect(x, y, 176, 176);
    c.strokeStyle = mix(base, 0.5); c.lineWidth = 2; c.strokeRect(x + 5, y + 5, 166, 166);
  }
}
function stripes(c, r, base, base2) {
  c.fillStyle = base; c.fillRect(0, 0, S, S);
  for (let x = 0; x < S; x += 64) { c.fillStyle = base2; c.fillRect(x + 16, 0, 32, S); }
}
function damask(c, r, base, fg) {
  c.fillStyle = base; c.fillRect(0, 0, S, S); c.fillStyle = fg;
  for (let x = 0; x <= S; x += 128) for (let y = 0; y <= S; y += 128) for (const [ox, oy] of [[0, 0], [64, 64]]) {
    const cx = x + ox, cy = y + oy;
    c.beginPath(); c.moveTo(cx, cy - 34); c.quadraticCurveTo(cx + 24, cy - 8, cx + 34, cy); c.quadraticCurveTo(cx + 24, cy + 8, cx, cy + 34); c.quadraticCurveTo(cx - 24, cy + 8, cx - 34, cy); c.quadraticCurveTo(cx - 24, cy - 8, cx, cy - 34); c.fill();
    c.beginPath(); c.arc(cx, cy, 5, 0, 7); c.fillStyle = base; c.fill(); c.fillStyle = fg;
  }
}
function plaster(c, r, base) {
  c.fillStyle = base; c.fillRect(0, 0, S, S);
  for (let i = 0; i < 160; i++) {
    const x = r() * S, y = r() * S, rad = 20 + r() * 60, g = c.createRadialGradient(x, y, 0, x, y, rad);
    g.addColorStop(0, r() > 0.5 ? 'rgba(255,255,255,.12)' : 'rgba(0,0,0,.08)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
}
function subway(c, r, base, grout = '#c9c6bf') {
  c.fillStyle = grout; c.fillRect(0, 0, S, S); const h = S / 16, w = h * 2;
  for (let j = 0; j < 16; j++) { let x = (j % 2 ? -w / 2 : 0); while (x < S) { c.fillStyle = mix(base, (r() - 0.5) * 0.05); c.fillRect(x + 1.5, j * h + 1.5, w - 3, h - 3); c.fillStyle = 'rgba(255,255,255,.18)'; c.fillRect(x + 1.5, j * h + 1.5, w - 3, 3); x += w; } }
}
function bamboo(c, r, base) {
  c.fillStyle = mix(base, -0.4); c.fillRect(0, 0, S, S);
  for (let x = 0; x < S; x += 24) { c.fillStyle = mix(base, (r() - 0.5) * 0.12); c.fillRect(x + 1, 0, 22, S); for (let y = r() * 90; y < S; y += 90 + r() * 40) { c.fillStyle = 'rgba(60,40,10,.35)'; c.fillRect(x + 1, y, 22, 3); } }
}

const F = (id, name, group, base, size, rough, draw) => ({ id, name, group, base, size, rough, draw });
export const FLOORS = [
  F('wood-oak', 'Oak wood', 'Wood', '#b88a5a', 2, 0.55, (c, r, b) => wood(c, r, b)),
  F('wood-light', 'Light maple', 'Wood', '#d9b98a', 2, 0.55, (c, r, b) => wood(c, r, b, 10)),
  F('wood-dark', 'Walnut wood', 'Wood', '#6f4d36', 2, 0.5, (c, r, b) => wood(c, r, b)),
  F('wood-ebony', 'Ebony wood', 'Wood', '#3a2c25', 2, 0.45, (c, r, b) => wood(c, r, b, 6)),
  F('wood-grey', 'Grey oak', 'Wood', '#8c8579', 2, 0.6, (c, r, b) => wood(c, r, b, 10)),
  F('wood-herring', 'Herringbone', 'Wood', '#a87d52', 1.2, 0.5, (c, r, b) => herring(c, r, b)),
  F('wood-parquet', 'Parquet', 'Wood', '#b78a5c', 1.6, 0.5, (c, r, b) => parquet(c, r, b)),
  F('bamboo', 'Bamboo', 'Wood', '#c8b27a', 1.5, 0.6, (c, r, b) => bamboo(c, r, b)),

  F('tile-white', 'White tile 50cm', 'Tiles', '#e9e7e2', 2, 0.35, (c, r, b) => tile(c, r, b, 4, '#b9b6b0')),
  F('vitrified', 'Vitrified 60×60', 'Tiles', '#ece9e2', 1.8, 0.2, (c, r, b) => tile(c, r, b, 3, '#cfcbc2', 0.03)),
  F('tile-cream', 'Cream tile', 'Tiles', '#efe6d2', 2, 0.35, (c, r, b) => tile(c, r, b, 4, '#c8bda5')),
  F('tile-beige', 'Beige tile', 'Tiles', '#d8c8a8', 2, 0.4, (c, r, b) => tile(c, r, b, 4, '#a89878')),
  F('tile-grey', 'Grey tile', 'Tiles', '#b5b7ba', 2, 0.4, (c, r, b) => tile(c, r, b, 4, '#8a8c90')),
  F('tile-dark', 'Slate tile', 'Tiles', '#4b4f55', 2, 0.45, (c, r, b) => tile(c, r, b, 4, '#2c2e32')),
  F('tile-black', 'Black gloss tile', 'Tiles', '#25272b', 2, 0.15, (c, r, b) => tile(c, r, b, 4, '#111214', 0.03)),
  F('tile-blue', 'Blue tile', 'Tiles', '#5c8fb5', 2, 0.3, (c, r, b) => tile(c, r, b, 4, '#d8d6d0', 0.1)),
  F('tile-green', 'Green tile', 'Tiles', '#6a9c80', 2, 0.3, (c, r, b) => tile(c, r, b, 4, '#d8d6d0', 0.1)),
  F('tile-terracotta', 'Terracotta tile', 'Tiles', '#b5593a', 2, 0.7, (c, r, b) => tile(c, r, b, 4, '#8a3f27', 0.14)),
  F('tile-checker', 'Black & white checker', 'Tiles', '#f0eeea', 2, 0.25, (c, r) => checker(c, r, '#f0eeea', '#1f2124', 8)),
  F('tile-checker-g', 'Green checker', 'Tiles', '#efe9d8', 2, 0.25, (c, r) => checker(c, r, '#efe9d8', '#2f6b4f', 8)),
  F('tile-hex', 'Hexagon tile', 'Tiles', '#e8e4dc', 2, 0.3, (c, r, b) => hexTile(c, r, b)),
  F('tile-hex-dark', 'Dark hexagon', 'Tiles', '#4c5560', 2, 0.3, (c, r, b) => hexTile(c, r, b, '#2a2f35')),
  F('tile-mosaic', 'Mosaic', 'Tiles', '#7aa6c2', 1.5, 0.3, (c, r, b) => mosaic(c, r, b, ['#7aa6c2', '#e0d6b8', '#5b84a8', '#a8c3a0'])),

  F('marble', 'White marble', 'Marble & stone', '#ecebe7', 2.4, 0.2, (c, r, b) => marble(c, r, b)),
  F('marble-beige', 'Beige marble', 'Marble & stone', '#d9cdb8', 2.4, 0.2, (c, r, b) => marble(c, r, b, 'rgba(120,95,60,')),
  F('marble-black', 'Black marble', 'Marble & stone', '#1e1e22', 2.4, 0.15, (c, r, b) => marble(c, r, b, 'rgba(220,190,110,', 2, '#0c0c0e')),
  F('marble-green', 'Green marble', 'Marble & stone', '#3d5c4a', 2.4, 0.2, (c, r, b) => marble(c, r, b, 'rgba(220,230,220,')),
  F('granite-black', 'Black granite', 'Marble & stone', '#2b2c2f', 2, 0.25, (c, r, b) => granite(c, r, b)),
  F('granite-grey', 'Grey granite', 'Marble & stone', '#8d8f92', 2, 0.3, (c, r, b) => granite(c, r, b)),
  F('kota', 'Kota stone', 'Marble & stone', '#4f5d55', 2, 0.6, (c, r, b) => noise(c, r, b, 8000, 3, 0.1)),
  F('flagstone', 'Flagstone', 'Marble & stone', '#8e867a', 3, 0.85, (c, r, b) => flagstone(c, r, b)),
  F('concrete', 'Concrete', 'Marble & stone', '#8f9094', 3, 0.9, (c, r, b) => noise(c, r, b, 9000, 3, 0.07)),
  F('cement-light', 'Light cement', 'Marble & stone', '#b9b8b3', 3, 0.9, (c, r, b) => noise(c, r, b, 9000, 3, 0.06)),
  F('brick-floor', 'Brick paving', 'Marble & stone', '#9a5a44', 2, 0.85, (c, r, b) => brick(c, r, b, '#b9b1a6', 16)),

  F('grass', 'Lawn / grass', 'Outdoor', '#5f9a45', 2, 1, (c, r, b) => noise(c, r, b, 30000, 2, 0.2)),
  F('grass-dry', 'Dry grass', 'Outdoor', '#9aa55a', 2, 1, (c, r, b) => noise(c, r, b, 28000, 2, 0.18)),
  F('gravel', 'Gravel', 'Outdoor', '#a8a198', 3, 0.95, (c, r, b) => noise(c, r, b, 14000, 3, 0.22)),
  F('deck', 'Wooden deck', 'Outdoor', '#9a7048', 2, 0.6, (c, r, b) => wood(c, r, b, 6)),
  F('deck-grey', 'Grey composite deck', 'Outdoor', '#7d7a74', 2, 0.6, (c, r, b) => wood(c, r, b, 6)),
  F('paver', 'Paving stones', 'Outdoor', '#9c9487', 3, 0.85, (c, r, b) => flagstone(c, r, b)),
  F('terracotta-out', 'Terracotta tiles', 'Outdoor', '#b5683f', 3, 0.8, (c, r, b) => noise(c, r, b, 9000, 3, 0.1)),
  F('sand', 'Sand', 'Outdoor', '#d9c79a', 3, 1, (c, r, b) => noise(c, r, b, 20000, 2, 0.1)),

  F('carpet', 'Grey carpet', 'Carpet', '#a9a49c', 1, 1, (c, r, b) => noise(c, r, b, 26000, 2, 0.16)),
  F('carpet-beige', 'Beige carpet', 'Carpet', '#c8b89a', 1, 1, (c, r, b) => noise(c, r, b, 26000, 2, 0.14)),
  F('carpet-blue', 'Blue carpet', 'Carpet', '#5c7592', 1, 1, (c, r, b) => noise(c, r, b, 26000, 2, 0.16)),
  F('carpet-red', 'Red carpet', 'Carpet', '#8a3b3b', 1, 1, (c, r, b) => noise(c, r, b, 26000, 2, 0.16)),
  F('carpet-green', 'Green carpet', 'Carpet', '#5a7d5c', 1, 1, (c, r, b) => noise(c, r, b, 26000, 2, 0.16)),
];
export const FLOOR_BY_ID = Object.fromEntries(FLOORS.map(f => [f.id, f]));

const W = (id, name, group, base, size, rough, draw) => ({ id, name, group, base, size, rough, draw });
export const WALL_FINISHES = [
  W('brick-red', 'Red brick', 'Brick & stone', '#a5523b', 2, 0.9, (c, r, b) => brick(c, r, b, '#c9c2b6', 16)),
  W('brick-white', 'White brick', 'Brick & stone', '#ece8e0', 2, 0.9, (c, r, b) => brick(c, r, b, '#cfcac0', 16)),
  W('brick-grey', 'Grey brick', 'Brick & stone', '#7c7f84', 2, 0.9, (c, r, b) => brick(c, r, b, '#a9a9a6', 16)),
  W('stone-clad', 'Stone cladding', 'Brick & stone', '#9a9184', 2.5, 0.9, (c, r, b) => flagstone(c, r, b)),
  W('concrete-wall', 'Exposed concrete', 'Brick & stone', '#9b9c9f', 3, 0.9, (c, r, b) => noise(c, r, b, 9000, 3, 0.08)),
  W('plaster-warm', 'Textured plaster', 'Plaster & paper', '#e8dcc6', 2, 1, (c, r, b) => plaster(c, r, b)),
  W('plaster-grey', 'Grey plaster', 'Plaster & paper', '#b9bcc0', 2, 1, (c, r, b) => plaster(c, r, b)),
  W('stripes-cream', 'Cream stripes', 'Plaster & paper', '#f0e8d6', 1, 0.9, (c, r, b) => stripes(c, r, b, '#e2d6bb')),
  W('stripes-navy', 'Navy stripes', 'Plaster & paper', '#f3f1ec', 1, 0.9, (c, r, b) => stripes(c, r, b, '#2f4a6b')),
  W('damask-gold', 'Gold damask', 'Plaster & paper', '#efe4c8', 1.5, 0.9, (c, r, b) => damask(c, r, b, '#c9a24b')),
  W('damask-grey', 'Grey damask', 'Plaster & paper', '#dcdde0', 1.5, 0.9, (c, r, b) => damask(c, r, b, '#a4a8ae')),
  W('wood-slat', 'Wood slats', 'Wood', '#a87d52', 1, 0.6, (c, r, b) => slats(c, r, b)),
  W('wood-wall', 'Wood planks', 'Wood', '#b88a5a', 2, 0.6, (c, r, b) => wood(c, r, b, 8)),
  W('wainscot', 'White wainscot', 'Wood', '#f4f1ea', 1.6, 0.7, (c, r, b) => wainscot(c, r, b)),
  W('bamboo-wall', 'Bamboo', 'Wood', '#c8b27a', 1.5, 0.7, (c, r, b) => bamboo(c, r, b)),
  W('subway-white', 'Subway tile – white', 'Wall tiles', '#f3f2ee', 1.2, 0.2, (c, r, b) => subway(c, r, b)),
  W('subway-green', 'Subway tile – green', 'Wall tiles', '#5f9a82', 1.2, 0.2, (c, r, b) => subway(c, r, b, '#d8d6d0')),
  W('subway-blue', 'Subway tile – blue', 'Wall tiles', '#4f86ad', 1.2, 0.2, (c, r, b) => subway(c, r, b, '#d8d6d0')),
  W('subway-black', 'Subway tile – black', 'Wall tiles', '#2b2d31', 1.2, 0.2, (c, r, b) => subway(c, r, b, '#111')),
  W('tile-wall-beige', 'Beige wall tile 30×60', 'Wall tiles', '#e2d4b6', 1.2, 0.3, (c, r, b) => tile(c, r, b, 4, '#b8a98a', 0.05)),
  W('tile-wall-white', 'White gloss tile', 'Wall tiles', '#f4f4f2', 1.2, 0.15, (c, r, b) => tile(c, r, b, 4, '#cfcdc8', 0.02)),
  W('mosaic-blue', 'Blue mosaic', 'Wall tiles', '#7aa6c2', 1.2, 0.2, (c, r, b) => mosaic(c, r, b, ['#7aa6c2', '#5b84a8', '#a9cbe0'])),
  W('mosaic-multi', 'Multicolour mosaic', 'Wall tiles', '#c9a24b', 1.2, 0.2, (c, r, b) => mosaic(c, r, b, ['#c9a24b', '#3d7a8a', '#b5523d', '#e0d6b8'])),
  W('marble-wall', 'Marble', 'Wall tiles', '#ecebe7', 2.4, 0.2, (c, r, b) => marble(c, r, b)),
  W('hex-wall', 'Hexagon tile', 'Wall tiles', '#e8e4dc', 1.5, 0.3, (c, r, b) => hexTile(c, r, b)),
];
export const FINISH_BY_ID = Object.fromEntries(WALL_FINISHES.map(f => [f.id, f]));

export const WALL_COLORS = [
  '#ffffff', '#f8f5ef', '#f1ebe0', '#e9e1d1', '#ddd2bf', '#cfc3ad', '#c2b8a3', '#d9d9d6', '#bfc3c6', '#9da3a8', '#6d7782', '#454c55', '#2b2f36', '#16181b',
  '#fbf3c8', '#f6e58d', '#f0d34d', '#d9b52f', '#f6e3c5', '#f4d7a6', '#efc88b', '#e8b075', '#d6a15a', '#a85d32',
  '#f3b4a2', '#e2c3b3', '#d9a38c', '#c9806b', '#b5523d', '#8c3a2b', '#f2dde6', '#e6c8d9', '#d8b3cd', '#b88aa8', '#8a5f85', '#5e3f64',
  '#d9e6ee', '#cfe2f0', '#b5d3e8', '#9fb2c4', '#7ea3c4', '#5b84a8', '#3f6486', '#2e4a66',
  '#e3ecd9', '#d3e3c6', '#c5d3bf', '#a8c3a0', '#86a87d', '#5f8a62', '#3f6b4a', '#2e5238',
];

// ---------------------------------------------------------------- canvases / textures / materials
const canvasCache = new Map();
function canvasFor(p, key) {
  if (canvasCache.has(key)) return canvasCache.get(key);
  const cv = document.createElement('canvas'); cv.width = cv.height = S;
  p.draw(cv.getContext('2d'), rng(p.id.length * 977 + p.id.charCodeAt(0) * 31 + 13), p.base);
  canvasCache.set(key, cv); return cv;
}
export const floorCanvas = id => canvasFor(FLOOR_BY_ID[id] || FLOORS[0], 'f:' + id);
export const finishCanvas = id => canvasFor(FINISH_BY_ID[id] || WALL_FINISHES[0], 'w:' + id);

function makeTex(cv, size) {
  const tex = new THREE.CanvasTexture(cv);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  tex.repeat.set(1 / size, 1 / size); return tex;
}
const matCache = new Map();
export function floorMaterial(id) {
  if (matCache.has(id)) return matCache.get(id);
  const p = FLOOR_BY_ID[id] || FLOORS[0];
  const m = new THREE.MeshStandardMaterial({ map: makeTex(floorCanvas(p.id), p.size), roughness: p.rough, metalness: 0 });
  matCache.set(id, m); return m;
}
const wtex = new Map();
export function wallTexture(id) {
  if (wtex.has(id)) return wtex.get(id);
  const p = FINISH_BY_ID[id]; if (!p) return null;
  const t = makeTex(finishCanvas(id), p.size); wtex.set(id, t); return t;
}
