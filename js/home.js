// Home screen (create / your projects / shared with me), Google sign-in state, cloud autosave and sharing.
import * as cloud from './cloud.js';
import { TEMPLATES, loadTemplate } from './templates.js';
import { h } from './ui.js';

const $ = s => document.querySelector(s);
const LOCAL_KEY = 'roomcraft-project-v1';
const ago = iso => {
  const s = Math.max(1, (Date.now() - new Date(iso).getTime()) / 1000);
  if (s < 60) return 'just now'; if (s < 3600) return Math.round(s / 60) + ' min ago'; if (s < 86400) return Math.round(s / 3600) + ' h ago';
  if (s < 86400 * 30) return Math.round(s / 86400) + ' d ago'; return new Date(iso).toLocaleDateString();
};
const ROLE = { owner: 'Owner', edit: 'Can edit', view: 'View only', local: 'This browser' };
const NOW = () => new Date().toISOString();
// Projects saved in this browser (several, each with its own name); they show in "Your projects" next to the server ones.
const LP_KEY = 'roomcraft-local-projects-v1';
const lpRead = () => {
  try {
    const l = JSON.parse(localStorage.getItem(LP_KEY)); if (!Array.isArray(l)) return [];
    const keep = l.filter(e => !e.deleted_at || daysLeft(e.deleted_at) > 0);          // 30 days in the bin, then gone
    if (keep.length !== l.length) localStorage.setItem(LP_KEY, JSON.stringify(keep));
    return keep;
  } catch { return []; }
};
const lpWrite = l => { try { localStorage.setItem(LP_KEY, JSON.stringify(l)); return true; } catch { return false; } };
const TRASH_DAYS = 30;
const daysLeft = iso => Math.max(0, Math.ceil(TRASH_DAYS - (Date.now() - new Date(iso).getTime()) / 86400000));
const newLocalId = () => 'l_' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36);

