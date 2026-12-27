// FunIntended central API. One handler serves every site:
//   - the Backend/Administration panel (platform admins)
//   - each client's Management site (client admins and managers)
//   - each client's Employee site (employees)
// On the VPS it runs inside vps/server.mjs (us4-app-funbackend.us4atx.com/api); locally, inside scripts/dev.mjs.
import crypto from 'node:crypto';
import { getDoc, setDoc, deleteDoc } from './store.mjs';
import { platformSeed, newClientDoc, demoData, MODULES, SUB_FEATURES } from './seed.mjs';
import { hubRoutes, mediaGet, seedHubDemo } from './hub.mjs';
import { ensurePoints, applyMonthly, awardPoints, payReward, allocate, spendInStore, returnToBank, bankMove, addLedger, LOW_BANK, STORE_RETURN } from './points.mjs';
import { mailConfigured, sendMail, buttonEmail } from './mail.mjs';
import { trainRoutes, trainPlatformRoutes, ensureTrainLibrary, courseSummary } from './train.mjs';
import { gamesRoutes } from './games.mjs';
import { subsRoutes, stripeWebhook, sweep, clientStatusChanged, canDeleteClient, clientDeleted } from './subscriptions.mjs';
import { listReleases, releaseAppDir } from './releases.mjs';
import { VERSION } from './version.mjs';
import { provisionHosting, hostingStatus, hostingInfo, defaultSites, migrateLegacySites, apiBase } from './hosting.mjs';

const SECRET = () => process.env.FI_SECRET || 'dev-secret-change-me';
const CLIENT_COLLECTIONS = ['users', 'posts', 'orders', 'assignments', 'mentorships', 'sessions', 'results', 'events', 'games', 'courses', 'rewards'];
const CATALOGS = ['games', 'courses', 'rewards'];

// ---------- helpers ----------
class HttpError extends Error { constructor(status, msg) { super(msg); this.status = status; } }
const fail = (status, msg) => { throw new HttpError(status, msg); };
const uid = (p = '') => p + crypto.randomBytes(6).toString('hex');
const now = () => new Date().toISOString();
const slugify = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40);

// FI_ALLOWED_ORIGIN: one origin, or several separated by commas (e.g. the US4 Site Admin address as well).
function corsHeaders(origin) {
  const list = String(process.env.FI_ALLOWED_ORIGIN || '*').split(',').map((s) => s.trim()).filter(Boolean);
  const allow = list.includes('*') ? '*' : list.includes(origin) ? origin : list[0];
  return {
    'access-control-allow-origin': allow,
    vary: 'origin',
    'access-control-allow-headers': 'content-type, authorization',
    'access-control-allow-methods': 'GET, POST, PUT, PATCH, DELETE, OPTIONS',
  };
}
const json = (data, status = 200, origin = '') => new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json', ...corsHeaders(origin) } });

export function hashPassword(pw) {
  const salt = crypto.randomBytes(16).toString('hex');
  return `scrypt$${salt}$${crypto.scryptSync(String(pw), salt, 32).toString('hex')}`;
}
function checkPassword(pw, stored) {
  if (!stored) return false;
  const [, salt, hash] = stored.split('$');
  const test = crypto.scryptSync(String(pw), salt, 32).toString('hex');
  return crypto.timingSafeEqual(Buffer.from(test), Buffer.from(hash));
}
function sign(payload) {
  const body = Buffer.from(JSON.stringify({ ...payload, exp: Date.now() + 12 * 36e5 })).toString('base64url');
  const sig = crypto.createHmac('sha256', SECRET()).update(body).digest('base64url');
  return `${body}.${sig}`;
}
function verify(token) {
  if (!token) return null;
  const [body, sig] = token.split('.');
  const expect = crypto.createHmac('sha256', SECRET()).update(body || '').digest('base64url');
  if (!sig || sig.length !== expect.length || !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expect))) return null;
  const p = JSON.parse(Buffer.from(body, 'base64url').toString());
  return p.exp > Date.now() ? p : null;
}
const strip = (u) => { if (!u) return u; const { passwordHash, invite, ...rest } = u; return { ...rest, invited: !passwordHash }; };
// What other employees may see about a person (no home address).
const publicUser = (u) => { const { address, ...rest } = strip(u); return rest; };
const addressOnFile = (u) => !!(u?.address && ['line1', 'city', 'state', 'zip'].every((k) => String(u.address[k] || '').trim()));
const hashToken = (t) => crypto.createHash('sha256').update(String(t)).digest('hex');
const tempPassword = () => crypto.randomBytes(5).toString('hex');

// ---------- data access ----------
async function loadPlatform() {
  let p = await getDoc('platform');
  if (!p) {
    p = platformSeed();
    p.admins.push({
      id: uid('adm-'), name: 'Platform Owner',
      email: (process.env.FI_ADMIN_EMAIL || 'admin@funintended.app').toLowerCase(),
      passwordHash: hashPassword(process.env.FI_ADMIN_PASSWORD || 'changeme'), createdAt: now(),
    });
    // First run: create the demo client and the first beta client so the
    // sites already set up on the VPS have something to connect to.
    const demoPw = hashPassword('demo1234');
    const demo = demoData(newClientDoc({ id: 'demo', name: 'Acme Corp', plan: 'demo',
      sites: { adminUrl: 'https://us4-site-fun-demo1m.us4atx.com', employeeUrl: 'https://us4-site-fun-demo1e.us4atx.com' } }), demoPw);
    seedHubDemo(demo);
    demo.users.push({ id: 'u-admin', name: 'Acme Admin', email: 'admin@acme.demo', role: 'client_admin', title: 'HR Director', department: 'People', points: 0, passwordHash: demoPw, active: true, createdAt: now() });
    const beta = newClientDoc({ id: 'beta1', name: 'Beta Client 1', plan: 'beta',
      sites: { adminUrl: 'https://us4-site-fun-beta1m.us4atx.com', employeeUrl: 'https://us4-site-fun-beta1e.us4atx.com' } });
    beta.users.push({ id: uid('u-'), name: 'Beta Admin', email: 'admin@beta1.client', role: 'client_admin', title: 'Administrator', department: '', points: 0, passwordHash: demoPw, active: true, createdAt: now() });
    for (const c of [demo, beta]) {
      await setDoc(`client/${c.client.id}`, c);
      p.clients.push(indexEntry(c.client));
    }
    await setDoc('platform', p);
  }
  if (ensureTrainLibrary(p)) await setDoc('platform', p); // The Fun Train: add new preloaded courses
  // One-time move of old Netlify site addresses to the VPS ones.
  if (p.clients.some((c) => migrateLegacySites(c))) await setDoc('platform', p);
  return p;
}
const indexEntry = (c) => ({ id: c.id, name: c.name, status: c.status, plan: c.plan, createdAt: c.createdAt, sites: c.sites, versions: c.versions || {} });

async function loadClient(id) {
  const c = await getDoc(`client/${id}`);
  if (!c) fail(404, 'Client not found');
  // Points bank + ledger for clients created before they existed, and the automatic purchase on the 1st.
  const a = ensurePoints(c), b = applyMonthly(c);
  if (a || b) await setDoc(`client/${id}`, c);
  if (migrateLegacySites(c.client)) await setDoc(`client/${id}`, c);
  return c;
}

// Which client site a hostname belongs to (used by vps/server.mjs to serve newly provisioned sites).
let siteCache = { at: 0, map: new Map() };
export async function resolveSiteHost(host) {
  if (Date.now() - siteCache.at > 15000) {
    const p = await loadPlatform();
    const map = new Map();
    const h = (u) => { try { return new URL(u).hostname.toLowerCase(); } catch { return ''; } };
    await syncReleases(p);
    for (const c of p.clients) {
      if (c.sites?.adminUrl) map.set(h(c.sites.adminUrl), { app: 'client-admin', clientId: c.id, version: c.versions?.admin || null });
      if (c.sites?.employeeUrl) map.set(h(c.sites.employeeUrl), { app: 'client-employee', clientId: c.id, version: c.versions?.employee || null });
    }
    map.delete('');
    siteCache = { at: Date.now(), map };
  }
  return siteCache.map.get(host) || null;
}
const saveClient = (doc) => setDoc(`client/${doc.client.id}`, doc);

