// The Fun Train: FunIntended's learning module (courses, assignments, course player, quizzes, certificates,
// badges, Fun Rewards points and reports). Mounted by core.mjs:
//   /api/c/:clientId/train/...   employees, managers and client admins
//   /api/platform/train/...      platform admins (the preloaded library)
//
// Data
//   platform.catalogs.courses   preloaded library (seeded from train-library.mjs) + platform-made courses
//   doc.courses                 the client's own courses (built in the Management site)
//   doc.assignments             one per person per course; holds progress, answers, attempts, time spent
//   doc.certificates            issued on completion (snapshot of course name, date and score)
//   user.badges[]               training badges (source 'train', badgeId 'tr-...'), shown in the hub's Trophy Case
//   doc.trainPrograms           series of courses with a completion bonus
//   doc.client.train            defaults (passing score, attempts, points) + per-course overrides
//
// Course shape
//   { id, name, description, emoji, color, imageUrl, category, minutes, length, objectives: [],
//     intro: { text, videoUrl }, modules: [{ id, title, slides: [{ id, title, body, bullets: [], videoUrl, imageUrl }],
//     check: [question] }], exercises: [{ id, title, prompt }], quiz: { questions: [question] },
//     passingScore?, maxAttempts?, points?, compliance, supplementUrl, version }
//   question = { id, type: 'mc'|'tf'|'multi'|'order', q, options: [], answer: index | [indexes], explain }
//     'order' lists options in the correct order; employees see them shuffled.
import crypto from 'node:crypto';
import { TRAIN_LIBRARY, TRAIN_LIBRARY_VERSION } from './train-library.mjs';

// The shared points ledger (points.mjs) arrives from the manager-site work. Until it is merged, points are
// added straight to the person's balance.
let pointsLib = null;
try { pointsLib = await import('./points.mjs'); } catch { pointsLib = null; }
// Badges, feed posts and hub notices come from the employee hub (hub.mjs) when it is present.
let hubLib = null;
try { hubLib = await import('./hub.mjs'); } catch { hubLib = null; }

class TrainError extends Error { constructor(status, msg) { super(msg); this.status = status; } }
const fail = (status, msg) => { throw new TrainError(status, msg); };
const need = (ok, msg = 'Not allowed') => { if (!ok) fail(403, msg); };
const uid = (p = '') => p + crypto.randomBytes(6).toString('hex');
const now = () => new Date().toISOString();
const today = () => now().slice(0, 10);
const int = (n, d = 0) => (n === '' || n == null || isNaN(Number(n)) ? d : Math.max(0, Math.round(Number(n))));
const strip = (u) => { if (!u) return u; const { passwordHash, ...rest } = u; return rest; };

export const TRAIN_DEFAULTS = { passingScore: 60, maxAttempts: 3, randomize: true, points: { complete: 20, pass: 10, perfect: 10, optional: 10 } };

export const TRAIN_BADGES = [
  { id: 'tr-first-course', name: 'First Course Completed', emoji: '🎓', hint: 'Finish your first course', test: (s) => s.completed >= 1 },
  { id: 'tr-learning-enthusiast', name: 'Learning Enthusiast', emoji: '📚', hint: 'Finish 3 courses', test: (s) => s.completed >= 3 },
  { id: 'tr-knowledge-seeker', name: 'Knowledge Seeker', emoji: '🔎', hint: 'Finish 2 courses you chose yourself', test: (s) => s.optional >= 2 },
  { id: 'tr-perfect-score', name: 'Perfect Score', emoji: '💯', hint: 'Score 100% on a final assessment', test: (s) => s.perfect >= 1 },
  { id: 'tr-training-champion', name: 'Training Champion', emoji: '🏆', hint: 'Finish 5 assigned trainings on time', test: (s) => s.onTime >= 5 },
  { id: 'tr-pro-dev-pro', name: 'Professional Development Pro', emoji: '🚀', hint: 'Finish courses in 4 different categories', test: (s) => s.categories >= 4 },
  { id: 'tr-cyber-aware', name: 'Cybersecurity Aware', emoji: '🛡️', hint: 'Finish Cybersecurity Awareness', test: (s) => s.courseIds.has('c-cyber') },
  { id: 'tr-leadership-learner', name: 'Leadership Learner', emoji: '♟️', hint: 'Finish 2 Leadership & Management courses', test: (s) => (s.byCategory['Leadership & Management'] || 0) >= 2 },
  { id: 'tr-ten-courses', name: '10 Courses Completed', emoji: '🔟', hint: 'Finish 10 courses', test: (s) => s.completed >= 10 },
  { id: 'tr-lifelong-learner', name: 'Lifelong Learner', emoji: '🌟', hint: 'Finish 20 courses', test: (s) => s.completed >= 20 },
];
const badgeList = () => TRAIN_BADGES.map(({ test, ...b }) => b);

// ---------- library upkeep ----------
// Adds new and updated preloaded courses to the platform catalog. Courses a platform admin has edited
// (editedAt set) are left as they are; courses that are not part of the library are kept.
export function ensureTrainLibrary(p) {
  if (p.trainLibraryVersion === TRAIN_LIBRARY_VERSION) return false;
  const list = (p.catalogs.courses ||= []);
  for (const lib of TRAIN_LIBRARY) {
    const i = list.findIndex((c) => c.id === lib.id);
    if (i < 0) list.push(structuredClone(lib));
    else if (!list[i].editedAt) list[i] = { ...structuredClone(lib), imageUrl: list[i].imageUrl || '', contentUrl: list[i].contentUrl || '' };
  }
  p.trainLibraryVersion = TRAIN_LIBRARY_VERSION;
  return true;
}

// Older courses (one line in the catalog) get a minimal one-lesson structure so the player can show them.
function normalize(c) {
  const course = { ...c };
  if (!Array.isArray(course.modules) || !course.modules.length) {
    course.modules = [{ id: 'm1', title: course.name, slides: [{ id: 'm1s1', title: course.name, body: course.description || '', bullets: [], videoUrl: course.videoUrl || '', linkUrl: course.contentUrl || '' }] }];
  }
  course.objectives ||= [];
  course.exercises ||= [];
  course.quiz = { questions: [], ...(course.quiz || {}) };
  course.version ||= 1;
  return course;
}

function allCourses(p, doc, { includeHidden = false, includeArchived = false } = {}) {
  const hidden = new Set(doc.client.hidden?.courses || []);
  return [...(p.catalogs.courses || []).map((c) => ({ ...c, source: c.preloaded ? 'library' : 'platform' })),
    ...(doc.courses || []).map((c) => ({ ...c, custom: true, source: 'company' }))]
    .filter((c) => (includeArchived || !c.archived) && (includeHidden || !hidden.has(c.id)))
    .map(normalize);
}
// Archived courses stay findable so history, reports and certificates keep working.
const findCourse = (p, doc, id, opts) => allCourses(p, doc, { includeHidden: true, includeArchived: true, ...opts }).find((c) => c.id === id);

