// The Fun Train (employee side): My Trainings, Training Library, My Accomplishments, the course player,
// knowledge checks, the final assessment and certificates. app.js hands over everything under #/train.
//
// Focus for the employee: what do I need to do, how am I doing, and what have I earned.
import { capi, esc, fmt, fmtDate, icon, tile, empty, toast, firstName } from './shared/fi.js';
import { trainStyles, slideHtml, introHtml, questionHtml, feedbackHtml, readAnswer, fmtMinutes } from './shared/train-view.js';

let ctx = null; // { me, site, hero, recognizeBtn, reloadApp }
let mine = null, mineAt = 0; // GET /train/me, cached briefly
let lib = null; // GET /train/courses
let player = null; // { a, course, idx, shownAt, result }
let filters = { cat: '', q: '', show: 'all' };
const todayStr = () => new Date().toISOString().slice(0, 10);
const soonStr = () => new Date(Date.now() + 7 * 864e5).toISOString().slice(0, 10);

const target = () => document.getElementById('ft-root');
const go = (h) => { if (location.hash === h) render(); else location.hash = h; };

// app.js calls this from its router and wraps the result in the site layout.
export function trainPage(sub, id, c) {
  ctx = c;
  trainStyles();
  route = { sub: sub || '', id: id || '' };
  queueMicrotask(render);
  return `<div id="ft-root"><div class="card">${empty('🚂', 'All aboard… loading your trainings')}</div></div>`;
}
let route = { sub: '', id: '' };

async function loadMine(force = false) {
  if (!force && mine && Date.now() - mineAt < 20000) return mine;
  mine = await capi('/train/me'); mineAt = Date.now();
  return mine;
}
async function loadLib() { if (!lib) lib = await capi('/train/courses'); return lib; }
const invalidate = () => { mine = null; };

async function render() {
  const el = target();
  if (!el) return;
  try {
    const { sub, id } = route;
    if (sub === 'course' && id) return await renderPlayer(el, id);
    player = null;
    if (sub === 'certificate' && id) return await renderCertificate(el, id);
    await loadMine();
    if (sub === 'library') { await loadLib(); el.innerHTML = libraryView(); return; }
    if (sub === 'accomplishments') { el.innerHTML = accomplishmentsView(); return; }
    el.innerHTML = dashboardView();
  } catch (e) { el.innerHTML = `<div class="card">${empty('⚠️', e.message)}</div>`; }
}

// ---------- shared bits ----------
function statusPill(a) {
  if (a.status === 'completed') return '<span class="pill green">Completed</span>';
  if (a.upcoming) return `<span class="pill">Opens ${fmtDate(a.startDate)}</span>`;
  if (a.overdue) return '<span class="pill red">Overdue</span>';
  if (a.due === todayStr()) return '<span class="pill orange">Due today</span>';
  if (a.due && a.due <= soonStr()) return '<span class="pill yellow">Due soon</span>';
  if (a.status === 'in_progress') return '<span class="pill blue">In progress</span>';
  return '<span class="pill">Not started</span>';
}
const actionBtn = (a, cls = 'sm') => a.upcoming ? `<button class="btn ${cls}" disabled>Opens ${fmtDate(a.startDate)}</button>`
  : a.status === 'completed' ? `<a class="btn ${cls}" href="#/train/course/${a.id}">Review</a>`
  : `<a class="btn ${cls} ${a.status === 'in_progress' || a.overdue ? 'primary' : 'navy'}" href="#/train/course/${a.id}">${a.status === 'in_progress' ? 'Continue' : 'Start'} ${icon('chevron')}</a>`;
const estTime = (c) => c.length || (c.minutes ? `${c.minutes} min` : '');
const statCard = (emoji, bg, n, label, extra = '') => `<div class="card ft-stat ${extra}"><div class="ic" style="background:${bg}">${emoji}</div><div><div class="n">${n}</div><div class="l">${esc(label)}</div></div></div>`;
const bar = (pct) => `<div class="bar"><span style="width:${pct}%"></span></div>`;

