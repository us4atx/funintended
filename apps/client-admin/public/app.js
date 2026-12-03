// Client Management Site: for a client's owners, administrators and managers.
// Employees, recognition, rewards orders, training assignments, games, mentorship, reports, settings.
import {
  CFG, api, capi, getSession, setSession, esc, fmt, fmtDate, timeAgo, avatar, tile, donut, icon, logoMark, shell, hero,
  toast, modal, field, input, textarea, select, toggle, empty, renderLogin, currentRoute, onRoute, formValues,
} from './shared/fi.js';
import { ssoLink } from './shared/fi.js';
import { mountHubAdmin, hubAdminView } from './hub-admin.js';

const root = document.getElementById('root');
mountHubAdmin({ root, getD: () => D, isAdmin: () => D?.me?.role === 'client_admin' });
let site = null, D = null, catalog = null;

// Styles only the Management site uses.
document.head.insertAdjacentHTML('beforeend', `<style>
.stat.link { cursor: pointer; transition: transform .12s, box-shadow .12s; text-decoration: none; color: inherit; display: block; }
.stat.link:hover, .stat.link:focus-visible { transform: translateY(-2px); box-shadow: 0 8px 24px rgba(43,65,146,.18); outline: none; }
.stat .go { float: right; color: var(--muted); }
.stat .go svg { width: 18px; height: 18px; }
.stat.low { background: #e5484d; border-color: #e5484d; color: #fff; }
.stat.low .k, .stat.low .d, .stat.low .d a, .stat.low .go { color: #fff; }
.stat.locked { background: rgba(230,232,242,.75); color: #8a90a8; border-style: dashed; border-color: #c4c8dc; }
.stat.locked .v { font-size: 20px; color: #8a90a8; }
.stat.locked .k { color: #9aa0b6; }
.stat .d a { font-weight: 700; }
.fi-cols-4 + .fi-cols-4 { margin-top: 16px; }
.amt-pos { color: var(--green); font-weight: 700; white-space: nowrap; }
.amt-neg { color: var(--red); font-weight: 700; white-space: nowrap; }
.filters { display: flex; gap: 10px; flex-wrap: wrap; align-items: end; }
.filters .field { margin: 0; min-width: 160px; }
.balance-box { display: flex; gap: 14px; flex-wrap: wrap; }
.balance-box > div { flex: 1; min-width: 160px; }
.warn-box { background: #fff4e5; border: 1px solid #f6c48b; border-radius: 10px; padding: 12px 14px; color: #7a4100; }
td .toggle { padding: 0; }
.post-admin { display: flex; gap: 8px; margin-left: auto; }
.gif-img { max-width: 100%; border-radius: 12px; margin-top: 10px; }
</style>`);

async function boot() {
  if (!CFG.clientId) { root.innerHTML = `<div class="fi-login"><div class="card"><h1>Not set up yet</h1><p class="sub">This site has no client assigned yet. Add ?client=demo to the URL to try the demo.</p></div></div>`; return; }
  try { site = await api(`/site/${CFG.clientId}`); }
  catch (e) { root.innerHTML = `<div class="fi-login"><div class="card"><h1>Site unavailable</h1><p class="sub">${esc(e.message)}</p></div></div>`; return; }
  document.title = `${site.branding.companyName || site.name} · FunIntended Management`;
  applyBranding(site.branding);
  if (!getSession()) return showLogin();
  try { await reload(); } catch (e) { setSession(null); return showLogin(e.message); }
  startRouting();
}
function showLogin(msg = '') {
  renderLogin(root, {
    title: `${site.branding.companyName || site.name}`, subtitle: 'FunIntended Management',
    note: (msg ? `<b style="color:var(--red)">${esc(msg)}</b><br>` : '') + (CFG.clientId === 'demo' ? 'Demo login: <b>admin@acme.demo</b> / <b>demo1234</b> (or a manager: <b>david@acme.demo</b>)' : ''),
    onLogin: async (v) => {
      const r = await api('/auth/login', { method: 'POST', body: { ...v, clientId: CFG.clientId } });
      if (!['client_admin', 'manager'].includes(r.role)) throw new Error('This site is for administrators and managers. Use your company’s employee site instead.');
      setSession(r); await reload(); startRouting();
    },
  });
}
// Apply the client's colors. Runs at boot and after every reload, so saved Settings show straight away.
function applyBranding(b = {}) {
  const st = document.documentElement.style;
  b.accentColor ? st.setProperty('--navy-700', b.accentColor) : st.removeProperty('--navy-700');
  b.primaryColor ? st.setProperty('--orange', b.primaryColor) : st.removeProperty('--orange');
}
async function reload() {
  D = await capi('/bootstrap');
  applyBranding(D.client.branding);
  if (!['client_admin', 'manager'].includes(D.me?.role)) throw new Error('Managers and admins only');
  catalog = await capi('/catalog');
  D.ledger ||= [];
}
const isAdmin = () => D.me.role === 'client_admin';
const F = (k) => D.client.features?.[k] !== false;
const user = (id) => D.users.find((u) => u.id === id) || { name: 'Former employee' };
const course = (id) => catalog.courses.find((c) => c.id === id) || { name: 'Course' };
const game = (id) => catalog.games.find((g) => g.id === id) || { name: 'Game' };
const ROLE_NAMES = { client_admin: 'Admin', manager: 'Manager', employee: 'Employee' };
const bank = () => D.client.bank || { balance: 0, monthlyPoints: 0 };
const lowLine = () => bank().lowThreshold || D.lowBank || 2000;
// Points this person can hand out right now: the admin spends the company bank, managers their own points to give.
const canGive = () => (isAdmin() ? bank().balance : D.me.allowance || 0);

function nav(active) {
  const items = [
    { href: '#/', label: 'Dashboard', icon: 'layout', id: '' },
    { href: '#/employees', label: 'Employees', icon: 'users', id: 'employees' },
    isAdmin() && { href: '#/points', label: 'Points & Transactions', icon: 'coins', id: 'points' },
    F('rewards') && { section: 'Programs' },
    F('rewards') && { href: '#/recognition', label: 'Recognition', icon: 'feed', id: 'recognition' },
    F('rewards') && F('rewardsShop') && { href: '#/store', label: 'Company Store', icon: 'gift', id: 'store' },
    F('games') && { href: '#/games', label: 'Games', icon: 'game', id: 'games' },
    F('train') && { href: '#/training', label: 'Training', icon: 'book', id: 'training' },
    F('fluence') && { href: '#/mentorship', label: 'Mentorship', icon: 'heart', id: 'mentorship' },
    { href: '#/engage', label: 'Engagement', icon: 'bell', id: 'engage' },
    { section: 'Insights' },
    { href: '#/reports', label: 'Reports', icon: 'chart', id: 'reports' },
    isAdmin() && { href: '#/settings', label: 'Settings', icon: 'gear', id: 'settings' },
    D.client.sites?.employeeUrl && { section: 'Links' },
    D.client.sites?.employeeUrl && { href: ssoLink(D.client.sites.employeeUrl), label: 'Employee site', icon: 'external', id: '-' },
  ].filter(Boolean);
  return items.map((n) => ({ ...n, active: n.id === active }));
}

let routed = false;
const startRouting = () => { if (!routed) { routed = true; onRoute(render); } else render(); };
async function render() {
  if (!getSession() || !D) return; // signed out: leave the login screen alone
  const { parts } = currentRoute();
  let [a = '', b = ''] = parts;
  if (a === 'rewards') a = 'store'; // old address for the Company Store
  const views = { '': dashboard, employees, points, recognition, store, games, training, mentorship, reports, settings, engage: hubAdminView };
  const brand = `<div class="fi-brand">${D.client.branding.logoUrl ? `<img src="${esc(D.client.branding.logoUrl)}" style="width:52px;height:52px;object-fit:contain">` : logoMark(52)}<div class="name">Fun<small>Intended Manager</small></div></div>`;
  let content;
  try { content = (views[a] || dashboard)(b || undefined); } catch (e) { content = `<div class="card">${empty('⚠️', e.message)}</div>`; console.error(e); }
  root.innerHTML = shell({ brand, nav: nav(a), top: [{ href: '#/', label: 'Home', active: !a }, { href: '#/employees', label: 'Employees', active: a === 'employees' }, { href: '#/reports', label: 'Reports', active: a === 'reports' }],
    chip: esc(D.client.branding.companyName || D.client.name), user: D.me, content });
}
const refresh = async () => { await reload(); render(); };
const stat = (k, v, d = '') => `<div class="card stat"><div class="k">${esc(k)}</div><div class="v">${v}</div><div class="d">${d}</div></div>`;
// A dashboard box that opens its page when clicked (links and buttons inside it still work on their own).
const linkStat = (href, k, v, d = '', cls = '') => `<div class="card stat link ${cls}" data-href="${href}" role="link" tabindex="0" aria-label="${esc(k)}"><span class="go">${icon('chevron')}</span><div class="k">${esc(k)}</div><div class="v">${v}</div><div class="d">${d}</div></div>`;
const MODULE_INFO = { games: ['Fun & Games', 'Gamification'], train: ['The Fun Train', 'Training'], fluence: ['FunFluence', 'Mentorship'] };
// Grayed-out box for a service the company doesn't have yet, with a way to ask for it.
function lockedStat(mod, k) {
  const req = (D.client.addonRequests || []).filter((r) => r.module === mod).pop();
  const [name] = MODULE_INFO[mod];
  return `<div class="card stat locked"><div class="k">${esc(k)}</div><div class="v">Not in your plan</div><div class="d">${req ? `Requested ${fmtDate(req.at)} ✓ We'll be in touch.` : isAdmin() ? `<button class="btn sm mt" data-act="addon" data-module="${mod}">${icon('plus')} Add ${esc(name)}</button>` : `Ask your admin to add ${esc(name)}`}</div></div>`;
}
const monthAgo = () => new Date(Date.now() - 30 * 864e5).toISOString();
const daysSince = (d) => Math.floor((Date.now() - new Date(d)) / 864e5);
const pct = (n, d) => (d ? Math.round((n / d) * 100) : 0);