const actor = (s) => (s?.via === 'us4' ? `${s.name} (US4)` : s?.userId);
function audit(p, who, action, detail) {
  p.audit = [{ at: now(), who, action, detail }, ...(p.audit || [])].slice(0, 200);
}

// Feed post when someone earns a completion reward ("Sarah completed HR Training and earned 20 points!").
function announce(doc, user, text, points, kind) {
  if (doc.client.rewards?.announce === false || !user) return;
  doc.posts.push({ id: uid('p-'), type: 'achievement', kind, authorId: user.id, text, points: points || 0, likes: [], comments: [], createdAt: now() });
}

// Merge platform catalog + client additions, minus anything the client hid.
function catalogFor(p, doc, type) {
  const hidden = new Set(doc.client.hidden?.[type] || []);
  return [...(p.catalogs[type] || []), ...(doc[type] || []).map((x) => ({ ...x, custom: true }))]
    .filter((x) => !hidden.has(x.id) && !x.archived);
}
function pagesFor(p, doc) {
  const out = {};
  for (const [k, v] of Object.entries(p.pages)) out[k] = { ...v, ...(doc.client.pageOverrides?.[k] || {}) };
  return out;
}

// ---------- permissions ----------
const isPlatform = (s) => s?.role === 'platform';
const isClientAdmin = (s, cid) => isPlatform(s) || (s?.clientId === cid && s.role === 'client_admin');
const isManager = (s, cid) => isClientAdmin(s, cid) || (s?.clientId === cid && s.role === 'manager');
const isMember = (s, cid) => isPlatform(s) || s?.clientId === cid;
const need = (ok, msg = 'Not allowed') => { if (!ok) fail(403, msg); };

// ---------- main handler ----------
export async function handle(req) {
  const origin = req.headers.get('origin') || '';
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: corsHeaders(origin) });
  try {
    const url = new URL(req.url);
    const parts = url.pathname.replace(/^\/api\/?/, '').split('/').filter(Boolean);
    const session = verify((req.headers.get('authorization') || '').replace(/^Bearer /, ''));
    const raw = ['POST', 'PUT', 'PATCH'].includes(req.method) ? await req.text() : '';
    let body = {};
    try { body = JSON.parse(raw) || {}; } catch { /* no JSON body */ }
    const ctx = { req, raw, url, parts, session, body, method: req.method };
    const result = await route(ctx);
    return result instanceof Response ? result : json(result ?? { ok: true }, 200, origin);
  } catch (e) {
    if (!(e instanceof HttpError) && !e.status) console.error(e);
    return json({ error: e.message || 'Server error' }, e.status || 500, origin);
  }
}

async function route(ctx) {
  const { parts, method, session, body } = ctx;
  const [a, b, c, d] = parts;

  if (a === 'media' && b && c && method === 'GET') return mediaGet(b, c); // public: images in posts
  if (a === 'health') return { ok: true, time: now(), hosting: await hostingInfo(), us4SignIn: !!us4Base() };

  // Stripe tells us about payments here (checked by its signature).
  if (a === 'stripe' && b === 'webhook' && method === 'POST') return stripeWebhook(ctx.raw, ctx.req.headers.get('stripe-signature'), subsHelpers('Stripe'));

  // --- auth ---
  if (a === 'auth' && b === 'login' && method === 'POST') return login(body);
  if (a === 'auth' && b === 'us4' && method === 'POST') return us4Login(body);
  if (a === 'auth' && b === 'invite' && method === 'GET') return inviteInfo(ctx.url.searchParams.get('clientId'), ctx.url.searchParams.get('token'));
  if (a === 'auth' && b === 'invite' && method === 'POST') return acceptInvite(body);
  if (a === 'auth' && b === 'forgot' && method === 'POST') return forgotPassword(body);
  if (a === 'auth' && b === 'me') {
    need(session, 'Not signed in');
    if (session.via === 'us4') return { role: 'platform', user: { id: session.userId, name: session.name, email: session.email, via: 'us4' } };
    if (isPlatform(session)) return { role: 'platform', user: strip((await loadPlatform()).admins.find((x) => x.id === session.userId)) };
    const doc = await loadClient(session.clientId);
    return { role: session.role, clientId: session.clientId, user: strip(doc.users.find((x) => x.id === session.userId)) };
  }

  // --- public site bootstrap (branding, features, page content) ---
  if (a === 'site' && b && method === 'GET') {
    const p = await loadPlatform();
    const doc = await loadClient(b);
    const cl = doc.client;
    if (cl.status !== 'active') fail(403, PAUSED);
    return { id: cl.id, name: cl.name, branding: cl.branding, features: cl.features, modules: MODULES, pages: pagesFor(p, doc), recognition: cl.recognition, sites: cl.sites, mailEnabled: mailConfigured() };
  }

  // --- platform administration ---
  if (a === 'platform') { need(isPlatform(session)); return platformRoutes(ctx); }
  if (a === 'clients') { need(isPlatform(session)); return clientRoutes(ctx); }

  // --- client-scoped data (/api/c/:clientId/...) ---
  if (a === 'c' && b && !isPlatform(session)) need(await clientOn(b), PAUSED); // people already signed in stop too
  if (a === 'c' && b && c === 'fg') return gamesRoutes(ctx, b); // Fun & Games (games.mjs checks sign-in itself)
  if (a === 'c' && b) { need(isMember(session, b), 'Sign in to this client first'); return clientDataRoutes(ctx, b, c, d); }

  fail(404, 'Unknown endpoint');
}

async function login({ email, password, clientId }) {
  email = String(email || '').trim().toLowerCase();
  if (!clientId) {
    const p = await loadPlatform();
    const u = p.admins.find((x) => x.email === email);
    if (!u || !checkPassword(password, u.passwordHash)) fail(401, 'Wrong email or password');
    return { token: sign({ role: 'platform', userId: u.id }), user: strip(u), role: 'platform' };
  }
  await loadPlatform();
  const doc = await loadClient(clientId);
  need(doc.client.status === 'active', PAUSED);
  const u = doc.users.find((x) => x.email === email && x.active !== false);
  if (u && !u.passwordHash) fail(401, 'Your account is waiting for you to choose a password. Use the link in your welcome email, or ask your admin to resend it.');
  if (!u || !checkPassword(password, u.passwordHash)) fail(401, 'Wrong email or password');
  return { token: sign({ role: u.role, userId: u.id, clientId }), user: strip(u), role: u.role };
}