export class Home {
  constructor({ store, ui, plan, view3d }) {
    Object.assign(this, { store, ui, plan, view3d });
    this.el = $('#home'); this.tab = 'mine'; this.lists = { mine: [], shared: [], trash: [] }; this.cur = null; this.loading = false; this.err = '';
    this.timer = 0; this.curLocal = null;
    store.on('change', () => this.onChange());
    document.addEventListener('visibilitychange', () => { if (document.hidden) this.saveNow(); });
    window.addEventListener('beforeunload', () => this.saveNow());
    $('.logo').addEventListener('click', () => this.goHome());
    $('#btn-share').addEventListener('click', () => this.cur && this.shareDialog(this.cur.id, this.store.data.meta.name));
    $('#proj-name').addEventListener('change', e => { const v = e.target.value.trim() || 'Untitled project'; e.target.value = v; this.store.data.meta.name = v; this.store.changed(); });
    $('#acct-pop').addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b) this[b.dataset.a](); });
  }

  // ---------------- boot ----------------
  async boot() {
    try { await cloud.initCloud(); } catch (e) { this.err = 'Could not reach Supabase (' + e.message + ')'; }
    cloud.onAuth(() => { this.renderAcct(); this.refresh(); if (this.pending && cloud.getUser()) this.open(this.pending); });
    this.renderAcct();
    const pid = new URLSearchParams(location.search).get('p');
    if (pid) { this.pending = pid; if (cloud.getUser()) { this.open(pid); return; } }
    this.show(); this.refresh();
  }

  // ---------------- account ----------------
  renderAcct() {
    const u = cloud.getUser(), p = cloud.profile(), pop = $('#acct-pop'), btn = $('#acct-btn');
    btn.innerHTML = '';
    if (u) btn.append(p.pic ? h('img', { src: p.pic, class: 'avatar', referrerpolicy: 'no-referrer' }) : h('span', { class: 'avatar ini' }, (p.name[0] || '?').toUpperCase()));
    else btn.append(h('span', { class: 'signin-chip' }, 'Sign in'));
    pop.innerHTML = '';
    if (u) pop.append(h('div', { class: 'acct-who' }, h('b', {}, p.name), h('span', {}, p.email)), h('button', { 'data-a': 'goHome' }, 'All projects'), h('hr'), h('button', { 'data-a': 'signOut' }, 'Sign out'));
    else pop.append(h('button', { 'data-a': 'signIn' }, 'Sign in with Google'), h('button', { 'data-a': 'goHome' }, 'All projects'));
    if (!this.el.hidden) this.render();
  }
  async signIn() {
    if (!cloud.configured) return this.ui.toast('Cloud sign-in is not set up yet – add your Supabase keys in js/config.js (see supabase/SETUP.md)');
    try { await cloud.signInGoogle(); } catch (e) { this.ui.toast('Sign-in failed: ' + e.message); }
  }
  async signOut() { await this.saveNow(); await cloud.signOut(); this.cur = null; this.lists = { mine: [], shared: [] }; this.goHome(true); }

  // ---------------- home screen ----------------
  show() { this.el.hidden = false; document.body.classList.add('home-open'); this.render(); }
  hide() { this.el.hidden = true; document.body.classList.remove('home-open'); }
  async goHome(skipSave) {
    if (this.cur && !skipSave) await this.saveNow(true);
    else if (this.curLocal && !skipSave) await this.saveLocalEntry(true);
    this.curLocal = null;
    if (this.store.preview) { this.store.readonly = false; this.ui.setPreview(false); }
    this.cur = null; this.store.readonly = false; this.store.noLocal = false; this.syncBar();
    history.replaceState(null, '', location.pathname); this.pending = null;
    this.show(); this.refresh();
  }
  async refresh() {
    if (!cloud.getUser()) { this.lists = { mine: [], shared: [], trash: [] }; this.render(); return; }
    this.loading = true; this.render();
    if (!this.purged) { this.purged = true; await cloud.purgeExpired(); }           // drop what has been in the bin for 30 days
    try { this.lists = await cloud.listProjects(); this.err = ''; } catch (e) { this.err = 'Could not load projects: ' + e.message + ' (did you run supabase/schema.sql?)'; }
    this.loading = false; this.render();
  }
  render() {
    const u = cloud.getUser(), p = cloud.profile(), el = this.el; el.innerHTML = '';
    const hasLocal = (() => { try { return !!localStorage.getItem(LOCAL_KEY); } catch { return false; } })();
    const mine = [...this.localList(), ...this.lists.mine].sort((a, b) => String(b.updated_at).localeCompare(String(a.updated_at)));
    const trash = [...this.localList(true), ...(this.lists.trash || [])].sort((a, b) => String(b.deleted_at).localeCompare(String(a.deleted_at)));
    const list = this.tab === 'mine' ? mine : this.tab === 'trash' ? trash : this.lists.shared;
    const top = h('div', { class: 'hm-top' },
      h('div', { class: 'hm-logo' }, h('span', { html: '<svg viewBox="0 0 24 24" width="28" height="28"><rect width="24" height="24" rx="6" fill="#2d8cff"/><path d="M5 11l7-6 7 6v8H5z" fill="none" stroke="#fff" stroke-width="2" stroke-linejoin="round"/></svg>' }), 'ROOMCRAFT'),
      u ? h('div', { class: 'hm-user' }, p.pic ? h('img', { src: p.pic, class: 'avatar', referrerpolicy: 'no-referrer' }) : h('span', { class: 'avatar ini' }, (p.name[0] || '?').toUpperCase()), h('div', {}, h('b', {}, p.name), h('span', {}, p.email)), h('button', { class: 'hm-link', onclick: () => this.signOut() }, 'Sign out'))
        : h('button', { class: 'hm-google', onclick: () => this.signIn() }, h('span', { class: 'g', html: '<svg viewBox="0 0 48 48" width="18" height="18"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.5 5.4 2.6 13.3l7.9 6.1C12.4 13.6 17.7 9.5 24 9.5z"/><path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.3 5.5-4.8 7.2l7.5 5.8c4.4-4.1 7.1-10.1 7.1-17.5z"/><path fill="#FBBC05" d="M10.5 28.6A14.5 14.5 0 019.5 24c0-1.6.3-3.1.8-4.6l-7.9-6.1A24 24 0 000 24c0 3.9.9 7.5 2.6 10.7l7.9-6.1z"/><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.5-5.8c-2.1 1.4-4.9 2.3-8.4 2.3-6.3 0-11.6-4.1-13.5-9.9l-7.9 6.1C6.5 42.6 14.6 48 24 48z"/></svg>' }), 'Sign in with Google'));
    const banner = !cloud.configured ? h('div', { class: 'hm-banner warn' }, h('b', {}, 'Cloud saving is not set up yet. '), 'Add your Supabase URL and key in ', h('code', {}, 'js/config.js'), ' (steps in ', h('code', {}, 'supabase/SETUP.md'), '). Until then projects are saved in this browser only.')
      : this.err ? h('div', { class: 'hm-banner warn' }, this.err)
      : !u ? h('div', { class: 'hm-banner' }, 'Projects you save in this browser are listed here. Sign in with Google to also save them on the server and share them.') : null;
    const tabs = h('div', { class: 'hm-tabs' },
      h('button', { class: this.tab === 'mine' ? 'on' : '', onclick: () => { this.tab = 'mine'; this.render(); } }, 'Your projects', mine.length || u ? h('i', {}, mine.length) : null),
      h('button', { class: this.tab === 'shared' ? 'on' : '', onclick: () => { this.tab = 'shared'; this.render(); } }, 'Shared with me', u ? h('i', {}, this.lists.shared.length) : null),
      h('button', { class: this.tab === 'trash' ? 'on' : '', onclick: () => { this.tab = 'trash'; this.render(); } }, 'Recycle bin', trash.length ? h('i', {}, trash.length) : null));
    let body;
    if (this.tab === 'trash') body = list.length ? h('div', {}, h('p', { class: 'hm-sub' }, 'Deleted projects stay here for 30 days. Restore one any time before then.'), h('div', { class: 'hm-grid' }, list.map(r => this.trashCard(r)))) : h('div', { class: 'hm-empty' }, h('p', {}, 'The recycle bin is empty. Deleted projects wait here for 30 days, so nothing is lost by mistake.'));
    else if (list.length) body = h('div', { class: 'hm-grid' }, list.map(r => this.card(r)));
    else if (!u) body = h('div', { class: 'hm-empty' }, h('p', {}, this.tab === 'mine' ? 'No projects yet – create one, or sign in to see your projects on the server.' : 'Projects other people share with you appear here after you sign in.'), cloud.configured ? h('button', { class: 'hm-google', onclick: () => this.signIn() }, 'Sign in with Google') : null);
    else if (this.loading) body = h('div', { class: 'hm-empty' }, 'Loading…');
    else body = h('div', { class: 'hm-empty' }, h('p', {}, this.tab === 'mine' ? 'No projects yet – create your first one!' : 'Nothing has been shared with you yet. Ask a friend to share a project with your Google e-mail.'));
    el.append(top, h('div', { class: 'hm-body' },
      h('h1', {}, u ? 'Welcome, ' + p.name.split(' ')[0] : 'Design your home'),
      h('p', { class: 'hm-sub' }, 'Draw a floor plan, furnish it, then walk through it in 3D.'),
      banner,
      h('div', { class: 'hm-actions' },
        h('button', { class: 'hm-new', onclick: () => this.newDialog() }, h('span', {}, '+'), 'Create new project'),
        hasLocal ? h('button', { class: 'hm-secondary', onclick: () => this.openLocal() }, 'Continue local draft') : null),
      tabs, body));
  }
  card(r) {
    const own = r.role === 'owner' || r.local;
    return h('div', { class: 'hm-card', onclick: () => this.open(r.id) },
      h('div', { class: 'hm-thumb' }, r.thumb ? h('img', { src: r.thumb, alt: '' }) : h('div', { class: 'hm-ph', html: '<svg viewBox="0 0 24 24" width="40" height="40" fill="none" stroke="#9aa5b4" stroke-width="1.5" stroke-linejoin="round"><path d="M4 11l8-7 8 7v9H4z"/><path d="M10 20v-6h4v6"/></svg>' })),
      h('div', { class: 'hm-meta' },
        h('div', { class: 'hm-name' }, r.name),
        h('div', { class: 'hm-sub2' }, own ? 'Edited ' + ago(r.updated_at) : 'By ' + (r.owner_email || 'someone') + ' · ' + ago(r.updated_at)),
        h('span', { class: 'hm-role ' + r.role }, ROLE[r.role])),
      own ? h('div', { class: 'hm-tools', onclick: e => e.stopPropagation() },
        r.local ? h('button', { title: 'Save to the server', onclick: () => this.uploadLocal(r) }, 'To server') : h('button', { title: 'Share', onclick: () => this.shareDialog(r.id, r.name) }, 'Share'),
        h('button', { title: 'Rename', onclick: () => this.renameDialog(r) }, 'Rename'),
        h('button', { title: 'Duplicate', onclick: () => this.duplicate(r) }, 'Copy'),
        h('button', { title: 'Delete', class: 'del', onclick: () => this.ui.confirm('Delete "' + r.name + '"?', 'It moves to the Recycle bin and is deleted for good after 30 days. You can restore it from there until then.' + (r.local ? '' : ' People it is shared with lose access while it is in the bin.'), () => this.remove(r)) }, 'Delete')) : null);
  }

  trashCard(r) {
    return h('div', { class: 'hm-card' },
      h('div', { class: 'hm-thumb', style: 'opacity:.6' }, r.thumb ? h('img', { src: r.thumb, alt: '' }) : h('div', { class: 'hm-ph', html: '<svg viewBox="0 0 24 24" width="40" height="40" fill="none" stroke="#9aa5b4" stroke-width="1.5" stroke-linejoin="round"><path d="M4 11l8-7 8 7v9H4z"/><path d="M10 20v-6h4v6"/></svg>' })),
      h('div', { class: 'hm-meta' },
        h('div', { class: 'hm-name' }, r.name),
        h('div', { class: 'hm-sub2' }, 'Deleted ' + ago(r.deleted_at) + ' · removed for good in ' + daysLeft(r.deleted_at) + ' day' + (daysLeft(r.deleted_at) === 1 ? '' : 's')),
        h('span', { class: 'hm-role ' + (r.local ? 'local' : 'owner') }, r.local ? 'This browser' : 'Server')),
      h('div', { class: 'hm-tools' },
        h('button', { title: 'Restore', onclick: () => this.restore(r) }, 'Restore'),
        h('button', { title: 'Delete forever', class: 'del', onclick: () => this.ui.confirm('Delete "' + r.name + '" forever?', 'This cannot be undone.', () => this.purge(r)) }, 'Delete forever')));
  }

  // ---------------- dialogs ----------------
  newDialog() {
    const name = h('input', { type: 'text', value: 'My home', maxlength: 60, style: 'width:100%;padding:9px 10px;border:1px solid #e4e7ec;border-radius:8px;font:inherit' });
    let tid = 'empty';
    const cards = TEMPLATES.map(t => { const c = h('div', { class: 'tcard' + (t.id === tid ? ' sel' : ''), onclick: () => { tid = t.id; cards.forEach(x => x.classList.toggle('sel', x === c)); } }, h('b', {}, t.name), h('span', {}, t.desc)); return c; });
    const note = !cloud.getUser() ? h('p', { class: 'note' }, cloud.configured ? 'You are not signed in – this project will only be saved in this browser. Sign in first to save it to the cloud.' : 'This project will be saved in this browser.') : null;
    this.ui.modal([h('h2', {}, 'Create new project'), h('div', { class: 'field', style: 'display:block' }, h('label', { style: 'display:block;margin-bottom:6px;color:#505864' }, 'Project name'), name),
      h('div', { class: 'sub' }, 'Start from'), ...cards, note,
      h('div', { class: 'btns' }, h('button', { class: 'btn primary', onclick: () => { $('#modal').hidden = true; this.create(name.value.trim() || 'My home', tid); } }, 'Create'), h('button', { class: 'btn', onclick: () => ($('#modal').hidden = true) }, 'Cancel'))]);
    setTimeout(() => { name.focus(); name.select(); }, 30);
  }
  renameDialog(r) {
    const name = h('input', { type: 'text', value: r.name, maxlength: 60, style: 'width:100%;padding:9px 10px;border:1px solid #e4e7ec;border-radius:8px;font:inherit' });
    this.ui.modal([h('h2', {}, 'Rename project'), name, h('div', { class: 'btns' },
      h('button', { class: 'btn primary', onclick: async () => { $('#modal').hidden = true; const v = name.value.trim() || r.name; if (r.local) { lpWrite(lpRead().map(e => (e.id === r.id ? { ...e, name: v } : e))); this.render(); return; } try { await cloud.saveProject(r.id, { name: v }); } catch (e) { this.ui.toast(e.message); } this.refresh(); } }, 'Save'),
      h('button', { class: 'btn', onclick: () => ($('#modal').hidden = true) }, 'Cancel'))]);
    setTimeout(() => { name.focus(); name.select(); }, 30);
  }
  async shareDialog(id, title) {
    const link = location.origin + location.pathname + '?p=' + id;
    const list = h('div', { class: 'sh-list' });
    const draw = async () => {
      list.innerHTML = 'Loading…';
      try {
        const rows = await cloud.listShares(id); list.innerHTML = '';
        if (!rows.length) list.append(h('p', { class: 'note' }, 'Not shared with anyone yet.'));
        for (const s of rows) {
          const sel = h('select', {}, h('option', { value: 'view', selected: s.role === 'view' }, 'Can view'), h('option', { value: 'edit', selected: s.role === 'edit' }, 'Can edit'));
          sel.addEventListener('change', async () => { try { await cloud.addShare(id, s.email, sel.value); this.ui.toast('Access updated'); } catch (e) { this.ui.toast(e.message); } });
          list.append(h('div', { class: 'sh-row' }, h('span', {}, s.email), sel, h('button', { title: 'Remove access', onclick: async () => { try { await cloud.removeShare(s.id); draw(); } catch (e) { this.ui.toast(e.message); } } }, '×')));
        }
      } catch (e) { list.innerHTML = ''; list.append(h('p', { class: 'note' }, e.message)); }
    };
    const email = h('input', { type: 'email', placeholder: 'friend@gmail.com', style: 'flex:1;min-width:0;padding:9px 10px;border:1px solid #e4e7ec;border-radius:8px;font:inherit' });
    const role = h('select', { style: 'padding:8px;border:1px solid #e4e7ec;border-radius:8px;font:inherit' }, h('option', { value: 'view' }, 'Can view'), h('option', { value: 'edit' }, 'Can edit'));
    const add = async () => {
      const v = email.value.trim(); if (!/^\S+@\S+\.\S+$/.test(v)) return this.ui.toast('Enter a valid e-mail address');
      try { await cloud.addShare(id, v, role.value); email.value = ''; draw(); } catch (e) { this.ui.toast(e.message); }
    };
    email.addEventListener('keydown', e => { if (e.key === 'Enter') add(); });
    const linkIn = h('input', { type: 'text', readonly: true, value: link, style: 'flex:1;min-width:0;padding:9px 10px;border:1px solid #e4e7ec;border-radius:8px;font:inherit;background:#f7f8fa' });
    this.ui.modal([h('h2', {}, 'Share "' + title + '"'),
      h('div', { class: 'sub' }, 'Invite by Google e-mail'), h('div', { style: 'display:flex;gap:6px' }, email, role, h('button', { class: 'btn primary', onclick: add }, 'Add')),
      list,
      h('div', { class: 'sub' }, 'Link'), h('div', { style: 'display:flex;gap:6px' }, linkIn, h('button', { class: 'btn', onclick: async () => { try { await navigator.clipboard.writeText(link); } catch { linkIn.select(); document.execCommand('copy'); } this.ui.toast('Link copied'); } }, 'Copy')),
      h('p', { class: 'note' }, 'The link only works for people you added above, after they sign in with that Google account.'),
      h('div', { class: 'btns' }, h('button', { class: 'btn', onclick: () => ($('#modal').hidden = true) }, 'Done'))]);
    draw();
  }

  // ---------------- save ----------------
  // Signed in: everything goes to the server database (Save, and autosave). Not signed in: saved in this browser only.
  get online() { return cloud.configured && !!cloud.getUser(); }
  saveDialog() {
    const st = this.store, c = this.cur;
    if (c && c.role === 'view') return this.ui.toast('View-only project – ask the owner for edit access');
    if (c) return this.saveNow(true).then(() => this.ui.toast('Saved to the server ✓'));            // already a server project
    if (this.curLocal) {                                                                           // already named: just save it
      if (this.online) return this.adoptToCloud(true);
      return this.saveLocalEntry(true).then(() => this.ui.toast('Saved in this browser'));
    }
    const online = this.online, close = () => ($('#modal').hidden = true);
    const name = h('input', { type: 'text', value: st.data.meta.name || 'My home', maxlength: 60, style: 'width:100%;padding:9px 10px;border:1px solid #e4e7ec;border-radius:8px;font:inherit' });
    const go = async () => {
      const v = name.value.trim() || 'My home'; close();
      st.data.meta.name = v; $('#proj-name').value = v;
      if (online) return this.adoptToCloud(true);
      const id = newLocalId(), was = st.noLocal; st.noLocal = false; st.saveLocal(); st.noLocal = was;
      const ok = this.putLocal(id, v, st.data, await this.makeThumb());
      if (ok) this.curLocal = id;
      this.ui.toast(ok ? 'Saved in this browser as "' + v + '" – sign in with Google to save to the server' : 'Could not save (storage unavailable)');
    };
    name.addEventListener('keydown', e => { if (e.key === 'Enter') go(); });
    this.ui.modal([h('h2', {}, 'Save project'),
      h('label', { style: 'display:block;margin-bottom:6px;color:#505864' }, 'Project name'), name,
      h('p', { class: 'note' }, online ? 'Saved to your account on the server. Changes autosave there.' : 'You are not signed in, so it is saved in this browser only. Sign in with Google to save to the server.'),
      h('div', { class: 'btns' }, h('button', { class: 'btn primary', onclick: go }, 'Save'), h('button', { class: 'btn', onclick: close }, 'Cancel'))]);
    setTimeout(() => { name.focus(); name.select(); }, 30);
  }
  /** Turn the project being edited (new, draft or local) into a server project; from then on it autosaves there. */
  async adoptToCloud(announce) {
    if (this.adopting || this.cur || !this.online) return;
    this.adopting = true; clearTimeout(this.timer);
    const st = this.store;
    try {
      this.state('Saving…');
      const row = await cloud.createProject(st.data.meta.name || 'My home', st.data, await this.makeThumb());
      if (this.curLocal) { lpWrite(lpRead().filter(e => e.id !== this.curLocal)); this.curLocal = null; }      // it lives on the server now
      this.cur = { id: row.id, role: 'owner' }; st.noLocal = true;
      history.replaceState(null, '', location.pathname + '?p=' + row.id);
      this.syncBar(); if (announce) this.ui.toast('Saved to the server ✓');
    } catch (e) { this.state('Not saved'); this.ui.toast('Could not save to the server: ' + e.message); }
    this.adopting = false;
  }

  // ---------------- open / create ----------------
  syncBar() {
    const c = this.cur, st = this.store, nm = $('#proj-name');
    document.body.classList.toggle('has-project', !this.el || this.el.hidden);
    nm.value = st.data.meta.name || ''; nm.readOnly = !!(c && c.role === 'view');
    $('#btn-share').hidden = !(c && c.role === 'owner');
    document.body.classList.toggle('readonly', !!(c && c.role === 'view'));
    this.state(c ? (c.role === 'view' ? 'View only' : 'Saved to cloud ✓') : 'Saved in this browser');
  }
  state(t) { const e = $('#cloud-state'); if (e) e.textContent = t; }
  enter(cur, localId = null) {
    const st = this.store; this.cur = cur; this.curLocal = cur ? null : localId; clearTimeout(this.timer);
    st.undoStack = []; st.redoStack = []; st.emit('history');
    st.noLocal = !!cur; st.readonly = !!(cur && cur.role === 'view');
    if (st.preview && !st.readonly) this.ui.setPreview(false);
    if (st.readonly) { st.preview = false; this.ui.setPreview(true); }
    this.hide(); this.syncBar();
    history.replaceState(null, '', cur ? location.pathname + '?p=' + cur.id : location.pathname);
    requestAnimationFrame(() => { this.plan.resize(); this.view3d.resize(); this.plan.fit(); this.view3d.resetCamera(); });
  }
  async open(id) {
    if (String(id).startsWith('l_')) return this.openLocalProject(id);
    this.pending = null;
    try {
      const r = await cloud.getProject(id);
      this.store.loadData(r.data || {}); this.store.data.meta.name = r.name;
      this.enter({ id: r.id, role: r.role });
    } catch (e) { this.ui.toast('Could not open project: ' + e.message); this.show(); this.refresh(); }
  }
  openLocalProject(id) {
    const e = lpRead().find(x => x.id === id);
    if (!e) { this.ui.toast('Project not found in this browser'); return this.render(); }
    this.store.noLocal = false; this.store.loadData(e.data || {}); this.store.data.meta.name = e.name;
    this.enter(null, id);
  }
  localList(trash = false) { return lpRead().filter(e => !!e.deleted_at === trash).map(e => ({ id: e.id, name: e.name, thumb: e.thumb, updated_at: e.updated_at, deleted_at: e.deleted_at, role: 'local', local: true })); }
  /** Create or update one entry of the local project list. Returns false if the browser refuses to store it. */
  putLocal(id, name, data, thumb) {
    const list = lpRead(), old = list.find(e => e.id === id);
    const entry = { id, name, data, thumb: thumb || (old && old.thumb) || null, updated_at: new Date().toISOString() };
    return lpWrite(old ? list.map(e => (e.id === id ? entry : e)) : [entry, ...list]);
  }
  async saveLocalEntry(withThumb) {
    if (!this.curLocal) return;
    clearTimeout(this.timer);
    this.putLocal(this.curLocal, this.store.data.meta.name || 'Untitled project', this.store.data, withThumb ? await this.makeThumb() : null);
  }
  async uploadLocal(r) {
    const e = lpRead().find(x => x.id === r.id); if (!e) return;
    if (!cloud.configured) return this.ui.toast('Server saving is not set up yet – see supabase/SETUP.md');
    if (!cloud.getUser()) { this.ui.toast('Sign in with Google to save to the server'); return this.signIn(); }
    try { await cloud.createProject(e.name, e.data, e.thumb); lpWrite(lpRead().filter(x => x.id !== r.id)); this.ui.toast('Saved to the server ✓'); }
    catch (err) { this.ui.toast('Could not save to the server: ' + err.message); }
    this.refresh();
  }
  openLocal() { const st = this.store; st.noLocal = false; if (!st.loadLocal()) return this.ui.toast('No local draft found'); this.enter(null); }
  async create(name, tid) {
    const st = this.store, u = cloud.getUser();
    st.noLocal = !!u; loadTemplate(st, tid); st.data.meta.name = name;
    if (!u) { this.enter(null); st.noLocal = false; st.saveLocal(); return; }
    try { const row = await cloud.createProject(name, st.data, null); this.enter({ id: row.id, role: 'owner' }); }
    catch (e) { this.ui.toast('Could not create project: ' + e.message + ' (run supabase/schema.sql?)'); this.show(); }
  }
  async duplicate(r) {
    if (r.local) { const src = lpRead().find(e => e.id === r.id); if (src) lpWrite([{ ...src, id: newLocalId(), name: r.name + ' (copy)', updated_at: new Date().toISOString() }, ...lpRead()]); this.ui.toast('Project copied'); return this.render(); }
    try { const src = await cloud.getProject(r.id); await cloud.createProject(r.name + ' (copy)', src.data, src.thumb); this.ui.toast('Project copied'); } catch (e) { this.ui.toast(e.message); }
    this.refresh();
  }
  async remove(r) {      // soft delete: into the recycle bin
    if (r.local) { lpWrite(lpRead().map(e => (e.id === r.id ? { ...e, deleted_at: NOW() } : e))); this.ui.toast('Moved to the Recycle bin'); return this.render(); }
    try { await cloud.deleteProject(r.id); this.ui.toast('Moved to the Recycle bin – restorable for 30 days'); } catch (e) { this.ui.toast(e.message); }
    this.refresh();
  }
  async restore(r) {
    if (r.local) { lpWrite(lpRead().map(e => { if (e.id !== r.id) return e; const { deleted_at, ...rest } = e; return rest; })); this.ui.toast('Project restored'); this.tab = 'mine'; return this.render(); }
    try { await cloud.restoreProject(r.id); this.ui.toast('Project restored'); this.tab = 'mine'; } catch (e) { this.ui.toast(e.message); }
    this.refresh();
  }
  async purge(r) {
    if (r.local) { lpWrite(lpRead().filter(e => e.id !== r.id)); this.ui.toast('Deleted forever'); return this.render(); }
    try { await cloud.purgeProject(r.id); this.ui.toast('Deleted forever'); } catch (e) { this.ui.toast(e.message); }
    this.refresh();
  }

  // ---------------- autosave ----------------
  onChange() {
    if (!this.cur && this.el.hidden && !this.store.readonly) {         // not on the server yet
      clearTimeout(this.timer);
      if (this.online) { this.state('Saving…'); this.timer = setTimeout(() => this.adoptToCloud(), 1500); }     // signed in: autosave to the server
      else if (this.curLocal) this.timer = setTimeout(() => this.saveLocalEntry(), 1000);                  // signed out: autosave in this browser
      return;
    }
    const c = this.cur; if (!c || c.role === 'view' || this.el.hidden === false) return;
    this.state('Saving…'); clearTimeout(this.timer); this.timer = setTimeout(() => this.saveNow(), 2000);
  }
  async saveNow(withThumb) {
    const c = this.cur; if (!c && this.curLocal) return this.saveLocalEntry(withThumb);
    if (!c || c.role === 'view') return; clearTimeout(this.timer);
    const st = this.store, patch = { name: st.data.meta.name || 'Untitled project', data: st.data };
    if (withThumb) { const t = await this.makeThumb(); if (t) patch.thumb = t; }
    try { this.state('Saving…'); await cloud.saveProject(c.id, patch); this.state('Saved to cloud ✓'); }
    catch (e) { this.state('Not saved – retrying'); clearTimeout(this.timer); this.timer = setTimeout(() => this.saveNow(), 8000); }
  }
  async makeThumb() {
    let src = null;
    try {
      if (this.ui.mode !== '2d' && this.view3d.host.clientWidth > 0) src = this.view3d.screenshot();
      else if (this.plan.cv.clientWidth > 0) { this.plan.dirty = true; this.plan.draw(); src = this.plan.cv.toDataURL('image/png'); }
    } catch { return null; }
    if (!src) return null;
    return new Promise(res => {
      const im = new Image();
      im.onload = () => {
        const W = 360, H = 240, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
        g.fillStyle = '#eef0f4'; g.fillRect(0, 0, W, H); const k = Math.max(W / im.width, H / im.height); g.drawImage(im, (W - im.width * k) / 2, (H - im.height * k) / 2, im.width * k, im.height * k);
        res(c.toDataURL('image/jpeg', 0.7));
      };
      im.onerror = () => res(null); im.src = src;
    });
  }
}
