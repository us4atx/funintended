// Client Employee Site: Hub + Fun Rewards + Fun & Games + The Fun Train + FunFluence.
import {
  CFG, api, capi, getSession, setSession, ssoLink, esc, fmt, fmtDate, timeAgo, firstName, fill, avatar, tile, donut, icon,
  brandBlock, shell, hero, toast, modal, field, input, textarea, select, empty, renderLogin, currentRoute, onRoute,
} from './shared/fi.js';
import { postCard, normalizePost, badgeMedal, resolveBadge, miniMarkdown } from './shared/feed.js';

const root = document.getElementById('root');
let site = null; // public site info (branding, features, pages)
let D = null; // bootstrap data for the signed-in employee
let H = null; // hub data (newsletter, pulse, surveys, announcements, notices)
let GROUPS = [], BADGES = [], BOARDS = [];
let FG = null; // Fun & Games summary (/fg/home) when that module is installed
const FEED = { posts: [], more: true, loading: false, loaded: false };

// ---------- boot ----------
async function boot() {
  if (!CFG.clientId) { root.innerHTML = `<div class="fi-login"><div class="card"><h1>Not set up yet</h1><p class="sub">This site has no client assigned. Add ?client=demo to the URL.</p></div></div>`; return; }
  try { site = await api(`/site/${CFG.clientId}`); }
  catch (e) { root.innerHTML = `<div class="fi-login"><div class="card"><h1>Site unavailable</h1><p class="sub">${esc(e.message)}</p></div></div>`; return; }
  document.title = `${site.branding.companyName || site.name} · FunIntended`;
  applyBranding(site.branding);
  const welcome = location.hash.match(/^#\/(welcome|reset)\/([^/?]+)/);
  if (welcome) return welcomePage(welcome[2]);
  if (!getSession()) return showLogin();
  try { await reload(); } catch (e) { setSession(null); return showLogin(); }
  startRouting();
}
let routed = false;
const startRouting = () => { if (!routed) { routed = true; onRoute(render); } else render(); };
function applyBranding(b) {
  if (b.primaryColor) document.documentElement.style.setProperty('--orange', b.primaryColor);
  if (b.accentColor) document.documentElement.style.setProperty('--navy-700', b.accentColor);
}
function showLogin(msg = '') {
  renderLogin(root, {
    title: site.branding.companyName || site.name, subtitle: 'Sign in to FunIntended',
    note: (msg ? `<b style="color:var(--red)">${esc(msg)}</b><br>` : '') + `<a href="#" data-act="forgot">Forgot password?</a>`
      + (CFG.clientId === 'demo' ? '<br><br>Demo login: <b>sarah@acme.demo</b> / <b>demo1234</b> (manager: <b>david@acme.demo</b>)' : ''),
    onLogin: async ({ email, password }) => {
      const r = await api('/auth/login', { method: 'POST', body: { email, password, clientId: CFG.clientId } });
      setSession(r); await reload(); startRouting();
    },
  });
}
const soft = (p, fallback) => p.catch(() => fallback);
async function reload() {
  const [d, h, g, b, bo, fg] = await Promise.all([capi('/bootstrap'), soft(capi('/hub'), null), soft(capi('/groups'), []), soft(capi('/badges'), []), soft(capi('/boards'), []), soft(capi('/fg/home'), null)]);
  D = d; H = h; GROUPS = g; BADGES = b; BOARDS = bo; FG = fg;
  site.pages = D.pages; site.features = D.client.features;
}
const F = (k) => site.features?.[k] !== false;
const user = (id) => D.users.find((u) => u.id === id) || (id === D.me?.id ? D.me : null) || { name: 'Former employee' };
const me = () => D.me || {};
const isManager = () => ['manager', 'client_admin'].includes(me().role);
const course = (id) => D.catalogs.courses.find((c) => c.id === id) || { name: 'Course', emoji: '📘' };
const game = (id) => D.catalogs.games.find((g) => g.id === id) || { name: 'Game', emoji: '🎮' };
const company = () => D.client.branding?.companyName || D.client.name;
const givingLeft = () => (me().role === 'client_admin' ? D.client.bank?.balance : me().allowance);

// ---------- layout ----------
const MODULE_NAV = {
  home: [
    { href: '#/', label: 'Home', icon: 'home', id: '' },
    { href: '#/rewards', label: 'Fun Rewards', icon: 'feed', id: 'rewards', feature: 'rewards' },
    { href: '#/train', label: 'The Fun Train', icon: 'book', id: 'train', feature: 'train' },
    { href: '#/games', label: 'Fun & Games', icon: 'game', id: 'games', feature: 'games' },
    { href: '#/fluence', label: 'FunFluence', icon: 'users', id: 'fluence', feature: 'fluence' },
    { section: 'Company' },
    { href: '#/newsletter', label: 'Newsletter', icon: 'clipboard', id: 'newsletter' },
    { href: '#/timeoff', label: 'Time Off', icon: 'calendar', id: 'timeoff' },
    { href: '#/profile', label: 'My Profile', icon: 'user', id: 'profile' },
  ],
  rewards: [
    { href: '#/', label: 'Home', icon: 'home', id: 'home' },
    { href: '#/rewards', label: 'Feed', icon: 'feed', id: '' },
    { href: '#/rewards/store', label: 'Company Store', icon: 'gift', id: 'store', feature: 'rewardsShop' },
    { href: '#/rewards/marketplace', label: 'Marketplace', icon: 'globe', id: 'marketplace' },
    { href: '#/rewards/points', label: 'My Points', icon: 'coins', id: 'points' },
    { href: '#/rewards/trophies', label: 'Trophy Case', icon: 'trophy', id: 'trophies' },
    { href: '#/rewards/celebrations', label: 'Birthdays & Anniversaries', icon: 'cake', id: 'celebrations', feature: 'celebrations' },
    { href: '#/rewards/leaderboard', label: 'Leaderboards', icon: 'chart', id: 'leaderboard', feature: 'leaderboards' },
  ],
  games: [
    { href: '#/', label: 'Home', icon: 'home', id: 'home' },
    { href: '#/games', label: 'Game Library', icon: 'game', id: '' },
    { href: '#/games/progress', label: 'My Progress', icon: 'chart', id: 'progress' },
    { href: '#/games/leaderboard', label: 'Leaderboard', icon: 'trophy', id: 'leaderboard' },
  ],
  train: [
    { href: '#/', label: 'Home', icon: 'home', id: 'home' },
    { href: '#/train', label: 'My Trainings', icon: 'clipboard', id: '' },
    { href: '#/train/library', label: 'Training Library', icon: 'book', id: 'library' },
    { href: '#/train/quiz', label: 'Quiz Your Skills', icon: 'rocket', id: 'quiz', feature: 'quizzes' },
  ],
  fluence: [
    { href: '#/', label: 'Home', icon: 'home', id: 'home' },
    { href: '#/fluence', label: 'My Mentorships', icon: 'heart', id: '' },
    { href: '#/fluence/mentors', label: 'Mentors', icon: 'user', id: 'mentors' },
    { href: '#/fluence/sessions', label: 'Sessions', icon: 'calendar', id: 'sessions' },
  ],
};
const SIDE_BADGE = {
  rewards: ['Fun Rewards', 'Celebrate. Motivate. Retain.'],
  games: ['Fun & Games', 'Play. Compete. Connect.'],
  train: ['The Fun Train', 'Learn. Grow. Advance. Engage.'],
  fluence: ['FunFluence', 'Connect. Learn. Grow.'],
};

function layout(mod, sub, content) {
  let nav = MODULE_NAV[mod].filter((n) => !n.feature || F(n.feature)).map((n) => ({ ...n, active: n.id === (sub || '') }));
  if (mod === 'rewards' && !D.client.marketplaceUrl) nav = nav.map((n) => (n.id === 'marketplace' ? { ...n, label: 'Marketplace (soon)' } : n));
  if (isManager() && D.client.sites?.adminUrl) nav = [...nav, { section: 'Admin' }, { href: ssoLink(D.client.sites.adminUrl), label: 'Management site', icon: 'external' }];
  const top = [{ href: '#/', label: 'Home', active: mod === 'home' }]
    .concat(F('rewards') ? [{ href: '#/rewards', label: 'Rewards', active: mod === 'rewards' }] : [])
    .concat(F('train') ? [{ href: '#/train', label: 'Training', active: mod === 'train' }] : [])
    .concat(F('games') ? [{ href: '#/games', label: 'Games', active: mod === 'games' }] : [])
    .concat(F('fluence') ? [{ href: '#/fluence', label: 'Mentorship', active: mod === 'fluence' }] : []);
  const badge = SIDE_BADGE[mod] ? `<div class="fi-side-badge">${brandBlock(mod).replace('fi-brand', 'fi-brand" style="justify-content:center;padding:0')}<div class="s">${esc(SIDE_BADGE[mod][1])}</div></div>` : '';
  return shell({ brand: brandBlock(mod, mod === 'home' ? D.client.branding.logoUrl : ''), nav, top, chip: esc(company()), user: me(), badge, content });
}

// Fun Rewards no longer has a "Give Recognition" button: recognition happens in the feed composer.
const recognizeBtn = (label = 'Recognize someone') => F('rewards') ? `<a class="btn primary big" href="#/rewards">${icon('plus')} ${esc(label === 'Give Recognition' ? 'Recognize someone' : label)} ${icon('chevron')}</a>` : '';

// ---------- router ----------
function render() {
  if (!D) return;
  const { parts } = currentRoute();
  const [mod = 'home', sub = '', id = ''] = parts;
  const homeish = { newsletter: newsletterPage, survey: surveyPage, profile: profilePage, timeoff: timeOffPage };
  if (homeish[mod]) { root.innerHTML = layout('home', mod, homeish[mod](sub, id)); afterRender(mod, sub); window.scrollTo(0, 0); return; }
  const pages = { home: homePage, rewards: rewardsPage, games: gamesPage, train: trainPage, fluence: fluencePage };
  const fn = pages[mod] && (mod === 'home' || F(mod)) ? pages[mod] : homePage;
  const m = pages[mod] && (mod === 'home' || F(mod)) ? mod : 'home';
  root.innerHTML = layout(m, sub, fn(sub, id));
  afterRender(m, sub, id);
  window.scrollTo(0, 0);
}
function afterRender(mod, sub, id) {
  if (mod === 'rewards' && !sub) initFeed();
  if (mod === 'rewards' && sub === 'post') loadSinglePost(id);
  if (mod === 'rewards' && sub === 'points') loadLedger();
  if (mod === 'newsletter') loadNewsletter(sub);
  if (mod === 'survey') loadSurvey(sub);
  if (mod === 'timeoff') loadTimeOff();
}

// ---------- shared widgets ----------
function pointsCard() {
  const left = givingLeft();
  return `<div class="card"><h3>My Points</h3><div class="row mt"><span style="font-size:30px">🪙</span><span style="font-family:var(--font-display);font-size:34px;font-weight:700">${fmt(me().points)}</span><span class="muted">to spend</span></div>
    ${isManager() && typeof left === 'number' ? `<div class="row mt" style="gap:8px"><span style="font-size:20px">🎁</span><b>${fmt(left)}</b><span class="muted">${me().role === 'client_admin' ? 'left in the company bank' : 'left to give this month'}</span></div>` : ''}
    <a class="btn block mt" href="#/rewards/points">Points History</a></div>`;
}
function leaderboardList(limit = 5, by = 'points') {
  const rows = D.users.filter((u) => u.role !== 'client_admin').map((u) => ({ u, v: by === 'games' ? gameScore(u.id) : u.points || 0 }))
    .sort((a, b) => b.v - a.v).slice(0, limit);
  return `<div class="list">${rows.map((r) => `<div class="item">${avatar(r.u, 'sm')}<span class="grow ellipsis">${esc(r.u.name)}</span><span class="score">${fmt(r.v)}</span></div>`).join('')}</div>`;
}
const gameScore = (uid) => D.results.filter((r) => r.userId === uid).reduce((s, r) => Math.max(s, r.score), 0);
function boardCard(b, limit = 5) {
  return `<div class="card fi-board"><h3>${esc(b.name)}</h3><p class="muted" style="font-size:13px">${esc(b.description || '')}</p><div class="list mt">${b.rows.slice(0, limit).map((r, i) => `<div class="item"><span class="rank">${i + 1}</span>${avatar(user(r.userId), 'sm')}<span class="grow ellipsis">${esc(user(r.userId).name)}</span><span class="score">${fmt(r.value)} <small class="muted">${esc(b.unit || '')}</small></span></div>`).join('') || empty('🏁', 'No one on the board yet')}</div></div>`;
}
function upcomingCelebrations(limit = 4) {
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const next = (d) => { if (!d) return null; const x = new Date(d + 'T12:00:00'); x.setFullYear(today.getFullYear()); if (x < today) x.setFullYear(today.getFullYear() + 1); return x; };
  const items = [];
  for (const u of D.users) {
    if (u.birthday) items.push({ u, kind: 'Birthday', date: next(u.birthday), emoji: '🎂' });
    if (u.hireDate) { const dt = next(u.hireDate); const y = dt.getFullYear() - new Date(u.hireDate).getFullYear(); if (y >= 1) items.push({ u, kind: `${y}-year anniversary`, date: dt, emoji: '🎉' }); }
  }
  return items.filter((x) => x.date).sort((a, b) => a.date - b.date).slice(0, limit);
}
function celebrationsCard(limit = 3) {
  const items = upcomingCelebrations(limit);
  return `<div class="card"><div class="card-head"><h3>Birthdays &amp; Anniversaries</h3><a class="linkbtn" href="#/rewards/celebrations">${icon('chevron')}</a></div><div class="list mt">${items.length ? items.map((x) => `<div class="item">${avatar(x.u, 'sm')}<div class="grow"><b>${esc(x.u.name)}</b><div class="muted" style="font-size:13px">${x.emoji} ${esc(x.kind)}</div></div><span class="muted" style="font-size:13px">${fmtDate(x.date.toISOString())}</span></div>`).join('') : empty('🎈', 'Nothing coming up')}</div></div>`;
}
const feedCtx = () => ({
  me: me(), user, groups: GROUPS, badges: BADGES, apiBase: CFG.apiBase, clientId: CFG.clientId, companyName: company(), logoUrl: D.client.branding.logoUrl,
  canDelete: (p) => isManager() || (p.authorId && p.authorId === me().id),
  canBoost: (p) => isManager() && (p.toUserIds.length || p.groupIds.length) > 0 && p.authorId !== null,
});
// Kept for older callers (Fun Train / FunFluence pages).
const postCardHtml = (p) => postCard(p, feedCtx());

// ---------- HOME HUB ----------
const MOD_STYLE = {
  rewards: { color: '#f97316', icon: '🏆', href: '#/rewards' },
  train: { color: '#3651ad', icon: '🚂', href: '#/train' },
  games: { color: '#8b5cf6', icon: '🎮', href: '#/games' },
  fluence: { color: '#22a35a', icon: '🤝', href: '#/fluence' },
};
const snippet = (s, n = 90) => { s = String(s || '').replace(/\s+/g, ' ').trim(); return s.length > n ? s.slice(0, n - 1) + '…' : s; };
function myMentorship() {
  const mship = D.mentorships.find((m) => m.menteeId === me().id) || D.mentorships.find((m) => m.mentorId === me().id);
  const next = mship && D.sessions.filter((s) => s.mentorshipId === mship.id && s.status === 'scheduled').sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time))[0];
  return { mship, next };
}
const time12 = (t) => { if (!t) return ''; const [h, m] = t.split(':').map(Number); return `${((h + 11) % 12) + 1}:${String(m || 0).padStart(2, '0')} ${h >= 12 ? 'PM' : 'AM'}`; };
function moduleBox(id) {
  const st = MOD_STYLE[id];
  const meta = site.modules.find((m) => m.id === id) || { name: id, tagline: '' };
  const on = F(id);
  const headHtml = `<div class="top"><span class="ico">${st.icon}</span><div><h3>${esc(meta.name)}</h3><div class="tag">${esc(meta.tagline)}</div></div></div>`;
  if (!on) {
    const pitch = { rewards: 'Recognize coworkers and earn points to spend.', train: 'Fun, bite-sized trainings with quizzes and certificates.', games: 'Play games and challenge your coworkers.', fluence: 'Get matched with a mentor who helps you grow.' }[id];
    return `<div class="fi-mod locked" style="--mc:${st.color}" aria-disabled="true"><span class="lock">🔒 Not in your plan yet</span>${headHtml}<p class="muted">${esc(pitch)}</p><p class="muted" style="font-size:13px;margin-top:auto">Want it? Let your manager know!</p></div>`;
  }
  let lines = '', go = 'Open';
  if (id === 'rewards') {
    const mine = (H?.recognized || []).slice(0, 3);
    if (mine.length) lines = `<div class="muted" style="font-size:13px">You were recognized!</div>` + mine.map((p) => `<div class="line">${p.authorId ? avatar(user(p.authorId), 'sm') : '🎉'}<span class="grow"><span class="quote">“${esc(snippet(p.text, 70))}”</span><br><small class="muted">${p.authorId ? `from ${esc(user(p.authorId).name)}` : esc(company())} · ${timeAgo(p.createdAt)}</small></span>${p.points ? `<span class="pill green">+${fmt(p.points)}</span>` : ''}</div>`).join('');
    else lines = D.posts.slice(0, 2).map((p) => `<div class="line">${p.authorId ? avatar(user(p.authorId), 'sm') : '🎉'}<span class="grow">${esc(snippet(p.text, 80))}<br><small class="muted">${p.authorId ? esc(user(p.authorId).name) : esc(company())} · ${timeAgo(p.createdAt)}</small></span></div>`).join('') || '<p class="muted">The feed is quiet. Be the first to post!</p>';
    go = 'Open the feed';
  }
  if (id === 'train') {
    const open = D.assignments.filter((a) => a.userId === me().id && a.status !== 'completed').sort((a, b) => (a.due || '').localeCompare(b.due || ''));
    lines = open.length ? `<div class="muted" style="font-size:13px">You have ${open.length} training${open.length > 1 ? 's' : ''} assigned to you</div>` + open.slice(0, 3).map((a) => `<div class="line"><span>${esc(course(a.courseId).emoji || '📘')}</span><span class="grow ellipsis">${esc(course(a.courseId).name)}</span>${statusPill(a)}</div>`).join('') : '<p class="muted">You’re all caught up on training. 🎉</p>';
    go = open.length ? 'Continue training' : 'Browse trainings';
  }
  if (id === 'games' && FG) {
    const f = FG.featured;
    lines = f ? `<div class="line" style="font-size:17px"><span style="font-size:28px">${esc(f.emoji || '🎮')}</span><span class="grow">Play <b>${esc(f.title)}</b> today!<br><small class="muted">${esc(f.typeName || '')}${f.endAt ? ` · ends ${fmtDate(f.endAt, { weekday: 'short', month: 'short', day: 'numeric' })}` : ''}</small></span></div>` : '<p class="muted">You’re all caught up. New games are on the way!</p>';
    return `<a class="fi-mod" style="--mc:${st.color}" href="${f ? `#/games/play/${encodeURIComponent(f.id)}` : '#/games'}">${headHtml}<div>${lines}</div><span class="go">${f ? 'Play now' : 'Open Fun &amp; Games'} ${icon('chevron')}</span></a>`;
  }
  if (id === 'games') {
    const list = D.catalogs.games;
    const g = list.length ? list[Math.floor(Date.now() / 864e5) % list.length] : null;
    const best = gameScore(me().id);
    lines = g ? `<div class="line" style="font-size:17px"><span style="font-size:28px">${esc(g.emoji || '🎮')}</span><span class="grow">Play <b>${esc(g.name)}</b> today!<br><small class="muted">${esc(g.description || '')}</small></span></div>` : '<p class="muted">New games are on the way.</p>';
    if (best) lines += `<div class="line"><span>🏅</span><span class="grow">Your best score: <b>${fmt(best)}</b></span></div>`;
    go = 'Play now';
  }
  if (id === 'fluence') {
    const { mship, next } = myMentorship();
    if (mship) {
      const other = user(mship.mentorId === me().id ? mship.menteeId : mship.mentorId);
      lines = `<div class="line">${avatar(other, 'sm')}<span class="grow">${mship.mentorId === me().id ? 'Your mentee' : 'Your mentor'}: <b>${esc(other.name)}</b></span></div>`
        + (next ? `<div class="line"><span>📅</span><span class="grow">Your next meeting is on <b>${fmtDate(next.date, { month: 'numeric', day: 'numeric', year: 'numeric' })} at ${esc(time12(next.time))}</b></span></div>` : '<div class="line"><span>📅</span><span class="grow">No meeting scheduled yet</span></div>');
      go = 'Open FunFluence';
    } else {
      lines = H?.mentorInterest ? '<p class="muted">Thanks! We’re finding your mentor match.</p>' : '<p>We need you to fill out a short survey so we can match you with a mentor.</p>';
      go = H?.mentorInterest ? 'Open FunFluence' : 'Take the mentor survey';
    }
  }
  const href = id === 'fluence' && !myMentorship().mship && !H?.mentorInterest ? '#" data-act="mentor-survey' : st.href;
  return `<a class="fi-mod" style="--mc:${st.color}" href="${href}">${headHtml}<div>${lines}</div><span class="go">${esc(go)} ${icon('chevron')}</span></a>`;
}
function todos() {
  const out = [];
  if (H?.pulse?.enabled && !H.pulse.done) out.push({ hot: true, e: '💓', t: '<b>Your weekly pulse survey is ready</b><br><small class="muted">5 quick questions · under 2 minutes' + (H.pulse.points ? ` · earn ${fmt(H.pulse.points)} points` : '') + '</small>', btn: `<button class="btn primary sm" data-act="pulse">Take it</button>` });
  for (const s of (H?.surveys || []).filter((x) => !x.done)) out.push({ e: '📝', t: `<b>${esc(s.title)}</b><br><small class="muted">Anonymous · about ${s.minutes || 15} minutes${s.closesAt ? ` · closes ${fmtDate(s.closesAt)}` : ''}</small>`, btn: `<a class="btn sm" href="#/survey/${esc(s.id)}">Start</a>` });
  if (F('fluence') && !myMentorship().mship && H && !H.mentorInterest) out.push({ e: '🤝', t: '<b>Get matched with a mentor</b><br><small class="muted">Fill out the FunFluence survey so we can find your match</small>', btn: `<button class="btn sm" data-act="mentor-survey">Fill it out</button>` });
  if (me().addressOnFile === false && F('rewardsShop')) out.push({ e: '🏠', t: '<b>Add your home address</b><br><small class="muted">We need it to ship anything you order with your points</small>', btn: `<a class="btn sm" href="#/profile">Add address</a>` });
  if (F('train')) { const today = new Date().toISOString().slice(0, 10); const od = D.assignments.filter((a) => a.userId === me().id && a.status !== 'completed' && a.due && a.due < today).length; if (od) out.push({ hot: true, e: '⏰', t: `<b>${od} overdue training${od > 1 ? 's' : ''}</b>`, btn: `<a class="btn sm" href="#/train">Catch up</a>` }); }
  for (const n of H?.notices || []) out.push({ e: esc(n.emoji || '🔔'), t: esc(n.text), btn: (n.href ? `<a class="btn sm" href="${esc(n.href)}">Open</a>` : '') + `<button class="x" data-act="dismiss-notice" data-id="${esc(n.id)}" aria-label="Dismiss">✕</button>` });
  return out;
}
function homePage() {
  const pg = site.pages.home;
  const month = new Date().toISOString().slice(0, 7);
  const recMonth = (H?.recognized || []).length ? D.posts.filter((p) => p.createdAt.slice(0, 7) === month && normalizePost(p).toUserIds.includes(me().id)).length : 0;
  const left = givingLeft();
  const chips = [
    F('rewards') && `<a class="stat-chip" href="#/rewards/points"><b>${fmt(me().points)}</b><span>points to spend</span></a>`,
    F('rewards') && `<a class="stat-chip" href="#/rewards/trophies"><b>${fmt((me().badges || []).length)}</b><span>badges earned</span></a>`,
    F('rewards') && `<a class="stat-chip" href="#/rewards"><b>${fmt(recMonth)}</b><span>shout-outs this month</span></a>`,
    isManager() && typeof left === 'number' && `<a class="stat-chip" href="#/rewards"><b>${fmt(left)}</b><span>points left to give</span></a>`,
  ].filter(Boolean).join('');
  const t = todos();
  const order = ['rewards', 'train', 'games', 'fluence'];
  const nl = H?.newsletter;
  const pulse = H?.pulse;
  return `<section class="fi-hub-hero"><span class="burst" aria-hidden="true">🎉</span><h1>${fill(pg.title, me())}</h1><p>${esc(pg.subtitle)}</p><div class="stats">${chips}</div></section>
  <div class="fi-grid"><div class="fi-stack">
    ${t.length ? `<section class="card"><div class="card-head"><h3>For you</h3></div><div class="fi-todo">${t.map((x) => `<div class="todo ${x.hot ? 'hot' : ''}"><span class="e">${x.e}</span><span class="grow">${x.t}</span>${x.btn}</div>`).join('')}</div></section>` : ''}
    <div class="fi-modules">${order.map(moduleBox).join('')}</div>
  </div><div class="fi-stack">
    ${(H?.announcements || []).length ? `<div class="card"><h3>📢 Announcements</h3><div class="list mt">${H.announcements.slice(0, 4).map((a) => `<div class="item" style="align-items:flex-start"><span style="font-size:22px">${esc(a.emoji || '📢')}</span><div class="grow"><b>${esc(a.title)}</b>${a.body ? `<div class="ink2" style="font-size:14px">${esc(a.body)}</div>` : ''}${a.linkUrl ? `<a class="linkbtn" href="${esc(a.linkUrl)}" target="_blank" rel="noopener">${esc(a.linkLabel || 'Click here')} ${icon('external')}</a>` : ''}</div></div>`).join('')}</div></div>` : ''}
    <div class="card"><h3>Newsletter</h3>${nl ? `<a class="fi-newsletter-card mt" href="#/newsletter"><span class="cover">${esc(nl.emoji || '📰')}</span><span class="grow"><b>${esc(nl.title)}</b><div class="muted" style="font-size:13px">Published ${fmtDate(nl.publishedAt, { month: 'long', day: 'numeric' })}</div><span class="linkbtn">Read it ${icon('chevron')}</span></span></a>` : `<p class="muted mt">No newsletter yet this month.</p>`}</div>
    ${pulse?.enabled ? `<div class="card"><h3>Pulse Survey</h3><div class="fi-health mt">${pulse.health != null ? `<span class="ring" style="--p:${pulse.health}"><span>${pulse.health}%</span></span>` : '<span class="ring" style="--p:0"><span>–</span></span>'}<div><b>${pulse.health != null ? `${esc(company())} is ${pulse.health}% healthy` : 'No results yet'}</b><div class="muted" style="font-size:13px">Based on recent pulse surveys</div></div></div>
      ${pulse.done ? `<p class="mt"><span class="pill green">✓ Done for this week</span> Thanks!</p>` : `<button class="btn primary block mt" data-act="pulse">Take this week’s survey${pulse.points ? ` · +${fmt(pulse.points)} pts` : ''}</button>`}</div>` : ''}
    <div class="card"><div class="card-head"><h3>Time Off</h3><a class="linkbtn" href="#/timeoff">${icon('chevron')}</a></div>
      ${(H?.timeOff || []).slice(0, 3).map((x) => `<div class="item row" style="padding:6px 0"><span class="grow"><b>${esc(x.type)}</b><div class="muted" style="font-size:13px">${fmtDate(x.start)}${x.end && x.end !== x.start ? ` – ${fmtDate(x.end)}` : ''}</div></span>${timeOffPill(x)}</div>`).join('')}
      <button class="btn block mt" data-act="timeoff">Request time off</button></div>
  </div></div>`;
}
const timeOffPill = (x) => ({ approved: '<span class="pill green">Approved</span>', denied: '<span class="pill red">Denied</span>', cancelled: '<span class="pill">Cancelled</span>' }[x.status] || '<span class="pill yellow">Pending</span>');