// ---------- onboarding: invite email + choose your own password ----------
const INVITE_DAYS = 7;
function newInvite(u) {
  const token = crypto.randomBytes(24).toString('base64url');
  u.invite = { hash: hashToken(token), exp: Date.now() + INVITE_DAYS * 864e5 };
  return token;
}
function inviteUrl(doc, token) {
  const base = String(doc.client.sites?.employeeUrl || '').replace(/\/+$/, '');
  return `${base}/#/welcome/${token}`;
}
// Sends the welcome (or password reset) email. Returns { sent, reason, url } so the admin can share the link by hand
// when email isn't set up.
async function sendInvite(doc, u, token, reset = false) {
  const url = inviteUrl(doc, token);
  const company = doc.client.branding?.companyName || doc.client.name;
  const msg = reset
    ? buttonEmail({ company, heading: 'Reset your password', lines: [`Hi ${u.name.split(' ')[0]},`, `Use the button below to choose a new password for ${company} on Fun Intended. The link works for ${INVITE_DAYS} days.`], button: 'Choose a new password', url })
    : buttonEmail({ company, heading: `Welcome to ${company} on Fun Intended!`, lines: [`Hi ${u.name.split(' ')[0]},`, `You've been added to ${company}'s recognition and rewards site. Click the button to choose your password and sign in. Your sign-in email is ${u.email}.`, `The link works for ${INVITE_DAYS} days.`], button: 'Choose my password', url });
  const r = await sendMail({ to: u.email, subject: reset ? `Reset your ${company} password` : `Welcome to ${company} on Fun Intended`, ...msg });
  return { ...r, url };
}
async function findInvite(clientId, token) {
  if (!clientId || !token) fail(400, 'This link is incomplete');
  const doc = await loadClient(clientId);
  const h = hashToken(token);
  const u = doc.users.find((x) => x.invite?.hash === h);
  if (!u || u.active === false) fail(404, 'This link is no longer valid. Ask your admin to send a new one.');
  if (u.invite.exp < Date.now()) fail(410, 'This link has expired. Ask your admin to send a new one.');
  return { doc, u };
}
async function inviteInfo(clientId, token) {
  const { doc, u } = await findInvite(clientId, token);
  return { name: u.name, email: u.email, company: doc.client.branding?.companyName || doc.client.name, reset: !!u.passwordHash && !u.tempPassword };
}
async function acceptInvite({ clientId, token, password }) {
  if (String(password || '').length < 8) fail(400, 'Choose a password with at least 8 characters');
  const { doc, u } = await findInvite(clientId, token);
  u.passwordHash = hashPassword(password);
  delete u.invite; delete u.tempPassword;
  u.activatedAt ||= now();
  await saveClient(doc);
  return { token: sign({ role: u.role, userId: u.id, clientId }), user: strip(u), role: u.role };
}
async function forgotPassword({ clientId, email }) {
  const doc = await loadClient(clientId);
  const u = doc.users.find((x) => x.email === String(email || '').trim().toLowerCase() && x.active !== false);
  // Same answer whether or not the email exists, so this can't be used to discover who works there.
  const answer = { ok: true, message: mailConfigured() ? 'If that email is on file, a reset link is on its way.' : 'Email is not set up for this site yet. Ask your admin to resend your sign-in link.' };
  if (!u || !mailConfigured()) return answer;
  const token = newInvite(u);
  await saveClient(doc);
  await sendInvite(doc, u, token, true);
  return answer;
}

// ---------- US4 Site Admin sign-in ----------
// US4 super admins manage Fun Intended from US4 Site Admin without a second password. US4 Site Admin sends the
// person's US4 (Supabase) session token; we ask that Supabase who it belongs to, check profiles.is_super_admin,
// and hand back an ordinary platform token. Turned on by FI_US4_SUPABASE_URL (e.g. https://db.us4atx.com).
// FI_US4_SERVICE_KEY is that Supabase's service_role key; when Fun Intended's own data is in the same Supabase it
// can be left out and SUPABASE_SERVICE_ROLE_KEY is used.
const us4Base = () => String(process.env.FI_US4_SUPABASE_URL || '').trim().replace(/\/+$/, '');
async function us4Login({ accessToken }) {
  const base = us4Base();
  if (!base) fail(404, 'US4 sign-in is not turned on (set FI_US4_SUPABASE_URL on the backend)');
  const key = process.env.FI_US4_SERVICE_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY || fail(500, 'FI_US4_SERVICE_KEY is not set on the backend');
  if (!accessToken) fail(400, 'Missing US4 session');
  const who = await fetch(`${base}/auth/v1/user`, { headers: { apikey: key, authorization: `Bearer ${accessToken}` } }).catch(() => null);
  if (!who) fail(502, 'Could not reach the US4 database');
  if (!who.ok) fail(401, 'Your US4 sign-in has expired. Sign in to US4 Site Admin again.');
  const user = await who.json();
  const pr = await fetch(`${base}/rest/v1/profiles?id=eq.${encodeURIComponent(user.id)}&select=is_super_admin,full_name,email`,
    { headers: { apikey: key, authorization: `Bearer ${key}` } }).catch(() => null);
  if (!pr || !pr.ok) fail(502, 'Could not read your US4 profile');
  const [prof] = await pr.json();
  if (!prof?.is_super_admin) fail(403, 'Only US4 super admins can manage Fun Intended');
  const admin = { id: `us4:${user.id}`, name: prof.full_name || prof.email || user.email, email: prof.email || user.email, via: 'us4' };
  return { token: sign({ role: 'platform', userId: admin.id, name: admin.name, email: admin.email, via: 'us4' }), user: admin, role: 'platform' };
}

// ---------- /api/platform/... ----------
async function platformRoutes({ parts, method, body, session }) {
  const [, section, id] = parts;
  const p = await loadPlatform();
  const save = async (what) => { audit(p, actor(session), what, section); await setDoc('platform', p); };

  if (section === 'overview') {
    const clients = [];
    for (const entry of p.clients) {
      const doc = await getDoc(`client/${entry.id}`);
      if (!doc) continue;
      clients.push({ ...entry, users: doc.users.length, posts: doc.posts.length, orders: doc.orders.length,
        pointsAwarded: doc.posts.reduce((s, x) => s + (x.points || 0), 0) });
    }
    return { clients, catalogs: Object.fromEntries(CATALOGS.map((k) => [k, p.catalogs[k].length])), admins: p.admins.length, audit: p.audit.slice(0, 20), hosting: await hostingInfo() };
  }
  if (section === 'subs') return subsRoutes({ method, body }, parts.slice(2), { ...subsHelpers(actor(session)), autoHosting: (await hostingInfo()).autoProvisioning }); // trials and subscriptions
  if (section === 'train') return trainPlatformRoutes({ method, body, p, getDoc, savePlatform: save }, parts.slice(2)); // The Fun Train library
  if (section === 'releases') return releaseRoutes(p, { method, body, session, id });
  if (section === 'features') {
    if (method === 'GET') return { modules: MODULES, subFeatures: SUB_FEATURES };
  }
  if (section === 'pages') {
    if (method === 'GET') return p.pages;
    if (method === 'PUT') { p.pages = { ...p.pages, ...body }; await save('update pages'); return p.pages; }
  }
  if (section === 'admins') {
    if (method === 'GET') return p.admins.map(strip);
    if (method === 'POST') {
      if (!body.email || !body.password) fail(400, 'Email and password are required');
      if (p.admins.some((x) => x.email === body.email.toLowerCase())) fail(409, 'That email is already an admin');
      const u = { id: uid('adm-'), name: body.name || body.email, email: body.email.toLowerCase(), passwordHash: hashPassword(body.password), createdAt: now() };
      p.admins.push(u); await save('add admin'); return strip(u);
    }
    if (method === 'PUT' && id) {
      const u = p.admins.find((x) => x.id === id) || fail(404, 'Admin not found');
      if (body.name) u.name = body.name;
      if (body.email) u.email = body.email.toLowerCase();
      if (body.password) u.passwordHash = hashPassword(body.password);
      await save('update admin'); return strip(u);
    }
    if (method === 'DELETE' && id) {
      if (p.admins.length <= 1) fail(400, 'You cannot remove the last admin');
      p.admins = p.admins.filter((x) => x.id !== id); await save('remove admin'); return { ok: true };
    }
  }
  if (CATALOGS.includes(section)) {
    const list = p.catalogs[section];
    if (method === 'GET') return list;
    if (method === 'POST') { const item = { id: uid(section[0] + '-'), ...body }; list.push(item); await save(`add ${section}`); return item; }
    if (method === 'PUT' && id) { const i = list.findIndex((x) => x.id === id); if (i < 0) fail(404, 'Not found'); list[i] = { ...list[i], ...body, id }; await save(`update ${section}`); return list[i]; }
    if (method === 'DELETE' && id) { p.catalogs[section] = list.filter((x) => x.id !== id); await save(`delete ${section}`); return { ok: true }; }
  }
  fail(404, 'Unknown platform endpoint');
}