function headline(s) {
  return `<div class="ft-head-stats">
    ${statCard('✅', '#dcf5e6', s.completed, 'Completed')}
    ${statCard('⏳', '#dfe6ff', s.inProgress, 'In progress')}
    ${statCard('📅', '#fde9a8', s.dueSoon, 'Due in the next 7 days')}
    ${statCard('⚠️', '#ffe0e0', s.overdue, 'Overdue', s.overdue ? 'red' : '')}
  </div>`;
}

// ---------- My Trainings ----------
function dashboardView() {
  const pg = ctx.site.pages?.train || {};
  const m = mine;
  const open = m.assignments.filter((a) => a.status !== 'completed').sort((a, b) => (a.upcoming - b.upcoming) || (b.overdue - a.overdue) || (a.due || '9999').localeCompare(b.due || '9999'));
  const inProg = open.filter((a) => a.status === 'in_progress');
  const done = m.assignments.filter((a) => a.status === 'completed').sort((a, b) => (b.completedAt || '').localeCompare(a.completedAt || ''));
  const s = m.stats;
  const msg = s.overdue ? `You have <b>${s.overdue}</b> overdue training${s.overdue > 1 ? 's' : ''}. Let’s get ${s.overdue > 1 ? 'them' : 'it'} done!`
    : open.length ? `You have <b>${open.length}</b> training${open.length > 1 ? 's' : ''} to finish.${s.dueSoon ? ` ${s.dueSoon} due this week.` : ''}`
    : 'You’re all caught up. Browse the library to keep learning!';
  const table = open.length ? `<div class="table-wrap"><table class="table ft-table"><thead><tr><th>Training</th><th>Assigned</th><th>Due</th><th>Est. time</th><th>Progress</th><th>Status</th><th></th></tr></thead><tbody>
    ${open.map((a) => `<tr class="${a.overdue ? 'overdue' : ''}"><td><div class="row" style="align-items:flex-start">${tile(a.course, 'sq')}<div><b>${esc(a.course.name)}</b>${a.mandatory === false ? ' <span class="pill" style="font-size:11px">Optional</span>' : ''}<div class="desc">${esc(a.course.description || '')}</div></div></div></td>
      <td>${fmtDate(a.assignedAt || a.createdAt) || '—'}</td><td>${a.due ? `<b style="${a.overdue ? 'color:var(--red)' : ''}">${fmtDate(a.due)}</b>` : '—'}</td><td>${esc(estTime(a.course))}</td>
      <td class="prog">${bar(a.progress || 0)}<b>${a.progress || 0}%</b></td><td>${statusPill(a)}</td><td>${actionBtn(a)}</td></tr>`).join('')}</tbody></table></div>`
    : empty('🎉', 'No assigned trainings right now. Nice work!');
  const main = `
    <section class="card panel"><div class="card-head"><h2>My Assigned Trainings</h2><a class="linkbtn" href="#/train/library">Browse library</a></div>${table}</section>
    ${inProg.length ? `<section class="card panel"><h2 class="mb">Training In Progress</h2><div class="fi-cols-2">${inProg.map((a) => `<div class="card inner"><div class="row">${tile(a.course, 'sq')}<b class="grow">${esc(a.course.name)}</b>${statusPill(a)}</div><div class="spread mt"><div class="grow">${bar(a.progress)}</div><b>${a.progress}%</b></div><div class="spread mt"><span class="muted" style="font-size:13px">${a.lastActivityAt ? `Last worked on ${fmtDate(a.lastActivityAt)}` : ''}</span>${actionBtn(a)}</div></div>`).join('')}</div></section>` : ''}
    <section class="card panel"><div class="card-head"><h2>Completed</h2>${done.length ? `<span class="pill green">${done.length}</span>` : ''}</div>${done.length ? `<div class="table-wrap"><table class="table ft-table"><thead><tr><th>Training</th><th>Completed</th><th>Score</th><th>Points</th><th></th></tr></thead><tbody>
      ${done.map((a) => `<tr><td><div class="row">${tile(a.course, 'sq')}<b>${esc(a.course.name)}</b></div></td><td>${fmtDate(a.completedAt)}</td><td>${a.bestScore != null ? `${a.bestScore}%` : '—'}</td><td>${a.pointsAwarded ? `+${fmt(a.pointsAwarded)}` : '—'}</td>
      <td><div class="row" style="justify-content:flex-end">${a.certificateId ? `<a class="btn sm" href="#/train/certificate/${a.certificateId}">🎓 Certificate</a>` : ''}<a class="btn sm" href="#/train/course/${a.id}">Review / retake</a></div></td></tr>`).join('')}</tbody></table></div>` : empty('📘', 'Nothing completed yet. Your first course is waiting!')}</section>`;
  const side = `<div class="fi-stack">${accomplishmentsCard()}
    <div class="card"><h3>Upskill Your Career!</h3><p class="ink2 mt">${esc(pg.promo || 'Check the Training Library for new skills to learn.')}</p><div class="center" style="font-size:64px">🦉</div><a class="btn primary block" href="#/train/library">Browse Trainings ${icon('chevron')}</a></div>
    ${m.programs?.length ? `<div class="card"><h3>Training Series</h3>${m.programs.map((p) => `<div class="mt"><div class="spread"><b>${esc(p.name)}</b><span class="muted">${p.done}/${p.courseIds.length}</span></div>${bar(Math.round((p.done / p.courseIds.length) * 100))}${p.bonusPoints ? `<div class="muted" style="font-size:12.5px;margin-top:4px">+${fmt(p.bonusPoints)} bonus points when you finish the series</div>` : ''}</div>`).join('')}</div>` : ''}
  </div>`;
  return `${ctx.hero({ title: esc(pg.title || 'Welcome Aboard!').replace('{firstName}', esc(firstName(ctx.me.name))), subtitle: msg, action: ctx.recognizeBtn(pg.cta) })}${headline(s)}<div class="fi-grid"><div class="fi-stack">${main}</div>${side}</div>`;
}

