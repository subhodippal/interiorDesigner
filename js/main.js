import { Store } from './store.js';
import './furniture6.js';
import { Plan2D } from './plan2d.js';
import { FloatRuler } from './floatruler.js';
import { View3D } from './view3d.js';
import { UI } from './ui.js';
import { loadTemplate } from './templates.js';
import { Home } from './home.js';

const $ = s => document.querySelector(s);
const store = new Store();
if (window.__RC_PROJECT) store.loadData(window.__RC_PROJECT);
else if (!store.loadLocal()) loadTemplate(store, 'apartment');
store.undoStack = []; store.redoStack = [];

const plan = new Plan2D($('#plan'), store);
const view3d = new View3D($('#three'), store);
const ui = new UI({ store, plan, view3d });
window.roomcraft = { store, plan, view3d, ui }; // handy for debugging in the console

const fruler = new FloatRuler(plan, document.getElementById('pane2d'));
document.getElementById('ruler-btn').addEventListener('click', () => fruler.toggle());
window.roomcraft.fruler = fruler;
ui.setMode(window.__RC_PROJECT ? '3d' : 'split');
if (window.__RC_PROJECT) ui.setPreview(true);
requestAnimationFrame(() => { plan.resize(); plan.fit(); view3d.resize(); view3d.resetCamera(); });

// ---------- keyboard ----------
const typing = t => /^(input|textarea|select)$/i.test(t.tagName) && t.type !== 'checkbox' && t.type !== 'color';
// 3D camera keys (orbit / top views): arrows rotate, W A S D move, Page Up / Down rise / lower, Shift = faster.
// Active in preview, in the 3D-only layout, and over the 3D pane when nothing is selected.
const camKey = e => {
  if (e.ctrlKey || e.metaKey || e.altKey || view3d.walk.on || view3d.player.on || !view3d.active) return false;
  if (!/^(Key[WASD]|Arrow|PageUp|PageDown|Shift)/.test(e.code)) return false;
  if (!(store.preview || ui.mode === '3d' || (view3d.hover && !store.sel && !store.multi.length))) return false;
  if (e.code.startsWith('Shift')) { view3d.camKeys.add('shift'); return false; }
  e.preventDefault(); view3d.fly = null; view3d.camKeys.add(view3d.keyName(e)); return true;
};
window.addEventListener('keydown', e => {
  if (typing(e.target)) return;
  if (camKey(e)) return;
  const k = e.key.toLowerCase(), ctrl = e.ctrlKey || e.metaKey;
  if (store.preview) {
    if (view3d.walk.on || view3d.player.on) { if (k === 'escape') { view3d.setView('orbit'); ui.syncView(); } else if (k === 'e') { if (!e.repeat) view3d.actNearest(); } else if (k === 'v') { if (!e.repeat) view3d.toggleFps(); ui.syncView(); } else if (/^(Key[WASDRF]|Arrow|Shift)/.test(e.code)) { e.preventDefault(); view3d.keyDown(e); } }
    else if (k === 'escape') ui.setPreview(false);
    else if (k === ' ' && ui.mode !== '3d') { e.preventDefault(); plan.spaceDown = true; }
    return;
  }
  if (ctrl) {
    if (k === 'z') { e.preventDefault(); e.shiftKey ? store.redo() : store.undo(); }
    else if (k === 'y') { e.preventDefault(); store.redo(); }
    else if (k === 's') { e.preventDefault(); ui.action('save'); }
    else if (k === 'd') { e.preventDefault(); const s = store.sel; if (s && s.kind === 'item') { store.checkpoint(); const c = store.duplicateItem(s.id); store.changed(); store.select('item', c.id); } }
    return;
  }
  if (view3d.walk.on || view3d.player.on) {
    if (k === 'escape') { view3d.setView('orbit'); ui.syncView(); return; }
    if (k === 'e') { if (!e.repeat) view3d.actNearest(); return; }
    if (k === 'v') { if (!e.repeat) { view3d.toggleFps(); ui.syncView(); } return; }
    if (/^(Key[WASDRF]|Arrow|Shift)/.test(e.code)) { e.preventDefault(); view3d.keyDown(e); }
    return;
  }
  if (k === ' ' && ui.mode !== '3d') { e.preventDefault(); plan.spaceDown = true; plan.cv.style.cursor = 'grab'; return; }
  if (plan.onKey(e)) return;
  if (store.multi.length) {
    if (k === 'delete' || k === 'backspace') { e.preventDefault(); store.checkpoint(); store.removeMany(store.multi.slice()); return; }
    const stp = e.shiftKey ? 0.25 : 0.05, v = { arrowleft: [-stp, 0], arrowright: [stp, 0], arrowup: [0, -stp], arrowdown: [0, stp] }[k];
    if (v) { e.preventDefault(); store.checkpoint(); const g = plan.groupOf(store.multi); plan.moveGroup(g, v[0], v[1]); store.changed(); }
    return;
  }
  const sel = store.sel, o = store.getSel();
  if (k === 'delete' || k === 'backspace') { if (sel) { e.preventDefault(); store.checkpoint(); store.remove(sel.kind, sel.id); } return; }
  if (k === 'f' && ui.mode === '3d' && sel && sel.kind === 'item') { view3d.focusItem(sel.id); return; }   // close-up of the selected item
  const tools = { v: 'select', w: 'wall', c: 'curve', f: 'fence', g: 'cfence', r: 'room', b: 'rect', m: 'ruler' };
  if (tools[k] && ui.mode !== '3d') { plan.setTool(tools[k]); return; }
  if (!o || sel.kind !== 'item') return;
  if (k === 'q' || k === 'e') { store.checkpoint(); o.rot += (k === 'e' ? 1 : -1) * Math.PI / 12; store.changed(); return; }
  const step = e.shiftKey ? 0.25 : 0.05, mv = { arrowleft: [-step, 0], arrowright: [step, 0], arrowup: [0, -step], arrowdown: [0, step] }[k];
  if (mv) { e.preventDefault(); store.checkpoint(); o.x += mv[0]; o.y += mv[1]; store.changed(); }
});
window.addEventListener('keyup', e => {
  if (e.key === ' ') { plan.spaceDown = false; plan.cv.style.cursor = plan.tool === 'select' ? 'default' : 'crosshair'; }
  view3d.keyUp(e);                       // always: keys must never stay "held" in first / third person
});
window.addEventListener('blur', () => { view3d.walk.keys.clear(); view3d.camKeys.clear(); plan.spaceDown = false; });
document.addEventListener('visibilitychange', () => { if (document.hidden) { view3d.walk.keys.clear(); view3d.camKeys.clear(); } });
window.addEventListener('beforeunload', () => store.saveLocal());

// ---------- home screen / cloud ----------
if (!window.__RC_VIEWER) {
  const home = new Home({ store, ui, plan, view3d }); ui.home = home; window.roomcraft.home = home;
  await home.boot();
} else document.getElementById('home').remove();
