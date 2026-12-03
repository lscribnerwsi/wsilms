// Who is making this request? Checks the Google sign-in (Netlify Identity) for every server function.
// If Identity isn't turned on for the site, everything stays open like the prototype.
import { getStore } from '@netlify/blobs';

const OK_DOMAIN = /@(wsitalent\.com|cjsearchgroup\.com)$/i;
const DEFAULT_ADMINS = 'katelyn.drummond@wsitalent.com,lindsey.scribner@wsitalent.com';
const cache = new Map();
let idOn = null, idAt = 0;

export const slug = (n) => 'progress-' + String(n || '').trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 80);

const tokenOf = (req) => {
  const h = req.headers.get('authorization') || '';
  if (/^Bearer\s+/i.test(h)) return h.replace(/^Bearer\s+/i, '').trim();
  const m = (req.headers.get('cookie') || '').match(/(?:^|;\s*)nf_jwt=([^;]+)/);
  return m ? decodeURIComponent(m[1]) : '';
};

async function identityOn(origin) {
  if (idOn !== null && Date.now() - idAt < 5 * 60000) return idOn;
  try { const r = await fetch(origin + '/.netlify/identity/settings'); idOn = r.ok; } catch { idOn = false; }
  idAt = Date.now();
  return idOn;
}

export async function getUser(req) {
  const origin = new URL(req.url).origin;
  if (!(await identityOn(origin))) return { open: true, email: '', name: '', isAdmin: true, isStaff: true, branches: [] };
  const tok = tokenOf(req);
  if (!tok) return null;
  const hit = cache.get(tok);
  if (hit && hit.until > Date.now()) return hit.user;
  const r = await fetch(origin + '/.netlify/identity/user', { headers: { Authorization: 'Bearer ' + tok } }).catch(() => null);
  if (!r || !r.ok) return null;
  const u = await r.json().catch(() => ({}));
  const email = String(u.email || '').toLowerCase();
  if (!OK_DOMAIN.test(email)) return null;
  const md = u.user_metadata || {};
  const admins = String(process.env.ADMIN_EMAILS || DEFAULT_ADMINS).toLowerCase().split(/[\s,;]+/).filter(Boolean);
  const isAdmin = admins.includes(email);
  let branches = [];
  try {
    const a = await getStore({ name: 'wsi-data', consistency: 'strong' }).get('admin-v5', { type: 'json' });
    branches = ((a && a.managers) || []).filter(m => (m.emails || []).some(e => String(e).toLowerCase() === email)).map(m => m.branch);
  } catch {}
  const user = { email, name: String(md.full_name || md.name || email.split('@')[0]).trim(), isAdmin, isStaff: isAdmin || branches.length > 0, branches };
  if (cache.size > 500) cache.clear();
  cache.set(tok, { user, until: Date.now() + 60000 });
  return user;
}

export const deny = (status = 401, msg) => Response.json({ error: msg || (status === 401 ? 'Please sign in with your WSI Google account.' : "You don't have access to that.") }, { status });
