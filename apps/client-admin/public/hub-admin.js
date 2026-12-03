// Management site: "Engagement" section for the employee hub and Fun Rewards.
// Newsletter, announcements, weekly pulse survey, anonymous surveys, time-off requests, tag groups, badges,
// leaderboards (incl. custom metrics) and automatic birthday/anniversary posts.
// Wired into app.js with one nav entry and one view: views.engage = hubAdminView.
import { capi, esc, fmt, fmtDate, timeAgo, avatar, icon, hero, toast, modal, field, input, textarea, select, toggle, empty } from './shared/fi.js';
import { miniMarkdown, badgeMedal, postCard } from './shared/feed.js';
import { CFG } from './shared/fi.js';

let ctx = null; // { getD, isAdmin, root }
const TABS = [
  ['newsletter', 'Newsletter', true], ['announcements', 'Announcements', true], ['pulse', 'Pulse Survey', false], ['surveys', 'Surveys', false],
  ['timeoff', 'Time Off', false], ['groups', 'Groups', true], ['badges', 'Badges', true], ['boards', 'Leaderboards', false], ['celebrations', 'Celebrations', true],
];
const D = () => ctx.getD();
const user = (id) => D().users.find((u) => u.id === id) || { name: 'Former employee' };
const people = () => D().users.filter((u) => u.active !== false && u.role !== 'client_admin');

export function mountHubAdmin(c) {
  ctx = c;
  ctx.root.addEventListener('click', onClick);
  ctx.root.addEventListener('click', onFeedClick);
  ctx.root.addEventListener('submit', onFeedSubmit);
}

// ---------- the Recognition page uses the same feed cards as the employee site ----------
let FEED_META = null; // { groups, badges }
async function feedMeta() {
  if (!FEED_META) { const [groups, badges] = await Promise.all([capi('/groups').catch(() => []), capi('/badges').catch(() => [])]); FEED_META = { groups, badges }; }
  return FEED_META;
}
const feedCtx = () => ({
  me: D().me, user: (id) => D().users.find((u) => u.id === id) || null, groups: FEED_META?.groups || [], badges: FEED_META?.badges || [],
  apiBase: CFG.apiBase, clientId: CFG.clientId, companyName: D().client.branding?.companyName || D().client.name, logoUrl: D().client.branding?.logoUrl,
  canDelete: () => true, canBoost: (p) => (p.toUserIds.length + p.groupIds.length) > 0 && !!p.authorId,
});
// Render the admin feed. First call shows cards straight away, then redraws once groups/badges load.
export function adminFeed(posts) {
  if (!FEED_META) feedMeta().then(() => { const el = document.getElementById('admin-feed'); if (el) el.innerHTML = posts.map((p) => postCard(p, feedCtx())).join(''); });
  return `<div class="fi-stack" id="admin-feed">${posts.map((p) => postCard(p, feedCtx())).join('')}</div>`;
}
function swapCard(p) {
  const i = D().posts.findIndex((x) => x.id === p.id); if (i >= 0) D().posts[i] = p;
  const el = document.querySelector(`#admin-feed [data-post="${CSS.escape(p.id)}"]`); if (el) el.outerHTML = postCard(p, feedCtx());
}
async function onFeedClick(e) {
  const el = e.target.closest('#admin-feed [data-act]'); if (!el) return;
  const act = el.dataset.act; const postId = el.closest('[data-post]')?.dataset.post;
  if (act === 'comment-delete') e.preventDefault();
  try {
    if (act === 'react') return swapCard(await capi(`/feed/${postId}/react`, { method: 'POST', body: { reaction: el.dataset.reaction } }));
    if (act === 'comment-focus') return el.closest('[data-post]').querySelector('.fi-comment-form input')?.focus();
    if (act === 'comment-delete') return swapCard(await capi(`/feed/${postId}/uncomment`, { method: 'POST', body: { commentId: el.dataset.comment } }));
    if (act === 'post-delete') return modal({ title: 'Delete this post?', submitLabel: 'Delete', body: '<p>The post disappears from everyone’s feed. Any points it gave stay with the people who received them (points are never taken back).</p>',
      onSubmit: async () => { await capi(`/feed/${postId}`, { method: 'DELETE' }); toast('Post deleted'); await ctx.refresh(); } });
    if (act === 'post-boost') return modal({ title: 'Add points to this post', submitLabel: 'Add points', body: field('Points for each person tagged', input('points', 25, 'type="number" min="1" step="1" required'), 'Points can never be taken back once given.'),
      onSubmit: async (v) => { await capi(`/feed/${postId}/points`, { method: 'POST', body: { points: v.points } }); toast('Points added 🎉'); await ctx.refresh(); } });
  } catch (err) { toast(err.message, true); }
}
async function onFeedSubmit(e) {
  const f = e.target.closest('#admin-feed [data-act-form="comment"]'); if (!f) return;
  e.preventDefault();
  const text = f.text.value.trim(); if (!text) return;
  try { swapCard(await capi(`/feed/${f.closest('[data-post]').dataset.post}/comment`, { method: 'POST', body: { text } })); } catch (err) { toast(err.message, true); }
}
export const hubAdminNav = (isAdmin) => ({ href: '#/engage', label: 'Engagement', icon: 'heart', id: 'engage' });