function accomplishmentsCard() {
  const m = mine;
  return `<div class="card"><div class="card-head"><h3>My Accomplishments</h3><a class="linkbtn" href="#/train/accomplishments">See all</a></div>
    <div class="fi-cols-2" style="gap:10px">
      <div class="card inner center"><div style="font-size:26px">🎓</div><b style="font-size:22px">${m.certificates.length}</b><div class="muted" style="font-size:12px">Certificates</div></div>
      <div class="card inner center"><div style="font-size:26px">🏅</div><b style="font-size:22px">${m.badges.length}</b><div class="muted" style="font-size:12px">Badges</div></div>
      <div class="card inner center"><div style="font-size:26px">🔥</div><b style="font-size:22px">${m.streak.current}</b><div class="muted" style="font-size:12px">Day streak</div></div>
      <div class="card inner center"><div style="font-size:26px">⏱️</div><b style="font-size:22px">${m.stats.hours}</b><div class="muted" style="font-size:12px">Hours learning</div></div>
    </div>
    ${m.badges.length ? `<div class="row wrap mt" style="gap:6px">${m.badges.slice(-6).map((b) => `<span title="${esc(b.name)}" style="font-size:26px">${esc(b.emoji)}</span>`).join('')}</div>` : ''}
    ${m.stats.points ? `<p class="mt ink2" style="font-size:14px">🪙 <b>${fmt(m.stats.points)}</b> Fun Rewards points earned from training</p>` : ''}</div>`;
}