// Settings that apply to one course for this client: platform defaults < client defaults < course < client override.
function settingsFor(doc, course) {
  const t = doc.client.train || {};
  const d = { ...TRAIN_DEFAULTS, ...(t.defaults || {}) };
  const legacyTraining = doc.client.rewards?.training;
  const points = { ...TRAIN_DEFAULTS.points, ...(legacyTraining != null ? { complete: legacyTraining } : {}), ...(t.defaults?.points || {}), ...(course.points || {}) };
  const o = t.courses?.[course.id] || {};
  return {
    passingScore: int(o.passingScore ?? course.passingScore ?? d.passingScore, TRAIN_DEFAULTS.passingScore),
    maxAttempts: int(o.maxAttempts ?? course.maxAttempts ?? d.maxAttempts, 3),
    randomize: (o.randomize ?? course.randomize ?? d.randomize) !== false,
    points: { ...points, ...(o.points || {}) },
    mandatory: o.mandatory ?? course.mandatory ?? true,
  };
}

// The steps a person moves through. Progress = steps done / steps total.
function steps(course) {
  const out = [{ key: 'intro', kind: 'intro', title: 'Introduction' }];
  for (const m of course.modules) {
    for (const s of m.slides || []) out.push({ key: `s:${m.id}:${s.id}`, kind: 'slide', module: m.id, title: s.title || m.title });
    if (m.check?.length) out.push({ key: `k:${m.id}`, kind: 'check', module: m.id, title: `Knowledge check: ${m.title}` });
  }
  if (course.exercises.length) out.push({ key: 'exercises', kind: 'exercises', title: 'Practical exercises' });
  if (course.quiz.questions.length) out.push({ key: 'quiz', kind: 'quiz', title: 'Final assessment' });
  return out;
}
function recompute(a, course) {
  const st = steps(course);
  const seen = new Set(a.seen || []);
  const done = st.filter((s) => (s.kind === 'quiz' ? a.passed : seen.has(s.key))).length;
  a.progress = a.status === 'completed' ? 100 : Math.min(99, Math.round((done / st.length) * 100));
  if (a.status !== 'completed') a.status = a.progress > 0 || seen.size ? 'in_progress' : 'not_started';
}

