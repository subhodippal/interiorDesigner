import { buildStandaloneHTML } from './exporter.js';
import { TouchControls } from './touchctl.js';
import { powerKind, isOn } from './power.js';
import { DEFS, CATS, OPENINGS, getDef, thumb } from './catalog.js';
import { FLOORS, WALL_COLORS, WALL_FINISHES, FINISH_BY_ID, floorCanvas, finishCanvas } from './materials.js';
import { TEMPLATES, loadTemplate } from './templates.js';
import { polyArea, dist, wallPath, pathLen } from './store.js';
import { UNITS, getUnit, setUnit, unitName, onUnitChange, fmtLen, fmtInput, parseLen, fmtArea } from './units.js';

const ICONS = {
  share: '<circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="6" r="2.5"/><circle cx="18" cy="18" r="2.5"/><path d="M8.2 10.8l7.6-3.6M8.2 13.2l7.6 3.6"/>', home: '<path d="M4 11l8-7 8 7v9H4zM10 20v-6h4v6"/>',
  file: '<path d="M6 3h8l4 4v14H6zM14 3v4h4"/>', save: '<path d="M5 3h11l3 3v15H5zM8 3v6h7V3M8 21v-7h8v7"/>',
  undo: '<path d="M9 14L4 9l5-5M4 9h10a6 6 0 010 12h-3"/>', redo: '<path d="M15 14l5-5-5-5M20 9H10a6 6 0 000 12h3"/>',
  trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 14h10l1-14"/>', camera: '<path d="M4 8h3l2-3h6l2 3h3v12H4z"/><circle cx="12" cy="13" r="4"/>',
  rulerfl: '<rect x="2" y="8" width="20" height="8" rx="1.5"/><path d="M6 8v3M10 8v4M14 8v3M18 8v4"/>',
  eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  help: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.5 2.5 0 115 0c0 1.5-2.5 2-2.5 4M12 17v.5"/>',
  sofa: '<path d="M4 11V8a2 2 0 012-2h12a2 2 0 012 2v3M3 13a2 2 0 014 0v2h10v-2a2 2 0 014 0v5H3zM5 18v2M19 18v2"/>',
  door: '<rect x="6" y="3" width="12" height="18"/><circle cx="15" cy="12" r=".8"/>',
  paint: '<path d="M12 3a9 9 0 100 18c1.5 0 2-1 1.5-2-.6-1.3.2-2.5 1.6-2.5H17a4 4 0 004-4c0-5-4-9.500-9-9.500z"/><circle cx="7.500" cy="11" r="1"/><circle cx="10" cy="7" r="1"/><circle cx="15" cy="7.500" r="1"/>',
  layout: '<rect x="3" y="3" width="18" height="18"/><path d="M3 12h9M12 3v18M12 15h9"/>',
  curve: '<path d="M4 19C4 10 10 4 20 4"/><circle cx="4" cy="19" r="1.3"/><circle cx="20" cy="4" r="1.3"/>',
  fence: '<path d="M5 20V8M9 20V8M13 20V8M17 20V8M3 11h18M3 17h18"/><path d="M5 8V6M9 8V6M13 8V6M17 8V6"/>',
  cfence: '<path d="M4 20C4 11 11 5 20 5"/><path d="M6 17V12M9 14V9M12 11.5V7.5M15 9.5V6M18 8V5.5"/>',
  cursor: '<path d="M5 3l14 7-6 2-2 6z"/>', wall: '<rect x="3" y="5" width="18" height="14"/><path d="M3 12h18M9 5v7M15 12v7"/>',
  poly: '<path d="M4 6l8-3 8 5-3 11-11 1z"/>', rect: '<rect x="4" y="6" width="16" height="12"/><path d="M2 4h4M4 2v4"/>',
  grid: '<path d="M4 4h16v16H4zM4 12h16M12 4v16"/>', ruler: '<path d="M3 15l12-12 6 6L9 21zM8 10l2 2M11 7l2 2M5 13l2 2"/>',
  fit: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>', orbit: '<circle cx="12" cy="12" r="3"/><ellipse cx="12" cy="12" rx="9" ry="4"/>',
  top: '<rect x="4" y="4" width="16" height="16"/><path d="M4 10h8v10"/>', walk: '<circle cx="12" cy="5" r="2"/><path d="M12 8v6l-3 6M12 14l3 6M8 11l4-3 4 3"/>',
};
export const icon = n => `<svg viewBox="0 0 24 24">${ICONS[n] || ''}</svg>`;

export function h(tag, props = {}, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v == null || v === false) continue;
    if (k === 'class') e.className = v; else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (k === 'html') e.innerHTML = v; else e.setAttribute(k, v === true ? '' : v);
  }
  for (const c of kids.flat()) if (c != null && c !== false) e.append(c.nodeType ? c : document.createTextNode(c));
  return e;
}
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const mm = m => Math.round(m * 1000);

