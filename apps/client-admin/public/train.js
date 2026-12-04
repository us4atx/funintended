// The Fun Train (Management site): reports, assignments, the course library, the course builder,
// training series, per-person history and company defaults. app.js hands over everything under #/training.
import { capi, CFG, getSession, esc, fmt, fmtDate, icon, tile, empty, toast, modal, field, input, select, textarea, avatar, hero, currentRoute } from './shared/fi.js';
import { trainStyles, introHtml, slideHtml, QTYPE_LABEL, fmtMinutes } from './shared/train-view.js';
import { mountBuilder, blankCourse } from './shared/train-builder.js';

let ctx = null; // { D, isAdmin, refresh }
let cache = { overview: null, courses: null, assignments: null };
let ui = { cat: '', q: '', status: '', course: '', person: '' };
const today = () => new Date().toISOString().slice(0, 10);
const plus = (d) => new Date(Date.now() + d * 864e5).toISOString().slice(0, 10);
const target = () => document.getElementById('ft-admin');
const user = (id) => ctx.D.users.find((u) => u.id === id) || { name: 'Former employee' };
const people = () => ctx.D.users.filter((u) => u.active !== false);
const invalidate = () => { cache = { overview: null, courses: null, assignments: null }; };

const TABS = [['', 'Overview'], ['assignments', 'Assignments'], ['library', 'Course Library'], ['series', 'Training Series'], ['people', 'People'], ['settings', 'Settings']];

export function trainingAdmin(c) {
  ctx = c;
  trainStyles();
  queueMicrotask(render);
  return `<div id="ft-admin"><div class="card">${empty('🚂', 'Loading The Fun Train…')}</div></div>`;
}

async function render() {
  const el = target();
  if (!el) return;
  const [, tab = '', id = ''] = currentRoute().parts;
  try {
    if (tab === 'build') return await renderBuilder(el, id);
    const tabs = `<div class="tabs mb">${TABS.filter(([k]) => k !== 'settings' || ctx.isAdmin()).map(([k, l]) => `<button class="${tab === k ? 'on' : ''}" onclick="location.hash='#/training${k ? '/' + k : ''}'">${l}</button>`).join(' ')}</div>`;
    const head = hero({ title: 'The Fun Train', subtitle: 'Assign training, build your own courses, reward completions and see who’s on track.',
      action: `<div class="row"><button class="btn primary" data-fa="assign">${icon('plus')} Assign training</button>${canBuild() ? `<a class="btn" href="#/training/build/new">${icon('edit')} Create a course</a>` : ''}</div>` });
    cache.overview ||= await capi('/train/admin/overview');
    let body;
    if (tab === 'assignments') { cache.assignments ||= await capi('/train/admin/assignments'); body = assignmentsView(); }
    else if (tab === 'library') { cache.courses ||= await capi('/train/admin/courses'); body = libraryView(); }
    else if (tab === 'series') { cache.courses ||= await capi('/train/admin/courses'); body = seriesView(); }
    else if (tab === 'people') body = await peopleView(id);
    else if (tab === 'settings') body = settingsView();
    else body = overviewView();
    el.innerHTML = head + tabs + body;
  } catch (e) { el.innerHTML = `<div class="card">${empty('⚠️', e.message)}</div>`; console.error(e); }
}
const canBuild = () => ctx.D.client.features?.createTraining !== false;
const stat = (k, v, d = '', cls = '') => `<div class="card stat ${cls}"><div class="k">${esc(k)}</div><div class="v">${v}</div><div class="d">${d}</div></div>`;
const pct = (n) => (n == null ? '—' : `${n}%`);
function statusPill(a) {
  if (a.status === 'completed') return '<span class="pill green">Completed</span>';
  if (a.upcoming) return `<span class="pill">Starts ${fmtDate(a.startDate)}</span>`;
  if (a.overdue) return '<span class="pill red">Overdue</span>';
  if (a.status === 'in_progress') return '<span class="pill blue">In progress</span>';
  return '<span class="pill">Not started</span>';
}
const bars = (rows, key = 'pct') => rows.length ? `<div class="ft-bars">${rows.map((r) => `<div class="r"><span class="ellipsis" title="${esc(r.name)}">${esc(r.name)}</span><div class="bar"><span style="width:${r[key] || 0}%"></span></div><b>${r[key] ?? 0}%</b></div>`).join('')}</div>` : empty('📊', 'No data yet');