export function hubAdminView(tab) {
  const tabs = TABS.filter(([, , adminOnly]) => !adminOnly || ctx.isAdmin());
  tab = tabs.some(([k]) => k === tab) ? tab : tabs[0][0];
  setTimeout(() => load(tab), 0);
  return `${hero({ title: 'Engagement', subtitle: 'Everything your people see on their hub: newsletter, surveys, announcements, badges and more.' })}
  <div class="tabs mb" style="display:flex;flex-wrap:wrap;gap:6px">${tabs.map(([k, l]) => `<a class="btn sm ${k === tab ? 'primary' : ''}" href="#/engage/${k}">${esc(l)}</a>`).join('')}</div>
  <section class="card panel" id="hub-admin"><div class="fi-spinner"></div></section>`;
}
const box = () => document.getElementById('hub-admin');
const reloadTab = () => load(location.hash.split('/')[2] || TABS[0][0]);

async function load(tab) {
  const el = box(); if (!el) return;
  try { el.innerHTML = await VIEWS[tab](); } catch (e) { el.innerHTML = empty('⚠️', e.message); }
}

const VIEWS = {
  async newsletter() {
    const list = await capi('/newsletters');
    return `<div class="card-head"><h2>Newsletter</h2><button class="btn primary sm" data-hub="nl-edit">${icon('plus')} New issue</button></div>
      <p class="ink2 mb">The newest published issue shows on everyone’s hub. Tip: publish one on the 1st of each month.</p>
      <div class="list">${list.map((n) => `<div class="item"><span style="font-size:26px">${esc(n.emoji || '📰')}</span><div class="grow"><b>${esc(n.title)}</b><div class="muted" style="font-size:13px">${n.published === false ? 'Draft' : `Published ${fmtDate(n.publishedAt, { month: 'long', day: 'numeric', year: 'numeric' })}`}</div></div>
        <button class="btn sm" data-hub="nl-edit" data-id="${esc(n.id)}">Edit</button><button class="btn sm danger" data-hub="nl-del" data-id="${esc(n.id)}">${icon('trash')}</button></div>`).join('') || empty('📰', 'No newsletters yet')}</div>`;
  },
  async announcements() {
    const list = await capi('/announcements');
    return `<div class="card-head"><h2>HR info &amp; announcements</h2><button class="btn primary sm" data-hub="an-edit">${icon('plus')} New announcement</button></div>
      <p class="ink2 mb">Shown on the hub until the date you choose. Add a link for things like benefits enrollment.</p>
      <div class="list">${list.map((a) => `<div class="item"><span style="font-size:24px">${esc(a.emoji || '📢')}</span><div class="grow"><b>${esc(a.title)}</b> ${a.pinned ? '<span class="pill orange">Pinned</span>' : ''}<div class="muted" style="font-size:13px">${esc(a.body || '')}${a.until ? ` · until ${fmtDate(a.until)}` : ''}</div></div>
        <button class="btn sm" data-hub="an-edit" data-id="${esc(a.id)}">Edit</button><button class="btn sm danger" data-hub="an-del" data-id="${esc(a.id)}">${icon('trash')}</button></div>`).join('') || empty('📢', 'No announcements')}</div>`;
  },
  async pulse() {
    const r = await capi('/pulse/results');
    const s = r.settings;
    return `<div class="fi-cols-2" style="align-items:start"><div>
      <h2>Company health</h2><div class="fi-health mt">${r.health != null ? `<span class="ring" style="--p:${r.health}"><span>${r.health}%</span></span>` : '<span class="ring"><span>–</span></span>'}<div><b>${r.health != null ? `${r.health}% healthy` : 'No answers yet'}</b><div class="muted" style="font-size:13px">Average of the last 4 weeks · ${r.thisWeekResponses} of ${r.eligible} answered this week</div></div></div>
      <h3 class="mt" style="margin-top:20px">Latest week by question</h3><div class="list mt">${r.byQuestion.map((q) => `<div class="item"><span class="grow">${esc(q.question)}</span><b>${q.average ?? '–'}</b><span class="muted" style="font-size:12px">/5</span></div>`).join('')}</div>
      ${r.trend.length ? `<h3 class="mt" style="margin-top:20px">Trend</h3><div class="row mt" style="align-items:flex-end;gap:8px;height:120px">${r.trend.map((t) => `<div class="center" style="flex:1;max-width:56px"><div title="${t.health ?? 0}%" style="height:${Math.max(4, t.health || 0)}px;background:var(--green);border-radius:6px 6px 0 0"></div><small class="muted">${esc(t.week.slice(5))}</small></div>`).join('')}</div>` : ''}
    </div><div>
      ${ctx.isAdmin() ? `<h2>Settings</h2><form data-hub-form="pulse" class="mt">${toggle('enabled', s.enabled !== false, 'Pulse survey is on')}
        ${field('Points for finishing each week', input('points', s.points || 0, 'type="number" min="0" step="5"'))}
        ${[0, 1, 2, 3, 4].map((i) => field(`Question ${i + 1} (1 to 5 scale)`, input(`q${i}`, s.questions[i] || '', 'maxlength="200"'))).join('')}
        <button class="btn primary" type="submit">Save pulse survey</button></form>` : '<p class="muted">Only the company admin can change the questions.</p>'}
    </div></div>`;
  },
  async surveys() {
    const list = await capi('/surveys');
    return `<div class="card-head"><h2>Anonymous surveys</h2>${ctx.isAdmin() ? `<button class="btn primary sm" data-hub="sv-edit">${icon('plus')} New survey</button>` : ''}</div>
      <p class="ink2 mb">For in-depth annual surveys. Answers are stored separately from who finished, and results only show once 3 or more people respond.</p>
      <div class="list">${list.map((s) => `<div class="item"><span style="font-size:24px">📝</span><div class="grow"><b>${esc(s.title)}</b> <span class="pill ${s.status === 'open' ? 'green' : ''}">${esc(s.status)}</span><div class="muted" style="font-size:13px">${s.questions.length} questions · ${s.responses} responses${s.closesAt ? ` · closes ${fmtDate(s.closesAt)}` : ''}</div></div>
        <button class="btn sm" data-hub="sv-results" data-id="${esc(s.id)}">Results</button>${ctx.isAdmin() ? `<button class="btn sm" data-hub="sv-edit" data-id="${esc(s.id)}">Edit</button><button class="btn sm danger" data-hub="sv-del" data-id="${esc(s.id)}">${icon('trash')}</button>` : ''}</div>`).join('') || empty('📝', 'No surveys yet')}</div>`;
  },
  async timeoff() {
    const list = await capi('/timeoff');
    const row = (t) => `<div class="item">${avatar(user(t.userId), 'sm')}<div class="grow"><b>${esc(user(t.userId).name)}</b> · ${esc(t.type)}<div class="muted" style="font-size:13px">${fmtDate(t.start, { weekday: 'short', month: 'short', day: 'numeric' })}${t.end !== t.start ? ` – ${fmtDate(t.end, { weekday: 'short', month: 'short', day: 'numeric' })}` : ''}${t.note ? ` · “${esc(t.note)}”` : ''} · asked ${timeAgo(t.createdAt)}</div></div>
      ${t.status === 'pending' ? `<button class="btn sm primary" data-hub="to-approve" data-id="${esc(t.id)}">Approve</button><button class="btn sm" data-hub="to-deny" data-id="${esc(t.id)}">Deny</button>` : `<span class="pill ${t.status === 'approved' ? 'green' : t.status === 'denied' ? 'red' : ''}">${esc(t.status)}</span>`}</div>`;
    const pending = list.filter((t) => t.status === 'pending');
    return `<h2 class="mb">Time-off requests</h2><h3>Waiting for you (${pending.length})</h3><div class="list mt">${pending.map(row).join('') || empty('🌴', 'Nothing waiting')}</div>
      <h3 class="mt" style="margin-top:20px">Recent</h3><div class="list mt">${list.filter((t) => t.status !== 'pending').slice(0, 30).map(row).join('') || empty('📅', 'No history yet')}</div>`;
  },
  async groups() {
    const list = await capi('/groups');
    return `<div class="card-head"><h2>Tag groups</h2><button class="btn primary sm" data-hub="gr-edit">${icon('plus')} New group</button></div>
      <p class="ink2 mb">People can tag a whole group in a post, like “The Marketing Team” or “The Puerto Rico Office”.</p>
      <div class="list">${list.map((g) => `<div class="item"><span style="font-size:24px">${esc(g.emoji || '👥')}</span><div class="grow"><b>${esc(g.name)}</b><div class="row mt" style="gap:2px">${g.memberIds.slice(0, 12).map((id) => avatar(user(id), 'sm')).join('')}<span class="muted" style="font-size:13px;margin-left:6px">${g.memberIds.length} people</span></div></div>
        <button class="btn sm" data-hub="gr-edit" data-id="${esc(g.id)}">Edit</button><button class="btn sm danger" data-hub="gr-del" data-id="${esc(g.id)}">${icon('trash')}</button></div>`).join('') || empty('👥', 'No groups yet')}</div>`;
  },
  async badges() {
    const list = await capi('/badges');
    return `<div class="card-head"><h2>Badges</h2><button class="btn primary sm" data-hub="bd-add">${icon('plus')} Add your own</button></div>
      <p class="ink2 mb">Managers can hand these out on the feed. Switch off any you don’t want to use. Earned badges stay in each person’s Trophy Case.</p>
      <div class="fi-cols-3">${list.map((b) => `<div class="card inner row">${badgeMedal(b, 48, b.available ? '' : 'locked')}<div class="grow"><b>${esc(b.name)}</b><div class="muted" style="font-size:12.5px">${esc(b.description || '')}</div>
        <label class="toggle mt"><input type="checkbox" data-badge-toggle="${esc(b.id)}" ${b.available ? 'checked' : ''}><span>${b.available ? 'Available' : 'Off'}</span></label></div>${b.custom ? `<button class="btn sm danger" data-hub="bd-del" data-id="${esc(b.id)}">${icon('trash')}</button>` : ''}</div>`).join('')}</div>`;
  },
  async boards() {
    const [boards, metrics] = await Promise.all([capi('/boards'), capi('/metrics')]);
    const builtin = [['kudos-given', 'Kudos Champions (most recognitions given)'], ['kudos-received', 'Most Appreciated (most recognitions received)'], ['games', 'Game High Scores'], ['training', 'Knowledge Seekers (trainings completed)']];
    const on = new Set(boards.map((b) => b.id));
    return `<h2>Leaderboards</h2><p class="ink2 mt mb">Choose what to celebrate. Leaderboards never show how many points people have, so nobody feels left out.</p>
      ${ctx.isAdmin() ? `<form data-hub-form="boards"><div class="fi-cols-2">${[...builtin, ...metrics.map((m) => [m.id, `${m.name} (your metric)`])].map(([id, l]) => `<label class="row"><input type="checkbox" name="boards[]" value="${esc(id)}" ${on.has(id) ? 'checked' : ''}> ${esc(l)}</label>`).join('')}</div><button class="btn primary mt" type="submit">Save leaderboards</button></form>` : ''}
      <div class="card-head" style="margin-top:24px"><h3>Your own metrics</h3>${ctx.isAdmin() ? `<button class="btn sm" data-hub="mt-add">${icon('plus')} New metric</button>` : ''}</div>
      <p class="muted mb" style="font-size:14px">Like “Most calls handled” or “Lowest disconnect time”. Update the numbers whenever you like.</p>
      <div class="list">${metrics.map((m) => `<div class="item"><span style="font-size:22px">📊</span><div class="grow"><b>${esc(m.name)}</b><div class="muted" style="font-size:13px">${esc(m.period || '')} · ${m.lowerIsBetter ? 'lower is better' : 'higher is better'} · updated ${timeAgo(m.updatedAt)}</div></div><button class="btn sm primary" data-hub="mt-values" data-id="${esc(m.id)}">Update numbers</button>${ctx.isAdmin() ? `<button class="btn sm danger" data-hub="mt-del" data-id="${esc(m.id)}">${icon('trash')}</button>` : ''}</div>`).join('') || empty('📊', 'No custom metrics yet')}</div>`;
  },
  async celebrations() {
    const [c, badges] = await Promise.all([capi('/celebrations'), capi('/badges')]);
    const bOpts = [['', 'No badge'], ...badges.filter((b) => b.available).map((b) => [b.id, `${b.emoji} ${b.name}`])];
    return `<h2>Birthdays &amp; anniversaries</h2><p class="ink2 mt mb">On the day, we post a celebration on the feed automatically and email the person. Use {name}, {firstName}, {company}, {years} in the messages.</p>
      <form data-hub-form="celebrations">${toggle('enabled', c.enabled, 'Post celebrations automatically')}
      <div class="fi-cols-2 mt"><div>${field('Birthday message', textarea('birthdayTpl', c.templates.birthday, 'rows="3"'))}<div class="form-grid">${field('Birthday points', input('birthdayPoints', c.birthdayPoints, 'type="number" min="0" step="5"'))}${field('Birthday badge', select('birthdayBadge', bOpts, c.birthdayBadge))}</div></div>
      <div>${field('Work anniversary message', textarea('anniversaryTpl', c.templates.anniversary, 'rows="3"'))}<div class="form-grid">${field('Anniversary points', input('anniversaryPoints', c.anniversaryPoints, 'type="number" min="0" step="5"'))}${field('Anniversary badge', select('anniversaryBadge', bOpts, c.anniversaryBadge))}</div></div></div>
      <p class="muted" style="font-size:13px">Points come out of the company points bank.</p><button class="btn primary mt" type="submit">Save</button></form>`;
  },
};