export class UI {
  constructor({ store, plan, view3d }) {
    Object.assign(this, { store, plan, view3d });
    this.tab = 'furniture'; this.cat = 'All'; this.query = ''; this.mode = 'split'; this.drag = null;
    this.side = $('#side'); this.propsEl = $('#props');
    $$('i[data-i]').forEach(i => (i.innerHTML = icon(i.dataset.i)));
    this.bindChrome(); this.renderSide(); this.renderProps(); this.updateHistoryButtons();
    store.on('select', () => this.renderProps());
    store.on('load', () => { plan.fit(); view3d.resetCamera(); this.renderProps(); });
    store.on('change', () => { this.schedProps(); this.hintSaved(); });
    store.on('history', () => this.updateHistoryButtons());
    plan.hooks.onTool = (tool, placing) => this.syncTools(tool);
    plan.hooks.onHint = t => { $('#status-hint').textContent = t; this.renderProps(); };
    plan.hooks.onCoords = p => ($('#coords').textContent = `x ${fmtLen(p.x)}  y ${fmtLen(p.y)} ${getUnit() === 'ft' ? '' : unitName()}`);
    plan.hooks.onZoom = s => ($('#zoom-val').textContent = Math.round((s / 60) * 100) + '%');
    plan.hint();
    const us = $('#unit-select');
    us.innerHTML = ''; for (const [k, u] of Object.entries(UNITS)) us.append(h('option', { value: k, selected: k === getUnit() }, u.label));
    us.addEventListener('change', () => { setUnit(us.value); us.blur(); });
    onUnitChange(() => { plan.dirty = true; this.renderProps(); });
    view3d.onWalkChange = (on, which) => {
      const hint = $('#walk-hint'); hint.hidden = !on;
      hint.innerHTML = which === 'player' ? 'Third person: <b>W A S D</b> move · drag turns camera · wheel zoom · <b>V</b> first person · <b>Space</b> jump · <b>E</b> use door / light / fan · <b>Shift</b> run · <b>Esc</b> exit'
        : 'First person: <b>W A S D</b> move · drag to look · wheel zooms · <b>V</b> third person · <b>Space</b> jump · <b>E</b> use · <b>Shift</b> run · <b>Esc</b> exit';
      this.touch.show(on); this.syncView();
    };
    view3d.onToast = m => this.toast(m); plan.hooks.onToast = m => this.toast(m);
    this.touch = new TouchControls(view3d, $('#touch-ctl'));
    document.body.classList.toggle('touch', matchMedia('(pointer: coarse)').matches || navigator.maxTouchPoints > 0);
    // phones / small screens: one pane at a time, panels become drawers
    this.mq = matchMedia('(max-width: 950px), (max-height: 520px)');
    const compact = () => { document.body.classList.toggle('compact', this.mq.matches); if (this.mq.matches) { if (this.mode === 'split') this.setMode('2d'); } else document.body.classList.remove('show-side', 'show-props'); };
    this.mq.addEventListener('change', compact); compact();
    $('#btn-side').addEventListener('click', () => { document.body.classList.toggle('show-side'); document.body.classList.remove('show-props'); });
    $('#btn-props').addEventListener('click', () => { document.body.classList.toggle('show-props'); document.body.classList.remove('show-side'); });
    $('#stage').addEventListener('pointerdown', () => document.body.classList.remove('show-side'), true);
    store.on('select', () => { if (!this.mq.matches) return; const has = !!store.sel || store.multi.length > 0; document.body.classList.toggle('show-props', has); if (has) document.body.classList.remove('show-side'); });
    $('#opts-btn').addEventListener('click', () => $('#bar3d').classList.toggle('open'));
    $('#rotate-ok').addEventListener('click', () => $('#rotate-hint').classList.add('gone'));
    $('#chk-night').addEventListener('change', e => view3d.setNight(e.target.checked));
    const so = $('#sel-outside'); so.value = store.data.meta.outside || 'grass';
    so.addEventListener('change', () => { store.data.meta.outside = so.value; store.changed(); so.blur(); });
    store.on('load', () => (so.value = store.data.meta.outside || 'grass'));
  }

  schedProps() {
    if (this._pp) return;
    this._pp = requestAnimationFrame(() => { this._pp = 0; if (!this.propsEl.contains(document.activeElement)) this.renderProps(); });
  }

  toast(msg) {
    const t = $('#toast'); t.textContent = msg; t.classList.add('show');
    clearTimeout(this._tt); this._tt = setTimeout(() => t.classList.remove('show'), 1800);
  }
  hintSaved() { clearTimeout(this._hs); const el = $('#saved-hint'); el.textContent = 'Auto-saved'; this._hs = setTimeout(() => (el.textContent = ''), 1500); }
  updateHistoryButtons() { $('#btn-undo').disabled = !this.store.undoStack.length; $('#btn-redo').disabled = !this.store.redoStack.length; }

  // ---------- chrome (top bar, tools, view switch) ----------
  bindChrome() {
    const st = this.store;
    document.addEventListener('click', e => {
      const mb = e.target.closest('[data-menu]');
      $$('.menu').forEach(m => m.classList.remove('open'));
      if (mb) { mb.parentElement.classList.add('open'); return; }
      const a = e.target.closest('[data-act]'); if (a) this.action(a.dataset.act);
    });
    $$('#rail button').forEach(b => b.addEventListener('click', () => { this.tab = b.dataset.tab; $$('#rail button').forEach(x => x.classList.toggle('on', x === b)); this.renderSide(); }));
    $$('#tools button').forEach(b => b.addEventListener('click', () => this.plan.setTool(b.dataset.tool)));
    $$('#viewswitch button').forEach(b => b.addEventListener('click', () => this.setMode(b.dataset.mode)));
    $$('#bar3d [data-view]').forEach(b => b.addEventListener('click', () => { this.view3d.setView(b.dataset.view); this.syncView(); }));
    $('#wall-mode').addEventListener('change', e => { this.view3d.setWallMode(e.target.value); e.target.blur(); });
    $('#chk-shadow').addEventListener('change', e => this.view3d.setShadows(e.target.checked));
    $('#chk-ceil').addEventListener('change', e => this.view3d.setCeiling(e.target.checked));
    $('#snap-btn').addEventListener('click', e => { this.plan.snapOn = !this.plan.snapOn; e.currentTarget.classList.toggle('on', this.plan.snapOn); });
    $('#dim-btn').addEventListener('click', e => { this.plan.showDims = !this.plan.showDims; e.currentTarget.classList.toggle('on', this.plan.showDims); this.plan.dirty = true; });
    $('#fit-btn').addEventListener('click', () => this.plan.fit());
    $('#zoom-in').addEventListener('click', () => this.plan.zoom(1.25));
    $('#exit-preview').addEventListener('click', () => this.setPreview(false));
    const hudBtn = $('#hud-toggle'); if (hudBtn) hudBtn.addEventListener('click', () => document.body.classList.toggle('show-hud'));
    $('#zoom-out').addEventListener('click', () => this.plan.zoom(0.8));
    $('#file-input').addEventListener('change', async e => {
      const f = e.target.files[0]; e.target.value = ''; if (!f) return;
      try { st.importJSON(await f.text()); this.toast('Project loaded'); } catch (err) { this.toast('Could not open file: ' + err.message); }
    });
    // drag & drop from catalog
    const over = e => { if (this.drag) { e.preventDefault(); e.dataTransfer.dropEffect = 'copy'; } };
    this.plan.cv.addEventListener('dragover', over);
    this.plan.cv.addEventListener('drop', e => { e.preventDefault(); if (this.drag) { this.plan.dropAt(e.clientX, e.clientY, this.drag); this.drag = null; } });
    const el3 = this.view3d.renderer.domElement;
    el3.addEventListener('dragover', over);
    el3.addEventListener('drop', e => {
      e.preventDefault(); if (!this.drag) return;
      const p = this.view3d.floorPoint(e); const d = this.drag; this.drag = null; if (!p) return;
      st.checkpoint();
      if (d.kind === 'item') { const it = st.addItem(d.def, p.x, p.z); st.snapItem(it); st.changed(); st.select('item', it.id); }
      else { const near = st.findWallNear({ x: p.x, y: p.z }, 0.8); if (near) { const o = st.addOpening(near.wall.id, near.t, d.def); st.changed(); st.select('opening', o.id); } else st.undo(); }
    });
  }
  syncTools(tool) { this.renderProps(); $$('#tools button').forEach(b => b.classList.toggle('on', b.dataset.tool === tool)); }
  syncView() { $$('#bar3d [data-view]').forEach(b => b.classList.toggle('on', b.dataset.view === this.view3d.mode)); }
  setMode(m) {
    if (m === 'split' && this.mq && this.mq.matches) m = '2d';
    this.mode = m; $('#stage').className = 'mode-' + m;
    $$('#viewswitch button').forEach(b => b.classList.toggle('on', b.dataset.mode === m));
    this.view3d.active = m !== '2d';
    requestAnimationFrame(() => { this.plan.resize(); this.view3d.resize(); if (m !== '3d') this.plan.fit(); });
  }