// Provision a new client: client record + first admin + the two sites.
async function createClient(p, body, who) {
  const name = String(body.name || '').trim() || fail(400, 'Client name is required');
  const cid = slugify(body.id || name);
  if (!cid) fail(400, 'Client id is required');
  if (p.clients.some((x) => x.id === cid)) fail(409, `A client with id "${cid}" already exists`);
  const std = defaultSites(cid);
  // e.g. id "demo1" would get the address the original demo client already uses
  const taken = p.clients.find((x) => [x.sites?.adminUrl, x.sites?.employeeUrl].some((u) => u && [std.adminUrl, std.employeeUrl].includes(u)));
  if (taken) fail(409, `The address for "${cid}" is already used by ${taken.name}. Pick another id.`);
  const doc = newClientDoc({ id: cid, name, plan: body.plan || 'standard', features: body.features, branding: body.branding,
    sites: { adminUrl: body.adminUrl || std.adminUrl, employeeUrl: body.employeeUrl || std.employeeUrl } });
  const password = body.adminPassword || tempPassword();
  const adminEmail = String(body.adminEmail || `admin@${cid}.client`).toLowerCase();
  doc.users.push({ id: uid('u-'), name: body.adminName || 'Client Admin', email: adminEmail, role: 'client_admin', title: 'Administrator', department: '', points: 0, passwordHash: hashPassword(password), tempPassword: true, active: true, createdAt: now() });
  if (body.seedDemo) demoData(doc, hashPassword(password));
  const latest = (await listReleases())[0];
  if (latest) doc.client.versions = { admin: latest.id, employee: latest.id }; // new clients start on the latest release
  await saveClient(doc);
  p.clients.push(indexEntry(doc.client));
  audit(p, who, 'provision client', cid);
  await setDoc('platform', p);
  statusCache.at = 0;
  // New clients get their two sites on the VPS automatically (unless turned off in the form).
  let hosting = null;
  siteCache.at = 0; // so the check below finds the new addresses
  if (body.autoHosting !== false) {
    const r = await provisionHosting(doc.client).catch((e) => ({ hosting: { state: 'error', message: e.message } }));
    hosting = r.hosting;
    if (r.sites) {
      doc.client.sites = { ...doc.client.sites, ...r.sites };
      doc.client.hosting = { provider: 'vps', requestedAt: hosting?.requestedAt || now() };
      await saveClient(doc);
      Object.assign(p.clients.find((x) => x.id === cid), indexEntry(doc.client));
      await setDoc('platform', p);
      siteCache.at = 0;
    }
  }
  return { client: doc.client, credentials: { email: adminEmail, password }, sites: siteInfo(doc.client), hosting };
}

// What subscriptions.mjs needs from here.
function subsHelpers(who) {
  const edit = async (id, change, what) => {
    const p = await loadPlatform(), doc = await loadClient(id);
    change(doc.client);
    await saveClient(doc);
    Object.assign(p.clients.find((x) => x.id === id), indexEntry(doc.client));
    audit(p, who, what, id);
    await setDoc('platform', p);
    siteCache.at = 0; statusCache.at = 0;
  };
  return {
    who,
    createClient: async (body) => createClient(await loadPlatform(), body, who),
    setClientStatus: (id, status) => edit(id, (c) => { c.status = status; }, status === 'active' ? 'turn client on' : 'pause client'),
    setClientPlan: (id, plan) => (plan ? edit(id, (c) => { c.plan = plan; }, 'change plan') : null),
    loadClients: async () => (await Promise.all((await loadPlatform()).clients.map((c) => getDoc(`client/${c.id}`)))).filter(Boolean),
    // A fresh "choose your password" link for the client's admin. Their current password keeps working until they use it.
    inviteAdmin: async (id) => {
      const doc = await loadClient(id);
      const u = doc.users.find((x) => x.role === 'client_admin' && x.active !== false) || fail(400, 'This client has no admin');
      const token = newInvite(u);
      await saveClient(doc);
      return { name: u.name, email: u.email, url: inviteUrl(doc, token) };
    },
  };
}
// Hourly on the VPS (vps/server.mjs): end trials that ran out and send reminder emails.
export const sweepSubscriptions = () => sweep(subsHelpers('system'));

const PAUSED = 'This site is paused right now. Please contact Fun Intended to turn it back on.';
let statusCache = { at: 0, on: new Set() };
async function clientOn(id) {
  if (Date.now() - statusCache.at > 10000) statusCache = { at: Date.now(), on: new Set((await loadPlatform()).clients.filter((c) => c.status === 'active').map((c) => c.id)) };
  return statusCache.on.has(id);
}

// ---------- /api/clients/... (platform admins provisioning clients) ----------
async function clientRoutes({ parts, method, body, session }) {
  const [, id, sub, subId] = parts;
  const p = await loadPlatform();

  if (!id && method === 'GET') return p.clients;

  if (!id && method === 'POST') return createClient(p, body, actor(session));

  const doc = await loadClient(id);

  if (!sub) {
    if (method === 'GET') return { ...doc.client, counts: Object.fromEntries(CLIENT_COLLECTIONS.map((k) => [k, (doc[k] || []).length])), siteInfo: siteInfo(doc.client), hostingStatus: await hostingStatus(doc.client).catch(() => null) };
    if (method === 'PUT') {
      const wasStatus = doc.client.status;
      const allowed = ['name', 'plan', 'status', 'features', 'branding', 'sites', 'pageOverrides', 'hidden', 'recognition'];
      for (const k of [...allowed, 'adminLimit', 'marketplaceUrl', 'rewards']) if (k in body) doc.client[k] = body[k] && typeof body[k] === 'object' && !Array.isArray(body[k]) ? { ...doc.client[k], ...body[k] } : body[k];
      if (body.adminLimit != null) doc.client.adminLimit = Math.max(1, Math.round(Number(body.adminLimit) || 1));
      // The bank balance only changes through the ledger; FunIntended can set the monthly purchase amount.
      if (body.bank && 'monthlyPoints' in body.bank) doc.client.bank.monthlyPoints = Math.max(0, Math.round(Number(body.bank.monthlyPoints) || 0));
      await saveClient(doc);
      Object.assign(p.clients.find((x) => x.id === id), indexEntry(doc.client));
      audit(p, actor(session), 'update client', id);
      await setDoc('platform', p);
      siteCache.at = 0; statusCache.at = 0;
      if (doc.client.status !== wasStatus) await clientStatusChanged(id, doc.client.status, actor(session));
      return doc.client;
    }
    if (method === 'DELETE') {
      await canDeleteClient(id);
      await deleteDoc(`client/${id}`);
      p.clients = p.clients.filter((x) => x.id !== id);
      audit(p, actor(session), 'delete client', id);
      await setDoc('platform', p);
      siteCache.at = 0; statusCache.at = 0;
      await clientDeleted(id, doc.client.name, actor(session));
      return { ok: true };
    }
  }
  if (sub === 'hosting' && method === 'POST') {
    // Give the client its standard addresses if it has none, and check that both open.
    const r = await provisionHosting(doc.client);
    doc.client.sites = { ...doc.client.sites, ...r.sites };
    doc.client.hosting = { provider: 'vps', requestedAt: r.hosting?.requestedAt || now() };
    await saveClient(doc);
    Object.assign(p.clients.find((x) => x.id === id), indexEntry(doc.client));
    audit(p, actor(session), 'set up hosting', id);
    await setDoc('platform', p);
    siteCache.at = 0;
    return r;
  }
  if (sub === 'hosting' && method === 'GET') return hostingStatus(doc.client);
  if (sub === 'users') return userRoutes(doc, method, subId, body, true, null);
  fail(404, 'Unknown client endpoint');
}