// ---------- editors ----------
async function onClick(e) {
  const el = e.target.closest('[data-hub]'); if (!el) return;
  const act = el.dataset.hub, id = el.dataset.id;
  const done = (msg) => { toast(msg); reloadTab(); };
  try {
    if (act === 'nl-edit') {
      const n = id ? (await capi('/newsletters')).find((x) => x.id === id) : { title: `${new Date().toLocaleString('en-US', { month: 'long', year: 'numeric' })} Newsletter`, emoji: '📰', body: '# Welcome!\n\nWrite your news here.\n\n## Shout-outs\n- \n\n## Coming up\n- ', published: true };
      return modal({ title: id ? 'Edit newsletter' : 'New newsletter', wide: true, submitLabel: 'Save',
        body: `<div class="form-grid">${field('Title', input('title', n.title, 'required'))}${field('Cover emoji', input('emoji', n.emoji || '📰'))}</div>${field('Newsletter', textarea('body', n.body, 'rows="14" style="font-family:ui-monospace,monospace;font-size:14px"'), 'Use # for headings, **bold**, - for lists, [text](https://link) for links, ![photo](https://image-link) for pictures.')}${toggle('published', n.published !== false, 'Published (shows on the hub)')}
          <details class="mt"><summary>Preview</summary><div class="fi-article mt" id="nl-prev">${miniMarkdown(n.body)}</div></details>`,
        onSubmit: async (v) => { await capi(id ? `/newsletters/${id}` : '/newsletters', { method: id ? 'PUT' : 'POST', body: v }); done('Newsletter saved'); } });
    }
    if (act === 'nl-del') return confirmDel('this newsletter', `/newsletters/${id}`);
    if (act === 'an-edit') {
      const a = id ? (await capi('/announcements')).find((x) => x.id === id) : { emoji: '📢' };
      return modal({ title: id ? 'Edit announcement' : 'New announcement', submitLabel: 'Save',
        body: `<div class="form-grid">${field('Title', input('title', a.title || '', 'required'))}${field('Emoji', input('emoji', a.emoji || '📢'))}</div>${field('Details', textarea('body', a.body || '', 'rows="3"'))}<div class="form-grid">${field('Link (optional)', input('linkUrl', a.linkUrl || '', 'type="url" placeholder="https://"'))}${field('Link text', input('linkLabel', a.linkLabel || '', 'placeholder="Click here"'))}</div><div class="form-grid">${field('Show until', input('until', a.until || '', 'type="date"'))}<div>${toggle('pinned', a.pinned, 'Pin to the top')}</div></div>`,
        onSubmit: async (v) => { await capi(id ? `/announcements/${id}` : '/announcements', { method: id ? 'PUT' : 'POST', body: v }); done('Announcement saved'); } });
    }
    if (act === 'an-del') return confirmDel('this announcement', `/announcements/${id}`);
    if (act === 'sv-edit') return surveyEditor(id);
    if (act === 'sv-del') return confirmDel('this survey and all its answers', `/surveys/${id}`);
    if (act === 'sv-results') {
      const r = await capi(`/surveys/${id}/results`);
      return modal({ title: esc(r.survey.title), wide: true, hideSubmit: true, cancelLabel: 'Close',
        body: r.hidden ? empty('🔒', `${r.responses} response${r.responses === 1 ? '' : 's'} so far. Results appear once 3 or more people answer, so nobody can be identified.`)
          : `<p class="muted">${r.responses} anonymous responses</p>${r.questions.map((q, i) => `<div class="card inner mt"><b>${i + 1}. ${esc(q.text)}</b><div class="mt">${q.type === 'scale' ? `Average <b>${q.average ?? '–'}</b> / 5` : q.type === 'choice' ? Object.entries(q.counts).map(([o, n]) => `<div class="spread"><span>${esc(o)}</span><b>${n}</b></div>`).join('') : q.answers.map((a) => `<div class="comment"><div class="bubble">${esc(a)}</div></div>`).join('') || '<span class="muted">No answers</span>'}</div></div>`).join('')}` });
    }
    if (act === 'to-approve' || act === 'to-deny') {
      return modal({ title: act === 'to-approve' ? 'Approve time off' : 'Deny time off', submitLabel: act === 'to-approve' ? 'Approve' : 'Deny', body: field('Note to the employee (optional)', input('reply', '')),
        onSubmit: async (v) => { await capi(`/timeoff/${id}`, { method: 'PATCH', body: { status: act === 'to-approve' ? 'approved' : 'denied', reply: v.reply } }); done('Saved'); } });
    }
    if (act === 'gr-edit') {
      const g = id ? (await capi('/groups')).find((x) => x.id === id) : { emoji: '👥', memberIds: [] };
      return modal({ title: id ? 'Edit group' : 'New group', wide: true, submitLabel: 'Save',
        body: `<div class="form-grid">${field('Group name', input('name', g.name || '', 'required placeholder="The Marketing Team"'))}${field('Emoji', input('emoji', g.emoji || '👥'))}</div><div class="field"><label>Members</label><div class="fi-cols-3" style="max-height:320px;overflow:auto">${people().map((u) => `<label class="row"><input type="checkbox" name="memberIds[]" value="${esc(u.id)}" ${g.memberIds.includes(u.id) ? 'checked' : ''}> ${esc(u.name)}</label>`).join('')}</div></div>`,
        onSubmit: async (v) => { await capi(id ? `/groups/${id}` : '/groups', { method: id ? 'PUT' : 'POST', body: v }); done('Group saved'); } });
    }
    if (act === 'gr-del') return confirmDel('this group', `/groups/${id}`);
    if (act === 'bd-add') return modal({ title: 'New badge', submitLabel: 'Add badge', body: `<div class="form-grid">${field('Name', input('name', '', 'required'))}${field('Emoji', input('emoji', '🏅', 'required'))}</div><div class="form-grid">${field('Color', input('color', '#f97316', 'type="color"'))}${field('Description', input('description', ''))}</div>`, onSubmit: async (v) => { await capi('/badges', { method: 'POST', body: v }); done('Badge added'); } });
    if (act === 'bd-del') return confirmDel('this badge (people who earned it keep it)', `/badges/${id}`);
    if (act === 'mt-add') return modal({ title: 'New leaderboard metric', submitLabel: 'Create', body: `${field('Name', input('name', '', 'required placeholder="Most calls handled"'))}<div class="form-grid">${field('Unit', input('unit', '', 'placeholder="calls"'))}${field('Period', input('period', 'This month'))}</div>${toggle('lowerIsBetter', false, 'Lower is better (like disconnect time)')}`, onSubmit: async (v) => { await capi('/metrics', { method: 'POST', body: v }); done('Metric added to the leaderboards'); } });
    if (act === 'mt-del') return confirmDel('this metric', `/metrics/${id}`);
    if (act === 'mt-values') {
      const m = (await capi('/metrics')).find((x) => x.id === id);
      return modal({ title: `Update: ${esc(m.name)}`, wide: true, submitLabel: 'Save numbers', body: `<p class="muted">Leave blank for anyone who shouldn’t be on the board.</p><div class="fi-cols-2">${people().map((u) => `<label class="row">${avatar(u, 'sm')}<span class="grow">${esc(u.name)}</span><input class="input" style="width:110px" type="number" step="any" name="e_${esc(u.id)}" value="${m.entries[u.id] ?? ''}"></label>`).join('')}</div>`,
        onSubmit: async (v) => { const entries = {}; for (const [k, val] of Object.entries(v)) if (k.startsWith('e_')) entries[k.slice(2)] = val; await capi(`/metrics/${id}`, { method: 'PUT', body: { entries } }); done('Numbers updated'); } });
    }
  } catch (err) { toast(err.message, true); }
}
function confirmDel(what, path) {
  modal({ title: 'Are you sure?', submitLabel: 'Delete', body: `<p>This deletes ${esc(what)}. It can’t be undone.</p>`, onSubmit: async () => { await capi(path, { method: 'DELETE' }); toast('Deleted'); reloadTab(); } });
}
async function surveyEditor(id) {
  const s = id ? (await capi('/surveys')).find((x) => x.id === id) : { title: `${new Date().getFullYear()} Annual Employee Survey`, description: 'Your answers are completely anonymous.', minutes: 15, status: 'draft', questions: [] };
  const qText = s.questions.map((q) => (q.type === 'scale' ? q.text : q.type === 'choice' ? `${q.text} [${(q.options || []).join(' | ')}]` : `${q.text} [text]`) + (q.required ? ' *' : '')).join('\n');
  modal({ title: id ? 'Edit survey' : 'New anonymous survey', wide: true, submitLabel: 'Save',
    body: `${field('Title', input('title', s.title, 'required'))}${field('Intro', textarea('description', s.description || '', 'rows="2"'))}
      <div class="form-grid">${field('Minutes to finish', input('minutes', s.minutes || 15, 'type="number" min="1"'))}${field('Closes on', input('closesAt', s.closesAt || '', 'type="date"'))}</div>
      ${field('Status', select('status', [['draft', 'Draft (hidden)'], ['open', 'Open (on everyone’s hub)'], ['closed', 'Closed']], s.status))}
      ${field('Questions, one per line', textarea('qs', qText, `rows="10" ${s.responses ? 'disabled' : ''}`), 'Plain line = 1 to 5 agree scale. End with [text] for a written answer, or [Option A | Option B] for multiple choice. Add * at the end to make it required.' + (s.responses ? ' <b>Locked: people already answered.</b>' : ''))}`,
    onSubmit: async (v) => {
      const body = { title: v.title, description: v.description, minutes: v.minutes, closesAt: v.closesAt, status: v.status };
      if (!s.responses) body.questions = String(v.qs || '').split('\n').map((l) => l.trim()).filter(Boolean).map((l, i) => {
        const required = /\*$/.test(l); l = l.replace(/\s*\*$/, '');
        const m = l.match(/^(.*)\[(.*)\]$/);
        const old = s.questions[i];
        if (m && m[2].trim().toLowerCase() === 'text') return { id: old?.id, text: m[1].trim(), type: 'text', required };
        if (m) return { id: old?.id, text: m[1].trim(), type: 'choice', options: m[2].split('|').map((o) => o.trim()), required };
        return { id: old?.id, text: l, type: 'scale', required };
      });
      await capi(id ? `/surveys/${id}` : '/surveys', { method: id ? 'PUT' : 'POST', body }); toast('Survey saved'); reloadTab();
    } });
}

