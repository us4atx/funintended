// The Fun Train course builder, used by the Management site (company courses) and the admin panel
// (preloaded library). mountBuilder(el, { course, heading, onSave(course), onCancel() })
import { esc, toast } from './fi.js';
import { trainStyles, QTYPE_LABEL, videoEmbed } from './train-view.js';

const blankSlide = () => ({ title: '', body: '', bullets: [], videoUrl: '', imageUrl: '' });
const blankQ = (type = 'mc') => ({ type, q: '', options: type === 'tf' ? ['True', 'False'] : ['', ''], answer: type === 'multi' ? [] : 0, explain: '' });
export const blankCourse = () => ({ name: '', description: '', emoji: '📘', color: '#3651ad', category: 'Company', minutes: 20, objectives: [], intro: { text: '', videoUrl: '' },
  modules: [{ title: 'Module 1', slides: [blankSlide()], check: [] }], exercises: [], quiz: { questions: [] }, compliance: false, supplementUrl: '', supplementNote: '' });

function getPath(o, path) { return path.split('.').reduce((x, k) => (x == null ? x : x[k]), o); }
function setPath(o, path, v) {
  const ks = path.split('.'); const last = ks.pop();
  const parent = ks.reduce((x, k) => (x[k] ??= /^\d+$/.test(k) ? [] : {}), o);
  parent[last] = v;
}
const inp = (k, v, attrs = '') => `<input class="input" data-k="${k}" value="${esc(v ?? '')}" ${attrs}>`;
const area = (k, v, attrs = '') => `<textarea class="input" data-k="${k}" ${attrs}>${esc(v ?? '')}</textarea>`;
const lines = (k, arr, ph) => `<textarea class="input" data-k="${k}" data-lines="1" placeholder="${esc(ph)}" style="min-height:80px">${esc((arr || []).join('\n'))}</textarea>`;
const fld = (label, html, hint = '') => `<div class="field"><label>${esc(label)}</label>${html}${hint ? `<span class="hint">${hint}</span>` : ''}</div>`;

function questionEditor(q, base, n) {
  const type = q.type || 'mc';
  const opts = type === 'tf' ? ['True', 'False'] : q.options || [];
  const correct = (i) => type === 'multi' ? (q.answer || []).includes(i) : Number(q.answer) === i;
  return `<div class="qrow"><div class="spread"><b>Question ${n}</b><div class="row"><select class="input" data-k="${base}.type" data-rerender="1" style="width:auto">${Object.entries(QTYPE_LABEL).map(([v, l]) => `<option value="${v}" ${v === type ? 'selected' : ''}>${l}</option>`).join('')}</select><button type="button" class="btn sm danger" data-b="del" data-path="${base}">Remove</button></div></div>
    ${fld('Question', inp(`${base}.q`, q.q, 'placeholder="What should you do when…"'))}
    <label style="font-weight:700;font-size:14px;color:var(--ink-2)">${type === 'order' ? 'Steps in the correct order (employees see them shuffled)' : type === 'multi' ? 'Answers (tick every correct one)' : 'Answers (pick the correct one)'}</label>
    ${opts.map((o, i) => `<div class="opt-row">${type === 'order' ? `<b style="width:22px">${i + 1}.</b>` : type === 'multi' ? `<input type="checkbox" data-multi="${base}.answer" value="${i}" ${correct(i) ? 'checked' : ''} title="Correct">` : `<input type="radio" name="r-${base}" data-k="${base}.answer" data-num="1" value="${i}" ${correct(i) ? 'checked' : ''} title="Correct">`}
      ${type === 'tf' ? `<span>${o}</span>` : `${inp(`${base}.options.${i}`, o, `placeholder="Answer ${String.fromCharCode(65 + i)}"`)}${opts.length > 2 ? `<button type="button" class="btn sm" data-b="del-opt" data-path="${base}" data-i="${i}">✕</button>` : ''}`}</div>`).join('')}
    ${type !== 'tf' && opts.length < 8 ? `<button type="button" class="linkbtn mt" data-b="add-opt" data-path="${base}">+ Add answer</button>` : ''}
    <div class="mt">${fld('Explanation shown after answering', inp(`${base}.explain`, q.explain, 'placeholder="Why this is the right answer"'))}</div></div>`;
}

