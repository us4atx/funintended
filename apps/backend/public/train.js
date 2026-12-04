// The Fun Train (admin panel): the preloaded course library every client starts with, its course builder,
// and Fun Train use across clients. app.js routes #/train here.
import { api, esc, fmt, icon, tile, empty, toast, modal, hero } from './shared/fi.js';
import { trainStyles, introHtml, slideHtml, QTYPE_LABEL } from './shared/train-view.js';
import { mountBuilder, blankCourse } from './shared/train-builder.js';

let state = { cat: '', q: '' };
let data = null;

export async function funTrainPlatform(sub, id) {
  trainStyles();
  data = await api('/platform/train/overview');
  if (sub === 'build') { setTimeout(() => mountEditor(id).catch((e) => toast(e.message, true)), 0); return `<div id="ft-build">${empty('🚂', 'Loading course…')}</div>`; }
  return view();
}
function view() {
  const q = state.q.toLowerCase();
  const cats = [...new Set(data.courses.map((c) => c.category).filter(Boolean))];
  const list = data.courses.filter((c) => (!state.cat || c.category === state.cat) && (!q || `${c.name} ${c.description}`.toLowerCase().includes(q)));
  const totals = data.clients.reduce((s, c) => ({ a: s.a + c.assigned, d: s.d + c.completed, x: s.x + c.custom }), { a: 0, d: 0, x: 0 });
  return `${hero({ title: 'The Fun Train', subtitle: 'The preloaded training library every client gets, plus Fun Train use across clients.', action: `<a class="btn primary" href="#/train/build/new">${icon('plus')} New library course</a>` })}
  <div class="fi-cols-4 mb">${[['Library courses', data.courses.filter((c) => !c.archived).length, `${data.courses.filter((c) => c.edited).length} edited here`], ['Assignments (all clients)', fmt(totals.a), `${fmt(totals.d)} completed`], ['Company-made courses', fmt(totals.x), 'Built by clients'], ['Clients using it', data.clients.filter((c) => c.on).length, `of ${data.clients.length}`]]
    .map(([k, v, d]) => `<div class="card stat"><div class="k">${esc(k)}</div><div class="v">${v}</div><div class="d">${esc(d)}</div></div>`).join('')}</div>
  <section class="card panel mb"><h2 class="mb">By client</h2><div class="card inner table-wrap"><table class="table"><thead><tr><th>Client</th><th>Fun Train</th><th>Assigned</th><th>Completed</th><th>Company courses</th></tr></thead><tbody>
    ${data.clients.map((c) => `<tr><td><a href="#/clients/${esc(c.id)}"><b>${esc(c.name)}</b></a></td><td>${c.on ? '<span class="pill green">On</span>' : '<span class="pill">Off</span>'}</td><td>${c.assigned}</td><td>${c.completed}${c.assigned ? ` <span class="muted">(${Math.round((c.completed / c.assigned) * 100)}%)</span>` : ''}</td><td>${c.custom}</td></tr>`).join('')}</tbody></table></div></section>
  <section class="card panel"><div class="spread mb" style="flex-wrap:wrap"><h2>Course library</h2><input class="input" id="ftp-q" placeholder="Search…" value="${esc(state.q)}" style="max-width:280px"></div>
    <div class="ft-filters">${[['', 'All'], ...cats.map((c) => [c, c])].map(([v, l]) => `<button class="chip ${state.cat === v ? 'on' : ''}" data-ftp="cat" data-v="${esc(v)}">${esc(l)}</button>`).join('')}</div>
    <div class="fi-cols-3">${list.map((c) => `<div class="card inner ft-course-card" style="${c.archived ? 'opacity:.55' : ''}">${tile(c)}<div class="row wrap" style="gap:6px">${c.preloaded ? '<span class="pill">Preloaded</span>' : '<span class="pill blue">Added here</span>'}${c.edited ? '<span class="pill yellow">Edited</span>' : ''}${c.compliance ? '<span class="pill orange">Safety</span>' : ''}${c.archived ? '<span class="pill">Retired</span>' : ''}</div>
      <h3>${esc(c.name)}</h3><p>${esc(c.description || '')}</p><div class="muted" style="font-size:12.5px">${esc(c.category || '')} · ${esc(c.length || `${c.minutes} min`)} · ${c.modules} modules · ${c.questions} questions</div>
      <div class="muted" style="font-size:12.5px">${c.usage.assigned} assigned · ${c.usage.completed} completed across clients</div>
      <div class="foot"><div class="row wrap" style="gap:6px"><button class="btn sm" data-ftp="preview" data-id="${esc(c.id)}">Preview</button><a class="btn sm" href="#/train/build/${esc(c.id)}">${icon('edit')} Edit</a>
      ${c.preloaded && c.edited ? `<button class="btn sm" data-ftp="reset" data-id="${esc(c.id)}">Restore original</button>` : ''}
      <button class="btn sm ${c.archived ? '' : 'danger'}" data-ftp="${c.archived ? 'unarchive' : 'archive'}" data-id="${esc(c.id)}">${c.archived ? 'Bring back' : 'Retire'}</button></div></div></div>`).join('') || empty('🔎', 'No courses match')}</div>
    <p class="muted mt" style="font-size:13px">Edits here reach every client straight away. Completion records keep the course name and version they were earned on. Retired courses disappear from libraries but stay in history.</p></section>`;
}
async function mountEditor(id) {
  const el = document.getElementById('ft-build');
  if (!el) return;
  const course = id && id !== 'new' ? await api(`/platform/train/courses/${id}`) : blankCourse();
  mountBuilder(el, { course, heading: id === 'new' ? 'New library course' : `Edit library course: ${course.name}`, categories: [...new Set(data.courses.map((c) => c.category).filter(Boolean))],
    onCancel: () => { location.hash = '#/train'; },
    onSave: async (c) => {
      if (id === 'new') await api('/platform/train/courses', { method: 'POST', body: c });
      else await api(`/platform/train/courses/${id}`, { method: 'PUT', body: c });
      toast('Saved. Every client sees the update.'); location.hash = '#/train';
    } });
}
async function preview(id) {
  const c = await api(`/platform/train/courses/${id}`);
  const qa = (q, n) => `<div class="ft-q"><div class="qt">${n}. ${esc(q.q)} <span class="pill" style="font-size:11px">${QTYPE_LABEL[q.type || 'mc']}</span></div>${(q.type === 'tf' ? ['True', 'False'] : q.options).map((o, i) => `<div style="padding:3px 0">${(q.type === 'multi' ? (q.answer || []).includes(i) : q.type !== 'order' && Number(q.answer) === i) ? '✅' : q.type === 'order' ? `${i + 1}.` : '▫️'} ${esc(o)}</div>`).join('')}${q.explain ? `<div class="fb">${esc(q.explain)}</div>` : ''}</div>`;
  modal({ title: `Preview: ${esc(c.name)}`, wide: true, hideSubmit: true, cancelLabel: 'Close',
    body: `<div class="ft-slide" style="min-height:0">${introHtml(c)}</div>${c.modules.map((m) => `<div class="divider"></div>${m.slides.map((s) => `<div class="ft-slide" style="min-height:0">${slideHtml(s, { kicker: m.title })}</div>`).join('')}${(m.check || []).map((q, n) => qa(q, n + 1)).join('')}`).join('')}
      ${c.exercises.length ? `<div class="divider"></div><h3>Practical exercises</h3>${c.exercises.map((x) => `<div class="ft-q"><b>${esc(x.title)}</b><p class="ink2">${esc(x.prompt)}</p></div>`).join('')}` : ''}
      ${c.quiz.questions.length ? `<div class="divider"></div><h3 class="mb">Final assessment</h3>${c.quiz.questions.map((q, n) => qa(q, n + 1)).join('')}` : ''}` });
}

