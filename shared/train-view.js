// The Fun Train: rendering helpers shared by the employee course player, the Management site's preview
// and the admin panel's preview.
import { esc } from './fi.js';

// Load the Fun Train stylesheet once, next to fi.css.
export function trainStyles() {
  if (document.getElementById('ft-css')) return;
  const href = [...document.styleSheets].map((s) => s.href).find((h) => h && h.includes('shared/fi.css'));
  const l = document.createElement('link');
  l.id = 'ft-css'; l.rel = 'stylesheet'; l.href = href ? href.replace('fi.css', 'train.css') : 'shared/train.css';
  document.head.appendChild(l);
}

// YouTube, Vimeo, Loom, Wistia, Google Drive, or a direct video file.
export function videoEmbed(url) {
  const u = String(url || '').trim();
  if (!u) return '';
  let src = '';
  let m;
  if ((m = u.match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([\w-]{6,})/))) src = `https://www.youtube-nocookie.com/embed/${m[1]}?rel=0`;
  else if ((m = u.match(/vimeo\.com\/(?:video\/)?(\d+)/))) src = `https://player.vimeo.com/video/${m[1]}`;
  else if ((m = u.match(/loom\.com\/(?:share|embed)\/([\w]+)/))) src = `https://www.loom.com/embed/${m[1]}`;
  else if ((m = u.match(/wistia\.(?:com|net)\/(?:medias|embed\/iframe)\/([\w]+)/))) src = `https://fast.wistia.net/embed/iframe/${m[1]}`;
  else if ((m = u.match(/drive\.google\.com\/file\/d\/([\w-]+)/))) src = `https://drive.google.com/file/d/${m[1]}/preview`;
  if (src) return `<div class="ft-video"><iframe src="${esc(src)}" title="Training video" allow="accelerometer; autoplay; clipboard-write; encrypted-media; picture-in-picture; fullscreen" allowfullscreen loading="lazy"></iframe></div>`;
  if (/^https?:\/\/.+\.(mp4|webm|ogg|mov)(\?.*)?$/i.test(u)) return `<div class="ft-video"><video src="${esc(u)}" controls preload="metadata"></video></div>`;
  return /^https?:\/\//.test(u) ? `<p><a class="btn sm" href="${esc(u)}" target="_blank" rel="noopener">▶ Watch the video</a></p>` : '';
}

// Plain text with blank-line paragraphs, "- " bullets and **bold**.
export function richText(text) {
  const blocks = String(text || '').trim().split(/\n\s*\n/).filter(Boolean);
  const inline = (s) => esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/(https?:\/\/[^\s<]+)/g, '<a href="$1" target="_blank" rel="noopener">$1</a>');
  return blocks.map((b) => {
    const lines = b.split('\n');
    if (lines.every((l) => /^\s*[-*•]\s+/.test(l))) return `<ul>${lines.map((l) => `<li>${inline(l.replace(/^\s*[-*•]\s+/, ''))}</li>`).join('')}</ul>`;
    return `<p>${lines.map(inline).join('<br>')}</p>`;
  }).join('');
}

export function slideHtml(slide, { kicker = '' } = {}) {
  return `${kicker ? `<div class="kicker">${esc(kicker)}</div>` : ''}<h2>${esc(slide.title || '')}</h2>
    ${videoEmbed(slide.videoUrl)}
    ${slide.imageUrl ? `<img class="ft-img" src="${esc(slide.imageUrl)}" alt="">` : ''}
    <div class="body">${richText(slide.body)}${slide.bullets?.length ? `<ul class="ft-points">${slide.bullets.map((b) => `<li>${esc(b)}</li>`).join('')}</ul>` : ''}
    ${slide.linkUrl ? `<p class="mt"><a class="btn sm" href="${esc(slide.linkUrl)}" target="_blank" rel="noopener">Open the course material ↗</a></p>` : ''}</div>`;
}

