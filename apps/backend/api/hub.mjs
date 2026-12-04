// Employee hub + Fun Rewards feed API.
// Mounted from core.mjs:  /api/c/:clientId/<hub route>   and the public  /api/media/:clientId/:id
//
// Owns (inside each client doc, under doc.hub): newsletters, announcements, weekly pulse survey, annual
// (anonymous) surveys, time-off requests, tag groups, badges, leaderboard metrics, automatic birthday and
// anniversary posts. Also the social feed: posts that tag people or groups, reactions, comments, images/GIFs,
// manager points + badges on posts, and the "someone said something nice about you" email.
//
// Points always move through points.mjs (owned by the manager-site work) when it exists, so the company bank,
// manager allowances and the ledger stay correct. Mail goes through mail.mjs when it exists.
import crypto from 'node:crypto';
import { getDoc, setDoc } from './store.mjs';

class HubError extends Error { constructor(status, msg) { super(msg); this.status = status; } }
const fail = (status, msg) => { throw new HubError(status, msg); };
const need = (ok, msg = 'Not allowed') => { if (!ok) fail(403, msg); };
const uid = (p = '') => p + crypto.randomBytes(6).toString('hex');
const now = () => new Date().toISOString();
const clip = (s, n) => String(s ?? '').slice(0, n);
const strip = (u) => { if (!u) return u; const { passwordHash, address, inviteToken, resetToken, ...rest } = u; return rest; };

// Optional helpers from the manager-site work. Loaded lazily so this file works with or without them.
let pointsLib, mailLib;
async function points() { if (pointsLib === undefined) pointsLib = await import('./points.mjs').catch(() => null); return pointsLib; }
async function mail() { if (mailLib === undefined) mailLib = await import('./mail.mjs').catch(() => null); return mailLib; }

// ---------- defaults ----------
export const REACTIONS = [
  { id: 'like', emoji: '👍', label: 'Like' },
  { id: 'love', emoji: '❤️', label: 'Love' },
  { id: 'laugh', emoji: '😂', label: 'Haha' },
  { id: 'wow', emoji: '❗', label: 'Wow' },
  { id: 'pray', emoji: '🙏', label: 'Thank you' },
];
export const DEFAULT_BADGES = [
  { id: 'b-birthday', name: 'Birthday', emoji: '🥳', color: '#ec4899', description: 'Happy birthday!' },
  { id: 'b-anniversary', name: 'Work Anniversary', emoji: '📅', color: '#3651ad', description: 'Another year on the team.' },
  { id: 'b-attendance', name: 'Perfect Attendance', emoji: '🙋', color: '#22a35a', description: 'Here, every single day.' },
  { id: 'b-top', name: 'Top Performer', emoji: '⭐', color: '#f59e0b', description: 'Went above and beyond.' },
  { id: 'b-mentor', name: 'Mentor', emoji: '🧗', color: '#0ea5e9', description: 'Helped someone else climb higher.' },
  { id: 'b-gamer', name: 'Game Master', emoji: '🎮', color: '#8b5cf6', description: 'Dominated Fun & Games.' },
  { id: 'b-knowledge', name: 'Knowledge Seeker', emoji: '🎓', color: '#f97316', description: 'Always learning.' },
];
const DEFAULT_PULSE = [
  'On a scale of 1 to 5, how happy are you at work this week?',
  'How supported do you feel by your manager?',
  'How manageable was your workload this week?',
  'How recognized do you feel for the work you do?',
  'How likely are you to recommend this company as a place to work?',
];
const DEFAULT_TEMPLATES = {
  birthday: 'From all of us at {company}, we would like to say Happy Birthday to {name}! We hope you have a wonderful day! 🎂',
  anniversary: 'Congratulations to {name} for celebrating {years} {yearWord} at {company}! We are so lucky to have you on our team! 🎉',
};
export const BUILTIN_BOARDS = [
  { id: 'kudos-given', name: 'Kudos Champions', description: 'Most recognitions given this month', unit: 'shout-outs' },
  { id: 'kudos-received', name: 'Most Appreciated', description: 'Most recognitions received this month', unit: 'shout-outs' },
  { id: 'games', name: 'Game High Scores', description: 'Best Fun & Games score', unit: 'pts', feature: 'games' },
  { id: 'training', name: 'Knowledge Seekers', description: 'Trainings completed', unit: 'courses', feature: 'train' },
];

export function ensureHub(doc) {
  const h = (doc.hub ||= {});
  h.newsletters ||= [];
  h.announcements ||= [];
  h.pulse ||= { enabled: true, points: 25, questions: DEFAULT_PULSE.slice() };
  h.pulseResponses ||= [];
  h.surveys ||= [];
  h.surveyResponses ||= [];
  h.timeOff ||= [];
  h.groups ||= [];
  h.badges ||= { custom: [], hidden: [] };
  h.metrics ||= [];
  h.boards ||= ['kudos-given', 'kudos-received'];
  h.celebrations ||= { enabled: true, birthdayPoints: 0, anniversaryPoints: 0, birthdayBadge: 'b-birthday', anniversaryBadge: 'b-anniversary', templates: { ...DEFAULT_TEMPLATES } };
  h.celebrated ||= [];
  h.mentorInterest ||= [];
  h.notices ||= [];
  h.dismissed ||= {};
  return h;
}

// ---------- time helpers (in the client's time zone) ----------
const tz = (doc) => doc.client.timezone || 'America/Chicago';
function localDate(doc, d = new Date()) {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: tz(doc), year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(d).map((x) => [x.type, x.value]));
  return `${p.year}-${p.month}-${p.day}`;
}
export function isoWeek(dateStr) {
  const d = new Date(dateStr + 'T12:00:00Z');
  const day = (d.getUTCDay() + 6) % 7;
  d.setUTCDate(d.getUTCDate() - day + 3);
  const firstThu = new Date(Date.UTC(d.getUTCFullYear(), 0, 4));
  const week = 1 + Math.round(((d - firstThu) / 864e5 - 3 + ((firstThu.getUTCDay() + 6) % 7)) / 7);
  return `${d.getUTCFullYear()}-W${String(week).padStart(2, '0')}`;
}

// ---------- badges ----------
export function badgeCatalog(doc) {
  const h = ensureHub(doc);
  const hidden = new Set(h.badges.hidden || []);
  return [...DEFAULT_BADGES, ...(h.badges.custom || []).map((b) => ({ ...b, custom: true }))].map((b) => ({ ...b, available: !hidden.has(b.id) }));
}
function giveBadge(doc, toUser, badgeId, fromUserId, postId) {
  if (!badgeId) return;
  const b = badgeCatalog(doc).find((x) => x.id === badgeId && x.available) || fail(400, 'That badge is not available');
  toUser.badges ||= [];
  toUser.badges.push({ id: uid('bg-'), badgeId: b.id, fromUserId: fromUserId || null, postId: postId || null, at: now() });
}