let bound = false;
export function bindFunTrainPlatform(rerender) {
  if (bound) return; bound = true;
  document.addEventListener('click', async (e) => {
    const el = e.target.closest('[data-ftp]');
    if (!el) return;
    const { ftp, id } = el.dataset;
    try {
      if (ftp === 'cat') { state.cat = el.dataset.v; return rerender(); }
      if (ftp === 'preview') return await preview(id);
      if (ftp === 'reset') { await api(`/platform/train/courses/${id}/reset`, { method: 'POST', body: {} }); toast('Original restored'); return rerender(); }
      if (ftp === 'archive' || ftp === 'unarchive') { await api(`/platform/train/courses/${id}`, { method: 'PUT', body: { archived: ftp === 'archive' } }); toast(ftp === 'archive' ? 'Retired' : 'Back in the library'); return rerender(); }
    } catch (err) { toast(err.message, true); }
  });
  document.addEventListener('input', (e) => {
    if (e.target.id !== 'ftp-q') return;
    state.q = e.target.value; clearTimeout(bindFunTrainPlatform.t);
    bindFunTrainPlatform.t = setTimeout(async () => { await rerender(); const s = document.getElementById('ftp-q'); if (s) { s.focus(); s.setSelectionRange(s.value.length, s.value.length); } }, 250);
  });
}