// ---------- Dashboard ----------
function dashboard() {
  const active = D.users.filter((u) => u.active !== false);
  const emps = active.filter((u) => u.role !== 'client_admin');
  const off = D.users.filter((u) => u.active === false).length;
  const recent = D.posts.filter((p) => p.type === 'recognition');
  const month = recent.filter((p) => p.createdAt > monthAgo());
  const done = D.assignments.filter((a) => a.status === 'completed').length;
  const trainPct = D.assignments.length ? (done / D.assignments.length) * 100 : 0;
  const pending = D.orders.filter((o) => o.status === 'Processing').length;
  const top = emps.map((u) => ({ u, n: recent.filter((p) => p.toUserId === u.id).length })).filter((x) => x.n > 0).sort((a, b) => b.n - a.n).slice(0, 5);
  const managers = active.filter((u) => u.role === 'manager').length;
  // Participation: share of active people who played a game in the last 30 days / are in a mentorship pairing.
  const played = new Set([...D.results.filter((r) => r.createdAt > monthAgo()).map((r) => r.userId), ...D.ledger.filter((e) => e.kind === 'game' && e.at > monthAgo()).map((e) => e.userId)]);
  const gamers = emps.filter((u) => played.has(u.id)).length;
  const paired = new Set(D.mentorships.flatMap((m) => [m.mentorId, m.menteeId]));
  const mentees = emps.filter((u) => paired.has(u.id)).length;
  const recognizedNow = new Set(month.map((p) => p.toUserId));
  const covered = emps.filter((u) => recognizedNow.has(u.id)).length;
  const b = bank();
  const low = b.balance < lowLine();
  const bankText = `${low ? '⚠️ Running low. ' : ''}${b.monthlyPoints ? `${fmt(b.monthlyPoints)} added on the 1st.` : ''}`;
  const bankBox = isAdmin() ? linkStat('#/points', 'Company points left', fmt(b.balance), `${bankText} <button class="btn sm" data-act="buy-points" style="margin-top:6px">Buy more points</button>`, low ? 'low' : '')
    : stat('Company points left', fmt(b.balance), bankText).replace('card stat', `card stat ${low ? 'low' : ''}`);
  const giveBox = isAdmin()
    ? linkStat('#/recognition', 'Recognition reach (30 days)', `${pct(covered, emps.length)}%`, `${covered} of ${emps.length} people recognized`)
    : linkStat('#/recognition', 'Your points to give', fmt(D.me.allowance || 0), 'Give recognition with points');
  return `${hero({ title: `Welcome, ${esc(D.me.name.split(' ')[0])}!`, subtitle: `Here's how ${esc(D.client.branding.companyName || D.client.name)} is doing.`, action: isAdmin() ? `<div class="row wrap"><button class="btn big" data-act="buy-points">${icon('coins')} Buy points</button><button class="btn primary big" data-act="add-user">${icon('plus')} Add Employee</button></div>` : (F('rewards') ? `<button class="btn primary big" data-act="recognize">${icon('plus')} Give Recognition</button>` : '') })}
  <div class="fi-cols-4">${linkStat('#/employees', 'Employees', fmt(emps.length), `${managers} manager${managers === 1 ? '' : 's'}${off ? ` · ${off} switched off` : ''}`)}
  ${bankBox}
  ${F('rewards') ? linkStat('#/recognition', 'Recognitions (30 days)', fmt(month.length), `${fmt(month.reduce((s, p) => s + (p.points || 0), 0))} points awarded`) : ''}
  ${F('rewardsShop') ? linkStat('#/store', 'Orders to fulfill', fmt(pending), pending ? 'Waiting to be shipped' : 'All caught up') : ''}</div>
  <div class="fi-cols-4 mb">${F('train') ? linkStat('#/training', 'Training completion', `${Math.round(trainPct)}%`, `${done} of ${D.assignments.length} assignments`) : lockedStat('train', 'Training completion')}
  ${F('games') ? linkStat('#/games', 'Gamification participation', `${pct(gamers, emps.length)}%`, `${gamers} of ${emps.length} played in the last 30 days`) : lockedStat('games', 'Gamification participation')}
  ${F('fluence') ? linkStat('#/mentorship', 'Mentorship participation', `${pct(mentees, emps.length)}%`, `${mentees} of ${emps.length} in a mentorship`) : lockedStat('fluence', 'Mentorship participation')}
  ${F('rewards') ? giveBox : ''}</div>
  <div class="fi-grid"><div class="fi-stack">
    ${F('rewards') ? `<section class="card panel"><div class="card-head"><h2>Needs Recognition</h2><span class="muted" style="font-size:13px">Only managers and admins see this</span></div><div class="card inner">${leastRecognized()}</div></section>` : ''}
    ${F('rewards') ? `<section class="card panel"><div class="card-head"><h2>Latest Recognition</h2><a class="linkbtn" href="#/recognition">All</a></div><div class="card inner"><div class="list">${recent.slice().sort((x, y) => y.createdAt.localeCompare(x.createdAt)).slice(0, 6).map((p) => `<div class="item">${avatar(user(p.authorId), 'sm')}<div class="grow"><b>${esc(user(p.authorId).name)}</b> recognized <b>${esc(user(p.toUserId).name)}</b> <span class="pill">${esc(p.value || '')}</span><div class="muted ellipsis" style="font-size:13px">${esc(p.text)}</div></div>${p.points ? `<span class="pill yellow">${fmt(p.points)} pts</span>` : ''}</div>`).join('') || empty('🌟', 'No recognition yet')}</div></div></section>` : ''}
    ${F('train') ? `<section class="card panel"><div class="card-head"><h2>Overdue Training</h2><a class="linkbtn" href="#/training">Manage</a></div><div class="card inner">${overdueList()}</div></section>` : ''}
  </div><div class="fi-stack">
    ${F('train') ? `<div class="card"><h3>Training Completion</h3>${D.assignments.length ? donut(trainPct, '#22a35a', 'Completed', '#f6a13c') : empty('🚂', 'No training assigned yet')}</div>` : ''}
    ${F('rewards') ? `<div class="card"><h3>Most Recognized</h3><div class="list mt">${top.map((x) => `<div class="item">${avatar(x.u, 'sm')}<span class="grow">${esc(x.u.name)}</span><b>${x.n}</b></div>`).join('') || empty('🏅', 'No one recognized yet')}</div></div>` : ''}
  </div></div>`;
}
// People who haven't been recognized in the longest time (never first), so someone can make their day.
function leastRecognized(limit = 6, compact = false) {
  const last = {};
  for (const p of D.posts) if (p.type === 'recognition' && p.toUserId && (!last[p.toUserId] || p.createdAt > last[p.toUserId])) last[p.toUserId] = p.createdAt;
  const rows = D.users.filter((u) => u.active !== false && u.role !== 'client_admin' && u.id !== D.me.id)
    .map((u) => ({ u, at: last[u.id] || '' })).sort((a, b) => a.at.localeCompare(b.at) || a.u.name.localeCompare(b.u.name)).slice(0, limit);
  const when = (at) => (at ? `Last recognized ${daysSince(at)} day${daysSince(at) === 1 ? '' : 's'} ago` : 'Never recognized');
  if (compact) return rows.length ? `<div class="list">${rows.map(({ u, at }) => `<div class="item">${avatar(u, 'sm')}<div class="grow" style="min-width:0"><b class="ellipsis" style="display:block">${esc(u.name)}</b><div class="muted" style="font-size:12.5px">${when(at)}</div></div><button class="btn sm primary" data-act="recognize" data-to="${u.id}">Recognize</button></div>`).join('')}</div>` : empty('👥', 'Everyone has been recognized');
  return rows.length ? `<div class="list">${rows.map(({ u, at }) => `<div class="item">${avatar(u, 'sm')}<div class="grow"><b>${esc(u.name)}</b><div class="muted" style="font-size:13px">${esc(u.title || u.department || '')}</div></div>
    <span class="pill ${!at || daysSince(at) > 30 ? 'orange' : ''}">${at ? `Last recognized ${daysSince(at)} day${daysSince(at) === 1 ? '' : 's'} ago` : 'Never recognized'}</span>
    <button class="btn sm primary" data-act="recognize" data-to="${u.id}">Recognize</button></div>`).join('')}</div>` : empty('👥', 'Add employees to see who needs recognition');
}
function overdueList() {
  const today = new Date().toISOString().slice(0, 10);
  const od = D.assignments.filter((a) => a.status !== 'completed' && a.due && a.due < today);
  return od.length ? `<div class="list">${od.map((a) => `<div class="item">${avatar(user(a.userId), 'sm')}<div class="grow"><b>${esc(user(a.userId).name)}</b><div class="muted" style="font-size:13px">${esc(course(a.courseId).name)}</div></div><span class="pill red">Due ${fmtDate(a.due)}</span></div>`).join('')}</div>` : empty('🎉', 'Nothing overdue');
}

// ---------- Employees ----------
function employees(id) {
  if (id) return employeeDetail(id);
  const list = D.users.slice().sort((a, b) => (a.active === false) - (b.active === false) || a.name.localeCompare(b.name));
  return `${hero({ title: 'Employees', subtitle: isAdmin() ? 'Everyone who can sign in. Switch people off instead of deleting them; you can only delete someone after they are switched off.' : 'Everyone who can sign in to your FunIntended sites.', action: isAdmin() ? `<button class="btn primary big" data-act="add-user">${icon('plus')} Add Employee</button>` : '' })}
  <section class="card panel"><div class="card inner table-wrap"><table class="table"><thead><tr><th>Name</th><th>Role</th><th>Department</th><th title="Their own points to spend">Personal points</th><th title="Points a manager or admin has left to hand out">Points to give</th><th>Status</th>${isAdmin() ? '<th></th>' : ''}</tr></thead><tbody>
  ${list.map((u) => `<tr style="${u.active === false ? 'opacity:.6' : ''}"><td><a href="#/employees/${u.id}" class="row" style="color:inherit;text-decoration:none">${avatar(u, 'sm')}<div><b>${esc(u.name)}</b><div class="muted" style="font-size:12px">${esc(u.title || u.email || '')}</div></div></a></td>
  <td><span class="pill ${u.role === 'client_admin' ? 'orange' : u.role === 'manager' ? 'blue' : ''}">${esc(ROLE_NAMES[u.role] || u.role)}</span></td><td>${esc(u.department || '')}</td>
  <td><b>${fmt(u.points)}</b></td><td>${u.role === 'employee' ? '<span class="muted">–</span>' : u.role === 'client_admin' ? `<span title="The admin gives from the company bank">${fmt(bank().balance)} <span class="muted" style="font-size:12px">bank</span></span>` : fmt(u.allowance)}</td>
  <td>${isAdmin() && u.id !== D.me.id ? `<label class="toggle" title="${u.active === false ? 'Switched off: cannot sign in' : 'On: can sign in'}"><input type="checkbox" data-active="${u.id}" ${u.active === false ? '' : 'checked'}><span>${u.active === false ? 'Off' : u.invited ? 'Invited' : 'On'}</span></label>` : u.active === false ? '<span class="pill yellow">Off</span>' : u.invited ? '<span class="pill blue">Invited</span>' : '<span class="pill green">Active</span>'}</td>
  ${isAdmin() ? `<td style="white-space:nowrap"><button class="btn sm" data-act="edit-user" data-id="${u.id}">Edit</button>
    ${u.role === 'manager' ? `<button class="btn sm" data-act="allocate" data-id="${u.id}" title="Give this manager points to hand out">${icon('coins')}</button>` : ''}
    ${u.invited && u.active !== false ? `<button class="btn sm" data-act="invite" data-id="${u.id}" title="Send the welcome email again">Resend</button>` : ''}
    ${u.id !== D.me.id ? `<button class="btn sm danger" data-act="del-user" data-id="${u.id}" ${u.active === false ? '' : 'disabled title="Switch this person off first"'}>${icon('trash')}</button>` : ''}</td>` : ''}</tr>`).join('')}
  </tbody></table></div></section>`;
}
function employeeDetail(id) {
  const u = D.users.find((x) => x.id === id);
  if (!u) return `<div class="card">${empty('🔎', 'That person is no longer in the system')}<a class="btn" href="#/employees">Back to Employees</a></div>`;
  const a = u.address || {};
  const hasAddr = a.line1 && a.city && a.state && a.zip;
  const mine = D.ledger.filter((e) => e.userId === u.id && e.account !== 'bank').sort((x, y) => y.at.localeCompare(x.at));
  const received = D.posts.filter((p) => p.toUserId === u.id).length;
  return `${hero({ title: esc(u.name), subtitle: esc([u.title, u.department].filter(Boolean).join(' · ') || ROLE_NAMES[u.role]), action: isAdmin() ? `<button class="btn big" data-act="edit-user" data-id="${u.id}">Edit</button>` : '' })}
  <p class="mb"><a href="#/employees">← All employees</a></p>
  <div class="fi-grid"><div class="fi-stack">
    <section class="card panel"><div class="card-head"><h2>Points</h2>${isAdmin() ? `<button class="btn sm" data-act="ledger-csv" data-user="${u.id}">Download CSV</button>` : ''}</div>
      <div class="balance-box mb"><div class="card inner stat"><div class="k">Personal points</div><div class="v">${fmt(u.points)}</div><div class="d">Theirs to spend</div></div>
      ${u.role !== 'employee' ? `<div class="card inner stat"><div class="k">Points to give</div><div class="v">${fmt(u.role === 'client_admin' ? bank().balance : u.allowance)}</div><div class="d">${u.role === 'client_admin' ? 'Company bank' : 'Left to hand out'}</div></div>` : ''}</div>
      ${isAdmin() ? ledgerTable(mine, { person: false }) : `<p class="muted">Only your company admin can see transactions.</p>`}</section>
  </div><div class="fi-stack">
    <div class="card"><div class="row">${avatar(u, 'lg')}<div><b>${esc(u.name)}</b><div class="muted">${esc(u.email || '')}</div><div class="mt"><span class="pill ${u.role === 'client_admin' ? 'orange' : u.role === 'manager' ? 'blue' : ''}">${esc(ROLE_NAMES[u.role])}</span> ${u.active === false ? '<span class="pill yellow">Switched off</span>' : u.invited ? '<span class="pill blue">Invited, hasn’t signed in</span>' : '<span class="pill green">Active</span>'}</div></div></div>
      <div class="list mt"><div class="item"><span class="grow muted">Hire date</span><b>${fmtDate(u.hireDate, { month: 'short', day: 'numeric', year: 'numeric' }) || '–'}</b></div>
      <div class="item"><span class="grow muted">Birthday</span><b>${fmtDate(u.birthday, { month: 'long', day: 'numeric' }) || '–'}</b></div>
      <div class="item"><span class="grow muted">Recognitions received</span><b>${received}</b></div>
      ${isAdmin() ? `<div class="item"><span class="grow muted">Home address</span>${hasAddr ? `<span style="text-align:right">${esc(a.line1)}${a.line2 ? `, ${esc(a.line2)}` : ''}<br>${esc(a.city)}, ${esc(a.state)} ${esc(a.zip)}</span>` : '<span class="pill orange">Missing (can’t order yet)</span>'}</div>` : ''}</div></div>
  </div></div>`;
}
function userForm(u = {}) {
  const a = u.address || {};
  const self = u.id && u.id === D.me.id;
  const roles = u.role === 'client_admin' ? [['client_admin', 'Admin']] : [['employee', 'Employee'], ['manager', 'Manager']];
  return `<div class="form-grid">${field('Name *', input('name', u.name, 'required'))}${field('Email *', input('email', u.email, 'type="email" required'))}
  ${field('Hire date *', input('hireDate', u.hireDate, 'type="date" required'))}${field('Birthdate *', input('birthday', u.birthday, 'type="date" required'))}
  ${field('Role', self || u.role === 'client_admin' ? `${select('role', roles, u.role)}` : select('role', roles, u.role || 'employee'), u.role === 'client_admin' ? 'Your company has one admin. FunIntended can change who it is.' : 'Managers can give points and assign training.')}${field('Job title', input('title', u.title))}
  ${field('Department', input('department', u.department))}</div>
  <h4 class="mt">Home address</h4><p class="muted" style="font-size:13px">Needed before they can order from the store (so we know where to ship). They can add it themselves after signing in.</p>
  <div class="form-grid">${field('Street address', input('address.line1', a.line1))}${field('Apt / suite', input('address.line2', a.line2))}${field('City', input('address.city', a.city))}${field('State', input('address.state', a.state))}${field('ZIP', input('address.zip', a.zip))}</div>
  ${u.id ? '' : `<p class="mt muted" style="font-size:13px">📧 They'll get a welcome email with a link to choose their own password.</p>`}`;
}
// Split form values: address.* into an address object.
function userValues(v) {
  const out = { address: {} };
  for (const [k, val] of Object.entries(v)) { if (k.startsWith('address.')) out.address[k.slice(8)] = val; else out[k] = val; }
  return out;
}
function inviteResult(u, inv) {
  if (!inv) return '';
  return inv.sent ? `<p>We emailed <b>${esc(u.email)}</b> a link to choose their password and sign in.</p>`
    : `<p>Email isn’t set up for your site yet, so please send <b>${esc(u.name)}</b> this link to choose their password. It works for 7 days.</p><input class="input mono mt" readonly value="${esc(inv.url)}" onclick="this.select()"><button type="button" class="btn sm mt" onclick="navigator.clipboard?.writeText(this.previousElementSibling.value);this.textContent='Copied ✓'">Copy link</button>`;
}

// ---------- Points & transactions (admin) ----------
const KIND_NAMES = { opening: 'Starting balance', recognition: 'Recognition', 'recognition-given': 'Recognition given', game: 'Game reward', 'game-reward': 'Game reward', training: 'Training reward', 'training-reward': 'Training reward',
  mentorship: 'Mentorship reward', 'mentorship-reward': 'Mentorship reward', store: 'Company Store', 'store-return': 'Store return (85%)', 'store-refund': 'Order refund', purchase: 'Points purchase',
  'monthly-purchase': 'Monthly purchase', allocate: 'Points to give', 'employee-removed': 'Removed from system' };
const ACCOUNT_NAMES = { personal: 'Personal', allowance: 'To give', bank: 'Company bank' };
// One readable line per transaction, e.g. "Billy Jones received 50 points from Sally Smith".
function describe(e) {
  const n = fmt(Math.abs(e.amount)), who = e.userName || user(e.userId).name;
  if (e.account === 'personal') {
    if (e.kind === 'opening') return `${who} started with ${n} points`;
    if (e.amount > 0 && e.kind === 'recognition') return `${who} received ${n} points from ${e.fromName || 'FunIntended'}`;
    if (e.amount > 0) return `${who} earned ${n} points: ${e.note || KIND_NAMES[e.kind] || e.kind}`;
    if (e.kind === 'store') return `${who} used ${n} points: ${String(e.note || '').replace(/^Used on /, '')}`;
    return `${who}: ${e.note || KIND_NAMES[e.kind]} (${n} points)`;
  }
  if (e.account === 'allowance') {
    if (e.kind === 'allocate') return `${who} got ${n} points to give`;
    if (e.amount < 0 && e.fromName) return `${who} gave ${n} points to ${e.fromName}`;
    return `${who}: ${e.note || KIND_NAMES[e.kind]} (${n} points to give)`;
  }
  return e.note || KIND_NAMES[e.kind] || e.kind;
}
const amt = (n) => `<span class="${n >= 0 ? 'amt-pos' : 'amt-neg'}">${n >= 0 ? '+' : '−'}${fmt(Math.abs(n))}</span>`;
function ledgerTable(list, { person = true } = {}) {
  if (!list.length) return empty('🪙', 'No transactions yet');
  return `<div class="card inner table-wrap"><table class="table"><thead><tr><th>Date</th>${person ? '<th>Account</th>' : '<th>Account</th>'}<th>What happened</th><th style="text-align:right">Points</th><th style="text-align:right">Balance after</th></tr></thead><tbody>
  ${list.slice(0, 500).map((e) => `<tr><td style="white-space:nowrap">${fmtDate(e.at, { month: 'short', day: 'numeric', year: 'numeric' })}<div class="muted" style="font-size:12px">${new Date(e.at).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}</div></td>
  <td><span class="pill ${e.account === 'bank' ? 'orange' : e.account === 'allowance' ? 'blue' : ''}">${ACCOUNT_NAMES[e.account] || e.account}</span></td><td>${esc(describe(e))}</td><td style="text-align:right">${amt(e.amount)}</td><td style="text-align:right">${e.balanceAfter != null ? fmt(e.balanceAfter) : ''}</td></tr>`).join('')}
  </tbody></table>${list.length > 500 ? `<p class="muted mt">Showing the latest 500. Download the CSV for everything.</p>` : ''}</div>`;
}
let pf = { userId: '', account: '', from: '', to: '' }; // Points page filters
function filteredLedger() {
  return D.ledger.filter((e) => (!pf.userId || e.userId === pf.userId) && (!pf.account || e.account === pf.account) && (!pf.from || e.at.slice(0, 10) >= pf.from) && (!pf.to || e.at.slice(0, 10) <= pf.to))
    .sort((x, y) => y.at.localeCompare(x.at));
}
function points() {
  if (!isAdmin()) return `<div class="card">${empty('🔒', 'Only your company admin can see points and transactions')}</div>`;
  const b = bank(), low = b.balance < lowLine();
  const month = new Date().toISOString().slice(0, 7);
  const thisMonth = D.ledger.filter((e) => e.at.slice(0, 7) === month);
  const given = -thisMonth.filter((e) => e.account === 'bank' && e.amount < 0 && e.kind !== 'allocate').reduce((s, e) => s + e.amount, 0)
    - thisMonth.filter((e) => e.account === 'allowance' && e.amount < 0 && e.kind !== 'employee-removed').reduce((s, e) => s + e.amount, 0);
  const people = D.users.slice().sort((x, y) => x.name.localeCompare(y.name));
  const removed = [...new Map(D.ledger.filter((e) => e.userId && !D.users.some((u) => u.id === e.userId)).map((e) => [e.userId, e.userName])).entries()];
  return `${hero({ title: 'Points & Transactions', subtitle: 'Your company points bank and every point that has moved, so you can show anyone exactly how they got their balance.', action: `<button class="btn primary big" data-act="buy-points">${icon('coins')} Buy more points</button>` })}
  <div class="fi-cols-4 mb">${stat('Company points left', fmt(b.balance), low ? '⚠️ Running low' : 'Available to give', ).replace('card stat', `card stat ${low ? 'low' : ''}`)}
  ${stat('Monthly purchase', fmt(b.monthlyPoints), 'Added automatically on the 1st')}
  ${stat('Given out this month', fmt(given), 'Recognition and rewards')}
  ${stat('Managers’ points to give', fmt(D.users.filter((u) => u.role === 'manager').reduce((s, u) => s + (u.allowance || 0), 0)), '<a href="#/employees">Give managers points</a>')}</div>
  <section class="card panel"><div class="card-head"><h2>All transactions</h2><button class="btn primary sm" data-act="ledger-csv">Download CSV</button></div>
  <div class="filters mb">${field('Person', `<select class="input" data-pf="userId"><option value="">Everyone</option>${people.map((u) => `<option value="${u.id}" ${pf.userId === u.id ? 'selected' : ''}>${esc(u.name)}</option>`).join('')}${removed.map(([id, n]) => `<option value="${id}" ${pf.userId === id ? 'selected' : ''}>${esc(n)} (removed)</option>`).join('')}</select>`)}
  ${field('Account', `<select class="input" data-pf="account"><option value="">All</option>${Object.entries(ACCOUNT_NAMES).map(([k, l]) => `<option value="${k}" ${pf.account === k ? 'selected' : ''}>${l}</option>`).join('')}</select>`)}
  ${field('From', `<input class="input" type="date" data-pf="from" value="${esc(pf.from)}">`)}${field('To', `<input class="input" type="date" data-pf="to" value="${esc(pf.to)}">`)}</div>
  ${ledgerTable(filteredLedger())}</section>`;
}
function downloadLedgerCsv(userId) {
  const list = (userId ? D.ledger.filter((e) => e.userId === userId && e.account !== 'bank') : filteredLedger()).slice().sort((x, y) => x.at.localeCompare(y.at));
  const q = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const rows = [['Date', 'Time', 'Person', 'Account', 'Type', 'What happened', 'Points', 'Balance after', 'From / to'].map(q).join(',')]
    .concat(list.map((e) => { const d = new Date(e.at); return [e.at.slice(0, 10), d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }), e.userName || (e.userId ? user(e.userId).name : ''), ACCOUNT_NAMES[e.account] || e.account, KIND_NAMES[e.kind] || e.kind, describe(e), e.amount, e.balanceAfter ?? '', e.fromName || ''].map(q).join(','); }));
  const name = userId ? `points-${user(userId).name.replace(/\W+/g, '-').toLowerCase()}` : 'points-transactions';
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([rows.join('\n')], { type: 'text/csv' })); a.download = `${name}-${new Date().toISOString().slice(0, 10)}.csv`; a.click();
}

// ---------- Recognition feed (looks the same as the employee feed) ----------
function feedCard(p) {
  const author = user(p.authorId);
  const liked = (p.likes || []).includes(D.me.id);
  const likers = (p.likes || []).map((id) => (id === D.me.id ? 'You' : user(id).name.split(' ')[0]));
  let bodyHtml = '';
  if (p.type === 'recognition') {
    const to = user(p.toUserId);
    bodyHtml = `<div class="spread mt"><div class="congrats">Congratulations <b>${esc(to.name)}</b></div>${p.points ? `<span class="points-badge ${p.points < 200 ? 'green' : ''}">${fmt(p.points)} <small>Points</small></span>` : ''}</div><p class="mt" style="font-size:17px;line-height:1.5">${esc(p.text)}</p>`;
  } else if (p.type === 'achievement') {
    bodyHtml = `<div class="spread mt"><p style="font-size:17px"><b>${esc(author.name)}</b> ${esc(p.text)}</p>${p.points ? `<span class="points-badge green">${fmt(p.points)} <small>Points</small></span>` : ''}</div>`;
  } else {
    bodyHtml = `<p class="mt" style="font-size:17px">${esc(p.text)}</p>${p.mediaUrl || p.imageUrl ? `<img class="gif-img" src="${esc(p.mediaUrl || p.imageUrl)}" alt="">` : p.gif ? '<div class="gif">🍌🌽🍕</div>' : ''}`;
  }
  const canBoost = p.type === 'recognition' || p.type === 'achievement';
  return `<article class="card inner post" data-post="${p.id}">
    <div class="head">${avatar(author)}<div class="grow"><b>${esc(author.name)}</b><div class="muted" style="font-size:13px">${p.type === 'recognition' ? `Recognized · <span class="pill">${esc(p.value || 'Great work')}</span> · ` : p.type === 'achievement' ? 'Achievement · ' : ''}${timeAgo(p.createdAt)}</div></div>
    <div class="post-admin">${canBoost ? `<button class="btn sm" data-act="add-points" data-id="${p.id}" title="Add points to this post">${icon('coins')} Add points</button>` : ''}<button class="btn sm danger" data-act="del-post" data-id="${p.id}" title="Delete this post">${icon('trash')}</button></div></div>
    ${bodyHtml}
    ${(p.boosts || []).length ? `<div class="muted mt" style="font-size:13px">➕ ${p.boosts.map((x) => `${esc(user(x.by).name.split(' ')[0])} added ${fmt(x.points)}`).join(', ')}</div>` : ''}
    <div class="actions"><button data-act="like" data-id="${p.id}" class="${liked ? 'on' : ''}">${icon('thumb')} ${(p.likes || []).length}</button><button data-act="comment" data-id="${p.id}">${icon('chat')} Comment</button></div>
    ${likers.length ? `<div class="muted mt" style="font-size:13.5px">${esc(likers.slice(0, 2).join(', '))}${likers.length > 2 ? ` and ${likers.length - 2} others` : ''} liked this.</div>` : ''}
    ${(p.comments || []).map((c) => `<div class="comment">${avatar(user(c.userId), 'sm')}<div class="bubble"><b>${esc(user(c.userId).name)}</b> ${esc(c.text)}</div></div>`).join('')}
  </article>`;
}
function recognition() {
  const posts = D.posts.slice().sort((x, y) => y.createdAt.localeCompare(x.createdAt));
  return `${hero({ title: 'Recognition', subtitle: 'Your company’s Fun Rewards feed, exactly as employees see it. Add points to a post or delete anything that shouldn’t be there.', action: `<button class="btn primary big" data-act="recognize">${icon('plus')} Give Recognition</button>` })}
  <div class="fi-grid"><div class="fi-stack">${posts.map(feedCard).join('') || `<div class="card">${empty('📣', 'No posts yet')}</div>`}</div>
  <div class="fi-stack"><div class="card"><h3>${isAdmin() ? 'Company points left' : 'Your points to give'}</h3><div class="mt" style="font-family:var(--font-display);font-size:30px;font-weight:700">${fmt(canGive())}</div><p class="muted" style="font-size:13px">${isAdmin() ? 'Recognition you give comes from the company bank.' : 'Ask your admin if you need more.'}</p></div>
  <div class="card"><h3>Needs Recognition</h3><div class="mt">${leastRecognized(5, true)}</div></div></div></div>`;
}

// ---------- Company Store ----------
function store(tab = 'orders') {
  const tabs = `<div class="tabs"><button class="${tab === 'orders' ? 'on' : ''}" onclick="location.hash='#/store/orders'">Orders</button><button class="${tab === 'catalog' ? 'on' : ''}" onclick="location.hash='#/store/catalog'">Store Items</button></div>`;
  const ship = (a) => (a && a.line1 ? `${esc(a.line1)}${a.line2 ? `, ${esc(a.line2)}` : ''}, ${esc(a.city)}, ${esc(a.state)} ${esc(a.zip)}` : '<span class="muted">–</span>');
  const body = tab === 'catalog' ? catalogManager('rewards') : `<div class="card inner table-wrap"><table class="table"><thead><tr><th>Employee</th><th>Item</th><th>Points</th><th>Date</th><th>Ship to</th><th>Status</th></tr></thead><tbody>
    ${D.orders.slice().sort((a, b) => b.createdAt.localeCompare(a.createdAt)).map((o) => `<tr><td><div class="row">${avatar(user(o.userId), 'sm')}${esc(user(o.userId).name)}</div></td><td>${esc(o.name)}</td><td>${fmt(o.cost)}</td><td>${fmtDate(o.createdAt)}</td><td style="font-size:13px">${ship(o.shipTo || user(o.userId).address)}</td>
    <td>${o.status === 'Cancelled' ? '<span class="pill">Canceled · refunded</span>' : `<select class="input" style="width:auto" data-order="${o.id}">${['Processing', 'Ordered', 'Delivered', 'Completed', 'Cancelled'].map((s) => `<option value="${s}" ${s === o.status ? 'selected' : ''}>${s === 'Cancelled' ? 'Cancel and refund' : s}</option>`).join('')}</select>`}</td></tr>`).join('') || `<tr><td colspan="6">${empty('📦', 'No orders yet')}</td></tr>`}</tbody></table></div>`;
  return `${hero({ title: 'Company Store', subtitle: `Company swag and rewards you offer in-house. When someone uses points here, ${Math.round((D.storeReturn || 0.85) * 100)}% go back into your company points bank.` })}${tabs}<section class="card panel">${body}</section>`;
}
// Shared on/off + custom items manager for games, courses and rewards.
function catalogManager(kind) {
  const hidden = new Set(D.client.hidden?.[kind] || []);
  return `<div class="spread mb"><p class="ink2">Switch items on or off for your people, or add your own.</p>${isAdmin() ? `<button class="btn primary sm" data-act="cat-add" data-kind="${kind}">${icon('plus')} Add your own</button>` : ''}</div>
  <div class="fi-cols-3">${catalog[kind].map((x) => `<div class="card inner">${tile(x)}<h3 class="mt">${esc(x.name)} ${x.custom ? '<span class="pill blue">Yours</span>' : ''}</h3><p class="muted" style="font-size:14px">${esc(x.description || '')}</p>${x.cost ? `<p class="mt"><b>${fmt(x.cost)} pts</b></p>` : ''}
  <div class="spread mt">${isAdmin() ? `<label class="toggle"><input type="checkbox" data-hide="${kind}" value="${esc(x.id)}" ${hidden.has(x.id) ? '' : 'checked'}><span>${hidden.has(x.id) ? 'Hidden' : 'Available'}</span></label>` : `<span>${hidden.has(x.id) ? 'Hidden' : 'Available'}</span>`}${x.custom && isAdmin() ? `<button class="btn sm danger" data-act="cat-del" data-kind="${kind}" data-id="${x.id}">${icon('trash')}</button>` : ''}</div></div>`).join('')}</div>`;
}

// ---------- Games ----------
function games(tab = 'results') {
  const tabs = `<div class="tabs"><button class="${tab === 'results' ? 'on' : ''}" onclick="location.hash='#/games/results'">Results</button><button class="${tab === 'catalog' ? 'on' : ''}" onclick="location.hash='#/games/catalog'">Game Library</button></div>`;
  const body = tab === 'catalog' ? catalogManager('games') : `<div class="card inner table-wrap"><table class="table"><thead><tr><th>Employee</th><th>Game</th><th>Score</th><th>Points</th><th>When</th></tr></thead><tbody>
    ${D.results.slice().sort((a, b) => b.createdAt.localeCompare(a.createdAt)).map((r) => `<tr><td><div class="row">${avatar(user(r.userId), 'sm')}${esc(user(r.userId).name)}</div></td><td>${esc(game(r.gameId).name)}</td><td>${fmt(r.score)}</td><td>+${r.points}</td><td>${timeAgo(r.createdAt)}</td></tr>`).join('') || `<tr><td colspan="5">${empty('🎮', 'No games played yet')}</td></tr>`}</tbody></table></div>`;
  return `${hero({ title: 'Fun & Games', subtitle: 'See who’s playing and choose which games are available.' })}${tabs}<section class="card panel">${body}</section>`;
}

// ---------- Training ----------
function training(tab = 'assignments') {
  const tabs = `<div class="tabs"><button class="${tab === 'assignments' ? 'on' : ''}" onclick="location.hash='#/training/assignments'">Assignments</button><button class="${tab === 'catalog' ? 'on' : ''}" onclick="location.hash='#/training/catalog'">Training Library</button></div>`;
  const today = new Date().toISOString().slice(0, 10);
  const pill = (a) => a.status === 'completed' ? '<span class="pill green">Completed</span>' : a.due < today ? '<span class="pill red">Overdue</span>' : a.progress > 0 ? `<span class="pill blue">${a.progress}%</span>` : '<span class="pill">Not started</span>';
  const body = tab === 'catalog' ? catalogManager('courses') : `<div class="spread mb"><p class="ink2">Assign trainings and track progress.</p><button class="btn primary sm" data-act="assign">${icon('plus')} Assign training</button></div>
    <div class="card inner table-wrap"><table class="table"><thead><tr><th>Employee</th><th>Training</th><th>Due</th><th>Progress</th><th></th></tr></thead><tbody>
    ${D.assignments.slice().sort((a, b) => (a.due || '').localeCompare(b.due || '')).map((a) => `<tr><td><div class="row">${avatar(user(a.userId), 'sm')}${esc(user(a.userId).name)}</div></td><td>${esc(course(a.courseId).name)}</td><td>${fmtDate(a.due)}</td><td style="min-width:140px"><div class="bar"><span style="width:${a.progress}%"></span></div></td><td>${pill(a)} <button class="btn sm danger" data-act="unassign" data-id="${a.id}">${icon('trash')}</button></td></tr>`).join('') || `<tr><td colspan="5">${empty('🎓', 'No assignments yet')}</td></tr>`}</tbody></table></div>`;
  return `${hero({ title: 'The Fun Train', subtitle: 'Assign learning, set due dates and see who has finished.' })}${tabs}<section class="card panel">${body}</section>`;
}

// ---------- Mentorship ----------
function mentorship() {
  return `${hero({ title: 'FunFluence Mentorship', subtitle: 'Pair mentors with mentees and schedule group sessions.', action: `<button class="btn primary big" data-act="pair">${icon('plus')} New pairing</button>` })}
  <div class="fi-grid"><section class="card panel"><h2 class="mb">Pairings</h2><div class="card inner"><div class="list">${D.mentorships.map((m) => { const done = D.sessions.filter((s) => s.mentorshipId === m.id && s.status === 'completed').length; return `<div class="item">${avatar(user(m.mentorId))}<div class="grow"><b>${esc(user(m.mentorId).name)}</b> mentoring <b>${esc(user(m.menteeId).name)}</b><div class="muted" style="font-size:13px">${esc(m.goal || '')} · since ${fmtDate(m.startedAt)}</div><div class="bar warm mt"><span style="width:${(done / (m.totalSessions || 6)) * 100}%"></span></div></div><span class="pill">${done}/${m.totalSessions || 6}</span><button class="btn sm" data-act="add-session" data-id="${m.id}">Schedule</button><button class="btn sm danger" data-act="unpair" data-id="${m.id}">${icon('trash')}</button></div>`; }).join('') || empty('🤝', 'No pairings yet')}</div></div></section>
  <section class="card"><div class="card-head"><h3>Group Sessions</h3>${F('groupSessions') ? `<button class="btn sm" data-act="add-group">${icon('plus')}</button>` : ''}</div><div class="list">${D.sessions.filter((s) => s.group).map((s) => `<div class="item"><div class="grow"><b>${esc(s.title)}</b><div class="muted" style="font-size:13px">${fmtDate(s.date, { weekday: 'short', month: 'short', day: 'numeric' })} · ${esc(s.time)} · ${(s.attendeeIds || []).length} attending</div></div></div>`).join('') || empty('📅', 'None scheduled')}</div></section></div>`;
}

// ---------- Reports ----------
function reports() {
  const depts = {};
  for (const u of D.users.filter((x) => x.role !== 'client_admin')) {
    const d = (depts[u.department || 'Unassigned'] ||= { people: 0, points: 0, given: 0, received: 0, done: 0, total: 0 });
    d.people++; d.points += u.points || 0;
    d.given += D.posts.filter((p) => p.type === 'recognition' && p.authorId === u.id).length;
    d.received += D.posts.filter((p) => p.toUserId === u.id).length;
    const as = D.assignments.filter((a) => a.userId === u.id); d.total += as.length; d.done += as.filter((a) => a.status === 'completed').length;
  }
  return `${hero({ title: 'Reports', subtitle: 'Engagement by department. Export to CSV for your own analysis.', action: `<button class="btn primary big" data-act="csv">Download CSV</button>` })}
  <section class="card panel"><div class="card inner table-wrap"><table class="table" id="report"><thead><tr><th>Department</th><th>People</th><th>Points balance</th><th>Recognitions given</th><th>Recognitions received</th><th>Training completion</th></tr></thead><tbody>
  ${Object.entries(depts).map(([k, d]) => `<tr><td><b>${esc(k)}</b></td><td>${d.people}</td><td>${fmt(d.points)}</td><td>${d.given}</td><td>${d.received}</td><td>${d.total ? Math.round((d.done / d.total) * 100) + '%' : '–'}</td></tr>`).join('') || `<tr><td colspan="6">${empty('📊', 'Add employees to see engagement by department')}</td></tr>`}</tbody></table></div></section>`;
}

// ---------- Settings ----------
function settings() {
  const b = D.client.branding, r = D.client.recognition, po = D.client.pageOverrides || {}, rw = D.client.rewards || {}, bk = bank();
  const pages = { home: 'Employee Home', rewards: 'Fun Rewards', games: 'Fun & Games', train: 'The Fun Train', fluence: 'FunFluence' };
  return `${hero({ title: 'Settings', subtitle: 'Your company’s look, points, rewards and page text. Feature switches are managed by FunIntended.' })}
  <form class="card" data-form="settings"><h3 class="mb">Branding</h3><div class="form-grid">${field('Company display name', input('companyName', b.companyName))}${field('Logo URL', input('logoUrl', b.logoUrl, 'placeholder="https://…/logo.png"'))}${field('Button color', input('primaryColor', b.primaryColor, 'type="color"'))}${field('Navigation color', input('accentColor', b.accentColor, 'type="color"'))}</div>
  <h3 class="mt mb">Points &amp; billing</h3><div class="form-grid">${field('Points bought automatically on the 1st of each month', input('monthlyPoints', bk.monthlyPoints || 0, 'type="number" min="0" step="500"'), 'Charged to the card on file. The dashboard turns red when fewer than 2,000 points are left. You can buy more any time.')}
  ${field('Max points per recognition', input('maxPerRecognition', r.maxPerRecognition, 'type="number" min="0"'))}</div>
  <h3 class="mt mb">Recognition</h3><div class="form-grid">${field('Company values (comma separated)', input('values', (r.values || []).join(', ')))}</div>
  <h3 class="mt mb">Completion rewards</h3><p class="muted mb" style="font-size:13px">Points people earn automatically, paid from the company points bank. Set any of them to 0 to turn it off.</p>
  <div class="form-grid">${field('Finishing a training', input('rw_training', rw.training ?? 20, 'type="number" min="0"'), 'You can also set points per course when you add your own training.')}
  ${field('Playing a game', input('rw_game', rw.game ?? 20, 'type="number" min="0"'), 'Once per game per day')}${field('…when they score at least', input('rw_gameMinScore', rw.gameMinScore ?? 100, 'type="number" min="0"'))}
  ${field('Completing a mentorship session', input('rw_mentorship', rw.mentorship ?? 10, 'type="number" min="0"'), 'Mentor and mentee each earn this')}</div>
  ${toggle('rw_announce', rw.announce !== false, 'Post achievements to the feed (e.g. “Sarah passed HR training and earned 20 points!”)')}
  <h3 class="mt mb">Rewards marketplace</h3><div class="form-grid">${field('Link to the rewards marketplace', input('marketplaceUrl', D.client.marketplaceUrl || '', 'placeholder="https://…"'), 'Where employees shop everything beyond your Company Store. Provided by FunIntended.')}</div>
  <h3 class="mt mb">Page headings</h3><div class="form-grid">${Object.entries(pages).map(([k, l]) => field(`${l} heading`, input(`${k}.title`, po[k]?.title || '', `placeholder="${esc(D.pages[k]?.title || '')}"`)) + field(`${l} subheading`, input(`${k}.subtitle`, po[k]?.subtitle || '', `placeholder="${esc(D.pages[k]?.subtitle || '')}"`))).join('')}</div>
  <button class="btn primary">Save settings</button></form>
  <section class="card mt2"><h3>Your plan</h3><p class="muted mt" style="font-size:14px">Admins allowed: <b>${D.client.adminLimit || 1}</b>. Everyone else is an employee unless you make them a manager.</p><div class="row wrap mt">${Object.entries(D.client.features).map(([k, v]) => `<span class="pill ${v ? 'green' : ''}">${v ? '✓' : '✕'} ${esc(FEATURE_NAMES[k] || k)}</span>`).join('')}</div>
  <div class="row wrap mt">${Object.keys(MODULE_INFO).filter((k) => !F(k)).map((k) => `<button class="btn sm" data-act="addon" data-module="${k}">${icon('plus')} Add ${esc(MODULE_INFO[k][0])}</button>`).join('')}</div></section>`;
}

// Friendly names for the feature switches set in the FunIntended backend (see apps/backend/api/seed.mjs).
const FEATURE_NAMES = { rewards: 'Fun Rewards', games: 'Fun & Games', train: 'The Fun Train', fluence: 'FunFluence', rewardsShop: 'Company Store', gifPosts: 'GIFs in posts',
  celebrations: 'Birthdays & anniversaries', leaderboards: 'Leaderboards', tournaments: 'Weekly tournaments', quizzes: 'Skill quizzes', createTraining: 'Client-created trainings',
  groupSessions: 'Group mentorship sessions', surveyBuilder: 'Survey builder' };

// ---------- actions ----------
const people = () => D.users.filter((u) => u.active !== false && u.role !== 'client_admin');
function recognizeModal(toId = '') {
  const list = D.users.filter((u) => u.active !== false && u.id !== D.me.id && u.role !== 'client_admin');
  const max = Math.min(D.client.recognition?.maxPerRecognition || 250, canGive());
  modal({ title: 'Give Recognition', submitLabel: 'Send recognition',
    body: field('Who are you recognizing?', select('toUserId', [['', 'Choose someone…'], ...list.map((u) => [u.id, u.name])], toId))
      + `<div class="form-grid">${field('Company value', select('value', D.client.recognition?.values || []))}${field('Points', input('points', Math.min(100, max), `type="number" min="0" max="${max}" step="5"`), `${isAdmin() ? 'From the company bank' : 'From your points to give'}: ${fmt(canGive())} left`)}</div>`
      + field('Message', textarea('text', '', 'required placeholder="Say what they did and why it mattered…"')),
    onSubmit: async (v) => { if (!v.toUserId) { toast('Choose who to recognize', true); return false; } await capi('/recognize', { method: 'POST', body: v }); toast('Recognition sent! 🎉'); await refresh(); } });
}
function buyPointsModal() {
  const b = bank();
  modal({ title: 'Buy more points', submitLabel: 'Buy points',
    body: `<p>Your company has <b>${fmt(b.balance)}</b> points left this month. Points you buy now are added right away and charged to the card on file.</p>
    <div class="row wrap mt">${[1000, 2500, 5000, 10000].map((n) => `<label class="toggle" style="border:1px solid #d8dcef;border-radius:10px;padding:8px 14px"><input type="radio" name="pack" value="${n}" ${n === 5000 ? 'checked' : ''} style="width:auto;height:auto;appearance:auto"><span>${fmt(n)}</span></label>`).join('')}</div>
    ${field('Or enter an amount', input('custom', '', 'type="number" min="100" step="100" placeholder="e.g. 3000"'))}`,
    onSubmit: async (v) => { const n = Number(v.custom) || Number(v.pack); await capi('/bank/purchase', { method: 'POST', body: { points: n } }); toast(`${fmt(n)} points added ✓`); await refresh(); } });
}
function go(href) { if (href.startsWith('#')) location.hash = href; }
root.addEventListener('keydown', (e) => { const c = e.target.closest?.('[data-href]'); if (c && (e.key === 'Enter' || e.key === ' ') && e.target === c) { e.preventDefault(); go(c.dataset.href); } });
root.addEventListener('click', async (e) => {
  const el = e.target.closest('[data-act], [data-action="logout"]');
  if (!el) { const card = e.target.closest('[data-href]'); if (card && !e.target.closest('a,button,input,select,label')) go(card.dataset.href); return; }
  if (el.dataset.action === 'logout') { setSession(null); D = null; location.hash = ''; return showLogin(); }
  const { act, id, kind } = el.dataset;
  try {
    if (act === 'add-user') return modal({ title: 'Add employee', wide: true, submitLabel: 'Add and send welcome email', body: userForm(), onSubmit: async (v) => {
      const r = await capi('/users', { method: 'POST', body: userValues(v) });
      modal({ title: `${esc(r.user.name)} was added`, hideSubmit: true, cancelLabel: 'Done', body: inviteResult(r.user, r.invite) }); await refresh(); } });
    if (act === 'edit-user') { const u = D.users.find((x) => x.id === id); return modal({ title: `Edit ${esc(u.name)}`, wide: true, body: userForm(u), onSubmit: async (v) => { await capi(`/users/${id}`, { method: 'PUT', body: userValues(v) }); toast('Saved'); await refresh(); } }); }
    if (act === 'invite') { const u = user(id); const r = await capi(`/users/${id}`, { method: 'POST', body: { action: 'invite' } }); return modal({ title: 'Welcome email', hideSubmit: true, cancelLabel: 'Done', body: inviteResult(u, r.invite) }); }
    if (act === 'del-user') {
      const u = user(id);
      return modal({ title: `Delete ${esc(u.name)}?`, submitLabel: 'Yes, delete permanently',
        body: `<div class="warn-box">⚠️ This permanently removes <b>${esc(u.name)}</b> from your company. It can’t be undone.</div>
        <p class="mt">Their <b>${fmt(u.points)}</b> personal points${u.allowance ? ` and <b>${fmt(u.allowance)}</b> points to give` : ''} will go back into your company points bank. Their past transactions stay in your records.</p>
        ${field(`Type ${u.name.split(' ')[0].toUpperCase()} to confirm`, input('confirm', '', 'required autocomplete="off"'))}`,
        onSubmit: async (v) => { if (v.confirm.trim().toUpperCase() !== u.name.split(' ')[0].toUpperCase()) { toast('The name you typed doesn’t match', true); return false; }
          const r = await capi(`/users/${id}`, { method: 'DELETE' }); toast(`${u.name} deleted. ${fmt(r.pointsReturned)} points returned to the bank.`); location.hash = '#/employees'; await refresh(); } });
    }
    if (act === 'allocate') { const u = user(id); return modal({ title: `Points to give for ${esc(u.name)}`, submitLabel: 'Add points',
      body: `<p>${esc(u.name)} has <b>${fmt(u.allowance)}</b> points left to give. Points come out of the company bank (<b>${fmt(bank().balance)}</b> left).</p>${field('Points to add', input('points', 500, 'type="number" min="1" required'))}`,
      onSubmit: async (v) => { await capi(`/users/${id}`, { method: 'POST', body: { action: 'allocate', points: v.points } }); toast('Points added'); await refresh(); } }); }
    if (act === 'buy-points') return buyPointsModal();
    if (act === 'addon') { const [name, what] = MODULE_INFO[el.dataset.module]; return modal({ title: `Add ${esc(name)}`, submitLabel: 'Request it',
      body: `<p>${esc(name)} adds ${esc(what.toLowerCase())} for your people. We'll contact you with pricing and switch it on once you’re ready.</p>${field('Anything we should know? (optional)', textarea('note', ''))}`,
      onSubmit: async (v) => { await capi('/addons', { method: 'POST', body: { module: el.dataset.module, note: v.note } }); toast('Request sent. We’ll be in touch!'); await refresh(); } }); }
    if (act === 'recognize') return recognizeModal(el.dataset.to);
    if (act === 'add-points') { const p = D.posts.find((x) => x.id === id); const to = user(p.toUserId || p.authorId); return modal({ title: `Add points for ${esc(to.name)}`, submitLabel: 'Add points',
      body: `<p>Adds points to this post. ${isAdmin() ? 'They come from the company bank' : 'They come from your points to give'} (<b>${fmt(canGive())}</b> left).</p>${field('Points', input('points', 25, 'type="number" min="1" required'))}`,
      onSubmit: async (v) => { await capi(`/posts/${id}`, { method: 'POST', body: { action: 'add-points', points: v.points } }); toast('Points added 🎉'); await refresh(); } }); }
    if (act === 'del-post') return modal({ title: 'Delete this post?', submitLabel: 'Delete', body: '<p>The post disappears from everyone’s feed. Any points it gave stay with the person (points are never taken back).</p>',
      onSubmit: async () => { await capi(`/posts/${id}`, { method: 'DELETE' }); toast('Deleted'); await refresh(); } });
    if (act === 'like') { await capi(`/posts/${id}`, { method: 'POST', body: { action: 'like' } }); return refresh(); }
    if (act === 'comment') return modal({ title: 'Add a comment', submitLabel: 'Comment', body: textarea('text', '', 'required'), onSubmit: async (v) => { await capi(`/posts/${id}`, { method: 'POST', body: { action: 'comment', text: v.text } }); await refresh(); } });
    if (act === 'ledger-csv') return downloadLedgerCsv(el.dataset.user);
    if (act === 'cat-add') {
      const extra = kind === 'rewards' ? field('Cost (points)', input('cost', 1000, 'type="number" required')) : kind === 'courses' ? field('Length (minutes)', input('minutes', 20, 'type="number"')) + field('Content URL', input('contentUrl')) + field('Points for finishing', input('rewardPoints', D.client.rewards?.training ?? 20, 'type="number" min="0"')) : field('Game type', select('type', ['trivia', 'scramble', 'memory']));
      return modal({ title: 'Add your own', body: field('Name', input('name', '', 'required')) + field('Description', input('description')) + `<div class="form-grid">${field('Emoji', input('emoji', '⭐'))}${field('Image URL', input('imageUrl'))}</div>` + extra, onSubmit: async (v) => { await capi(`/${kind}`, { method: 'POST', body: v }); toast('Added'); await refresh(); } });
    }
    if (act === 'cat-del') { await capi(`/${kind}/${id}`, { method: 'DELETE' }); toast('Removed'); return refresh(); }
    if (act === 'assign') return modal({ title: 'Assign training', wide: true, submitLabel: 'Assign',
      body: field('Training', select('courseId', catalog.courses.map((c) => [c.id, c.name]))) + field('Due date', input('due', new Date(Date.now() + 14 * 864e5).toISOString().slice(0, 10), 'type="date" required'))
        + `<label style="font-weight:700;color:var(--ink-2)">Assign to</label><div class="fi-cols-3 mt">${people().map((u) => `<label class="toggle"><input type="checkbox" name="users[]" value="${u.id}"><span>${esc(u.name)}</span></label>`).join('')}</div>`,
      onSubmit: async (v) => { if (!v.users?.length) { toast('Pick at least one person', true); return false; } for (const uid of v.users) await capi('/assignments', { method: 'POST', body: { userId: uid, courseId: v.courseId, due: v.due, progress: 0, status: 'not_started' } }); toast(`Assigned to ${v.users.length}`); await refresh(); } });
    if (act === 'unassign') { await capi(`/assignments/${id}`, { method: 'DELETE' }); toast('Removed'); return refresh(); }
    if (act === 'pair') return modal({ title: 'New mentorship pairing', body: `<div class="form-grid">${field('Mentor', select('mentorId', people().map((u) => [u.id, u.name])))}${field('Mentee', select('menteeId', people().map((u) => [u.id, u.name]), people()[1]?.id))}</div>${field('Goal', input('goal', '', 'placeholder="e.g. Grow into a team lead role"'))}${field('Planned sessions', input('totalSessions', 6, 'type="number" min="1"'))}`,
      onSubmit: async (v) => { if (v.mentorId === v.menteeId) { toast('Pick two different people', true); return false; } await capi('/mentorships', { method: 'POST', body: { ...v, startedAt: new Date().toISOString().slice(0, 10), notes: [] } }); toast('Paired'); await refresh(); } });
    if (act === 'unpair') { await capi(`/mentorships/${id}`, { method: 'DELETE' }); toast('Removed'); return refresh(); }
    if (act === 'add-session') return modal({ title: 'Schedule session', body: field('Title', input('title', 'Mentorship session', 'required')) + `<div class="form-grid">${field('Date', input('date', '', 'type="date" required'))}${field('Time', input('time', '14:00', 'type="time"'))}</div>` + field('Suggested prompt', textarea('prompt', '')),
      onSubmit: async (v) => { await capi('/sessions', { method: 'POST', body: { ...v, mentorshipId: id, status: 'scheduled' } }); toast('Scheduled'); await refresh(); } });
    if (act === 'add-group') return modal({ title: 'New group session', body: field('Title', input('title', '', 'required')) + `<div class="form-grid">${field('Date', input('date', '', 'type="date" required'))}${field('Time', input('time', '10:00', 'type="time"'))}</div>` + `<label style="font-weight:700;color:var(--ink-2)">Hosts</label><div class="fi-cols-2 mt">${people().map((u) => `<label class="toggle"><input type="checkbox" name="hostIds[]" value="${u.id}"><span>${esc(u.name)}</span></label>`).join('')}</div>`,
      onSubmit: async (v) => { await capi('/sessions', { method: 'POST', body: { ...v, group: true, attendeeIds: [], status: 'scheduled' } }); toast('Created'); await refresh(); } });
    if (act === 'csv') {
      const rows = [...document.querySelectorAll('#report tr')].map((tr) => [...tr.children].map((td) => `"${td.textContent.replace(/"/g, '""')}"`).join(','));
      const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([rows.join('\n')], { type: 'text/csv' })); a.download = 'funintended-report.csv'; a.click();
    }
  } catch (err) { toast(err.message, true); }
});
root.addEventListener('change', async (e) => {
  try {
    const f = e.target.closest('[data-pf]');
    if (f) { pf[f.dataset.pf] = f.value; return render(); }
    const act = e.target.closest('[data-active]');
    if (act) {
      const u = user(act.dataset.active);
      await capi(`/users/${u.id}`, { method: 'PUT', body: { active: act.checked } });
      toast(act.checked ? `${u.name} switched on` : `${u.name} switched off. They can’t sign in until you switch them back on.`); return refresh();
    }
    const o = e.target.closest('[data-order]');
    if (o) {
      if (o.value === 'Cancelled') {
        const ord = D.orders.find((x) => x.id === o.dataset.order);
        return modal({ title: 'Cancel this order?', submitLabel: 'Cancel and refund', cancelLabel: 'Keep order', body: `<p>${esc(user(ord.userId).name)} gets their <b>${fmt(ord.cost)}</b> points back. This can’t be undone.</p>`,
          onSubmit: async () => { await capi(`/orders/${ord.id}`, { method: 'PATCH', body: { status: 'Cancelled' } }); toast('Order canceled and refunded'); await refresh(); } }).el.addEventListener('click', (ev) => { if (ev.target.closest('[data-close]')) render(); });
      }
      await capi(`/orders/${o.dataset.order}`, { method: 'PATCH', body: { status: o.value } }); toast('Order updated'); return refresh();
    }
    const h = e.target.closest('[data-hide]');
    if (h) {
      const kind = h.dataset.hide;
      const set = new Set(D.client.hidden?.[kind] || []);
      h.checked ? set.delete(h.value) : set.add(h.value);
      await capi('/settings', { method: 'PUT', body: { hidden: { [kind]: [...set] } } });
      toast(h.checked ? 'Now available' : 'Hidden'); return refresh();
    }
  } catch (err) { toast(err.message, true); }
});
root.addEventListener('submit', async (e) => {
  const form = e.target.closest('[data-form="settings"]');
  if (!form) return;
  e.preventDefault();
  const v = formValues(form);
  const pageOverrides = {};
  for (const [k, val] of Object.entries(v)) { const [p, f] = k.split('.'); if (f) { pageOverrides[p] ||= {}; if (val) pageOverrides[p][f] = val; } }
  try {
    await capi('/settings', { method: 'PUT', body: { branding: { companyName: v.companyName, logoUrl: v.logoUrl, primaryColor: v.primaryColor, accentColor: v.accentColor },
      recognition: { values: v.values.split(',').map((s) => s.trim()).filter(Boolean), maxPerRecognition: Number(v.maxPerRecognition) }, pageOverrides,
      bank: { monthlyPoints: Number(v.monthlyPoints) || 0 }, marketplaceUrl: v.marketplaceUrl,
      rewards: { training: v.rw_training, game: v.rw_game, gameMinScore: v.rw_gameMinScore, mentorship: v.rw_mentorship, announce: v.rw_announce } } });
    toast('Saved ✓'); await refresh();
  } catch (err) { toast(err.message, true); }
});

boot();