  setPreview(on) {
    if (!on && this.store.readonly) return this.toast('View-only project – ask the owner for edit access');
    const st = this.store; st.preview = !!on; st.select(null);
    if (on) { this.plan.setTool('select'); this.plan.draft = null; }
    document.body.classList.toggle('preview', !!on); document.body.classList.remove('show-hud');
    $('#exit-preview').hidden = !on;
    requestAnimationFrame(() => { this.plan.resize(); this.view3d.resize(); this.plan.fit(); this.plan.dirty = true; });
    if (on && this.mq && this.mq.matches) { this.setMode('3d'); this.view3d.setView('player'); this.syncView(); }
    this.toast(on ? 'Preview mode – view only. Press Esc to exit.' : 'Back to editing');
  }
  action(a) {
    if (a === 'preview') return this.setPreview(!this.store.preview);
    const st = this.store;
    switch (a) {
      case 'new': return this.confirm('Start a new project?', 'Your current design will be replaced. You can undo this with Ctrl+Z.', () => { loadTemplate(st, 'empty'); });
      case 'open': return $('#file-input').click();
      case 'save': if (this.home) return this.home.saveDialog(); return this.toast(st.saveLocal() ? 'Saved in this browser' : 'Could not save (storage unavailable)');
      case 'export-html': return buildStandaloneHTML(st.exportJSON()).then(t => { this.download('roomcraft-' + new Date().toISOString().slice(0, 10) + '.html', URL.createObjectURL(new Blob([t], { type: 'text/html' }))); this.toast('Saved as web page – open it in any browser, or import it here with Open'); }).catch(err => this.toast('Could not export: ' + err.message));
      case 'export-json': return this.download('roomcraft-project.json', 'data:application/json;charset=utf-8,' + encodeURIComponent(st.exportJSON()));
      case 'export-3d': { const wasHidden = this.mode === '2d'; if (wasHidden) return this.toast('Switch to a 3D view to render'); return this.download('roomcraft-render.png', this.view3d.screenshot()); }
      case 'export-plan': { this.plan.dirty = true; this.plan.draw(); return this.download('roomcraft-plan.png', this.plan.cv.toDataURL('image/png')); }
      case 'undo': return st.undo();
      case 'redo': return st.redo();
      case 'clear-items': st.checkpoint(); st.data.items = []; st.fixSel(); return st.changed();
      case 'clear-all': return this.confirm('Clear everything?', 'This removes all walls, rooms and furniture.', () => { st.reset(); });
      case 'help': return this.help();
    }
  }
  download(name, url) { const a = h('a', { href: url, download: name }); document.body.append(a); a.click(); a.remove(); }
  modal(content) {
    const m = $('#modal'); m.innerHTML = ''; m.append(h('div', { class: 'dialog' }, content)); m.hidden = false;
    m.onclick = e => { if (e.target === m) m.hidden = true; };
  }
  confirm(title, text, ok) {
    this.modal([h('h2', {}, title), h('p', {}, text), h('div', { class: 'btns' },
      h('button', { class: 'btn primary', onclick: () => { $('#modal').hidden = true; ok(); } }, 'Continue'),
      h('button', { class: 'btn', onclick: () => ($('#modal').hidden = true) }, 'Cancel'))]);
  }
  help() {
    const rows = [['V / W / R / B', 'Select · Wall · Room (polygon) · Room (rectangle)'], ['Drag from library', 'Drop furniture, doors & windows in 2D or 3D'],
      ['Mouse wheel', 'Zoom the plan / 3D view'], ['Drag empty space', 'Pan the plan (or orbit in 3D)'], ['Q / E', 'Rotate selected furniture by 15°'],
      ['Arrow keys', 'Nudge selection (Shift = bigger)'], ['Delete', 'Remove selection'], ['Ctrl+Z / Ctrl+Y', 'Undo / redo'], ['Ctrl+D', 'Duplicate furniture'],
      ['Enter / Esc', 'Finish / cancel drawing'], ['Alt (while dragging)', 'Disable wall snapping'], ['Walk mode', 'W A S D to move, drag to look, Shift to run']];
    this.modal([h('h2', {}, 'RoomCraft quick guide'),
      h('p', {}, 'Draw rooms in 2D, drop furniture from the library and watch the 3D view update live. Everything auto-saves in your browser; use File → Save project file to keep a copy.'),
      h('table', {}, rows.map(([k, v]) => h('tr', {}, h('td', {}, h('kbd', {}, k)), h('td', {}, v)))),
      h('div', { class: 'btns' }, h('button', { class: 'btn primary', onclick: () => ($('#modal').hidden = true) }, 'Got it'))]);
  }

  // ---------- placing ----------
  startPlace(kind, def) {
    const st = this.store;
    if (this.mode === '3d') {
      if (kind === 'opening') { this.setMode('split'); } else {
        const t = this.view3d.controls.target; st.checkpoint(); const it = st.addItem(def, t.x, t.z); st.changed(); st.select('item', it.id); return this.toast(def.name + ' added at the center of the view');
      }
    }
    this.plan.setTool('place', { kind, def });
  }
  /** Generate thumbnails a few per frame so big libraries never block the UI. */
  queueThumb(img, fn) {
    (this._tq ||= []).push([img, fn]);
    if (this._tp) return; this._tp = true;
    const pump = () => {
      let n = 0;
      while (this._tq.length && n < 3) { const [i, f] = this._tq.shift(); if (i.isConnected) { try { i.src = f(); } catch (e) { console.warn(e); } n++; } }
      if (this._tq.length) requestAnimationFrame(pump); else this._tp = false;
    };
    requestAnimationFrame(pump);
  }
  card(kind, def, src) {
    const img = h('img', { alt: def.name }); this.queueThumb(img, src);
    const c = h('div', { class: 'card', draggable: 'true', title: def.name }, h('div', { class: 'im' }, img), h('div', { class: 'nm' }, def.name));
    c.addEventListener('click', () => this.startPlace(kind, def));
    c.addEventListener('dragstart', e => { this.drag = { kind, def }; e.dataTransfer.setData('text/plain', def.id); e.dataTransfer.effectAllowed = 'copy'; });
    c.addEventListener('dragend', () => setTimeout(() => (this.drag = null), 50));
    return c;
  }