function render(st) {
  const c = st.course;
  return `<div class="ft-builder">
  <div class="spread mb" style="flex-wrap:wrap"><h2>${esc(st.heading)}</h2><div class="row"><button type="button" class="btn" data-b="cancel">Cancel</button><button type="button" class="btn primary" data-b="save">Save course</button></div></div>
  <section class="card panel"><h3>1. Course introduction</h3>
    <div class="form-grid">${fld('Title', inp('name', c.name, 'placeholder="e.g. Forklift Safety"'))}${fld('Category', inp('category', c.category, 'list="ft-cats"'))}</div>
    <datalist id="ft-cats">${(st.categories || []).map((x) => `<option value="${esc(x)}">`).join('')}</datalist>
    ${fld('Description', area('description', c.description))}
    <div class="form-grid">${fld('Estimated time (minutes)', inp('minutes', c.minutes, 'type="number" min="1" data-num="1"'))}${fld('Icon (emoji)', inp('emoji', c.emoji))}</div>
    <div class="form-grid">${fld('Tile color', inp('color', c.color, 'type="color"'))}${fld('Tile image URL (optional)', inp('imageUrl', c.imageUrl))}</div>
    ${fld('Learning objectives', lines('objectives', c.objectives, 'One per line'))}
    ${fld('Welcome text (optional)', area('intro.text', c.intro?.text))}
    ${fld('Introduction video (optional)', inp('intro.videoUrl', c.intro?.videoUrl, 'placeholder="YouTube, Vimeo, Loom, Wistia, Google Drive or an .mp4 link"'))}
    <label class="toggle"><input type="checkbox" data-k="compliance" data-bool="1" ${c.compliance ? 'checked' : ''}><span>Safety or compliance topic (shows a “general education” note to employees)</span></label>
  </section>

  <section class="card panel section"><div class="spread"><h3>2. Modules and slides</h3><button type="button" class="btn sm" data-b="add-module">+ Add module</button></div>
    <p class="muted mb" style="font-size:13px">Each module is a lesson made of slides. A slide can have text, key points, an image and an embedded video. Add knowledge-check questions to give instant feedback along the way.</p>
    ${c.modules.map((m, mi) => `<div class="mod"><div class="spread"><b>Module ${mi + 1}</b><div class="row">${mi ? `<button type="button" class="btn sm" data-b="up" data-path="modules" data-i="${mi}">↑</button>` : ''}${c.modules.length > 1 ? `<button type="button" class="btn sm danger" data-b="del" data-path="modules.${mi}">Remove module</button>` : ''}</div></div>
      ${fld('Module title', inp(`modules.${mi}.title`, m.title))}
      ${m.slides.map((s, si) => { const b = `modules.${mi}.slides.${si}`; return `<div class="slide"><div class="spread"><b style="font-size:14px">Slide ${si + 1}</b><div class="row">${si ? `<button type="button" class="btn sm" data-b="up" data-path="modules.${mi}.slides" data-i="${si}">↑</button>` : ''}${m.slides.length > 1 ? `<button type="button" class="btn sm danger" data-b="del" data-path="${b}">Remove</button>` : ''}</div></div>
        ${fld('Slide title', inp(`${b}.title`, s.title))}${fld('Text', area(`${b}.body`, s.body, 'placeholder="Blank line = new paragraph. Start lines with - for a list. **bold**"'))}
        ${fld('Key points', lines(`${b}.bullets`, s.bullets, 'One per line (optional)'))}
        <div class="form-grid">${fld('Video link', inp(`${b}.videoUrl`, s.videoUrl, 'placeholder="https://youtu.be/…"'))}${fld('Image URL', inp(`${b}.imageUrl`, s.imageUrl))}</div>
        ${s.videoUrl && videoEmbed(s.videoUrl).includes('ft-video') ? `<div style="max-width:320px">${videoEmbed(s.videoUrl)}</div>` : ''}</div>`; }).join('')}
      <button type="button" class="linkbtn" data-b="add-slide" data-path="modules.${mi}.slides">+ Add slide</button>
      <div class="mt"><b style="font-size:14px">Knowledge check</b> <span class="muted" style="font-size:13px">(optional, instant feedback)</span>
      ${(m.check || []).map((q, qi) => questionEditor(q, `modules.${mi}.check.${qi}`, qi + 1)).join('')}
      <div><button type="button" class="linkbtn" data-b="add-q" data-path="modules.${mi}.check">+ Add knowledge-check question</button></div></div></div>`).join('')}
  </section>

  <section class="card panel section"><div class="spread"><h3>3. Practical exercises</h3><button type="button" class="btn sm" data-b="add-ex">+ Add exercise</button></div>
    <p class="muted mb" style="font-size:13px">Real-world scenarios. Employees can write a response; managers can read them.</p>
    ${c.exercises.map((x, i) => `<div class="qrow"><div class="spread"><b>Exercise ${i + 1}</b><button type="button" class="btn sm danger" data-b="del" data-path="exercises.${i}">Remove</button></div>${fld('Title', inp(`exercises.${i}.title`, x.title))}${fld('Scenario or instructions', area(`exercises.${i}.prompt`, x.prompt))}</div>`).join('') || '<p class="muted">No exercises yet.</p>'}
  </section>

  <section class="card panel section"><div class="spread"><h3>4. Final assessment</h3><button type="button" class="btn sm" data-b="add-q" data-path="quiz.questions">+ Add question</button></div>
    <p class="muted mb" style="font-size:13px">Multiple choice, true or false, select-all and put-in-order questions. Answer order is shuffled for each employee. Leave empty for a course with no test.</p>
    ${c.quiz.questions.map((q, i) => questionEditor(q, `quiz.questions.${i}`, i + 1)).join('') || '<p class="muted">No questions yet.</p>'}
  </section>

  <section class="card panel section"><h3>5. Completion and rewards</h3>
    <p class="muted mb" style="font-size:13px">Leave blank to use your company’s Fun Train defaults.</p>
    <div class="form-grid">${fld('Passing score (%)', inp('passingScore', c.passingScore, 'type="number" min="0" max="100" data-num="1"'))}${fld('Attempts allowed (0 = unlimited)', inp('maxAttempts', c.maxAttempts, 'type="number" min="0" data-num="1"'))}</div>
    <div class="form-grid">${fld('Points for completing', inp('points.complete', c.points?.complete, 'type="number" min="0" data-num="1"'))}${fld('Bonus for passing the assessment', inp('points.pass', c.points?.pass, 'type="number" min="0" data-num="1"'))}</div>
    <div class="form-grid">${fld('Bonus for a perfect score', inp('points.perfect', c.points?.perfect, 'type="number" min="0" data-num="1"'))}${fld('Points when taken as optional', inp('points.optional', c.points?.optional, 'type="number" min="0" data-num="1"'))}</div>
    ${fld('Company policy note (optional)', area('supplementNote', c.supplementNote, 'placeholder="Anything specific to your company that goes with this course"'))}
    ${fld('Policy document link (optional)', inp('supplementUrl', c.supplementUrl))}
  </section>
  <div class="row mt" style="justify-content:flex-end"><button type="button" class="btn" data-b="cancel">Cancel</button><button type="button" class="btn primary big" data-b="save">Save course</button></div>
  </div>`;
}