// Where a client's two sites live and what they are configured with.
function siteInfo(cl) {
  const api = apiBase();
  return {
    admin: { url: cl.sites.adminUrl, app: 'client-admin', config: { apiBase: api, clientId: cl.id } },
    employee: { url: cl.sites.employeeUrl, app: 'client-employee', config: { apiBase: api, clientId: cl.id } },
  };
}

// ---------- releases + site-by-site rollout (/api/platform/releases/...) ----------
const KINDS = { admin: 'client-admin', employee: 'client-employee' };
const KIND_NAME = { admin: 'Management', employee: 'Employee' };
const siteKey = (s) => `${s.clientId}:${s.kind}`;

// Make sure every client site is pinned to a release. Sites without one (older clients, or the first
// time releases exist) are pinned to the newest release that was already known, so a freshly deployed
// version never reaches a site until it is rolled out.
async function syncReleases(p) {
  const releases = await listReleases();
  if (!releases.length) return releases;
  const known = new Set(p.knownReleases || []);
  const baseline = releases.find((r) => known.has(r.id)) || releases[releases.length - 1];
  let changed = false;
  for (const entry of p.clients) {
    const v = entry.versions || {};
    if (v.admin && v.employee) continue;
    const doc = await getDoc(`client/${entry.id}`);
    if (!doc) continue;
    doc.client.versions = { admin: v.admin || baseline.id, employee: v.employee || baseline.id };
    await setDoc(`client/${entry.id}`, doc);
    entry.versions = doc.client.versions;
    changed = true;
  }
  const ids = releases.map((r) => r.id);
  if (ids.some((id) => !known.has(id))) {
    for (const r of releases.filter((x) => !known.has(x.id))) relLog(p, 'system', `Release ${r.id} available`, r.notes || '');
    p.knownReleases = ids; changed = true;
  }
  if (changed) await setDoc('platform', p);
  return releases;
}
function relLog(p, who, action, detail = '') {
  p.releaseLog = [{ at: now(), who, action, detail }, ...(p.releaseLog || [])].slice(0, 200);
}
function allSites(p) {
  const rank = (c) => (c.plan === 'demo' ? 0 : c.plan === 'beta' ? 1 : 2); // demo first, then beta, then everyone else
  return [...p.clients].sort((a, b) => rank(a) - rank(b) || String(a.createdAt).localeCompare(String(b.createdAt)))
    .flatMap((c) => ['admin', 'employee'].map((kind) => ({ clientId: c.id, clientName: c.name, plan: c.plan, status: c.status, kind,
      url: kind === 'admin' ? c.sites?.adminUrl : c.sites?.employeeUrl, version: c.versions?.[kind] || null })));
}
async function setSiteVersion(p, clientId, kind, version) {
  const doc = await loadClient(clientId);
  const from = doc.client.versions?.[kind] || null;
  doc.client.versions = { ...(doc.client.versions || {}), [kind]: version };
  await saveClient(doc);
  Object.assign(p.clients.find((x) => x.id === clientId), indexEntry(doc.client));
  await setDoc('platform', p); // the site is served from the saved list, so save before anyone checks it
  siteCache.at = 0;
  return { from, url: kind === 'admin' ? doc.client.sites.adminUrl : doc.client.sites.employeeUrl };
}
// After switching a site: does it answer, with the new version? 'ok' | 'unreachable' (could not check) | 'failed: …'
async function checkSite(url, version) {
  if (!url) return 'unreachable';
  try {
    const r = await fetch(`${url.replace(/\/$/, '')}/config.js?check=${Date.now()}`, { signal: AbortSignal.timeout(8000) });
    if (r.status >= 500) return `failed: HTTP ${r.status}`;
    const text = await r.text();
    return text.includes(`"version":"${version}"`) ? 'ok' : 'failed: the site is not serving the new version';
  } catch { return 'unreachable'; }
}

async function releaseRoutes(p, { method, body, session, id: action }) {
  const releases = await syncReleases(p);
  const who = actor(session);
  const state = () => ({ backendVersion: VERSION, releases, latest: releases[0]?.id || null, sites: allSites(p), rollout: p.rollout || null, log: (p.releaseLog || []).slice(0, 30) });
  if (method === 'GET') return state();
  if (method !== 'POST') fail(405, 'Method not allowed');
  const ro = p.rollout;

  if (action === 'rollout') {
    // Plan a rollout of one release to every site that is not on it yet, one site at a time.
    const target = body.version || releases[0]?.id;
    if (!releases.some((r) => r.id === target)) fail(400, `Release ${target} is not on the server`);
    if (ro && ['running', 'paused'].includes(ro.status)) fail(409, `A rollout of ${ro.target} is already in progress. Cancel it first.`);
    const queue = allSites(p).filter((s) => s.version !== target && s.status !== 'archived').map(({ clientId, kind }) => ({ clientId, kind }));
    p.rollout = { target, status: queue.length ? 'running' : 'done', startedAt: now(), startedBy: who, queue, done: [] };
    relLog(p, who, `Rollout of ${target} started`, `${queue.length} site(s), one at a time`);
  } else if (action === 'next') {
    // Move the next site in the queue to the target release, check it, and roll it back if the check fails.
    if (!ro || ro.status !== 'running') fail(409, 'No rollout is running');
    const site = ro.queue.shift();
    if (!site) { ro.status = 'done'; relLog(p, who, `Rollout of ${ro.target} finished`); }
    else {
      const app = KINDS[site.kind];
      if (!(await releaseAppDir(ro.target, app))) fail(500, `Release ${ro.target} is missing on the server`);
      const { from, url } = await setSiteVersion(p, site.clientId, site.kind, ro.target);
      const check = await checkSite(url, ro.target);
      const step = { ...site, from, to: ro.target, at: now(), check };
      if (check.startsWith('failed')) {
        if (from) await setSiteVersion(p, site.clientId, site.kind, from);
        step.rolledBack = true; ro.status = 'paused'; ro.queue.unshift(site);
        relLog(p, who, `${site.clientId} ${KIND_NAME[site.kind]} site: update to ${ro.target} failed, rolled back to ${from}`, check);
      } else {
        relLog(p, who, `${site.clientId} ${KIND_NAME[site.kind]} site → ${ro.target}`, check === 'ok' ? 'checked OK' : 'switched (site could not be reached from the backend to double-check)');
      }
      ro.done.push(step);
      if (!ro.queue.length && ro.status === 'running') { ro.status = 'done'; relLog(p, who, `Rollout of ${ro.target} finished`); }
    }
  } else if (action === 'pause' || action === 'resume' || action === 'cancel') {
    if (!ro || !['running', 'paused'].includes(ro.status)) fail(409, 'No rollout in progress');
    ro.status = { pause: 'paused', resume: 'running', cancel: 'cancelled' }[action];
    relLog(p, who, `Rollout of ${ro.target} ${ro.status}`, action === 'cancel' ? 'Sites already updated stay on the new release; roll them back individually if needed.' : '');
  } else if (action === 'site') {
    // Put one site on a given release (also used to roll a site back).
    const { clientId, kind, version } = body;
    if (!KINDS[kind]) fail(400, 'kind must be admin or employee');
    if (!(await releaseAppDir(version, KINDS[kind]))) fail(400, `Release ${version} is not on the server`);
    const { from } = await setSiteVersion(p, clientId, kind, version);
    if (ro?.queue) ro.queue = ro.queue.filter((s) => siteKey(s) !== siteKey({ clientId, kind }));
    relLog(p, who, `${clientId} ${KIND_NAME[kind]} site: ${from || 'none'} → ${version}`, 'set by hand');
  } else fail(404, 'Unknown releases action');
  await setDoc('platform', p);
  return state();
}

