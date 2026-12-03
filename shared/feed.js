// Fun Rewards feed component, shared by the employee site and the management site so both feeds look the same.
// postCard(post, ctx) renders one post. ctx = {
//   me, user(id) -> user, groups: [...], badges: [...catalog], apiBase, clientId,
//   canDelete(post) -> bool, canBoost(post) -> bool   (management features; optional)
// }
// Actions are rendered as [data-act] buttons inside [data-post="<id>"]; the page wires them up.
import { esc, avatar, timeAgo, fmt, icon, firstName } from './fi.js';

export const REACTIONS = [
  { id: 'like', emoji: '👍', label: 'Like' },
  { id: 'love', emoji: '❤️', label: 'Love' },
  { id: 'laugh', emoji: '😂', label: 'Haha' },
  { id: 'wow', emoji: '❗', label: 'Wow' },
  { id: 'pray', emoji: '🙏', label: 'Thank you' },
];

export function normalizePost(p) {
  const toUserIds = p.toUserIds || (p.toUserId ? [p.toUserId] : []);
  const reactions = { ...(p.reactions || {}) };
  if (p.likes?.length && !reactions.like) reactions.like = p.likes.slice();
  return { ...p, toUserIds, groupIds: p.groupIds || [], reactions, comments: p.comments || [] };
}

export const mediaUrl = (ctx, id) => `${String(ctx.apiBase || '/api').replace(/\/$/, '')}/media/${encodeURIComponent(ctx.clientId)}/${encodeURIComponent(id)}`;

// A badge as a round medal. b = catalog badge or a user badge entry with its own name/emoji/color.
export function badgeMedal(b, size = 56, extra = '') {
  const c = b?.color || '#f97316';
  return `<span class="fi-medal ${extra}" style="--mc:${esc(c)};width:${size}px;height:${size}px;font-size:${Math.round(size * 0.48)}px" title="${esc(b?.name || 'Badge')}">${esc(b?.emoji || '🏅')}</span>`;
}
export function resolveBadge(ctx, entry) {
  if (!entry) return null;
  const id = entry.badgeId || entry;
  const cat = (ctx.badges || []).find((b) => b.id === id);
  return cat ? { ...cat, ...(typeof entry === 'object' ? { at: entry.at, source: entry.source } : {}) } : (typeof entry === 'object' && entry.name ? entry : null);
}