// ---------- helpers other modules import (Fun Train, Fun & Games, FunFluence) ----------
// Grant a badge. Pass a catalog badgeId (see DEFAULT_BADGES / admin custom badges), or a module badge with its own
// look: grantBadge(doc, userId, { badgeId: 'fg-first-game', name: 'First Game Played', emoji: '🕹️', color: '#8b5cf6', source: 'games' }).
// Module badges are always allowed (they do not need to be switched on in the catalog). once:true skips duplicates.
// Stored on user.badges[] = { id, badgeId, at, fromUserId, postId, source, name?, emoji?, color?, description? }.
export function grantBadge(doc, userId, { badgeId, name, emoji, color, description, source = 'rewards', fromUserId = null, postId = null, once = true } = {}) {
  const u = doc.users.find((x) => x.id === userId);
  if (!u || !badgeId) return null;
  u.badges ||= [];
  if (once && source !== 'rewards' && u.badges.some((b) => b.badgeId === badgeId)) return null;
  const known = badgeCatalog(doc).find((b) => b.id === badgeId);
  const entry = { id: uid('bg-'), badgeId, at: now(), fromUserId, postId, source };
  if (!known) Object.assign(entry, { name: clip(name || 'Badge', 60), emoji: clip(emoji || '🏅', 8), color: clip(color || '#f97316', 9), description: clip(description, 200) });
  u.badges.push(entry);
  return entry;
}
// Put an automatic post on the Fun Rewards feed (game wins, finished trainings, mentorship milestones).
// postAchievement(doc, { userId, text, points, kind: 'game'|'training'|'mentorship', badgeId, source })
export function postAchievement(doc, { userId, text, points = 0, kind = '', badgeId = '', source = '' }) {
  const post = { id: uid('p-'), type: 'achievement', kind, source, authorId: null, toUserIds: userId ? [userId] : [], groupIds: [], text: clip(text, 1000), points, badgeId, reactions: {}, likes: [], comments: [], createdAt: now() };
  doc.posts.push(post);
  return post;
}
// A notice on people's hub ("Trivia tournament starts Friday!", "New training assigned").
// notify(doc, { userIds: [...] or 'all', emoji, text, href: '#/games', source, until: 'YYYY-MM-DD' })
export function notify(doc, { userIds = 'all', emoji = '🔔', text, href = '', source = '', until = '' }) {
  const h = ensureHub(doc);
  const n = { id: uid('nt-'), userIds, emoji: clip(emoji, 8), text: clip(text, 300), href: clip(href, 300), source, until: clip(until, 10), at: now() };
  h.notices.push(n);
  h.notices = h.notices.slice(-500);
  return n;
}

// ---------- points (through points.mjs when available) ----------
async function award(doc, { fromUserId, toUserId, points: pts, kind, ref, note }) {
  if (!pts) return 0;
  const lib = await points();
  if (lib?.awardPoints) return lib.awardPoints(doc, { fromUserId, toUserId, points: pts, kind, ref, note });
  // Fallback (no points.mjs yet): credit the person and keep a simple ledger.
  const to = doc.users.find((u) => u.id === toUserId);
  if (!to) return 0;
  to.points = (to.points || 0) + pts;
  (doc.ledger ||= []).push({ id: uid('l-'), at: now(), account: 'personal', userId: to.id, userName: to.name, amount: pts, kind, fromId: fromUserId, note, ref });
  return pts;
}
async function companyReward(doc, userId, pts, kind, note, ref) {
  if (!pts) return 0;
  const lib = await points();
  if (lib?.payReward) return lib.payReward(doc, userId, pts, kind, note, ref);
  return award(doc, { fromUserId: null, toUserId: userId, points: pts, kind, ref, note });
}
// How many points this person can still hand out (manager allowance, or the company bank for the admin).
function givingPower(doc, me) {
  if (me.role === 'client_admin') return typeof doc.client.bank?.balance === 'number' ? doc.client.bank.balance : Infinity;
  if (me.role === 'manager') return typeof me.allowance === 'number' ? me.allowance : Infinity;
  return 0;
}

// ---------- mail ----------
function employeeUrl(doc) { return String(doc.client.sites?.employeeUrl || '').replace(/\/$/, ''); }
async function notifyRecognized(doc, recipients, post) {
  const lib = await mail();
  if (!lib?.sendMail) return;
  const company = doc.client.branding?.companyName || doc.client.name;
  const link = `${employeeUrl(doc)}/#/rewards/post/${post.id}`;
  for (const u of recipients) {
    if (!u.email || u.notify?.recognition === false) continue;
    // Deliberately does NOT include what was said: they have to open the feed to read it.
    const html = `<div style="font-family:Arial,sans-serif;max-width:520px;margin:auto;padding:24px;border-radius:16px;background:#f4f2ff">
      <h2 style="color:#1b2559;margin:0 0 8px">Someone said something nice about you! 🎉</h2>
      <p style="color:#3b4371;font-size:16px">Hi ${escHtml(u.name.split(' ')[0])}, you were just celebrated on ${escHtml(company)}'s Fun Rewards feed.</p>
      <p style="margin:24px 0"><a href="${link}" style="background:#f97316;color:#fff;text-decoration:none;padding:12px 22px;border-radius:999px;font-weight:bold">See what they said</a></p>
      <p style="color:#8a8fb0;font-size:12px">FunIntended · ${escHtml(company)}</p></div>`;
    await lib.sendMail({ to: u.email, subject: 'Someone said something nice about you!', html, text: `Someone said something nice about you on Fun Rewards. See what they said: ${link}` }).catch((e) => console.error('mail', e.message));
  }
}
const escHtml = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// ---------- automatic birthday / anniversary posts ----------
// Runs lazily whenever someone opens the hub or the feed, so no scheduler is needed.
// Returns true when it changed the doc.
export async function runCelebrations(doc) {
  const h = ensureHub(doc);
  if (!h.celebrations.enabled || doc.client.features?.celebrations === false) return false;
  const today = localDate(doc);
  const md = today.slice(5);
  const year = Number(today.slice(0, 4));
  const company = doc.client.branding?.companyName || doc.client.name;
  const done = new Set(h.celebrated);
  const made = [];
  for (const u of doc.users) {
    if (u.active === false) continue;
    const events = [];
    if (u.birthday && u.birthday.slice(5) === md) events.push({ kind: 'birthday' });
    if (u.hireDate && u.hireDate.slice(5) === md) {
      const years = year - Number(u.hireDate.slice(0, 4));
      if (years >= 1) events.push({ kind: 'anniversary', years });
    }
    for (const ev of events) {
      const key = `${u.id}:${ev.kind}:${year}`;
      if (done.has(key)) continue;
      done.add(key); h.celebrated.push(key);
      const tpl = h.celebrations.templates?.[ev.kind] || DEFAULT_TEMPLATES[ev.kind];
      const text = tpl.replaceAll('{name}', u.name).replaceAll('{company}', company).replaceAll('{years}', String(ev.years || ''))
        .replaceAll('{yearWord}', ev.years === 1 ? 'year' : 'years').replaceAll('{firstName}', u.name.split(' ')[0]);
      const pts = Number(h.celebrations[`${ev.kind}Points`] || 0);
      const post = { id: uid('p-'), type: 'celebration', kind: ev.kind, authorId: null, toUserIds: [u.id], groupIds: [], text, points: 0, badgeId: '', reactions: {}, likes: [], comments: [], createdAt: now() };
      if (pts) post.points = await companyReward(doc, u.id, pts, ev.kind, ev.kind === 'birthday' ? 'Birthday' : `${ev.years}-year anniversary`, post.id).catch(() => 0);
      const badgeId = h.celebrations[`${ev.kind}Badge`];
      if (badgeId && badgeCatalog(doc).some((b) => b.id === badgeId && b.available)) { giveBadge(doc, u, badgeId, null, post.id); post.badgeId = badgeId; }
      doc.posts.push(post);
      made.push([u, post]);
    }
  }
  h.celebrated = h.celebrated.slice(-2000);
  for (const [u, post] of made) await notifyRecognized(doc, [u], post);
  return made.length > 0;
}

