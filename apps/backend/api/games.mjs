// Fun & Games engine: game sessions, teams, scoring, Fun Rewards points and badges, moderation and reports
// for the 17 game types in games-library.mjs.
//
// Routes (all under /api/c/:clientId/fg/...):
//   Employees:  GET home · GET games/:id · POST games/:id/join · POST games/:id/act · GET leaderboard
//   Managers:   GET admin · PUT admin/settings · POST admin/games · PUT|DELETE admin/games/:id
//               POST admin/games/:id/{duplicate,status,phase,teams,review,moderate,regroup} · GET admin/games/:id/report
//               GET admin/report · POST admin/assets
//   Public:     GET asset/:id (uploaded images, so <img> tags work without a sign-in header)
//
// Data lives in the client document under doc.fg = { settings, games, plays, subs, awards, badges }.
// Points are Fun Rewards points paid from the company bank through points.mjs (payReward, kind 'game');
// badges, feed posts and notices go through hub.mjs when those modules are present.
import crypto from 'node:crypto';
import { getDoc, setDoc } from './store.mjs';
import {
  GAME_TYPES, TYPE_MAP, CATEGORIES, ESCAPE_THEMES, escapeTheme, SHOWDOWN_LIBRARY, BADGES, DEFAULT_SETTINGS, DEFAULT_POINTS,
  BLOCKED_WORDS, BLOCKED_PATTERNS,
} from './games-library.mjs';