// Tiny, safe Markdown: # headings, **bold**, *italic*, [links](https://..), - lists, ![img](https://..), paragraphs.
export function miniMarkdown(src) {
  const inline = (s) => esc(s)
    .replace(/!\[([^\]]*)\]\((https?:\/\/[^)\s]+)\)/g, '<img src="$2" alt="$1" style="max-width:100%;border-radius:12px">')
    .replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>')
    .replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>').replace(/(^|[^*])\*([^*\n]+)\*/g, '$1<i>$2</i>');
  const out = []; let list = null;
  for (const raw of String(src || '').split('\n')) {
    const line = raw.trimEnd();
    const li = line.match(/^\s*[-*]\s+(.*)/);
    if (li) { (list ||= []).push(`<li>${inline(li[1])}</li>`); continue; }
    if (list) { out.push(`<ul>${list.join('')}</ul>`); list = null; }
    if (!line.trim()) continue;
    const h = line.match(/^(#{1,3})\s+(.*)/);
    out.push(h ? `<h${h[1].length + 1}>${inline(h[2])}</h${h[1].length + 1}>` : `<p>${inline(line)}</p>`);
  }
  if (list) out.push(`<ul>${list.join('')}</ul>`);
  return out.join('');
}

function tagLine(p, ctx) {
  const people = p.toUserIds.map((id) => ctx.user(id)).filter(Boolean);
  const groups = p.groupIds.map((id) => (ctx.groups || []).find((g) => g.id === id)).filter(Boolean);
  const names = [...people.map((u) => `<b class="tag">${esc(u.id === ctx.me?.id ? 'you' : u.name)}</b>`), ...groups.map((g) => `<b class="tag">${esc(g.emoji || '👥')} ${esc(g.name)}</b>`)];
  if (!names.length) return '';
  const list = names.length <= 2 ? names.join(' and ') : `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`;
  return list;
}

export function reactionSummary(p, ctx) {
  const counts = REACTIONS.map((r) => [r, (p.reactions[r.id] || []).length]).filter(([, n]) => n);
  const total = counts.reduce((s, [, n]) => s + n, 0);
  if (!total) return '';
  const all = Object.values(p.reactions).flat();
  const names = all.slice(0, 2).map((id) => (id === ctx.me?.id ? 'You' : firstName(ctx.user(id)?.name)));
  return `<div class="fi-react-sum"><span class="emojis">${counts.sort((a, b) => b[1] - a[1]).slice(0, 3).map(([r]) => `<span>${r.emoji}</span>`).join('')}</span><span>${esc(names.join(', '))}${total > 2 ? ` and ${total - 2} other${total - 2 > 1 ? 's' : ''}` : ''}</span></div>`;
}

export function postCard(raw, ctx) {
  const p = normalizePost(raw);
  const system = !p.authorId;
  const author = system ? { name: ctx.companyName || 'Your company', photoUrl: ctx.logoUrl || '' } : ctx.user(p.authorId) || { name: 'Former employee' };
  const tags = tagLine(p, ctx);
  const mine = Object.entries(p.reactions).find(([, ids]) => ids.includes(ctx.me?.id))?.[0];
  const myR = REACTIONS.find((r) => r.id === mine);
  const badge = p.badgeId ? resolveBadge(ctx, p.badgeId) : null;
  const kindIcon = { birthday: '🎂', anniversary: '🎉', game: '🎮', training: '🎓', mentorship: '🤝' }[p.kind] || '';
  let headline = '';
  if (p.type === 'celebration' || p.type === 'achievement') headline = `<div class="fi-post-banner ${esc(p.kind || p.type)}">${kindIcon} ${p.type === 'celebration' ? (p.kind === 'birthday' ? 'Happy Birthday' : 'Happy Work Anniversary') : 'Achievement unlocked'}${tags ? `, ${tags}` : ''}!</div>`;
  const media = p.imageId ? `<img class="fi-post-media" loading="lazy" src="${esc(mediaUrl(ctx, p.imageId))}" alt="">`
    : p.gif && /^https?:\/\//.test(p.gif) ? `<img class="fi-post-media" loading="lazy" src="${esc(p.gif)}" alt="GIF">`
    : p.gif ? `<div class="gif">🍌🌽🍕</div>` : '';
  const menu = ctx.canDelete?.(p) ? `<button class="fi-iconbtn sm" data-act="post-delete" title="Remove post" aria-label="Remove post">${icon('trash')}</button>` : '';
  return `<article class="card inner post fi-post" data-post="${esc(p.id)}">
    <div class="head">${avatar(author)}<div class="grow"><div><b>${esc(author.name)}</b>${tags && p.type === 'recognition' ? ` <span class="muted">recognized</span> ${tags}` : ''}</div>
      <div class="muted" style="font-size:13px">${timeAgo(p.createdAt)}${p.value ? ` · <span class="pill">${esc(p.value)}</span>` : ''}</div></div>${menu}</div>
    ${headline}
    ${p.text ? `<p class="fi-post-text">${esc(p.text).replace(/\n/g, '<br>')}</p>` : ''}
    ${media}
    ${p.points || badge ? `<div class="fi-post-awards">${p.points ? `<span class="points-badge ${p.points < 200 ? 'green' : ''}">+${fmt(p.points)} <small>points${p.toUserIds.length + p.groupIds.length > 1 ? ' each' : ''}</small></span>` : ''}${badge ? `<span class="row" style="gap:8px">${badgeMedal(badge, 42)}<b>${esc(badge.name)}</b></span>` : ''}</div>` : ''}
    ${reactionSummary(p, ctx)}
    <div class="actions fi-post-actions">
      <span class="fi-react-wrap"><button data-act="react" data-reaction="${myR ? myR.id : 'like'}" class="${myR ? 'on' : ''}">${myR ? `<span class="re">${myR.emoji}</span> ${esc(myR.label)}` : `${icon('thumb')} Like`}</button>
        <span class="fi-react-pick" role="group" aria-label="Reactions">${REACTIONS.map((r) => `<button data-act="react" data-reaction="${r.id}" title="${esc(r.label)}" aria-label="${esc(r.label)}">${r.emoji}</button>`).join('')}</span></span>
      <button data-act="comment-focus">${icon('chat')} Comment${p.comments.length ? ` (${p.comments.length})` : ''}</button>
      ${ctx.canBoost?.(p) ? `<button data-act="post-boost">${icon('plus')} Add points</button>` : ''}
    </div>
    <div class="fi-comments">${p.comments.map((c) => { const u = ctx.user(c.userId) || { name: 'Former employee' }; return `<div class="comment">${avatar(u, 'sm')}<div class="bubble"><b>${esc(u.name)}</b> ${esc(c.text)}<div class="muted" style="font-size:12px">${timeAgo(c.createdAt)}${c.id && (c.userId === ctx.me?.id || ctx.canDelete?.(p)) ? ` · <a href="#" data-act="comment-delete" data-comment="${esc(c.id)}">Delete</a>` : ''}</div></div></div>`; }).join('')}
      ${ctx.me ? `<form class="fi-comment-form" data-act-form="comment">${avatar(ctx.me, 'sm')}<input class="input" name="text" placeholder="Write a comment…" maxlength="1000" autocomplete="off"><button class="btn sm" type="submit">Send</button></form>` : ''}</div>
  </article>`;
}