// ---------- newsletter, surveys, time off, profile ----------
function newsletterPage(id) {
  return `${hero({ title: 'Company Newsletter', subtitle: `What’s new at ${esc(company())}` })}<div class="fi-grid"><section class="card panel" id="nl-main"><div class="fi-spinner"></div></section><div class="fi-stack"><div class="card"><h3>Past issues</h3><div class="list mt" id="nl-list"></div></div></div></div>`;
}
async function loadNewsletter(id) {
  const list = await capi('/newsletters').catch(() => []);
  const cur = list.find((n) => n.id === id) || list[0];
  const main = document.getElementById('nl-main'); if (!main) return;
  main.innerHTML = cur ? `<div class="muted">${fmtDate(cur.publishedAt || cur.createdAt, { month: 'long', day: 'numeric', year: 'numeric' })}</div><h1 style="margin:6px 0 10px">${esc(cur.emoji || '📰')} ${esc(cur.title)}</h1><article class="fi-article">${miniMarkdown(cur.body)}</article>` : empty('📰', 'No newsletters yet. Check back on the 1st!');
  document.getElementById('nl-list').innerHTML = list.map((n) => `<a class="item" href="#/newsletter/${esc(n.id)}" style="text-decoration:none;color:inherit"><span style="font-size:22px">${esc(n.emoji || '📰')}</span><span class="grow"><b>${esc(n.title)}</b><div class="muted" style="font-size:13px">${fmtDate(n.publishedAt || n.createdAt, { month: 'long', year: 'numeric' })}</div></span></a>`).join('') || '<p class="muted">None yet</p>';
}
function surveyPage(id) {
  return `${hero({ title: 'Employee Survey', subtitle: 'Completely anonymous. Your name is never attached to your answers.' })}<section class="card panel" id="survey-main" style="max-width:820px"><div class="fi-spinner"></div></section>`;
}
const SCALE = [['1', '😞', 'Strongly disagree'], ['2', '🙁', 'Disagree'], ['3', '😐', 'Neutral'], ['4', '🙂', 'Agree'], ['5', '😄', 'Strongly agree']];
const scaleInput = (name, labels = SCALE) => `<div class="fi-scale" role="radiogroup">${labels.map(([v, e, l]) => `<label title="${esc(l)}"><input type="radio" name="${name}" value="${v}" required><span>${e}</span><small>${esc(l)}</small></label>`).join('')}</div>`;
async function loadSurvey(id) {
  const el = document.getElementById('survey-main'); if (!el) return;
  try {
    const s = await capi(`/surveys/${id}`);
    if (s.done) { el.innerHTML = empty('💛', 'You already completed this survey. Thank you for your honesty!'); return; }
    el.innerHTML = `<h2>${esc(s.title)}</h2><p class="ink2 mt">${esc(s.description || '')}</p><div class="demo-note mt">🔒 Anonymous. We only record that you finished, separately from your answers, so nobody (not even your admin) can see what you said.</div>
      <form id="survey-form" class="mt">${s.questions.map((q, i) => `<div class="field" style="margin-top:22px"><label>${i + 1}. ${esc(q.text)}${q.required ? ' <span style="color:var(--red)">*</span>' : ''}</label>
        ${q.type === 'scale' ? scaleInput(`q_${q.id}`).replaceAll(' required', q.required ? ' required' : '') : q.type === 'choice' ? (q.options || []).map((o) => `<label class="row"><input type="radio" name="q_${q.id}" value="${esc(o)}" ${q.required ? 'required' : ''}> ${esc(o)}</label>`).join('') : `<textarea class="input" name="q_${q.id}" rows="3" ${q.required ? 'required' : ''}></textarea>`}</div>`).join('')}
        <button class="btn primary big mt" type="submit">Submit anonymously</button></form>`;
    el.querySelector('form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target); const answers = {};
      for (const [k, v] of fd.entries()) answers[k.slice(2)] = v;
      try { await capi(`/surveys/${id}/respond`, { method: 'POST', body: { answers } }); toast('Thank you! Your answers were saved anonymously. 💛'); H = await capi('/hub').catch(() => H); location.hash = '#/'; }
      catch (err) { toast(err.message, true); }
    });
  } catch (e) { el.innerHTML = empty('📝', e.message); }
}
function pulseModal() {
  const p = H?.pulse; if (!p) return;
  const labels = [['1', '😞', 'Not at all'], ['2', '🙁', 'A little'], ['3', '😐', 'Okay'], ['4', '🙂', 'Pretty good'], ['5', '😄', 'Great']];
  modal({ title: '💓 Weekly Pulse Survey', submitLabel: p.points ? `Submit · +${fmt(p.points)} points` : 'Submit', wide: true,
    body: `<p class="muted">On a scale of 1 to 5. Takes under 2 minutes.</p>${p.questions.map((q, i) => `<div class="field" style="margin-top:16px"><label>${i + 1}. ${esc(q)}</label>${scaleInput(`a${i}`, labels)}</div>`).join('')}`,
    onSubmit: async (v) => {
      const answers = p.questions.map((_, i) => Number(v[`a${i}`]));
      if (answers.some((x) => !x)) { toast('Please answer every question', true); return false; }
      const r = await capi('/pulse/respond', { method: 'POST', body: { answers } });
      toast(r.earned ? `Thanks! +${fmt(r.earned)} points 🎉` : 'Thanks for your feedback! 💛');
      await reload(); render();
    } });
}
function timeOffModal() {
  const today = new Date().toISOString().slice(0, 10);
  modal({ title: 'Request time off', submitLabel: 'Send request',
    body: field('Type', select('type', ['Vacation', 'Sick', 'Personal', 'Holiday', 'Bereavement', 'Other'])) + `<div class="form-grid">${field('First day', input('start', today, 'type="date" required'))}${field('Last day', input('end', today, 'type="date" required'))}</div>` + field('Note for your manager (optional)', textarea('note', '', 'rows="2"')),
    onSubmit: async (v) => { await capi('/timeoff', { method: 'POST', body: v }); toast('Request sent to your manager'); await reload(); render(); } });
}
function timeOffPage() {
  return `${hero({ title: 'Time Off', subtitle: 'Request days off and see where your requests stand.', action: `<button class="btn primary big" data-act="timeoff">${icon('plus')} Request time off</button>` })}<section class="card panel"><h2 class="mb">My requests</h2><div class="card inner"><div class="list" id="to-list"><div class="fi-spinner"></div></div></div></section>`;
}
async function loadTimeOff() {
  const list = await capi('/timeoff').catch(() => []);
  const el = document.getElementById('to-list'); if (!el) return;
  el.innerHTML = list.map((x) => `<div class="item"><span style="font-size:22px">${{ Vacation: '🌴', Sick: '🤒', Personal: '🧘', Holiday: '🎄' }[x.type] || '📅'}</span><div class="grow"><b>${esc(x.type)}</b> · ${fmtDate(x.start, { weekday: 'short', month: 'short', day: 'numeric' })}${x.end !== x.start ? ` – ${fmtDate(x.end, { weekday: 'short', month: 'short', day: 'numeric' })}` : ''}<div class="muted" style="font-size:13px">${esc(x.note || '')}${x.reply ? ` · Manager: ${esc(x.reply)}` : ''}</div></div>${timeOffPill(x)}${x.status === 'pending' ? `<button class="btn sm" data-act="timeoff-cancel" data-id="${esc(x.id)}">Cancel</button>` : ''}</div>`).join('') || empty('🌴', 'No requests yet');
}
function profilePage() {
  const u = me(); const a = u.address || {};
  return `${hero({ title: 'My Profile', subtitle: 'Your photo, shipping address and password.' })}
  <div class="fi-cols-2" style="align-items:start">
    <section class="card panel"><h2 class="mb">Photo</h2><div class="row" style="gap:20px">${avatar(u, 'lg')}<div><b style="font-size:20px">${esc(u.name)}</b><div class="muted">${esc(u.title || '')}${u.department ? ` · ${esc(u.department)}` : ''}</div><div class="muted">${esc(u.email)}</div>
      <label class="btn sm mt" style="cursor:pointer">📷 Change photo<input type="file" accept="image/*" data-file="photo" hidden></label></div></div></section>
    <section class="card panel"><h2 class="mb">Home address</h2><p class="muted mb">Needed before you can order from the Company Store, so we know where to ship.</p>
      <form data-form="address">${field('Street address', input('line1', a.line1 || '', 'required autocomplete="address-line1"'))}${field('Apt, suite (optional)', input('line2', a.line2 || '', 'autocomplete="address-line2"'))}
      <div class="form-grid">${field('City', input('city', a.city || '', 'required autocomplete="address-level2"'))}${field('State', input('state', a.state || '', 'required autocomplete="address-level1"'))}</div>${field('ZIP code', input('zip', a.zip || '', 'required autocomplete="postal-code"'))}
      <button class="btn primary" type="submit">Save address</button></form></section>
    <section class="card panel"><h2 class="mb">Change password</h2><form data-form="password">${field('Current password', input('currentPassword', '', 'type="password" required autocomplete="current-password"'))}${field('New password', input('newPassword', '', 'type="password" required minlength="8" autocomplete="new-password"'))}${field('Confirm new password', input('confirm', '', 'type="password" required minlength="8" autocomplete="new-password"'))}<button class="btn primary" type="submit">Update password</button></form></section>
  </div>`;
}
// Shrink a picked image in the browser before uploading (GIFs keep their animation).
function readImage(file, max = 1280, quality = 0.85) {
  return new Promise((resolve, reject) => {
    if (!file || !/^image\//.test(file.type)) return reject(new Error('Choose an image file'));
    const fr = new FileReader();
    fr.onerror = () => reject(new Error('Could not read that file'));
    fr.onload = () => {
      if (file.type === 'image/gif') { if (fr.result.length > 2.4e6) return reject(new Error('That GIF is too big (max about 1.8 MB)')); return resolve(fr.result); }
      const img = new Image();
      img.onload = () => { const s = Math.min(1, max / Math.max(img.width, img.height)); const c = document.createElement('canvas'); c.width = Math.round(img.width * s); c.height = Math.round(img.height * s); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); resolve(c.toDataURL('image/jpeg', quality)); };
      img.onerror = () => reject(new Error('Could not read that image'));
      img.src = fr.result;
    };
    fr.readAsDataURL(file);
  });
}