const ROLES = ['employee', 'manager', 'client_admin'];
const adminCount = (doc, exceptId) => doc.users.filter((u) => u.role === 'client_admin' && u.id !== exceptId).length;
// Each client has a limited number of admins (1 unless FunIntended raises client.adminLimit).
function checkRole(doc, role, userId, byPlatform) {
  if (!ROLES.includes(role)) fail(400, 'Role must be employee, manager or admin');
  if (role === 'client_admin' && adminCount(doc, userId) >= (doc.client.adminLimit || 1) && !byPlatform) {
    const n = doc.client.adminLimit || 1;
    fail(400, `Your company can have ${n} admin${n === 1 ? '' : 's'}. Make this person a manager instead, or ask FunIntended to raise the limit.`);
  }
}
const isDate = (d) => /^\d{4}-\d{2}-\d{2}$/.test(String(d || ''));
function cleanAddress(a) {
  if (!a || typeof a !== 'object') return undefined;
  const out = {};
  for (const k of ['line1', 'line2', 'city', 'state', 'zip', 'country']) out[k] = String(a[k] || '').trim().slice(0, 120);
  return out;
}

// actorId: who is doing it (a client user id, or null for a FunIntended platform admin).
async function userRoutes(doc, method, id, body, canManage, actorId = null) {
  const byPlatform = !actorId;
  if (method === 'GET' && !id) return doc.users.map(strip);
  need(canManage, 'Only your company admin can change employees');
  if (method === 'POST' && !id) {
    const email = String(body.email || '').trim().toLowerCase();
    const name = String(body.name || '').trim();
    const missing = [!name && 'name', !email && 'email', !isDate(body.hireDate) && 'hire date', !isDate(body.birthday) && 'birthdate'].filter(Boolean);
    if (missing.length) fail(400, `Please fill in: ${missing.join(', ')}`);
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) fail(400, 'That email address does not look right');
    if (doc.users.some((x) => x.email === email)) fail(409, 'A user with that email already exists');
    const role = body.role || 'employee';
    checkRole(doc, role, null, byPlatform);
    const u = { id: uid('u-'), name, email, role, title: body.title || '', department: body.department || '',
      birthday: body.birthday, hireDate: body.hireDate, points: 0, allowance: 0, address: cleanAddress(body.address) || {},
      passwordHash: null, active: true, createdAt: now(), addedBy: actorId };
    // FunIntended platform admins may still set a starting password; client admins never do (the employee picks it).
    if (byPlatform && body.password) u.passwordHash = hashPassword(body.password);
    const token = u.passwordHash ? null : newInvite(u);
    doc.users.push(u); await saveClient(doc);
    const invite = token ? await sendInvite(doc, u, token) : null;
    return { user: strip(u), invite };
  }
  const u = doc.users.find((x) => x.id === id) || fail(404, 'User not found');
  if (method === 'POST' && body.action === 'invite') {
    // (Re)send the welcome email, e.g. it went to spam or the link expired. Also works as a password reset.
    const token = newInvite(u); await saveClient(doc);
    return { invite: await sendInvite(doc, u, token, !!u.passwordHash) };
  }
  if (method === 'POST' && body.action === 'allocate') {
    // Give a manager more points to hand out, from the company bank.
    allocate(doc, actorId, u.id, body.points); await saveClient(doc);
    return strip(u);
  }
  if (method === 'PUT') {
    if ('role' in body && body.role !== u.role) {
      if (u.id === actorId) fail(400, "You can't change your own role");
      checkRole(doc, body.role, u.id, byPlatform);
    }
    if ('active' in body && !body.active && u.id === actorId) fail(400, "You can't switch yourself off");
    if ('email' in body) {
      const email = String(body.email || '').trim().toLowerCase();
      if (!email) fail(400, 'Email is required');
      if (doc.users.some((x) => x.email === email && x.id !== u.id)) fail(409, 'A user with that email already exists');
      body.email = email;
    }
    for (const k of ['name', 'birthday', 'hireDate']) if (k in body && !String(body[k] || '').trim()) fail(400, `${k === 'hireDate' ? 'Hire date' : k === 'birthday' ? 'Birthdate' : 'Name'} is required`);
    // Points are never edited directly: they only change through awards, spending and the ledger.
    for (const k of ['name', 'email', 'role', 'title', 'department', 'birthday', 'hireDate', 'active']) if (k in body) u[k] = k === 'active' ? !!body[k] : body[k];
    if ('address' in body) u.address = cleanAddress(body.address);
    if (byPlatform && body.password) u.passwordHash = hashPassword(body.password);
    if ('active' in body) u[body.active ? 'reactivatedAt' : 'deactivatedAt'] = now();
    await saveClient(doc); return strip(u);
  }
  if (method === 'DELETE') {
    // Two safety steps: the person must be switched off first, and the screen asks for confirmation.
    if (u.active !== false) fail(400, `Switch ${u.name} off before deleting them.`);
    if (u.id === actorId) fail(400, "You can't delete yourself");
    if (u.role === 'client_admin' && adminCount(doc, u.id) === 0) fail(400, 'This is the only admin. Make someone else admin first.');
    const returned = returnToBank(doc, u);
    doc.users = doc.users.filter((x) => x.id !== id);
    (doc.removedUsers ||= []).push({ id: u.id, name: u.name, email: u.email, removedAt: now(), removedBy: actorId, pointsReturned: returned });
    await saveClient(doc); return { ok: true, pointsReturned: returned };
  }
  fail(405, 'Method not allowed');
}