export function mountBuilder(el, { course, heading = 'Course builder', categories = [], onSave, onCancel }) {
  trainStyles();
  const c = structuredClone(course || blankCourse());
  c.modules = (c.modules || []).map((m) => ({ ...m, slides: m.slides?.length ? m.slides : [blankSlide()], check: m.check || [] }));
  if (!c.modules.length) c.modules = [{ title: 'Module 1', slides: [blankSlide()], check: [] }];
  c.quiz = { questions: [], ...(c.quiz || {}) }; c.exercises ||= []; c.intro ||= { text: '', videoUrl: '' };
  const st = { course: c, heading, categories };
  const draw = () => { const y = window.scrollY; el.innerHTML = render(st); window.scrollTo(0, y); };
  const read = (t) => {
    const k = t.dataset.k;
    if (!k) return;
    let v = t.type === 'checkbox' ? t.checked : t.value;
    if (t.dataset.lines) v = String(v).split('\n').map((x) => x.trim()).filter(Boolean);
    else if (t.dataset.num) v = v === '' ? '' : Number(v);
    if (t.type === 'radio' && !t.checked) return;
    setPath(c, k, v);
    if (t.dataset.rerender) {
      const q = getPath(c, k.replace(/\.type$/, ''));
      if (v === 'tf') { q.options = ['True', 'False']; q.answer = 0; }
      else if (v === 'multi') { if (q.options?.[0] === 'True' && q.options.length === 2) q.options = ['', '']; q.answer = []; }
      else { if (q.options?.[0] === 'True' && q.options.length === 2) q.options = ['', '']; q.answer = 0; }
      draw();
    }
  };
  const onInput = (e) => {
    if (!el.contains(e.target)) return;
    if (e.target.dataset.multi) {
      const k = e.target.dataset.multi;
      setPath(c, k, [...el.querySelectorAll(`[data-multi="${k}"]:checked`)].map((x) => Number(x.value)));
      return;
    }
    read(e.target);
  };
  el.addEventListener('input', onInput);
  el.addEventListener('change', onInput);
  el.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-b]');
    if (!b) return;
    const { path } = b.dataset; const i = Number(b.dataset.i);
    const act = b.dataset.b;
    if (act === 'cancel') return onCancel?.();
    if (act === 'save') {
      if (!c.name?.trim()) return toast('Give the course a title', true);
      b.disabled = true;
      try { await onSave(structuredClone(c)); } catch (err) { toast(err.message, true); } finally { b.disabled = false; }
      return;
    }
    if (act === 'add-module') c.modules.push({ title: `Module ${c.modules.length + 1}`, slides: [blankSlide()], check: [] });
    else if (act === 'add-slide') getPath(c, path).push(blankSlide());
    else if (act === 'add-q') getPath(c, path).push(blankQ());
    else if (act === 'add-ex') c.exercises.push({ title: `Exercise ${c.exercises.length + 1}`, prompt: '' });
    else if (act === 'add-opt') getPath(c, path).options.push('');
    else if (act === 'del-opt') {
      const q = getPath(c, path); q.options.splice(i, 1);
      if (Array.isArray(q.answer)) q.answer = q.answer.filter((x) => x !== i).map((x) => (x > i ? x - 1 : x));
      else if (q.answer >= q.options.length) q.answer = 0;
    } else if (act === 'del') {
      const ks = path.split('.'); const idx = Number(ks.pop());
      getPath(c, ks.join('.')).splice(idx, 1);
    } else if (act === 'up') { const arr = getPath(c, path); [arr[i - 1], arr[i]] = [arr[i], arr[i - 1]]; }
    draw();
  });
  draw();
}