  // ---------- side panel ----------
  renderSide() {
    const s = this.side; s.innerHTML = '';
    ({ furniture: () => this.sideFurniture(s), build: () => this.sideBuild(s), finish: () => this.sideFinish(s), templates: () => this.sideTemplates(s) })[this.tab]();
  }
  sideFurniture(s) {
    s.append(h('div', { class: 'side-head' }, 'Furniture & decor'));
    const input = h('input', { type: 'search', placeholder: 'Search furniture…', value: this.query });
    const grid = h('div', { class: 'grid' });
    const chips = h('div', { class: 'chips' });
    const draw = () => {
      grid.innerHTML = '';
      const q = this.query.toLowerCase();
      const list = DEFS.filter(d => (this.cat === 'All' || d.cat === this.cat) && (!q || d.name.toLowerCase().includes(q) || d.cat.toLowerCase().includes(q)));
      if (!list.length) grid.append(h('p', { class: 'note' }, 'No matching items.'));
      for (const d of list) grid.append(this.card('item', d, () => thumb(d, 'item')));
      chips.innerHTML = '';
      for (const c of ['All', ...CATS]) chips.append(h('button', { class: 'chip' + (c === this.cat ? ' on' : ''), onclick: () => { this.cat = c; draw(); } }, c));
    };
    input.addEventListener('input', () => { this.query = input.value; draw(); });
    s.append(h('div', { class: 'search' }, input), chips, h('div', { class: 'side-body' }, grid,
      h('p', { class: 'note' }, 'Click an item then click the plan, or drag it straight into the 2D or 3D view. Furniture snaps to walls automatically.')));
    draw();
  }
  sideBuild(s) {
    s.append(h('div', { class: 'side-head' }, 'Doors & windows'));
    const grid = h('div', { class: 'grid' });
    for (const o of OPENINGS) grid.append(this.card('opening', o, () => thumb(o, 'opening')));
    const tool = (name, t, sub) => h('div', { class: 'tcard', onclick: () => { if (this.mode === '3d') this.setMode('split'); this.plan.setTool(t); } }, h('b', {}, name), h('span', {}, sub));
    const yard = [['grass', 'Lawn'], ['gravel', 'Gravel'], ['paver', 'Paving'], ['deck', 'Wood deck'], ['terracotta-out', 'Tiles'], ['sand', 'Sand']];
    const addGround = fl => { const st = this.store; st.checkpoint(); const g = st.addGround(fl); st.changed(); st.select('room', g.id); this.toast('Ground added – drag its corners or use Width / Length to resize'); };
    s.append(h('div', { class: 'side-body' },
      h('div', { class: 'sub' }, 'Surroundings (garden / yard)'),
      h('p', { class: 'note' }, 'Adds a ground area around everything you have drawn. Click it to select, change its material in Finishes, resize it, and add a fence around it.'),
      h('div', { class: 'chips' }, yard.map(([id, n]) => h('button', { class: 'chip', onclick: () => addGround(id) }, n))),
      h('div', { class: 'sub' }, 'Structure tools'),
      tool('Straight wall', 'wall', 'Click points to draw walls (W)'),
      tool('Curved / rounded wall', 'curve', 'Click start and end, then drag the round handle to bend it (C)'),
      tool('Curved fence / grill', 'cfence', 'Round balcony railing — click start & end, drag the handle to curve it (G)'),
      tool('Balcony fence / grill', 'fence', 'Grill, ornate, rail or glass railing (F). Bend any fence with its handle.'),
      h('div', { class: 'sub' }, 'Doors & windows'),
      h('p', { class: 'note' }, 'Pick one, then hover a straight wall in the plan and click to place it. Drag it along the wall afterwards.'), grid));
  }
  sideFinish(s) {
    const st = this.store;
    s.append(h('div', { class: 'side-head' }, 'Floors, tiles & walls'));
    const body = h('div', { class: 'side-body' });
    body.append(h('p', { class: 'note' }, 'Select a room, wall or fence first to change only that one — with nothing selected, a click applies to every room / wall.'));
    // floors, grouped
    const groups = {};
    for (const f of FLOORS) (groups[f.group] ||= []).push(f);
    for (const [g, list] of Object.entries(groups)) {
      body.append(h('div', { class: 'sub' }, 'Floor · ' + g));
      const grid = h('div', { class: 'grid' });
      for (const f of list) {
        const c = h('div', { class: 'card sw', title: f.name }, h('div', { class: 'im' }, this.lazyImg(f.name, () => floorCanvas(f.id).toDataURL('image/jpeg', 0.6))), h('div', { class: 'nm' }, f.name));
        c.addEventListener('click', () => this.applyFloor(f.id));
        grid.append(c);
      }
      body.append(grid);
    }
    body.append(h('div', { class: 'sub' }, 'Wall paint'));
    const sw = h('div', { class: 'swatches' });
    for (const col of WALL_COLORS) sw.append(h('div', { class: 'swatch', style: 'background:' + col, title: col, onclick: () => this.paintWalls(col) }));
    body.append(sw, h('p', { class: 'note' }, 'Need another colour? Select a wall and use the colour picker in the properties panel.'));
    const fg = {};
    for (const f of WALL_FINISHES) (fg[f.group] ||= []).push(f);
    for (const [g, list] of Object.entries(fg)) {
      body.append(h('div', { class: 'sub' }, 'Wall finish · ' + g));
      const grid = h('div', { class: 'grid' });
      for (const f of list) {
        const c = h('div', { class: 'card sw', title: f.name }, h('div', { class: 'im' }, this.lazyImg(f.name, () => finishCanvas(f.id).toDataURL('image/jpeg', 0.6))), h('div', { class: 'nm' }, f.name));
        c.addEventListener('click', () => this.paintWalls(null, f.id));
        grid.append(c);
      }
      body.append(grid);
    }
    s.append(body);
  }
  lazyImg(alt, fn) { const i = h('img', { alt }); this.queueThumb(i, fn); return i; }
  applyFloor(id) {
    const st = this.store; st.checkpoint();
    const sel = st.sel && st.sel.kind === 'room' ? [st.getSel()] : st.data.rooms;
    if (!sel.length) return this.toast('Draw a room first');
    sel.forEach(r => (r.floor = id)); st.changed(); this.renderProps();
    this.toast(sel.length > 1 ? 'Floor applied to all rooms' : 'Floor changed');
  }
  /** colour = paint colour; finish = textured wall finish id. Applies to selection (wall / fence / room) or all walls. */
  paintWalls(col, finish) {
    const st = this.store; st.checkpoint();
    let walls = st.data.walls.filter(w => w.kind !== 'fence');
    if (st.sel && st.sel.kind === 'wall') walls = [st.getSel()];
    else if (st.sel && st.sel.kind === 'room') walls = st.roomWalls(st.getSel());
    else if (col) st.data.meta.wallColor = col;
    for (const w of walls) { if (finish) w.finish = finish; else { w.color = col; delete w.finish; } }
    st.changed(); this.renderProps();
  }
  sideTemplates(s) {
    s.append(h('div', { class: 'side-head' }, 'Layout templates'));
    const body = h('div', { class: 'side-body' }, h('p', { class: 'note' }, 'Start from a ready-made, furnished layout and customise it.'));
    for (const t of TEMPLATES) body.append(h('div', { class: 'tcard', onclick: () => this.confirm(`Load “${t.name}”?`, 'This replaces the current design (you can undo).', () => loadTemplate(this.store, t.id)) }, h('b', {}, t.name), h('span', {}, t.desc)));
    s.append(body);
  }