// What an employee may see of a course: no correct answers or explanations.
function shuffle(arr) { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = crypto.randomInt(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; }
function publicQuestion(q, randomize) {
  const choices = (q.type === 'tf' ? ['True', 'False'] : q.options || []).map((text, i) => ({ i, text }));
  return { id: q.id, type: q.type || 'mc', q: q.q, choices: q.type === 'order' || (randomize && q.type !== 'tf') ? shuffle(choices) : choices };
}
function publicCourse(course, cfg) {
  return {
    ...course,
    modules: course.modules.map((m) => ({ ...m, check: (m.check || []).map((q) => publicQuestion(q, cfg.randomize)) })),
    quiz: { count: course.quiz.questions.length, questions: course.quiz.questions.map((q) => publicQuestion(q, cfg.randomize)) },
    steps: steps(course), settings: { passingScore: cfg.passingScore, maxAttempts: cfg.maxAttempts, points: cfg.points },
  };
}
export const courseSummary = (c) => ({ id: c.id, name: c.name, description: c.description, emoji: c.emoji, color: c.color, imageUrl: c.imageUrl, category: c.category,
  minutes: c.minutes, length: c.length, compliance: !!c.compliance, custom: !!c.custom, preloaded: !!c.preloaded, source: c.source,
  modules: Array.isArray(c.modules) ? c.modules.length : 0, questions: c.quiz?.questions?.length || 0, contentUrl: c.contentUrl || '' });

function isCorrect(q, answer) {
  const type = q.type || 'mc';
  if (type === 'multi') {
    const want = [...(Array.isArray(q.answer) ? q.answer : [q.answer])].map(Number).sort().join(',');
    const got = [...(Array.isArray(answer) ? answer : [])].map(Number).sort().join(',');
    return want === got;
  }
  if (type === 'order') {
    const got = Array.isArray(answer) ? answer.map(Number) : [];
    return got.length === (q.options || []).length && got.every((v, i) => v === i);
  }
  return Number(answer) === Number(q.answer);
}
function correctText(q) {
  const opts = q.type === 'tf' ? ['True', 'False'] : q.options || [];
  if (q.type === 'order') return opts.join(' → ');
  if (q.type === 'multi') return (Array.isArray(q.answer) ? q.answer : [q.answer]).map((i) => opts[i]).join(', ');
  return opts[q.answer] ?? '';
}

// ---------- points, feed, badges, certificates ----------
function pay(doc, userId, pts, note, ref) {
  pts = int(pts);
  const u = doc.users.find((x) => x.id === userId);
  if (!pts || !u) return 0;
  if (pointsLib?.payReward) {
    if (!doc.client.bank && pointsLib.ensurePoints) pointsLib.ensurePoints(doc);
    return pointsLib.payReward(doc, userId, pts, 'training', note, ref);
  }
  u.points = (u.points || 0) + pts;
  if (Array.isArray(doc.ledger)) doc.ledger.push({ id: uid('t-'), at: now(), account: 'personal', userId, userName: u.name, amount: pts, kind: 'training', note, ref, balanceAfter: u.points });
  return pts;
}
function announce(doc, userId, text, points, badgeId = '') {
  if (doc.client.rewards?.announce === false || doc.client.train?.announce === false) return;
  if (hubLib?.postAchievement) return hubLib.postAchievement(doc, { userId, text, points, kind: 'training', badgeId, source: 'train' });
  (doc.posts ||= []).push({ id: uid('p-'), type: 'achievement', kind: 'training', source: 'train', authorId: null, toUserIds: [userId], text, points, badgeId, likes: [], comments: [], createdAt: now() });
}
function notifyAssigned(doc, userIds, text) {
  if (hubLib?.notify && userIds.length) try { hubLib.notify(doc, { userIds, emoji: '🚂', text, href: '#/train', source: 'train' }); } catch {}
}
const userBadges = (doc, userId) => (doc.users.find((u) => u.id === userId)?.badges || []).filter((b) => b.source === 'train')
  .map((b) => { const def = TRAIN_BADGES.find((x) => x.id === b.badgeId) || {}; return { ...b, name: b.name || def.name, emoji: b.emoji || def.emoji, hint: def.hint }; });
function statsFor(p, doc, userId) {
  const mine = (doc.assignments || []).filter((a) => a.userId === userId && a.status === 'completed');
  const s = { completed: mine.length, optional: 0, perfect: 0, onTime: 0, courseIds: new Set(), byCategory: {}, categories: 0 };
  for (const a of mine) {
    const c = findCourse(p, doc, a.courseId) || {};
    s.courseIds.add(a.courseId);
    if (a.selfEnrolled) s.optional++;
    if (a.bestScore === 100) s.perfect++;
    if (!a.selfEnrolled && (!a.due || (a.completedAt || '').slice(0, 10) <= a.due)) s.onTime++;
    if (c.category) s.byCategory[c.category] = (s.byCategory[c.category] || 0) + 1;
  }
  s.categories = Object.keys(s.byCategory).length;
  return s;
}
function awardBadges(p, doc, userId) {
  const s = statsFor(p, doc, userId);
  const u = doc.users.find((x) => x.id === userId);
  if (!u) return [];
  const have = new Set((u.badges || []).map((b) => b.badgeId));
  const fresh = [];
  for (const b of TRAIN_BADGES) {
    if (have.has(b.id) || !b.test(s)) continue;
    const look = { badgeId: b.id, name: b.name, emoji: b.emoji, color: '#3651ad', description: b.hint, source: 'train', once: true };
    const e = hubLib?.grantBadge ? hubLib.grantBadge(doc, userId, look)
      : ((u.badges ||= []).push({ id: uid('bg-'), badgeId: b.id, at: now(), fromUserId: null, postId: null, source: 'train', name: b.name, emoji: b.emoji, color: '#3651ad', description: b.hint }), u.badges.at(-1));
    if (e) { fresh.push({ ...e, name: b.name, emoji: b.emoji }); }
  }
  return fresh;
}
function completeAssignment(p, doc, a, course, cfg) {
  const u = doc.users.find((x) => x.id === a.userId);
  a.status = 'completed'; a.progress = 100; a.completedAt = now();
  a.courseVersion = course.version; a.courseName = course.name;
  const earned = [];
  if (!a.pointsAwarded) {
    let total = 0;
    const base = a.selfEnrolled && cfg.points.optional != null ? cfg.points.optional : cfg.points.complete;
    total += pay(doc, a.userId, base, `Completed "${course.name}"`, a.id);
    if (course.quiz.questions.length && a.passed) total += pay(doc, a.userId, cfg.points.pass, `Passed the "${course.name}" assessment`, a.id);
    if (a.bestScore === 100 && !a.perfectPaid) { total += pay(doc, a.userId, cfg.points.perfect, `Perfect score on "${course.name}"`, a.id); a.perfectPaid = true; }
    a.pointsAwarded = total;
    a.rewardPoints = total; // for the manager site's older completion code: already paid
    earned.push(total);
  }
  const cert = { id: uid('cert-'), userId: a.userId, userName: u?.name || '', courseId: course.id, courseName: course.name, category: course.category || '',
    completedAt: a.completedAt, score: course.quiz.questions.length ? a.bestScore : null, passingScore: cfg.passingScore, courseVersion: course.version, issuedAt: now() };
  (doc.certificates ||= []).push(cert);
  a.certificateId = cert.id;
  announce(doc, a.userId, `completed “${course.name}” on The Fun Train 🚂`, a.pointsAwarded || 0);
  // Series (programs): bonus when every course in a program is done.
  for (const prog of doc.trainPrograms || []) {
    if (!prog.courseIds?.includes(course.id) || (prog.completedBy || []).includes(a.userId)) continue;
    const done = prog.courseIds.every((cid) => doc.assignments.some((x) => x.userId === a.userId && x.courseId === cid && x.status === 'completed'));
    if (!done) continue;
    (prog.completedBy ||= []).push(a.userId);
    const bonus = pay(doc, a.userId, prog.bonusPoints, `Completed the "${prog.name}" series`, prog.id);
    announce(doc, a.userId, `completed the “${prog.name}” training series 🎉`, bonus);
  }
  const badges = awardBadges(p, doc, a.userId);
  return { certificate: cert, badges, pointsEarned: a.pointsAwarded || 0 };
}

function markActivity(a, seconds) {
  const d = today();
  a.lastActivityAt = now();
  if (!a.startedAt) a.startedAt = now();
  a.activityDays = [...new Set([...(a.activityDays || []), d])].slice(-120);
  a.timeSpent = (a.timeSpent || 0) + Math.min(int(seconds), 15 * 60); // ignore idle gaps over 15 minutes
}
function streakFor(doc, userId) {
  const days = new Set((doc.assignments || []).filter((a) => a.userId === userId).flatMap((a) => a.activityDays || []));
  let n = 0; const d = new Date();
  if (!days.has(d.toISOString().slice(0, 10))) d.setUTCDate(d.getUTCDate() - 1); // today not done yet still counts yesterday's streak
  while (days.has(d.toISOString().slice(0, 10))) { n++; d.setUTCDate(d.getUTCDate() - 1); }
  return { current: n, days: days.size };
}

// ---------- assignment helpers ----------
const visibleNow = (a) => !a.startDate || a.startDate <= today();
function assignmentView(p, doc, a) {
  const c = findCourse(p, doc, a.courseId);
  const cfg = c ? settingsFor(doc, c) : TRAIN_DEFAULTS;
  return { ...a, course: c ? courseSummary(c) : { id: a.courseId, name: a.courseName || 'Course (removed)', emoji: '📘' },
    overdue: a.status !== 'completed' && !!a.due && a.due < today(), upcoming: !visibleNow(a),
    attemptsUsed: (a.attempts || []).length, maxAttempts: cfg.maxAttempts, passingScore: cfg.passingScore };
}
function targetUsers(doc, body) {
  const active = doc.users.filter((u) => u.active !== false);
  if (body.everyone) return active.filter((u) => u.role !== 'client_admin' || body.includeAdmins);
  const set = new Map();
  const add = (u) => set.set(u.id, u);
  const ids = new Set(body.userIds || []);
  const deps = new Set((body.departments || []).map(String));
  const titles = new Set((body.titles || []).map(String));
  const locs = new Set((body.locations || []).map(String));
  for (const u of active) {
    if (ids.has(u.id) || deps.has(u.department || '') || titles.has(u.title || '') || (u.location && locs.has(u.location))) add(u);
  }
  return [...set.values()];
}

// ---------- reports ----------
function report(p, doc, { userIds } = {}) {
  const people = new Map(doc.users.map((u) => [u.id, u]));
  const list = (doc.assignments || []).filter((a) => people.has(a.userId) && (!userIds || userIds.has(a.userId)));
  const t = today();
  const attempts = list.flatMap((a) => (a.attempts || []).map((x) => ({ ...x, a })));
  const scored = list.filter((a) => a.bestScore != null);
  const totals = {
    assigned: list.length,
    started: list.filter((a) => a.status !== 'not_started').length,
    completed: list.filter((a) => a.status === 'completed').length,
    notStarted: list.filter((a) => a.status === 'not_started' && visibleNow(a)).length,
    overdue: list.filter((a) => a.status !== 'completed' && a.due && a.due < t).length,
    avgScore: scored.length ? Math.round(scored.reduce((s, a) => s + a.bestScore, 0) / scored.length) : null,
    attempts: attempts.length,
    passRate: attempts.length ? Math.round((attempts.filter((x) => x.passed).length / attempts.length) * 100) : null,
    pointsDistributed: list.reduce((s, a) => s + (a.pointsAwarded || 0), 0),
    hours: Math.round((list.reduce((s, a) => s + (a.timeSpent || 0), 0) / 3600) * 10) / 10,
    certificates: (doc.certificates || []).filter((c) => !userIds || userIds.has(c.userId)).length,
  };
  totals.completionPct = totals.assigned ? Math.round((totals.completed / totals.assigned) * 100) : 0;
  totals.failRate = totals.passRate == null ? null : 100 - totals.passRate;

  const group = (keyFn) => {
    const g = {};
    for (const a of list) {
      const k = keyFn(people.get(a.userId)) || 'Unassigned';
      const r = (g[k] ||= { name: k, people: new Set(), assigned: 0, completed: 0, overdue: 0, scores: [], seconds: 0 });
      r.people.add(a.userId); r.assigned++;
      if (a.status === 'completed') r.completed++;
      if (a.status !== 'completed' && a.due && a.due < t) r.overdue++;
      if (a.bestScore != null) r.scores.push(a.bestScore);
      r.seconds += a.timeSpent || 0;
    }
    return Object.values(g).map((r) => ({ name: r.name, people: r.people.size, assigned: r.assigned, completed: r.completed, overdue: r.overdue,
      pct: r.assigned ? Math.round((r.completed / r.assigned) * 100) : 0, avgScore: r.scores.length ? Math.round(r.scores.reduce((s, x) => s + x, 0) / r.scores.length) : null,
      hours: Math.round((r.seconds / 3600) * 10) / 10 })).sort((x, y) => y.assigned - x.assigned);
  };
  const courses = {};
  for (const a of list) {
    const r = (courses[a.courseId] ||= { courseId: a.courseId, name: findCourse(p, doc, a.courseId)?.name || a.courseName || a.courseId, assigned: 0, started: 0, completed: 0, overdue: 0, scores: [], tries: 0, passes: 0 });
    r.assigned++; if (a.status !== 'not_started') r.started++; if (a.status === 'completed') r.completed++;
    if (a.status !== 'completed' && a.due && a.due < t) r.overdue++;
    if (a.bestScore != null) r.scores.push(a.bestScore);
    for (const x of a.attempts || []) { r.tries++; if (x.passed) r.passes++; }
  }
  const missed = {};
  for (const x of attempts) {
    for (const qid of x.missed || []) {
      const k = `${x.a.courseId}:${qid}`;
      (missed[k] ||= { courseId: x.a.courseId, questionId: qid, missed: 0 }).missed++;
    }
  }
  const missedList = Object.values(missed).sort((x, y) => y.missed - x.missed).slice(0, 10).map((m) => {
    const c = findCourse(p, doc, m.courseId);
    const q = c?.quiz.questions.find((x) => x.id === m.questionId);
    const asked = attempts.filter((x) => x.a.courseId === m.courseId).length;
    return { ...m, courseName: c?.name || m.courseId, question: q?.q || m.questionId, correct: q ? correctText(q) : '', asked, rate: asked ? Math.round((m.missed / asked) * 100) : 0 };
  });
  const row = (a) => { const u = people.get(a.userId); return { id: a.id, userId: a.userId, name: u?.name, department: u?.department || '', courseId: a.courseId, courseName: findCourse(p, doc, a.courseId)?.name || a.courseName, due: a.due, assignedAt: a.assignedAt || a.createdAt, mandatory: a.mandatory !== false }; };
  return {
    totals,
    byDepartment: group((u) => u?.department),
    byLocation: group((u) => u?.location),
    byCourse: Object.values(courses).map((r) => ({ ...r, pct: r.assigned ? Math.round((r.completed / r.assigned) * 100) : 0,
      avgScore: r.scores.length ? Math.round(r.scores.reduce((s, x) => s + x, 0) / r.scores.length) : null, passRate: r.tries ? Math.round((r.passes / r.tries) * 100) : null, scores: undefined }))
      .sort((x, y) => y.assigned - x.assigned),
    missedQuestions: missedList,
    notStarted: list.filter((a) => a.status === 'not_started' && visibleNow(a)).map(row),
    overdue: list.filter((a) => a.status !== 'completed' && a.due && a.due < t).map(row).sort((x, y) => x.due.localeCompare(y.due)),
  };
}
const csvCell = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
function exportCsv(p, doc) {
  const head = ['Employee', 'Email', 'Department', 'Title', 'Location', 'Course', 'Category', 'Mandatory', 'Assigned', 'Start', 'Due', 'Status', 'Progress %', 'Best score', 'Attempts', 'Completed', 'Minutes spent', 'Points earned', 'Certificate'];
  const rows = (doc.assignments || []).map((a) => {
    const u = doc.users.find((x) => x.id === a.userId) || {};
    const c = findCourse(p, doc, a.courseId) || {};
    const overdue = a.status !== 'completed' && a.due && a.due < today();
    return [u.name, u.email, u.department, u.title, u.location, c.name || a.courseName, c.category, a.mandatory === false ? 'Optional' : 'Mandatory', (a.assignedAt || a.createdAt || '').slice(0, 10), a.startDate, a.due,
      overdue ? 'Overdue' : a.status, a.progress, a.bestScore ?? '', (a.attempts || []).length, (a.completedAt || '').slice(0, 10), Math.round((a.timeSpent || 0) / 60), a.pointsAwarded || 0, a.certificateId || ''];
  });
  return [head, ...rows].map((r) => r.map(csvCell).join(',')).join('\n');
}

// ---------- course editing ----------
const QTYPES = ['mc', 'tf', 'multi', 'order'];
function cleanQuestion(q, i, prefix) {
  const type = QTYPES.includes(q.type) ? q.type : 'mc';
  const options = type === 'tf' ? ['True', 'False'] : (q.options || []).map((o) => String(o).trim()).filter(Boolean).slice(0, 8);
  if (!String(q.q || '').trim()) fail(400, `Question ${i + 1} needs a question`);
  if (type !== 'tf' && options.length < 2) fail(400, `Question ${i + 1} needs at least two answers`);
  let answer = type === 'multi' ? [...new Set((Array.isArray(q.answer) ? q.answer : [q.answer]).map(Number))].filter((n) => n >= 0 && n < options.length)
    : type === 'order' ? null : int(q.answer);
  if (type === 'multi' && !answer.length) fail(400, `Question ${i + 1}: mark at least one correct answer`);
  if ((type === 'mc' || type === 'tf') && answer >= options.length) answer = 0;
  return { id: q.id || `${prefix}${i + 1}-${crypto.randomBytes(2).toString('hex')}`, type, q: String(q.q).trim().slice(0, 600), options, answer, explain: String(q.explain || '').slice(0, 800) };
}
function cleanCourse(body, prev = {}) {
  const name = String(body.name ?? prev.name ?? '').trim() || fail(400, 'Give the course a title');
  const modules = (body.modules ?? prev.modules ?? []).map((m, mi) => ({
    id: m.id || `m${mi + 1}-${crypto.randomBytes(2).toString('hex')}`,
    title: String(m.title || `Module ${mi + 1}`).slice(0, 200),
    slides: (m.slides || []).map((s, si) => ({ id: s.id || `s${si + 1}-${crypto.randomBytes(2).toString('hex')}`, title: String(s.title || '').slice(0, 200), body: String(s.body || '').slice(0, 8000),
      bullets: (s.bullets || []).map(String).map((x) => x.trim()).filter(Boolean).slice(0, 30), videoUrl: String(s.videoUrl || '').trim(), imageUrl: String(s.imageUrl || '').trim(), linkUrl: String(s.linkUrl || '').trim() })),
    check: (m.check || []).map((q, qi) => cleanQuestion(q, qi, 'k')),
  }));
  if (!modules.length || !modules.some((m) => m.slides.length)) fail(400, 'Add at least one module with a slide');
  const quizQs = (body.quiz?.questions ?? prev.quiz?.questions ?? []).map((q, i) => cleanQuestion(q, i, 'q'));
  const optInt = (v) => (v === '' || v == null ? undefined : int(v));
  const pts = body.points || prev.points;
  return {
    ...prev,
    name, description: String(body.description ?? prev.description ?? '').slice(0, 2000),
    emoji: String(body.emoji ?? prev.emoji ?? '📘').slice(0, 8), color: body.color ?? prev.color ?? '#3651ad', imageUrl: String(body.imageUrl ?? prev.imageUrl ?? ''),
    category: String(body.category ?? prev.category ?? 'Company').slice(0, 80), minutes: int(body.minutes ?? prev.minutes, 20),
    length: body.length ?? prev.length ?? '', objectives: (body.objectives ?? prev.objectives ?? []).map(String).map((x) => x.trim()).filter(Boolean),
    intro: { text: String(body.intro?.text ?? prev.intro?.text ?? '').slice(0, 4000), videoUrl: String(body.intro?.videoUrl ?? prev.intro?.videoUrl ?? '').trim() },
    modules, exercises: (body.exercises ?? prev.exercises ?? []).map((x, i) => ({ id: x.id || `x${i + 1}`, title: String(x.title || `Exercise ${i + 1}`).slice(0, 200), prompt: String(x.prompt || '').slice(0, 2000) })).filter((x) => x.prompt),
    quiz: { questions: quizQs },
    passingScore: optInt(body.passingScore ?? prev.passingScore), maxAttempts: optInt(body.maxAttempts ?? prev.maxAttempts),
    points: pts ? Object.fromEntries(Object.entries(pts).filter(([, v]) => v !== '' && v != null).map(([k, v]) => [k, int(v)])) : undefined,
    compliance: !!(body.compliance ?? prev.compliance), supplementUrl: String(body.supplementUrl ?? prev.supplementUrl ?? '').trim(),
    supplementNote: String(body.supplementNote ?? prev.supplementNote ?? '').slice(0, 2000),
    version: (prev.version || 0) + 1, editedAt: now(),
  };
}

// ---------- client routes: /api/c/:cid/train/... ----------
// ctx: { method, body, url, session, p, doc, me, admin, manager, save }
export async function trainRoutes(ctx, rest) {
  const { method, body, url, p, doc, me, admin, manager, save } = ctx;
  const [a, b, c] = rest;
  doc.assignments ||= [];
  for (const x of doc.assignments) if (x.status === 'pending') x.status = 'not_started'; // older demo data
  if (doc.client.features && doc.client.features.train === false && !admin) fail(403, 'The Fun Train is turned off for this company');
  const myAssign = () => doc.assignments.filter((x) => x.userId === me?.id);
  const getAssignment = (id) => {
    const x = doc.assignments.find((y) => y.id === id) || fail(404, 'Training not found');
    need(x.userId === me?.id || manager, 'That training belongs to someone else');
    return x;
  };

  // ----- employee -----
  if (a === 'me' && method === 'GET') {
    const mine = myAssign().map((x) => assignmentView(p, doc, x));
    const certs = (doc.certificates || []).filter((x) => x.userId === me.id).sort((x, y) => y.completedAt.localeCompare(x.completedAt));
    const badges = userBadges(doc, me.id);
    const t = today(), soon = new Date(Date.now() + 7 * 864e5).toISOString().slice(0, 10);
    const open = mine.filter((x) => x.status !== 'completed' && !x.upcoming);
    return {
      assignments: mine, certificates: certs, badges, allBadges: badgeList(), streak: streakFor(doc, me.id),
      stats: { completed: mine.filter((x) => x.status === 'completed').length, inProgress: open.filter((x) => x.status === 'in_progress').length,
        notStarted: open.filter((x) => x.status === 'not_started').length, overdue: open.filter((x) => x.overdue).length,
        dueSoon: open.filter((x) => x.due && x.due >= t && x.due <= soon).length, assigned: mine.length,
        hours: Math.round((mine.reduce((s, x) => s + (x.timeSpent || 0), 0) / 3600) * 10) / 10,
        points: mine.reduce((s, x) => s + (x.pointsAwarded || 0), 0) },
      programs: (doc.trainPrograms || []).map((pr) => ({ ...pr, done: pr.courseIds.filter((cid) => mine.some((x) => x.courseId === cid && x.status === 'completed')).length })),
    };
  }
  if (a === 'courses' && method === 'GET' && !b) {
    const courses = allCourses(p, doc).map(courseSummary);
    const cats = [...new Set(courses.map((x) => x.category).filter(Boolean))];
    return { courses, categories: cats };
  }
  if (a === 'courses' && b && method === 'GET') {
    const course = findCourse(p, doc, b, { includeHidden: manager }) || fail(404, 'Course not found');
    return manager && url.searchParams.get('full') === '1' ? { ...course, settings: settingsFor(doc, course) } : publicCourse(course, settingsFor(doc, course));
  }
  if (a === 'enroll' && method === 'POST') {
    const course = findCourse(p, doc, body.courseId, { includeHidden: false, includeArchived: false }) || fail(404, 'Course not found');
    const open = myAssign().find((x) => x.courseId === course.id && x.status !== 'completed');
    if (open) return assignmentView(p, doc, open);
    const x = { id: uid('a-'), userId: me.id, courseId: course.id, assignedAt: now(), createdAt: now(), assignedBy: me.id, selfEnrolled: true, mandatory: false,
      due: body.due || '', progress: 0, status: 'not_started', seen: [], attempts: [], courseVersion: course.version };
    doc.assignments.push(x); await save();
    return assignmentView(p, doc, x);
  }
  if (a === 'assignments' && b && !c && method === 'GET') {
    const x = getAssignment(b);
    const course = findCourse(p, doc, x.courseId) || fail(404, 'This course is no longer available');
    const cfg = settingsFor(doc, course);
    const { attempts = [] } = x;
    return { assignment: assignmentView(p, doc, x), course: publicCourse(course, cfg),
      lastResult: attempts.length ? attempts[attempts.length - 1] : null };
  }
  // Save progress: { step, seconds, response: { exerciseId, text } }
  if (a === 'assignments' && b && c === 'progress' && method === 'POST') {
    const x = getAssignment(b);
    need(x.userId === me.id, 'Only the person taking the training can save progress');
    if (!visibleNow(x)) fail(400, `This training opens on ${x.startDate}`);
    const course = findCourse(p, doc, x.courseId) || fail(404, 'Course not found');
    const valid = new Set(steps(course).filter((s) => s.kind !== 'quiz' && s.kind !== 'check').map((s) => s.key));
    x.seen ||= [];
    if (body.step && valid.has(body.step) && !x.seen.includes(body.step)) x.seen.push(body.step);
    for (const r of [].concat(body.responses || [], body.response || [])) if (r?.exerciseId) (x.responses ||= {})[r.exerciseId] = String(r.text || '').slice(0, 4000);
    if (body.position) x.position = String(body.position).slice(0, 80);
    markActivity(x, body.seconds);
    recompute(x, course);
    let done = null;
    // Courses without a final assessment complete when every step has been seen.
    if (x.status !== 'completed' && !course.quiz.questions.length && steps(course).every((s) => s.kind === 'check' ? (x.seen || []).includes(s.key) : x.seen.includes(s.key))) {
      done = completeAssignment(p, doc, x, course, settingsFor(doc, course));
    }
    await save();
    return { assignment: assignmentView(p, doc, x), completed: done };
  }
  // Knowledge check (immediate feedback): { questionId, moduleId, answer }
  if (a === 'assignments' && b && c === 'check' && method === 'POST') {
    const x = getAssignment(b);
    const course = findCourse(p, doc, x.courseId) || fail(404, 'Course not found');
    const m = course.modules.find((y) => y.id === body.moduleId) || fail(404, 'Module not found');
    const q = (m.check || []).find((y) => y.id === body.questionId) || fail(404, 'Question not found');
    const ok = isCorrect(q, body.answer);
    (x.checks ||= {})[q.id] = ok;
    if ((m.check || []).every((y) => y.id in x.checks)) { x.seen ||= []; const key = `k:${m.id}`; if (!x.seen.includes(key)) x.seen.push(key); }
    markActivity(x, body.seconds); recompute(x, course);
    await save();
    return { correct: ok, explain: q.explain || '', correctText: correctText(q), assignment: assignmentView(p, doc, x) };
  }
  // Final assessment: { answers: { [questionId]: answer } }
  if (a === 'assignments' && b && c === 'submit' && method === 'POST') {
    const x = getAssignment(b);
    need(x.userId === me.id, 'Only the person taking the training can submit it');
    const course = findCourse(p, doc, x.courseId) || fail(404, 'Course not found');
    const cfg = settingsFor(doc, course);
    const qs = course.quiz.questions;
    if (!qs.length) fail(400, 'This course has no final assessment');
    const lessonKeys = steps(course).filter((s) => s.kind !== 'quiz').map((s) => s.key);
    if (x.status !== 'completed' && lessonKeys.some((k) => !(x.seen || []).includes(k))) fail(400, 'Finish the lessons before the final assessment');
    const before = (x.attempts || []).filter((t) => !t.practice).length;
    const practice = x.status === 'completed';
    if (!practice && cfg.maxAttempts && before >= cfg.maxAttempts) fail(400, 'You have used all your attempts. Ask your manager to reset them.');
    const answers = body.answers || {};
    const results = qs.map((q) => ({ id: q.id, correct: isCorrect(q, answers[q.id]) }));
    const score = Math.round((results.filter((r) => r.correct).length / qs.length) * 100);
    const passed = score >= cfg.passingScore;
    const attempt = { at: now(), score, passed, missed: results.filter((r) => !r.correct).map((r) => r.id), answers, practice };
    (x.attempts ||= []).push(attempt);
    x.bestScore = Math.max(x.bestScore ?? 0, score);
    if (passed) x.passed = true;
    markActivity(x, body.seconds);
    let done = null;
    if (!practice && passed) {
      x.seen ||= []; if (!x.seen.includes('quiz')) x.seen.push('quiz');
      done = completeAssignment(p, doc, x, course, cfg);
    } else if (practice && score === 100 && !x.perfectPaid) {
      const pts = pay(doc, x.userId, cfg.points.perfect, `Perfect score on "${course.name}"`, x.id);
      x.perfectPaid = true; x.pointsAwarded = (x.pointsAwarded || 0) + pts;
      done = { pointsEarned: pts, badges: awardBadges(p, doc, x.userId) };
    } else recompute(x, course);
    const used = x.attempts.filter((t) => !t.practice).length;
    const attemptsLeft = practice || !cfg.maxAttempts ? null : Math.max(0, cfg.maxAttempts - used);
    const reveal = passed || practice || attemptsLeft === 0;
    await save();
    return {
      score, passed, passingScore: cfg.passingScore, practice, attemptsUsed: used, attemptsLeft,
      results: results.map((r) => { const q = qs.find((y) => y.id === r.id); return { ...r, q: q.q, ...(reveal ? { correctText: correctText(q), explain: q.explain || '' } : {}) }; }),
      completed: done, assignment: assignmentView(p, doc, x),
    };
  }
  if (a === 'certificates' && b && method === 'GET') {
    const cert = (doc.certificates || []).find((x) => x.id === b) || fail(404, 'Certificate not found');
    need(cert.userId === me?.id || manager);
    return { ...cert, company: doc.client.branding?.companyName || doc.client.name, logoUrl: doc.client.branding?.logoUrl || '' };
  }

  // ----- managers and client admins -----
  if (a !== 'admin') fail(404, 'Unknown Fun Train endpoint');
  need(manager, 'Managers and admins only');
  const [, sec, id, sub] = rest;

  if (sec === 'overview' && method === 'GET') {
    const r = report(p, doc);
    return { ...r, settings: { ...TRAIN_DEFAULTS, ...(doc.client.train?.defaults || {}), points: settingsFor(doc, { id: '_' }).points }, badges: badgeList(),
      programs: doc.trainPrograms || [], departments: [...new Set(doc.users.map((u) => u.department).filter(Boolean))].sort(),
      titles: [...new Set(doc.users.map((u) => u.title).filter(Boolean))].sort(), locations: [...new Set(doc.users.map((u) => u.location).filter(Boolean))].sort(),
      bankBalance: doc.client.bank?.balance ?? null };
  }
  if (sec === 'export' && method === 'GET') return new Response(exportCsv(p, doc), { status: 200, headers: { 'content-type': 'text/csv; charset=utf-8', 'content-disposition': 'attachment; filename="fun-train-report.csv"', 'access-control-allow-origin': '*' } });
  if (sec === 'assignments' && method === 'GET' && !id) return doc.assignments.map((x) => ({ ...assignmentView(p, doc, x), responses: undefined }));
  if (sec === 'assignments' && id && method === 'GET') {
    const x = doc.assignments.find((y) => y.id === id) || fail(404, 'Not found');
    const course = findCourse(p, doc, x.courseId);
    return { assignment: assignmentView(p, doc, x), user: strip(doc.users.find((u) => u.id === x.userId)),
      attempts: (x.attempts || []).map((t) => ({ ...t, missedQuestions: t.missed.map((qid) => { const q = course?.quiz.questions.find((y) => y.id === qid); return { id: qid, q: q?.q || qid, correct: q ? correctText(q) : '' }; }) })),
      responses: (course?.exercises || []).map((e) => ({ ...e, response: x.responses?.[e.id] || '' })) };
  }
  if (sec === 'assignments' && id && method === 'PATCH') {
    const x = doc.assignments.find((y) => y.id === id) || fail(404, 'Not found');
    for (const k of ['due', 'startDate']) if (k in body) x[k] = body[k] || '';
    if ('mandatory' in body) x.mandatory = !!body.mandatory;
    if (body.resetAttempts) { x.attempts = (x.attempts || []).map((t) => ({ ...t, practice: true, reset: true })); }
    await save(); return assignmentView(p, doc, x);
  }
  if (sec === 'assignments' && id && method === 'DELETE') {
    const x = doc.assignments.find((y) => y.id === id) || fail(404, 'Not found');
    if (x.status === 'completed') fail(400, 'Completed trainings stay on record and can’t be removed');
    doc.assignments = doc.assignments.filter((y) => y.id !== id); await save(); return { ok: true };
  }
  if (sec === 'remind' && id && method === 'POST') {
    const x = doc.assignments.find((y) => y.id === id) || fail(404, 'Not found');
    const course = findCourse(p, doc, x.courseId);
    if (!hubLib?.notify) fail(400, 'Reminders need the employee hub, which isn’t installed yet');
    hubLib.notify(doc, { userIds: [x.userId], emoji: '⏰', text: `Reminder: please finish “${course?.name || 'your training'}”${x.due ? ` (due ${x.due})` : ''}`, href: `#/train/course/${x.id}`, source: 'train' });
    x.remindedAt = now(); await save(); return { ok: true };
  }
  if (sec === 'assign' && method === 'POST') {
    const courseIds = body.programId ? ((doc.trainPrograms || []).find((x) => x.id === body.programId) || fail(404, 'Series not found')).courseIds : [].concat(body.courseIds || body.courseId || []);
    if (!courseIds.length) fail(400, 'Choose a training');
    const users = targetUsers(doc, body);
    if (!users.length) fail(400, 'Choose who should take it');
    let created = 0, skipped = 0; const notified = new Set();
    for (const cid of courseIds) {
      const course = findCourse(p, doc, cid, { includeArchived: false }) || fail(404, 'Course not found');
      for (const u of users) {
        const existing = doc.assignments.find((x) => x.userId === u.id && x.courseId === cid && (x.status !== 'completed' || !body.again));
        if (existing) {
          // Already enrolled on their own: make it an assignment with the new dates.
          if (existing.status !== 'completed' && existing.selfEnrolled) Object.assign(existing, { selfEnrolled: false, mandatory: body.mandatory !== false, due: body.due || existing.due, startDate: body.startDate || '', assignedBy: me?.id, assignedAt: now() });
          skipped++; continue;
        }
        doc.assignments.push({ id: uid('a-'), userId: u.id, courseId: cid, assignedAt: now(), createdAt: now(), assignedBy: me?.id || 'platform', programId: body.programId || '',
          startDate: body.startDate || '', due: body.due || '', mandatory: body.mandatory !== false, progress: 0, status: 'not_started', seen: [], attempts: [], courseVersion: course.version });
        created++; notified.add(u.id);
      }
    }
    if (notified.size) notifyAssigned(doc, [...notified], courseIds.length > 1 ? `${courseIds.length} new trainings were assigned to you` : `New training: ${findCourse(p, doc, courseIds[0])?.name}${body.due ? ` (due ${body.due})` : ''}`);
    await save();
    return { created, skipped, people: users.length };
  }
  if (sec === 'people' && id && method === 'GET') {
    const u = doc.users.find((x) => x.id === id) || fail(404, 'Person not found');
    return { user: strip(u), assignments: doc.assignments.filter((x) => x.userId === id).map((x) => assignmentView(p, doc, x)),
      certificates: (doc.certificates || []).filter((x) => x.userId === id), badges: userBadges(doc, id),
      streak: streakFor(doc, id), report: report(p, doc, { userIds: new Set([id]) }).totals };
  }
  if (sec === 'courses') {
    if (method === 'GET' && !id) {
      const hidden = new Set(doc.client.hidden?.courses || []);
      const usage = (cid) => { const l = doc.assignments.filter((x) => x.courseId === cid); return { assigned: l.length, completed: l.filter((x) => x.status === 'completed').length }; };
      return allCourses(p, doc, { includeHidden: true }).map((x) => ({ ...courseSummary(x), hidden: hidden.has(x.id), settings: settingsFor(doc, x), override: doc.client.train?.courses?.[x.id] || null, usage: usage(x.id), basedOn: x.basedOn || '' }));
    }
    const canBuild = doc.client.features?.createTraining !== false;
    if (method === 'POST' && !id) {
      need(canBuild, 'Company-made trainings are not part of your plan');
      const course = { id: uid('cc-'), createdAt: now(), createdBy: me?.id, ...cleanCourse(body) };
      (doc.courses ||= []).push(course); await save(); return course;
    }
    if (method === 'POST' && id && sub === 'copy') {
      need(canBuild, 'Company-made trainings are not part of your plan');
      const src = findCourse(p, doc, id) || fail(404, 'Course not found');
      const { source, custom, preloaded, editedAt, ...rest2 } = structuredClone(src);
      const course = { ...rest2, id: uid('cc-'), name: body.name || `${src.name} (${doc.client.branding?.companyName || doc.client.name})`, basedOn: src.id, createdAt: now(), createdBy: me?.id, version: 1 };
      (doc.courses ||= []).push(course); await save(); return course;
    }
    const i = (doc.courses || []).findIndex((x) => x.id === id);
    if (method === 'PUT') {
      if (i < 0) fail(400, 'Preloaded courses can’t be edited. Make a company copy first.');
      doc.courses[i] = { ...cleanCourse(body, doc.courses[i]), id };
      await save(); return doc.courses[i];
    }
    if (method === 'DELETE') {
      if (i < 0) fail(400, 'Preloaded courses can be hidden, not deleted');
      if (doc.assignments.some((x) => x.courseId === id)) { doc.courses[i].archived = true; doc.assignments = doc.assignments.filter((x) => x.courseId !== id || x.status === 'completed'); }
      else doc.courses.splice(i, 1);
      await save(); return { ok: true };
    }
  }
  // Per-course settings for this company: { passingScore, maxAttempts, points: { complete, pass, perfect, optional }, hidden }
  if (sec === 'course-settings' && id && method === 'PUT') {
    const t = (doc.client.train ||= {});
    const o = ((t.courses ||= {})[id] ||= {});
    for (const k of ['passingScore', 'maxAttempts']) if (k in body) { if (body[k] === '' || body[k] == null) delete o[k]; else o[k] = int(body[k]); }
    if ('randomize' in body) o.randomize = !!body.randomize;
    if (body.points) o.points = Object.fromEntries(Object.entries(body.points).filter(([, v]) => v !== '' && v != null).map(([k, v]) => [k, int(v)]));
    if ('hidden' in body) {
      need(admin, 'Only admins can hide courses');
      const set = new Set(doc.client.hidden?.courses || []);
      body.hidden ? set.add(id) : set.delete(id);
      doc.client.hidden = { ...(doc.client.hidden || {}), courses: [...set] };
    }
    await save(); return { override: o };
  }
  if (sec === 'settings' && method === 'PUT') {
    need(admin, 'Only client admins can change Fun Train settings');
    const t = (doc.client.train ||= {});
    const d = (t.defaults ||= {});
    for (const k of ['passingScore', 'maxAttempts']) if (k in body) d[k] = int(body[k], TRAIN_DEFAULTS[k]);
    if ('randomize' in body) d.randomize = !!body.randomize;
    if ('announce' in body) t.announce = !!body.announce;
    if (body.points) d.points = { ...(d.points || {}), ...Object.fromEntries(Object.entries(body.points).map(([k, v]) => [k, int(v)])) };
    await save(); return t;
  }
  if (sec === 'programs') {
    doc.trainPrograms ||= [];
    if (method === 'GET') return doc.trainPrograms;
    if (method === 'POST' && !id) {
      const prog = { id: uid('tp-'), name: String(body.name || '').trim() || fail(400, 'Name the series'), description: String(body.description || ''), courseIds: (body.courseIds || []).filter(Boolean), bonusPoints: int(body.bonusPoints), completedBy: [], createdAt: now() };
      if (prog.courseIds.length < 2) fail(400, 'A series needs at least two courses');
      doc.trainPrograms.push(prog); await save(); return prog;
    }
    const i = doc.trainPrograms.findIndex((x) => x.id === id);
    if (i < 0) fail(404, 'Series not found');
    if (method === 'PUT') { const x = doc.trainPrograms[i]; Object.assign(x, { name: body.name ?? x.name, description: body.description ?? x.description, courseIds: body.courseIds ?? x.courseIds, bonusPoints: int(body.bonusPoints ?? x.bonusPoints) }); await save(); return x; }
    if (method === 'DELETE') { doc.trainPrograms.splice(i, 1); await save(); return { ok: true }; }
  }
  fail(404, 'Unknown Fun Train endpoint');
}

// ---------- platform routes: /api/platform/train/... ----------
// ctx: { method, body, p, getDoc, savePlatform }
export async function trainPlatformRoutes({ method, body, p, getDoc, savePlatform }, rest) {
  const [sec, id, sub] = rest;
  ensureTrainLibrary(p);
  const list = p.catalogs.courses;
  if (sec === 'overview' && method === 'GET') {
    const usage = {};
    const clients = [];
    for (const entry of p.clients) {
      const doc = await getDoc(`client/${entry.id}`);
      if (!doc) continue;
      const as = doc.assignments || [];
      clients.push({ id: entry.id, name: entry.name, assigned: as.length, completed: as.filter((x) => x.status === 'completed').length, custom: (doc.courses || []).filter((x) => !x.archived).length, on: doc.client.features?.train !== false });
      for (const x of as) { const u = (usage[x.courseId] ||= { assigned: 0, completed: 0 }); u.assigned++; if (x.status === 'completed') u.completed++; }
    }
    return { courses: list.map((c) => ({ ...courseSummary(normalize(c)), edited: !!c.editedAt, archived: !!c.archived, usage: usage[c.id] || { assigned: 0, completed: 0 } })), clients, libraryVersion: TRAIN_LIBRARY_VERSION, defaults: TRAIN_DEFAULTS, badges: badgeList() };
  }
  if (sec === 'courses') {
    if (method === 'GET' && id) return normalize(list.find((c) => c.id === id) || fail(404, 'Course not found'));
    if (method === 'POST' && !id) { const c = { id: uid('c-'), createdAt: now(), ...cleanCourse(body) }; list.push(c); await savePlatform('add course'); return c; }
    const i = list.findIndex((c) => c.id === id);
    if (i < 0) fail(404, 'Course not found');
    if (method === 'POST' && sub === 'reset') {
      const lib = TRAIN_LIBRARY.find((c) => c.id === id) || fail(400, 'Only preloaded courses can be reset');
      list[i] = { ...structuredClone(lib), version: (list[i].version || 1) + 1 }; await savePlatform('reset course'); return list[i];
    }
    if (method === 'PUT') {
      if ('archived' in body && Object.keys(body).length === 1) list[i].archived = !!body.archived;
      else list[i] = { ...cleanCourse(body, list[i]), id, preloaded: list[i].preloaded };
      await savePlatform('update course'); return list[i];
    }
    if (method === 'DELETE') {
      if (list[i].preloaded) { list[i].archived = true; } else list.splice(i, 1);
      await savePlatform('remove course'); return { ok: true };
    }
  }
  fail(404, 'Unknown Fun Train endpoint');
}