// ---------- Overview (reports) ----------
function overviewView() {
  const o = cache.overview, t = o.totals;
  const personRow = (r) => `<div class="item">${avatar(user(r.userId), 'sm')}<div class="grow" style="font-size:13px"><b style="font-size:14px">${esc(r.name)}</b><div class="muted ellipsis">${esc(r.courseName)}</div>${r.due ? `<div style="color:${r.due < today() ? 'var(--red)' : 'var(--muted)'};font-weight:700">Due ${fmtDate(r.due)}</div>` : ''}</div><button class="btn sm" data-fa="remind" data-id="${r.id}" title="Send a reminder on their hub">🔔</button></div>`;
  return `<div class="fi-cols-4 mb">
    ${stat('Trainings assigned', fmt(t.assigned), `${fmt(t.started)} started`)}
    ${stat('Completion', `${t.completionPct}%`, `${fmt(t.completed)} completed`)}
    ${stat('Not started', fmt(t.notStarted), 'Assigned and open')}
    ${stat('Overdue', `<span style="color:${t.overdue ? 'var(--red)' : 'inherit'}">${fmt(t.overdue)}</span>`, 'Past their due date')}
    ${stat('Average score', pct(t.avgScore), `${fmt(t.attempts)} assessment attempts`)}
    ${stat('Pass rate', pct(t.passRate), t.failRate != null ? `${t.failRate}% of attempts failed` : 'No attempts yet')}
    ${stat('Points distributed', fmt(t.pointsDistributed), 'Fun Rewards from training')}
    ${stat('Time learning', `${t.hours} h`, `${fmt(t.certificates)} certificates issued`)}
  </div>
  <div class="spread mb"><span class="muted">Live numbers for everyone at ${esc(ctx.D.client.branding?.companyName || ctx.D.client.name)}.</span><button class="btn sm" data-fa="export">${icon('external')} Export training report (CSV)</button></div>
  <div class="fi-grid"><div class="fi-stack">
    <section class="card panel"><h2 class="mb">Courses</h2>${o.byCourse.length ? `<div class="card inner table-wrap"><table class="table"><thead><tr><th>Course</th><th>Assigned</th><th>Started</th><th>Completed</th><th>Overdue</th><th>Avg score</th><th>Pass rate</th></tr></thead><tbody>
      ${o.byCourse.map((r) => `<tr><td><b>${esc(r.name)}</b><div class="bar mt" style="height:6px"><span style="width:${r.pct}%"></span></div></td><td>${r.assigned}</td><td>${r.started}</td><td>${r.completed} <span class="muted">(${r.pct}%)</span></td><td>${r.overdue ? `<span class="pill red">${r.overdue}</span>` : '0'}</td><td>${pct(r.avgScore)}</td><td>${pct(r.passRate)}</td></tr>`).join('')}</tbody></table></div>` : empty('🚂', 'Assign a training to see results here')}</section>
    <section class="card panel"><h2 class="mb">Most missed questions</h2>${o.missedQuestions.length ? `<div class="card inner table-wrap"><table class="table"><thead><tr><th>Question</th><th>Course</th><th>Missed</th></tr></thead><tbody>
      ${o.missedQuestions.map((m) => `<tr><td><b>${esc(m.question)}</b><div class="muted" style="font-size:12.5px">Right answer: ${esc(m.correct)}</div></td><td>${esc(m.courseName)}</td><td><span class="pill ${m.rate >= 50 ? 'red' : 'orange'}">${m.missed}× · ${m.rate}%</span></td></tr>`).join('')}</tbody></table></div>` : empty('🎯', 'No missed questions yet')}</section>
    <section class="card panel"><h2 class="mb">Departments</h2>${o.byDepartment.length ? `<div class="card inner table-wrap"><table class="table"><thead><tr><th>Department</th><th>People</th><th>Assigned</th><th>Completion</th><th>Overdue</th><th>Avg score</th><th>Hours</th></tr></thead><tbody>
      ${o.byDepartment.map((r) => `<tr><td><b>${esc(r.name)}</b></td><td>${r.people}</td><td>${r.assigned}</td><td style="min-width:140px"><div class="bar"><span style="width:${r.pct}%"></span></div><span class="muted" style="font-size:12px">${r.pct}%</span></td><td>${r.overdue || 0}</td><td>${pct(r.avgScore)}</td><td>${r.hours}</td></tr>`).join('')}</tbody></table></div>` : empty('🏢', 'No data yet')}
      ${o.byLocation.length > 1 || (o.byLocation[0] && o.byLocation[0].name !== 'Unassigned') ? `<h3 class="mt2 mb">Locations</h3>${bars(o.byLocation)}` : ''}</section>
  </div><div class="fi-stack">
    <div class="card"><h3>Completion</h3>${t.assigned ? `<div class="donut" style="background:conic-gradient(var(--green) 0 ${t.completionPct}%, #e2e5f4 ${t.completionPct}% 100%)"><div><span><b>${t.completionPct}%</b><small>Complete</small></span></div></div>` : empty('🚂', 'Nothing assigned yet')}</div>
    <div class="card"><div class="card-head"><h3>Overdue</h3><span class="pill ${o.overdue.length ? 'red' : ''}">${o.overdue.length}</span></div>${o.overdue.length ? `<div class="list">${o.overdue.slice(0, 8).map(personRow).join('')}</div>` : empty('🎉', 'Nothing overdue')}</div>
    <div class="card"><div class="card-head"><h3>Not started</h3><span class="pill">${o.notStarted.length}</span></div>${o.notStarted.length ? `<div class="list">${o.notStarted.slice(0, 8).map(personRow).join('')}</div>${o.notStarted.length > 8 ? `<a class="linkbtn" href="#/training/assignments">See all</a>` : ''}` : empty('👍', 'Everyone has started')}</div>
  </div></div>`;
}