export function introHtml(course) {
  return `<div class="kicker">${esc(course.category || 'The Fun Train')}${course.length || course.minutes ? ` · ${esc(course.length || `${course.minutes} minutes`)}` : ''}</div>
    <h2>${esc(course.emoji || '')} ${esc(course.name)}</h2>
    ${videoEmbed(course.intro?.videoUrl)}
    <div class="body"><p>${esc(course.description || '')}</p>${course.intro?.text ? richText(course.intro.text) : ''}
    ${course.objectives?.length ? `<h3 class="mt2">What you’ll learn</h3><ul class="ft-points">${course.objectives.map((o) => `<li>${esc(o)}</li>`).join('')}</ul>` : ''}
    ${course.compliance ? `<p class="ft-note mt">This is general workplace education. It does not replace any legally required or industry-specific training. Follow your company’s own policies and procedures.</p>` : ''}
    ${course.supplementUrl || course.supplementNote ? `<div class="ft-note mt" style="background:#eef2ff;color:var(--ink-2)"><b>Your company’s policy</b>${course.supplementNote ? `<div class="mt">${richText(course.supplementNote)}</div>` : ''}${course.supplementUrl ? `<p class="mt"><a href="${esc(course.supplementUrl)}" target="_blank" rel="noopener">Open the policy document ↗</a></p>` : ''}</div>` : ''}</div>`;
}

export const QTYPE_LABEL = { mc: 'Multiple choice', tf: 'True or false', multi: 'Select all that apply', order: 'Put in order' };

// One question for answering. q = { id, type, q, choices: [{ i, text }] }
export function questionHtml(q, n, { name = q.id, feedback = null } = {}) {
  const type = q.type || 'mc';
  let inner;
  if (type === 'order') {
    const nums = q.choices.map((_, k) => k + 1);
    inner = `<p class="muted" style="font-size:13px">Number the steps from first (1) to last (${nums.length}).</p>` + q.choices.map((c) => `<div class="order-row"><select class="input" name="${esc(name)}:${c.i}"><option value="">#</option>${nums.map((k) => `<option value="${k}">${k}</option>`).join('')}</select><span>${esc(c.text)}</span></div>`).join('');
  } else {
    const kind = type === 'multi' ? 'checkbox' : 'radio';
    inner = q.choices.map((c) => `<label class="opt"><input type="${kind}" name="${esc(name)}" value="${c.i}"><span>${esc(c.text)}</span></label>`).join('');
  }
  const cls = feedback ? (feedback.correct ? 'right' : 'wrong') : '';
  return `<div class="ft-q ${cls}" data-q="${esc(q.id)}" data-type="${type}"><div class="qt">${n ? `${n}. ` : ''}${esc(q.q)} <span class="pill" style="font-size:11px">${QTYPE_LABEL[type]}</span></div>${inner}${feedback ? feedbackHtml(feedback) : ''}</div>`;
}
export function feedbackHtml(f) {
  return `<div class="fb">${f.correct ? '✅ <b>Correct!</b>' : '❌ <b>Not quite.</b>'}${f.correctText && !f.correct ? ` The right answer: <b>${esc(f.correctText)}</b>.` : ''}${f.explain ? ` ${esc(f.explain)}` : ''}</div>`;
}
// Read the answer to one question from a container element.
export function readAnswer(el) {
  const type = el.dataset.type;
  if (type === 'order') {
    const sel = [...el.querySelectorAll('select')];
    if (sel.some((s) => !s.value)) return undefined;
    // answer = original indexes in the order the person put them
    return sel.map((s) => ({ i: Number(s.name.split(':').pop()), pos: Number(s.value) })).sort((a, b) => a.pos - b.pos).map((x) => x.i);
  }
  if (type === 'multi') { const v = [...el.querySelectorAll('input:checked')].map((x) => Number(x.value)); return v.length ? v : undefined; }
  const c = el.querySelector('input:checked');
  return c ? Number(c.value) : undefined;
}

export function fmtMinutes(sec) {
  const m = Math.round((sec || 0) / 60);
  return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${m % 60} min`;
}