// ---------- feed helpers ----------
export function normalizePost(p) {
  const toUserIds = p.toUserIds || (p.toUserId ? [p.toUserId] : []);
  const reactions = { ...(p.reactions || {}) };
  if (p.likes?.length && !reactions.like) reactions.like = p.likes.slice();
  return { ...p, toUserIds, groupIds: p.groupIds || [], reactions, comments: p.comments || [] };
}
function recipientsOf(doc, post) {
  const ids = new Set(post.toUserIds || []);
  for (const gid of post.groupIds || []) for (const m of doc.hub.groups.find((g) => g.id === gid)?.memberIds || []) ids.add(m);
  return [...ids].map((id) => doc.users.find((u) => u.id === id && u.active !== false)).filter(Boolean);
}
const sortNewest = (a, b) => b.createdAt.localeCompare(a.createdAt);

// ---------- media (photos, memes, GIFs) ----------
const MAX_MEDIA = 2.5 * 1024 * 1024; // characters of data URL
export async function mediaGet(cid, id) {
  const m = await getDoc(`media/${cid}/${id}`);
  if (!m?.dataUrl) return new Response('Not found', { status: 404 });
  const [, type, b64] = m.dataUrl.match(/^data:([^;]+);base64,(.*)$/) || [];
  if (!type) return new Response('Not found', { status: 404 });
  return new Response(Buffer.from(b64, 'base64'), { status: 200, headers: { 'content-type': type, 'cache-control': 'public, max-age=31536000, immutable', 'access-control-allow-origin': '*' } });
}

// ---------- pulse ----------
function pulseHealth(h, weeks) {
  const rows = h.pulseResponses.filter((r) => !weeks || weeks.includes(r.week));
  const vals = rows.flatMap((r) => r.answers).filter((x) => x >= 1 && x <= 5);
  if (!vals.length) return null;
  return Math.round(((vals.reduce((s, x) => s + x, 0) / vals.length - 1) / 4) * 100);
}
function pulseSummary(doc, weekKey) {
  const h = doc.hub;
  const weeks = [...new Set(h.pulseResponses.map((r) => r.week))].sort().reverse();
  const recent = weeks.slice(0, 4);
  const byQuestion = h.pulse.questions.map((q, i) => {
    const vals = h.pulseResponses.filter((r) => r.week === (weeks[0] || weekKey)).map((r) => r.answers[i]).filter(Boolean);
    return { question: q, average: vals.length ? +(vals.reduce((s, x) => s + x, 0) / vals.length).toFixed(2) : null, responses: vals.length };
  });
  return {
    health: pulseHealth(h, recent), latestWeek: weeks[0] || null,
    trend: weeks.slice(0, 8).reverse().map((w) => ({ week: w, health: pulseHealth(h, [w]), responses: h.pulseResponses.filter((r) => r.week === w).length })),
    byQuestion, thisWeekResponses: h.pulseResponses.filter((r) => r.week === weekKey).length,
    eligible: doc.users.filter((u) => u.active !== false).length,
  };
}

// ---------- survey results (anonymous, hidden below 3 responses) ----------
function surveyResults(h, s) {
  const rows = h.surveyResponses.filter((r) => r.surveyId === s.id);
  const enough = rows.length >= 3;
  return {
    survey: s, responses: rows.length, completions: h.surveyCompletions?.filter?.((c) => c.surveyId === s.id).length ?? rows.length,
    hidden: !enough,
    questions: enough ? s.questions.map((q) => {
      const vals = rows.map((r) => r.answers[q.id]).filter((v) => v !== undefined && v !== '');
      if (q.type === 'scale') return { ...q, average: vals.length ? +(vals.reduce((a, b) => a + Number(b), 0) / vals.length).toFixed(2) : null, count: vals.length };
      if (q.type === 'choice') return { ...q, counts: Object.fromEntries((q.options || []).map((o) => [o, vals.filter((v) => v === o).length])) };
      return { ...q, answers: vals.slice().sort(() => Math.random() - 0.5) };
    }) : [],
  };
}