// ---------- Training Library ----------
function libraryView() {
  const pg = ctx.site.pages?.train || {};
  const byCourse = new Map(mine.assignments.map((a) => [a.course.id, a]));
  const q = filters.q.toLowerCase();
  const list = lib.courses.filter((c) => (!filters.cat || c.category === filters.cat) && (!q || `${c.name} ${c.description} ${c.category}`.toLowerCase().includes(q))
    && (filters.show === 'all' || (filters.show === 'mine' ? byCourse.has(c.id) : !byCourse.has(c.id))));
  const chips = [['', 'All'], ...lib.categories.map((c) => [c, c])];
  return `${ctx.hero({ title: 'Training Library', subtitle: `${lib.courses.length} courses to help you learn, grow and advance. Pick one and enroll yourself.` })}
  <section class="card panel">
    <div class="spread mb" style="flex-wrap:wrap"><input class="input" id="ft-search" placeholder="Search trainings…" value="${esc(filters.q)}" style="max-width:320px">
      <select class="input" id="ft-show" style="width:auto">${[['all', 'All courses'], ['new', 'Not started by me'], ['mine', 'My courses']].map(([v, l]) => `<option value="${v}" ${filters.show === v ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
    <div class="ft-filters">${chips.map(([v, l]) => `<button class="chip ${filters.cat === v ? 'on' : ''}" data-ft="cat" data-v="${esc(v)}">${esc(l)}</button>`).join('')}</div>
    <div class="fi-cols-3">${list.map((c) => { const a = byCourse.get(c.id); return `<div class="card inner ft-course-card">${tile(c)}<span class="muted" style="font-size:12px;font-weight:800;text-transform:uppercase;letter-spacing:.5px">${esc(c.category || 'General')}${c.compliance ? ' · Safety' : ''}${c.custom ? ' · Company' : ''}</span>
      <h3>${esc(c.name)}</h3><p>${esc(c.description || '')}</p>
      <div class="foot"><span class="pill">⏱ ${esc(estTime(c) || '—')}${c.questions ? ` · ${c.questions} Qs` : ''}</span>${a ? `${statusPill(a)} ${actionBtn(a)}` : `<button class="btn sm primary" data-ft="enroll" data-id="${esc(c.id)}">Enroll ${icon('chevron')}</button>`}</div></div>`; }).join('') || `<div>${empty('🔎', 'No trainings match')}</div>`}</div>
  </section>`;
}

// ---------- My Accomplishments ----------
function accomplishmentsView() {
  const m = mine;
  const have = new Set(m.badges.map((b) => b.badgeId));
  return `${ctx.hero({ title: 'My Accomplishments', subtitle: 'Certificates, badges, streaks and hours from The Fun Train.' })}
  <div class="ft-head-stats">${statCard('🎓', '#dfe6ff', m.certificates.length, 'Certificates')}${statCard('🏅', '#fde9a8', m.badges.length, 'Badges earned')}${statCard('🔥', '#ffe4cc', m.streak.current, `Day streak (${m.streak.days} learning days)`)}${statCard('⏱️', '#dcf5e6', m.stats.hours, 'Hours of learning')}</div>
  <div class="fi-stack">
    <section class="card panel"><h2 class="mb">Badges</h2><div class="ft-badges">${m.allBadges.map((b) => { const got = m.badges.find((x) => x.badgeId === b.id); return `<div class="ft-badge ${got ? '' : 'locked'}" title="${esc(b.hint || '')}"><div class="e">${esc(b.emoji)}</div><b>${esc(b.name)}</b><small>${got ? `Earned ${fmtDate(got.at)}` : esc(b.hint || '')}</small></div>`; }).join('')}
      ${m.badges.filter((b) => !m.allBadges.some((x) => x.id === b.badgeId)).map((b) => `<div class="ft-badge"><div class="e">${esc(b.emoji || '🏅')}</div><b>${esc(b.name || 'Badge')}</b><small>Earned ${fmtDate(b.at)}</small></div>`).join('')}</div>
      <p class="muted mt" style="font-size:13px">${have.size} of ${m.allBadges.length} training badges earned. Badges also show in your Trophy Case.</p></section>
    <section class="card panel"><h2 class="mb">Certificates</h2>${m.certificates.length ? `<div class="fi-cols-2">${m.certificates.map((c) => `<a class="card inner row ft-link" href="#/train/certificate/${c.id}" style="color:inherit;text-decoration:none"><span style="font-size:30px">🎓</span><div class="grow"><b>${esc(c.courseName)}</b><div class="muted" style="font-size:13px">${fmtDate(c.completedAt, { month: 'long', day: 'numeric', year: 'numeric' })}${c.score != null ? ` · Score ${c.score}%` : ''}</div></div>${icon('chevron')}</a>`).join('')}</div>` : empty('🎓', 'Finish a course to earn your first certificate')}</section>
    <section class="card panel"><h2 class="mb">Training History</h2>${trainingHistory()}</section>
  </div>`;
}
function trainingHistory() {
  const rows = mine.assignments.slice().sort((a, b) => (b.completedAt || b.lastActivityAt || b.assignedAt || '').localeCompare(a.completedAt || a.lastActivityAt || a.assignedAt || ''));
  if (!rows.length) return empty('📘', 'No training yet');
  return `<div class="table-wrap"><table class="table ft-table"><thead><tr><th>Training</th><th>Status</th><th>Best score</th><th>Attempts</th><th>Time spent</th><th>Points</th></tr></thead><tbody>${rows.map((a) => `<tr><td><b>${esc(a.course.name)}</b></td><td>${statusPill(a)}</td><td>${a.bestScore != null ? `${a.bestScore}%` : '—'}</td><td>${a.attemptsUsed || 0}</td><td>${fmtMinutes(a.timeSpent)}</td><td>${a.pointsAwarded ? `+${fmt(a.pointsAwarded)}` : '—'}</td></tr>`).join('')}</tbody></table></div>`;
}

// ---------- Certificate ----------
async function renderCertificate(el, id) {
  const c = await capi(`/train/certificates/${id}`);
  el.innerHTML = `<div class="spread mb no-print"><a class="btn sm" href="#/train/accomplishments">← My Accomplishments</a><button class="btn primary sm" data-ft="print">🖨 Print or save as PDF</button></div>
  <div class="ft-cert">${c.logoUrl ? `<img src="${esc(c.logoUrl)}" alt="" style="height:60px;object-fit:contain">` : '<div style="font-size:54px">🚂</div>'}
    <div class="muted" style="font-weight:800;letter-spacing:2px;text-transform:uppercase">The Fun Train · ${esc(c.company)}</div>
    <div class="t">Certificate of Completion</div><div class="ink2">This certifies that</div>
    <div class="who">${esc(c.userName)}</div><div class="ink2">has successfully completed</div>
    <div class="course">${esc(c.courseName)}</div>
    <div class="meta"><div>Completed<b>${fmtDate(c.completedAt, { month: 'long', day: 'numeric', year: 'numeric' })}</b></div>${c.score != null ? `<div>Assessment score<b>${c.score}%${c.passingScore ? ` (pass ${c.passingScore}%)` : ''}</b></div>` : ''}<div>Certificate ID<b style="font-size:13px">${esc(c.id)}</b></div></div>
  </div>`;
}

// ---------- Course player ----------
async function renderPlayer(el, assignmentId) {
  if (!player || player.a.id !== assignmentId) {
    const r = await capi(`/train/assignments/${assignmentId}`);
    const seen = new Set(r.assignment.seen || []);
    let idx = r.course.steps.findIndex((s) => s.kind === 'quiz' ? !r.assignment.passed : !seen.has(s.key));
    if (idx < 0 || r.assignment.status === 'completed') idx = 0;
    player = { a: r.assignment, course: r.course, idx, shownAt: Date.now(), result: null, checks: {}, lastResult: r.lastResult };
  }
  if (player.a.upcoming) { el.innerHTML = `<div class="card">${empty('📅', `This training opens on ${fmtDate(player.a.startDate, { month: 'long', day: 'numeric' })}.`)}<p class="center"><a class="btn" href="#/train">Back to My Trainings</a></p></div>`; return; }
  drawPlayer(el);
}
const lessonsDone = () => player.course.steps.filter((s) => s.kind !== 'quiz').every((s) => (player.a.seen || []).includes(s.key));
function drawPlayer(el = target()) {
  if (!el) return;
  const { a, course, idx } = player;
  const st = course.steps[idx];
  const seen = new Set(a.seen || []);
  const isDone = (s) => (s.kind === 'quiz' ? a.passed : seen.has(s.key));
  const groups = [];
  for (const [i, s] of course.steps.entries()) {
    const mod = s.module ? course.modules.find((m) => m.id === s.module) : null;
    const label = mod ? `Module ${course.modules.indexOf(mod) + 1}: ${mod.title}` : s.kind === 'intro' ? 'Course introduction' : s.kind === 'quiz' ? 'Final assessment' : 'Practice';
    if (!groups.length || groups[groups.length - 1].label !== label) groups.push({ label, items: [] });
    groups[groups.length - 1].items.push([i, s]);
  }
  const locked = (s) => s.kind === 'quiz' && !lessonsDone() && a.status !== 'completed';
  const outline = `<aside class="card ft-outline"><a class="linkbtn" href="#/train">← My Trainings</a>
    <div class="row mt">${tile(a.course, 'sq')}<b>${esc(course.name)}</b></div>
    <div class="spread mt"><div class="grow">${bar(a.progress || 0)}</div><b style="font-size:13px">${a.progress || 0}%</b></div>
    ${a.due && a.status !== 'completed' ? `<div class="muted mt" style="font-size:13px">Due ${fmtDate(a.due, { month: 'long', day: 'numeric' })} ${statusPill(a)}</div>` : ''}
    ${groups.map((g) => `<h4>${esc(g.label)}</h4>${g.items.map(([i, s]) => `<button data-ft="step" data-i="${i}" class="${i === idx ? 'on' : ''}" ${locked(s) ? 'disabled title="Finish the lessons first"' : ''}><span class="dot ${isDone(s) ? 'done' : ''}">${isDone(s) ? '✓' : ''}</span><span class="grow">${esc(s.kind === 'check' ? 'Knowledge check' : s.kind === 'quiz' ? (locked(s) ? '🔒 Final assessment' : 'Final assessment') : s.title)}</span></button>`).join('')}`).join('')}
  </aside>`;
  let body = '';
  if (st.kind === 'intro') body = introHtml(course);
  else if (st.kind === 'slide') {
    const mod = course.modules.find((m) => m.id === st.module);
    const slide = mod.slides.find((s) => `s:${mod.id}:${s.id}` === st.key);
    body = slideHtml(slide, { kicker: `Module ${course.modules.indexOf(mod) + 1}${mod.slides.length > 1 ? ` · ${mod.slides.indexOf(slide) + 1} of ${mod.slides.length}` : ''}` });
  } else if (st.kind === 'check') {
    const mod = course.modules.find((m) => m.id === st.module);
    body = `<div class="kicker">Knowledge check</div><h2>${esc(mod.title)}</h2><p class="ink2 mb">Answer each question to check your understanding. You’ll see right away how you did.</p>
      ${mod.check.map((q, n) => `<div data-check="${esc(q.id)}">${questionHtml(q, n + 1, { name: `k-${q.id}`, feedback: player.checks[q.id] })}${player.checks[q.id] ? '' : `<button class="btn sm navy" data-ft="check" data-q="${esc(q.id)}" data-m="${esc(mod.id)}" style="margin:-4px 0 14px">Check answer</button>`}</div>`).join('')}`;
  } else if (st.kind === 'exercises') {
    body = `<div class="kicker">Practical exercises</div><h2>Put it into practice</h2><p class="ink2 mb">Work through these real-world activities. Your responses are saved and only your managers can see them.</p>
      ${course.exercises.map((x) => `<div class="ft-q"><div class="qt">📝 ${esc(x.title)}</div><p class="ink2">${esc(x.prompt)}</p><textarea class="input mt" data-ex="${esc(x.id)}" placeholder="Your notes or answer (optional)">${esc(a.responses?.[x.id] || '')}</textarea></div>`).join('')}`;
  } else if (st.kind === 'quiz') body = quizBody();
  const nextLabel = idx === course.steps.length - 1 ? 'Finish' : course.steps[idx + 1]?.kind === 'quiz' ? 'Go to final assessment' : 'Next';
  const nav = st.kind === 'quiz' ? `<div class="ft-nav"><button class="btn" data-ft="prev" ${idx === 0 ? 'disabled' : ''}>← Back</button><span></span></div>`
    : `<div class="ft-nav"><button class="btn" data-ft="prev" ${idx === 0 ? 'disabled' : ''}>← Back</button><span class="muted" style="font-size:13px">Step ${idx + 1} of ${course.steps.length} · progress saves automatically</span><button class="btn primary" data-ft="next" ${st.kind === 'check' && !seen.has(st.key) && course.modules.find((m) => m.id === st.module).check.some((q) => !player.checks[q.id]) ? 'disabled title="Answer the questions first"' : ''}>${nextLabel} →</button></div>`;
  el.innerHTML = `<div class="ft-player">${outline}<section class="card ft-slide">${body}${nav}</section></div>`;
  window.scrollTo(0, 0);
}
function quizBody() {
  const { a, course } = player;
  const s = course.settings;
  const r = player.result;
  if (r) {
    const earned = r.completed?.pointsEarned || 0;
    return `<div class="kicker">Final assessment</div><div class="ft-score ${r.passed ? 'pass' : 'fail'}"><div class="big">${r.score}%</div>
      <h2>${r.practice ? (r.passed ? 'Great review!' : 'Keep practicing!') : r.passed ? '🎉 You passed!' : 'Not quite there yet'}</h2>
      <p class="ink2">Passing score: ${r.passingScore}%.${r.attemptsLeft != null && !r.passed ? ` Attempts left: <b>${r.attemptsLeft}</b>.` : ''}</p>
      ${earned ? `<p class="mt"><span class="points-badge green">+${fmt(earned)} <small>points</small></span></p>` : ''}
      ${r.completed?.badges?.length ? `<p class="mt">New badge${r.completed.badges.length > 1 ? 's' : ''}: ${r.completed.badges.map((b) => `<b>${esc(b.emoji)} ${esc(b.name)}</b>`).join(', ')}</p>` : ''}
      <div class="row mt" style="justify-content:center;flex-wrap:wrap">${r.completed?.certificate ? `<a class="btn primary" href="#/train/certificate/${r.completed.certificate.id}">🎓 View certificate</a>` : ''}
      ${!r.passed && (r.attemptsLeft == null || r.attemptsLeft > 0) ? `<button class="btn primary" data-ft="retake">Try again</button>` : ''}${r.passed || r.practice ? `<button class="btn" data-ft="retake">Retake for practice</button>` : ''}<a class="btn" href="#/train">Back to My Trainings</a></div></div>
      ${r.attemptsLeft === 0 && !r.passed ? '<p class="ft-note mb">You have used all your attempts. Your manager can reset them so you can try again.</p>' : ''}
      ${r.results.map((x, n) => `<div class="ft-q ${x.correct ? 'right' : 'wrong'}"><div class="qt">${n + 1}. ${esc(x.q)}</div>${feedbackHtml(x)}</div>`).join('')}
      ${!r.results.some((x) => 'correctText' in x) ? '<p class="muted" style="font-size:13px">Correct answers are shown once you pass or run out of attempts.</p>' : ''}`;
  }
  if (!lessonsDone() && a.status !== 'completed') return `<div class="kicker">Final assessment</div><h2>🔒 Almost there</h2><p class="ink2">Finish every lesson first, then come back for the final assessment.</p>`;
  const used = a.attemptsUsed || 0;
  const out = a.status !== 'completed' && s.maxAttempts && used >= s.maxAttempts;
  if (out) return `<div class="kicker">Final assessment</div><h2>No attempts left</h2><p class="ft-note">You have used all ${s.maxAttempts} attempts. Ask your manager to reset them so you can try again.</p>`;
  return `<div class="kicker">${a.status === 'completed' ? 'Practice retake' : 'Final assessment'}</div><h2>Show what you know</h2>
    <p class="ink2 mb">${course.quiz.count} question${course.quiz.count > 1 ? 's' : ''} · Pass with ${s.passingScore}% or more${a.status !== 'completed' && s.maxAttempts ? ` · Attempt ${used + 1} of ${s.maxAttempts}` : ''}${a.status === 'completed' ? ' · You already completed this course; this retake is for practice.' : ''}
    ${s.points?.complete && a.status !== 'completed' ? `<br>🪙 Earn <b>${fmt((s.points.complete || 0) + (s.points.pass || 0))}</b> points for passing, plus <b>${fmt(s.points.perfect || 0)}</b> for a perfect score.` : ''}</p>
    <form id="ft-quiz">${course.quiz.questions.map((q, n) => questionHtml(q, n + 1)).join('')}<button class="btn primary big" type="submit">Submit answers</button></form>`;
}

async function saveStep({ advance = 0, jump = null } = {}) {
  const { a, course, idx } = player;
  const st = course.steps[idx];
  const seconds = Math.round((Date.now() - player.shownAt) / 1000);
  const body = { seconds, position: st.key };
  // Moving forward marks lessons, the introduction and the exercises as done (knowledge checks are done by answering).
  if ((advance > 0 || (jump != null && jump > idx)) && !['quiz', 'check'].includes(st.kind)) body.step = st.key;
  const responses = [...document.querySelectorAll('[data-ex]')].map((t) => ({ exerciseId: t.dataset.ex, text: t.value }));
  if (responses.length) body.responses = responses;
  const res = await capi(`/train/assignments/${a.id}/progress`, { method: 'POST', body });
  player.a = { ...player.a, ...res.assignment };
  if (res.completed) celebrate(res.completed, course);
  invalidate();
  player.shownAt = Date.now();
  player.result = null;
  if (jump != null) player.idx = jump;
  else if (advance) {
    const n = idx + advance;
    if (n >= course.steps.length) { toast('Progress saved'); return go('#/train'); }
    player.idx = Math.max(0, n);
  }
  drawPlayer();
}
function celebrate(done, course) {
  toast(`🎉 You completed ${course.name}!${done.pointsEarned ? ` +${done.pointsEarned} points` : ''}`);
}

// ---------- events ----------
let bound = false;
export function bindTrain() {
  if (bound) return; bound = true;
  document.addEventListener('click', async (e) => {
    const el = e.target.closest('[data-ft]');
    if (!el || !document.getElementById('ft-root')?.contains(el)) return;
    const act = el.dataset.ft;
    try {
      if (act === 'cat') { filters.cat = el.dataset.v; return render(); }
      if (act === 'enroll') {
        el.disabled = true;
        const a = await capi('/train/enroll', { method: 'POST', body: { courseId: el.dataset.id } });
        invalidate(); toast('Enrolled! Let’s get started 🚂'); return go(`#/train/course/${a.id}`);
      }
      if (act === 'print') return window.print();
      if (!player) return;
      if (act === 'next') { el.disabled = true; return await saveStep({ advance: 1 }); }
      if (act === 'prev') return await saveStep({ advance: -1 });
      if (act === 'step') return await saveStep({ jump: Number(el.dataset.i) });
      if (act === 'retake') { player.result = null; player.a.attemptsUsed = player.a.attemptsUsed || 0; return drawPlayer(); }
      if (act === 'check') {
        const box = el.closest('[data-check]').querySelector('.ft-q');
        const answer = readAnswer(box);
        if (answer === undefined) return toast('Choose an answer first', true);
        const r = await capi(`/train/assignments/${player.a.id}/check`, { method: 'POST', body: { questionId: el.dataset.q, moduleId: el.dataset.m, answer } });
        player.checks[el.dataset.q] = r; player.a = { ...player.a, ...r.assignment };
        return drawPlayer();
      }
    } catch (err) { toast(err.message, true); el.disabled = false; }
  });
  document.addEventListener('submit', async (e) => {
    if (e.target.id !== 'ft-quiz' || !player) return;
    e.preventDefault();
    const answers = {};
    const missing = [];
    e.target.querySelectorAll('.ft-q').forEach((q, n) => { const v = readAnswer(q); if (v === undefined) missing.push(n + 1); else answers[q.dataset.q] = v; });
    if (missing.length) return toast(`Answer question${missing.length > 1 ? 's' : ''} ${missing.join(', ')} first`, true);
    const btn = e.target.querySelector('button[type=submit]'); btn.disabled = true;
    try {
      const seconds = Math.round((Date.now() - player.shownAt) / 1000);
      const r = await capi(`/train/assignments/${player.a.id}/submit`, { method: 'POST', body: { answers, seconds } });
      player.result = r; player.a = { ...player.a, ...r.assignment }; player.shownAt = Date.now();
      invalidate();
      if (r.completed?.pointsEarned && ctx.reloadApp) ctx.reloadApp().catch(() => {}); // refresh the points balance
      drawPlayer();
    } catch (err) { toast(err.message, true); btn.disabled = false; }
  });
  document.addEventListener('input', (e) => {
    if (e.target.id === 'ft-search') { filters.q = e.target.value; clearTimeout(bindTrain.t); bindTrain.t = setTimeout(() => { render().then(() => { const s = document.getElementById('ft-search'); if (s) { s.focus(); s.setSelectionRange(s.value.length, s.value.length); } }); }, 250); }
  });
  document.addEventListener('change', (e) => { if (e.target.id === 'ft-show') { filters.show = e.target.value; render(); } });
}