// ---------- /api/c/:clientId/... ----------
async function clientDataRoutes(ctx, cid, col, id) {
  const { method, body, session } = ctx;
  const p = await loadPlatform();
  const doc = await loadClient(cid);
  const me = doc.users.find((x) => x.id === session.userId);
  const admin = isClientAdmin(session, cid);
  const manager = isManager(session, cid);
  const hubResult = await hubRoutes(ctx, doc, cid, col, id, ctx.parts[4]); // employee hub + Fun Rewards feed (hub.mjs)
  if (hubResult !== undefined) return hubResult;

  // The Fun Train (train.mjs)
  if (col === 'train') return trainRoutes({ method, body, url: ctx.url, session, p, doc, me, admin, manager, save: () => saveClient(doc) }, ctx.parts.slice(3));

  // Everything the employee site needs in one call.
  if (col === 'bootstrap') {
    const { bank, addonRequests, ...clientPublic } = doc.client;
    return {
      client: manager ? doc.client : clientPublic, pages: pagesFor(p, doc), me: me && { ...strip(me), addressOnFile: addressOnFile(me) },
      // Admins see everyone (including people switched off); everyone else sees active people without home addresses.
      users: admin ? doc.users.map(strip) : doc.users.filter((u) => u.active !== false).map((u) => (u.id === me?.id ? strip(u) : publicUser(u))),
      ledger: admin ? doc.ledger : doc.ledger.filter((e) => e.userId === me?.id && e.account !== 'bank'),
      lowBank: LOW_BANK, storeReturn: STORE_RETURN, mailEnabled: mailConfigured(),
      catalogs: Object.fromEntries(CATALOGS.map((k) => [k, k === 'courses' ? catalogFor(p, doc, k).map(courseSummary) : catalogFor(p, doc, k)])),
      posts: doc.posts.slice().sort((x, y) => y.createdAt.localeCompare(x.createdAt)).slice(0, 50),
      orders: manager ? doc.orders : doc.orders.filter((o) => o.userId === me?.id),
      assignments: manager ? doc.assignments : doc.assignments.filter((x) => x.userId === me?.id),
      mentorships: doc.mentorships, sessions: doc.sessions, results: doc.results, events: doc.events,
    };
  }
  if (col === 'catalog') {
    // Full catalogs including hidden items, for the client admin's on/off switches.
    need(manager);
    return Object.fromEntries(CATALOGS.map((k) => { const all = [...p.catalogs[k], ...(doc[k] || []).map((x) => ({ ...x, custom: true }))]; return [k, k === 'courses' ? all.map(courseSummary) : all]; }));
  }
  if (col === 'settings' && method === 'PUT') {
    need(admin, 'Only client admins can change settings');
    for (const k of ['branding', 'recognition', 'pageOverrides', 'hidden']) if (k in body) doc.client[k] = { ...doc.client[k], ...body[k] };
    if (body.rewards) {
      const r = doc.client.rewards;
      for (const k of ['training', 'game', 'gameMinScore', 'mentorship']) if (k in body.rewards) r[k] = Math.max(0, Math.round(Number(body.rewards[k]) || 0));
      if ('announce' in body.rewards) r.announce = !!body.rewards.announce;
    }
    if (body.bank && 'monthlyPoints' in body.bank) doc.client.bank.monthlyPoints = Math.max(0, Math.round(Number(body.bank.monthlyPoints) || 0));
    if ('marketplaceUrl' in body) {
      const u = String(body.marketplaceUrl || '').trim();
      if (u && !/^https:\/\//.test(u)) fail(400, 'The marketplace link must start with https://');
      doc.client.marketplaceUrl = u;
    }
    // Feature switches, the admin limit and billing are owned by the FunIntended backend, not the client.
    await saveClient(doc); return doc.client;
  }
  if (col === 'users') return userRoutes(doc, method, id, body, admin, me?.id);

  // ----- your own profile: photo, home address, password -----
  if (col === 'me' && method === 'PUT') {
    need(me, 'Not signed in');
    if ('photoUrl' in body) {
      const ph = String(body.photoUrl || '');
      if (ph && !/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(ph)) fail(400, 'Upload a JPEG, PNG or WebP picture');
      if (ph.length > 400000) fail(400, 'That picture is too large. Try a smaller one.');
      me.photoUrl = ph;
    }
    if ('address' in body) me.address = cleanAddress(body.address);
    if (body.newPassword) {
      if (String(body.newPassword).length < 8) fail(400, 'Choose a password with at least 8 characters');
      if (!checkPassword(body.currentPassword || '', me.passwordHash)) fail(400, 'Your current password is not right');
      me.passwordHash = hashPassword(body.newPassword);
    }
    for (const k of ['phone', 'pronouns', 'bio']) if (k in body) me[k] = String(body[k] || '').slice(0, k === 'bio' ? 500 : 60);
    await saveClient(doc); return { ...strip(me), addressOnFile: addressOnFile(me) };
  }

  // ----- points: ledger, company bank, buying more points -----
  if (col === 'ledger' && method === 'GET') {
    const q = ctx.url.searchParams;
    let list = admin ? doc.ledger : doc.ledger.filter((e) => e.userId === me?.id && e.account !== 'bank');
    if (q.get('userId')) list = list.filter((e) => e.userId === q.get('userId'));
    if (q.get('from')) list = list.filter((e) => e.at.slice(0, 10) >= q.get('from'));
    if (q.get('to')) list = list.filter((e) => e.at.slice(0, 10) <= q.get('to'));
    return list;
  }
  if (col === 'bank' && method === 'GET') { need(manager); return doc.client.bank; }
  if (col === 'bank' && id === 'purchase' && method === 'POST') {
    // NOTE: no card is charged yet. Payment processing is not connected; this records the purchase for billing.
    need(admin, 'Only your company admin can buy points');
    const n = Math.round(Number(body.points) || 0);
    if (n < 100 || n > 1000000) fail(400, 'Buy between 100 and 1,000,000 points');
    bankMove(doc, n, { kind: 'purchase', userId: me?.id, note: `${me?.name || 'FunIntended'} bought ${n.toLocaleString()} points (card on file)` });
    (doc.client.purchases ||= []).push({ at: now(), points: n, by: me?.id || 'platform', status: 'to-bill' });
    audit(p, me?.email || actor(session), 'points purchase', `${cid}: ${n}`); await setDoc('platform', p);
    await saveClient(doc); return doc.client.bank;
  }
  if (col === 'addons' && method === 'POST') {
    // A client asks to add a module they don't have yet (Fun & Games, The Fun Train, FunFluence).
    need(admin, 'Ask your company admin to add services');
    const mod = MODULES.find((m) => m.id === body.module) || fail(400, 'Unknown service');
    (doc.client.addonRequests ||= []).push({ module: mod.id, at: now(), by: me?.id, note: String(body.note || '').slice(0, 500) });
    audit(p, me?.email || actor(session), 'add-on requested', `${cid}: ${mod.name}`); await setDoc('platform', p);
    if (mailConfigured() && process.env.FI_ADMIN_EMAIL) await sendMail({ to: process.env.FI_ADMIN_EMAIL, subject: `${doc.client.name} wants ${mod.name}`, text: `${me?.name} (${me?.email}) asked to add ${mod.name} for ${doc.client.name}.\n\n${body.note || ''}` });
    await saveClient(doc); return { ok: true, requests: doc.client.addonRequests };
  }

  // ----- employee actions -----
  if (col === 'recognize' && method === 'POST') {
    const to = doc.users.find((x) => x.id === body.toUserId) || fail(400, 'Choose who to recognize');
    if (to.id === me?.id) fail(400, "You can't recognize yourself");
    // Employees give shout-outs; managers and admins can add points (from their points to give / the company bank).
    const max = doc.client.recognition.maxPerRecognition || 250;
    const want = manager ? Math.max(0, Math.round(Number(body.points || 0))) : 0;
    if (want > max) fail(400, `The most you can give in one recognition is ${max} points`);
    const post = { id: uid('p-'), type: 'recognition', authorId: me?.id, toUserId: to.id, value: body.value || '', points: 0, text: String(body.text || '').slice(0, 1000), likes: [], comments: [], createdAt: now() };
    post.points = awardPoints(doc, { fromUserId: me?.id, toUserId: to.id, points: want, kind: 'recognition', ref: post.id, note: `Recognized by ${me?.name || 'FunIntended'}${post.value ? ` · ${post.value}` : ''}` });
    doc.posts.push(post); await saveClient(doc); return post;
  }
  if (col === 'posts' && method === 'POST' && !id) {
    const post = { id: uid('p-'), type: 'post', authorId: me?.id, text: String(body.text || '').slice(0, 1000), gif: body.gif || '', tags: body.tags || [], likes: [], comments: [], createdAt: now() };
    if (!post.text && !post.gif) fail(400, 'Write something first');
    doc.posts.push(post); await saveClient(doc); return post;
  }
  if (col === 'posts' && id && method === 'POST') {
    const post = doc.posts.find((x) => x.id === id) || fail(404, 'Post not found');
    if (body.action === 'like') {
      post.likes = post.likes.includes(me.id) ? post.likes.filter((x) => x !== me.id) : [...post.likes, me.id];
    } else if (body.action === 'comment') {
      post.comments.push({ userId: me.id, text: String(body.text || '').slice(0, 500), createdAt: now() });
    } else if (body.action === 'add-points') {
      // Managers and admins can add points to an earlier recognition.
      need(manager, 'Only managers and admins can add points');
      const target = post.toUserId || post.authorId;
      const pts = awardPoints(doc, { fromUserId: me?.id, toUserId: target, points: body.points, kind: 'recognition', ref: post.id, note: `Extra points from ${me?.name || 'FunIntended'} on an earlier post` });
      post.points = (post.points || 0) + pts;
      (post.boosts ||= []).push({ by: me?.id, points: pts, at: now() });
    }
    await saveClient(doc); return post;
  }
  if (col === 'redeem' && method === 'POST') {
    if (!doc.client.features.rewardsShop) fail(403, 'The rewards shop is turned off');
    const reward = catalogFor(p, doc, 'rewards').find((x) => x.id === body.rewardId) || fail(404, 'Item not found');
    // We need somewhere to ship it before anyone can order.
    if (!addressOnFile(me)) fail(400, 'ADDRESS_REQUIRED: Add your home address to your profile so we know where to ship your items.');
    const order = { id: uid('o-'), userId: me.id, rewardId: reward.id, name: reward.name, cost: reward.cost, status: 'Processing', shipTo: me.address, createdAt: now() };
    spendInStore(doc, me, reward.cost, reward.name, order.id);
    doc.orders.push(order); await saveClient(doc); return { order, points: me.points };
  }
  if (col === 'play' && method === 'POST') {
    const game = catalogFor(p, doc, 'games').find((x) => x.id === body.gameId) || fail(404, 'Game not found');
    const score = Math.max(0, Math.round(Number(body.score || 0)));
    // Completion reward: client.rewards.game points for reaching the minimum score, once per game per day.
    const rw = doc.client.rewards;
    const today = now().slice(0, 10);
    const already = doc.results.some((x) => x.userId === me.id && x.gameId === game.id && x.points > 0 && x.createdAt.slice(0, 10) === today);
    const r = { id: uid('r-'), userId: me.id, gameId: game.id, score, points: 0, label: body.label || '', createdAt: now() };
    if (!already && score >= (rw.gameMinScore || 0)) r.points = payReward(doc, me.id, game.rewardPoints ?? rw.game, 'game', `Scored ${score} in ${game.name}`, r.id);
    if (r.points) announce(doc, me, `scored ${score.toLocaleString()} in ${game.name} and earned ${r.points} points! 🎮`, r.points, 'game');
    doc.results.push(r); await saveClient(doc); return { result: r, points: me.points };
  }
  if (col === 'assignments' && id && method === 'PATCH') {
    const a = doc.assignments.find((x) => x.id === id) || fail(404, 'Assignment not found');
    need(manager || a.userId === me?.id);
    a.progress = Math.max(0, Math.min(100, Number(body.progress ?? a.progress)));
    a.status = a.progress >= 100 ? 'completed' : a.progress > 0 ? 'in_progress' : a.status;
    if (a.status === 'completed' && !a.completedAt) {
      a.completedAt = now().slice(0, 10);
      // Completion reward, once per assignment.
      const c = catalogFor(p, doc, 'courses').find((x) => x.id === a.courseId) || { name: 'a training' };
      const who = doc.users.find((u) => u.id === a.userId);
      if (who && !a.rewardPaid && !a.pointsAwarded) {
        a.rewardPaid = payReward(doc, who.id, a.rewardPoints ?? c.rewardPoints ?? doc.client.rewards.training, 'training', `Completed ${c.name}`, a.id);
        announce(doc, who, `completed ${c.name}${a.rewardPaid ? ` and earned ${a.rewardPaid} points` : ''}! 🎓`, a.rewardPaid, 'training');
      }
    }
    await saveClient(doc); return a;
  }
  if (col === 'mentorships' && id && method === 'PATCH') {
    const m = doc.mentorships.find((x) => x.id === id) || fail(404, 'Mentorship not found');
    need(manager || m.menteeId === me?.id || m.mentorId === me?.id);
    if (body.note) m.notes.push({ userId: me.id, text: String(body.note).slice(0, 1000), createdAt: now() });
    await saveClient(doc); return m;
  }
  if (col === 'sessions' && id && method === 'PATCH') {
    const s = doc.sessions.find((x) => x.id === id) || fail(404, 'Session not found');
    const m = s.mentorshipId && doc.mentorships.find((x) => x.id === s.mentorshipId);
    if (body.status && !manager && !(m && [m.mentorId, m.menteeId].includes(me?.id))) fail(403, 'Only the mentor, mentee or a manager can change this session');
    if (body.status === 'completed' && s.status !== 'completed' && m && !s.rewardPaid) {
      // Mentorship reward: both people in a 1:1 session earn client.rewards.mentorship points.
      s.rewardPaid = 0;
      for (const uidv of [m.mentorId, m.menteeId]) {
        const who = doc.users.find((u) => u.id === uidv);
        const pts = who ? payReward(doc, who.id, doc.client.rewards.mentorship, 'mentorship', `Mentorship session: ${s.title}`, s.id) : 0;
        s.rewardPaid += pts;
        if (pts) announce(doc, who, `completed a mentorship session and earned ${pts} points! 🤝`, pts, 'mentorship');
      }
    }
    if (body.status) s.status = body.status;
    if (body.date) s.date = body.date;
    if (body.time) s.time = body.time;
    if (body.join && s.group) s.attendeeIds = [...new Set([...(s.attendeeIds || []), me.id])];
    await saveClient(doc); return s;
  }
  if (col === 'leaderboard') {
    return doc.users.filter((u) => u.active !== false && u.role !== 'client_admin').map((u) => ({ ...strip(u),
      gamePoints: doc.results.filter((r) => r.userId === u.id).reduce((s, r) => s + r.points, 0),
      recognitions: doc.posts.filter((x) => x.toUserId === u.id).length })).sort((x, y) => y.points - x.points);
  }

  if (col === 'assignments' && method === 'POST' && !manager) {
    // Employees may enroll themselves in a library course.
    if (body.userId !== me?.id) fail(403, 'You can only enroll yourself');
    if (doc.assignments.some((a) => a.userId === me.id && a.courseId === body.courseId)) fail(409, 'Already enrolled');
    const a = { id: uid('a-'), userId: me.id, courseId: body.courseId, due: body.due || '', progress: 0, status: 'not_started', createdAt: now() };
    doc.assignments.push(a); await saveClient(doc); return a;
  }

  // ----- generic CRUD for managers (games/courses/rewards are client additions) -----
  if (CLIENT_COLLECTIONS.includes(col)) {
    const list = doc[col] || (doc[col] = []);
    // Employees only see their own orders and assignments.
    const visible = manager || !['orders', 'assignments'].includes(col) ? list : list.filter((x) => x.userId === me?.id);
    if (method === 'GET') return id ? visible.find((x) => x.id === id) || fail(404, 'Not found') : visible;
    need(manager, 'Only managers can change this');
    if (method === 'POST') { const item = { id: uid(col[0] + '-'), createdAt: now(), ...body }; list.push(item); await saveClient(doc); return item; }
    const i = list.findIndex((x) => x.id === id);
    if (i < 0) fail(404, 'Not found');
    if (col === 'orders' && (method === 'PUT' || method === 'PATCH')) {
      // Only the status changes. Cancelling refunds the employee and takes the 85% back out of the bank.
      const o = list[i];
      const st = String(body.status || o.status);
      if (st === 'Cancelled' && o.status !== 'Cancelled' && !o.refunded) {
        const buyer = doc.users.find((u) => u.id === o.userId);
        const back = Math.floor(o.cost * STORE_RETURN);
        if (back) bankMove(doc, -back, { kind: 'store-return', userId: o.userId, note: `Order cancelled: ${o.name}`, ref: o.id });
        if (buyer) { buyer.points = (buyer.points || 0) + o.cost; addLedger(doc, { account: 'personal', userId: buyer.id, amount: o.cost, kind: 'store-refund', fromId: me?.id, note: `Refund for cancelled order: ${o.name}`, ref: o.id, balanceAfter: buyer.points }); }
        o.refunded = true;
      } else if (o.status === 'Cancelled' && st !== 'Cancelled') fail(400, 'A cancelled order cannot be reopened. Ask the employee to order again.');
      o.status = st; o.updatedAt = now();
      await saveClient(doc); return o;
    }
    if (method === 'PUT' || method === 'PATCH') { list[i] = { ...list[i], ...body, id }; await saveClient(doc); return list[i]; }
    if (method === 'DELETE') { list.splice(i, 1); await saveClient(doc); return { ok: true }; }
  }
  fail(404, 'Unknown endpoint');
}