// ---------- the router ----------
// Returns undefined when the route is not a hub route, so core.mjs can carry on.
export async function hubRoutes({ method, body, session, url }, doc, cid, col, id, sub) {
  const HUB = ['notices', 'hub', 'feed', 'media', 'gifs', 'newsletters', 'announcements', 'pulse', 'surveys', 'timeoff', 'groups', 'badges', 'boards', 'metrics', 'celebrations', 'mentor-interest'];
  if (!HUB.includes(col)) return undefined;
  const h = ensureHub(doc);
  const me = doc.users.find((u) => u.id === session.userId);
  const platform = session.role === 'platform';
  const admin = platform || me?.role === 'client_admin';
  const manager = admin || me?.role === 'manager';
  const save = () => setDoc(`client/${doc.client.id}`, doc);
  const today = localDate(doc);
  const week = isoWeek(today);
  if (!me && !platform) fail(403, 'Sign in first');
  if (cid === 'demo' && !h.seeded) { seedHubDemo(doc); await save(); } // existing demo sites pick up the sample hub content

  // ----- the employee hub in one call -----
  if (col === 'hub' && method === 'GET') {
    if (await runCelebrations(doc)) await save();
    const myPosts = doc.posts.map(normalizePost);
    const recognized = myPosts.filter((p) => me && recipientsOf(doc, p).some((u) => u.id === me.id)).sort(sortNewest);
    const nl = h.newsletters.filter((n) => n.published !== false).sort((a, b) => (b.publishedAt || '').localeCompare(a.publishedAt || ''));
    const surveys = h.surveys.filter((s) => s.status === 'open' && (!s.closesAt || s.closesAt >= today));
    return {
      today, week,
      newsletter: nl[0] || null, newsletterCount: nl.length,
      announcements: h.announcements.filter((a) => !a.until || a.until >= today).sort((a, b) => (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0) || b.createdAt.localeCompare(a.createdAt)),
      pulse: { enabled: h.pulse.enabled !== false, points: h.pulse.points || 0, questions: h.pulse.questions, done: !!me && h.pulseResponses.some((r) => r.userId === me.id && r.week === week), health: pulseHealth(h, [...new Set(h.pulseResponses.map((r) => r.week))].sort().reverse().slice(0, 4)) },
      surveys: surveys.map((s) => ({ id: s.id, title: s.title, description: s.description, minutes: s.minutes, closesAt: s.closesAt, questionCount: s.questions.length, done: !!me && (h.surveyCompletions || []).some((c) => c.surveyId === s.id && c.userId === me.id) })),
      timeOff: me ? h.timeOff.filter((t) => t.userId === me.id).sort(sortNewest).slice(0, 5) : [],
      recognized: recognized.slice(0, 3),
      badges: me?.badges?.length || 0,
      mentorInterest: !!me && h.mentorInterest.some((x) => x.userId === me.id),
      notices: me ? h.notices.filter((n) => (n.userIds === 'all' || n.userIds.includes(me.id)) && (!n.until || n.until >= today) && !(h.dismissed[me.id] || []).includes(n.id)).sort(sortNewest).slice(0, 8) : [],
    };
  }

  if (col === 'notices' && method === 'POST' && id === 'dismiss') {
    need(me); h.dismissed[me.id] = [...new Set([...(h.dismissed[me.id] || []), String(body.id)])].slice(-200); await save(); return { ok: true };
  }

  // ----- feed -----
  if (col === 'feed') {
    if (method === 'GET' && !id) {
      if (await runCelebrations(doc)) await save();
      const limit = Math.min(30, Number(url.searchParams.get('limit') || 10));
      const before = url.searchParams.get('before') || '9999';
      const all = doc.posts.filter((p) => p.createdAt < before && !p.deleted).sort(sortNewest);
      return { posts: all.slice(0, limit).map(normalizePost), more: all.length > limit };
    }
    if (method === 'GET' && id) return normalizePost(doc.posts.find((p) => p.id === id) || fail(404, 'That post was removed'));
    if (method === 'POST' && !id) {
      need(me, 'Only employees can post');
      const text = clip(body.text, 2000).trim();
      const toUserIds = [...new Set((body.toUserIds || []).filter((x) => x !== me.id && doc.users.some((u) => u.id === x && u.active !== false)))];
      const groupIds = (body.groupIds || []).filter((g) => h.groups.some((x) => x.id === g));
      if (!text && !body.gif && !body.imageId) fail(400, 'Write something fun first');
      const tagged = toUserIds.length + groupIds.length > 0;
      const pts = Math.max(0, Math.round(Number(body.points || 0)));
      if ((pts || body.badgeId) && !manager) fail(403, 'Only managers can add points or badges');
      if ((pts || body.badgeId) && !tagged) fail(400, 'Tag someone to give points or a badge');
      const max = doc.client.recognition?.maxPerRecognition || 0;
      if (pts && max && pts > max) fail(400, `Up to ${max} points per person`);
      const post = { id: uid('p-'), type: tagged ? 'recognition' : 'post', authorId: me.id, text, gif: clip(body.gif, 500), imageId: clip(body.imageId, 40),
        toUserIds, groupIds, value: clip(body.value, 60), points: 0, badgeId: '', reactions: {}, likes: [], comments: [], createdAt: now() };
      const recips = recipientsOf(doc, post).filter((u) => u.id !== me.id);
      if (pts) {
        if (pts * recips.length > givingPower(doc, me)) fail(400, `You have ${givingPower(doc, me).toLocaleString()} points left to give, and this needs ${(pts * recips.length).toLocaleString()} (${pts} × ${recips.length} people).`);
        for (const u of recips) await award(doc, { fromUserId: me.id, toUserId: u.id, points: pts, kind: 'recognition', ref: post.id, note: post.value || 'Recognition' });
        post.points = pts;
      }
      if (body.badgeId) { for (const u of recips) giveBadge(doc, u, body.badgeId, me.id, post.id); post.badgeId = body.badgeId; }
      doc.posts.push(post);
      await save();
      if (tagged) await notifyRecognized(doc, recips, post);
      return normalizePost(post);
    }
    const post = doc.posts.find((p) => p.id === id) || fail(404, 'Post not found');
    if (method === 'DELETE') {
      need(manager || post.authorId === me?.id, 'You can only remove your own posts');
      // Points already given stay with the people who got them (they are never taken back).
      doc.posts = doc.posts.filter((p) => p.id !== id);
      await save(); return { ok: true };
    }
    if (method === 'POST' && sub === 'react') {
      need(me);
      const r = REACTIONS.find((x) => x.id === body.reaction) || fail(400, 'Unknown reaction');
      post.reactions ||= {};
      if (post.likes?.length && !post.reactions.like) post.reactions.like = post.likes.slice();
      const had = (post.reactions[r.id] || []).includes(me.id);
      for (const k of Object.keys(post.reactions)) post.reactions[k] = post.reactions[k].filter((x) => x !== me.id);
      if (!had) post.reactions[r.id] = [...(post.reactions[r.id] || []), me.id];
      post.likes = post.reactions.like || [];
      await save(); return normalizePost(post);
    }
    if (method === 'POST' && sub === 'comment') {
      need(me);
      const text = clip(body.text, 1000).trim() || fail(400, 'Write a comment first');
      (post.comments ||= []).push({ id: uid('cm-'), userId: me.id, text, createdAt: now() });
      await save(); return normalizePost(post);
    }
    if (method === 'DELETE' || (method === 'POST' && sub === 'uncomment')) {
      const c = post.comments.find((x) => x.id === body.commentId) || fail(404, 'Comment not found');
      need(manager || c.userId === me?.id);
      post.comments = post.comments.filter((x) => x !== c);
      await save(); return normalizePost(post);
    }
    if (method === 'POST' && sub === 'points') {
      // Managers/admin top up an existing recognition (never take points away).
      need(manager, 'Only managers can add points');
      const pts = Math.max(1, Math.round(Number(body.points || 0)));
      const recips = recipientsOf(doc, normalizePost(post)).filter((u) => u.id !== me?.id);
      if (!recips.length) fail(400, 'Nobody is tagged on this post');
      if (pts * recips.length > givingPower(doc, me)) fail(400, `You have ${givingPower(doc, me).toLocaleString()} points left to give.`);
      for (const u of recips) await award(doc, { fromUserId: me.id, toUserId: u.id, points: pts, kind: 'award-boost', ref: post.id, note: 'Added to a post' });
      post.points = (post.points || 0) + pts;
      (post.boosts ||= []).push({ userId: me.id, points: pts, at: now() });
      await save(); return normalizePost(post);
    }
    fail(404, 'Unknown feed action');
  }

  // ----- media upload -----
  if (col === 'media' && method === 'POST') {
    need(me || platform);
    const dataUrl = String(body.dataUrl || '');
    if (!/^data:image\/(png|jpeg|jpg|gif|webp);base64,/.test(dataUrl)) fail(400, 'Upload a PNG, JPG, GIF or WebP image');
    if (dataUrl.length > MAX_MEDIA) fail(400, 'That image is too big (max about 1.8 MB)');
    const mid = uid('m-');
    await setDoc(`media/${cid}/${mid}`, { dataUrl, by: me?.id || session.userId, at: now() });
    return { id: mid };
  }

  // ----- GIF search (Giphy) when the platform has a key -----
  if (col === 'gifs' && method === 'GET') {
    const key = process.env.FI_GIPHY_KEY;
    if (!key) return { enabled: false, results: [] };
    const q = clip(url.searchParams.get('q') || '', 60);
    const ep = q ? `search?q=${encodeURIComponent(q)}&` : 'trending?';
    const r = await fetch(`https://api.giphy.com/v1/gifs/${ep}api_key=${key}&limit=18&rating=g`).then((x) => x.json()).catch(() => null);
    return { enabled: true, results: (r?.data || []).map((g) => ({ id: g.id, url: g.images?.fixed_height?.url, preview: g.images?.fixed_height_small?.url || g.images?.fixed_height?.url, title: g.title })) };
  }

  // ----- newsletters -----
  if (col === 'newsletters') {
    if (method === 'GET') return (manager ? h.newsletters : h.newsletters.filter((n) => n.published !== false)).slice().sort((a, b) => (b.publishedAt || b.createdAt).localeCompare(a.publishedAt || a.createdAt));
    need(admin, 'Only the company admin can edit newsletters');
    if (method === 'POST') {
      const n = { id: uid('nl-'), title: clip(body.title, 140) || 'Monthly newsletter', month: clip(body.month, 7) || today.slice(0, 7), emoji: clip(body.emoji, 8) || '📰', body: clip(body.body, 30000), published: body.published !== false, createdAt: now() };
      if (n.published) n.publishedAt = now();
      h.newsletters.push(n); await save(); return n;
    }
    const n = h.newsletters.find((x) => x.id === id) || fail(404, 'Newsletter not found');
    if (method === 'PUT') { for (const k of ['title', 'month', 'emoji', 'body', 'published']) if (k in body) n[k] = k === 'published' ? !!body[k] : clip(body[k], k === 'body' ? 30000 : 140); if (n.published && !n.publishedAt) n.publishedAt = now(); await save(); return n; }
    if (method === 'DELETE') { h.newsletters = h.newsletters.filter((x) => x !== n); await save(); return { ok: true }; }
  }

  // ----- announcements -----
  if (col === 'announcements') {
    if (method === 'GET') return h.announcements;
    need(admin, 'Only the company admin can post announcements');
    const fields = (a) => { for (const k of ['title', 'body', 'linkUrl', 'linkLabel', 'until', 'emoji']) if (k in body) a[k] = clip(body[k], k === 'body' ? 2000 : 300); if ('pinned' in body) a.pinned = !!body.pinned; return a; };
    if (method === 'POST') { const a = fields({ id: uid('an-'), emoji: '📢', createdAt: now() }); if (!a.title) fail(400, 'Give the announcement a title'); h.announcements.push(a); await save(); return a; }
    const a = h.announcements.find((x) => x.id === id) || fail(404, 'Announcement not found');
    if (method === 'PUT') { fields(a); await save(); return a; }
    if (method === 'DELETE') { h.announcements = h.announcements.filter((x) => x !== a); await save(); return { ok: true }; }
  }

  // ----- weekly pulse survey -----
  if (col === 'pulse') {
    if (method === 'GET' && id === 'results') { need(manager); return { ...pulseSummary(doc, week), settings: h.pulse }; }
    if (method === 'GET') return { ...h.pulse, week, done: !!me && h.pulseResponses.some((r) => r.userId === me.id && r.week === week) };
    if (method === 'PUT') {
      need(admin, 'Only the company admin can change the pulse survey');
      if ('questions' in body) h.pulse.questions = (body.questions || []).map((q) => clip(q, 200).trim()).filter(Boolean).slice(0, 5);
      if (!h.pulse.questions.length) h.pulse.questions = DEFAULT_PULSE.slice();
      if ('points' in body) h.pulse.points = Math.max(0, Math.round(Number(body.points || 0)));
      if ('enabled' in body) h.pulse.enabled = !!body.enabled;
      await save(); return h.pulse;
    }
    if (method === 'POST' && id === 'respond') {
      need(me, 'Sign in first');
      if (h.pulse.enabled === false) fail(400, 'The pulse survey is turned off');
      if (h.pulseResponses.some((r) => r.userId === me.id && r.week === week)) fail(409, "You've already done this week's pulse survey. Thank you!");
      const answers = h.pulse.questions.map((_, i) => Math.max(1, Math.min(5, Math.round(Number(body.answers?.[i])))));
      if (answers.some((x) => !x)) fail(400, 'Please answer every question');
      h.pulseResponses.push({ id: uid('pr-'), week, userId: me.id, answers, at: now() });
      h.pulseResponses = h.pulseResponses.slice(-20000);
      let earned = 0;
      if (h.pulse.points) earned = await companyReward(doc, me.id, h.pulse.points, 'pulse', `Pulse survey ${week}`, week).catch(() => 0);
      await save(); return { ok: true, earned, points: me.points };
    }
  }

  // ----- annual / in-depth surveys (anonymous) -----
  if (col === 'surveys') {
    h.surveyCompletions ||= [];
    if (method === 'GET' && !id) return manager ? h.surveys.map((s) => ({ ...s, responses: h.surveyResponses.filter((r) => r.surveyId === s.id).length })) : h.surveys.filter((s) => s.status === 'open');
    if (method === 'POST' && !id) {
      need(admin, 'Only the company admin can create surveys');
      const s = { id: uid('sv-'), title: clip(body.title, 140) || 'Annual employee survey', description: clip(body.description, 1000), minutes: Number(body.minutes || 15), closesAt: clip(body.closesAt, 10), status: body.status || 'draft', questions: cleanQuestions(body.questions), createdAt: now() };
      h.surveys.push(s); await save(); return s;
    }
    const s = h.surveys.find((x) => x.id === id) || fail(404, 'Survey not found');
    if (method === 'GET' && sub === 'results') { need(manager); return surveyResults(h, s); }
    if (method === 'GET') {
      if (s.status !== 'open' && !manager) fail(404, 'This survey is closed');
      return { ...s, done: !!me && h.surveyCompletions.some((c) => c.surveyId === s.id && c.userId === me.id) };
    }
    if (method === 'POST' && sub === 'respond') {
      need(me);
      if (s.status !== 'open') fail(400, 'This survey is closed');
      if (h.surveyCompletions.some((c) => c.surveyId === s.id && c.userId === me.id)) fail(409, "You've already completed this survey. Thank you!");
      const answers = {};
      for (const q of s.questions) {
        const v = body.answers?.[q.id];
        if (q.type === 'scale') { const n = Math.round(Number(v)); if (n >= 1 && n <= 5) answers[q.id] = n; }
        else if (q.type === 'choice') { if ((q.options || []).includes(v)) answers[q.id] = v; }
        else if (v) answers[q.id] = clip(v, 4000);
        if (q.required && answers[q.id] === undefined) fail(400, `Please answer: ${q.text}`);
      }
      // Who finished and what they said are stored separately, with no link between them.
      h.surveyCompletions.push({ surveyId: s.id, userId: me.id });
      const at = h.surveyResponses.filter((r) => r.surveyId === s.id).length;
      h.surveyResponses.splice(Math.floor(Math.random() * (at + 1)), 0, { surveyId: s.id, answers });
      await save(); return { ok: true };
    }
    need(admin, 'Only the company admin can change surveys');
    if (method === 'PUT') {
      for (const k of ['title', 'description', 'closesAt', 'status']) if (k in body) s[k] = clip(body[k], k === 'description' ? 1000 : 140);
      if ('minutes' in body) s.minutes = Number(body.minutes || 15);
      if ('questions' in body) { if (h.surveyResponses.some((r) => r.surveyId === s.id)) fail(400, 'People already answered this survey, so its questions are locked'); s.questions = cleanQuestions(body.questions); }
      await save(); return s;
    }
    if (method === 'DELETE') { h.surveys = h.surveys.filter((x) => x !== s); h.surveyResponses = h.surveyResponses.filter((r) => r.surveyId !== s.id); await save(); return { ok: true }; }
  }

  // ----- time off -----
  if (col === 'timeoff') {
    if (method === 'GET') return manager ? h.timeOff.slice().sort(sortNewest) : h.timeOff.filter((t) => t.userId === me?.id).sort(sortNewest);
    if (method === 'POST') {
      need(me);
      const start = clip(body.start, 10), end = clip(body.end, 10) || start;
      if (!/^\d{4}-\d{2}-\d{2}$/.test(start) || end < start) fail(400, 'Choose valid dates');
      const t = { id: uid('to-'), userId: me.id, type: clip(body.type, 40) || 'Vacation', start, end, hours: Number(body.hours || 0) || null, note: clip(body.note, 500), status: 'pending', createdAt: now() };
      h.timeOff.push(t); await save(); return t;
    }
    const t = h.timeOff.find((x) => x.id === id) || fail(404, 'Request not found');
    if (method === 'PATCH') {
      if (body.status === 'cancelled') { need(t.userId === me?.id || manager); t.status = 'cancelled'; }
      else { need(manager, 'Only managers can approve time off'); if (!['approved', 'denied'].includes(body.status)) fail(400, 'Unknown status'); t.status = body.status; t.decidedBy = me?.id || session.userId; t.decidedAt = now(); t.reply = clip(body.reply, 500); }
      await save(); return t;
    }
  }

  // ----- tag groups -----
  if (col === 'groups') {
    if (method === 'GET') return h.groups;
    need(admin, 'Only the company admin can manage groups');
    const memberIds = (ids) => [...new Set((ids || []).filter((x) => doc.users.some((u) => u.id === x)))];
    if (method === 'POST') { const g = { id: uid('gr-'), name: clip(body.name, 80).trim() || fail(400, 'Name the group'), emoji: clip(body.emoji, 8) || '👥', memberIds: memberIds(body.memberIds), createdAt: now() }; h.groups.push(g); await save(); return g; }
    const g = h.groups.find((x) => x.id === id) || fail(404, 'Group not found');
    if (method === 'PUT') { if ('name' in body) g.name = clip(body.name, 80); if ('emoji' in body) g.emoji = clip(body.emoji, 8); if ('memberIds' in body) g.memberIds = memberIds(body.memberIds); await save(); return g; }
    if (method === 'DELETE') { h.groups = h.groups.filter((x) => x !== g); await save(); return { ok: true }; }
  }

  // ----- badges -----
  if (col === 'badges') {
    if (method === 'GET' && id === 'mine') return { catalog: badgeCatalog(doc), mine: me?.badges || [] };
    if (method === 'GET' && id === 'user') { const u = doc.users.find((x) => x.id === sub) || fail(404, 'Not found'); return { catalog: badgeCatalog(doc), badges: u.badges || [] }; }
    if (method === 'GET') return badgeCatalog(doc);
    need(admin, 'Only the company admin can manage badges');
    if (method === 'PUT' && !id) { if (Array.isArray(body.hidden)) h.badges.hidden = body.hidden.map(String); await save(); return badgeCatalog(doc); }
    if (method === 'POST') { const b = { id: uid('b-'), name: clip(body.name, 60).trim() || fail(400, 'Name the badge'), emoji: clip(body.emoji, 8) || '🏅', color: clip(body.color, 9) || '#f97316', description: clip(body.description, 200) }; h.badges.custom.push(b); await save(); return b; }
    if (method === 'DELETE' && id) { h.badges.custom = h.badges.custom.filter((b) => b.id !== id); await save(); return { ok: true }; }
  }

  // ----- leaderboards (admin-chosen; never raw points balances) -----
  if (col === 'boards' && method === 'GET') return leaderboards(doc, today);
  if (col === 'boards' && method === 'PUT') { need(admin); h.boards = (body.boards || []).map(String).slice(0, 6); await save(); return h.boards; }
  if (col === 'metrics') {
    if (method === 'GET') return h.metrics;
    need(manager, 'Only managers can update metrics');
    if (method === 'POST') { need(admin); const m = { id: uid('mt-'), name: clip(body.name, 80).trim() || fail(400, 'Name the metric'), unit: clip(body.unit, 30), lowerIsBetter: !!body.lowerIsBetter, period: clip(body.period, 40) || 'This month', entries: {}, updatedAt: now() }; h.metrics.push(m); h.boards = [...new Set([...h.boards, m.id])].slice(0, 6); await save(); return m; }
    const m = h.metrics.find((x) => x.id === id) || fail(404, 'Metric not found');
    if (method === 'PUT') {
      for (const k of ['name', 'unit', 'period']) if (k in body) m[k] = clip(body[k], 80);
      if ('lowerIsBetter' in body) m.lowerIsBetter = !!body.lowerIsBetter;
      if (body.entries && typeof body.entries === 'object') for (const [k, v] of Object.entries(body.entries)) { if (v === '' || v === null) delete m.entries[k]; else if (doc.users.some((u) => u.id === k)) m.entries[k] = Number(v); }
      m.updatedAt = now(); await save(); return m;
    }
    if (method === 'DELETE') { need(admin); h.metrics = h.metrics.filter((x) => x !== m); h.boards = h.boards.filter((b) => b !== m.id); await save(); return { ok: true }; }
  }

  // ----- celebrations settings -----
  if (col === 'celebrations') {
    if (method === 'GET') return h.celebrations;
    need(admin, 'Only the company admin can change celebrations');
    if (method === 'PUT') {
      const c = h.celebrations;
      if ('enabled' in body) c.enabled = !!body.enabled;
      for (const k of ['birthdayPoints', 'anniversaryPoints']) if (k in body) c[k] = Math.max(0, Math.round(Number(body[k] || 0)));
      for (const k of ['birthdayBadge', 'anniversaryBadge']) if (k in body) c[k] = clip(body[k], 40);
      if (body.templates) c.templates = { ...c.templates, ...Object.fromEntries(Object.entries(body.templates).map(([k, v]) => [k, clip(v, 500) || DEFAULT_TEMPLATES[k]])) };
      await save(); return c;
    }
  }

  // ----- FunFluence teaser: "match me with a mentor" interest list -----
  if (col === 'mentor-interest') {
    if (method === 'GET') { need(manager); return h.mentorInterest; }
    if (method === 'POST') { need(me); if (!h.mentorInterest.some((x) => x.userId === me.id)) h.mentorInterest.push({ userId: me.id, role: clip(body.role, 20) || 'mentee', topics: (body.topics || []).map((t) => clip(t, 60)).slice(0, 8), at: now() }); await save(); return { ok: true }; }
  }

  fail(404, 'Unknown endpoint');
}