// ---------- Assignments ----------
function assignmentsView() {
  const q = ui.q.toLowerCase();
  const list = cache.assignments.filter((a) => (!ui.course || a.courseId === ui.course)
    && (!ui.status || (ui.status === 'overdue' ? a.overdue : a.status === ui.status))
    && (!q || `${user(a.userId).name} ${user(a.userId).department} ${a.course.name}`.toLowerCase().includes(q)))
    .sort((a, b) => (b.overdue - a.overdue) || (a.status === 'completed') - (b.status === 'completed') || (a.due || '9').localeCompare(b.due || '9'));
  const courses = [...new Map(cache.assignments.map((a) => [a.courseId, a.course.name])).entries()].sort((a, b) => a[1].localeCompare(b[1]));
  return `<section class="card panel"><div class="spread mb" style="flex-wrap:wrap">
    <input class="input" id="fa-q" placeholder="Search people or courses…" value="${esc(ui.q)}" style="max-width:260px">
    <div class="row"><select class="input" id="fa-course" style="width:auto"><option value="">All courses</option>${courses.map(([id, n]) => `<option value="${esc(id)}" ${ui.course === id ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select>
    <select class="input" id="fa-status" style="width:auto">${[['', 'Any status'], ['overdue', 'Overdue'], ['not_started', 'Not started'], ['in_progress', 'In progress'], ['completed', 'Completed']].map(([v, l]) => `<option value="${v}" ${ui.status === v ? 'selected' : ''}>${l}</option>`).join('')}</select></div></div>
  <div class="card inner table-wrap"><table class="table"><thead><tr><th>Employee</th><th>Training</th><th>Assigned</th><th>Due</th><th>Progress</th><th>Score</th><th>Status</th><th></th></tr></thead><tbody>
  ${list.map((a) => `<tr style="${a.overdue ? 'background:#fff4f4' : ''}"><td><div class="row">${avatar(user(a.userId), 'sm')}<div><b>${esc(user(a.userId).name)}</b><div class="muted" style="font-size:12px">${esc(user(a.userId).department || '')}</div></div></div></td>
    <td>${esc(a.course.name)}${a.mandatory === false ? ' <span class="pill" style="font-size:11px">Optional</span>' : ''}${a.selfEnrolled ? ' <span class="pill blue" style="font-size:11px">Self-enrolled</span>' : ''}</td>
    <td>${fmtDate(a.assignedAt || a.createdAt)}</td><td>${a.due ? fmtDate(a.due) : '—'}</td><td style="min-width:120px"><div class="bar"><span style="width:${a.progress || 0}%"></span></div><span class="muted" style="font-size:12px">${a.progress || 0}%</span></td>
    <td>${a.bestScore != null ? `${a.bestScore}%` : '—'}${a.attemptsUsed ? `<div class="muted" style="font-size:12px">${a.attemptsUsed} attempt${a.attemptsUsed > 1 ? 's' : ''}</div>` : ''}</td><td>${statusPill(a)}</td>
    <td><div class="row" style="justify-content:flex-end"><button class="btn sm" data-fa="detail" data-id="${a.id}">Details</button>${a.status !== 'completed' ? `<button class="btn sm" data-fa="edit-assign" data-id="${a.id}" title="Change dates">${icon('calendar')}</button><button class="btn sm danger" data-fa="unassign" data-id="${a.id}" title="Remove">${icon('trash')}</button>` : ''}</div></td></tr>`).join('') || `<tr><td colspan="8">${empty('🎓', 'No assignments match')}</td></tr>`}</tbody></table></div></section>`;
}

// ---------- Library ----------
function libraryView() {
  const q = ui.q.toLowerCase();
  const all = cache.courses;
  const cats = [...new Set(all.map((c) => c.category).filter(Boolean))];
  const list = all.filter((c) => (!ui.cat || (ui.cat === '_company' ? c.custom : c.category === ui.cat)) && (!q || `${c.name} ${c.description}`.toLowerCase().includes(q))).sort((x, y) => (y.custom ? 1 : 0) - (x.custom ? 1 : 0));
  const src = (c) => c.custom ? '<span class="pill blue">Company course</span>' : c.preloaded ? '<span class="pill">FunIntended library</span>' : '<span class="pill">FunIntended</span>';
  return `<section class="card panel"><div class="spread mb" style="flex-wrap:wrap"><input class="input" id="fa-q" placeholder="Search courses…" value="${esc(ui.q)}" style="max-width:300px">
    <span class="muted">${all.filter((c) => !c.hidden).length} of ${all.length} courses available to employees</span></div>
    <div class="ft-filters">${[['', 'All'], ['_company', 'Company courses'], ...cats.map((c) => [c, c])].map(([v, l]) => `<button class="chip ${ui.cat === v ? 'on' : ''}" data-fa="cat" data-v="${esc(v)}">${esc(l)}</button>`).join('')}</div>
    <div class="fi-cols-3">${list.map((c) => `<div class="card inner ft-course-card" style="${c.hidden ? 'opacity:.6' : ''}">${tile(c)}<div class="row wrap" style="gap:6px">${src(c)}${c.compliance ? '<span class="pill orange">Safety</span>' : ''}${c.hidden ? '<span class="pill">Hidden</span>' : ''}</div>
      <h3>${esc(c.name)}</h3><p>${esc(c.description || '')}</p>
      <div class="muted" style="font-size:12.5px">⏱ ${esc(c.length || `${c.minutes || '?'} min`)} · ${c.modules} module${c.modules === 1 ? '' : 's'} · ${c.questions} question${c.questions === 1 ? '' : 's'} · pass ${c.settings.passingScore}% · 🪙 ${c.settings.points.complete}+${c.settings.points.pass}</div>
      <div class="muted" style="font-size:12.5px">${c.usage.assigned ? `${c.usage.assigned} assigned · ${c.usage.completed} completed` : 'Not assigned yet'}</div>
      <div class="foot"><div class="row wrap" style="gap:6px"><button class="btn sm" data-fa="preview" data-id="${esc(c.id)}">Preview</button><button class="btn sm primary" data-fa="assign" data-id="${esc(c.id)}">Assign</button>
      <button class="btn sm" data-fa="course-settings" data-id="${esc(c.id)}" title="Points, passing score, attempts">${icon('gear')}</button>
      ${c.custom ? `<a class="btn sm" href="#/training/build/${esc(c.id)}" title="Edit">${icon('edit')}</a>${ctx.isAdmin() ? `<button class="btn sm danger" data-fa="del-course" data-id="${esc(c.id)}" title="Delete">${icon('trash')}</button>` : ''}` : canBuild() ? `<button class="btn sm" data-fa="copy" data-id="${esc(c.id)}" title="Make a company copy you can edit">Customize</button>` : ''}</div></div></div>`).join('') || `<div>${empty('🔎', 'No courses match')}</div>`}</div></section>`;
}

// ---------- Series ----------
function seriesView() {
  const progs = cache.overview.programs || [];
  const name = (id) => cache.courses.find((c) => c.id === id)?.name || id;
  return `<section class="card panel"><div class="spread mb"><p class="ink2">Group courses into a series (for example “New Hire Onboarding”). Employees earn bonus points when they finish every course in it.</p><button class="btn primary sm" data-fa="new-series">${icon('plus')} New series</button></div>
  ${progs.length ? `<div class="fi-cols-2">${progs.map((p) => `<div class="card inner"><div class="spread"><h3>${esc(p.name)}</h3><span class="pill green">+${fmt(p.bonusPoints)} bonus</span></div><p class="muted mt" style="font-size:14px">${esc(p.description || '')}</p>
    <ol class="mt" style="padding-left:20px">${p.courseIds.map((id) => `<li>${esc(name(id))}</li>`).join('')}</ol><div class="muted" style="font-size:13px">${(p.completedBy || []).length} people finished the series</div>
    <div class="row mt"><button class="btn sm primary" data-fa="assign-series" data-id="${p.id}">Assign series</button><button class="btn sm" data-fa="edit-series" data-id="${p.id}">${icon('edit')}</button><button class="btn sm danger" data-fa="del-series" data-id="${p.id}">${icon('trash')}</button></div></div>`).join('')}</div>` : empty('🧩', 'No training series yet')}</section>`;
}

// ---------- People ----------
async function peopleView(id) {
  const list = people().filter((u) => u.role !== 'client_admin' || u.id === id);
  const pick = `<div class="spread mb"><select class="input" id="fa-person" style="max-width:340px"><option value="">Choose a person…</option>${list.map((u) => `<option value="${u.id}" ${u.id === id ? 'selected' : ''}>${esc(u.name)}${u.department ? ` · ${esc(u.department)}` : ''}</option>`).join('')}</select></div>`;
  if (!id) {
    const by = new Map();
    for (const a of (cache.assignments ||= await capi('/train/admin/assignments'))) { const r = by.get(a.userId) || { total: 0, done: 0, overdue: 0 }; r.total++; if (a.status === 'completed') r.done++; if (a.overdue) r.overdue++; by.set(a.userId, r); }
    return `<section class="card panel">${pick}<div class="card inner table-wrap"><table class="table"><thead><tr><th>Person</th><th>Department</th><th>Assigned</th><th>Completed</th><th>Overdue</th><th></th></tr></thead><tbody>${list.map((u) => { const r = by.get(u.id) || { total: 0, done: 0, overdue: 0 }; return `<tr><td><div class="row">${avatar(u, 'sm')}<b>${esc(u.name)}</b></div></td><td>${esc(u.department || '')}</td><td>${r.total}</td><td>${r.done}</td><td>${r.overdue ? `<span class="pill red">${r.overdue}</span>` : 0}</td><td><a class="btn sm" href="#/training/people/${u.id}">History</a></td></tr>`; }).join('')}</tbody></table></div></section>`;
  }
  const h = await capi(`/train/admin/people/${id}`);
  const t = h.report;
  return `<section class="card panel">${pick}<div class="row mb">${avatar(h.user, 'lg')}<div><h2>${esc(h.user.name)}</h2><p class="muted">${esc([h.user.title, h.user.department, h.user.location].filter(Boolean).join(' · '))}</p></div></div>
    <div class="fi-cols-4 mb">${stat('Completed', `${t.completed}/${t.assigned}`, `${t.completionPct}%`)}${stat('Overdue', t.overdue)}${stat('Average score', pct(t.avgScore))}${stat('Time learning', `${t.hours} h`, `🔥 ${h.streak.current}-day streak`)}</div>
    ${h.badges.length ? `<div class="row wrap mb" style="gap:8px">${h.badges.map((b) => `<span class="pill">${esc(b.emoji)} ${esc(b.name)}</span>`).join('')}</div>` : ''}
    <div class="card inner table-wrap"><table class="table"><thead><tr><th>Training</th><th>Assigned</th><th>Due</th><th>Status</th><th>Best score</th><th>Attempts</th><th>Time</th><th>Completed</th><th></th></tr></thead><tbody>
    ${h.assignments.map((a) => `<tr><td><b>${esc(a.course.name)}</b></td><td>${fmtDate(a.assignedAt || a.createdAt)}</td><td>${a.due ? fmtDate(a.due) : '—'}</td><td>${statusPill(a)}</td><td>${a.bestScore != null ? `${a.bestScore}%` : '—'}</td><td>${a.attemptsUsed}</td><td>${fmtMinutes(a.timeSpent)}</td><td>${a.completedAt ? fmtDate(a.completedAt) : '—'}</td><td><button class="btn sm" data-fa="detail" data-id="${a.id}">Details</button></td></tr>`).join('') || `<tr><td colspan="9">${empty('📘', 'No training yet')}</td></tr>`}</tbody></table></div></section>`;
}

// ---------- Settings ----------
function settingsView() {
  const s = cache.overview.settings;
  return `<section class="card panel"><form id="fa-settings" style="max-width:640px">
    <h2 class="mb">Fun Train defaults</h2><p class="ink2 mb">These apply to every course unless you change a course’s own settings (the ⚙ button in the Course Library).</p>
    <div class="form-grid">${field('Passing score (%)', input('passingScore', s.passingScore, 'type="number" min="0" max="100"'))}${field('Attempts allowed', input('maxAttempts', s.maxAttempts, 'type="number" min="0"'), '0 = unlimited')}</div>
    <label class="toggle"><input type="checkbox" name="randomize" ${s.randomize !== false ? 'checked' : ''}><span>Shuffle answer order for each employee</span></label>
    <label class="toggle"><input type="checkbox" name="announce" ${ctx.D.client.train?.announce !== false ? 'checked' : ''}><span>Post completions to the Fun Rewards feed</span></label>
    <h3 class="mt2 mb">Fun Rewards points</h3><p class="muted mb" style="font-size:13px">Paid from the company points bank when someone finishes a course.${cache.overview.bankBalance != null ? ` Bank balance: <b>${fmt(cache.overview.bankBalance)}</b>.` : ''}</p>
    <div class="form-grid">${field('Completing an assigned course', input('p_complete', s.points.complete, 'type="number" min="0"'))}${field('Bonus for passing the assessment', input('p_pass', s.points.pass, 'type="number" min="0"'))}</div>
    <div class="form-grid">${field('Bonus for a perfect score', input('p_perfect', s.points.perfect, 'type="number" min="0"'))}${field('Completing an optional course', input('p_optional', s.points.optional, 'type="number" min="0"'))}</div>
    <h3 class="mt2 mb">Training badges</h3><div class="ft-badges mb">${cache.overview.badges.map((b) => `<div class="ft-badge"><div class="e">${esc(b.emoji)}</div><b>${esc(b.name)}</b><small>${esc(b.hint)}</small></div>`).join('')}</div>
    <button class="btn primary" type="submit">Save defaults</button></form></section>`;
}

// ---------- Builder ----------
async function renderBuilder(el, id) {
  let course = blankCourse();
  if (id && id !== 'new') course = await capi(`/train/courses/${id}?full=1`);
  cache.courses ||= await capi('/train/admin/courses');
  mountBuilder(el, { course, heading: id === 'new' ? 'Create a course' : `Edit: ${course.name}`, categories: [...new Set(cache.courses.map((c) => c.category).filter(Boolean))],
    onCancel: () => { location.hash = '#/training/library'; },
    onSave: async (c) => {
      if (id === 'new') await capi('/train/admin/courses', { method: 'POST', body: c });
      else await capi(`/train/admin/courses/${id}`, { method: 'PUT', body: c });
      toast('Course saved'); invalidate(); location.hash = '#/training/library';
    } });
}

// ---------- modals ----------
function assignModal({ courseId = '', programId = '' } = {}) {
  const o = cache.overview;
  const courseOpts = async () => (cache.courses ||= await capi('/train/admin/courses')).filter((c) => !c.hidden);
  courseOpts().then((courses) => {
    const box = (name, vals) => vals.length ? `<div class="fi-cols-3">${vals.map((v) => `<label class="toggle"><input type="checkbox" name="${name}[]" value="${esc(v)}"><span>${esc(v)}</span></label>`).join('')}</div>` : '<p class="muted">None set on employee profiles.</p>';
    const what = programId ? `<input type="hidden" name="programId" value="${esc(programId)}"><p class="mb">Series: <b>${esc((o.programs || []).find((p) => p.id === programId)?.name)}</b></p>`
      : field('Training', select('courseId', courses.map((c) => [c.id, `${c.name}${c.custom ? ' (company)' : ''}`]), courseId));
    modal({ title: 'Assign training', wide: true, submitLabel: 'Assign',
      body: `${what}<div class="form-grid">${field('Start date (optional)', input('startDate', '', 'type="date"'), 'Hidden from employees until then')}${field('Due date', input('due', plus(14), 'type="date"'))}</div>
        <label class="toggle"><input type="checkbox" name="mandatory" checked><span>Mandatory</span></label>
        <label class="toggle"><input type="checkbox" name="again"><span>Also assign to people who already completed it (yearly refresher)</span></label>
        <div class="divider"></div><label class="toggle"><input type="checkbox" name="everyone"><span><b>Everyone</b> (all active employees and managers)</span></label>
        <details class="mt" open><summary style="font-weight:700;cursor:pointer">By department</summary><div class="mt">${box('departments', o.departments)}</div></details>
        <details class="mt"><summary style="font-weight:700;cursor:pointer">By position</summary><div class="mt">${box('titles', o.titles)}</div></details>
        ${o.locations.length ? `<details class="mt"><summary style="font-weight:700;cursor:pointer">By location</summary><div class="mt">${box('locations', o.locations)}</div></details>` : ''}
        <details class="mt" open><summary style="font-weight:700;cursor:pointer">Individual people</summary><div class="fi-cols-3 mt">${people().map((u) => `<label class="toggle"><input type="checkbox" name="userIds[]" value="${u.id}"><span>${esc(u.name)}</span></label>`).join('')}</div></details>`,
      onSubmit: async (v) => {
        if (!v.everyone && !v.userIds?.length && !v.departments?.length && !v.titles?.length && !v.locations?.length) { toast('Choose who should take it', true); return false; }
        const r = await capi('/train/admin/assign', { method: 'POST', body: v });
        toast(`Assigned to ${r.created} ${r.created === 1 ? 'person' : 'people'}${r.skipped ? ` (${r.skipped} already had it)` : ''}`);
        invalidate(); ctx.refresh();
      } });
  }).catch((e) => toast(e.message, true));
}

async function previewModal(id) {
  const c = await capi(`/train/courses/${id}?full=1`);
  const qa = (q, n) => `<div class="ft-q"><div class="qt">${n}. ${esc(q.q)} <span class="pill" style="font-size:11px">${QTYPE_LABEL[q.type || 'mc']}</span></div>${(q.type === 'tf' ? ['True', 'False'] : q.options).map((o, i) => `<div style="padding:4px 0">${(q.type === 'multi' ? (q.answer || []).includes(i) : q.type === 'order' ? false : Number(q.answer) === i) ? '✅' : q.type === 'order' ? `${i + 1}.` : '▫️'} ${esc(o)}</div>`).join('')}${q.explain ? `<div class="fb">${esc(q.explain)}</div>` : ''}</div>`;
  modal({ title: `Preview: ${esc(c.name)}`, wide: true, hideSubmit: true, cancelLabel: 'Close',
    body: `<div class="ft-slide" style="min-height:0">${introHtml(c)}</div>
      ${c.modules.map((m, i) => `<div class="divider"></div><div class="kicker" style="color:var(--orange);font-weight:800;font-size:13px">MODULE ${i + 1}</div>${m.slides.map((s) => `<div class="ft-slide" style="min-height:0">${slideHtml(s)}</div>`).join('')}${(m.check || []).length ? `<h3 class="mt">Knowledge check</h3>${m.check.map((q, n) => qa(q, n + 1)).join('')}` : ''}`).join('')}
      ${c.exercises.length ? `<div class="divider"></div><h3>Practical exercises</h3>${c.exercises.map((x) => `<div class="ft-q"><div class="qt">📝 ${esc(x.title)}</div><p class="ink2">${esc(x.prompt)}</p></div>`).join('')}` : ''}
      ${c.quiz.questions.length ? `<div class="divider"></div><h3>Final assessment</h3><p class="muted mb">Pass with ${c.settings.passingScore}% · ${c.settings.maxAttempts || 'Unlimited'} attempts</p>${c.quiz.questions.map((q, n) => qa(q, n + 1)).join('')}` : ''}` });
}

function courseSettingsModal(id) {
  const c = cache.courses.find((x) => x.id === id);
  const o = c.override || {}; const s = c.settings;
  modal({ title: `Settings: ${esc(c.name)}`, submitLabel: 'Save',
    body: `<p class="muted mb" style="font-size:13px">Leave a box empty to use your company default (shown as the placeholder).</p>
      <div class="form-grid">${field('Passing score (%)', input('passingScore', o.passingScore ?? '', `type="number" min="0" max="100" placeholder="${s.passingScore}"`))}${field('Attempts (0 = unlimited)', input('maxAttempts', o.maxAttempts ?? '', `type="number" min="0" placeholder="${s.maxAttempts}"`))}</div>
      <div class="form-grid">${field('Points for completing', input('p_complete', o.points?.complete ?? '', `type="number" min="0" placeholder="${s.points.complete}"`))}${field('Bonus for passing', input('p_pass', o.points?.pass ?? '', `type="number" min="0" placeholder="${s.points.pass}"`))}</div>
      <div class="form-grid">${field('Bonus for a perfect score', input('p_perfect', o.points?.perfect ?? '', `type="number" min="0" placeholder="${s.points.perfect}"`))}${field('Points when optional', input('p_optional', o.points?.optional ?? '', `type="number" min="0" placeholder="${s.points.optional}"`))}</div>
      ${ctx.isAdmin() ? `<label class="toggle"><input type="checkbox" name="available" ${c.hidden ? '' : 'checked'}><span>Available to employees in the library</span></label>` : ''}`,
    onSubmit: async (v) => {
      const body = { passingScore: v.passingScore, maxAttempts: v.maxAttempts, points: { complete: v.p_complete, pass: v.p_pass, perfect: v.p_perfect, optional: v.p_optional } };
      if (ctx.isAdmin()) body.hidden = !v.available;
      await capi(`/train/admin/course-settings/${id}`, { method: 'PUT', body });
      toast('Saved'); invalidate(); render();
    } });
}

async function detailModal(id) {
  const d = await capi(`/train/admin/assignments/${id}`);
  const a = d.assignment;
  modal({ title: `${esc(d.user?.name || '')} · ${esc(a.course.name)}`, wide: true, hideSubmit: true, cancelLabel: 'Close',
    body: `<div class="row wrap mb" style="gap:8px">${statusPill(a)}<span class="pill">Progress ${a.progress || 0}%</span><span class="pill">Best score ${a.bestScore != null ? `${a.bestScore}%` : '—'}</span><span class="pill">${fmtMinutes(a.timeSpent)} spent</span>${a.pointsAwarded ? `<span class="pill green">+${a.pointsAwarded} points</span>` : ''}</div>
      <p class="muted">Assigned ${fmtDate(a.assignedAt || a.createdAt)}${a.due ? ` · due ${fmtDate(a.due)}` : ''}${a.completedAt ? ` · completed ${fmtDate(a.completedAt)}` : ''} · attempts ${a.attemptsUsed}/${a.maxAttempts || '∞'}</p>
      <h3 class="mt2 mb">Assessment attempts</h3>${d.attempts.length ? d.attempts.map((t, i) => `<div class="ft-q ${t.passed ? 'right' : 'wrong'}"><div class="spread"><b>Attempt ${i + 1}${t.practice ? (t.reset ? ' (reset)' : ' (practice)') : ''} · ${fmtDate(t.at)}</b><span class="pill ${t.passed ? 'green' : 'red'}">${t.score}%</span></div>${t.missedQuestions.length ? `<div class="mt" style="font-size:14px"><b>Missed:</b><ul style="margin:6px 0;padding-left:20px">${t.missedQuestions.map((m) => `<li>${esc(m.q)} <span class="muted">(right answer: ${esc(m.correct)})</span></li>`).join('')}</ul></div>` : '<div class="mt muted">No questions missed</div>'}</div>`).join('') : '<p class="muted">No attempts yet.</p>'}
      ${d.responses.length ? `<h3 class="mt2 mb">Exercise responses</h3>${d.responses.map((r) => `<div class="ft-q"><div class="qt">${esc(r.title)}</div><p class="muted" style="font-size:13px">${esc(r.prompt)}</p><p class="mt">${r.response ? esc(r.response) : '<span class="muted">No response</span>'}</p></div>`).join('')}` : ''}
      ${a.status !== 'completed' && a.attemptsUsed ? `<div class="mt2"><button type="button" class="btn" data-fa="reset" data-id="${a.id}">↺ Reset attempts</button></div>` : ''}` });
}

function seriesModal(p = {}) {
  const courses = cache.courses.filter((c) => !c.hidden);
  modal({ title: p.id ? 'Edit series' : 'New training series', wide: true,
    body: field('Name', input('name', p.name || '', 'required placeholder="e.g. New Hire Onboarding"')) + field('Description', textarea('description', p.description || '')) + field('Bonus points for finishing the series', input('bonusPoints', p.bonusPoints ?? 100, 'type="number" min="0"'))
      + `<label style="font-weight:700;color:var(--ink-2)">Courses (in order)</label><div class="fi-cols-2 mt">${courses.map((c) => `<label class="toggle"><input type="checkbox" name="courseIds[]" value="${esc(c.id)}" ${(p.courseIds || []).includes(c.id) ? 'checked' : ''}><span>${esc(c.name)}</span></label>`).join('')}</div>`,
    onSubmit: async (v) => {
      await capi(`/train/admin/programs${p.id ? `/${p.id}` : ''}`, { method: p.id ? 'PUT' : 'POST', body: v });
      toast('Saved'); invalidate(); render();
    } });
}

// ---------- events ----------
let bound = false;
export function bindTrainingAdmin() {
  if (bound) return; bound = true;
  document.addEventListener('click', async (e) => {
    const el = e.target.closest('[data-fa]');
    if (!el) return;
    const { fa, id } = el.dataset;
    try {
      if (fa === 'assign') return assignModal({ courseId: id });
      if (fa === 'assign-series') return assignModal({ programId: id });
      if (fa === 'cat') { ui.cat = el.dataset.v; return render(); }
      if (fa === 'preview') return await previewModal(id);
      if (fa === 'course-settings') return courseSettingsModal(id);
      if (fa === 'detail') return await detailModal(id);
      if (fa === 'copy') { const c = await capi(`/train/admin/courses/${id}/copy`, { method: 'POST', body: {} }); toast('Company copy made. Edit it to add your own policies and videos.'); invalidate(); location.hash = `#/training/build/${c.id}`; return; }
      if (fa === 'del-course') { if (!confirmInline(el)) return; await capi(`/train/admin/courses/${id}`, { method: 'DELETE' }); toast('Course removed (completion records are kept)'); invalidate(); return render(); }
      if (fa === 'unassign') { if (!confirmInline(el)) return; await capi(`/train/admin/assignments/${id}`, { method: 'DELETE' }); toast('Removed'); invalidate(); return render(); }
      if (fa === 'reset') { await capi(`/train/admin/assignments/${id}`, { method: 'PATCH', body: { resetAttempts: true } }); toast('Attempts reset'); el.closest('.fi-modal-bg')?.remove(); invalidate(); return render(); }
      if (fa === 'edit-assign') {
        const a = cache.assignments.find((x) => x.id === id);
        return modal({ title: 'Change dates', body: `<div class="form-grid">${field('Start date', input('startDate', a.startDate || '', 'type="date"'))}${field('Due date', input('due', a.due || '', 'type="date"'))}</div><label class="toggle"><input type="checkbox" name="mandatory" ${a.mandatory !== false ? 'checked' : ''}><span>Mandatory</span></label>`,
          onSubmit: async (v) => { await capi(`/train/admin/assignments/${id}`, { method: 'PATCH', body: v }); toast('Saved'); invalidate(); render(); } });
      }
      if (fa === 'remind') {
        await capi(`/train/admin/remind/${id}`, { method: 'POST', body: {} }); toast('Reminder sent'); return;
      }
      if (fa === 'export') {
        const s = getSession();
        const res = await fetch(`${CFG.apiBase.replace(/\/$/, '')}/c/${CFG.clientId}/train/admin/export`, { headers: { authorization: `Bearer ${s.token}` } });
        if (!res.ok) throw new Error('Export failed');
        const a = document.createElement('a'); a.href = URL.createObjectURL(await res.blob()); a.download = `fun-train-report-${today()}.csv`; a.click();
        return;
      }
      if (fa === 'new-series') return seriesModal();
      if (fa === 'edit-series') return seriesModal(cache.overview.programs.find((p) => p.id === id));
      if (fa === 'del-series') { if (!confirmInline(el)) return; await capi(`/train/admin/programs/${id}`, { method: 'DELETE' }); toast('Removed'); invalidate(); return render(); }
    } catch (err) { toast(err.message, true); }
  });
  document.addEventListener('input', (e) => {
    if (e.target.id !== 'fa-q') return;
    ui.q = e.target.value; clearTimeout(bindTrainingAdmin.t);
    bindTrainingAdmin.t = setTimeout(() => render().then(() => { const s = document.getElementById('fa-q'); if (s) { s.focus(); s.setSelectionRange(s.value.length, s.value.length); } }), 250);
  });
  document.addEventListener('change', (e) => {
    if (e.target.id === 'fa-course') { ui.course = e.target.value; render(); }
    if (e.target.id === 'fa-status') { ui.status = e.target.value; render(); }
    if (e.target.id === 'fa-person') location.hash = `#/training/people/${e.target.value}`;
  });
  document.addEventListener('submit', async (e) => {
    if (e.target.id !== 'fa-settings') return;
    e.preventDefault();
    const f = new FormData(e.target);
    try {
      await capi('/train/admin/settings', { method: 'PUT', body: { passingScore: f.get('passingScore'), maxAttempts: f.get('maxAttempts'), randomize: f.get('randomize') === 'on', announce: f.get('announce') === 'on',
        points: { complete: f.get('p_complete'), pass: f.get('p_pass'), perfect: f.get('p_perfect'), optional: f.get('p_optional') } } });
      toast('Fun Train defaults saved'); invalidate(); ctx.refresh();
    } catch (err) { toast(err.message, true); }
  });
}
// Two-click confirm without a browser dialog.
function confirmInline(el) {
  if (el.dataset.armed) return true;
  el.dataset.armed = '1'; const old = el.innerHTML; el.innerHTML = 'Sure?';
  setTimeout(() => { if (el.isConnected) { delete el.dataset.armed; el.innerHTML = old; } }, 3000);
  return false;
}
