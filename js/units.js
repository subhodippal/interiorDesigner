// Display / input units. Everything is stored in metres; this only changes how numbers are shown and typed.
export const UNITS = {
  mm: { f: 0.001, name: 'mm', dec: 0, label: 'Millimetres (mm)' },
  cm: { f: 0.01, name: 'cm', dec: 1, label: 'Centimetres (cm)' },
  m: { f: 1, name: 'm', dec: 3, label: 'Metres (m)' },
  in: { f: 0.0254, name: 'in', dec: 1, label: 'Inches (in)' },
  ft: { f: 0.3048, name: 'ft', dec: 2, label: 'Feet (ft)' },
};
let cur = 'ft';
try { const s = localStorage.getItem('roomcraft-units'); if (UNITS[s]) cur = s; } catch {}
const subs = [];
export const getUnit = () => cur;
export const unitName = () => UNITS[cur].name;
export const onUnitChange = fn => subs.push(fn);
export function setUnit(u) {
  if (!UNITS[u]) return; cur = u;
  try { localStorage.setItem('roomcraft-units', u); } catch {}
  subs.forEach(f => f(u));
}
export const toUnit = m => m / UNITS[cur].f;
const trim = (v, dec) => String(+v.toFixed(dec));

/** Format a length for labels. Feet mode shows 12'6" style. */
export function fmtLen(m, withUnit = false) {
  const neg = m < 0 ? '-' : ''; m = Math.abs(m);
  if (cur === 'ft') {
    let inches = Math.round(m / 0.0254), ft = Math.floor(inches / 12); inches -= ft * 12;
    return `${neg}${ft}'${inches}"`;
  }
  const u = UNITS[cur];
  return neg + trim(m / u.f, u.dec) + (withUnit ? ' ' + u.name : '');
}
/** Value shown inside number inputs (plain number in current unit). */
export const fmtInput = m => {
  if (cur === 'ft') { // same feet-and-inches style as the plan labels, e.g. 3'11"
    const neg = m < 0 ? '-' : ''; let inches = Math.round(Math.abs(m) / 0.0254), ft = Math.floor(inches / 12); inches -= ft * 12;
    if (inches >= 12) { ft++; inches = 0; }
    return neg + ft + "'" + inches + '"';
  }
  return trim(toUnit(m), cur === 'mm' ? 0 : cur === 'm' ? 3 : 2);
};

/**
 * Parse text typed by the user into metres. Accepts "450", "45cm", "1.5 m", "12in", `5'6"`, "5ft 6in".
 * A bare number uses the current unit. Returns NaN if it can't be parsed.
 */
export function parseLen(str) {
  const s = String(str).trim().toLowerCase().replace(/,/g, '.');
  let m = s.match(/^(-?\d*\.?\d+)\s*(?:'|ft|feet|foot)\s*(?:(\d*\.?\d+)\s*(?:"|in|inch|inches)?)?$/);
  if (m) return (parseFloat(m[1]) * 12 + (m[2] ? parseFloat(m[2]) : 0)) * 0.0254;
  m = s.match(/^(-?\d*\.?\d+)\s*(mm|cm|m|in|inch|inches|"|ft|')?$/);
  if (!m) return NaN;
  const k = { mm: 'mm', cm: 'cm', m: 'm', in: 'in', inch: 'in', inches: 'in', '"': 'in', ft: 'ft', "'": 'ft' }[m[2]] || cur;
  return parseFloat(m[1]) * UNITS[k].f;
}
export function fmtArea(m2) {
  return cur === 'in' || cur === 'ft' ? (m2 * 10.7639).toFixed(1) + ' ft²' : m2.toFixed(2) + ' m²';
}