// Form saves and badge switches.
document.addEventListener('submit', async (e) => {
  const f = e.target.closest?.('[data-hub-form]'); if (!f) return;
  e.preventDefault();
  const fd = new FormData(f); const v = Object.fromEntries(fd.entries());
  try {
    if (f.dataset.hubForm === 'pulse') await capi('/pulse', { method: 'PUT', body: { enabled: !!f.enabled.checked, points: Number(v.points || 0), questions: [0, 1, 2, 3, 4].map((i) => v[`q${i}`]) } });
    if (f.dataset.hubForm === 'boards') await capi('/boards', { method: 'PUT', body: { boards: fd.getAll('boards[]') } });
    if (f.dataset.hubForm === 'celebrations') await capi('/celebrations', { method: 'PUT', body: { enabled: !!f.enabled.checked, birthdayPoints: v.birthdayPoints, anniversaryPoints: v.anniversaryPoints, birthdayBadge: v.birthdayBadge, anniversaryBadge: v.anniversaryBadge, templates: { birthday: v.birthdayTpl, anniversary: v.anniversaryTpl } } });
    toast('Saved'); reloadTab();
  } catch (err) { toast(err.message, true); }
});
document.addEventListener('change', async (e) => {
  const id = e.target.dataset?.badgeToggle; if (!id) return;
  try {
    const hidden = [...document.querySelectorAll('[data-badge-toggle]')].filter((x) => !x.checked).map((x) => x.dataset.badgeToggle);
    await capi('/badges', { method: 'PUT', body: { hidden } }); reloadTab();
  } catch (err) { toast(err.message, true); }
});
