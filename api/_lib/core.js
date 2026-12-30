// Shared server code of the content dashboard: private store, sign-in, sessions, activity record.
// Same methods as the administration panel of misrata.sudaf.ly (signed cookie, salted PBKDF2 passwords,
// pause after wrong sign-ins, one activity file a day), with its own accounts and its own store.

import { put, get, list, del } from '@vercel/blob';

export const enc = new TextEncoder();
export const COOKIE = 'sdf_admin';
export const MAX_AGE = 60 * 60 * 24 * 7; // 7 days
export const PUBLIC_MAIL = 'info@sudaf.ly';

// ---------- store. In tests (CMS_MEM=1) everything lives in memory.
const MEM = process.env.CMS_MEM ? (globalThis.__CMS_MEM ||= new Map()) : null;
// The store is shared by the live site and by test copies (preview deployments), so everything a test copy
// writes goes under test/ and can never reach the live site.
const ROOT = process.env.VERCEL_ENV === 'production' || MEM ? '' : 'test/';
export async function bget(p) {
  if (MEM) return MEM.has(p) ? MEM.get(p) : null;
  try {
    const r = await get(ROOT + p, { access: 'private', useCache: false });
    if (!r || r.statusCode !== 200) return null;
    return new Uint8Array(await new Response(r.stream).arrayBuffer());
  } catch (e) {
    return null;
  }
}
export async function bput(p, body, contentType) {
  if (MEM) { MEM.set(p, typeof body === 'string' ? enc.encode(body) : body); return; }
  await put(ROOT + p, body, { access: 'private', allowOverwrite: true, addRandomSuffix: false, contentType });
}
export async function blist(prefix) {
  if (MEM) return [...MEM.keys()].filter((k) => k.startsWith(prefix)).sort();
  const out = [];
  let cursor;
  do {
    const r = await list({ prefix: ROOT + prefix, limit: 500, cursor });
    for (const b of r.blobs) out.push(b.pathname.slice(ROOT.length));
    cursor = r.cursor;
  } while (cursor && out.length < 2000);
  return out.sort();
}
export async function bdel(p) {
  if (MEM) { MEM.delete(p); return; }
  await del(ROOT + p);
}
export async function jget(p) {
  const b = await bget(p);
  if (!b) return null;
  try { return JSON.parse(new TextDecoder().decode(b)); } catch (e) { return null; }
}
export const jput = (p, o) => bput(p, JSON.stringify(o), 'application/json');

// ---------- small helpers
export function b64url(buf) {
  let s = '';
  const a = new Uint8Array(buf);
  for (let i = 0; i < a.length; i++) s += String.fromCharCode(a[i]);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
export const hex = (buf) => Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, '0')).join('');
export const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const clean = (s, n) => String(s == null ? '' : s).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, ' ').trim().slice(0, n);
export const rand = (n) => hex(crypto.getRandomValues(new Uint8Array(n)));

export async function sign(msg) {
  const secret = process.env.AUTH_SECRET || '';
  if (secret.length < 16) return null;
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return b64url(await crypto.subtle.sign('HMAC', key, enc.encode(msg)));
}
export function same(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}
export async function pwHash(pass, salt) {
  const key = await crypto.subtle.importKey('raw', enc.encode(pass), 'PBKDF2', false, ['deriveBits']);
  return b64url(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: enc.encode(salt), iterations: 600000 }, key, 256));
}
// Password rule of the Misrata platform: 8+ characters with upper case, lower case, a digit and a symbol.
export const pwOk = (pw) => typeof pw === 'string' && pw.length >= 8 && pw.length <= 128 && /[a-z]/.test(pw) && /[A-Z]/.test(pw) && /[0-9]/.test(pw) && /[^A-Za-z0-9]/.test(pw);
export const PW_PATTERN = '(?=.*[a-z])(?=.*[A-Z])(?=.*[0-9])(?=.*[^A-Za-z0-9]).{8,}';

