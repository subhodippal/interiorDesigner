// Thin wrapper over Supabase: Google sign-in + project storage / sharing.
import { SUPABASE_URL, SUPABASE_ANON_KEY } from './config.js';

export const configured = !!(SUPABASE_URL && SUPABASE_ANON_KEY);
let sb = null, user = null;
const listeners = [];

export async function initCloud() {
  if (!configured) return null;
  const { createClient } = await import('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/+esm');
  sb = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    db: { schema: 'interiordesigner' },   // OneDB: this app's tables live in the "interiordesigner" schema
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, flowType: 'pkce' },
  });
  const { data } = await sb.auth.getSession(); user = data.session ? data.session.user : null;
  sb.auth.onAuthStateChange((_e, s) => { const u = s ? s.user : null; const changed = (u && u.id) !== (user && user.id); user = u; if (changed) listeners.forEach(f => f(user)); });
  return user;
}
export const getUser = () => user;
export const onAuth = f => listeners.push(f);
export const myEmail = () => ((user && user.email) || '').toLowerCase();
export const profile = () => { const m = (user && user.user_metadata) || {}; return { name: m.full_name || m.name || (user && user.email) || '', email: (user && user.email) || '', pic: m.avatar_url || m.picture || '' }; };

const ok = ({ data, error }) => { if (error) throw new Error(error.message); return data; };

export const signInGoogle = () => sb.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: location.origin + location.pathname + location.search, queryParams: { prompt: 'select_account' } } }).then(ok);
export const signOut = () => sb.auth.signOut();

let hasTrash = true;       // false until supabase/schema.sql (deleted_at column) has been re-run
export async function listProjects() {
  const cols = 'id,name,owner,owner_email,updated_at,thumb';
  let rows = null;
  if (hasTrash) {
    const r = await sb.from('projects').select(cols + ',deleted_at').order('updated_at', { ascending: false });
    if (r.error && /deleted_at/.test(r.error.message)) hasTrash = false; else rows = ok(r);
  }
  if (!rows) rows = ok(await sb.from('projects').select(cols).order('updated_at', { ascending: false }));
  const sh = ok(await sb.from('project_shares').select('project_id,role').eq('email', myEmail()));
  const role = new Map(sh.map(s => [s.project_id, s.role]));
  const mine = [], shared = [], trash = [];
  for (const r of rows) {
    if (r.owner === user.id) (r.deleted_at ? trash : mine).push({ ...r, role: 'owner' });
    else if (!r.deleted_at) shared.push({ ...r, role: role.get(r.id) || 'view' });
  }
  return { mine, shared, trash };
}
export async function getProject(id) {
  const r = ok(await sb.from('projects').select('*').eq('id', id).single());
  if (r.deleted_at) throw new Error('this project is in the recycle bin – restore it first');
  let role = 'owner';
  if (r.owner !== user.id) { const s = ok(await sb.from('project_shares').select('role').eq('project_id', id).eq('email', myEmail()).maybeSingle()); role = s ? s.role : 'view'; }
  return { ...r, role };
}
export const createProject = (name, data, thumb) => sb.from('projects').insert({ name, data, thumb: thumb || null, owner: user.id, owner_email: user.email }).select('id,name').single().then(ok);
export const saveProject = (id, patch) => sb.from('projects').update(patch).eq('id', id).then(ok);
// Deleting moves a project to the recycle bin (restorable for 30 days); purgeProject removes it for good.
export const deleteProject = id => (hasTrash ? sb.from('projects').update({ deleted_at: new Date().toISOString() }).eq('id', id) : sb.from('projects').delete().eq('id', id)).then(ok);
export const restoreProject = id => sb.from('projects').update({ deleted_at: null }).eq('id', id).then(ok);
export const purgeProject = id => sb.from('projects').delete().eq('id', id).then(ok);
export const purgeExpired = () => sb.rpc('purge_deleted').then(() => {}, () => {});
export const listShares = id => sb.from('project_shares').select('id,email,role').eq('project_id', id).order('created_at').then(ok);
export const addShare = (id, email, role) => sb.from('project_shares').upsert({ project_id: id, email: email.trim().toLowerCase(), role }, { onConflict: 'project_id,email' }).then(ok);
export const removeShare = sid => sb.from('project_shares').delete().eq('id', sid).then(ok);