// ---------- set-password page (invite + reset links) ----------
async function welcomePage(token) {
  let who = null;
  try { who = await api(`/auth/invite?clientId=${encodeURIComponent(CFG.clientId)}&token=${encodeURIComponent(token)}`); }
  catch (e) { root.innerHTML = `<div class="fi-login"><div class="card"><h1>Link expired</h1><p class="sub">${esc(e.message)}</p><a class="btn primary block" href="#/" onclick="location.reload()">Go to sign in</a></div></div>`; return; }
  root.innerHTML = `<div class="fi-login"><form class="card"><h1>Welcome, ${esc(firstName(who.name))}! 👋</h1><p class="sub">Choose a password for ${esc(who.email)}. You’ll use it to sign in to ${esc(site.branding.companyName || site.name)} on FunIntended.</p>
    ${field('New password', input('password', '', 'type="password" required minlength="8" autocomplete="new-password"'))}${field('Confirm password', input('confirm', '', 'type="password" required minlength="8" autocomplete="new-password"'))}
    <button class="btn primary block big" type="submit">Set password and sign in</button><p class="err" style="color:var(--red);margin-top:12px;min-height:20px;text-align:center"></p></form></div>`;
  root.querySelector('form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const f = e.target; const err = f.querySelector('.err');
    if (f.password.value !== f.confirm.value) { err.textContent = 'The passwords don’t match'; return; }
    try {
      const r = await api('/auth/invite', { method: 'POST', body: { clientId: CFG.clientId, token, password: f.password.value } });
      setSession(r); history.replaceState(null, '', location.pathname + location.search + '#/profile'); await reload(); startRouting();
    } catch (x) { err.textContent = x.message; }
  });
}