export const sec = {
  'cache-control': 'no-store',
  'x-robots-tag': 'noindex, nofollow',
  'x-frame-options': 'DENY',
  'x-content-type-options': 'nosniff',
  'referrer-policy': 'same-origin',
  'content-security-policy': "default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self'; connect-src 'self'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'",
  'permissions-policy': 'geolocation=(), camera=(), microphone=(), payment=(), usb=()',
};
export function redirect(to, cookie) {
  const h = new Headers(sec);
  h.set('location', to);
  if (cookie) h.set('set-cookie', cookie);
  return new Response(null, { status: 303, headers: h });
}
export function html(body, status, cookie) {
  const h = new Headers(sec);
  h.set('content-type', 'text/html; charset=utf-8');
  if (cookie) h.set('set-cookie', cookie);
  return new Response(body, { status: status || 200, headers: h });
}
export const wait = (ms) => new Promise((r) => setTimeout(r, ms));

// ---------- who is asking
export const ipOf = (request) => clean(request.headers.get('x-real-ip') || String(request.headers.get('x-forwarded-for') || '').split(',')[0], 60) || 'unknown';
const dec = (v) => { try { return decodeURIComponent(v || ''); } catch (e) { return v || ''; } };
export function seen(request) {
  const h = request.headers, ua = String(h.get('user-agent') || '');
  const os = /iPhone|iPad/.test(ua) ? 'iOS' : /Android/.test(ua) ? 'Android' : /Windows/.test(ua) ? 'Windows' : /Mac OS X/.test(ua) ? 'macOS' : /Linux/.test(ua) ? 'Linux' : '';
  const br = /Edg\//.test(ua) ? 'Edge' : /OPR\//.test(ua) ? 'Opera' : /SamsungBrowser/.test(ua) ? 'Samsung Internet' : /Firefox\//.test(ua) ? 'Firefox' : /Chrome\//.test(ua) ? 'Chrome' : /Safari\//.test(ua) ? 'Safari' : '';
  return { ip: ipOf(request), place: [dec(h.get('x-vercel-ip-city')), clean(h.get('x-vercel-ip-country'), 4)].filter(Boolean).join(', '), dev: [br, os].filter(Boolean).join(' / ') || clean(ua, 60) };
}
export const hkey = async (v) => hex(await crypto.subtle.digest('SHA-256', enc.encode('sdf-k:' + v))).slice(0, 32);

// ---------- pause after wrong sign-ins: 5 for one account from one address, 10 from one address over all accounts;
// 15 minutes, doubling within the same day up to a day.
export const TRIES = 5;
export const TRIES_IP = 10;
const TRY_WINDOW = 15 * 60e3;
export const attPath = (k) => 'att/' + k + '.json';
export const lockedUntil = (rec) => (rec && rec.until > Date.now() ? rec.until : 0);
export async function addFail(k, rec, max) {
  const now = Date.now();
  const r = rec && now - rec.t0 < TRY_WINDOW ? rec : { n: 0, t0: now, locks: rec && now - (rec.until || 0) < 24 * 3600e3 ? rec.locks || 0 : 0 };
  r.n += 1;
  let locked = false;
  if (r.n >= max) {
    r.until = now + Math.min(TRY_WINDOW * Math.pow(2, r.locks || 0), 24 * 3600e3);
    r.locks = (r.locks || 0) + 1;
    r.n = 0;
    r.t0 = now;
    locked = true;
  }
  try { await jput(attPath(k), r); } catch (e) {}
  return locked;
}

// ---------- activity record: one file a day (Libya time), log/YYYY-MM-DD.json
export const dayOf = (t) => new Date(t + 2 * 3600e3).toISOString().slice(0, 10);
export async function logEvent(request, ev, who, note) {
  try {
    const now = Date.now(), p = 'log/' + dayOf(now) + '.json';
    const a = (await jget(p)) || [];
    const w = request ? seen(request) : { ip: '', place: '', dev: '' };
    a.push({ t: now, ev, who: clean(who, 120), ip: w.ip, place: w.place, dev: w.dev, note: clean(note, 200) });
    await jput(p, a.slice(-3000));
  } catch (e) {}
}
export async function loadLog(days) {
  const now = Date.now(), ps = [];
  for (let i = 0; i < days; i++) ps.push(jget('log/' + dayOf(now - i * 86400e3) + '.json'));
  return (await Promise.all(ps)).flatMap((x) => (Array.isArray(x) ? x : [])).sort((x, y) => y.t - x.t);
}