function cleanQuestions(list) {
  return (list || []).map((q) => ({ id: q.id || uid('q-'), text: clip(q.text, 400).trim(), type: ['scale', 'text', 'choice'].includes(q.type) ? q.type : 'scale', options: q.type === 'choice' ? (q.options || []).map((o) => clip(o, 100).trim()).filter(Boolean).slice(0, 10) : undefined, required: !!q.required }))
    .filter((q) => q.text).slice(0, 60);
}

function leaderboards(doc, today) {
  const h = doc.hub;
  const month = today.slice(0, 7);
  const people = doc.users.filter((u) => u.active !== false && u.role !== 'client_admin');
  const posts = doc.posts.map(normalizePost).filter((p) => p.type === 'recognition' && p.createdAt.slice(0, 7) === month);
  const top = (rows, lower = false) => rows.filter((r) => r.value > 0 || lower).sort((a, b) => (lower ? a.value - b.value : b.value - a.value)).slice(0, 10);
  const out = [];
  for (const bid of h.boards) {
    const builtin = BUILTIN_BOARDS.find((b) => b.id === bid);
    if (builtin) {
      if (builtin.feature && doc.client.features?.[builtin.feature] === false) continue;
      let rows = [];
      if (bid === 'kudos-given') rows = people.map((u) => ({ userId: u.id, value: posts.filter((p) => p.authorId === u.id).length }));
      if (bid === 'kudos-received') rows = people.map((u) => ({ userId: u.id, value: posts.filter((p) => recipientsOf(doc, p).some((x) => x.id === u.id)).length }));
      if (bid === 'games') rows = people.map((u) => ({ userId: u.id, value: doc.results.filter((r) => r.userId === u.id).reduce((m, r) => Math.max(m, r.score || 0), 0) }));
      if (bid === 'training') rows = people.map((u) => ({ userId: u.id, value: doc.assignments.filter((a) => a.userId === u.id && a.status === 'completed').length }));
      out.push({ ...builtin, rows: top(rows) });
      continue;
    }
    const m = h.metrics.find((x) => x.id === bid);
    if (m) out.push({ id: m.id, name: m.name, description: m.period, unit: m.unit, lowerIsBetter: m.lowerIsBetter, custom: true,
      rows: top(Object.entries(m.entries).filter(([k]) => people.some((u) => u.id === k)).map(([userId, value]) => ({ userId, value })), m.lowerIsBetter) });
  }
  return out;
}