// ---------- FUN REWARDS ----------
const COMPOSE = { tags: [], gif: '', imageId: '', preview: '', points: '', badgeId: '', value: '', text: '' };
function composerHtml() {
  const c = COMPOSE;
  const tagChips = c.tags.map((t, i) => { const label = t.type === 'group' ? `${GROUPS.find((g) => g.id === t.id)?.emoji || '👥'} ${GROUPS.find((g) => g.id === t.id)?.name || 'Group'}` : user(t.id).name; return `<span class="fi-chip-tag">@${esc(label)}<button type="button" data-act="tag-remove" data-i="${i}" aria-label="Remove ${esc(label)}">×</button></span>`; }).join('');
  const values = D.client.recognition?.values || [];
  const left = givingLeft();
  const award = isManager() && c.tags.length ? `<div class="award"><b>🎁 Reward them</b>
      <label class="row" style="gap:6px">Points each <input class="input" id="c-points" type="number" min="0" step="5" value="${esc(c.points)}" style="width:96px"></label>
      <label class="row" style="gap:6px">Badge <select class="input" id="c-badge"><option value="">None</option>${BADGES.filter((b) => b.available !== false).map((b) => `<option value="${esc(b.id)}" ${c.badgeId === b.id ? 'selected' : ''}>${esc(b.emoji)} ${esc(b.name)}</option>`).join('')}</select></label>
      ${typeof left === 'number' ? `<span class="muted" style="font-size:13px">${fmt(left)} left to give</span>` : ''}</div>` : '';
  return `<div class="card fi-composer composer" id="composer-wrap">
    <div class="row" style="align-items:flex-start;gap:12px">${avatar(me())}<textarea class="input grow" id="composer" placeholder="Write something fun..." rows="2" maxlength="2000">${esc(c.text)}</textarea></div>
    ${tagChips ? `<div class="chips">${tagChips}</div>` : ''}
    ${c.preview || c.gif ? `<div class="preview row"><img src="${esc(c.preview || c.gif)}" alt=""><button class="btn sm ghost" data-act="media-clear">Remove</button></div>` : ''}
    ${award}
    <div class="spread"><div class="tools">
      <span class="fi-tagpop"><button class="btn sm ghost" data-act="tag-open">🏷️ Tag people or groups</button><div class="pop" id="tag-pop" hidden></div></span>
      ${F('gifPosts') ? `<button class="btn sm ghost" data-act="gif">🎞️ GIF</button>` : ''}
      <label class="btn sm ghost" style="cursor:pointer">📷 Photo<input type="file" accept="image/*" data-file="post" hidden></label>
      ${c.tags.length && values.length ? `<select class="input" id="c-value" style="width:auto;padding:6px 10px" aria-label="Company value"><option value="">Company value…</option>${values.map((v) => `<option ${c.value === v ? 'selected' : ''}>${esc(v)}</option>`).join('')}</select>` : ''}
    </div><button class="btn primary" data-act="post">Post</button></div></div>`;
}
function syncCompose() {
  const t = document.getElementById('composer'); if (t) COMPOSE.text = t.value;
  const p = document.getElementById('c-points'); if (p) COMPOSE.points = p.value;
  const b = document.getElementById('c-badge'); if (b) COMPOSE.badgeId = b.value;
  const v = document.getElementById('c-value'); if (v) COMPOSE.value = v.value;
}
function redrawComposer() { syncCompose(); const w = document.getElementById('composer-wrap'); if (w) w.outerHTML = composerHtml(); }
function tagPopHtml(q = '') {
  q = q.toLowerCase();
  const taken = new Set(COMPOSE.tags.map((t) => t.type + t.id));
  const groups = GROUPS.filter((g) => !taken.has('group' + g.id) && g.name.toLowerCase().includes(q)).slice(0, 6);
  const people = D.users.filter((u) => u.id !== me().id && u.active !== false && !taken.has('user' + u.id) && u.name.toLowerCase().includes(q)).slice(0, 12);
  return `<input class="input" id="tag-q" placeholder="Search people or groups" value="${esc(q)}" autocomplete="off">
    ${groups.length ? `<div class="sec">Groups</div>${groups.map((g) => `<button type="button" data-act="tag-add" data-type="group" data-id="${esc(g.id)}"><span style="font-size:22px">${esc(g.emoji || '👥')}</span><span><b>${esc(g.name)}</b><br><small class="muted">${g.memberIds.length} people</small></span></button>`).join('')}` : ''}
    ${people.length ? `<div class="sec">People</div>${people.map((u) => `<button type="button" data-act="tag-add" data-type="user" data-id="${esc(u.id)}">${avatar(u, 'sm')}<span><b>${esc(u.name)}</b><br><small class="muted">${esc(u.title || u.department || '')}</small></span></button>`).join('')}` : ''}
    ${!groups.length && !people.length ? '<p class="muted" style="padding:8px">No matches</p>' : ''}`;
}
function rewardsSide() {
  return `<div class="fi-stack">${pointsCard()}
    ${F('leaderboards') ? BOARDS.slice(0, 2).map((b) => boardCard(b, 3)).join('') : ''}
    ${F('celebrations') ? celebrationsCard() : ''}
  </div>`;
}
function rewardsPage(sub, id) {
  const pg = site.pages.rewards;
  const head = hero({ title: esc(pg.title), subtitle: esc(pg.subtitle), small: esc(pg.body || '') });
  let main = '';
  if (!sub) main = `${composerHtml()}<div class="fi-stack" id="feed"></div><div id="feed-sentinel"><div class="fi-spinner"></div></div>`;
  else if (sub === 'post') main = `<a class="linkbtn" href="#/rewards">← Back to the feed</a><div id="single-post"><div class="fi-spinner"></div></div>`;
  else if (sub === 'store') main = storeHtml();
  else if (sub === 'marketplace') main = marketplaceHtml();
  else if (sub === 'points') main = `<section class="card panel"><div class="card-head"><h2>${esc(me().name)} · Current Points: ${fmt(me().points)}</h2></div><div class="card inner" id="ledger"><div class="fi-spinner"></div></div></section>`;
  else if (sub === 'trophies') main = trophyCaseHtml();
  else if (sub === 'celebrations') main = `<section class="card panel"><h2 class="mb">Birthdays &amp; Anniversaries</h2><p class="ink2 mb">We post a celebration on the feed automatically on the day. Want to add your own note?</p><div class="card inner"><div class="list">${upcomingCelebrations(30).map((x) => `<div class="item">${avatar(x.u)}<div class="grow"><b>${esc(x.u.name)}</b><div class="muted">${x.emoji} ${esc(x.kind)}</div></div><span>${fmtDate(x.date.toISOString(), { weekday: 'short', month: 'short', day: 'numeric' })}</span>${x.u.id !== me().id ? `<button class="btn sm" data-act="celebrate" data-to="${x.u.id}">Celebrate</button>` : ''}</div>`).join('') || empty('🎈', 'Nothing coming up')}</div></div></section>`;
  else if (sub === 'leaderboard') main = `<section class="card panel"><h2>Leaderboards</h2><p class="ink2 mt mb">Chosen by ${esc(company())} to celebrate the things that matter.</p><div class="fi-cols-2">${BOARDS.map((b) => boardCard(b, 10)).join('') || empty('🏁', 'No leaderboards yet')}</div></section>`;
  return `${head}<div class="fi-grid"><div class="fi-stack">${main}</div>${rewardsSide()}</div>`;
}
function storeHtml() {
  const pts = me().points || 0;
  const gate = me().addressOnFile === false;
  const items = D.catalogs.rewards;
  return `<section class="card panel"><div class="card-head"><h2>Company Store</h2><span class="pill blue">${fmt(pts)} points available</span></div>
    ${gate ? `<div class="demo-note mb">🏠 Add your home address before you shop, so we know where to send your goodies. <a href="#/profile"><b>Add address</b></a></div>` : ''}
    <div class="fi-cols-3">${items.map((r) => { const cant = gate || pts < r.cost; return `<div class="card inner fi-store-item ${cant ? 'cant' : ''}">${tile(r)}<h3 class="mt">${esc(r.name)}</h3><p class="muted" style="font-size:14px">${esc(r.description || '')}</p>
      <div class="spread mt"><div><b>${fmt(r.cost)} pts</b>${pts < r.cost ? `<div class="muted" style="font-size:12.5px">${fmt(r.cost - pts)} more to go</div>` : ''}</div><button class="btn primary sm" data-act="redeem" data-id="${esc(r.id)}" ${cant ? 'disabled aria-disabled="true"' : ''}>Redeem</button></div></div>`; }).join('') || empty('🛍️', 'Your admin hasn’t added store items yet')}</div></section>`;
}
function marketplaceHtml() {
  const url = D.client.marketplaceUrl;
  return `<section class="card panel"><h2>Marketplace</h2><p class="ink2 mt">Spend your points on thousands of goods, gift cards and experiences from our partner marketplace.</p>
    <div class="card inner mt center" style="padding:34px">${url ? `<div style="font-size:60px">🛒</div><p class="mt">You have <b>${fmt(me().points)}</b> points to spend.</p><a class="btn primary big mt" href="${esc(url)}" target="_blank" rel="noopener">Open the Marketplace ${icon('external')}</a>` : `<div style="font-size:60px">🛒</div><h3 class="mt">Coming soon</h3><p class="muted mt">The partner marketplace is on its way. Until then, check out the Company Store.</p>${F('rewardsShop') ? '<a class="btn mt" href="#/rewards/store">Go to the Company Store</a>' : ''}`}</div></section>`;
}
function trophyCaseHtml() {
  const ctx = feedCtx();
  const mine = (me().badges || []).map((b) => ({ entry: b, badge: resolveBadge(ctx, b) })).filter((x) => x.badge);
  const grouped = new Map();
  for (const x of mine) { const k = x.entry.badgeId; if (!grouped.has(k)) grouped.set(k, { badge: x.badge, count: 0, first: x.entry.at }); const g = grouped.get(k); g.count++; if (x.entry.at < g.first) g.first = x.entry.at; }
  const earned = [...grouped.values()];
  const locked = BADGES.filter((b) => b.available !== false && !grouped.has(b.id));
  const shelves = []; for (let i = 0; i < earned.length; i += 5) shelves.push(earned.slice(i, i + 5));
  return `<section class="card panel"><div class="card-head"><h2>🏆 My Trophy Case</h2><span class="pill blue">${mine.length} badge${mine.length === 1 ? '' : 's'}</span></div>
    <div class="fi-trophy-case"><div class="glass">
      ${shelves.length ? shelves.map((row) => `<div class="fi-shelf">${row.map((g) => `<div class="fi-trophy">${g.count > 1 ? `<span class="count">×${g.count}</span>` : ''}${badgeMedal(g.badge, 72)}<span class="name">${esc(g.badge.name)}</span><span class="when">${fmtDate(g.first, { month: 'short', year: 'numeric' })}</span></div>`).join('')}</div>`).join('')
        : `<div class="fi-shelf"><p style="color:#fff6e9;text-align:center">Your case is ready for its first trophy! Managers hand out badges for great work.</p></div>`}
    </div></div>
    ${locked.length ? `<h3 class="mt" style="margin-top:22px">Still to earn</h3><div class="row wrap mt" style="gap:18px">${locked.map((b) => `<div class="center" style="width:96px">${badgeMedal(b, 56, 'locked')}<div class="muted" style="font-size:12.5px;margin-top:4px">${esc(b.name)}</div></div>`).join('')}</div>` : ''}
    <p class="muted mt" style="font-size:13px">Badges stay in your case forever, even if you use them for a Company Store reward.</p></section>`;
}
async function loadLedger() {
  const el = document.getElementById('ledger'); if (!el) return;
  let rows = null;
  if (Array.isArray(D.ledger)) rows = D.ledger.filter((x) => x.userId === me().id);
  if (!rows) { // older backend: rebuild from activity
    rows = [
      ...D.posts.map(normalizePost).filter((p) => p.toUserIds.includes(me().id) && p.points).map((p) => ({ at: p.createdAt, account: 'personal', amount: p.points, fromName: p.authorId ? user(p.authorId).name : company(), note: p.value })),
      ...D.results.filter((r) => r.userId === me().id && r.points).map((r) => ({ at: r.createdAt, account: 'personal', amount: r.points, fromName: company(), note: `Played ${game(r.gameId).name}` })),
      ...D.orders.filter((o) => o.userId === me().id).map((o) => ({ at: o.createdAt, account: 'personal', amount: -o.cost, kind: 'store', note: o.name })),
    ];
  }
  rows.sort((a, b) => b.at.localeCompare(a.at));
  const line = (x) => {
    const n = Math.abs(x.amount);
    const why = x.note && !/^(From|Gave) /.test(x.note) ? ` <span class="muted">(${esc(x.note)})</span>` : '';
    if (x.kind === 'opening') return `Starting balance: ${fmt(n)} Points`;
    if (x.account === 'allowance') return x.amount >= 0 ? `+${fmt(n)} points to give${why}` : `Gave ${fmt(n)} points to ${esc(x.fromName || 'a coworker')}`;
    if (x.amount >= 0) return `+${fmt(n)} Points from ${esc(x.fromName || company())}${why}`;
    const to = x.kind === 'store' ? `Company Store${x.note ? `: ${esc(x.note)}` : ''}` : x.kind === 'purchase' || x.kind === 'marketplace' ? 'Marketplace' : esc(x.note || 'a purchase');
    return `-${fmt(n)} Points to ${to}`;
  };
  const table = (list) => `<table class="fi-ledger"><tbody>${list.map((x) => `<tr><td class="date">${fmtDate(x.at, { month: 'long', day: 'numeric', year: 'numeric' })}</td><td>${line(x)}</td><td class="amt ${x.amount >= 0 ? 'plus' : 'minus'}">${x.amount >= 0 ? '+' : '−'}${fmt(Math.abs(x.amount))}</td></tr>`).join('')}</tbody></table>`;
  const personal = rows.filter((x) => (x.account || 'personal') === 'personal');
  const allowance = rows.filter((x) => x.account === 'allowance');
  el.innerHTML = `<h3 class="mb">${esc(me().name)}’s Points Transactions</h3>${personal.length ? table(personal) : empty('🪙', 'No point activity yet')}`
    + (isManager() && allowance.length ? `<h3 class="mt mb" style="margin-top:26px">Points I’ve given out</h3>${table(allowance)}` : '');
}