// ---------- settings kept in the store (config/site.json): ah + as = the main administrator's password as a
// salted hash once it is changed from the dashboard (until then ADMIN_PASS applies), at = when.
// If that password is ever lost: delete "ah" from the file and ADMIN_PASS works again.
export const cfg = async () => (await jget('config/site.json')) || {};
export async function saveCfg(patch) {
  const next = { ...(await cfg()), ...patch };
  await jput('config/site.json', next);
  return next;
}
export const envAdmin = () => ({ user: String(process.env.ADMIN_USER || '').trim().toLowerCase(), pass: String(process.env.ADMIN_PASS || '') });
export const rootKey = (c) => (c.ah ? 'h:' + c.ah : envAdmin().pass);
export const rootPwOk = async (pw, c) => (c.ah ? same(await pwHash(pw, c.as), c.ah) : envAdmin().pass.length >= 8 && same(pw, envAdmin().pass));

// ---------- accounts of the dashboard: users/<name>.json
// { user, name, role: 'admin' | 'editor', hash, salt, on, sv (raised to sign the account out everywhere), created, last }
export const USER_RE = /^[a-z0-9][a-z0-9._-]{2,29}$/;
export const userPath = (u) => 'users/' + u + '.json';
export const loadUser = (u) => (USER_RE.test(u) ? jget(userPath(u)) : null);
export const saveUser = (u) => jput(userPath(u.user), u);
export async function allUsers() {
  const names = (await blist('users/')).map((p) => (p.match(/^users\/(.+)\.json$/) || [])[1]).filter(Boolean);
  return (await Promise.all(names.map(loadUser))).filter(Boolean).sort((a, b) => (a.created || 0) - (b.created || 0));
}

// ---------- session cookie: exp.role.name.sv.signature
// role r = main administrator (from the environment), a = administrator, e = editor.
export async function makeCookie(role, name, sv, key) {
  const exp = Math.floor(Date.now() / 1000) + MAX_AGE;
  const s = await sign([exp, role, name, sv, key].join('|'));
  if (!s) return null;
  return `${COOKIE}=${exp}.${role}.${name}.${sv}.${s}; Path=/; Max-Age=${MAX_AGE}; HttpOnly; Secure; SameSite=Lax`;
}
export const CLEAR = `${COOKIE}=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Lax`;
// Checked against the store on every request, so a stopped or deleted account, a changed role and a
// changed password take effect at once.
export async function session(request) {
  const m = (request.headers.get('cookie') || '').match(new RegExp('(?:^|;\\s*)' + COOKIE + '=([^;]+)'));
  if (!m) return null;
  const p = m[1].split('.');
  if (p.length < 5) return null;
  const sig = p.pop(), exp = parseInt(p[0], 10), role = p[1], sv = p[p.length - 1], name = p.slice(2, -1).join('.');
  if (!exp || exp < Date.now() / 1000) return null;
  if (role === 'r') {
    const a = envAdmin();
    if (!a.user || name !== a.user) return null;
    const k = rootKey(await cfg());
    if (k.length < 8) return null;
    const g = await sign([exp, 'r', name, sv, k].join('|'));
    if (!g || !same(g, sig)) return null;
    return { role: 'admin', root: true, user: name, name: 'المدير الرئيسي', exp, sig };
  }
  if (role !== 'a' && role !== 'e') return null;
  const u = await loadUser(name);
  if (!u || !u.on || String(u.sv || 0) !== sv) return null;
  const g = await sign([exp, role, name, sv, u.hash].join('|'));
  if (!g || !same(g, sig)) return null;
  if ((u.role === 'admin' ? 'a' : 'e') !== role) return null;
  return { role: u.role, root: false, user: u.user, name: u.name || u.user, exp, sig };
}

// ---------- content: content/draft.json is what the editors work on, content/live.json is what the site shows.
// Each is { t, by, data: { home, services, projects, news, contact } }.
export const loadDraft = () => jget('content/draft.json');
export const loadLive = () => jget('content/live.json');