  // ---------- properties ----------
  renderProps() {
    const el = this.propsEl, st = this.store; el.innerHTML = '';
    const o = st.getSel(), k = st.sel && st.sel.kind;
    if (st.multi.length) return this.propsMulti(el);
    if (!o) return ['wall', 'fence', 'curve', 'cfence', 'room', 'rect'].includes(this.plan.tool) ? this.propsCreate(el) : this.propsProject(el);
    ({ item: () => this.propsItem(el, o), wall: () => this.propsWall(el, o), opening: () => this.propsOpening(el, o), room: () => this.propsRoom(el, o) })[k]();
  }
  field(label, control, unit) { return h('div', { class: 'field' }, h('label', {}, label), h('div', { class: 'ctl' }, control, unit ? h('span', { class: 'unit' }, unit) : null)); }
  /** Length fields: val/min are in mm (API), shown & typed in the user's chosen unit. Other units (°) are plain numbers. */
  num(label, val, set, { unit = 'mm', min = 0, step = 10, plain = false } = {}) {
    const commit = v => { if (plain) { set(v); return; } this.store.checkpoint(); set(v); this.store.changed(); this.renderProps(); };
    if (unit !== 'mm') {
      const inp = h('input', { type: 'number', value: Math.round(val * 100) / 100, step, min });
      inp.addEventListener('change', () => { const v = parseFloat(inp.value); if (isNaN(v)) return; commit(v); });
      return this.field(label, inp, unit);
    }
    const inp = h('input', { type: 'text', inputmode: 'decimal', value: fmtInput(val / 1000), title: 'You can type units: 45cm, 18in, 5\'6", 1.2m' });
    inp.addEventListener('change', () => {
      const m = parseLen(inp.value); if (isNaN(m)) { inp.value = fmtInput(val / 1000); return; }
      commit(Math.max(min, m * 1000)); if (plain) this.renderProps();
    });
    inp.addEventListener('keydown', e => { if (e.key === 'Enter') inp.blur(); });
    const f = this.field(label, inp, unitName() === 'ft' ? '' : unitName()); const alt = this.altLen(val / 1000);
    return alt ? h('div', { class: 'numwrap' }, f, h('div', { class: 'alt' }, alt)) : f;
  }
  /** Number field + slider. Slider edits live; val/min/max/step are in mm for lengths, plain numbers for '°'. */
  numSlider(label, val, set, { unit = 'mm', min = 0, max = 100, step = 1, plain = false } = {}) {
    const lo = Math.min(min, val), hi = Math.max(max, val);
    const box = h('div', { class: 'numslider' }, this.num(label, val, set, { unit, min: unit === 'mm' ? 10 : -360, step: unit === 'mm' ? 10 : 5, plain }));
    const rng = h('input', { type: 'range', min: lo, max: hi, step, value: val, style: 'width:100%' }); let dirty = false;
    rng.addEventListener('input', () => {
      if (!dirty && !plain) { this.store.checkpoint(); dirty = true; }
      const v = parseFloat(rng.value); set(v); if (!plain) this.store.changed();
      const al = box.querySelector('.alt'); if (al && unit === 'mm') al.textContent = this.altLen(v / 1000);
      const inp = box.querySelector('.field input'); if (inp) inp.value = unit === 'mm' ? fmtInput(v / 1000) : Math.round(v * 100) / 100;
    });
    rng.addEventListener('change', () => { dirty = false; if (!plain) this.renderProps(); });
    box.append(rng); return box;
  }
  resetItem(it) {
    const d = getDef(it.type), st = this.store; if (!d) return;
    st.checkpoint(); it.w = d.w; it.d = d.d; it.h = d.h; it.rot = 0; it.tilt = 0; it.roll = 0; it.flip = false; it.color = d.color;
    it.top = !!d.tabletop; it.elev = d.ceiling ? st.data.meta.wallHeight - d.h : d.elev || 0; if (it.top) st.autoElev(it);
    st.changed(); this.renderProps();
  }
  /** Secondary readout shown under length fields: decimal feet (in feet mode) or feet-inches (in inch mode). */
  altLen(m) {
    const u = getUnit();
    if (u === 'ft') return +(m / 0.3048).toFixed(2) + ' ft';
    if (u === 'in') { const i = Math.round(m / 0.0254 * 10) / 10, ft = Math.floor(i / 12); return ft + "'" + +(i - ft * 12).toFixed(1) + '"'; }
    return '';
  }
  colorField(label, val, set) {
    const inp = h('input', { type: 'color', value: val }); let dirty = false;
    inp.addEventListener('input', () => { if (!dirty) { this.store.checkpoint(); dirty = true; } set(inp.value); this.store.changed(); });
    inp.addEventListener('change', () => { dirty = false; });
    return this.field(label, inp);
  }
  section(title, ...kids) { return h('div', { class: 'p-sec' }, title ? h('h4', {}, title) : null, ...kids); }
  del(kind, id, extra = []) {
    return h('div', { class: 'btns' }, ...extra, h('button', { class: 'btn danger', onclick: () => { this.store.checkpoint(); this.store.remove(kind, id); } }, 'Delete'));
  }
  propsProject(el) {
    const d = this.store.data, area = d.rooms.reduce((s, r) => s + polyArea(r.pts), 0);
    el.append(h('div', { class: 'p-head' }, 'Floor'),
      this.section('Basic',
        h('div', { class: 'stat' }, 'Interior area', h('b', {}, fmtArea(area))),
        h('div', { class: 'stat' }, 'Rooms', h('b', {}, d.rooms.length)), h('div', { class: 'stat' }, 'Furniture items', h('b', {}, d.items.length)),
        this.num('Room height', d.meta.wallHeight * 1000, v => { d.meta.wallHeight = Math.max(2, v / 1000); d.items.forEach(i => { const def = getDef(i.type); if (def && def.ceiling) i.elev = d.meta.wallHeight - i.h; }); }, { min: 2000, step: 50 }),
        this.num('New wall thickness', d.meta.wallThickness * 1000, v => (d.meta.wallThickness = Math.max(0.05, v / 1000)), { min: 50 })),
      this.section('Tips', h('p', { class: 'note' }, 'Select anything in the plan or 3D view to edit its properties. Use the toolbar on the plan to draw walls and rooms, then drag furniture in from the library.')));
  }
  propsItem(el, it) {
    const st = this.store, def = getDef(it.type) || { name: it.type };
    const lock = h('input', { type: 'checkbox' }); lock.checked = !!this.lockRatio;
    lock.addEventListener('change', () => (this.lockRatio = lock.checked));
    const dim = key => v => {
      v = Math.max(0.01, v / 1000);
      if (this.lockRatio && it[key] > 0) { const k = v / it[key]; it.w *= k; it.d *= k; it.h *= k; } else it[key] = v;
    };
    const dd = getDef(it.type) || { w: it.w, d: it.d, h: it.h };
    const deg = Math.round((((it.rot * 180) / Math.PI) % 360) * 10) / 10;
    const slider = h('input', { type: 'range', min: -180, max: 180, step: 5, value: Math.max(-180, Math.min(180, deg > 180 ? deg - 360 : deg)), style: 'width:100%' });
    let dirty = false;
    slider.addEventListener('input', () => { if (!dirty) { st.checkpoint(); dirty = true; } it.rot = (parseFloat(slider.value) * Math.PI) / 180; st.changed(); });
    slider.addEventListener('change', () => { dirty = false; this.renderProps(); });
    const rotBtn = (label, rad) => h('button', { class: 'btn', onclick: () => { st.checkpoint(); it.rot += rad; st.changed(); this.renderProps(); } }, label);
    el.append(h('div', { class: 'p-head' }, def.name),
      this.section('Size (mm)',
        this.numSlider('Width', it.w * 1000, dim('w'), { min: Math.max(50, dd.w * 250), max: dd.w * 3000, step: 10 }),
        this.numSlider('Length (depth)', it.d * 1000, dim('d'), { min: Math.max(50, dd.d * 250), max: dd.d * 3000, step: 10 }),
        this.numSlider('Height', it.h * 1000, dim('h'), { min: Math.max(50, dd.h * 250), max: dd.h * 3000, step: 10 }),
        h('label', { class: 'field', style: 'justify-content:flex-start;gap:8px;color:#505864' }, lock, 'Keep proportions'),
        h('div', { class: 'btns' }, h('button', { class: 'btn', onclick: () => { const d = getDef(it.type); if (!d) return; st.checkpoint(); it.w = d.w; it.d = d.d; it.h = d.h; st.changed(); this.renderProps(); } }, 'Reset size'))),
      this.section('Position',
        this.numSlider('Elevation (from floor)', (it.elev || 0) * 1000, v => { it.elev = Math.max(0, v / 1000); it.top = false; }, { min: 0, max: st.data.meta.wallHeight * 1000, step: 10 }),
        this.numSlider('Rotation', deg > 180 ? deg - 360 : deg, v => (it.rot = (v * Math.PI) / 180), { unit: '°', min: -180, max: 180, step: 1 }),
        h('div', { class: 'btns' }, rotBtn('⟲ 90°', -Math.PI / 2), rotBtn('⟳ 90°', Math.PI / 2), rotBtn('180°', Math.PI)),
        this.numSlider('Tilt forward / back', Math.round((it.tilt || 0) * 1800 / Math.PI) / 10, v => (it.tilt = (Math.max(-180, Math.min(180, v)) * Math.PI) / 180), { unit: '°', min: -180, max: 180, step: 1 }),
        this.numSlider('Tilt left / right', Math.round((it.roll || 0) * 1800 / Math.PI) / 10, v => (it.roll = (Math.max(-180, Math.min(180, v)) * Math.PI) / 180), { unit: '°', min: -180, max: 180, step: 1 }),
        h('div', { class: 'btns' },
          h('button', { class: 'btn', onclick: () => { st.checkpoint(); it.flip = !it.flip; st.changed(); this.renderProps(); } }, '⇋ Flip'),
          h('button', { class: 'btn', onclick: () => { st.checkpoint(); it.tilt = 0; it.roll = 0; st.changed(); this.renderProps(); } }, 'Reset tilt')),
        it.top ? h('p', { class: 'note' }, 'Rests on the furniture beneath it — drag it onto a table or counter.') : null),
      ...(powerKind(it.type) ? [this.section(powerKind(it.type) === 'fan' ? 'Fan' : 'Light', h('div', { class: 'btns' },
        h('button', { class: 'btn' + (isOn(it) ? ' primary' : ''), onclick: () => { st.checkpoint(); it.on = true; st.changed(); this.renderProps(); } }, 'On'),
        h('button', { class: 'btn' + (!isOn(it) ? ' primary' : ''), onclick: () => { st.checkpoint(); it.on = false; st.changed(); this.renderProps(); } }, 'Off')),
        h('p', { class: 'note' }, 'Double-click it in 3D (or tap it in Preview) to switch it. Turn on Night in the 3D bar to see lights glow.'))] : []),
      this.section('Appearance', this.colorField('Color', it.color, v => (it.color = v))),
      this.section('', this.del('item', it.id, [h('button', { class: 'btn', title: 'Reset size, rotation, tilt, flip, elevation and colour to the original', onclick: () => this.resetItem(it) }, '↺ Reset all'), h('button', { class: 'btn', onclick: () => { st.checkpoint(); const c = st.duplicateItem(it.id); st.changed(); st.select('item', c.id); } }, 'Duplicate')])));
  }
  select(label, opts, val, set) {
    const sel = h('select', {}, opts.map(([v, t]) => h('option', { value: v, selected: v === val }, t)));
    sel.addEventListener('change', () => { this.store.checkpoint(); set(sel.value); this.store.changed(); this.renderProps(); });
    return this.field(label, sel);
  }
  propsWall(el, w) {
    const st = this.store, fence = w.kind === 'fence', m = st.data.meta;
    const toKind = k => {
      w.kind = k; st.data.openings = st.data.openings.filter(o => o.wallId !== w.id);
      if (k === 'fence') { w.t = 0.06; w.h = 1.05; w.style = w.style || 'grill'; w.color = '#2b2d31'; }
      else { w.t = m.wallThickness; delete w.h; delete w.style; w.color = m.wallColor; }
    };
    const arc = pathLen(wallPath(w)), L = st.wallLen(w);
    const swatches = fence ? ['#2b2d31', '#6b4a2f', '#c9a24b', '#e8e8e8', '#7a8794', '#3d6b4a', '#8a1c1c', '#1f3a5f'] : WALL_COLORS.slice(0, 24);
    el.append(h('div', { class: 'p-head' }, fence ? 'Fence / grill' : w.bend ? 'Curved wall' : 'Wall'),
      this.section('Type',
        this.select('Type', [['wall', 'Wall'], ['fence', 'Fence / grill']], fence ? 'fence' : 'wall', toKind),
        fence ? this.select('Style', [['grill', 'Vertical grill'], ['ornate', 'Ornate grill'], ['rail', 'Horizontal rails'], ['glass', 'Glass panel']], w.style || 'grill', v => (w.style = v)) : null),
      this.section('Dimensions',
        this.numSlider('Length', L * 1000, v => st.setWallLength(w, Math.max(0.1, v / 1000)), { min: 300, max: Math.max(12000, L * 1500), step: 50 }),
        this.num('Curve (bend)', (w.bend || 0) * 1000, v => {
          if (Math.abs(v) < 40) delete w.bend;
          else { w.bend = Math.max(-L * 0.5, Math.min(L * 0.5, v / 1000)); st.data.openings = st.data.openings.filter(o => o.wallId !== w.id); }
        }, { min: -20000, step: 50 }),
        w.bend ? h('div', { class: 'stat' }, 'Arc length', h('b', {}, fmtLen(arc, true))) : null,
        this.num('Thickness', w.t * 1000, v => (w.t = Math.max(0.02, v / 1000)), { min: 20 }),
        this.num('Height', (w.h || m.wallHeight) * 1000, v => (w.h = Math.max(0.3, v / 1000)), { min: 300, step: 50 })),
      fence ? null : this.section('Finish', this.select('Wall finish', [['', 'Plain paint'], ...WALL_FINISHES.map(f => [f.id, f.name])], w.finish || '', v => { if (v) w.finish = v; else delete w.finish; })),
      this.section(fence ? 'Metal colour' : 'Paint', this.colorField('Color', w.color || '#f1ebe0', v => (w.color = v)),
        h('div', { class: 'swatches' }, swatches.map(c => h('div', { class: 'swatch', style: 'background:' + c, onclick: () => { st.checkpoint(); w.color = c; delete w.finish; st.changed(); this.renderProps(); } })))),
      this.section('', h('p', { class: 'note' }, 'Tip: drag the round blue handle on the wall to bend it into a curve.'), this.del('wall', w.id)));
  }
  propsOpening(el, o) {
    const st = this.store, wall = st.get('wall', o.wallId), isDoor = o.kind === 'door';
    const set = fn => v => { fn(v); if (wall) o.t = st.clampT(wall, o.w, o.t); };
    el.append(h('div', { class: 'p-head' }, o.name || (isDoor ? 'Door' : 'Window')),
      this.section('Dimensions',
        this.num('Width', o.w * 1000, set(v => (o.w = Math.max(0.3, v / 1000))), { min: 300 }),
        this.num('Height', o.h * 1000, set(v => (o.h = Math.max(0.3, v / 1000))), { min: 300 }),
        isDoor ? null : this.num('Sill height', o.sill * 1000, v => (o.sill = Math.max(0, v / 1000)), { min: 0 })),
      this.section('State', h('div', { class: 'btns' },
        h('button', { class: 'btn' + ((o.open || 0) < 0.5 ? ' primary' : ''), onclick: () => { st.checkpoint(); o.open = 0; st.changed(); this.renderProps(); } }, 'Closed'),
        h('button', { class: 'btn' + ((o.open || 0) >= 0.5 ? ' primary' : ''), onclick: () => { st.checkpoint(); o.open = 1; st.changed(); this.renderProps(); } }, 'Open')),
        this.numSlider('Opening', Math.round((o.open || 0) * 100), v => (o.open = Math.max(0, Math.min(1, v / 100))), { unit: '%', min: 0, max: 100, step: 5 }),
        h('p', { class: 'note' }, 'Double-click it in 3D (or tap it in Preview) to open / close.')),
      isDoor ? this.section('Swing', h('div', { class: 'btns' },
        h('button', { class: 'btn', onclick: () => { st.checkpoint(); o.flip = !o.flip; st.changed(); } }, 'Flip side'),
        h('button', { class: 'btn', onclick: () => { st.checkpoint(); o.hinge = !o.hinge; st.changed(); } }, 'Flip hinge'))) : null,
      this.section('', this.del('opening', o.id)));
  }
  /** Bounding box of a room's points. */
  roomBox(r) { const xs = r.pts.map(p => p.x), ys = r.pts.map(p => p.y); const x0 = Math.min(...xs), y0 = Math.min(...ys); return { x0, y0, w: Math.max(...xs) - x0, d: Math.max(...ys) - y0 }; }
  /** Resize a room (and the walls on its corners) from its top-left corner. */
  resizeRoom(r, w, d) {
    const b = this.roomBox(r), kx = b.w > 1e-6 ? w / b.w : 1, ky = b.d > 1e-6 ? d / b.d : 1, st = this.store;
    const olds = r.pts.map(p => ({ x: p.x, y: p.y })), seen = new Set();
    for (const p of olds) {
      const key = p.x.toFixed(4) + ',' + p.y.toFixed(4); if (seen.has(key)) continue; seen.add(key);
      st.moveNode(p, { x: +(b.x0 + (p.x - b.x0) * kx).toFixed(4), y: +(b.y0 + (p.y - b.y0) * ky).toFixed(4) });
    }
  }
  propsMulti(el) {
    const st = this.store, c = { item: 0, wall: 0, room: 0 }; st.multi.forEach(m => (c[m.kind] = (c[m.kind] || 0) + 1));
    el.append(h('div', { class: 'p-head' }, st.multi.length + ' selected'),
      this.section('Selection', h('div', { class: 'stat' }, 'Furniture', h('b', {}, c.item)), h('div', { class: 'stat' }, 'Walls / fences', h('b', {}, c.wall)), h('div', { class: 'stat' }, 'Rooms', h('b', {}, c.room)),
        h('p', { class: 'note' }, 'Drag any selected object to move them all together (arrow keys nudge). Press Del to delete. Esc clears the selection.')),
      this.section('', h('div', { class: 'btns' }, h('button', { class: 'btn danger', onclick: () => { st.checkpoint(); st.removeMany(st.multi.slice()); } }, 'Delete selected'))));
  }
  propsCreate(el) {
    const pl = this.plan, st = this.store, t = pl.tool; this.newDim ||= { w: 4, d: 3, len: 3, ang: 0 };
    const nd = this.newDim;
    const snap = v => Math.round(v * 20) / 20;
    const center = () => { const p = pl.toWorld(pl.W / 2, pl.H / 2); return { x: snap(p.x), y: snap(p.y) }; };
    if (t === 'room' || t === 'rect') {
      const wchk = h('input', { type: 'checkbox' }); wchk.checked = !pl.roomWalls;
      wchk.addEventListener('change', () => (pl.roomWalls = !wchk.checked));
      el.append(h('div', { class: 'p-head' }, 'Create room / floor'),
        this.section('Type', h('label', { class: 'field', style: 'justify-content:flex-start;gap:8px;color:#505864' }, wchk, 'Floor only – no walls (balcony, terrace, open space)')),
        this.section('Exact size',
          this.numSlider('Width', nd.w * 1000, v => (nd.w = v / 1000), { min: 1000, max: 12000, step: 50, plain: true }),
          this.numSlider('Length', nd.d * 1000, v => (nd.d = v / 1000), { min: 1000, max: 12000, step: 50, plain: true }),
          h('div', { class: 'stat' }, 'Area', h('b', {}, fmtArea(nd.w * nd.d))),
          h('div', { class: 'btns' }, h('button', { class: 'btn primary', onclick: () => {
            const c = center(), x = c.x - nd.w / 2, y = c.y - nd.d / 2;
            st.checkpoint(); const r = st.addRoomPoly([{ x, y }, { x: x + nd.w, y }, { x: x + nd.w, y: y + nd.d }, { x, y: y + nd.d }], pl.roomOpts()); st.changed(); pl.setTool('select'); st.select('room', r.id);
          } }, 'Add this room'))),
        h('p', { class: 'note' }, 'Type feet / inches (for example 12ft or 10\'6") or drag the sliders, then press “Add this room”. You can also draw on the plan and resize afterwards.'));
      return;
    }
    const curved = t === 'curve' || t === 'cfence', fence = t === 'fence' || t === 'cfence';
    const last = pl.draft && pl.draft.pts ? pl.draft.pts.at(-1) : null;
    const add = () => {
      const a = last || center(), rad = (nd.ang * Math.PI) / 180, b = { x: +(a.x + Math.cos(rad) * nd.len).toFixed(3), y: +(a.y + Math.sin(rad) * nd.len).toFixed(3) };
      st.checkpoint(); const w = st.addWall(a, b, null, { kind: fence ? 'fence' : 'wall', bend: curved ? nd.len * 0.3 : undefined }); st.changed();
      if (curved) { pl.draft = null; if (w) st.select('wall', w.id); } else pl.draft = { pts: [a, b] };
      pl.hint(); pl.dirty = true;
    };
    el.append(h('div', { class: 'p-head' }, fence ? 'Create fence' : 'Create wall'),
      this.section('Exact length',
        this.numSlider('Length', nd.len * 1000, v => (nd.len = v / 1000), { min: 300, max: 15000, step: 50, plain: true }),
        this.numSlider('Angle', nd.ang, v => (nd.ang = v), { unit: '°', min: -180, max: 180, step: 5, plain: true }),
        h('p', { class: 'note' }, last ? 'Starts from the last point you clicked and continues the chain.' : 'Starts at the centre of the view (or click a start point on the plan first). Angle 0° = right, 90° = down.'),
        h('div', { class: 'btns' }, h('button', { class: 'btn primary', onclick: add }, fence ? 'Add fence' : 'Add wall'))));
  }
  propsRoom(el, r) {
    const st = this.store, rb = this.roomBox(r), name = h('input', { type: 'text', value: r.name });
    name.addEventListener('change', () => { st.checkpoint(); r.name = name.value || r.name; st.changed(); });
    const grid = h('div', { class: 'swatches' }, FLOORS.map(f => h('div', { class: 'swatch', title: f.name, style: `background:${f.base};${r.floor === f.id ? 'box-shadow:0 0 0 2px var(--accent)' : ''}`, onclick: () => { st.checkpoint(); r.floor = f.id; st.changed(); this.renderProps(); } })));
    el.append(h('div', { class: 'p-head' }, 'Room'),
      this.section('Basic', this.field('Name', name), h('div', { class: 'stat' }, 'Area', h('b', {}, fmtArea(polyArea(r.pts))))),
      this.section('Size',
        this.numSlider('Width', rb.w * 1000, v => this.resizeRoom(r, Math.max(0.5, v / 1000), this.roomBox(r).d), { min: 1000, max: Math.max(12000, rb.w * 1500), step: 50 }),
        this.numSlider('Length', rb.d * 1000, v => this.resizeRoom(r, this.roomBox(r).w, Math.max(0.5, v / 1000)), { min: 1000, max: Math.max(12000, rb.d * 1500), step: 50 })),
      this.section('Floor', grid, r.name && !st.roomWalls(r).length ? h('p', { class: 'note' }, 'Open floor – no walls around it.') : null,
        this.section('Fence around this area', this.select('Style', [['grill', 'Vertical grill'], ['ornate', 'Ornate'], ['rail', 'Horizontal rails'], ['glass', 'Glass']], this.fenceStyle || 'grill', v => (this.fenceStyle = v)),
          h('div', { class: 'btns' }, h('button', { class: 'btn', onclick: () => { st.checkpoint(); const n = st.fenceAround(r, this.fenceStyle || 'grill'); st.changed(); this.toast(n + ' fence sections added'); } }, 'Add fence around'))),
        h('div', { class: 'btns' }, st.roomWalls(r).length || r.ground ? null : h('button', { class: 'btn', onclick: () => { st.checkpoint(); r.pts.forEach((q, i) => st.addWall(q, r.pts[(i + 1) % r.pts.length])); st.changed(); this.renderProps(); } }, 'Add walls around'))), this.section('Walls', h('div', { class: 'swatches' }, WALL_COLORS.slice(0, 24).map(c => h('div', { class: 'swatch', style: `background:${c}`, title: 'Paint this room’s walls', onclick: () => this.paintWalls(c) }))),
        h('p', { class: 'note' }, 'Click a colour to repaint every wall around this room.')),
      this.section('', this.del('room', r.id)));
  }
}