// Demo content so the demo client shows every hub feature on first run.
export function seedHubDemo(doc) {
  const h = ensureHub(doc);
  if (h.seeded) return;
  h.seeded = true;
  const day = (o) => new Date(Date.now() + o * 864e5).toISOString().slice(0, 10);
  const month = new Date().toLocaleString('en-US', { month: 'long', year: 'numeric' });
  h.newsletters.push({ id: 'nl-demo', title: `The Acme Monthly · ${month}`, month: day(0).slice(0, 7), emoji: '📰', published: true, publishedAt: now(), createdAt: now(),
    body: `# Welcome to ${month}!\n\nWhat a month it's been. Here's what's happening around Acme.\n\n## 🎉 Shout-outs\n**Emma Parker** turned a tricky client situation into our biggest win of the quarter. **Ben Cutler** has been an amazing mentor to our new teammates.\n\n## 📅 Coming up\n- Benefits open enrollment closes on the 15th\n- Holiday potluck on the 19th, sign up in the break room\n- Q1 kickoff in early January\n\n## 💡 Tip of the month\nDon't forget: every recognition you give makes someone's day. Tag a coworker on Fun Rewards today!\n\nThanks for all you do,\n**The People Team**` });
  h.announcements.push(
    { id: 'an-benefits', emoji: '🩺', title: "Don't forget to complete your benefits enrollment", body: 'Open enrollment closes on the 15th. It takes about 10 minutes.', linkUrl: 'https://example.com/benefits', linkLabel: 'Enroll now', pinned: true, until: day(14), createdAt: now() },
    { id: 'an-potluck', emoji: '🥧', title: 'Holiday potluck on the 19th', body: 'Bring your favorite dish! Sign-up sheet is in the break room.', until: day(20), createdAt: now() },
  );
  h.surveys.push({ id: 'sv-annual', title: `${new Date().getFullYear()} Annual Employee Survey`, description: 'Your answers are completely anonymous. Please be honest; this is how we get better.', minutes: 15, status: 'open', closesAt: day(30), createdAt: now(),
    questions: [
      { id: 'q1', text: 'I am proud to work here.', type: 'scale', required: true },
      { id: 'q2', text: 'I have the tools and resources I need to do my job well.', type: 'scale', required: true },
      { id: 'q3', text: 'My manager gives me useful feedback.', type: 'scale', required: true },
      { id: 'q4', text: 'I see a path to grow my career here.', type: 'scale', required: true },
      { id: 'q5', text: 'How often do you feel stressed at work?', type: 'choice', options: ['Rarely', 'Sometimes', 'Often', 'Almost always'], required: true },
      { id: 'q6', text: 'What is one thing we should start doing?', type: 'text' },
      { id: 'q7', text: 'What is one thing we should stop doing?', type: 'text' },
      { id: 'q8', text: 'Anything else you want leadership to know?', type: 'text' },
    ] });
  h.groups.push(
    { id: 'gr-marketing', name: 'The Marketing Team', emoji: '📣', memberIds: ['u-sarah'], createdAt: now() },
    { id: 'gr-it', name: 'The IT Team', emoji: '💻', memberIds: ['u-david', 'u-ben'], createdAt: now() },
    { id: 'gr-people', name: 'The People Team', emoji: '💛', memberIds: ['u-alicia', 'u-mary'], createdAt: now() },
    { id: 'gr-sales', name: 'The Sales Team', emoji: '📈', memberIds: ['u-emma', 'u-john'], createdAt: now() },
  );
  h.metrics.push({ id: 'mt-calls', name: 'Most Calls Handled', unit: 'calls', lowerIsBetter: false, period: 'This month', updatedAt: now(), entries: { 'u-luke': 412, 'u-john': 388, 'u-emma': 351, 'u-jason': 298, 'u-sarah': 240 } });
  h.boards = ['kudos-given', 'mt-calls', 'kudos-received'];
  const wk = isoWeek(day(-7));
  ['u-emma', 'u-luke', 'u-ben', 'u-alicia', 'u-john', 'u-jason'].forEach((u, i) => h.pulseResponses.push({ id: uid('pr-'), week: wk, userId: u, answers: [4, 4, 3 + (i % 2), 4, 5 - (i % 3)], at: now() }));
  h.timeOff.push({ id: 'to-demo', userId: 'u-sarah', type: 'Vacation', start: day(21), end: day(23), note: 'Family trip', status: 'approved', createdAt: now() });
  const sarah = doc.users.find((u) => u.id === 'u-sarah');
  if (sarah) sarah.badges = [ // keep any badges seeded earlier (e.g. The Fun Train's)
    ...(sarah.badges || []),
    { id: 'bg-d1', badgeId: 'b-top', fromUserId: 'u-david', at: new Date(Date.now() - 20 * 864e5).toISOString() },
    { id: 'bg-d2', badgeId: 'b-knowledge', fromUserId: 'u-adam', at: new Date(Date.now() - 40 * 864e5).toISOString() },
    { id: 'bg-d3', badgeId: 'b-attendance', fromUserId: 'u-david', at: new Date(Date.now() - 70 * 864e5).toISOString() },
  ];
  // Give the demo feed enough posts to scroll.
  const t = (hrs) => new Date(Date.now() - hrs * 36e5).toISOString();
  const extra = [
    ['u-david', ['u-sarah'], [], 'Sarah crushed the launch campaign. The landing page is gorgeous! 🚀', 'Innovation', 75, 'b-top', 30],
    ['u-alicia', [], ['gr-it'], 'Huge thanks to the IT Team for getting everyone set up on the new laptops in record time. 💻', 'Teamwork', 0, '', 50],
    ['u-jason', [], [], 'Who else is ready for the holiday potluck? I\'m bringing my famous chili 🌶️', '', 0, '', 54],
    ['u-adam', ['u-luke', 'u-john'], [], 'Luke and John stayed late to help a customer whose order went missing. That is what Customer First looks like.', 'Customer First', 50, '', 74],
    ['u-mary', ['u-alicia'], [], 'Alicia made our new hire orientation SO much better. Everyone left smiling. 😊', 'Ownership', 0, '', 98],
    ['u-ben', [], [], 'Friday team lunch pics! 🍕🍕🍕', '', 0, '', 120],
    ['u-david', [], ['gr-sales'], 'The Sales Team closed out the month at 120% of target. Unbelievable work, everyone!', 'Ownership', 25, '', 150],
    ['u-swong', ['u-emma'], [], 'Emma always makes time to answer my questions, even on her busiest days. Thank you!', 'Teamwork', 0, '', 190],
  ];
  for (const [authorId, toUserIds, groupIds, text, value, points, badgeId, hrs] of extra) {
    doc.posts.push({ id: uid('p-'), type: toUserIds.length || groupIds.length ? 'recognition' : 'post', authorId, toUserIds, groupIds, text, value, points, badgeId, reactions: { like: ['u-sarah', 'u-ben'].filter((x) => x !== authorId), love: hrs % 2 ? ['u-emma'] : [], laugh: [] }, likes: [], comments: [], createdAt: t(hrs) });
  }
}