// ----- the endless feed -----
let feedObserver = null;
async function loadMoreFeed() {
  if (FEED.loading || !FEED.more) return;
  FEED.loading = true;
  try {
    const before = FEED.posts.at(-1)?.createdAt || '';
    const r = await capi(`/feed?limit=10${before ? `&before=${encodeURIComponent(before)}` : ''}`);
    const seen = new Set(FEED.posts.map((p) => p.id));
    const fresh = r.posts.filter((p) => !seen.has(p.id));
    FEED.posts.push(...fresh); FEED.more = r.more; FEED.loaded = true;
    const list = document.getElementById('feed');
    if (list) list.insertAdjacentHTML('beforeend', fresh.map((p) => postCard(p, feedCtx())).join(''));
  } catch (e) { toast(e.message, true); FEED.more = false; }
  finally { FEED.loading = false; updateSentinel(); }
}
function updateSentinel() {
  const s = document.getElementById('feed-sentinel'); if (!s) return;
  s.innerHTML = FEED.more ? '<div class="fi-spinner"></div>' : `<div class="fi-feed-end">${FEED.posts.length ? 'You’re all caught up! 🎉' : 'The feed is quiet. Post something fun!'}</div>`;
}
function initFeed() {
  const list = document.getElementById('feed'); if (!list) return;
  if (FEED.loaded) { list.innerHTML = FEED.posts.map((p) => postCard(p, feedCtx())).join(''); updateSentinel(); }
  feedObserver?.disconnect();
  feedObserver = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) loadMoreFeed(); }, { rootMargin: '600px' });
  feedObserver.observe(document.getElementById('feed-sentinel'));
  if (!FEED.loaded) loadMoreFeed();
}
const resetFeed = () => { FEED.posts = []; FEED.more = true; FEED.loaded = false; };
async function loadSinglePost(id) {
  const el = document.getElementById('single-post'); if (!el) return;
  try { const p = await capi(`/feed/${id}`); el.innerHTML = postCard(p, feedCtx()); }
  catch (e) { el.innerHTML = `<div class="card">${empty('🔍', e.message)}</div>`; }
}
function replacePost(p) {
  const i = FEED.posts.findIndex((x) => x.id === p.id); if (i >= 0) FEED.posts[i] = p;
  const el = root.querySelector(`[data-post="${CSS.escape(p.id)}"]`);
  if (el) el.outerHTML = postCard(p, feedCtx());
}
async function submitPost() {
  syncCompose();
  const c = COMPOSE;
  if (!c.text.trim() && !c.gif && !c.imageId) return toast('Write something fun first', true);
  const body = { text: c.text, gif: c.gif, imageId: c.imageId, toUserIds: c.tags.filter((t) => t.type === 'user').map((t) => t.id), groupIds: c.tags.filter((t) => t.type === 'group').map((t) => t.id), value: c.value, points: Number(c.points || 0), badgeId: c.badgeId };
  const p = await capi('/feed', { method: 'POST', body });
  Object.assign(COMPOSE, { tags: [], gif: '', imageId: '', preview: '', points: '', badgeId: '', value: '', text: '' });
  FEED.posts.unshift(p);
  toast(p.toUserIds.length || p.groupIds.length ? 'Posted! We let them know someone said something nice. 🎉' : 'Posted! 🎉');
  if (body.points || body.badgeId) { D = await capi('/bootstrap'); }
  render();
}
function gifModal() {
  const m = modal({ title: 'Add a GIF', hideSubmit: true, cancelLabel: 'Close', wide: true,
    body: `<div id="gif-body"><div class="fi-spinner"></div></div>` });
  const box = m.el.querySelector('#gif-body');
  const pick = (url) => { COMPOSE.gif = url; COMPOSE.imageId = ''; COMPOSE.preview = ''; m.close(); redrawComposer(); };
  const search = async (q = '') => {
    const r = await capi(`/gifs${q ? `?q=${encodeURIComponent(q)}` : ''}`).catch(() => ({ enabled: false }));
    if (!r.enabled) {
      box.innerHTML = `<p class="muted">Paste a link to a GIF (from GIPHY, Tenor, etc.) or upload one from your computer.</p>${field('GIF link', input('gifurl', '', 'placeholder="https://media.giphy.com/…/giphy.gif"'))}<div class="row"><button type="button" class="btn primary" id="gif-use">Use this GIF</button><label class="btn" style="cursor:pointer">Upload a GIF<input type="file" accept="image/gif" data-file="post" hidden></label></div>`;
      box.querySelector('#gif-use').onclick = () => { const u = box.querySelector('[name=gifurl]').value.trim(); if (!/^https:\/\//.test(u)) return toast('Paste a link that starts with https://', true); pick(u); };
      box.querySelector('[data-file]').addEventListener('change', (e) => { m.close(); attachImage(e.target.files[0]); });
      return;
    }
    if (!box.querySelector('#gif-q')) box.innerHTML = `<input class="input mb" id="gif-q" placeholder="Search GIFs" value="${esc(q)}"><div class="fi-gifgrid" id="gif-grid"></div><p class="muted mt" style="font-size:12px">Powered by GIPHY</p>`;
    box.querySelector('#gif-grid').innerHTML = r.results.map((g) => `<button type="button" data-url="${esc(g.url)}"><img src="${esc(g.preview)}" alt="${esc(g.title || 'GIF')}" loading="lazy"></button>`).join('') || '<p class="muted">No GIFs found</p>';
    box.querySelector('#gif-grid').onclick = (e) => { const b = e.target.closest('[data-url]'); if (b) pick(b.dataset.url); };
    let t; box.querySelector('#gif-q').oninput = (e) => { clearTimeout(t); t = setTimeout(() => search(e.target.value), 350); };
  };
  search();
}
async function attachImage(file) {
  try {
    const dataUrl = await readImage(file);
    toast('Uploading…');
    const r = await capi('/media', { method: 'POST', body: { dataUrl } });
    syncCompose(); Object.assign(COMPOSE, { imageId: r.id, preview: dataUrl, gif: '' }); redrawComposer();
  } catch (e) { toast(e.message, true); }
}

// ---------- FUN & GAMES ----------
function gamesPage(sub, id) {
  const pg = site.pages.games;
  const head = hero({ title: esc(pg.title), subtitle: esc(pg.subtitle), action: `<button class="btn primary big" data-act="play" data-id="${D.catalogs.games[0]?.id || ''}">${icon('plus')} ${esc(pg.cta)} ${icon('chevron')}</button>` });
  const myBest = gameScore(me().id);
  const myGamePts = D.results.filter((r) => r.userId === me().id).reduce((s, r) => s + r.points, 0);
  const recent = D.results.slice().sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 4);
  const side = `<div class="fi-stack">
    <div class="card"><h3>My Progress</h3><div class="row mt">${avatar(me(), 'lg').replace('avatar lg', 'avatar')}<div><span style="font-family:var(--font-display);font-size:30px;font-weight:700">${fmt(myBest)}</span> <span class="muted">best score</span><div class="muted">${fmt(myGamePts)} points earned</div></div></div><a class="btn block mt" href="#/games/progress">View Details ${icon('chevron')}</a></div>
    <div class="card"><h3>Challenges Leaderboard</h3><div class="mt">${leaderboardList(5, 'games')}</div><a class="btn block mt" href="#/games/leaderboard">View Full Leaderboard</a></div>
  </div>`;
  let main = '';
  if (!sub) {
    main = `<section class="card panel"><div class="card-head"><h2>Game Library</h2><span class="pill blue">${D.catalogs.games.length} games</span></div>
      <div class="fi-cols-2">${D.catalogs.games.map((g) => `<div class="card inner">${tile(g)}<h3 class="mt">${esc(g.name)}</h3><p class="muted" style="font-size:14px;min-height:40px">${esc(g.description || '')}</p><div class="spread mt"><span class="muted" style="font-size:13px">Up to ${g.points || 100} pts</span><button class="btn primary sm" data-act="play" data-id="${g.id}">Join Now ${icon('chevron')}</button></div></div>`).join('')}</div></section>
      <section class="card panel"><h2 class="mb">Recent Results</h2><div class="card inner"><div class="list">${recent.map((r) => `<div class="item">${tile(game(r.gameId), 'sq')}<div class="grow"><b>${esc(game(r.gameId).name)}</b> <span class="muted" style="font-size:13px">${esc(r.label || '')}</span><div>${esc(user(r.userId).name)} earned +${fmt(r.points)} points</div></div><span class="pill yellow">${fmt(r.score)} score</span></div>`).join('') || empty('🎲', 'No games played yet')}</div></div></section>`;
  } else if (sub === 'progress') {
    const mine = D.results.filter((r) => r.userId === me().id).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    main = `<section class="card panel"><h2 class="mb">My Progress</h2><div class="fi-cols-3 mb"><div class="card inner stat"><div class="k">Games played</div><div class="v">${mine.length}</div></div><div class="card inner stat"><div class="k">Best score</div><div class="v">${fmt(myBest)}</div></div><div class="card inner stat"><div class="k">Points earned</div><div class="v">${fmt(myGamePts)}</div></div></div>
      <div class="card inner"><div class="list">${mine.map((r) => `<div class="item">${tile(game(r.gameId), 'sq')}<span class="grow"><b>${esc(game(r.gameId).name)}</b><div class="muted" style="font-size:13px">${timeAgo(r.createdAt)}</div></span><span>${fmt(r.score)}</span><span class="pill green">+${r.points}</span></div>`).join('') || empty('🎮', 'Play a game to see your progress')}</div></div></section>`;
  } else if (sub === 'leaderboard') {
    main = `<section class="card panel"><h2 class="mb">Challenges Leaderboard</h2><div class="card inner">${leaderboardList(50, 'games')}</div></section>`;
  }
  return `${head}<div class="fi-grid"><div class="fi-stack">${main}</div>${side}</div>`;
}

// ---------- THE FUN TRAIN ----------
function statusPill(a) {
  const today = new Date().toISOString().slice(0, 10);
  if (a.status === 'completed') return '<span class="pill green">Completed</span>';
  if (a.due < today) return '<span class="pill red">Overdue</span>';
  if (a.due === today) return '<span class="pill orange">Due Today</span>';
  if (a.status === 'pending') return '<span class="pill yellow">Pending</span>';
  if (a.status === 'in_progress') return '<span class="pill blue">In progress</span>';
  return '<span class="pill">Not Started</span>';
}
function trainPage(sub) {
  const pg = site.pages.train;
  const head = hero({ title: esc(pg.title), subtitle: esc(pg.subtitle), action: recognizeBtn(pg.cta) });
  const mine = D.assignments.filter((a) => a.userId === me().id);
  const open = mine.filter((a) => a.status !== 'completed').sort((a, b) => a.due.localeCompare(b.due));
  const done = mine.filter((a) => a.status === 'completed').sort((a, b) => (b.completedAt || '').localeCompare(a.completedAt || ''));
  const today = new Date().toISOString().slice(0, 10);
  const overdue = open.filter((a) => a.due < today).length;
  const pct = mine.length ? (done.length / mine.length) * 100 : 0;
  const side = `<div class="fi-stack">
    <div class="card"><h3>Upskill Your Career!</h3><p class="ink2 mt">${esc(pg.promo || '')}</p><div class="center" style="font-size:80px">🦉</div><a class="btn primary block" href="#/train/library">Browse Trainings ${icon('chevron')}</a></div>
    <div class="card"><h3>Completed vs Overdue</h3><p class="muted" style="font-size:13px">Your assignments</p>${donut(pct, '#22a35a', 'Completed', overdue ? '#f6a13c' : '#e2e5f4')}
      <div class="spread"><span>🟢 Completed</span><b>${done.length}</b></div><div class="spread"><span>🟠 Overdue</span><b>${overdue}</b></div></div>
    ${F('quizzes') ? `<div class="card"><h3>Quiz Your Skills!</h3><p class="ink2 mt">Take a quiz to test your skills and see where you can improve.</p><a class="btn primary block mt" href="#/train/quiz">Start a Quiz ${icon('chevron')}</a></div>` : ''}
  </div>`;
  let main = '';
  if (!sub) {
    main = `<section class="card panel"><h2 class="mb">Assigned Trainings</h2><div class="fi-stack">${open.map((a) => { const c = course(a.courseId); return `<div class="card inner"><div class="row" style="align-items:flex-start"><div class="grow"><h3>${esc(c.name)}</h3><p class="muted">Due: ${fmtDate(a.due, { month: 'long', day: 'numeric' })}</p>
      ${a.progress > 0 ? `<div class="bar mt"><span style="width:${a.progress}%"></span></div>` : ''}<div class="spread mt">${a.progress > 0 ? `<b>${a.progress}%</b>` : statusPill(a)}${a.progress > 0 ? statusPill(a) : ''}<button class="btn ${a.progress > 0 ? 'primary' : ''} sm" data-act="train" data-id="${a.id}">${a.progress > 0 ? 'Continue' : 'Start Now'} ${icon('chevron')}</button></div></div><div style="width:120px">${tile(c)}</div></div></div>`; }).join('') || empty('🎉', 'No open trainings. Nice work!')}</div></section>
      <section class="card panel"><h2 class="mb">Completed Trainings</h2><div class="fi-cols-2">${done.map((a) => `<div class="card inner row"><span style="font-size:22px">✅</span><div><b>${esc(course(a.courseId).name)}</b><div class="muted">${fmtDate(a.completedAt)}</div></div></div>`).join('') || empty('📘', 'Nothing completed yet')}</div></section>`;
  } else if (sub === 'library') {
    main = `<section class="card panel"><h2 class="mb">Training Library</h2><div class="fi-cols-2">${D.catalogs.courses.map((c) => { const a = mine.find((x) => x.courseId === c.id); return `<div class="card inner">${tile(c)}<h3 class="mt">${esc(c.name)}</h3><p class="muted" style="font-size:14px">${esc(c.description || '')}</p><div class="spread mt"><span class="pill">${esc(c.category || 'General')} · ${c.minutes || 15} min</span>${a ? statusPill(a) : `<button class="btn sm primary" data-act="enroll" data-id="${c.id}">Enroll</button>`}</div></div>`; }).join('')}</div></section>`;
  } else if (sub === 'quiz') {
    main = `<section class="card panel"><h2>Quiz Your Skills</h2><p class="ink2 mt mb">Pick a topic. Each quiz is three quick questions.</p><div class="fi-cols-2">${D.catalogs.courses.slice(0, 6).map((c) => `<div class="card inner row">${tile(c, 'sq')}<b class="grow">${esc(c.name)}</b><button class="btn sm primary" data-act="quiz" data-id="${c.id}">Start</button></div>`).join('')}</div></section>`;
  }
  return `${head}<div class="fi-grid"><div class="fi-stack">${main}</div>${side}</div>`;
}

// ---------- FUNFLUENCE ----------
function fluencePage(sub) {
  const pg = site.pages.fluence;
  const head = hero({ title: fill(pg.title, me()), subtitle: esc(pg.subtitle), action: recognizeBtn(pg.cta) });
  const mship = D.mentorships.find((m) => m.menteeId === me().id) || D.mentorships.find((m) => m.mentorId === me().id);
  const sessions = mship ? D.sessions.filter((s) => s.mentorshipId === mship.id) : [];
  const past = sessions.filter((s) => s.status === 'completed').sort((a, b) => b.date.localeCompare(a.date));
  const next = sessions.filter((s) => s.status === 'scheduled').sort((a, b) => a.date.localeCompare(b.date))[0];
  const groups = D.sessions.filter((s) => s.group && s.status === 'scheduled');
  const allMs = D.mentorships.length;
  const completedAll = D.sessions.filter((s) => s.status === 'completed').length;
  const totalAll = D.mentorships.reduce((s, m) => s + (m.totalSessions || 6), 0) || 1;
  const side = `<div class="fi-stack">
    <div class="card"><h3>Stats Dashboard</h3>${donut((completedAll / totalAll) * 100, '#22a35a', `${completedAll} sessions`, '#e2e5f4')}<div class="spread"><span>✅ Active pairings</span><b>${allMs}</b></div><div class="spread"><span>🟡 Sessions done</span><b>${completedAll}</b></div></div>
    ${F('groupSessions') ? `<div class="card"><h3>Upcoming Group Sessions</h3>${groups.map((g) => `<div class="mt"><b>${esc(g.title)}</b><div class="muted" style="font-size:13px">${fmtDate(g.date, { weekday: 'long', month: 'long', day: 'numeric' })}, ${esc(g.time)}</div><div class="row mt">${(g.hostIds || []).map((h) => avatar(user(h), 'sm')).join('')}<span class="muted" style="font-size:13px">${(g.attendeeIds || []).length} attending</span></div>
      <button class="btn primary block mt" data-act="join-group" data-id="${g.id}" ${(g.attendeeIds || []).includes(me().id) ? 'disabled' : ''}>${(g.attendeeIds || []).includes(me().id) ? 'You’re in!' : 'Join Group Session'}</button></div>`).join('') || empty('📅', 'None scheduled')}</div>` : ''}
  </div>`;
  let main = '';
  if (!sub) {
    if (!mship) main = `<section class="card panel">${empty('🤝', 'You don’t have a mentor match yet. Browse mentors to request one.')}<a class="btn primary" href="#/fluence/mentors">Browse Mentors</a></section>`;
    else {
      const other = user(mship.mentorId === me().id ? mship.menteeId : mship.mentorId);
      const days = Math.max(0, Math.floor((Date.now() - new Date(mship.startedAt || Date.now())) / 864e5));
      const months = Math.round(days / 30);
      const paired = days < 7 ? 'Paired this week' : days < 30 ? `Paired for ${Math.floor(days / 7)} week${days >= 14 ? 's' : ''}` : `Paired for ${months} month${months > 1 ? 's' : ''}`;
      main = `<section class="card panel"><h2 class="mb">My Match</h2><div class="card inner"><div class="row" style="align-items:flex-start">${avatar(other, 'lg')}<div class="grow"><h2>${esc(other.name)}</h2><p class="muted">${paired}</p><p class="mt">${esc(other.title || '')}${other.department ? `, ${esc(other.department)} Team` : ''}</p>${mship.goal ? `<p class="mt ink2">🎯 Goal: <b>${esc(mship.goal)}</b></p>` : ''}</div></div>
        <div class="divider"></div><div class="spread"><span>${next ? `Next session: <b>${fmtDate(next.date, { weekday: 'long' })} · ${esc(next.time)}</b>` : 'No session scheduled'}</span>${next ? `<button class="btn primary" data-act="join-session" data-id="${next.id}">Join Session ${icon('chevron')}</button>` : ''}</div></div>
        <div class="card inner mt"><h3>Progress Tracker</h3><p class="muted">${paired}</p><div class="bar warm mt"><span style="width:${(past.length / (mship.totalSessions || 6)) * 100}%"></span></div><p class="mt">Completed Sessions: <b>${past.length}/${mship.totalSessions || 6}</b></p>
        ${next?.prompt ? `<div class="divider"></div><div class="row" style="align-items:flex-start"><span style="font-size:24px">💡</span><div><b>Suggested Prompt for Next Session</b><p class="ink2 mt">${esc(next.prompt)}</p></div></div>` : ''}
        ${next ? `<div class="row mt wrap"><button class="btn" data-act="complete-session" data-id="${next.id}">Mark as Complete</button><button class="btn" data-act="reschedule" data-id="${next.id}">Reschedule ${icon('chevron')}</button></div>` : ''}
        <div class="row mt"><input class="input grow" id="private-note" placeholder="Add private note..."><button class="btn primary" data-act="note" data-id="${mship.id}">Save Note</button></div>
        ${(mship.notes || []).filter((n) => n.userId === me().id).map((n) => `<div class="comment"><div class="bubble">${esc(n.text)} <span class="muted">· ${timeAgo(n.createdAt)}</span></div></div>`).join('')}</div></section>
        <section class="card panel"><h2 class="mb">Past Sessions</h2><div class="card inner"><div class="list">${past.map((s) => `<div class="item"><div class="grow"><b>${fmtDate(s.date, { month: 'long', day: 'numeric' })}</b> <span class="pill green">Completed</span><div>${esc(s.title)}</div></div></div>`).join('') || empty('🗓️', 'No sessions yet')}</div></div></section>`;
    }
  } else if (sub === 'mentors') {
    const mentors = D.users.filter((u) => u.role === 'manager' || D.mentorships.some((m) => m.mentorId === u.id));
    main = `<section class="card panel"><h2 class="mb">Mentors</h2><div class="fi-cols-2">${mentors.map((u) => `<div class="card inner row">${avatar(u)}<div class="grow"><b>${esc(u.name)}</b><div class="muted" style="font-size:13px">${esc(u.title || '')}</div></div><button class="btn sm" data-act="request-mentor" data-id="${u.id}">Request</button></div>`).join('') || empty('🧑‍🏫', 'No mentors listed yet')}</div></section>`;
  } else if (sub === 'sessions') {
    const all = D.sessions.filter((s) => (mship && s.mentorshipId === mship.id) || s.group).sort((a, b) => b.date.localeCompare(a.date));
    main = `<section class="card panel"><h2 class="mb">Sessions</h2><div class="card inner"><div class="list">${all.map((s) => `<div class="item"><div class="grow"><b>${esc(s.title)}</b> ${s.group ? '<span class="pill blue">Group</span>' : ''}<div class="muted">${fmtDate(s.date, { weekday: 'short', month: 'short', day: 'numeric' })} · ${esc(s.time)}</div></div><span class="pill ${s.status === 'completed' ? 'green' : 'yellow'}">${s.status === 'completed' ? 'Completed' : 'Scheduled'}</span></div>`).join('') || empty('📅', 'No sessions')}</div></div></section>`;
  }
  return `${head}<div class="fi-grid"><div class="fi-stack">${main}</div>${side}</div>`;
}

// ---------- mini games (placeholders you can replace with real games) ----------
const TRIVIA = [
  ['What does “KPI” stand for?', ['Key Performance Indicator', 'Known Process Input', 'Key Project Item'], 0],
  ['Which planet is known as the Red Planet?', ['Venus', 'Mars', 'Jupiter'], 1],
  ['How many minutes are in a full day?', ['1,440', '1,240', '2,400'], 0],
  ['What is the most common password mistake?', ['Too long', 'Reusing it everywhere', 'Using symbols'], 1],
  ['Which of these is a phishing red flag?', ['Urgent request for credentials', 'A calendar invite from your team', 'A company newsletter'], 0],
  ['Which ocean is the largest?', ['Atlantic', 'Indian', 'Pacific'], 2],
];
const WORDS = ['TEAMWORK', 'KUDOS', 'MENTOR', 'REWARD', 'TRAINING', 'CELEBRATE'];
function playGame(g) {
  if (g.type === 'scramble') return scramble(g);
  if (g.type === 'memory') return memory(g);
  return trivia(g.name, (score, correct, total) => submitScore(g, score, correct, total));
}
function trivia(title, done) {
  const qs = TRIVIA.slice().sort(() => Math.random() - 0.5).slice(0, 3);
  modal({ title: esc(title), submitLabel: 'Submit answers', body: qs.map((q, i) => `<div class="field"><label>${i + 1}. ${esc(q[0])}</label>${q[1].map((o, j) => `<label class="row"><input type="radio" name="q${i}" value="${j}" required> ${esc(o)}</label>`).join('')}</div>`).join(''),
    onSubmit: (v) => { const correct = qs.filter((q, i) => Number(v[`q${i}`]) === q[2]).length; done(correct * 250, correct, qs.length); } });
}
function scramble(g) {
  const word = WORDS[Math.floor(Math.random() * WORDS.length)];
  let mixed = word; while (mixed === word) mixed = word.split('').sort(() => Math.random() - 0.5).join('');
  const start = Date.now();
  modal({ title: esc(g.name), submitLabel: 'Check', body: `<p class="center" style="font-family:var(--font-display);font-size:38px;letter-spacing:8px">${mixed}</p>${field('Your answer', input('answer', '', 'required autocomplete="off"'))}`,
    onSubmit: (v) => { const ok = v.answer.trim().toUpperCase() === word; const secs = (Date.now() - start) / 1000; submitScore(g, ok ? Math.max(100, Math.round(800 - secs * 10)) : 0, ok ? 1 : 0, 1); } });
}
function memory(g) {
  const faces = ['⭐', '🎯', '🚀', '🎉', '💡', '🏆'];
  const deck = [...faces, ...faces].sort(() => Math.random() - 0.5);
  let open = [], matched = 0, moves = 0;
  const m = modal({ title: esc(g.name), hideSubmit: true, cancelLabel: 'Close', body: `<p class="muted mb">Match all the pairs in as few moves as you can.</p><div id="mem" style="display:grid;grid-template-columns:repeat(4,1fr);gap:8px">${deck.map((f, i) => `<button type="button" class="btn" data-i="${i}" style="height:64px;font-size:28px">?</button>`).join('')}</div>` });
  m.el.querySelector('#mem').addEventListener('click', (e) => {
    const b = e.target.closest('button[data-i]'); if (!b || b.disabled || open.length === 2) return;
    b.textContent = deck[b.dataset.i]; b.disabled = true; open.push(b);
    if (open.length === 2) {
      moves++;
      const [a, c] = open;
      if (deck[a.dataset.i] === deck[c.dataset.i]) { matched++; open = []; if (matched === faces.length) { m.close(); submitScore(g, Math.max(150, 1000 - moves * 40), faces.length, faces.length); } }
      else setTimeout(() => { a.textContent = '?'; c.textContent = '?'; a.disabled = false; c.disabled = false; open = []; }, 700);
    }
  });
}
async function submitScore(g, score, correct, total) {
  try {
    const r = await capi('/play', { method: 'POST', body: { gameId: g.id, score } });
    toast(`${correct}/${total} correct · score ${fmt(score)} · +${r.result.points} points`);
    await reload(); render();
  } catch (e) { toast(e.message, true); }
}

// ---------- actions ----------
function mentorSurvey() {
  const topics = ['Career growth', 'Leadership', 'Communication', 'Problem solving', 'Work-life balance', 'Technical skills', 'Networking', 'Public speaking'];
  modal({ title: '🤝 FunFluence mentor matching', submitLabel: 'Send',
    body: `<p class="ink2">A few quick questions so we can match you with the right person.</p>${field('I’d like to be a…', select('role', [['mentee', 'Mentee (I want a mentor)'], ['mentor', 'Mentor (I want to help someone)'], ['both', 'Both']]))}
      <div class="field"><label>What would you like to focus on?</label><div class="fi-cols-2">${topics.map((t) => `<label class="row"><input type="checkbox" name="topics[]" value="${esc(t)}"> ${esc(t)}</label>`).join('')}</div></div>`,
    onSubmit: async (v) => { await capi('/mentor-interest', { method: 'POST', body: v }); toast('Thanks! We’ll let you know when you’re matched. 🤝'); await reload(); render(); } });
}
function forgotModal() {
  modal({ title: 'Reset your password', submitLabel: 'Email me a link',
    body: field('Your work email', input('email', '', 'type="email" required autocomplete="username"')) + (site.mailEnabled === false ? '<p class="muted">Email isn’t set up for this site yet, so ask your admin to reset your password.</p>' : ''),
    onSubmit: async (v) => { await api('/auth/forgot', { method: 'POST', body: { clientId: CFG.clientId, email: v.email } }); toast('If that email is on file, a reset link is on its way.'); } });
}

root.addEventListener('click', async (e) => {
  if (e.target.closest('.fi-topbar .avatar')) { location.hash = '#/profile'; return; }
  const el = e.target.closest('[data-act], [data-action="logout"]');
  if (!el) { if (!e.target.closest('.fi-tagpop')) document.getElementById('tag-pop')?.setAttribute('hidden', ''); return; }
  if (el.dataset.action === 'logout') { setSession(null); D = null; resetFeed(); location.hash = ''; return showLogin(); }
  const act = el.dataset.act, id = el.dataset.id;
  const postId = el.closest('[data-post]')?.dataset.post;
  if (el.tagName === 'A' && el.getAttribute('href')?.startsWith('#') && ['forgot', 'mentor-survey', 'comment-delete'].includes(act)) e.preventDefault();
  try {
    if (act === 'forgot') return forgotModal();
    if (act === 'pulse') return pulseModal();
    if (act === 'timeoff') return timeOffModal();
    if (act === 'timeoff-cancel') { await capi(`/timeoff/${id}`, { method: 'PATCH', body: { status: 'cancelled' } }); toast('Request cancelled'); await reload(); return render(); }
    if (act === 'mentor-survey') { e.preventDefault(); return mentorSurvey(); }
    if (act === 'dismiss-notice') { await capi('/notices/dismiss', { method: 'POST', body: { id } }); H.notices = H.notices.filter((n) => n.id !== id); return render(); }
    // composer
    if (act === 'tag-open') { const pop = document.getElementById('tag-pop'); const open = pop.hasAttribute('hidden'); if (open) { pop.innerHTML = tagPopHtml(); pop.removeAttribute('hidden'); pop.querySelector('#tag-q').focus(); } else pop.setAttribute('hidden', ''); return; }
    if (act === 'tag-add') { syncCompose(); COMPOSE.tags.push({ type: el.dataset.type, id }); redrawComposer(); return; }
    if (act === 'tag-remove') { syncCompose(); COMPOSE.tags.splice(Number(el.dataset.i), 1); redrawComposer(); return; }
    if (act === 'gif') return gifModal();
    if (act === 'media-clear') { syncCompose(); Object.assign(COMPOSE, { gif: '', imageId: '', preview: '' }); redrawComposer(); return; }
    if (act === 'post') { el.disabled = true; try { await submitPost(); } finally { el.disabled = false; } return; }
    if (act === 'celebrate' || act === 'recognize') { Object.assign(COMPOSE, { tags: el.dataset.to ? [{ type: 'user', id: el.dataset.to }] : [], text: act === 'celebrate' ? `Happy celebration, ${firstName(user(el.dataset.to).name)}! 🎉 ` : '' }); location.hash = '#/rewards'; setTimeout(() => document.getElementById('composer')?.focus(), 50); return; }
    // feed
    if (act === 'react') { const p = await capi(`/feed/${postId}/react`, { method: 'POST', body: { reaction: el.dataset.reaction } }); return replacePost(p); }
    if (act === 'comment-focus') { el.closest('[data-post]').querySelector('.fi-comment-form input')?.focus(); return; }
    if (act === 'comment-delete') { const p = await capi(`/feed/${postId}/uncomment`, { method: 'POST', body: { commentId: el.dataset.comment } }); return replacePost(p); }
    if (act === 'post-delete') return modal({ title: 'Remove this post?', submitLabel: 'Remove', body: '<p>This takes the post off the feed for everyone. Any points already given stay with the people who received them.</p>', onSubmit: async () => { await capi(`/feed/${postId}`, { method: 'DELETE' }); FEED.posts = FEED.posts.filter((p) => p.id !== postId); root.querySelector(`[data-post="${CSS.escape(postId)}"]`)?.remove(); toast('Post removed'); } });
    if (act === 'post-boost') return modal({ title: 'Add points to this post', submitLabel: 'Add points', body: field('Points for each person tagged', input('points', 25, 'type="number" min="1" step="1" required'), typeof givingLeft() === 'number' ? `You have ${fmt(givingLeft())} left to give. Points can never be taken back once given.` : 'Points can never be taken back once given.'), onSubmit: async (v) => { const p = await capi(`/feed/${postId}/points`, { method: 'POST', body: { points: v.points } }); replacePost(p); D = await capi('/bootstrap'); toast('Points added! 🎉'); } });
    if (act === 'redeem') {
      const r = D.catalogs.rewards.find((x) => x.id === id);
      return modal({ title: `Redeem ${esc(r.name)}?`, submitLabel: `Redeem for ${fmt(r.cost)} points`, body: `<p>${esc(r.description || '')}</p><p class="mt">You have <b>${fmt(me().points)}</b> points. After this you’ll have <b>${fmt(me().points - r.cost)}</b>.</p>`,
        onSubmit: async () => {
          try { await capi('/redeem', { method: 'POST', body: { rewardId: id } }); }
          catch (err) { if (/^ADDRESS_REQUIRED/.test(err.message)) { toast('Add your home address first so we know where to ship it.', true); location.hash = '#/profile'; return; } throw err; }
          toast('Order placed! 🎁 It’s in your points history.'); await reload(); location.hash = '#/rewards/points';
        } });
    }
    if (act === 'play') { const g = game(id); if (g.id) playGame(g); return; }
    if (act === 'train') {
      const a = D.assignments.find((x) => x.id === id); const c = course(a.courseId);
      return modal({ title: esc(c.name), submitLabel: a.progress >= 70 ? 'Finish course' : 'Complete next lesson',
        body: `${tile(c)}<p class="mt ink2">${esc(c.description || '')}</p>${c.contentUrl ? `<p class="mt"><a class="btn sm" href="${esc(c.contentUrl)}" target="_blank" rel="noopener">${icon('external')} Open course material</a></p>` : ''}<p class="mt">Lesson ${Math.min(3, Math.floor(a.progress / 34) + 1)} of 3. Work through the material, then mark the lesson complete to save your progress.</p><div class="spread mt"><div class="bar grow"><span style="width:${a.progress}%"></span></div><b style="margin-left:12px">${a.progress}%</b></div>`,
        onSubmit: async () => { await capi(`/assignments/${id}`, { method: 'PATCH', body: { progress: Math.min(100, a.progress + 34) } }); await reload(); render(); } });
    }
    if (act === 'enroll') { await capi('/assignments', { method: 'POST', body: { userId: me().id, courseId: id, due: new Date(Date.now() + 14 * 864e5).toISOString().slice(0, 10), progress: 0, status: 'not_started' } }); toast('Enrolled'); await reload(); return render(); }
    if (act === 'quiz') { const c = course(id); return trivia(`Quiz: ${c.name}`, (score, correct, total) => toast(`You got ${correct} of ${total} right!`)); }
    if (act === 'note') { const text = document.getElementById('private-note').value.trim(); if (!text) return; await capi(`/mentorships/${id}`, { method: 'PATCH', body: { note: text } }); toast('Note saved'); await reload(); return render(); }
    if (act === 'complete-session') { await capi(`/sessions/${id}`, { method: 'PATCH', body: { status: 'completed' } }); toast('Session marked complete'); await reload(); return render(); }
    if (act === 'reschedule') return modal({ title: 'Reschedule session', body: `<div class="form-grid">${field('Date', input('date', '', 'type="date" required'))}${field('Time', input('time', '14:00', 'type="time" required'))}</div>`, onSubmit: async (v) => { await capi(`/sessions/${id}`, { method: 'PATCH', body: v }); await reload(); render(); } });
    if (act === 'join-session') { const s = D.sessions.find((x) => x.id === id); if (s?.meetingUrl) { window.open(s.meetingUrl, '_blank', 'noopener'); return; } return toast('The meeting link will appear here when your mentor adds one.'); }
    if (act === 'join-group') { await capi(`/sessions/${id}`, { method: 'PATCH', body: { join: true } }); toast('You’re signed up!'); await reload(); return render(); }
    if (act === 'request-mentor') return mentorSurvey();
  } catch (err) { toast(err.message, true); }
});

// Typing in the tag search box.
root.addEventListener('input', (e) => {
  if (e.target.id === 'tag-q') { const pop = document.getElementById('tag-pop'); const q = e.target.value; pop.innerHTML = tagPopHtml(q); const i = pop.querySelector('#tag-q'); i.focus(); i.setSelectionRange(q.length, q.length); }
});
// Photo pickers (post photo, profile photo).
root.addEventListener('change', async (e) => {
  const kind = e.target.dataset?.file;
  if (!kind) return;
  const file = e.target.files?.[0]; if (!file) return;
  if (kind === 'post') return attachImage(file);
  if (kind === 'photo') {
    try { const photoUrl = await readImage(file, 320, 0.85); await capi('/me', { method: 'PUT', body: { photoUrl } }); toast('Photo updated'); await reload(); render(); }
    catch (err) { toast(err.message, true); }
  }
});
root.addEventListener('submit', async (e) => {
  const form = e.target;
  if (form.dataset.actForm === 'comment') {
    e.preventDefault();
    const postId = form.closest('[data-post]').dataset.post; const text = form.text.value.trim(); if (!text) return;
    try { const p = await capi(`/feed/${postId}/comment`, { method: 'POST', body: { text } }); replacePost(p); } catch (err) { toast(err.message, true); }
  }
  if (form.dataset.form === 'address') {
    e.preventDefault();
    const address = Object.fromEntries(new FormData(form).entries());
    try { await capi('/me', { method: 'PUT', body: { address } }); toast('Address saved. Happy shopping! 🛍️'); await reload(); render(); } catch (err) { toast(err.message, true); }
  }
  if (form.dataset.form === 'password') {
    e.preventDefault();
    const v = Object.fromEntries(new FormData(form).entries());
    if (v.newPassword !== v.confirm) return toast('The new passwords don’t match', true);
    try { await capi('/me', { method: 'PUT', body: { currentPassword: v.currentPassword, newPassword: v.newPassword } }); form.reset(); toast('Password updated'); } catch (err) { toast(err.message, true); }
  }
});

boot();