class GameError extends Error { constructor(status, msg) { super(msg); this.status = status; } }
const fail = (status, msg) => { throw new GameError(status, msg); };
const need = (ok, msg = 'Not allowed') => { if (!ok) fail(403, msg); };
const uid = (p = '') => p + crypto.randomBytes(5).toString('hex');
const now = () => new Date().toISOString();
const nowMs = () => Date.now();
const int = (n, d = 0) => (Number.isFinite(Number(n)) ? Math.round(Number(n)) : d);
const clone = (x) => JSON.parse(JSON.stringify(x));
const shuffle = (arr) => { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = crypto.randomInt(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const secsSince = (iso) => (nowMs() - new Date(iso).getTime()) / 1000;
const first = (s) => String(s || '').split('|')[0].trim();
const monthKey = (d = new Date()) => d.toISOString().slice(0, 7);

// Optional sibling modules from the Fun Rewards / hub work. Loaded once; Fun & Games works without them.
let EXT = null;
async function ext() {
  if (!EXT) EXT = { points: await import('./points.mjs').catch(() => null), hub: await import('./hub.mjs').catch(() => null) };
  return EXT;
}

// ---------- text helpers ----------
export function norm(s) {
  return String(s ?? '').toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/&/g, ' and ')
    .replace(/[^a-z0-9 ]+/g, ' ').replace(/\b(the|a|an)\b/g, ' ').replace(/\s+/g, ' ').trim();
}
const singular = (w) => w.split(' ').map((x) => (x.length > 3 && x.endsWith('s') && !x.endsWith('ss') ? x.slice(0, -1) : x)).join(' ');
function lev(a, b) {
  if (a === b) return 0;
  const m = a.length, n = b.length;
  if (!m || !n) return m || n;
  let prev = Array.from({ length: n + 1 }, (_, j) => j);
  for (let i = 1; i <= m; i++) {
    const cur = [i];
    for (let j = 1; j <= n; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    prev = cur;
  }
  return prev[n];
}
const tolerance = (s) => (s.length >= 10 ? 2 : s.length >= 5 ? 1 : 0);
// Is `given` an acceptable answer? `accepted` may hold alternatives separated by | and * wildcards.
export function matchText(given, accepted) {
  const g = norm(given);
  if (!g) return false;
  return String(accepted ?? '').split('|').some((alt) => {
    if (alt.includes('*')) {
      const body = alt.split('*').map((x) => norm(x)).filter(Boolean);
      return body.every((w) => g.includes(w));
    }
    const a = norm(alt);
    if (!a) return false;
    if (a === g || singular(a) === singular(g)) return true;
    if (/^\d+$/.test(a) || /^\d+$/.test(g)) return a.replace(/\s/g, '') === g.replace(/\s/g, '');
    return lev(singular(a), singular(g)) <= tolerance(a);
  });
}

// ---------- moderation ----------
const LEET = { 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't', '@': 'a', $: 's', '!': 'i' };
export function screenText(text, extra = []) {
  const raw = String(text || '');
  if (BLOCKED_PATTERNS.some((re) => re.test(raw))) return { ok: false, reason: 'threatening or harassing language' };
  const base = raw.toLowerCase().replace(/[013457@$!]/g, (c) => LEET[c] || c);
  const words = base.replace(/[^a-z\s]/g, ' ').split(/\s+/).filter(Boolean);
  // Also catch spaced-out words like "f u c k".
  const joined = base.replace(/\b([a-z])\s(?=[a-z]\b)/g, '$1');
  const extraSet = extra.map((w) => String(w).toLowerCase().trim()).filter(Boolean);
  const blocked = new Set([...BLOCKED_WORDS, ...extraSet]);
  const candidates = new Set([...words, ...joined.replace(/[^a-z\s]/g, ' ').split(/\s+/)]);
  for (const w of candidates) {
    if (!w) continue;
    const squeezed = w.replace(/(.)\1+/g, '$1');
    if (blocked.has(w) || blocked.has(squeezed) || blocked.has(singular(w)) || blocked.has(w.replace(/(ing|er|ed|s)$/, ''))) return { ok: false, reason: 'language that isn\'t allowed at work' };
  }
  for (const phrase of extraSet.filter((x) => x.includes(' '))) if (base.includes(phrase)) return { ok: false, reason: 'language that isn\'t allowed at work' };
  return { ok: true };
}
function screenOrFail(fg, text, what = 'That text') {
  const r = screenText(text, fg.settings.moderation?.extraWords || []);
  if (!r.ok) fail(400, `${what} can't be posted because it contains ${r.reason}. Please keep it friendly and work appropriate.`);
}

// ---------- data access ----------
function ensureFg(doc) {
  const fg = (doc.fg ||= {});
  const def = DEFAULT_SETTINGS();
  fg.settings = { ...def, ...(fg.settings || {}), points: { ...def.points, ...(fg.settings?.points || {}) }, activeTypes: { ...def.activeTypes, ...(fg.settings?.activeTypes || {}) }, moderation: { ...def.moderation, ...(fg.settings?.moderation || {}) } };
  for (const k of ['games', 'plays', 'subs', 'awards', 'badges']) fg[k] ||= [];
  if (!fg.seeded) { fg.seeded = true; seedGames(doc, fg); }
  return fg;
}
// Starter games so a new client has something to play on day one. Admins can close or delete them.
function seedGames(doc, fg) {
  const admin = doc.users.find((u) => u.role === 'client_admin');
  const demo = doc.client.plan === 'demo' || doc.client.id === 'demo';
  // Every client starts with a handful of quick games; the demo company gets the whole library.
  const list = demo
    ? [['jeopardy'], ['showdown', { source: 'library', libraryId: 'L1' }], ['wwyd'], ['price'], ['mystery'], ['escape', { theme: 'office' }], ['spot'], ['puzzle'], ['memory'], ['wordsearch'],
      ['scavenger'], ['caption'], ['whosthat'], ['thisorthat'], ['bingo'], ['race', { mode: 'team' }], ['story']]
    : [['jeopardy'], ['memory'], ['wordsearch'], ['thisorthat'], ['wwyd'], ['spot']];
  for (const [type, opts = {}] of list) {
    const g = newGame(type, opts, admin?.id);
    if (type === 'showdown' && opts.source === 'library') { g.content.source = 'library'; g.phase = 'play'; }
    if (g.mode === 'team') autoTeams(g, doc, { by: 'random', count: 2 });
    g.status = 'published'; g.publishedAt = now();
    prepare(g, doc, fg);
    fg.games.push(g);
  }
}

// ---------- game records ----------
function newGame(type, body = {}, by = '') {
  const t = TYPE_MAP[type] || fail(400, 'Unknown game type');
  const content = type === 'escape' && body.theme ? escapeTheme(body.theme) : t.content();
  const g = {
    id: uid('g-'), type, title: body.title || (type === 'escape' ? content.theme : type === 'mystery' ? content.title : t.name),
    description: body.description || t.description, emoji: t.emoji, color: t.color,
    mode: t.modes.includes(body.mode) ? body.mode : t.modes[0],
    status: 'draft', startAt: '', endAt: '', phase: t.phases?.[0] || '', phaseEnds: {},
    content, points: { ...DEFAULT_POINTS }, teams: [], teamChoice: true, department: '', allowReplay: false,
    live: {}, finalized: false, results: null, createdBy: by, createdAt: now(), updatedAt: now(),
  };
  if (type === 'showdown' && body.libraryId) {
    const q = SHOWDOWN_LIBRARY.find((x) => x.id === body.libraryId);
    if (q) g.content.questions = [{ id: q.id, q: q.q, answers: q.answers.map(([text, count]) => ({ text, count, aliases: [] })) }];
  }
  return g;
}
const gameOf = (fg, id) => fg.games.find((g) => g.id === id) || fail(404, 'Game not found');
const typeOf = (g) => HANDLERS[g.type];

// draft -> published (upcoming / live) -> closed -> archived
function statusOf(g) {
  if (g.status !== 'published') return g.status;
  if (g.startAt && new Date(g.startAt).getTime() > nowMs()) return 'upcoming';
  return 'live';
}

// Called on every request: closes games whose end time has passed and moves phase games along.
function tick(doc, fg) {
  let changed = false;
  for (const g of fg.games) {
    if (g.status !== 'published') continue;
    if (g.startAt && new Date(g.startAt).getTime() > nowMs()) continue;
    const phases = TYPE_MAP[g.type]?.phases;
    if (phases && g.phase && g.phaseEnds?.[g.phase] && new Date(g.phaseEnds[g.phase]).getTime() < nowMs()) {
      const i = phases.indexOf(g.phase);
      if (g.phase !== 'review' && i >= 0 && i < phases.length - 1) { setPhase(doc, fg, g, phases[i + 1]); changed = true; }
    }
    if (g.endAt && new Date(g.endAt).getTime() < nowMs()) { closeGame(doc, fg, g); changed = true; }
  }
  return changed;
}

// Type-specific set-up whenever a game is created, edited or published.
function prepare(g, doc, fg) { typeOf(g).prepare?.(g, doc, fg); }

function setPhase(doc, fg, g, to) {
  const phases = TYPE_MAP[g.type]?.phases || [];
  if (!phases.includes(to)) fail(400, 'Unknown phase');
  g.phase = to;
  typeOf(g).onPhase?.(g, to, doc, fg);
  if (to === 'results') closeGame(doc, fg, g);
}

function closeGame(doc, fg, g) {
  if (g.status === 'closed' || g.status === 'archived') return;
  g.status = 'closed'; g.closedAt = now();
  const phases = TYPE_MAP[g.type]?.phases;
  if (phases?.includes('results')) g.phase = 'results';
  finalize(doc, fg, g);
}

// ---------- plays (one per person, per team, or one for the whole company) ----------
function teamOf(g, userId) { return (g.teams || []).find((t) => (t.memberIds || []).includes(userId)); }
function playKey(g, me) {
  if (g.mode === 'company') return 'company';
  if (g.mode === 'team') { const t = teamOf(g, me.id); return t ? `team:${t.id}` : null; }
  return `user:${me.id}`;
}
function findPlay(fg, g, me) { const key = playKey(g, me); return key ? fg.plays.find((p) => p.gameId === g.id && p.key === key) : null; }
function getPlay(doc, fg, g, me, create = true) {
  const key = playKey(g, me);
  if (!key) fail(400, 'Join a team first');
  let p = fg.plays.find((x) => x.gameId === g.id && x.key === key);
  if (!p && create) {
    p = { id: uid('pl-'), gameId: g.id, key, teamId: key.startsWith('team:') ? key.slice(5) : '', members: [], startedAt: now(), updatedAt: now(), finishedAt: '', done: false, score: 0, state: {} };
    typeOf(g).init?.(g, p, doc, fg);
    fg.plays.push(p);
  }
  if (p && !p.members.includes(me.id)) p.members.push(me.id);
  return p;
}
function assertPlayable(g, me) {
  const st = statusOf(g);
  if (st === 'upcoming') fail(400, `This game opens ${new Date(g.startAt).toLocaleString()}`);
  if (st !== 'live') fail(400, 'This game is closed');
  if (g.department && me.department !== g.department && !['client_admin', 'manager'].includes(me.role)) fail(403, `This game is for the ${g.department} department`);
}

// ---------- standings & awards ----------
const nameOf = (doc, id) => doc.users.find((u) => u.id === id)?.name || 'Former employee';
function defaultStandings(g, fg, doc) {
  return fg.plays.filter((p) => p.gameId === g.id && (p.members.length || p.key === 'company')).map((p) => ({
    key: p.key, name: rowName(g, p, doc), userIds: playUserIds(g, p), score: p.score || 0, done: p.done,
    seconds: p.finishedAt ? Math.round((new Date(p.finishedAt) - new Date(p.startedAt)) / 1000) : null,
  })).sort((a, b) => (b.score - a.score) || ((a.seconds ?? 1e9) - (b.seconds ?? 1e9)));
}
function playUserIds(g, p) {
  if (p.key.startsWith('team:')) { const t = g.teams.find((x) => `team:${x.id}` === p.key); return [...new Set([...(t?.memberIds || []), ...p.members])].filter((id) => p.members.includes(id) || g.mode === 'team'); }
  return p.members;
}
function rowName(g, p, doc) {
  if (p.key.startsWith('team:')) return g.teams.find((t) => `team:${t.id}` === p.key)?.name || 'Team';
  if (p.key === 'company') return 'Everyone';
  return nameOf(doc, p.key.slice(5));
}
function standings(g, fg, doc) { return (typeOf(g).standings || defaultStandings)(g, fg, doc); }

// Pays Fun Rewards points once per person, per game, per kind. Returns the points paid.
function award(doc, fg, userId, kind, amount, g, note) {
  amount = int(amount);
  if (!amount || !userId) return 0;
  const key = `${g?.id || 'fg'}:${userId}:${kind}`;
  if (fg.awards.some((a) => a.key === key)) return 0;
  const u = doc.users.find((x) => x.id === userId);
  if (!u || u.active === false) return 0;
  let paid = 0;
  const label = note || `${g?.title || 'Fun & Games'}: ${kind}`;
  if (EXT?.points?.payReward && doc.client.bank) paid = EXT.points.payReward(doc, userId, amount, 'game', label, g?.id || 'fg');
  else { u.points = (u.points || 0) + amount; paid = amount; }
  fg.awards.push({ id: uid('aw-'), key, gameId: g?.id || '', userId, kind, points: paid, requested: amount, note: label, at: now() });
  return paid;
}
const P = (g, fg, k) => int(g.points?.[k] ?? fg.settings.points[k] ?? DEFAULT_POINTS[k] ?? 0);

function onParticipate(doc, fg, g, userId) {
  award(doc, fg, userId, 'participate', P(g, fg, 'participate'), g, `${g.title}: played`);
  if (g.mode === 'team') award(doc, fg, userId, 'team', P(g, fg, 'team'), g, `${g.title}: team competition`);
  checkBadges(doc, fg, userId);
}
function onComplete(doc, fg, g, play) {
  for (const userId of play.members) {
    award(doc, fg, userId, 'complete', P(g, fg, 'complete'), g, `${g.title}: completed`);
    // Monthly challenge and milestones.
    const mine = completedGames(fg, userId);
    const thisMonth = mine.filter((x) => (x.finishedAt || '').startsWith(monthKey())).length;
    const s = fg.settings.points;
    if (s.monthlyGames && thisMonth >= s.monthlyGames) award(doc, fg, userId, `monthly-${monthKey()}`, s.monthlyPoints, { id: 'monthly', title: 'Monthly game challenge' }, `Monthly challenge: ${s.monthlyGames} games in ${monthKey()}`);
    for (const m of s.milestones || []) if (mine.length >= m.games) award(doc, fg, userId, `milestone-${m.games}`, m.points, { id: 'milestone', title: 'Fun & Games milestone' }, `Milestone: ${m.games} games completed`);
    checkBadges(doc, fg, userId);
  }
}
function completedGames(fg, userId) {
  const seen = new Map();
  for (const p of fg.plays) if (p.done && p.members.includes(userId) && !seen.has(p.gameId)) seen.set(p.gameId, p);
  return [...seen.values()];
}
// Settle a play after anything changed it: participation, completion and score.
function settle(doc, fg, g, play, me) {
  play.updatedAt = now();
  if (me) onParticipate(doc, fg, g, me.id);
  if (play.done && !play.finishedAt) play.finishedAt = now();
  if (play.done && !play.completedAwarded) { play.completedAwarded = true; onComplete(doc, fg, g, play); }
}

function finalize(doc, fg, g) {
  if (g.finalized) return;
  typeOf(g).rescore?.(g, fg, doc);
  const rows = standings(g, fg, doc).filter((r) => r.score > 0 || r.done);
  const kinds = ['win', 'second', 'third'];
  rows.slice(0, 3).forEach((r, i) => {
    if (!(r.score > 0)) return;
    for (const userId of r.userIds) {
      award(doc, fg, userId, kinds[i], P(g, fg, kinds[i]), g, `${g.title}: ${['1st', '2nd', '3rd'][i]} place`);
      checkBadges(doc, fg, userId);
    }
  });
  g.results = { at: now(), ranking: rows.slice(0, 10).map((r) => ({ name: r.name, score: r.score, userIds: r.userIds })) };
  g.finalized = true;
  const top = rows[0];
  if (top && top.score > 0 && fg.settings.announceWins && EXT?.hub?.postAchievement) {
    const who = g.mode === 'team' ? `Team ${top.name}` : top.name;
    try { EXT.hub.postAchievement(doc, { userId: top.userIds[0], text: `🏆 ${who} won ${g.title}!`, points: P(g, fg, 'win'), kind: 'game', source: 'games' }); } catch {}
  }
}

// ---------- badges ----------
function checkBadges(doc, fg, userId) {
  if (!fg.settings.badges) return;
  const has = new Set(fg.badges.filter((b) => b.userId === userId).map((b) => b.badgeId));
  const myAwards = fg.awards.filter((a) => a.userId === userId);
  const wins = myAwards.filter((a) => a.kind === 'win').map((a) => fg.games.find((g) => g.id === a.gameId)).filter(Boolean);
  const done = completedGames(fg, userId).map((p) => fg.games.find((g) => g.id === p.gameId)).filter(Boolean);
  const played = fg.plays.some((p) => p.members.includes(userId));
  const tag = (g) => TYPE_MAP[g.type]?.tag;
  const earned = {
    'fg-first': played,
    'fg-ten': done.length >= 10,
    'fg-fivewins': wins.length >= 5,
    'fg-team': done.filter((g) => g.mode === 'team').length >= 3,
    'fg-champion': wins.some((g) => g.mode === 'team' || g.department),
    'fg-puzzle': done.filter((g) => tag(g) === 'puzzle').length >= 5,
    'fg-trivia': wins.filter((g) => tag(g) === 'trivia').length >= 3,
    'fg-creative': wins.some((g) => tag(g) === 'creative'),
  };
  for (const b of BADGES) {
    if (!earned[b.id] || has.has(b.id)) continue;
    fg.badges.push({ userId, badgeId: b.id, at: now() });
    try { EXT?.hub?.grantBadge?.(doc, userId, { badgeId: b.id, name: b.name, emoji: b.emoji, color: '#8b5cf6', description: b.description, source: 'games', once: true }); } catch {}
  }
}

// ---------- views ----------
function summary(g, fg, me, doc) {
  const play = me ? findPlay(fg, g, me) : null;
  const t = TYPE_MAP[g.type];
  return {
    id: g.id, type: g.type, typeName: t.name, category: t.category, title: g.title, description: g.description, emoji: g.emoji, color: g.color,
    imageUrl: g.content.imageUrl || '', mode: g.mode, status: statusOf(g), phase: g.phase, phaseEnds: g.phaseEnds, startAt: g.startAt, endAt: g.endAt,
    department: g.department, points: { ...DEFAULT_POINTS, ...fg.settings.points, ...g.points }, howTo: t.howTo,
    players: new Set(fg.plays.filter((p) => p.gameId === g.id).flatMap((p) => p.members)).size,
    my: play ? { score: play.score, done: play.done, startedAt: play.startedAt, finishedAt: play.finishedAt } : null,
    myTeam: me ? teamOf(g, me.id)?.name || '' : '',
    results: g.status === 'closed' ? g.results : null,
  };
}
function gameView(g, fg, me, doc) {
  const play = findPlay(fg, g, me);
  const h = typeOf(g);
  const base = summary(g, fg, me, doc);
  const teams = g.mode === 'team' ? g.teams.map((t) => ({ id: t.id, name: t.name, members: t.memberIds.map((id) => ({ id, name: nameOf(doc, id) })) })) : [];
  const ctx = { fg, doc, me, play, g };
  return {
    ...base, teams, teamChoice: g.teamChoice,
    view: h.view(g, play, ctx),
    standings: standings(g, fg, doc).slice(0, 20).map((r) => ({ name: r.name, score: r.score, done: r.done, seconds: r.seconds, mine: r.userIds.includes(me.id) })),
  };
}

// ---------- the 17 game handlers ----------
// Each handler can define: prepare(g), init(g, play), view(g, play, ctx), act(g, play, body, ctx),
// standings(g, fg, doc), rescore(g, fg, doc), onPhase(g, phase, doc, fg), report(g, fg, doc).
// `act` returns what the player sees next; the engine then settles points and saves.
const remaining = (play, limitSecs) => (limitSecs ? Math.max(0, limitSecs - secsSince(play.startedAt)) : null);
const timeFrac = (play, limitSecs) => (limitSecs ? Math.max(0, 1 - secsSince(play.startedAt) / limitSecs) : 0.5);
const subsFor = (fg, g, kind) => fg.subs.filter((s) => s.gameId === g.id && s.kind === kind);

const HANDLERS = {
  // 1. JEOPARDY
  jeopardy: {
    init: (g, p) => { p.state = { answered: {}, open: null, final: null }; },
    view(g, p) {
      const c = g.content, s = p?.state || {};
      return {
        timeLimit: c.timeLimit, penalty: c.penalty,
        categories: c.categories.map((cat, ci) => ({ name: cat.name, clues: cat.clues.map((cl, i) => {
          const a = s.answered?.[`${ci}-${i}`];
          return { value: cl.value, answered: !!a, correct: a?.correct, given: a?.given, answer: a ? first(cl.a) : undefined };
        }) })),
        open: s.open ? { ...s.open, ...clueOf(c, s.open.k) } : null,
        final: c.final?.enabled ? { category: c.final.category, unlocked: allAnswered(c, s), wager: s.final?.wager ?? null, q: s.final ? c.final.q : undefined, answered: !!s.final?.answered, correct: s.final?.correct, answer: s.final?.answered ? first(c.final.a) : undefined } : null,
        score: p?.score || 0, done: !!p?.done,
      };
    },
    act(g, p, b) {
      const c = g.content, s = p.state;
      if (b.kind === 'open') {
        const k = `${int(b.c)}-${int(b.i)}`;
        const cl = c.categories[int(b.c)]?.clues[int(b.i)] || fail(400, 'Pick a square on the board');
        if (s.answered[k]) fail(400, 'That one is already answered');
        s.open = { k, at: now() };
        return { q: cl.q, imageUrl: cl.imageUrl, value: cl.value, timeLimit: c.timeLimit };
      }
      if (b.kind === 'answer') {
        if (!s.open) fail(400, 'Pick a square first');
        const [ci, i] = s.open.k.split('-').map(Number);
        const cl = c.categories[ci].clues[i];
        const late = c.timeLimit && secsSince(s.open.at) > c.timeLimit + 3;
        const correct = !late && matchText(b.answer, cl.a);
        const delta = correct ? cl.value : (c.penalty ? -cl.value : 0);
        s.answered[s.open.k] = { correct, given: String(b.answer || '').slice(0, 120), delta, late };
        s.open = null;
        p.score += delta;
        if (allAnswered(c, s) && !c.final?.enabled) p.done = true;
        return { correct, late, answer: first(cl.a), delta, score: p.score };
      }
      if (b.kind === 'wager') {
        if (!c.final?.enabled || !allAnswered(c, s)) fail(400, 'Finish the board first');
        if (s.final) fail(400, 'Wager already placed');
        const max = Math.max(p.score, 0);
        s.final = { wager: Math.max(0, Math.min(int(b.wager), max)), answered: false };
        return { q: c.final.q, wager: s.final.wager };
      }
      if (b.kind === 'final') {
        if (!s.final || s.final.answered) fail(400, 'Place your wager first');
        const correct = matchText(b.answer, c.final.a);
        s.final.answered = true; s.final.correct = correct; s.final.given = String(b.answer || '').slice(0, 120);
        p.score += correct ? s.final.wager : -s.final.wager;
        p.done = true;
        return { correct, answer: first(c.final.a), score: p.score };
      }
      fail(400, 'Unknown move');
    },
    report(g, fg) {
      const plays = fg.plays.filter((p) => p.gameId === g.id);
      return { clues: g.content.categories.flatMap((cat, ci) => cat.clues.map((cl, i) => {
        const res = plays.map((p) => p.state.answered?.[`${ci}-${i}`]).filter(Boolean);
        return { category: cat.name, value: cl.value, q: cl.q, answered: res.length, correct: res.filter((r) => r.correct).length };
      })) };
    },
  },

  // 2. SURVEY SHOWDOWN
  showdown: {
    prepare(g) {
      for (const q of g.content.questions) { q.id ||= uid('q'); q.answers = (q.answers || []).map((a) => ({ text: a.text, count: int(a.count), aliases: a.aliases || [] })).sort((a, b) => b.count - a.count); }
      if (g.content.source === 'library' && g.phase === 'collect') g.phase = 'play';
    },
    init: (g, p) => { p.state = { q: {} }; },
    onPhase(g, to, doc, fg) { if (to === 'review') regroup(g, fg, doc); },
    view(g, p, { fg, me }) {
      const c = g.content, s = p?.state || { q: {} };
      const responses = subsFor(fg, g, 'survey');
      const mine = responses.find((r) => r.userId === me.id);
      if (g.phase === 'collect') return { phase: 'collect', maxAnswers: c.maxAnswers, questions: c.questions.map((q) => ({ id: q.id, q: q.q })), responded: !!mine, myAnswers: mine?.answers || null, responses: new Set(responses.map((r) => r.userId)).size, minResponses: c.minResponses };
      if (g.phase === 'review') return { phase: 'review', responded: !!mine, responses: new Set(responses.map((r) => r.userId)).size };
      return {
        phase: 'play', strikes: c.strikes, maxStrikes: c.maxStrikes, clearBonus: c.clearBonus,
        questions: c.questions.map((q) => {
          const st = s.q[q.id] || { revealed: [], strikes: 0, done: false, guesses: [] };
          const top = q.answers.slice(0, c.show);
          const over = st.done || g.status === 'closed';
          return { id: q.id, q: q.q, slots: top.map((a, i) => (st.revealed.includes(i) || over ? { text: a.text, count: a.count, revealed: st.revealed.includes(i) } : null)), strikes: st.strikes, done: st.done, guesses: st.guesses };
        }),
        score: p?.score || 0, done: !!p?.done,
      };
    },
    act(g, p, b, { doc, fg, me }) {
      const c = g.content;
      if (b.kind === 'respond') {
        if (g.phase !== 'collect') fail(400, 'The survey is closed');
        const answers = {};
        for (const q of c.questions) {
          const list = (b.answers?.[q.id] || []).map((x) => String(x).trim().slice(0, 60)).filter(Boolean).slice(0, c.maxAnswers || 3);
          for (const a of list) screenOrFail(fg, a, 'An answer');
          answers[q.id] = list;
        }
        if (!Object.values(answers).some((l) => l.length)) fail(400, 'Type at least one answer');
        const existing = fg.subs.find((s) => s.gameId === g.id && s.kind === 'survey' && s.userId === me.id);
        if (existing) existing.answers = answers; else fg.subs.push({ id: uid('s-'), gameId: g.id, kind: 'survey', userId: me.id, answers, at: now() });
        return { ok: true, message: 'Thanks! Your answers are anonymous. Come back when the game opens.' };
      }
      if (g.phase !== 'play') fail(400, 'The game board is not open yet');
      const q = c.questions.find((x) => x.id === b.qid) || fail(400, 'Question not found');
      const st = (p.state.q[q.id] ||= { revealed: [], strikes: 0, done: false, guesses: [] });
      if (st.done) fail(400, 'That round is over');
      const top = q.answers.slice(0, c.show);
      let result;
      if (b.kind === 'pass') { st.done = true; result = { passed: true }; }
      else if (b.kind === 'guess') {
        const text = String(b.text || '').trim().slice(0, 60);
        if (!text) fail(400, 'Type a guess');
        const idx = top.findIndex((a) => [a.text, ...(a.aliases || [])].some((x) => matchText(text, x) || tokenHit(text, x)));
        if (idx >= 0 && !st.revealed.includes(idx)) {
          st.revealed.push(idx); p.score += top[idx].count;
          st.guesses.push({ text, hit: true });
          result = { hit: true, index: idx, answer: top[idx].text, points: top[idx].count };
          if (st.revealed.length === top.length) { st.done = true; p.score += int(c.clearBonus); result.cleared = true; }
        } else {
          st.guesses.push({ text, hit: false, repeat: idx >= 0 });
          if (c.strikes) { st.strikes++; if (st.strikes >= (c.maxStrikes || 3)) st.done = true; }
          result = { hit: false, repeat: idx >= 0, strikes: st.strikes, out: st.done };
        }
      } else fail(400, 'Unknown move');
      if (c.questions.every((x) => p.state.q[x.id]?.done)) p.done = true;
      return { ...result, score: p.score, done: p.done };
    },
    report(g, fg, doc) {
      const subs = subsFor(fg, g, 'survey');
      return { respondents: subs.length, eligible: doc.users.filter((u) => u.active !== false).length,
        questions: g.content.questions.map((q) => ({ q: q.q, answers: q.answers, raw: subs.flatMap((s) => s.answers?.[q.id] || []).length })) };
    },
  },

  // 3. WHAT WOULD YOU DO?
  wwyd: {
    init(g, p) {
      const ids = g.content.scenarios.map((s) => s.id);
      const order = g.content.count && g.content.count < ids.length ? shuffle(ids).slice(0, g.content.count) : ids;
      p.state = { order, idx: 0, step: g.content.scenarios.find((s) => s.id === order[0])?.start || '', path: [], max: 0 };
    },
    view(g, p) {
      const s = p?.state;
      const scen = (id) => g.content.scenarios.find((x) => x.id === id);
      const total = s?.order.length ?? (g.content.count || g.content.scenarios.length);
      const cur = s && !p.done ? scen(s.order[s.idx]) : null;
      const step = cur?.steps.find((x) => x.id === s.step);
      return {
        total, index: s?.idx || 0, score: p?.score || 0, max: s?.max || 0, done: !!p?.done,
        current: cur && step ? { id: cur.id, title: cur.title, subject: cur.subject, imageUrl: step.imageUrl || cur.imageUrl, step: step.id, text: step.text, choices: step.choices.map((c) => c.text) } : null,
        path: (s?.path || []).map((x) => ({ title: scen(x.sid)?.title, text: x.text, choice: x.choiceText, outcome: x.outcome, explanation: x.explanation, points: x.points, best: x.best })),
      };
    },
    act(g, p, b) {
      const s = p.state;
      if (b.kind !== 'choose' || p.done) fail(400, 'Unknown move');
      const scen = g.content.scenarios.find((x) => x.id === s.order[s.idx]);
      const step = scen.steps.find((x) => x.id === s.step) || fail(400, 'Scenario step missing');
      const ch = step.choices[int(b.choice, -1)] || fail(400, 'Choose an option');
      const best = Math.max(...step.choices.map((c) => int(c.points)));
      s.path.push({ sid: scen.id, stepId: step.id, text: step.text, choice: int(b.choice), choiceText: ch.text, outcome: ch.outcome, explanation: ch.explanation, points: int(ch.points), best });
      p.score += int(ch.points); s.max += best;
      if (ch.next && scen.steps.some((x) => x.id === ch.next)) s.step = ch.next;
      else { s.idx++; const nx = g.content.scenarios.find((x) => x.id === s.order[s.idx]); s.step = nx?.start || nx?.steps[0]?.id || ''; if (!nx) p.done = true; }
      return { outcome: ch.outcome, explanation: ch.explanation, points: int(ch.points), best, ideal: ch.points >= best, done: p.done, score: p.score };
    },
    report(g, fg) {
      const paths = fg.plays.filter((p) => p.gameId === g.id).flatMap((p) => p.state.path || []);
      return { steps: g.content.scenarios.flatMap((sc) => sc.steps.map((st) => {
        const here = paths.filter((x) => x.sid === sc.id && x.stepId === st.id);
        const best = Math.max(...st.choices.map((c) => int(c.points)));
        const choices = st.choices.map((c, i) => ({ text: c.text, points: c.points, picked: here.filter((x) => x.choice === i).length }));
        const mistakes = choices.filter((c) => int(c.points) < best && c.picked).sort((a, b) => b.picked - a.picked);
        return { scenario: sc.title, subject: sc.subject, text: st.text, answered: here.length, ideal: here.filter((x) => x.points >= best).length, choices, commonMistake: mistakes[0]?.text || '' };
      })) };
    },
  },

  // 4. THE PRICE IS RIGHT
  price: {
    prepare(g) { for (const r of g.content.rounds) r.id ||= uid('r'); },
    init: (g, p) => { p.state = { guesses: {} }; },
    view(g, p) {
      const c = g.content, s = p?.state || { guesses: {} };
      const closed = g.status === 'closed';
      return { theme: c.theme, timeLimit: c.timeLimit, roundPoints: c.roundPoints, exactBonus: c.exactBonus, reveal: c.reveal,
        rounds: c.rounds.map((r) => { const my = s.guesses[r.id]; return { id: r.id, name: r.name, description: r.description, imageUrl: r.imageUrl, emoji: r.emoji, guess: my?.amount ?? null, price: (my && c.reveal === 'immediate') || closed ? r.price : undefined, won: my?.won }; }),
        score: p?.score || 0, done: !!p?.done };
    },
    act(g, p, b, { fg, doc }) {
      if (b.kind === 'open') { p.state.opened = { ...(p.state.opened || {}), [b.rid]: p.state.opened?.[b.rid] || now() }; return { ok: true }; }
      if (b.kind !== 'guess') fail(400, 'Unknown move');
      const r = g.content.rounds.find((x) => x.id === b.rid) || fail(400, 'Round not found');
      if (p.state.guesses[r.id]) fail(400, 'You already guessed this one');
      const amount = Math.max(0, Math.round(Number(String(b.amount).replace(/[^0-9.]/g, '')) * 100) / 100);
      if (!amount) fail(400, 'Enter a price');
      const opened = p.state.opened?.[r.id];
      const late = g.content.timeLimit && opened && secsSince(opened) > g.content.timeLimit + 3;
      p.state.guesses[r.id] = { amount, at: now(), late };
      if (g.content.rounds.every((x) => p.state.guesses[x.id])) p.done = true;
      HANDLERS.price.rescore(g, fg, doc);
      const show = g.content.reveal === 'immediate';
      return { amount, late, price: show ? r.price : undefined, over: show ? amount > r.price : undefined, diff: show ? Math.round((r.price - amount) * 100) / 100 : undefined, exact: show ? amount === r.price : undefined, done: p.done, score: p.score };
    },
    // Closest without going over wins each round. Recomputed for everyone whenever a guess comes in.
    rescore(g, fg) {
      const plays = fg.plays.filter((p) => p.gameId === g.id);
      for (const p of plays) { p.score = 0; for (const k of Object.keys(p.state.guesses || {})) p.state.guesses[k].won = false; }
      for (const r of g.content.rounds) {
        const valid = plays.map((p) => ({ p, gs: p.state.guesses?.[r.id] })).filter((x) => x.gs && !x.gs.late && x.gs.amount <= r.price);
        if (!valid.length) continue;
        const best = Math.max(...valid.map((x) => x.gs.amount));
        for (const x of valid.filter((v) => v.gs.amount === best)) { x.gs.won = true; x.p.score += int(g.content.roundPoints) + (best === r.price ? int(g.content.exactBonus) : 0); }
      }
    },
    report(g, fg, doc) {
      const plays = fg.plays.filter((p) => p.gameId === g.id);
      return { rounds: g.content.rounds.map((r) => ({ name: r.name, price: r.price, guesses: plays.map((p) => ({ name: rowName(g, p, doc), amount: p.state.guesses?.[r.id]?.amount, won: p.state.guesses?.[r.id]?.won })).filter((x) => x.amount != null).sort((a, b) => b.amount - a.amount) })) };
    },
  },

  // 5. THE MYSTERY FILES
  mystery: {
    prepare(g) { for (const c of g.content.clues) c.id ||= uid('cl'); for (const q of g.content.questions) q.id ||= uid('q'); for (const s of g.content.suspects) s.id ||= uid('s'); },
    init: (g, p) => { p.state = { unlocked: [], answers: {}, accused: null, correct: null, wrongUnlocks: 0 }; },
    view(g, p) {
      const c = g.content, s = p?.state || { unlocked: [], answers: {} };
      const isOpen = (cl) => !cl.unlock?.question || s.unlocked.includes(cl.id);
      const visible = (cl) => !cl.after || s.unlocked.includes(cl.after) || !c.clues.find((x) => x.id === cl.after)?.unlock?.question;
      return {
        title: c.title, intro: c.intro, imageUrl: c.imageUrl, difficulty: c.difficulty, timeLimit: c.timeLimit, remaining: p ? remaining(p, c.timeLimit * 60) : null,
        suspects: c.suspects.map(({ id, name, description, imageUrl, emoji }) => ({ id, name, description, imageUrl, emoji })),
        clues: c.clues.filter(visible).map((cl) => (isOpen(cl) ? { id: cl.id, title: cl.title, kind: cl.kind, text: cl.text, imageUrl: cl.imageUrl, open: true } : { id: cl.id, title: cl.title, kind: cl.kind, open: false, question: cl.unlock.question })),
        hiddenClues: c.clues.filter((cl) => !visible(cl)).length,
        questions: c.questions.map((q) => ({ id: q.id, q: q.q, options: q.options, points: q.points, answered: s.answers[q.id] != null, choice: s.answers[q.id]?.choice, correct: s.answers[q.id]?.correct, answer: s.answers[q.id] != null ? q.answer : undefined })),
        accused: s.accused, correct: s.correct, solution: p?.done ? c.solution : undefined, score: p?.score || 0, done: !!p?.done,
      };
    },
    act(g, p, b) {
      const c = g.content, s = p.state;
      if (p.done) fail(400, 'Case closed');
      if (b.kind === 'unlock') {
        const cl = c.clues.find((x) => x.id === b.clueId) || fail(400, 'Clue not found');
        if (s.unlocked.includes(cl.id)) return { ok: true };
        if (cl.after && !s.unlocked.includes(cl.after) && c.clues.find((x) => x.id === cl.after)?.unlock?.question) fail(400, 'Unlock the earlier clue first');
        if (!matchText(b.answer, cl.unlock?.answer)) { s.wrongUnlocks++; return { ok: false, message: 'Not quite. Look at the evidence again.' }; }
        s.unlocked.push(cl.id);
        return { ok: true, clue: { title: cl.title, text: cl.text, imageUrl: cl.imageUrl } };
      }
      if (b.kind === 'answer') {
        const q = c.questions.find((x) => x.id === b.qid) || fail(400, 'Question not found');
        if (s.answers[q.id]) fail(400, 'Already answered');
        const correct = int(b.choice) === int(q.answer);
        s.answers[q.id] = { choice: int(b.choice), correct };
        if (correct) p.score += int(q.points);
        return { correct, answer: q.answer, score: p.score };
      }
      if (b.kind === 'accuse') {
        const sus = c.suspects.find((x) => x.id === b.suspectId) || fail(400, 'Choose a suspect');
        s.accused = sus.id; s.correct = sus.id === c.solution.suspectId;
        const limit = c.timeLimit * 60;
        const inTime = !limit || secsSince(p.startedAt) <= limit;
        if (s.correct) p.score += int(c.scoring.solve) + (inTime ? Math.round(int(c.scoring.timeBonus) * timeFrac(p, limit)) : 0);
        else p.score = Math.max(0, p.score - int(c.scoring.wrongPenalty));
        p.done = true;
        return { correct: s.correct, culprit: c.suspects.find((x) => x.id === c.solution.suspectId)?.name, explanation: c.solution.explanation, score: p.score };
      }
      fail(400, 'Unknown move');
    },
    report(g, fg) {
      const plays = fg.plays.filter((p) => p.gameId === g.id && p.done);
      const accusations = {};
      for (const p of plays) accusations[p.state.accused] = (accusations[p.state.accused] || 0) + 1;
      return { solved: plays.filter((p) => p.state.correct).length, finished: plays.length, accusations: g.content.suspects.map((s) => ({ name: s.name, votes: accusations[s.id] || 0, culprit: s.id === g.content.solution.suspectId })) };
    },
  },

  // 6. ESCAPE ROOM
  escape: {
    prepare(g) { for (const pz of g.content.puzzles) { pz.id ||= uid('pz'); pz.requires ||= []; } },
    init: (g, p) => { p.state = { solved: [], hints: [], wrong: 0, escaped: false, failed: false, order: {} }; },
    view(g, p) {
      const c = g.content, s = p?.state || { solved: [], hints: [] };
      const limit = c.timeLimit * 60;
      return {
        theme: c.theme, intro: c.intro, background: c.background, imageUrl: c.imageUrl, timeLimit: c.timeLimit, hintCost: c.hintCost, difficulty: c.difficulty,
        remaining: p ? remaining(p, limit) : null, started: !!p,
        objects: c.objects,
        puzzles: c.puzzles.map((pz) => {
          const locked = (pz.requires || []).some((r) => !s.solved.includes(r));
          const solved = s.solved.includes(pz.id);
          const out = { id: pz.id, title: pz.title, kind: pz.kind, locked, solved, needs: locked ? pz.requires.map((r) => c.puzzles.find((x) => x.id === r)?.title).filter(Boolean) : [] };
          if (!locked) Object.assign(out, { prompt: pz.prompt, imageUrl: pz.imageUrl, options: pz.kind === 'choice' ? pz.options : undefined,
            items: pz.kind === 'order' ? (s.order?.[pz.id] || pz.items) : undefined,
            left: pz.kind === 'match' ? pz.pairs.map((x) => x[0]) : undefined, right: pz.kind === 'match' ? (s.order?.[`${pz.id}:r`] || pz.pairs.map((x) => x[1])) : undefined,
            hint: s.hints.includes(pz.id) ? pz.hint : undefined, hasHint: !!pz.hint });
          if (solved) out.reward = pz.reward;
          return out;
        }),
        solved: s.solved.length, total: c.puzzles.length, hints: s.hints.length, escaped: s.escaped, failed: s.failed, score: p?.score || 0, done: !!p?.done,
      };
    },
    act(g, p, b) {
      const c = g.content, s = p.state;
      const limit = c.timeLimit * 60;
      if (b.kind === 'start') {
        // Shuffle order and match puzzles once per play so everyone gets a fair, stable layout.
        for (const pz of c.puzzles) {
          if (pz.kind === 'order') s.order[pz.id] = shuffle(pz.items);
          if (pz.kind === 'match') s.order[`${pz.id}:r`] = shuffle(pz.pairs.map((x) => x[1]));
        }
        return { ok: true };
      }
      if (p.done) fail(400, s.escaped ? 'You already escaped!' : 'Time is up');
      if (limit && secsSince(p.startedAt) > limit + 3) { s.failed = true; p.done = true; p.score = s.solved.length * 50; return { timeUp: true, score: p.score }; }
      const pz = c.puzzles.find((x) => x.id === b.puzzleId) || fail(400, 'Puzzle not found');
      if ((pz.requires || []).some((r) => !s.solved.includes(r))) fail(400, 'This puzzle is still locked');
      if (b.kind === 'hint') {
        if (!pz.hint) fail(400, 'No hint for this puzzle');
        if (!s.hints.includes(pz.id)) s.hints.push(pz.id);
        return { hint: pz.hint, cost: c.hintCost };
      }
      if (b.kind === 'giveup') { s.failed = true; p.done = true; p.score = s.solved.length * 50; return { gaveUp: true, score: p.score }; }
      if (b.kind !== 'solve') fail(400, 'Unknown move');
      if (s.solved.includes(pz.id)) return { correct: true, reward: pz.reward };
      let correct = false;
      if (pz.kind === 'code' || pz.kind === 'word') correct = matchText(b.answer, pz.answer);
      else if (pz.kind === 'choice') correct = norm(b.answer) === norm(pz.answer);
      else if (pz.kind === 'order') correct = Array.isArray(b.answer) && b.answer.join('|') === (pz.answer || pz.items.join('|'));
      else if (pz.kind === 'match') correct = !!b.answer && pz.pairs.every(([l, r]) => b.answer[l] === r);
      if (!correct) { s.wrong++; return { correct: false }; }
      s.solved.push(pz.id);
      if (s.solved.length === c.puzzles.length) {
        s.escaped = true; p.done = true;
        p.score = Math.max(100, int(c.basePoints) + Math.round(int(c.timeBonus) * timeFrac(p, limit)) - s.hints.length * int(c.hintCost));
      }
      return { correct: true, reward: pz.reward, escaped: s.escaped, score: p.score };
    },
    report(g, fg) {
      const plays = fg.plays.filter((p) => p.gameId === g.id);
      return { started: plays.length, escaped: plays.filter((p) => p.state.escaped).length, avgHints: avg(plays.map((p) => p.state.hints?.length || 0)),
        puzzles: g.content.puzzles.map((pz) => ({ title: pz.title, solved: plays.filter((p) => p.state.solved?.includes(pz.id)).length, hinted: plays.filter((p) => p.state.hints?.includes(pz.id)).length })) };
    },
  },

  // 7. SPOT THE DIFFERENCE
  spot: {
    init: (g, p) => { p.state = { found: [], misses: 0 }; },
    view(g, p) {
      const c = g.content, s = p?.state || { found: [], misses: 0 };
      return { imageA: c.imageA, imageB: c.imageB, count: c.diffs.length, timeLimit: c.timeLimit, penaltySeconds: c.penaltySeconds, difficulty: c.difficulty,
        found: s.found.map((i) => ({ x: c.diffs[i].x, y: c.diffs[i].y, r: c.diffs[i].r })), misses: s.misses, remaining: p && !p.done ? Math.max(0, c.timeLimit - secsSince(p.startedAt) - s.misses * c.penaltySeconds) : null,
        all: p?.done ? c.diffs : undefined, score: p?.score || 0, done: !!p?.done };
    },
    act(g, p, b) {
      const c = g.content, s = p.state;
      if (p.done) fail(400, 'This round is over');
      const used = secsSince(p.startedAt) + s.misses * c.penaltySeconds;
      const finish = () => { p.done = true; p.score = s.found.length * int(c.pointsPer) + (s.found.length === c.diffs.length ? Math.round(int(c.speedBonus) * Math.max(0, 1 - used / c.timeLimit)) : 0); };
      if (b.kind === 'timeout' || (c.timeLimit && used > c.timeLimit + 2)) { finish(); return { timeUp: true, score: p.score, all: c.diffs }; }
      if (b.kind !== 'click') fail(400, 'Unknown move');
      const x = Number(b.x), y = Number(b.y);
      const hit = c.diffs.findIndex((d, i) => !s.found.includes(i) && Math.hypot(d.x - x, (d.y - y) * 0.75) <= Number(d.r) + 2.5);
      if (hit < 0) { s.misses++; return { hit: false, penalty: c.penaltySeconds }; }
      s.found.push(hit);
      if (s.found.length === c.diffs.length) finish();
      return { hit: true, diff: { x: c.diffs[hit].x, y: c.diffs[hit].y, r: c.diffs[hit].r }, found: s.found.length, done: p.done, score: p.score };
    },
    report(g, fg) { const plays = fg.plays.filter((p) => p.gameId === g.id); return { avgFound: avg(plays.map((p) => p.state.found.length)), total: g.content.diffs.length, avgMisses: avg(plays.map((p) => p.state.misses)) }; },
  },

  // 8. PUZZLE RACE
  puzzle: {
    init: (g, p) => { p.state = { placed: [], moves: 0, by: {} }; },
    view(g, p) {
      const c = g.content, s = p?.state || { placed: [] };
      return { imageUrl: c.imageUrl, rows: c.rows, cols: c.cols, timeLimit: c.timeLimit, difficulty: c.difficulty, placed: s.placed, moves: s.moves || 0, collaborative: g.mode === 'company',
        contributors: g.mode === 'company' ? Object.keys(s.by || {}).length : undefined, score: p?.score || 0, done: !!p?.done };
    },
    act(g, p, b, { me }) {
      const c = g.content, s = p.state, n = c.rows * c.cols;
      if (p.done) return { done: true, placed: s.placed };
      if (b.kind !== 'place') fail(400, 'Unknown move');
      const piece = int(b.piece, -1), slot = int(b.slot, -1);
      if (piece < 0 || piece >= n || slot < 0 || slot >= n) fail(400, 'Piece not found');
      s.moves++;
      if (s.placed.includes(piece)) return { ok: true, already: true, placed: s.placed };
      if (piece !== slot) return { ok: false, placed: s.placed };
      s.placed.push(piece);
      s.by[me.id] = (s.by[me.id] || 0) + 1;
      if (g.mode === 'company') p.score = s.placed.length;
      if (s.placed.length === n) {
        p.done = true;
        if (g.mode !== 'company') {
          const accuracy = n / Math.max(n, s.moves);
          p.score = int(c.completePoints) + Math.round(int(c.speedBonus) * timeFrac(p, c.timeLimit) * accuracy);
        }
      }
      return { ok: true, placed: s.placed, done: p.done, score: p.score };
    },
    standings(g, fg, doc) {
      if (g.mode !== 'company') return defaultStandings(g, fg, doc);
      const p = fg.plays.find((x) => x.gameId === g.id && x.key === 'company');
      return Object.entries(p?.state.by || {}).map(([id, n]) => ({ key: `user:${id}`, name: nameOf(doc, id), userIds: [id], score: n, done: !!p?.done, seconds: null })).sort((a, b) => b.score - a.score);
    },
    report(g, fg) { const plays = fg.plays.filter((p) => p.gameId === g.id); return { attempts: plays.reduce((s, p) => s + (p.state.moves || 0), 0), completed: plays.filter((p) => p.done).length, pieces: g.content.rows * g.content.cols }; },
  },

  // 9. MEMORY MASTER
  memory: {
    init(g, p) { const n = g.content.cards.length; p.state = { deck: shuffle([...Array(n).keys(), ...Array(n).keys()]), matched: [], first: null, moves: 0 }; },
    view(g, p) {
      const c = g.content, s = p?.state;
      const face = (i) => c.cards[s.deck[i]];
      return { display: c.display, timeLimit: c.timeLimit, difficulty: c.difficulty, count: c.cards.length * 2,
        faces: s ? s.deck.map((_, i) => (s.matched.includes(i) || s.first === i ? face(i) : null)) : null,
        moves: s?.moves || 0, pairs: c.cards.length, matched: (s?.matched.length || 0) / 2, score: p?.score || 0, done: !!p?.done };
    },
    act(g, p, b) {
      const c = g.content, s = p.state;
      if (p.done) fail(400, 'Already finished');
      if (b.kind !== 'flip') fail(400, 'Unknown move');
      const i = int(b.index, -1);
      if (i < 0 || i >= s.deck.length || s.matched.includes(i) || s.first === i) fail(400, 'Pick another card');
      const face = c.cards[s.deck[i]];
      if (s.first == null) { s.first = i; return { face, index: i }; }
      const j = s.first; s.first = null; s.moves++;
      const match = s.deck[i] === s.deck[j];
      if (match) s.matched.push(i, j);
      if (s.matched.length === s.deck.length) {
        p.done = true;
        const extra = Math.max(0, s.moves - c.cards.length);
        p.score = Math.max(50, int(c.basePoints) + c.cards.length * 10 - extra * int(c.movePenalty) - Math.round(secsSince(p.startedAt) / 2));
      }
      return { face, index: i, other: j, otherFace: c.cards[s.deck[j]], match, moves: s.moves, done: p.done, score: p.score };
    },
    report(g, fg) { const plays = fg.plays.filter((p) => p.gameId === g.id && p.done); return { avgMoves: avg(plays.map((p) => p.state.moves)), bestMoves: Math.min(...plays.map((p) => p.state.moves), Infinity) === Infinity ? null : Math.min(...plays.map((p) => p.state.moves)) }; },
  },

  // 10. WORD DETECTIVE
  wordsearch: {
    prepare(g) {
      const c = g.content;
      c.words = [...new Set((c.words || []).map((w) => String(w).toUpperCase().replace(/[^A-Z]/g, '')).filter((w) => w.length >= 2))];
      const sig = JSON.stringify([c.words, c.size, c.directions]);
      if (c.sig === sig && c.grid) return;
      const built = buildWordSearch(c.words, Math.max(6, Math.min(20, int(c.size, 12))), c.directions);
      c.grid = built.grid; c.placements = built.placements; c.sig = sig;
      c.words = built.placements.map((x) => x.word);
    },
    init: (g, p) => { p.state = { found: [] }; },
    view(g, p) {
      const c = g.content, s = p?.state || { found: [] };
      return { grid: c.grid, words: c.words, timeLimit: c.timeLimit, difficulty: c.difficulty, remaining: p && !p.done ? remaining(p, c.timeLimit) : null,
        found: s.found.map((w) => { const pl = c.placements.find((x) => x.word === w); return { word: w, cells: cellsOf(pl) }; }), score: p?.score || 0, done: !!p?.done,
        all: p?.done ? c.placements.map((pl) => ({ word: pl.word, cells: cellsOf(pl) })) : undefined };
    },
    act(g, p, b) {
      const c = g.content, s = p.state;
      if (p.done) fail(400, 'Already finished');
      const finish = () => { p.done = true; p.score = s.found.length * int(c.pointsPer) + (s.found.length === c.words.length ? Math.round(int(c.completeBonus) * (0.5 + 0.5 * timeFrac(p, c.timeLimit))) : 0); };
      if (b.kind === 'finish' || (c.timeLimit && secsSince(p.startedAt) > c.timeLimit + 3)) { finish(); return { timeUp: b.kind !== 'finish', score: p.score }; }
      if (b.kind !== 'find') fail(400, 'Unknown move');
      const [r1, c1] = b.start || [], [r2, c2] = b.end || [];
      const pl = c.placements.find((x) => { const e = endOf(x); return (x.r === r1 && x.c === c1 && e[0] === r2 && e[1] === c2) || (x.r === r2 && x.c === c2 && e[0] === r1 && e[1] === c1); });
      if (!pl || s.found.includes(pl.word)) return { ok: false };
      s.found.push(pl.word);
      p.score = s.found.length * int(c.pointsPer);
      if (s.found.length === c.words.length) finish();
      return { ok: true, word: pl.word, cells: cellsOf(pl), done: p.done, score: p.score };
    },
    report(g, fg) { const plays = fg.plays.filter((p) => p.gameId === g.id); return { words: g.content.words.map((w) => ({ word: w, found: plays.filter((p) => p.state.found?.includes(w)).length })) }; },
  },

  // 11. SCAVENGER HUNT
  scavenger: {
    prepare(g) { for (const it of g.content.items) it.id ||= uid('i'); },
    view(g, p, { fg }) {
      const subs = p ? subsFor(fg, g, 'scav').filter((s) => s.playId === p.id) : [];
      return { review: g.content.review, completeBonus: g.content.completeBonus,
        items: g.content.items.map((it) => { const sub = subs.filter((s) => s.itemId === it.id).sort((a, b) => b.at.localeCompare(a.at))[0]; return { ...it, status: sub?.status || '', photo: sub?.photo || '', text: sub?.text || '', note: sub?.note || '', by: sub?.userId }; }),
        approved: subs.filter((s) => s.status === 'approved').length, score: p?.score || 0, done: !!p?.done };
    },
    act(g, p, b, { fg, me }) {
      if (b.kind !== 'submit') fail(400, 'Unknown move');
      const it = g.content.items.find((x) => x.id === b.itemId) || fail(400, 'Challenge not found');
      const existing = subsFor(fg, g, 'scav').find((s) => s.playId === p.id && s.itemId === it.id && s.status !== 'rejected');
      if (existing) fail(400, existing.status === 'approved' ? 'Already approved' : 'Already submitted, waiting for review');
      if (it.proof === 'photo' && !b.photo) fail(400, 'Add a photo as proof');
      if (it.proof === 'text' && !String(b.text || '').trim()) fail(400, 'Add a note as proof');
      if (b.text) screenOrFail(fg, b.text, 'Your note');
      fg.subs.push({ id: uid('s-'), gameId: g.id, kind: 'scav', playId: p.id, itemId: it.id, userId: me.id, photo: String(b.photo || '').slice(0, 500), text: String(b.text || '').slice(0, 300), status: g.content.review ? 'pending' : 'approved', at: now() });
      HANDLERS.scavenger.rescore(g, fg);
      return { status: g.content.review ? 'pending' : 'approved', score: p.score, done: p.done };
    },
    rescore(g, fg) {
      for (const p of fg.plays.filter((x) => x.gameId === g.id)) {
        const ok = new Set(subsFor(fg, g, 'scav').filter((s) => s.playId === p.id && s.status === 'approved').map((s) => s.itemId));
        p.score = g.content.items.filter((it) => ok.has(it.id)).reduce((s, it) => s + int(it.points), 0);
        if (ok.size === g.content.items.length) { p.score += int(g.content.completeBonus); p.done = true; }
      }
    },
    report(g, fg) { const subs = subsFor(fg, g, 'scav'); return { items: g.content.items.map((it) => ({ title: it.title, approved: subs.filter((s) => s.itemId === it.id && s.status === 'approved').length, pending: subs.filter((s) => s.itemId === it.id && s.status === 'pending').length })) }; },
  },

  // 12. CAPTION CONTEST
  caption: {
    view(g, p, { fg, me, doc }) {
      const c = g.content, subs = subsFor(fg, g, 'caption');
      const mine = subs.filter((s) => s.userId === me.id);
      const shown = subs.filter((s) => s.status === 'approved');
      const out = { phase: g.phase, imageUrl: c.imageUrl, prompt: c.prompt, maxPerPerson: c.maxPerPerson, moderate: c.moderate, entries: shown.length,
        mine: mine.map((s) => ({ id: s.id, text: s.text, status: s.status, votes: g.phase === 'results' ? s.votes.length : undefined })) };
      if (g.phase === 'vote') out.captions = shown.slice().sort((a, b) => hash(a.id + me.id) - hash(b.id + me.id)).map((s) => ({ id: s.id, text: s.text, mine: s.userId === me.id, voted: s.votes.includes(me.id) }));
      if (g.phase === 'results') out.captions = shown.slice().sort((a, b) => b.votes.length - a.votes.length).map((s) => ({ id: s.id, text: s.text, votes: s.votes.length, by: nameOf(doc, s.userId), mine: s.userId === me.id }));
      return out;
    },
    act(g, p, b, { fg, me }) {
      const c = g.content, subs = subsFor(fg, g, 'caption');
      if (b.kind === 'caption') {
        if (g.phase !== 'submit') fail(400, 'Caption submissions are closed');
        const text = String(b.text || '').trim().slice(0, 200);
        if (!text) fail(400, 'Write a caption');
        if (subs.filter((s) => s.userId === me.id && s.status !== 'rejected' && s.status !== 'removed').length >= (c.maxPerPerson || 1)) fail(400, `You can submit ${c.maxPerPerson || 1} caption${(c.maxPerPerson || 1) > 1 ? 's' : ''}`);
        screenOrFail(fg, text, 'Your caption');
        fg.subs.push({ id: uid('s-'), gameId: g.id, kind: 'caption', userId: me.id, text, status: c.moderate ? 'pending' : 'approved', votes: [], reports: [], at: now() });
        p.done = true;
        return { status: c.moderate ? 'pending' : 'approved' };
      }
      if (b.kind === 'vote') {
        if (g.phase !== 'vote') fail(400, 'Voting is not open');
        const s = subs.find((x) => x.id === b.subId && x.status === 'approved') || fail(400, 'Caption not found');
        if (s.userId === me.id) fail(400, "You can't vote for your own caption");
        const limit = c.votesPerPerson || 1;
        const myVotes = subs.filter((x) => x.votes.includes(me.id));
        if (s.votes.includes(me.id)) s.votes = s.votes.filter((x) => x !== me.id);
        else { if (myVotes.length >= limit) myVotes[0].votes = myVotes[0].votes.filter((x) => x !== me.id); s.votes.push(me.id); }
        return { ok: true };
      }
      if (b.kind === 'report') return reportSub(fg, g, b, me);
      fail(400, 'Unknown move');
    },
    standings(g, fg, doc) {
      const by = {};
      for (const s of subsFor(fg, g, 'caption').filter((x) => x.status === 'approved')) by[s.userId] = Math.max(by[s.userId] || 0, s.votes.length);
      return Object.entries(by).map(([id, v]) => ({ key: `user:${id}`, name: nameOf(doc, id), userIds: [id], score: v, done: true, seconds: null })).sort((a, b) => b.score - a.score);
    },
    report(g, fg, doc) { return { captions: subsFor(fg, g, 'caption').map((s) => ({ id: s.id, text: s.text, by: nameOf(doc, s.userId), votes: s.votes.length, status: s.status, reports: s.reports?.length || 0 })).sort((a, b) => b.votes - a.votes) }; },
  },

  // 13. WHO'S THAT?
  whosthat: {
    onPhase(g, to, doc, fg) {
      if (to === 'play') {
        const c = g.content;
        const facts = shuffle(subsFor(fg, g, 'fact').filter((s) => s.status === 'approved' || (!c.approval && s.status === 'pending'))).slice(0, c.perRound || 10);
        const optOut = new Set(g.live.optOut || []);
        const pool = doc.users.filter((u) => u.active !== false && u.role !== 'client_admin' && !optOut.has(u.id)).map((u) => u.id);
        g.live.round = facts.map((f) => ({ factId: f.id, text: f.text, theme: f.theme, options: shuffle([f.userId, ...shuffle(pool.filter((id) => id !== f.userId)).slice(0, Math.max(1, (c.options || 4) - 1))]) }));
      }
    },
    init: (g, p) => { p.state = { guesses: {} }; },
    view(g, p, { fg, me, doc }) {
      const c = g.content;
      const mine = subsFor(fg, g, 'fact').filter((s) => s.userId === me.id);
      const out = { phase: g.phase, themes: c.themes, maxFacts: c.maxFacts, approval: c.approval, optedOut: (g.live.optOut || []).includes(me.id), mine: mine.map((s) => ({ id: s.id, text: s.text, theme: s.theme, status: s.status })), submitted: new Set(subsFor(fg, g, 'fact').map((s) => s.userId)).size };
      if (g.phase === 'play' || g.status === 'closed') {
        const s = p?.state || { guesses: {} };
        const factOwner = (id) => fg.subs.find((x) => x.id === id)?.userId;
        out.round = (g.live.round || []).map((f) => {
          const own = factOwner(f.factId) === me.id;
          const gs = s.guesses[f.factId];
          return { factId: f.factId, text: f.text, theme: f.theme, own, options: f.options.map((id) => ({ id, name: nameOf(doc, id) })), guess: gs?.userId, correct: gs?.correct, answer: gs || own || g.status === 'closed' ? { id: factOwner(f.factId), name: nameOf(doc, factOwner(f.factId)) } : undefined };
        });
        out.score = p?.score || 0; out.done = !!p?.done;
      }
      return out;
    },
    act(g, p, b, { fg, me }) {
      const c = g.content;
      if (b.kind === 'fact') {
        if (g.phase !== 'collect') fail(400, 'Fact submissions are closed');
        const text = String(b.text || '').trim().slice(0, 200);
        if (!text) fail(400, 'Write a fact');
        if (subsFor(fg, g, 'fact').filter((s) => s.userId === me.id && s.status !== 'rejected').length >= (c.maxFacts || 1)) fail(400, `You can share up to ${c.maxFacts || 1} facts`);
        screenOrFail(fg, text, 'Your fact');
        g.live.optOut = (g.live.optOut || []).filter((x) => x !== me.id);
        fg.subs.push({ id: uid('s-'), gameId: g.id, kind: 'fact', userId: me.id, text, theme: String(b.theme || '').slice(0, 40), status: c.approval ? 'pending' : 'approved', at: now() });
        return { status: c.approval ? 'pending' : 'approved', noParticipation: false };
      }
      if (b.kind === 'optout') {
        g.live.optOut = [...new Set([...(g.live.optOut || []), me.id])];
        for (const s of subsFor(fg, g, 'fact').filter((x) => x.userId === me.id)) s.status = 'removed';
        return { ok: true, noParticipation: true };
      }
      if (b.kind === 'guess') {
        if (g.phase !== 'play') fail(400, 'Guessing has not started');
        const f = (g.live.round || []).find((x) => x.factId === b.factId) || fail(400, 'Fact not found');
        const owner = fg.subs.find((x) => x.id === f.factId)?.userId;
        if (owner === me.id) fail(400, 'That one is yours!');
        if (p.state.guesses[f.factId]) fail(400, 'Already guessed');
        const correct = b.userId === owner;
        p.state.guesses[f.factId] = { userId: b.userId, correct };
        if (correct) p.score += int(c.pointsPer);
        const todo = g.live.round.filter((x) => fg.subs.find((s) => s.id === x.factId)?.userId !== me.id);
        if (todo.every((x) => p.state.guesses[x.factId])) p.done = true;
        return { correct, answer: owner, score: p.score, done: p.done };
      }
      fail(400, 'Unknown move');
    },
  },

  // 14. THIS OR THAT
  thisorthat: {
    prepare(g) { for (const q of g.content.questions) q.id ||= uid('q'); },
    init: (g, p) => { p.state = { votes: {} }; },
    view(g, p, { fg, me, doc }) {
      const c = g.content, s = p?.state || { votes: {} };
      const all = fg.plays.filter((x) => x.gameId === g.id);
      const closed = g.status === 'closed';
      return { anonymous: c.anonymous, comments: c.comments, predict: c.predict, theme: c.theme, showResults: c.showResults, score: p?.score || 0, done: !!p?.done,
        questions: c.questions.map((q) => {
          const my = s.votes[q.id];
          const show = closed || (my && c.showResults === 'after-vote');
          const tally = show ? tallyVotes(all, q.id) : null;
          return { id: q.id, q: q.q, a: q.a, b: q.b, vote: my?.choice, predict: my?.predict, tally,
            voters: show && !c.anonymous ? { a: all.filter((x) => x.state.votes?.[q.id]?.choice === 'a').map((x) => nameOf(doc, x.members[0])), b: all.filter((x) => x.state.votes?.[q.id]?.choice === 'b').map((x) => nameOf(doc, x.members[0])) } : undefined,
            commentList: c.comments && my ? subsFor(fg, g, 'comment').filter((x) => x.qid === q.id && x.status === 'approved').map((x) => ({ id: x.id, text: x.text, by: nameOf(doc, x.userId), at: x.at })) : undefined };
        }) };
    },
    act(g, p, b, { fg, doc, me }) {
      const c = g.content;
      if (b.kind === 'vote') {
        const q = c.questions.find((x) => x.id === b.qid) || fail(400, 'Question not found');
        if (p.state.votes[q.id]) fail(400, 'You already voted');
        if (!['a', 'b'].includes(b.choice)) fail(400, 'Pick one');
        p.state.votes[q.id] = { choice: b.choice, predict: ['a', 'b'].includes(b.predict) ? b.predict : '' };
        if (c.questions.every((x) => p.state.votes[x.id])) p.done = true;
        HANDLERS.thisorthat.rescore(g, fg, doc);
        return { ok: true, tally: c.showResults === 'after-vote' ? tallyVotes(fg.plays.filter((x) => x.gameId === g.id), q.id) : null, done: p.done };
      }
      if (b.kind === 'comment') {
        if (!c.comments) fail(400, 'Comments are off');
        const text = String(b.text || '').trim().slice(0, 300);
        if (!text) fail(400, 'Write a comment');
        screenOrFail(fg, text, 'Your comment');
        fg.subs.push({ id: uid('s-'), gameId: g.id, kind: 'comment', qid: b.qid, userId: me.id, text, status: 'approved', reports: [], at: now() });
        return { ok: true, noParticipation: true };
      }
      if (b.kind === 'report') return reportSub(fg, g, b, me);
      fail(400, 'Unknown move');
    },
    // Points for each vote, plus a bonus for predicting the majority (judged on current totals, final at close).
    rescore(g, fg) {
      const plays = fg.plays.filter((x) => x.gameId === g.id);
      const majority = Object.fromEntries(g.content.questions.map((q) => { const t = tallyVotes(plays, q.id); return [q.id, t.a === t.b ? '' : t.a > t.b ? 'a' : 'b']; }));
      for (const p of plays) {
        const v = Object.entries(p.state.votes || {});
        p.score = v.length * int(g.content.pointsPerVote) + (g.content.predict ? v.filter(([qid, x]) => x.predict && x.predict === majority[qid]).length * int(g.content.predictBonus) : 0);
      }
    },
    report(g, fg) { const plays = fg.plays.filter((x) => x.gameId === g.id); return { questions: g.content.questions.map((q) => ({ a: q.a.label, b: q.b.label, ...tallyVotes(plays, q.id) })) }; },
  },

  // 15. TEAM BINGO
  bingo: {
    prepare(g) { for (const sq of g.content.squares) sq.id ||= uid('b'); },
    init(g, p) {
      const c = g.content, n = c.size * c.size;
      const free = c.size % 2 === 1;
      let ids = c.randomize ? shuffle(c.squares.map((x) => x.id)) : c.squares.map((x) => x.id);
      ids = ids.slice(0, n - (free ? 1 : 0));
      while (ids.length < n - (free ? 1 : 0)) ids.push('free');
      if (free) ids.splice(Math.floor(n / 2), 0, 'free');
      p.state = { card: ids, marked: ids.map((x) => x === 'free'), pending: [], lines: 0, bingoAt: '' };
    },
    view(g, p, { fg }) {
      const c = g.content, s = p?.state;
      const sq = (id) => (id === 'free' ? { id: 'free', text: 'FREE', emoji: '⭐' } : c.squares.find((x) => x.id === id) || { id, text: '?' });
      const subs = p ? subsFor(fg, g, 'bingo').filter((x) => x.playId === p.id) : [];
      return { size: c.size, pattern: c.pattern, review: c.review, points: { square: c.squarePoints, line: c.linePoints, blackout: c.blackoutPoints },
        card: s ? s.card.map((id, i) => ({ ...sq(id), marked: s.marked[i], pending: subs.some((x) => x.squareId === id && x.status === 'pending') })) : null,
        lines: s?.lines || 0, bingo: !!s?.bingoAt, score: p?.score || 0, done: !!p?.done };
    },
    act(g, p, b, { fg, me }) {
      const c = g.content, s = p.state;
      if (b.kind !== 'mark') fail(400, 'Unknown move');
      const i = s.card.indexOf(b.squareId);
      if (i < 0) fail(400, 'Square not on your card');
      if (s.marked[i]) fail(400, 'Already marked');
      const sq = c.squares.find((x) => x.id === b.squareId);
      if (sq.proof === 'photo' && !b.photo) fail(400, 'Add a photo as proof');
      if (sq.proof === 'text' && !String(b.text || '').trim()) fail(400, 'Tell us how you did it');
      if (b.text) screenOrFail(fg, b.text, 'Your note');
      if (c.review && sq.proof !== 'none') {
        if (subsFor(fg, g, 'bingo').some((x) => x.playId === p.id && x.squareId === sq.id && x.status === 'pending')) fail(400, 'Waiting for review');
        fg.subs.push({ id: uid('s-'), gameId: g.id, kind: 'bingo', playId: p.id, squareId: sq.id, userId: me.id, photo: String(b.photo || '').slice(0, 500), text: String(b.text || '').slice(0, 300), status: 'pending', at: now() });
        return { pending: true };
      }
      s.marked[i] = true;
      if (sq.proof !== 'none') fg.subs.push({ id: uid('s-'), gameId: g.id, kind: 'bingo', playId: p.id, squareId: sq.id, userId: me.id, photo: String(b.photo || '').slice(0, 500), text: String(b.text || '').slice(0, 300), status: 'approved', at: now() });
      bingoScore(g, p);
      return { marked: true, lines: s.lines, bingo: !!s.bingoAt, score: p.score, done: p.done };
    },
    rescore(g, fg) {
      for (const p of fg.plays.filter((x) => x.gameId === g.id)) {
        for (const sub of subsFor(fg, g, 'bingo').filter((x) => x.playId === p.id && x.status === 'approved')) { const i = p.state.card.indexOf(sub.squareId); if (i >= 0) p.state.marked[i] = true; }
        bingoScore(g, p);
      }
    },
    standings(g, fg, doc) {
      return defaultStandings(g, fg, doc).map((r) => ({ ...r, bingoAt: fg.plays.find((p) => p.gameId === g.id && p.key === r.key)?.state.bingoAt || '' }))
        .sort((a, b) => ((a.bingoAt ? 0 : 1) - (b.bingoAt ? 0 : 1)) || (a.bingoAt || '').localeCompare(b.bingoAt || '') || b.score - a.score);
    },
    report(g, fg) { const plays = fg.plays.filter((x) => x.gameId === g.id); return { squares: g.content.squares.map((sq) => ({ text: sq.text, done: plays.filter((p) => p.state.marked?.[p.state.card.indexOf(sq.id)]).length })), winners: plays.filter((p) => p.state.bingoAt).length }; },
  },

  // 16. THE AMAZING RACE
  race: {
    prepare(g) {
      for (const cp of g.content.checkpoints) {
        cp.id ||= uid('c');
        if (cp.kind === 'scramble') { const w = String(cp.word || cp.answer || '').toUpperCase(); cp.word = w; if (!cp.scrambled || cp.scrambled.length !== w.length) { let m = w; for (let t = 0; t < 10 && m === w && w.length > 1; t++) m = shuffle(w.split('')).join(''); cp.scrambled = m; } }
      }
    },
    init: (g, p) => { p.state = { done: {}, attempts: {} }; },
    view(g, p, { fg, doc }) {
      const c = g.content, s = p?.state || { done: {}, attempts: {} };
      const nextIdx = c.checkpoints.findIndex((cp) => !s.done[cp.id]);
      const all = fg.plays.filter((x) => x.gameId === g.id);
      return { theme: c.theme, inOrder: c.inOrder, timeLimit: c.timeLimit, finishBonus: c.finishBonus, score: p?.score || 0, done: !!p?.done,
        checkpoints: c.checkpoints.map((cp, i) => {
          const locked = c.inOrder && i > nextIdx && nextIdx >= 0;
          const out = { id: cp.id, title: cp.title, kind: cp.kind, points: cp.points, bonus: !!cp.bonus, done: !!s.done[cp.id], locked, attempts: s.attempts[cp.id] || 0 };
          if (!locked) Object.assign(out, { prompt: cp.prompt, options: cp.options, scrambled: cp.scrambled, imageUrl: cp.imageUrl });
          return out;
        }),
        teams: all.map((x) => ({ name: rowName(g, x, doc), progress: Object.keys(x.state.done || {}).length, finished: !!x.state.finishedAt, mine: x.id === p?.id })).sort((a, b) => b.progress - a.progress),
        total: c.checkpoints.length };
    },
    act(g, p, b, { fg, doc }) {
      const c = g.content, s = p.state;
      if (b.kind !== 'solve') fail(400, 'Unknown move');
      if (p.done) fail(400, 'You already crossed the finish line');
      const idx = c.checkpoints.findIndex((x) => x.id === b.cpId);
      const cp = c.checkpoints[idx] || fail(400, 'Checkpoint not found');
      if (s.done[cp.id]) fail(400, 'Already done');
      if (c.inOrder && c.checkpoints.slice(0, idx).some((x) => !s.done[x.id] && !x.bonus)) fail(400, 'Finish the earlier checkpoints first');
      s.attempts[cp.id] = (s.attempts[cp.id] || 0) + 1;
      let ok = false;
      if (cp.kind === 'trivia' || cp.kind === 'scenario') ok = String(b.answer) === String(cp.answer);
      else if (cp.kind === 'scramble') ok = matchText(b.answer, cp.word);
      else if (cp.kind === 'photo') { ok = !!b.photo; if (!ok) fail(400, 'Add a photo'); }
      else { const t = String(b.answer || '').trim(); if (!t) fail(400, 'Type your answer'); screenOrFail(fg, t, 'Your answer'); ok = !cp.answer || matchText(t, cp.answer); }
      if (!ok) return { correct: false, attempts: s.attempts[cp.id] };
      s.done[cp.id] = { at: now(), answer: cp.kind === 'photo' ? b.photo : String(b.answer || '').slice(0, 200) };
      if (c.checkpoints.filter((x) => !x.bonus).every((x) => s.done[x.id])) { s.finishedAt = now(); p.done = true; }
      HANDLERS.race.rescore(g, fg, doc);
      return { correct: true, finished: p.done, score: p.score };
    },
    rescore(g, fg) {
      const plays = fg.plays.filter((x) => x.gameId === g.id);
      for (const p of plays) p.score = g.content.checkpoints.filter((cp) => p.state.done?.[cp.id]).reduce((s, cp) => s + int(cp.points), 0);
      plays.filter((p) => p.state.finishedAt).sort((a, b) => a.state.finishedAt.localeCompare(b.state.finishedAt)).forEach((p, i) => { p.score += int(g.content.finishBonus?.[i]); });
    },
    standings(g, fg, doc) {
      return defaultStandings(g, fg, doc).map((r) => { const p = fg.plays.find((x) => x.gameId === g.id && x.key === r.key); return { ...r, fin: p?.state.finishedAt || '', progress: Object.keys(p?.state.done || {}).length }; })
        .sort((a, b) => ((a.fin ? 0 : 1) - (b.fin ? 0 : 1)) || (a.fin || '').localeCompare(b.fin || '') || b.progress - a.progress || b.score - a.score);
    },
    report(g, fg, doc) { const plays = fg.plays.filter((x) => x.gameId === g.id); return { checkpoints: g.content.checkpoints.map((cp) => ({ title: cp.title, done: plays.filter((p) => p.state.done?.[cp.id]).length, attempts: plays.reduce((s, p) => s + (p.state.attempts?.[cp.id] || 0), 0) })), teams: plays.map((p) => ({ name: rowName(g, p, doc), progress: Object.keys(p.state.done || {}).length, finishedAt: p.state.finishedAt || '' })) }; },
  },

  // 17. STORY CHAIN
  story: {
    prepare(g, doc, fg) {
      const c = g.content;
      screenOrFail(fg, `${c.prompt} ${c.theme}`, 'The story prompt');
      const want = Math.max(1, Math.min(10, int(c.stories, 1)));
      g.live.stories ||= [];
      while (g.live.stories.length < want) g.live.stories.push({ id: uid('st'), title: `Story ${g.live.stories.length + 1}`, sentences: [], done: false, votes: {} });
      if (c.order === 'fixed' && !(c.fixedOrder || []).length) c.fixedOrder = shuffle(doc.users.filter((u) => u.active !== false && u.role !== 'client_admin').map((u) => u.id));
    },
    view(g, p, { me, doc }) {
      const c = g.content;
      return { phase: g.phase, prompt: c.prompt, theme: c.theme, length: c.length, perPerson: c.perPerson, wordLimit: c.wordLimit, order: c.order, voting: c.voting, voteCategory: c.voteCategory,
        stories: (g.live.stories || []).map((st) => {
          const ok = st.sentences.filter((x) => x.status === 'ok');
          const turn = c.order === 'fixed' ? turnOf(g, st) : null;
          const mine = ok.filter((x) => x.userId === me.id).length;
          const last = ok[ok.length - 1];
          let canAdd = g.phase === 'write' && !st.done && mine < c.perPerson && (c.order === 'fixed' ? turn === me.id : last?.userId !== me.id);
          return { id: st.id, title: st.title, done: st.done, count: ok.length,
            sentences: ok.map((x) => ({ id: x.id, text: x.text, by: nameOf(doc, x.userId).split(' ')[0], mine: x.userId === me.id, reported: (x.reports || []).includes(me.id) })),
            turn: turn ? { id: turn, name: nameOf(doc, turn), mine: turn === me.id } : null, canAdd, myCount: mine,
            votes: g.phase === 'results' ? Object.values(st.votes).length : undefined, myVote: Object.entries(st.votes).some(([u]) => u === me.id) };
        }) };
    },
    act(g, p, b, { fg, me, doc }) {
      const c = g.content;
      const st = (g.live.stories || []).find((x) => x.id === b.storyId) || fail(400, 'Story not found');
      if (b.kind === 'add') {
        if (g.phase !== 'write' || st.done) fail(400, 'This story is finished');
        const text = String(b.text || '').trim().replace(/\s+/g, ' ');
        if (!text) fail(400, 'Write a sentence');
        const words = text.split(' ').length;
        if (c.wordLimit && words > c.wordLimit) fail(400, `Keep it to ${c.wordLimit} words or fewer`);
        if ((text.match(/[.!?]+(\s|$)/g) || []).length > 1) fail(400, 'Add just one sentence');
        screenOrFail(fg, text, 'That sentence');
        const ok = st.sentences.filter((x) => x.status === 'ok');
        if (ok.filter((x) => x.userId === me.id).length >= c.perPerson) fail(400, `You can add up to ${c.perPerson} sentences to a story`);
        if (c.order === 'fixed') { if (turnOf(g, st) !== me.id) fail(400, "It's not your turn yet"); }
        else if (ok[ok.length - 1]?.userId === me.id) fail(400, 'Let someone else add the next sentence');
        st.sentences.push({ id: uid('se'), userId: me.id, text: /[.!?]["')]*$/.test(text) ? text : `${text}.`, at: now(), status: 'ok', reports: [] });
        p.done = true;
        if (ok.length + 1 >= c.length) {
          st.done = true;
          for (const id of new Set(st.sentences.filter((x) => x.status === 'ok').map((x) => x.userId))) award(doc, fg, id, `story-${st.id}`, P(g, fg, 'complete'), g, `${g.title}: helped finish ${st.title}`);
        }
        if (g.live.stories.every((x) => x.done)) setPhase(doc, fg, g, c.voting ? 'vote' : 'results');
        return { ok: true };
      }
      if (b.kind === 'vote') {
        if (g.phase !== 'vote') fail(400, 'Voting is not open');
        for (const x of g.live.stories) delete x.votes[me.id];
        st.votes[me.id] = true;
        return { ok: true, noParticipation: false };
      }
      if (b.kind === 'report') {
        const se = st.sentences.find((x) => x.id === b.sentenceId) || fail(400, 'Sentence not found');
        se.reports = [...new Set([...(se.reports || []), me.id])];
        if (se.reports.length >= 3) se.status = 'hidden';
        fg.subs.push({ id: uid('s-'), gameId: g.id, kind: 'report', target: `story:${st.id}:${se.id}`, text: se.text, reason: String(b.reason || '').slice(0, 200), userId: me.id, status: 'open', at: now() });
        return { ok: true, message: 'Thanks. An admin will review it.', noParticipation: true };
      }
      fail(400, 'Unknown move');
    },
    standings(g, fg, doc) {
      return (g.live.stories || []).map((st) => ({ key: `story:${st.id}`, name: st.title, userIds: [...new Set(st.sentences.filter((x) => x.status === 'ok').map((x) => x.userId))], score: Object.keys(st.votes).length, done: st.done, seconds: null }))
        .filter((r) => r.userIds.length).sort((a, b) => b.score - a.score);
    },
    report(g, fg, doc) {
      return { stories: (g.live.stories || []).map((st) => ({ id: st.id, title: st.title, done: st.done, votes: Object.keys(st.votes).length,
        sentences: st.sentences.map((x) => ({ id: x.id, text: x.text, by: nameOf(doc, x.userId), status: x.status, reports: (x.reports || []).length })) })),
        reports: subsFor(fg, g, 'report').map((r) => ({ ...r, by: nameOf(doc, r.userId) })) };
    },
  },
};

// ---------- handler helpers ----------
const avg = (xs) => (xs.length ? Math.round((xs.reduce((s, x) => s + Number(x || 0), 0) / xs.length) * 10) / 10 : 0);
const hash = (s) => { let h = 0; for (const ch of s) h = (h * 31 + ch.charCodeAt(0)) | 0; return h; };
const clueOf = (c, k) => { const [ci, i] = k.split('-').map(Number); const cl = c.categories[ci]?.clues[i]; return cl ? { q: cl.q, imageUrl: cl.imageUrl, value: cl.value, category: c.categories[ci].name } : {}; };
const allAnswered = (c, s) => c.categories.every((cat, ci) => cat.clues.every((_, i) => s.answered?.[`${ci}-${i}`]));
function tokenHit(given, answer) {
  const g = new Set(singular(norm(given)).split(' ')), a = singular(norm(answer)).split(' ').filter((w) => w.length >= 4);
  return a.length > 0 && a.every((w) => g.has(w));
}
function tallyVotes(plays, qid) {
  const a = plays.filter((p) => p.state.votes?.[qid]?.choice === 'a').length, b = plays.filter((p) => p.state.votes?.[qid]?.choice === 'b').length;
  return { a, b, total: a + b };
}
function reportSub(fg, g, b, me) {
  const s = fg.subs.find((x) => x.id === b.subId && x.gameId === g.id) || fail(400, 'Not found');
  s.reports = [...new Set([...(s.reports || []), me.id])];
  if (s.reports.length >= 3 && s.status === 'approved') s.status = 'pending';
  fg.subs.push({ id: uid('s-'), gameId: g.id, kind: 'report', target: `sub:${s.id}`, text: s.text, reason: String(b.reason || '').slice(0, 200), userId: me.id, status: 'open', at: now() });
  return { ok: true, message: 'Thanks. An admin will review it.', noParticipation: true };
}
function turnOf(g, st) {
  const order = g.content.fixedOrder || [];
  if (!order.length) return null;
  const ok = st.sentences.filter((x) => x.status === 'ok');
  let skips = 0;
  if (g.content.turnMinutes) { const since = ok.length ? ok[ok.length - 1].at : g.publishedAt || g.createdAt; skips = Math.floor(secsSince(since) / 60 / g.content.turnMinutes); }
  return order[(ok.length + skips) % order.length];
}
function bingoScore(g, p) {
  const c = g.content, s = p.state, n = c.size, m = s.marked;
  const lines = [];
  for (let r = 0; r < n; r++) lines.push([...Array(n).keys()].map((k) => r * n + k));
  for (let k = 0; k < n; k++) lines.push([...Array(n).keys()].map((r) => r * n + k));
  const d1 = [...Array(n).keys()].map((i) => i * n + i), d2 = [...Array(n).keys()].map((i) => i * n + (n - 1 - i));
  lines.push(d1, d2);
  const full = (l) => l.every((i) => m[i]);
  s.lines = lines.filter(full).length;
  const blackout = m.every(Boolean);
  const corners = [0, n - 1, n * (n - 1), n * n - 1].every((i) => m[i]);
  const win = { line: s.lines >= 1, 'two-lines': s.lines >= 2, x: full(d1) && full(d2), corners, blackout }[c.pattern || 'line'];
  if (win && !s.bingoAt) { s.bingoAt = now(); p.done = true; }
  const marks = m.filter(Boolean).length - s.card.filter((x) => x === 'free').length;
  p.score = marks * int(c.squarePoints) + s.lines * int(c.linePoints) + (blackout ? int(c.blackoutPoints) : 0);
}
const DIRS = { easy: [[0, 1], [1, 0]], medium: [[0, 1], [1, 0], [1, 1], [-1, 1]], hard: [[0, 1], [1, 0], [1, 1], [-1, 1], [0, -1], [-1, 0], [-1, -1], [1, -1]] };
function buildWordSearch(words, size, level = 'medium') {
  const dirs = DIRS[level] || DIRS.medium;
  const grid = Array.from({ length: size }, () => Array(size).fill(''));
  const placements = [];
  for (const word of words.slice().sort((a, b) => b.length - a.length)) {
    if (word.length > size) continue;
    for (let t = 0; t < 300; t++) {
      const [dr, dc] = dirs[crypto.randomInt(dirs.length)];
      const r = crypto.randomInt(size), c = crypto.randomInt(size);
      const er = r + dr * (word.length - 1), ec = c + dc * (word.length - 1);
      if (er < 0 || er >= size || ec < 0 || ec >= size) continue;
      if ([...word].some((ch, i) => { const x = grid[r + dr * i][c + dc * i]; return x && x !== ch; })) continue;
      [...word].forEach((ch, i) => { grid[r + dr * i][c + dc * i] = ch; });
      placements.push({ word, r, c, dr, dc });
      break;
    }
  }
  const A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  return { grid: grid.map((row) => row.map((x) => x || A[crypto.randomInt(26)]).join('')), placements };
}
const endOf = (pl) => [pl.r + pl.dr * (pl.word.length - 1), pl.c + pl.dc * (pl.word.length - 1)];
const cellsOf = (pl) => (pl ? [...pl.word].map((_, i) => [pl.r + pl.dr * i, pl.c + pl.dc * i]) : []);

// Survey Showdown: group similar answers ("coffee", "Coffee!", "cofee", "coffees") and count them.
export function groupAnswers(texts) {
  const groups = [];
  for (const raw of texts) {
    const key = singular(norm(raw));
    if (!key) continue;
    let g = groups.find((x) => x.key === key || lev(x.key, key) <= tolerance(x.key) || (x.key.split(' ').length === 1 && key.split(' ').includes(x.key) && x.key.length >= 4) || (key.split(' ').length === 1 && x.key.split(' ').includes(key) && key.length >= 4));
    if (!g) { g = { key, forms: {}, count: 0 }; groups.push(g); }
    g.count++; const f = String(raw).trim(); g.forms[f] = (g.forms[f] || 0) + 1;
  }
  const title = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  return groups.map((g) => {
    const forms = Object.entries(g.forms).sort((a, b) => b[1] - a[1]);
    return { text: title(forms[0][0]), count: g.count, aliases: forms.slice(1).map((x) => x[0]).slice(0, 8) };
  }).sort((a, b) => b.count - a.count);
}
function regroup(g, fg, doc) {
  const subs = subsFor(fg, g, 'survey');
  for (const q of g.content.questions) {
    const texts = subs.flatMap((s) => s.answers?.[q.id] || []);
    const imported = q.importedResponses || [];
    const grouped = groupAnswers([...texts, ...imported]);
    if (grouped.length) q.answers = grouped;
  }
}
// Questions an admin can turn into a Survey Showdown: Fun Rewards pulse questions (text only, since their answers
// are 1-5 ratings) and written-answer questions from company surveys (their responses can be used directly).
function pulseSources(doc) {
  const h = doc.hub || {};
  const out = [];
  for (const q of h.pulse?.questions || []) out.push({ id: `pulse:${q}`, q: String(q), source: 'Weekly pulse', responses: 0, note: 'Rating answers can\'t be used as game answers, so employees will answer it again in their own words.' });
  for (const s of h.surveys || []) for (const q of s.questions || []) {
    if (q.type && q.type !== 'text') continue;
    const resp = (h.surveyResponses || []).filter((r) => r.surveyId === s.id).map((r) => r.answers?.[q.id]).filter((v) => typeof v === 'string' && v.trim());
    out.push({ id: `survey:${s.id}:${q.id}`, q: q.text || q.label || q.q || '', source: s.title || 'Survey', responses: resp.length, texts: resp });
  }
  return out.filter((x) => x.q);
}

// ---------- reports ----------
function gameReport(g, fg, doc) {
  const rows = standings(g, fg, doc);
  const plays = fg.plays.filter((p) => p.gameId === g.id);
  const people = new Set(plays.flatMap((p) => p.members));
  const eligible = doc.users.filter((u) => u.active !== false && u.role !== 'client_admin' && (!g.department || u.department === g.department)).length;
  const awards = fg.awards.filter((a) => a.gameId === g.id);
  return {
    game: summary(g, fg, null, doc), participants: people.size, eligible, participation: eligible ? Math.round((people.size / eligible) * 100) : 0,
    completed: plays.filter((p) => p.done).length, plays: plays.length, avgScore: avg(plays.map((p) => p.score)),
    pointsAwarded: awards.reduce((s, a) => s + a.points, 0), pointsRequested: awards.reduce((s, a) => s + a.requested, 0),
    standings: rows.map((r, i) => ({ rank: i + 1, ...r, names: r.userIds.map((id) => nameOf(doc, id)) })),
    players: plays.map((p) => ({ name: rowName(g, p, doc), members: p.members.map((id) => nameOf(doc, id)), score: p.score, done: p.done, startedAt: p.startedAt, finishedAt: p.finishedAt,
      seconds: p.finishedAt ? Math.round((new Date(p.finishedAt) - new Date(p.startedAt)) / 1000) : null })),
    departments: deptBreakdown(doc, [...people]),
    detail: typeOf(g).report?.(g, fg, doc) || null,
    pending: fg.subs.filter((s) => s.gameId === g.id && (s.status === 'pending' || (s.kind === 'report' && s.status === 'open'))).length,
  };
}
function deptBreakdown(doc, ids) {
  const out = {};
  for (const u of doc.users.filter((x) => x.active !== false && x.role !== 'client_admin')) {
    const d = u.department || 'No department';
    (out[d] ||= { department: d, people: 0, players: 0 }).people++;
    if (ids.includes(u.id)) out[d].players++;
  }
  return Object.values(out).map((d) => ({ ...d, participation: d.people ? Math.round((d.players / d.people) * 100) : 0 })).sort((a, b) => b.participation - a.participation);
}
function overviewReport(fg, doc) {
  const emps = doc.users.filter((u) => u.active !== false && u.role !== 'client_admin');
  const players = new Set(fg.plays.flatMap((p) => p.members));
  const byType = {};
  for (const p of fg.plays) { const g = fg.games.find((x) => x.id === p.gameId); if (!g) continue; (byType[g.type] ||= { type: g.type, name: TYPE_MAP[g.type]?.name, emoji: TYPE_MAP[g.type]?.emoji, plays: 0, players: new Set() }).plays++; p.members.forEach((m) => byType[g.type].players.add(m)); }
  const weeks = [];
  for (let i = 11; i >= 0; i--) {
    const start = new Date(Date.now() - (i + 1) * 7 * 864e5).toISOString(), end = new Date(Date.now() - i * 7 * 864e5).toISOString();
    const ps = fg.plays.filter((p) => p.startedAt >= start && p.startedAt < end);
    weeks.push({ week: end.slice(0, 10), plays: ps.length, players: new Set(ps.flatMap((p) => p.members)).size });
  }
  const perUser = emps.map((u) => {
    const mine = fg.plays.filter((p) => p.members.includes(u.id));
    return { id: u.id, name: u.name, department: u.department || '', played: new Set(mine.map((p) => p.gameId)).size, completed: completedGames(fg, u.id).length,
      wins: fg.awards.filter((a) => a.userId === u.id && a.kind === 'win').length, points: fg.awards.filter((a) => a.userId === u.id).reduce((s, a) => s + a.points, 0),
      badges: fg.badges.filter((b) => b.userId === u.id).length };
  }).sort((a, b) => b.played - a.played);
  return {
    totals: { games: fg.games.filter((g) => g.status !== 'draft').length, live: fg.games.filter((g) => statusOf(g) === 'live').length, plays: fg.plays.length, completed: fg.plays.filter((p) => p.done).length,
      players: players.size, employees: emps.length, participation: emps.length ? Math.round((players.size / emps.length) * 100) : 0,
      pointsAwarded: fg.awards.reduce((s, a) => s + a.points, 0), pointsUnpaid: fg.awards.reduce((s, a) => s + (a.requested - a.points), 0), badges: fg.badges.length,
      avgScore: avg(fg.plays.filter((p) => p.done).map((p) => p.score)) },
    popular: Object.values(byType).map((x) => ({ ...x, players: x.players.size })).sort((a, b) => b.plays - a.plays),
    trend: weeks, people: perUser, departments: deptBreakdown(doc, [...players]),
    teams: fg.games.filter((g) => g.mode === 'team' && g.results).map((g) => ({ game: g.title, winner: g.results.ranking[0]?.name || '', ranking: g.results.ranking })),
    pending: fg.subs.filter((s) => s.status === 'pending' || (s.kind === 'report' && s.status === 'open')).map((s) => ({ id: s.id, gameId: s.gameId, game: fg.games.find((g) => g.id === s.gameId)?.title, kind: s.kind, text: s.text, photo: s.photo, by: nameOf(doc, s.userId), at: s.at })),
  };
}

// ---------- leaderboards ----------
function leaderboard(fg, doc, { scope = 'individual', gameId = '' } = {}) {
  if (gameId) { const g = gameOf(fg, gameId); return standings(g, fg, doc).map((r, i) => ({ rank: i + 1, name: r.name, score: r.score, done: r.done, userIds: r.userIds })); }
  const emps = doc.users.filter((u) => u.active !== false && u.role !== 'client_admin');
  const stat = (ids) => {
    const aw = fg.awards.filter((a) => ids.includes(a.userId));
    const wins = aw.filter((a) => a.kind === 'win').length, seconds = aw.filter((a) => a.kind === 'second').length, thirds = aw.filter((a) => a.kind === 'third').length;
    const completed = ids.reduce((s, id) => s + completedGames(fg, id).length, 0);
    return { wins, podiums: wins + seconds + thirds, completed, trophies: wins * 3 + seconds * 2 + thirds, badges: fg.badges.filter((b) => ids.includes(b.userId)).length };
  };
  if (scope === 'department') {
    const depts = {};
    for (const u of emps) (depts[u.department || 'No department'] ||= []).push(u.id);
    return Object.entries(depts).map(([name, ids]) => ({ name, members: ids.length, ...stat(ids), participation: Math.round((ids.filter((id) => fg.plays.some((p) => p.members.includes(id))).length / ids.length) * 100) }))
      .sort((a, b) => b.trophies - a.trophies || b.completed - a.completed || b.participation - a.participation).map((r, i) => ({ rank: i + 1, ...r }));
  }
  if (scope === 'team') {
    const rows = [];
    for (const g of fg.games.filter((x) => x.mode === 'team' && x.status !== 'draft')) for (const r of standings(g, fg, doc)) rows.push({ name: r.name, game: g.title, score: r.score, done: r.done, status: statusOf(g) });
    return rows.sort((a, b) => b.score - a.score).map((r, i) => ({ rank: i + 1, ...r }));
  }
  return emps.map((u) => ({ id: u.id, name: u.name, department: u.department || '', photoUrl: u.photoUrl || '', ...stat([u.id]) }))
    .filter((r) => r.completed || r.trophies).sort((a, b) => b.trophies - a.trophies || b.completed - a.completed).map((r, i) => ({ rank: i + 1, ...r }));
}

// ---------- admin editing ----------
const EDITABLE = ['title', 'description', 'emoji', 'color', 'mode', 'startAt', 'endAt', 'phaseEnds', 'content', 'points', 'teamChoice', 'department', 'teams'];
function applyEdit(g, body, doc, fg) {
  if (body.loadTheme && g.type === 'escape') { g.content = escapeTheme(body.loadTheme); g.title = body.title || g.content.theme; }
  for (const k of EDITABLE) if (k in body) {
    if (k === 'mode' && !TYPE_MAP[g.type].modes.includes(body.mode)) fail(400, `${TYPE_MAP[g.type].name} can't be played in ${body.mode} mode`);
    if (k === 'content' && g.status !== 'draft' && fg.plays.some((p) => p.gameId === g.id) && ['memory', 'bingo', 'wwyd'].includes(g.type)) {
      // Started plays keep their shuffled layout; that's fine, new players get the new content.
    }
    g[k] = k === 'content' ? { ...g.content, ...body.content } : k === 'points' ? { ...g.points, ...body.points } : body[k];
  }
  if (g.teams) g.teams = g.teams.map((t) => ({ id: t.id || uid('t'), name: String(t.name || 'Team').slice(0, 40), memberIds: (t.memberIds || []).filter((id) => doc.users.some((u) => u.id === id)) }));
  g.updatedAt = now();
  prepare(g, doc, fg);
}
function autoTeams(g, doc, { by = 'random', count = 2 } = {}) {
  const emps = shuffle(doc.users.filter((u) => u.active !== false && u.role !== 'client_admin' && (!g.department || u.department === g.department)));
  if (by === 'department') {
    const d = {};
    for (const u of emps) (d[u.department || 'No department'] ||= []).push(u.id);
    g.teams = Object.entries(d).map(([name, ids]) => ({ id: uid('t'), name, memberIds: ids }));
  } else {
    const n = Math.max(2, Math.min(20, int(count, 2)));
    const names = ['Red Rockets', 'Blue Comets', 'Green Giants', 'Gold Stars', 'Purple Panthers', 'Orange Owls', 'Silver Sharks', 'Teal Tigers'];
    g.teams = [...Array(n).keys()].map((i) => ({ id: uid('t'), name: names[i] || `Team ${i + 1}`, memberIds: [] }));
    emps.forEach((u, i) => g.teams[i % n].memberIds.push(u.id));
  }
}
function adminGame(g, fg, doc) {
  return { ...g, statusNow: statusOf(g), typeName: TYPE_MAP[g.type].name, category: TYPE_MAP[g.type].category, phases: TYPE_MAP[g.type].phases || [], modes: TYPE_MAP[g.type].modes,
    players: new Set(fg.plays.filter((p) => p.gameId === g.id).flatMap((p) => p.members)).size,
    pending: fg.subs.filter((s) => s.gameId === g.id && (s.status === 'pending' || (s.kind === 'report' && s.status === 'open'))).length,
    submissions: fg.subs.filter((s) => s.gameId === g.id).map((s) => ({ ...s, by: nameOf(doc, s.userId) })) };
}

// ---------- assets (uploaded images) ----------
const MAX_ASSET = 3 * 1024 * 1024;
async function saveAsset(cid, dataUrl) {
  const m = String(dataUrl || '').match(/^data:(image\/(png|jpeg|jpg|gif|webp|svg\+xml));base64,([A-Za-z0-9+/=]+)$/);
  if (!m) fail(400, 'Upload a PNG, JPG, GIF, WebP or SVG image');
  if (dataUrl.length > MAX_ASSET) fail(400, 'That image is too large (max about 2 MB). Try a smaller one.');
  const id = crypto.randomBytes(12).toString('hex');
  await setDoc(`fgasset/${cid}/${id}`, { type: m[1], data: m[3], at: now() });
  return id;
}
async function serveAsset(cid, id) {
  if (!/^[a-f0-9]{24}$/.test(id || '')) return new Response('Not found', { status: 404 });
  const a = await getDoc(`fgasset/${cid}/${id}`);
  if (!a) return new Response('Not found', { status: 404 });
  return new Response(Buffer.from(a.data, 'base64'), { status: 200, headers: { 'content-type': a.type, 'cache-control': 'public, max-age=31536000, immutable', 'access-control-allow-origin': '*' } });
}

// ---------- router ----------
export async function gamesRoutes({ parts, method, body, session, url }, cid) {
  const [, , , section, id, sub] = parts; // c / :cid / fg / section / id / sub
  if (section === 'asset' && method === 'GET') return serveAsset(cid, id);
  need(session && (session.role === 'platform' || session.clientId === cid), 'Sign in to this client first');
  await ext();
  const doc = await getDoc(`client/${cid}`);
  if (!doc) fail(404, 'Client not found');
  EXT.points?.ensurePoints?.(doc);
  if (EXT.hub?.ensureHub) try { EXT.hub.ensureHub(doc); } catch {}
  const fg = ensureFg(doc);
  const me = doc.users.find((u) => u.id === session.userId);
  const isPlat = session.role === 'platform';
  const manager = isPlat || ['client_admin', 'manager'].includes(session.role);
  const admin = isPlat || session.role === 'client_admin';
  let dirty = tick(doc, fg) || !doc.fg.savedOnce;
  doc.fg.savedOnce = true;
  const save = async () => { await setDoc(`client/${cid}`, doc); dirty = false; };
  // On an error nothing is saved, so a half-finished move never sticks; time-based changes are redone next time.
  const out = await dispatch();
  if (dirty) await save();
  return out;

  async function dispatch() {
    // ----- employee -----
    if (section === 'home' && method === 'GET') {
      if (!me) fail(403, 'Sign in as an employee to play');
      const active = (g) => fg.settings.activeTypes[g.type] !== false && g.status !== 'draft' && g.status !== 'archived' && (!g.department || g.department === me.department || manager);
      const games = fg.games.filter(active).map((g) => summary(g, fg, me, doc));
      const mine = fg.plays.filter((p) => p.members.includes(me.id));
      const myAwards = fg.awards.filter((a) => a.userId === me.id);
      const live = games.filter((g) => g.status === 'live');
      const featured = live.find((g) => !g.my?.done && g.endAt) || live.find((g) => !g.my) || live[0] || null;
      return {
        games, featured, types: GAME_TYPES.map(({ type, name, category, emoji, color, description }) => ({ type, name, category, emoji, color, description })), categories: CATEGORIES,
        stats: { played: new Set(mine.map((p) => p.gameId)).size, completed: completedGames(fg, me.id).length, wins: myAwards.filter((a) => a.kind === 'win').length,
          podiums: myAwards.filter((a) => ['win', 'second', 'third'].includes(a.kind)).length, points: myAwards.reduce((s, a) => s + a.points, 0) },
        badges: BADGES.map((b) => ({ ...b, earned: fg.badges.find((x) => x.userId === me.id && x.badgeId === b.id)?.at || '' })),
        history: mine.slice().sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || '')).slice(0, 30).map((p) => { const g = fg.games.find((x) => x.id === p.gameId); return g && { gameId: g.id, title: g.title, emoji: g.emoji, type: g.type, score: p.score, done: p.done, at: p.updatedAt, status: statusOf(g),
          rank: g.status === 'closed' ? (standings(g, fg, doc).findIndex((r) => r.userIds.includes(me.id)) + 1 || null) : null,
          points: myAwards.filter((a) => a.gameId === g.id).reduce((s, a) => s + a.points, 0) }; }).filter(Boolean),
        awards: myAwards.slice().sort((a, b) => b.at.localeCompare(a.at)).slice(0, 30),
        leaderboard: leaderboard(fg, doc).slice(0, 10),
        pointsRules: fg.settings.points,
      };
    }
    if (section === 'upload' && method === 'POST') {
      // Photos for scavenger hunts, bingo proof and race checkpoints (and admin images).
      need(me || manager, 'Sign in first');
      return { id: await saveAsset(cid, body.dataUrl), path: `/c/${cid}/fg/asset/` };
    }
    if (section === 'leaderboard' && method === 'GET') return leaderboard(fg, doc, { scope: url.searchParams.get('scope') || 'individual', gameId: url.searchParams.get('gameId') || '' });
    if (section === 'games' && id) {
      if (!me) fail(403, 'Sign in as an employee to play');
      const g = gameOf(fg, id);
      if (g.status === 'draft' && !manager) fail(404, 'Game not found');
      if (method === 'GET' && !sub) return gameView(g, fg, me, doc);
      if (method === 'POST' && sub === 'join') {
        assertPlayable(g, me);
        if (g.mode === 'team' && !teamOf(g, me.id)) {
          if (!g.teams.length) autoTeams(g, doc, { by: 'random', count: 2 });
          if (!teamOf(g, me.id)) {
            let t = body.teamId && g.teamChoice ? g.teams.find((x) => x.id === body.teamId) : null;
            t ||= g.teams.slice().sort((a, b) => a.memberIds.length - b.memberIds.length)[0];
            t.memberIds.push(me.id);
          }
        }
        const play = getPlay(doc, fg, g, me);
        settle(doc, fg, g, play, me);
        dirty = true;
        return gameView(g, fg, me, doc);
      }
      if (method === 'POST' && sub === 'act') {
        assertPlayable(g, me);
        const play = getPlay(doc, fg, g, me);
        const result = typeOf(g).act(g, play, body || {}, { fg, doc, me, play, g }) || {};
        typeOf(g).rescore?.(g, fg, doc);
        settle(doc, fg, g, play, result.noParticipation ? null : me);
        // Score-based games may complete other players' plays (e.g. approvals), settle them too.
        for (const p of fg.plays.filter((x) => x.gameId === g.id && x.done && !x.completedAwarded)) settle(doc, fg, g, p, null);
        if (result.noParticipation && !play.members.length) fg.plays = fg.plays.filter((x) => x !== play);
        dirty = true;
        return { result, game: gameView(g, fg, me, doc) };
      }
    }

    // ----- managers and admins -----
    if (section !== 'admin') fail(404, 'Unknown Fun & Games endpoint');
    need(manager, 'Managers and admins only');
    const gid = id === 'games' ? sub : null;
    const action = id === 'games' ? parts[6] : null;
    if (!id && method === 'GET') {
      return {
        types: GAME_TYPES.map(({ content, ...t }) => ({ ...t, active: fg.settings.activeTypes[t.type] !== false })), categories: CATEGORIES,
        escapeThemes: ESCAPE_THEMES, library: SHOWDOWN_LIBRARY.map((q) => ({ id: q.id, q: q.q })), pulse: pulseSources(doc).map(({ texts, ...x }) => x), badges: BADGES,
        settings: fg.settings, games: fg.games.filter((g) => g.status !== 'archived' || url.searchParams.get('archived')).map((g) => adminGame(g, fg, doc)),
        departments: [...new Set(doc.users.map((u) => u.department).filter(Boolean))].sort(),
        people: doc.users.filter((u) => u.active !== false && u.role !== 'client_admin').map((u) => ({ id: u.id, name: u.name, department: u.department || '' })),
        overview: overviewReport(fg, doc),
      };
    }
    if (id === 'report' && method === 'GET') return overviewReport(fg, doc);
    if (id === 'settings' && method === 'PUT') {
      need(admin, 'Only client admins can change Fun & Games settings');
      const s = fg.settings;
      if (body.activeTypes) s.activeTypes = { ...s.activeTypes, ...body.activeTypes };
      if (body.points) s.points = { ...s.points, ...Object.fromEntries(Object.entries(body.points).map(([k, v]) => [k, k === 'milestones' ? (v || []).map((m) => ({ games: int(m.games), points: int(m.points) })).filter((m) => m.games > 0) : int(v)])) };
      if ('badges' in body) s.badges = !!body.badges;
      if ('announceWins' in body) s.announceWins = !!body.announceWins;
      if (body.moderation) s.moderation = { ...s.moderation, extraWords: (body.moderation.extraWords || []).map((w) => String(w).trim().toLowerCase()).filter(Boolean).slice(0, 500) };
      dirty = true; return s;
    }
    if (id === 'games' && !gid && method === 'POST') {
      if (fg.settings.activeTypes[body.type] === false) fail(400, 'Turn this game type on first');
      const g = newGame(body.type, body, me?.id || session.userId);
      if (body.pulseId) {
        const src = pulseSources(doc).find((x) => x.id === body.pulseId) || fail(400, 'Survey question not found');
        g.content.questions = [{ id: uid('q'), q: src.q, answers: [], importedResponses: src.texts || [] }];
        g.content.source = src.texts?.length ? 'survey' : 'collect';
        if (src.texts?.length) { g.phase = 'review'; regroup(g, fg, doc); }
      } else if (g.type === 'showdown' && body.source === 'library' && body.libraryId) g.content.source = 'library';
      else if (g.type === 'showdown' && body.source === 'collect') { g.content.source = 'collect'; for (const q of g.content.questions) q.answers = []; }
      prepare(g, doc, fg);
      fg.games.push(g); dirty = true;
      return adminGame(g, fg, doc);
    }
    if (id === 'games' && gid) {
      const g = gameOf(fg, gid);
      if (!action && method === 'GET') return adminGame(g, fg, doc);
      if (!action && method === 'PUT') { applyEdit(g, body, doc, fg); dirty = true; return adminGame(g, fg, doc); }
      if (!action && method === 'DELETE') {
        need(admin || g.createdBy === me?.id, 'Only admins can delete games');
        if (fg.plays.some((p) => p.gameId === g.id)) { g.status = 'archived'; } else fg.games = fg.games.filter((x) => x.id !== g.id);
        dirty = true; return { ok: true };
      }
      if (action === 'report' && method === 'GET') return gameReport(g, fg, doc);
      if (action === 'duplicate' && method === 'POST') {
        const copy = { ...clone(g), id: uid('g-'), title: `${g.title} (copy)`, status: 'draft', publishedAt: '', closedAt: '', finalized: false, results: null, live: {}, createdBy: me?.id || '', createdAt: now(), updatedAt: now(), phase: TYPE_MAP[g.type].phases?.[0] || '', phaseEnds: {}, startAt: '', endAt: '' };
        if (copy.type === 'showdown' && copy.content.source === 'library') copy.phase = 'play';
        if (copy.type === 'wordsearch') delete copy.content.sig;
        prepare(copy, doc, fg);
        fg.games.push(copy); dirty = true; return adminGame(copy, fg, doc);
      }
      if (action === 'status' && method === 'POST') {
        const to = body.status;
        if (to === 'publish') {
          if (fg.settings.activeTypes[g.type] === false) fail(400, 'This game type is turned off in settings');
          validate(g);
          prepare(g, doc, fg);
          g.status = 'published'; g.publishedAt ||= now();
          if (EXT.hub?.notify) try {
            const when = g.startAt && new Date(g.startAt) > new Date() ? ` opens ${new Date(g.startAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}` : ' is live';
            EXT.hub.notify(doc, { userIds: g.department ? doc.users.filter((u) => u.department === g.department).map((u) => u.id) : 'all', emoji: g.emoji, text: `New game: ${g.title}${when}. Come play!`, href: `#/games/play/${g.id}`, source: 'games', until: (g.endAt || new Date(Date.now() + 7 * 864e5).toISOString()).slice(0, 10) });
          } catch {}
        } else if (to === 'unpublish') { g.status = 'draft'; }
        else if (to === 'close') closeGame(doc, fg, g);
        else if (to === 'reopen') { g.status = 'published'; g.closedAt = ''; g.finalized = false; if (g.endAt && new Date(g.endAt) < new Date()) g.endAt = ''; const ph = TYPE_MAP[g.type].phases; if (ph && g.phase === 'results') g.phase = ph[ph.length - 2] || ph[0]; }
        else if (to === 'archive') g.status = 'archived';
        else fail(400, 'Unknown status');
        dirty = true; return adminGame(g, fg, doc);
      }
      if (action === 'phase' && method === 'POST') {
        if (g.type === 'showdown' && body.phase === 'play') for (const q of g.content.questions) if (!q.answers?.length) fail(400, `"${q.q}" has no answers yet. Add or regroup answers first.`);
        if (g.type === 'whosthat' && body.phase === 'play' && !subsFor(fg, g, 'fact').some((s) => s.status === 'approved' || (!g.content.approval && s.status === 'pending'))) fail(400, 'Approve at least one fact first');
        setPhase(doc, fg, g, body.phase);
        if (g.phaseEnds?.[body.phase] && new Date(g.phaseEnds[body.phase]) < new Date()) delete g.phaseEnds[body.phase];
        dirty = true; return adminGame(g, fg, doc);
      }
      if (action === 'regroup' && method === 'POST') { regroup(g, fg, doc); dirty = true; return adminGame(g, fg, doc); }
      if (action === 'teams' && method === 'POST') { autoTeams(g, doc, body); dirty = true; return adminGame(g, fg, doc); }
      if (action === 'review' && method === 'POST') {
        const s = fg.subs.find((x) => x.id === body.subId && x.gameId === g.id) || fail(404, 'Submission not found');
        if (s.kind === 'report') { s.status = 'closed'; if (body.remove) removeTarget(g, fg, s.target); }
        else { s.status = body.approve ? 'approved' : body.remove ? 'removed' : 'rejected'; s.note = String(body.note || '').slice(0, 200); s.reviewedBy = me?.id || session.userId; s.reviewedAt = now(); }
        typeOf(g).rescore?.(g, fg, doc);
        for (const p of fg.plays.filter((x) => x.gameId === g.id && x.done && !x.completedAwarded)) settle(doc, fg, g, p, null);
        dirty = true; return adminGame(g, fg, doc);
      }
      if (action === 'moderate' && method === 'POST') {
        // Story Chain: remove or restore a sentence.
        const st = (g.live.stories || []).find((x) => x.id === body.storyId) || fail(404, 'Story not found');
        const se = st.sentences.find((x) => x.id === body.sentenceId) || fail(404, 'Sentence not found');
        se.status = body.action === 'restore' ? 'ok' : 'removed';
        if (se.status === 'removed' && st.done && st.sentences.filter((x) => x.status === 'ok').length < g.content.length && g.phase === 'write') st.done = false;
        dirty = true; return adminGame(g, fg, doc);
      }
    }
    fail(404, 'Unknown Fun & Games admin endpoint');
  }
}
function removeTarget(g, fg, target = '') {
  const [kind, a, b] = target.split(':');
  if (kind === 'sub') { const s = fg.subs.find((x) => x.id === a); if (s) s.status = 'removed'; }
  if (kind === 'story') { const se = g.live.stories?.find((x) => x.id === a)?.sentences.find((x) => x.id === b); if (se) se.status = 'removed'; }
}
function validate(g) {
  const c = g.content;
  const t = TYPE_MAP[g.type].name;
  const req = (ok, msg) => { if (!ok) fail(400, `${t}: ${msg}`); };
  switch (g.type) {
    case 'jeopardy': req(c.categories?.length && c.categories.every((x) => x.clues?.length && x.clues.every((q) => q.q && q.a)), 'every category needs questions with answers'); break;
    case 'showdown': req(c.questions?.length && c.questions.every((q) => q.q), 'add at least one question'); break;
    case 'wwyd': req(c.scenarios?.length && c.scenarios.every((s) => s.steps?.length && s.steps.every((st) => st.choices?.length >= 2)), 'every scenario step needs at least two choices'); break;
    case 'price': req(c.rounds?.length && c.rounds.every((r) => r.name && Number(r.price) > 0), 'every round needs a product name and a price'); break;
    case 'mystery': req(c.suspects?.length >= 2 && c.suspects.some((s) => s.id === c.solution?.suspectId), 'add suspects and choose who did it'); break;
    case 'escape': req(c.puzzles?.length && c.puzzles.every((p) => p.kind === 'match' ? p.pairs?.length : p.kind === 'order' ? p.items?.length : p.answer), 'every puzzle needs an answer'); break;
    case 'spot': req(c.imageA && c.imageB && c.diffs?.length, 'upload both images and mark the differences'); break;
    case 'puzzle': req(c.imageUrl && c.rows >= 2 && c.cols >= 2, 'add an image and at least 2x2 pieces'); break;
    case 'memory': req(c.cards?.length >= 2, 'add at least two cards'); break;
    case 'wordsearch': req(c.words?.length && c.placements?.length === c.words.length, 'add words that fit in the grid'); break;
    case 'scavenger': req(c.items?.length, 'add at least one challenge'); break;
    case 'caption': req(c.imageUrl, 'add an image'); break;
    case 'thisorthat': req(c.questions?.length && c.questions.every((q) => q.a?.label && q.b?.label), 'every question needs two choices'); break;
    case 'bingo': req(c.squares?.length >= c.size * c.size - (c.size % 2), `add at least ${c.size * c.size - (c.size % 2)} squares for a ${c.size}x${c.size} card`); break;
    case 'race': req(c.checkpoints?.length, 'add at least one checkpoint'); break;
    case 'story': req(c.prompt, 'add an opening sentence'); break;
  }
}
