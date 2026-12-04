// Fun & Games for employees: game library, playing all 17 games, progress, badges and leaderboards.
// app.js hands the #/games routes to gamesPage(); this module fills the page in once the data arrives.
import { esc, fmt, fmtDate, timeAgo, icon, toast, modal, field, input, textarea, select, empty } from './shared/fi.js';
import { fgapi, uploadImage, MODE_LABEL, PHASE_LABEL, statusPill, when, duration, gameArt, countdown } from './shared/fg.js';

let ENV = {}; // { me, pages, reload }
let timers = [];
const stopTimers = () => { timers.forEach((f) => f()); timers = []; };
let FB = ''; // one-shot feedback shown above the game
let filter = 'all';

export function gamesPage(sub, id, env = {}) {
  ENV = env; stopTimers();
  setTimeout(() => mount(sub, id), 0);
  return `<div id="fg-root" class="fg"><section class="card panel"><div class="muted">Loading Fun &amp; Games…</div></section></div>`;
}
const rootEl = () => document.getElementById('fg-root');
async function mount(sub, id) {
  const el = rootEl(); if (!el) return;
  try {
    if (sub === 'play' && id) return await playPage(el, id);
    const H = await fgapi('/home');
    if (sub === 'progress') return progressPage(el, H);
    if (sub === 'leaderboard') return leaderboardPage(el, H);
    return libraryPage(el, H);
  } catch (e) { el.innerHTML = `<section class="card panel">${empty('⚠️', e.message)}</section>`; }
}

// ---------- library ----------
function gameCard(g) {
  const st = g.status;
  const state = g.my?.done ? '<span class="pill green">✓ Done</span>' : g.my ? '<span class="pill yellow">In progress</span>' : '';
  const time = st === 'upcoming' ? `Opens ${when(g.startAt)}` : g.endAt && st === 'live' ? `Ends ${when(g.endAt)}` : st === 'closed' ? 'Final results' : '';
  const label = st === 'closed' ? 'See results' : st === 'upcoming' ? 'Preview' : g.my?.done ? 'View' : g.my ? 'Continue' : 'Play';
  return `<div class="fg-card">${gameArt(g)}
    <div class="fg-meta">${statusPill(st)}<span class="pill">${esc(g.typeName)}</span><span class="pill blue">${esc(MODE_LABEL[g.mode])}</span>${g.phase && st === 'live' ? `<span class="pill yellow">${esc(PHASE_LABEL[g.phase] || g.phase)}</span>` : ''}${state}</div>
    <h3>${esc(g.title)}</h3><p class="muted" style="font-size:14px;margin:0;flex:1">${esc(g.description || '')}</p>
    <div class="spread" style="font-size:13px"><span class="muted">${esc(time)}${time && g.players ? ' · ' : ''}${g.players ? `${g.players} playing` : ''}</span><span class="muted">🏆 ${fmt(g.points.win)} pts</span></div>
    <a class="btn ${st === 'live' && !g.my?.done ? 'primary' : ''} block" href="#/games/play/${g.id}">${label} ${icon('chevron')}</a></div>`;
}
function libraryPage(el, H) {
  const pg = ENV.pages?.games || {};
  const live = H.games.filter((g) => g.status === 'live'), soon = H.games.filter((g) => g.status === 'upcoming'), past = H.games.filter((g) => g.status === 'closed');
  const cats = ['all', 'live', ...H.categories];
  const shown = (filter === 'all' ? [...live, ...soon] : filter === 'live' ? live : [...live, ...soon].filter((g) => g.category === filter));
  const f = H.featured;
  el.innerHTML = `
  <section class="fi-hero"><div><h1>${esc(pg.title || 'Welcome to Fun & Games!')}</h1><p>${esc(pg.subtitle || 'Play exciting games, challenge coworkers, and boost team morale!')}</p></div><span class="confetti">🎉</span>
    ${f ? `<div><a class="btn primary big" href="#/games/play/${f.id}">${icon('game')} ${esc(pg.cta || 'Launch Game')} ${icon('chevron')}</a></div>` : ''}</section>
  <div class="fg-two"><div class="fi-stack">
    ${f ? `<section class="card panel"><div class="fg-feature">${gameArt(f)}<div><span class="pill yellow">Featured</span> ${statusPill(f.status)}<h2 style="margin:8px 0 4px">${esc(f.title)}</h2><p class="ink2">${esc(f.description)}</p>
      <p class="muted" style="font-size:14px">${esc(f.typeName)} · ${esc(MODE_LABEL[f.mode])}${f.endAt ? ` · ends ${when(f.endAt)}` : ''} · win ${fmt(f.points.win)} points</p><a class="btn primary" href="#/games/play/${f.id}">Play now ${icon('chevron')}</a></div></div></section>` : ''}
    <section class="card panel"><div class="card-head"><h2>Game Library</h2><span class="pill blue">${live.length} live</span></div>
      <div class="fg-chips">${cats.map((c) => `<button data-filter="${esc(c)}" class="${filter === c ? 'on' : ''}">${esc(c === 'all' ? 'All games' : c === 'live' ? 'Live now' : c)}</button>`).join('')}</div>
      ${shown.length ? `<div class="fg-grid">${shown.map(gameCard).join('')}</div>` : empty('🎲', 'No games here yet. Check back soon!')}</section>
    ${past.length ? `<section class="card panel"><h2 class="mb">Recent results</h2><div class="fg-grid">${past.slice(0, 6).map(gameCard).join('')}</div></section>` : ''}
  </div><div class="fi-stack">
    ${statsCard(H)}
    <div class="card"><h3>Badges</h3><div class="fg-badges mt">${H.badges.slice(0, 4).map(badgeHtml).join('')}</div><a class="btn block mt" href="#/games/progress">All badges &amp; history</a></div>
    <div class="card"><h3>Leaderboard</h3>${miniBoard(H.leaderboard)}<a class="btn block mt" href="#/games/leaderboard">Full leaderboard</a></div>
  </div></div>`;
  el.querySelectorAll('[data-filter]').forEach((b) => b.onclick = () => { filter = b.dataset.filter; libraryPage(el, H); });
}
const statsCard = (H) => `<div class="card"><h3>My Progress</h3><div class="stat-row mt" style="grid-template-columns:1fr 1fr;margin:0">
  ${[['Games played', H.stats.played], ['Completed', H.stats.completed], ['Wins', H.stats.wins], ['Points earned', H.stats.points]].map(([k, v]) => `<div><div class="muted" style="font-size:12px">${k}</div><div class="fg-score">${fmt(v)}</div></div>`).join('')}</div></div>`;
const badgeHtml = (b) => `<div class="fg-badge ${b.earned ? '' : 'off'}" title="${esc(b.description)}"><div class="e">${b.emoji}</div><b style="font-size:12px">${esc(b.name)}</b>${b.earned ? `<div class="muted" style="font-size:11px">${fmtDate(b.earned)}</div>` : ''}</div>`;
const miniBoard = (rows) => rows.length ? `<table class="fg-rows mt">${rows.slice(0, 5).map((r) => `<tr class="${r.id === ENV.me?.id ? 'me' : ''}"><td>${r.rank}</td><td>${esc(r.name)}</td><td title="wins">🏆 ${r.wins}</td><td class="muted">${r.completed} done</td></tr>`).join('')}</table>` : `<p class="muted mt">Play a game to get on the board!</p>`;

// ---------- progress ----------
function progressPage(el, H) {
  el.innerHTML = `<section class="fi-hero"><div><h1>My Progress</h1><p>Your games, scores, points and badges.</p></div><span class="confetti">📈</span></section>
  <div class="stat-row">${[['Games played', H.stats.played], ['Completed', H.stats.completed], ['Wins', H.stats.wins], ['Top 3 finishes', H.stats.podiums], ['Fun Rewards points', H.stats.points]].map(([k, v]) => `<div class="card stat"><div class="k">${k}</div><div class="v">${fmt(v)}</div></div>`).join('')}</div>
  <section class="card panel"><h2 class="mb">Badges</h2><div class="fg-badges">${H.badges.map(badgeHtml).join('')}</div></section>
  <section class="card panel"><h2 class="mb">Game history</h2>${H.history.length ? `<div class="table-wrap"><table class="fg-rows"><thead><tr><th>Game</th><th>Score</th><th>Status</th><th>Place</th><th>Points</th><th>When</th></tr></thead><tbody>
    ${H.history.map((h) => `<tr><td><a href="#/games/play/${h.gameId}">${h.emoji} ${esc(h.title)}</a></td><td>${fmt(h.score)}</td><td>${h.done ? 'Completed' : 'In progress'}</td><td>${h.rank ? `#${h.rank}` : '—'}</td><td>+${fmt(h.points)}</td><td class="muted">${timeAgo(h.at)}</td></tr>`).join('')}</tbody></table></div>` : empty('🎮', 'No games yet')}</section>
  <section class="card panel"><h2 class="mb">Points from games</h2>${H.awards.length ? `<div class="list">${H.awards.map((a) => `<div class="item"><div class="grow">${esc(a.note)}<div class="muted" style="font-size:12px">${timeAgo(a.at)}</div></div><b class="${a.points ? '' : 'muted'}">${a.points ? `+${fmt(a.points)}` : 'pending'}</b></div>`).join('')}</div>` : empty('🪙', 'Points you earn from games show up here')}
  <p class="muted mt" style="font-size:13px">Points per game: ${fmt(H.pointsRules.participate)} for playing, ${fmt(H.pointsRules.complete)} for finishing, ${fmt(H.pointsRules.win)} / ${fmt(H.pointsRules.second)} / ${fmt(H.pointsRules.third)} for 1st / 2nd / 3rd${H.pointsRules.monthlyGames ? `, plus ${fmt(H.pointsRules.monthlyPoints)} for finishing ${H.pointsRules.monthlyGames} games in a month` : ''}. Individual games can set their own amounts.</p></section>`;
}

// ---------- leaderboard ----------
let lbScope = 'individual';
async function leaderboardPage(el) {
  const rows = await fgapi(`/leaderboard?scope=${lbScope}`);
  const tabs = [['individual', 'Individuals'], ['department', 'Departments'], ['team', 'Team competitions']];
  const head = lbScope === 'individual' ? '<th>#</th><th>Name</th><th>Department</th><th>Wins</th><th>Top 3</th><th>Completed</th><th>Badges</th>'
    : lbScope === 'department' ? '<th>#</th><th>Department</th><th>People</th><th>Participation</th><th>Wins</th><th>Completed</th>' : '<th>#</th><th>Team</th><th>Game</th><th>Score</th><th>Status</th>';
  const body = rows.map((r) => lbScope === 'individual' ? `<tr class="${r.id === ENV.me?.id ? 'me' : ''}"><td>${r.rank}</td><td>${esc(r.name)}</td><td>${esc(r.department)}</td><td>🏆 ${r.wins}</td><td>${r.podiums}</td><td>${r.completed}</td><td>${r.badges}</td></tr>`
    : lbScope === 'department' ? `<tr class="${r.name === ENV.me?.department ? 'me' : ''}"><td>${r.rank}</td><td>${esc(r.name)}</td><td>${r.members}</td><td><div class="bar"><span style="width:${r.participation}%"></span></div> ${r.participation}%</td><td>${r.wins}</td><td>${r.completed}</td></tr>`
    : `<tr><td>${r.rank}</td><td>${esc(r.name)}</td><td>${esc(r.game)}</td><td>${fmt(r.score)}</td><td>${statusPill(r.status)}</td></tr>`).join('');
  el.innerHTML = `<section class="fi-hero"><div><h1>Leaderboards</h1><p>Wins count 3, second place 2, third place 1. Ties go to whoever completed more games.</p></div><span class="confetti">🏆</span></section>
  <div class="tabs">${tabs.map(([k, l]) => `<button class="${lbScope === k ? 'on' : ''}" data-scope="${k}">${l}</button>`).join('')}</div>
  <section class="card panel">${rows.length ? `<div class="table-wrap"><table class="fg-rows"><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table></div>` : empty('🏆', 'No results yet')}</section>`;
  el.querySelectorAll('[data-scope]').forEach((b) => b.onclick = () => { lbScope = b.dataset.scope; leaderboardPage(el); });
}

// ---------- play ----------
let G = null;
async function playPage(el, id) {
  G = await fgapi(`/games/${id}`);
  drawPlay();
}
async function act(body, quiet = false) {
  try {
    const r = await fgapi(`/games/${G.id}/act`, { method: 'POST', body });
    G = r.game;
    return r.result;
  } catch (e) { if (!quiet) toast(e.message, true); throw e; }
}
async function join(teamId = '') {
  G = await fgapi(`/games/${G.id}/join`, { method: 'POST', body: { teamId } });
  if (G.type === 'escape') await act({ kind: 'start' }, true).catch(() => {});
}
const fb = (cls, html) => { FB = `<div class="fg-feedback ${cls}">${html}</div>`; };
function drawPlay() {
  stopTimers();
  const el = rootEl(); if (!el || !G) return;
  const live = G.status === 'live';
  const phaseGame = !!G.phase;
  const started = !!G.my || (phaseGame && !['play'].includes(G.phase)) || G.type === 'story';
  const side = standingsCard();
  el.innerHTML = `
  <div class="fg-top"><a class="btn sm" href="#/games">← Library</a>${gameArt(G, 'sq')}<div class="grow"><h2 style="margin:0">${esc(G.title)}</h2><div class="fg-meta">${statusPill(G.status)}<span class="pill">${esc(G.typeName)}</span><span class="pill blue">${esc(MODE_LABEL[G.mode])}</span>${G.myTeam ? `<span class="pill green">Team ${esc(G.myTeam)}</span>` : ''}${G.phase ? `<span class="pill yellow">${esc(PHASE_LABEL[G.phase] || G.phase)}${G.phaseEnds?.[G.phase] ? ` until ${when(G.phaseEnds[G.phase])}` : ''}</span>` : ''}</div></div>
    <span class="fg-timer" id="fg-timer" style="display:none"></span><span class="fg-score" id="fg-score">${G.my || G.view?.score ? `${fmt(G.view?.score ?? G.my?.score ?? 0)} pts` : ''}</span></div>
  <div class="fg-two"><div><div class="fg-stage" id="fg-stage"></div></div><div class="fi-stack">${side}${infoCard()}</div></div>`;
  const stage = el.querySelector('#fg-stage');
  if (G.status === 'upcoming') { stage.innerHTML = intro(`This game opens ${when(G.startAt)}. Come back then!`, false); return; }
  if (!started && live && !(G.my)) { stage.innerHTML = intro('', true); wireIntro(stage); return; }
  const out = FB; FB = '';
  try { (R[G.type] || ((s) => { s.innerHTML = empty('🛠️', 'This game type is coming soon'); }))(stage, G.view, out); }
  catch (e) { stage.innerHTML = empty('⚠️', e.message); console.error(e); }
  if (G.status === 'closed') stage.insertAdjacentHTML('afterbegin', `<div class="fg-feedback info">This game is closed. ${G.results?.ranking?.[0] ? `Winner: <b>${esc(G.results.ranking[0].name)}</b>.` : ''}</div>`);
}
function intro(note, canStart) {
  const teamPick = G.mode === 'team' && G.teamChoice && G.teams.length ? field('Choose your team', select('team', [['', 'Put me on a team'], ...G.teams.map((t) => [t.id, `${t.name} (${t.members.length})`])])) : '';
  return `<div class="ed-type">${gameArt(G)}</div><p class="fg-big mt">${esc(G.title)}</p><p class="ink2">${esc(G.description)}</p>
  <div class="fg-howto"><b>How to play</b><ol>${G.howTo.map((x) => `<li>${esc(x)}</li>`).join('')}</ol></div>
  ${note ? `<div class="fg-feedback info">${esc(note)}</div>` : ''}${canStart ? `${teamPick}<button class="btn primary big" data-start>Let's play ${icon('chevron')}</button>` : ''}`;
}
function wireIntro(stage) {
  stage.querySelector('[data-start]')?.addEventListener('click', async (e) => {
    e.target.disabled = true;
    try { await join(stage.querySelector('[name=team]')?.value || ''); drawPlay(); } catch (err) { toast(err.message, true); e.target.disabled = false; }
  });
}
function infoCard() {
  const p = G.points;
  return `<div class="card"><h3>Points</h3><div class="muted mt" style="font-size:14px;line-height:1.7">Play: +${fmt(p.participate)}<br>Finish: +${fmt(p.complete)}<br>1st / 2nd / 3rd: +${fmt(p.win)} / +${fmt(p.second)} / +${fmt(p.third)}${G.mode === 'team' ? `<br>Team competition: +${fmt(p.team)}` : ''}</div>
  ${G.endAt ? `<p class="muted mt" style="font-size:13px">Ends ${when(G.endAt)}</p>` : ''}${G.status === 'live' ? `<details class="mt"><summary class="muted" style="cursor:pointer">How to play</summary><ol style="margin:6px 0 0 18px;padding:0;font-size:14px">${G.howTo.map((x) => `<li>${esc(x)}</li>`).join('')}</ol></details>` : ''}</div>`;
}
function standingsCard() {
  const rows = G.standings || [];
  if (!rows.length) return `<div class="card"><h3>Standings</h3><p class="muted mt">No scores yet. Be the first!</p></div>`;
  const podium = G.status === 'closed' && rows.length ? `<div class="fg-podium">${[1, 0, 2].map((i) => rows[i] ? `<div class="p${i + 1}">${['🥇', '🥈', '🥉'][i]}<br>${esc(rows[i].name)}<br><span class="muted">${fmt(rows[i].score)}</span></div>` : '').join('')}</div>` : '';
  return `<div class="card"><h3>${G.status === 'closed' ? 'Final results' : 'Standings'}</h3>${podium}<table class="fg-rows mt">${rows.slice(0, 10).map((r, i) => `<tr class="${r.mine ? 'me' : ''}"><td>${i + 1}</td><td>${esc(r.name)}</td><td>${fmt(r.score)}</td><td class="muted">${r.seconds != null ? duration(r.seconds) : r.done ? '✓' : ''}</td></tr>`).join('')}</table></div>`;
}
const setScore = (v) => { const s = document.getElementById('fg-score'); if (s) s.textContent = `${fmt(v)} pts`; };
function timer(seconds, onEnd) {
  const t = document.getElementById('fg-timer');
  if (!t || seconds == null) return;
  t.style.display = '';
  timers.push(countdown(t, seconds, onEnd));
}
const doneBox = (title, body = '') => `<div class="center" style="padding:20px 0"><div style="font-size:54px">🎉</div><p class="fg-big">${title}</p>${body}<p class="mt"><a class="btn" href="#/games">More games</a> <a class="btn" href="#/games/progress">My progress</a></p></div>`;
const wire = (el, sel, fn) => el.querySelectorAll(sel).forEach((x) => x.addEventListener('click', (e) => fn(x, e)));
const busy = async (btn, fn) => { if (btn) btn.disabled = true; try { await fn(); } catch { /* toast shown */ } finally { if (btn?.isConnected) btn.disabled = false; } };
const photoInput = (name = 'photo') => `<input type="file" accept="image/*" capture="environment" name="${name}" class="input">`;
async function readPhoto(root) { const f = root.querySelector('input[type=file]')?.files?.[0]; return f ? uploadImage(f) : ''; }

// ---------- renderers for the 17 games ----------
const R = {
  jeopardy(el, v, out) {
    if (v.done) { el.innerHTML = out + doneBox(`Final score: ${fmt(v.score)}`, v.final?.answered ? `<p>Final Jeopardy: ${v.final.correct ? '✅' : '❌'} ${esc(v.final.answer)}</p>` : ''); return; }
    if (v.open) {
      const left = v.timeLimit ? Math.max(0, v.timeLimit - (Date.now() - new Date(v.open.at)) / 1000) : null;
      el.innerHTML = `${out}<div class="pill blue">${esc(v.open.category)} · ${fmt(v.open.value)}</div><p class="fg-big mt">${esc(v.open.q)}</p>${v.open.imageUrl ? `<img class="fg-photo" src="${esc(v.open.imageUrl)}">` : ''}
        <form class="row mt" id="jp-a"><input class="input grow" name="a" autocomplete="off" placeholder="Your answer" autofocus><button class="btn primary">Answer</button></form>${v.penalty ? '<p class="muted" style="font-size:13px">Wrong answers lose the points.</p>' : ''}`;
      const submit = async () => { const a = el.querySelector('[name=a]').value; const r = await act({ kind: 'answer', answer: a }); fb(r.correct ? 'ok' : 'bad', r.correct ? `✅ Correct! +${fmt(r.delta)}` : `❌ ${r.late ? 'Time is up.' : 'Not quite.'} The answer was <b>${esc(r.answer)}</b>${r.delta ? ` (${fmt(r.delta)})` : ''}`); drawPlay(); };
      el.querySelector('#jp-a').onsubmit = (e) => { e.preventDefault(); busy(e.submitter, submit); };
      el.querySelector('[name=a]').focus();
      timer(left, () => submit().catch(() => {}));
      return;
    }
    if (v.final?.unlocked) {
      if (v.final.wager == null) {
        el.innerHTML = `${out}<p class="fg-big">Final Jeopardy: ${esc(v.final.category)}</p><p>You have <b>${fmt(v.score)}</b> points. How many will you wager?</p><form class="row" id="jp-w"><input class="input" type="number" name="w" min="0" max="${Math.max(0, v.score)}" value="${Math.max(0, Math.floor(v.score / 2))}"><button class="btn primary">Wager</button></form>`;
        el.querySelector('#jp-w').onsubmit = async (e) => { e.preventDefault(); await busy(e.submitter, async () => { await act({ kind: 'wager', wager: e.target.w.value }); drawPlay(); }); };
      } else {
        el.innerHTML = `${out}<div class="pill blue">Final Jeopardy · wager ${fmt(v.final.wager)}</div><p class="fg-big mt">${esc(v.final.q)}</p><form class="row" id="jp-f"><input class="input grow" name="a" autocomplete="off" placeholder="Your answer"><button class="btn primary">Final answer</button></form>`;
        el.querySelector('#jp-f').onsubmit = async (e) => { e.preventDefault(); await busy(e.submitter, async () => { const r = await act({ kind: 'final', answer: e.target.a.value }); fb(r.correct ? 'ok' : 'bad', r.correct ? '✅ Correct!' : `❌ The answer was <b>${esc(r.answer)}</b>`); drawPlay(); }); };
      }
      return;
    }
    const n = v.categories.length, rows = Math.max(...v.categories.map((c) => c.clues.length));
    el.innerHTML = `${out}<div class="jp-board" style="grid-template-columns:repeat(${n},1fr)">${v.categories.map((c) => `<div class="h">${esc(c.name)}</div>`).join('')}
      ${[...Array(rows).keys()].map((i) => v.categories.map((c, ci) => { const cl = c.clues[i]; if (!cl) return '<div></div>'; return cl.answered ? `<button disabled class="${cl.correct ? 'right' : 'wrong'}" title="${esc(cl.answer)}">${cl.correct ? '✓' : '✗'}</button>` : `<button data-c="${ci}" data-i="${i}">${fmt(cl.value)}</button>`; }).join('')).join('')}</div>
      <p class="muted mt" style="font-size:13px">${v.timeLimit ? `${v.timeLimit} seconds per question.` : ''} ${v.final ? 'Final Jeopardy unlocks when the board is cleared.' : ''}</p>`;
    wire(el, 'button[data-c]', (b) => busy(b, async () => { await act({ kind: 'open', c: b.dataset.c, i: b.dataset.i }); drawPlay(); }));
  },

  showdown(el, v, out) {
    if (v.phase === 'collect') {
      el.innerHTML = `${out}<p class="fg-big">Survey time!</p><p class="ink2">Answer anonymously. When the survey closes, everyone tries to guess the most popular answers. ${v.responses} ${v.responses === 1 ? 'person has' : 'people have'} answered so far.</p>
        ${v.responded ? '<div class="fg-feedback ok">✅ Thanks, your answers are in. You can change them until the survey closes.</div>' : ''}
        <form id="sd-r">${v.questions.map((q) => `<div class="ed-sec"><b>${esc(q.q)}</b><div class="ed-grid mt">${[...Array(v.maxAnswers || 1).keys()].map((i) => `<input class="input" name="${q.id}" placeholder="Answer ${i + 1}" value="${esc(v.myAnswers?.[q.id]?.[i] || '')}" maxlength="60">`).join('')}</div></div>`).join('')}
        <button class="btn primary">${v.responded ? 'Update answers' : 'Submit answers'}</button></form>`;
      el.querySelector('#sd-r').onsubmit = async (e) => { e.preventDefault(); const answers = {}; for (const q of v.questions) answers[q.id] = [...e.target.querySelectorAll(`[name="${q.id}"]`)].map((x) => x.value); await busy(e.submitter, async () => { const r = await act({ kind: 'respond', answers }); fb('ok', esc(r.message)); drawPlay(); }); };
      return;
    }
    if (v.phase === 'review') { el.innerHTML = `${out}${empty('📊', `The survey is closed (${v.responses} responses). Answers are being tallied. The game board opens soon!`)}`; return; }
    const q = v.questions.find((x) => !x.done) || null;
    if (!q) { el.innerHTML = out + doneBox(`You scored ${fmt(v.score)}`, v.questions.map(board).join('')); return; }
    el.innerHTML = `${out}<p class="muted">Question ${v.questions.indexOf(q) + 1} of ${v.questions.length}</p><p class="fg-big">${esc(q.q)}</p>${board(q)}
      ${v.strikes ? `<div class="sd-strikes">${'✗'.repeat(q.strikes)}<span style="color:#d4d8ee">${'✗'.repeat(Math.max(0, v.maxStrikes - q.strikes))}</span></div>` : ''}
      <form class="row mt" id="sd-g"><input class="input grow" name="t" autocomplete="off" placeholder="Name a popular answer…" maxlength="60"><button class="btn primary">Guess</button>${v.strikes ? '' : '<button type="button" class="btn" data-pass>Next question</button>'}</form>
      ${q.guesses.length ? `<p class="muted mt" style="font-size:13px">Your guesses: ${q.guesses.map((g) => `${g.hit ? '✅' : '❌'} ${esc(g.text)}`).join(' · ')}</p>` : ''}`;
    const f = el.querySelector('#sd-g');
    f.t.focus();
    f.onsubmit = async (e) => { e.preventDefault(); await busy(e.submitter, async () => { const r = await act({ kind: 'guess', qid: q.id, text: f.t.value }); fb(r.hit ? 'ok' : 'bad', r.hit ? `✅ "${esc(r.answer)}" is on the board! +${fmt(r.points)}${r.cleared ? ` · Board cleared, +${fmt(v.clearBonus)} bonus!` : ''}` : r.repeat ? 'Already on the board.' : `❌ Not on the board.${r.out ? ' Three strikes, on to the next one!' : ''}`); drawPlay(); }); };
    el.querySelector('[data-pass]')?.addEventListener('click', (e) => busy(e.target, async () => { await act({ kind: 'pass', qid: q.id }); drawPlay(); }));
    function board(qq) { return `<div class="sd-board">${qq.slots.map((s, i) => s ? `<div class="sd-slot ${s.revealed ? '' : 'missed'}"><span>${i + 1}. ${esc(s.text)}</span><span>${s.count}</span></div>` : `<div class="sd-slot hidden">${i + 1}</div>`).join('')}</div>`; }
  },

  wwyd(el, v, out) {
    if (v.done || !v.current) {
      el.innerHTML = out + doneBox(`You scored ${fmt(v.score)} of ${fmt(v.max)}`, `<div class="list mt" style="text-align:left">${v.path.map((p) => `<div class="item"><div class="grow"><b>${esc(p.title)}</b><div class="muted" style="font-size:13px">${esc(p.text)}</div><div>You chose: ${esc(p.choice)}</div><div class="muted" style="font-size:13px">${esc(p.explanation)}</div></div><span class="pill ${p.points >= p.best ? 'green' : 'yellow'}">${p.points}/${p.best}</span></div>`).join('')}</div>`);
      return;
    }
    const c = v.current;
    el.innerHTML = `${out}<p class="muted">Situation ${v.index + 1} of ${v.total}${c.subject ? ` · ${esc(c.subject)}` : ''}</p><h3>${esc(c.title)}</h3>${c.imageUrl ? `<img class="fg-photo" src="${esc(c.imageUrl)}">` : ''}
      <p class="fg-big" style="font-size:20px">${esc(c.text)}</p><div class="fg-choices">${c.choices.map((t, i) => `<button data-i="${i}"><b>${String.fromCharCode(65 + i)}.</b> ${esc(t)}</button>`).join('')}</div>`;
    wire(el, '.fg-choices button', (b) => busy(b, async () => {
      const r = await act({ kind: 'choose', choice: b.dataset.i });
      el.querySelectorAll('.fg-choices button').forEach((x) => { x.disabled = true; });
      b.classList.add(r.ideal ? 'right' : 'wrong');
      el.insertAdjacentHTML('beforeend', `<div class="fg-feedback ${r.ideal ? 'ok' : 'bad'}"><b>${esc(r.outcome)}</b><br>${esc(r.explanation)}<br><span style="font-size:13px">+${r.points} of ${r.best} possible</span></div><button class="btn primary" data-next>${r.done ? 'See my results' : 'Continue'} ${icon('chevron')}</button>`);
      setScore(r.score);
      el.querySelector('[data-next]').onclick = () => drawPlay();
    }));
  },

  price(el, v, out) {
    const r = v.rounds.find((x) => x.guess == null);
    const list = `<div class="list mt">${v.rounds.filter((x) => x.guess != null).map((x) => `<div class="item"><span style="font-size:26px">${esc(x.emoji || '🏷️')}</span><div class="grow"><b>${esc(x.name)}</b><div class="muted" style="font-size:13px">Your guess $${fmt(x.guess)}${x.price != null ? ` · actual $${fmt(x.price)}` : ''}</div></div>${x.won ? '<span class="pill green">Winning</span>' : x.price != null && x.guess > x.price ? '<span class="pill">Over</span>' : ''}</div>`).join('')}</div>`;
    if (!r) { el.innerHTML = out + doneBox('All guesses are in!', `<p class="ink2">${v.reveal === 'end' ? 'Prices are revealed when the game closes.' : 'Closest without going over wins each round. Final standings update as others play.'}</p>${list}`); return; }
    el.innerHTML = `${out}<p class="muted">Round ${v.rounds.indexOf(r) + 1} of ${v.rounds.length}${v.theme ? ` · ${esc(v.theme)}` : ''}</p>
      <div class="center">${r.imageUrl ? `<img class="fg-photo" style="margin:0 auto" src="${esc(r.imageUrl)}">` : `<div style="font-size:90px">${esc(r.emoji || '🏷️')}</div>`}<p class="fg-big">${esc(r.name)}</p><p class="ink2">${esc(r.description || '')}</p></div>
      <form class="row mt" id="pr-g" style="max-width:360px;margin:0 auto"><span class="fg-big">$</span><input class="input grow" name="a" inputmode="decimal" autocomplete="off" placeholder="Your price"><button class="btn primary">Lock it in</button></form>
      <p class="muted center mt" style="font-size:13px">Closest without going over wins ${fmt(v.roundPoints)} points. Exact guess: +${fmt(v.exactBonus)}.</p>${list}`;
    act({ kind: 'open', rid: r.id }, true).catch(() => {});
    const f = el.querySelector('#pr-g'); f.a.focus();
    const go = async () => { const x = await act({ kind: 'guess', rid: r.id, amount: f.a.value || '0.01' }); fb(x.price == null ? 'info' : x.over ? 'bad' : 'ok', x.price == null ? `Guess locked in: $${fmt(x.amount)}` : x.exact ? `🎯 Exactly right! $${fmt(x.price)}` : x.over ? `Over! The actual price is $${fmt(x.price)}.` : `The actual price is $${fmt(x.price)}. You were $${fmt(x.diff)} under.`); drawPlay(); };
    f.onsubmit = (e) => { e.preventDefault(); busy(e.submitter, go); };
    timer(v.timeLimit || null, () => go().catch(() => {}));
  },

  mystery(el, v, out) {
    if (v.done) {
      el.innerHTML = out + doneBox(v.correct ? 'Case solved! 🕵️' : 'Case closed… but not solved', `<div class="fg-feedback ${v.correct ? 'ok' : 'bad'}" style="text-align:left">${esc(v.solution?.explanation || '')}</div><p>Score: <b>${fmt(v.score)}</b></p>`);
      return;
    }
    el.innerHTML = `${out}<span class="pill">${esc(v.difficulty || '')}</span><h2 class="mt">${esc(v.title)}</h2>${v.imageUrl ? `<img class="fg-photo" src="${esc(v.imageUrl)}">` : ''}<p class="ink2">${esc(v.intro)}</p>
      <h3 class="mt">Suspects</h3><div class="fg-grid" style="grid-template-columns:repeat(auto-fill,minmax(160px,1fr))">${v.suspects.map((s) => `<div class="fg-card center">${s.imageUrl ? `<img src="${esc(s.imageUrl)}" style="width:72px;height:72px;border-radius:50%;object-fit:cover;margin:0 auto">` : `<div style="font-size:40px">${esc(s.emoji || '🧑')}</div>`}<b>${esc(s.name)}</b><span class="muted" style="font-size:13px">${esc(s.description)}</span></div>`).join('')}</div>
      <h3 class="mt">Evidence</h3><div class="list">${v.clues.map((c) => c.open ? `<div class="item"><div class="grow"><span class="pill">${esc(c.kind || 'Clue')}</span> <b>${esc(c.title)}</b><div class="ink2 mt">${esc(c.text)}</div>${c.imageUrl ? `<img class="fg-photo" src="${esc(c.imageUrl)}">` : ''}</div></div>`
        : `<div class="item"><div class="grow">🔒 <b>${esc(c.title)}</b><div class="muted" style="font-size:14px">${esc(c.question)}</div><form class="row mt" data-unlock="${c.id}"><input class="input grow" name="a" placeholder="Answer to unlock"><button class="btn sm">Unlock</button></form></div></div>`).join('')}
        ${v.hiddenClues ? `<div class="item muted">🗝️ ${v.hiddenClues} more clue${v.hiddenClues > 1 ? 's' : ''} will appear as you unlock evidence.</div>` : ''}</div>
      ${v.questions.length ? `<h3 class="mt">Detective questions</h3>${v.questions.map((q) => `<div class="ed-sec"><b>${esc(q.q)}</b> <span class="muted">+${q.points}</span><div class="fg-choices">${q.options.map((o, i) => `<button data-q="${q.id}" data-i="${i}" ${q.answered ? 'disabled' : ''} class="${q.answered && i === q.answer ? 'right' : q.answered && i === q.choice ? 'wrong' : ''}">${esc(o)}</button>`).join('')}</div></div>`).join('')}` : ''}
      <h3 class="mt">Make your accusation</h3><p class="muted">You only get one chance.</p><div class="fg-choices">${v.suspects.map((s) => `<button data-accuse="${s.id}">${esc(s.emoji || '🧑')} ${esc(s.name)}</button>`).join('')}</div>`;
    el.querySelectorAll('[data-unlock]').forEach((f) => f.onsubmit = async (e) => { e.preventDefault(); await busy(e.submitter, async () => { const r = await act({ kind: 'unlock', clueId: f.dataset.unlock, answer: f.a.value }); fb(r.ok ? 'ok' : 'bad', r.ok ? `🔓 New evidence: ${esc(r.clue?.title || '')}` : esc(r.message)); drawPlay(); }); });
    wire(el, '[data-q]', (b) => busy(b, async () => { const r = await act({ kind: 'answer', qid: b.dataset.q, choice: b.dataset.i }); fb(r.correct ? 'ok' : 'bad', r.correct ? '✅ Correct!' : '❌ Not quite.'); drawPlay(); }));
    wire(el, '[data-accuse]', (b) => modal({ title: 'Final accusation', body: `<p>Accuse <b>${esc(b.textContent.trim())}</b>? You can't change your answer.</p>`, submitLabel: 'Accuse', onSubmit: async () => { const r = await act({ kind: 'accuse', suspectId: b.dataset.accuse }); fb(r.correct ? 'ok' : 'bad', r.correct ? '🎉 You caught the culprit!' : `The culprit was <b>${esc(r.culprit)}</b>.`); drawPlay(); } }));
    timer(v.remaining, () => fb('info', '⏰ Time bonus is gone, but you can still solve the case.'));
  },

  escape(el, v, out) {
    if (v.done) { el.innerHTML = out + doneBox(v.escaped ? 'You escaped! 🔓' : 'Time is up!', `<p>${v.solved} of ${v.total} puzzles solved · ${v.hints} hint${v.hints === 1 ? '' : 's'} used</p><p>Score: <b>${fmt(v.score)}</b></p>`); return; }
    const byId = Object.fromEntries(v.puzzles.map((p) => [p.id, p]));
    const bg = v.imageUrl ? `background-image:url('${esc(v.imageUrl)}')` : `background:${v.background || 'linear-gradient(160deg,#3651ad,#1b2559)'}`;
    el.innerHTML = `${out}<h2 style="margin-top:0">${esc(v.theme)}</h2><p class="ink2">${esc(v.intro)}</p>
      <div class="er-room" style="${bg}">${v.objects.map((o) => { const p = byId[o.puzzleId] || {}; return `<button class="er-obj ${p.solved ? 'solved' : p.locked ? 'locked' : ''}" style="left:${o.x}%;top:${o.y}%" data-pz="${o.puzzleId}"><b>${esc(o.emoji)}</b>${esc(o.label)}${p.solved ? ' ✓' : p.locked ? ' 🔒' : ''}</button>`; }).join('')}</div>
      <div class="spread mt"><span>${v.solved} / ${v.total} solved · hints cost ${fmt(v.hintCost)} points</span><button class="btn sm danger" data-giveup>Give up</button></div>
      <div class="er-clues">${v.puzzles.filter((p) => p.solved && p.reward).map((p) => `<div class="er-clue"><b>${esc(p.title)}:</b> ${esc(p.reward)}</div>`).join('')}</div>`;
    wire(el, '[data-pz]', (b) => openPuzzle(byId[b.dataset.pz]));
    el.querySelector('[data-giveup]').onclick = () => modal({ title: 'Give up?', body: '<p>You will keep points for puzzles solved so far.</p>', submitLabel: 'Give up', onSubmit: async () => { await act({ kind: 'giveup', puzzleId: v.puzzles[0].id }); drawPlay(); } });
    timer(v.remaining, async () => { await act({ kind: 'giveup', puzzleId: v.puzzles[0].id }).catch(() => {}); fb('bad', '⏰ Time is up!'); drawPlay(); });
    function openPuzzle(p) {
      if (!p) return;
      if (p.locked) return toast(`Locked. Solve first: ${p.needs.join(', ')}`, true);
      if (p.solved) return modal({ title: esc(p.title), body: `<div class="fg-feedback ok">Solved! ${esc(p.reward || '')}</div>`, hideSubmit: true, cancelLabel: 'Close' });
      let order = (p.items || []).slice();
      const orderHtml = () => `<div class="er-order">${order.map((o, i) => `<div><span>${i + 1}. ${esc(o)}</span><button type="button" class="btn sm" data-up="${i}">↑</button><button type="button" class="btn sm" data-down="${i}">↓</button></div>`).join('')}</div>`;
      const body = () => `${p.imageUrl ? `<img class="fg-photo" src="${esc(p.imageUrl)}">` : ''}<p class="ink2">${esc(p.prompt)}</p>
        ${p.kind === 'choice' ? `<div class="fg-choices">${p.options.map((o) => `<label class="row"><input type="radio" name="ans" value="${esc(o)}"> ${esc(o)}</label>`).join('')}</div>`
        : p.kind === 'order' ? orderHtml()
        : p.kind === 'match' ? p.left.map((l) => field(l, select(`m:${l}`, [['', 'Choose…'], ...p.right]))).join('')
        : field(p.kind === 'code' ? 'Code' : 'Answer', input('ans', '', `autocomplete="off" ${p.kind === 'code' ? 'inputmode="text" style="font-family:monospace;font-size:22px;letter-spacing:6px"' : ''}`))}
        <div class="hint-area">${p.hint ? `<div class="er-clue">💡 ${esc(p.hint)}</div>` : p.hasHint ? `<button type="button" class="btn sm" data-hint>Buy a hint (−${fmt(v.hintCost)} pts)</button>` : ''}</div><p class="err" style="color:var(--red)"></p>`;
      const m = modal({ title: `${esc(p.title)}`, body: body(), submitLabel: 'Try it', onSubmit: async (vals, form) => {
        const ans = p.kind === 'order' ? order : p.kind === 'match' ? Object.fromEntries(p.left.map((l) => [l, vals[`m:${l}`]])) : vals.ans;
        const r = await act({ kind: 'solve', puzzleId: p.id, answer: ans });
        if (!r.correct) { form.querySelector('.err').textContent = '❌ Not quite. Try again.'; return false; }
        fb('ok', `🔓 ${esc(p.title)} solved! ${esc(r.reward || '')}`); drawPlay();
      } });
      const rewire = () => {
        m.el.querySelectorAll('[data-up],[data-down]').forEach((b) => b.onclick = () => { const i = +(b.dataset.up ?? b.dataset.down); const j = b.dataset.up != null ? i - 1 : i + 1; if (j < 0 || j >= order.length) return; [order[i], order[j]] = [order[j], order[i]]; m.el.querySelector('.er-order').outerHTML = orderHtml(); rewire(); });
        m.el.querySelector('[data-hint]')?.addEventListener('click', async () => { const r = await act({ kind: 'hint', puzzleId: p.id }); p.hint = r.hint; m.el.querySelector('.hint-area').innerHTML = `<div class="er-clue">💡 ${esc(r.hint)}</div>`; });
      };
      rewire();
    }
  },

  spot(el, v, out) {
    if (v.done) {
      el.innerHTML = out + doneBox(`Found ${v.found.length} of ${v.count}`, `<p>Score: <b>${fmt(v.score)}</b></p>`) + `<div class="sp-pair">${[v.imageA, v.imageB].map((src) => `<div class="sp-img"><img src="${esc(src)}">${(v.all || []).map((d) => `<span class="sp-ring show" style="left:${d.x}%;top:${d.y}%;width:${d.r * 2}%;aspect-ratio:1"></span>`).join('')}</div>`).join('')}</div>`;
      return;
    }
    el.innerHTML = `${out}<div class="spread mb"><b>Found ${v.found.length} of ${v.count}</b><span class="muted">Wrong clicks cost ${v.penaltySeconds}s</span></div>
      <div class="sp-pair">${[v.imageA, v.imageB].map((src) => `<div class="sp-img"><img src="${esc(src)}" draggable="false">${v.found.map((d) => `<span class="sp-ring" style="left:${d.x}%;top:${d.y}%;width:${d.r * 2}%;aspect-ratio:1"></span>`).join('')}</div>`).join('')}</div>`;
    el.querySelectorAll('.sp-img').forEach((box) => box.addEventListener('click', async (e) => {
      const rect = box.getBoundingClientRect();
      const x = ((e.clientX - rect.left) / rect.width) * 100, y = ((e.clientY - rect.top) / rect.height) * 100;
      const r = await act({ kind: 'click', x: Math.round(x * 10) / 10, y: Math.round(y * 10) / 10 }).catch(() => null);
      if (!r) return;
      if (r.hit) { drawPlay(); return; }
      if (r.timeUp) { fb('bad', '⏰ Time is up!'); drawPlay(); return; }
      const ring = document.createElement('span'); ring.className = 'sp-ring miss'; Object.assign(ring.style, { left: `${x}%`, top: `${y}%`, width: '6%', aspectRatio: '1' });
      box.appendChild(ring); setTimeout(() => ring.remove(), 600);
      const t = document.getElementById('fg-timer'); stopTimers(); timer(Math.max(0, parseRemaining(t) - r.penalty), timeUp);
    }));
    const timeUp = async () => { await act({ kind: 'timeout' }).catch(() => {}); fb('bad', '⏰ Time is up!'); drawPlay(); };
    timer(v.remaining, timeUp);
  },

  puzzle(el, v, out) {
    const n = v.rows * v.cols;
    const img = new Image();
    img.onload = () => draw(img.naturalWidth / img.naturalHeight || 1.5);
    img.onerror = () => draw(1.5);
    img.src = v.imageUrl;
    function draw(ratio) {
      const W = Math.min(520, (el.clientWidth || 600) - 20), H = W / ratio, pw = W / v.cols, ph = H / v.rows;
      const placed = new Set(v.placed);
      const pieceStyle = (i) => `width:${pw}px;height:${ph}px;background-image:url('${esc(v.imageUrl)}');background-size:${W}px ${H}px;background-position:-${(i % v.cols) * pw}px -${Math.floor(i / v.cols) * ph}px`;
      const tray = shuffleOnce(`pz:${G.id}`, [...Array(n).keys()]).filter((i) => !placed.has(i));
      if (v.done) { el.innerHTML = out + doneBox(v.collaborative ? 'The company puzzle is complete!' : `Puzzle complete in ${v.moves} moves`, `<p>Score: <b>${fmt(v.score)}</b></p><img class="fg-photo" style="margin:0 auto" src="${esc(v.imageUrl)}">`); return; }
      el.innerHTML = `${out}<div class="spread mb"><b>${placed.size} of ${n} pieces placed</b><span class="muted">${v.collaborative ? `${v.contributors} people helping · ` : ''}${v.moves} moves</span>${v.collaborative ? '<button class="btn sm" data-refresh>Refresh</button>' : ''}</div>
        <div class="pz-wrap"><div class="pz-board" style="grid-template-columns:repeat(${v.cols},${pw}px)">${[...Array(n).keys()].map((i) => `<div class="pz-slot" data-slot="${i}" style="width:${pw}px;height:${ph}px">${placed.has(i) ? `<div style="${pieceStyle(i)}"></div>` : ''}</div>`).join('')}</div>
        <div class="pz-tray">${tray.map((i) => `<div class="pz-piece" draggable="true" data-piece="${i}" style="${pieceStyle(i)}"></div>`).join('')}</div></div>
        <p class="muted mt" style="font-size:13px">Drag a piece onto the board, or tap a piece and then tap where it goes.</p>`;
      let picked = null;
      const place = async (piece, slot) => { const r = await act({ kind: 'place', piece, slot }).catch(() => null); if (!r) return; if (!r.ok) { toast('Not there. Try another spot!', true); setScore(G.view.score); } v = G.view; draw(ratio); };
      el.querySelectorAll('.pz-piece').forEach((p) => {
        p.addEventListener('dragstart', (e) => e.dataTransfer.setData('text/plain', p.dataset.piece));
        p.addEventListener('click', () => { el.querySelectorAll('.pz-piece.pick').forEach((x) => x.classList.remove('pick')); picked = p.dataset.piece; p.classList.add('pick'); });
      });
      el.querySelectorAll('.pz-slot').forEach((s) => {
        s.addEventListener('dragover', (e) => { e.preventDefault(); s.classList.add('over'); });
        s.addEventListener('dragleave', () => s.classList.remove('over'));
        s.addEventListener('drop', (e) => { e.preventDefault(); s.classList.remove('over'); place(e.dataTransfer.getData('text/plain'), s.dataset.slot); });
        s.addEventListener('click', () => { if (picked != null) place(picked, s.dataset.slot); });
      });
      el.querySelector('[data-refresh]')?.addEventListener('click', async () => { G = await fgapi(`/games/${G.id}`); drawPlay(); });
    }
    if (!v.collaborative) timer(v.timeLimit ? Math.max(0, v.timeLimit - (Date.now() - new Date(G.my?.startedAt || Date.now())) / 1000) : null, () => toast('Time bonus is gone, but you can still finish!'));
  },

  memory(el, v, out) {
    if (v.done) { el.innerHTML = out + doneBox(`All pairs matched in ${v.moves} moves!`, `<p>Score: <b>${fmt(v.score)}</b></p>`); return; }
    const cols = v.count <= 12 ? 4 : v.count <= 20 ? 5 : 6;
    const faceHtml = (f) => f.imageUrl ? `<img src="${esc(f.imageUrl)}" alt="">` : (f.label || '').length > 3 ? `<small>${esc(f.label)}</small>` : esc(f.label);
    el.innerHTML = `${out}<div class="spread mb"><b>${v.matched} of ${v.pairs} pairs</b><span class="muted">${v.moves} moves</span></div>
      <div class="mm-grid" style="grid-template-columns:repeat(${cols},1fr)">${v.faces.map((f, i) => `<button class="mm-card ${f ? 'up done' : ''}" data-i="${i}" ${f ? 'disabled' : ''}>${f ? faceHtml(f) : '?'}</button>`).join('')}</div>`;
    let lock = false;
    wire(el, '.mm-card:not([disabled])', async (b) => {
      if (lock || b.classList.contains('up')) return;
      lock = true;
      const r = await act({ kind: 'flip', index: +b.dataset.i }).catch(() => null);
      if (!r) { lock = false; return; }
      b.classList.add('up'); b.innerHTML = faceHtml(r.face);
      if (r.other == null) { lock = false; return; }
      setScore(G.view.score);
      if (r.match || r.done) { setTimeout(() => { lock = false; drawPlay(); }, 350); return; }
      setTimeout(() => { lock = false; drawPlay(); }, 850);
    });
    timer(v.timeLimit ? Math.max(0, v.timeLimit - (Date.now() - new Date(G.my?.startedAt || Date.now())) / 1000) : null, () => toast('Time bonus is gone, but keep going!'));
  },

  wordsearch(el, v, out) {
    const foundCells = new Set((v.done ? v.all || v.found : v.found).flatMap((f) => f.cells.map(([r, c]) => `${r},${c}`)));
    const size = v.grid.length;
    el.innerHTML = `${out}<div class="ws-wrap"><div class="ws-grid" style="grid-template-columns:repeat(${size},auto)">${v.grid.map((row, r) => [...row].map((ch, c) => `<span data-r="${r}" data-c="${c}" class="${foundCells.has(`${r},${c}`) ? 'found' : ''}">${ch}</span>`).join('')).join('')}</div>
      <div class="ws-words"><b>${v.found.length} / ${v.words.length} found</b>${v.words.map((w) => `<span class="${v.found.some((f) => f.word === w) ? 'done' : ''}">${esc(w)}</span>`).join('')}${v.done ? '' : '<button class="btn sm mt" data-finish>I\'m done</button>'}</div></div>
      ${v.done ? doneBox(`Score: ${fmt(v.score)}`) : '<p class="muted mt" style="font-size:13px">Tap the first letter of a word, then its last letter.</p>'}`;
    if (v.done) return;
    let start = null;
    wire(el, '.ws-grid span', async (s) => {
      const rc = [+s.dataset.r, +s.dataset.c];
      if (!start) { start = rc; s.classList.add('sel'); return; }
      const r = await act({ kind: 'find', start, end: rc }).catch(() => null);
      start = null;
      if (r?.ok) { fb('ok', `✅ ${esc(r.word)}`); drawPlay(); } else { el.querySelectorAll('.ws-grid .sel').forEach((x) => x.classList.remove('sel')); toast('No word there. Try again!', true); }
    });
    el.querySelector('[data-finish]').onclick = (e) => busy(e.target, async () => { await act({ kind: 'finish' }); drawPlay(); });
    timer(v.remaining, async () => { await act({ kind: 'finish' }).catch(() => {}); fb('bad', '⏰ Time is up!'); drawPlay(); });
  },

  scavenger(el, v, out) {
    el.innerHTML = `${out}<div class="spread mb"><b>${v.approved} of ${v.items.length} approved</b><span class="muted">${v.review ? 'An admin reviews each submission.' : ''} Complete them all for +${fmt(v.completeBonus)}</span></div>
      <div class="list">${v.items.map((it) => `<div class="item" style="align-items:flex-start"><div class="grow"><b>${esc(it.title)}</b> <span class="pill yellow">+${fmt(it.points)}</span> ${it.status ? `<span class="pill ${it.status === 'approved' ? 'green' : it.status === 'pending' ? 'blue' : ''}">${esc({ approved: 'Approved', pending: 'Waiting for review', rejected: 'Not accepted', removed: 'Removed' }[it.status] || it.status)}</span>` : ''}
        <div class="muted" style="font-size:14px">${esc(it.clue || '')}</div>${it.imageUrl ? `<img class="fg-photo" src="${esc(it.imageUrl)}">` : ''}${it.photo ? `<img class="fg-photo" src="${esc(it.photo)}">` : ''}${it.text ? `<div class="mt">“${esc(it.text)}”</div>` : ''}${it.note ? `<div class="muted">Reviewer: ${esc(it.note)}</div>` : ''}
        ${!it.status || it.status === 'rejected' ? `<form class="mt" data-item="${it.id}">${it.proof === 'photo' ? photoInput() : ''}${it.proof !== 'none' ? `<input class="input mt" name="text" placeholder="${it.proof === 'text' ? 'Tell us what you did' : 'Add a note (optional)'}" maxlength="300">` : ''}<button class="btn primary sm mt">Submit</button></form>` : ''}</div></div>`).join('')}</div>
      ${v.done ? doneBox('Hunt complete!', `<p>Score: <b>${fmt(v.score)}</b></p>`) : ''}`;
    el.querySelectorAll('[data-item]').forEach((f) => f.onsubmit = async (e) => { e.preventDefault(); await busy(e.submitter, async () => { const photo = await readPhoto(f); const r = await act({ kind: 'submit', itemId: f.dataset.item, photo, text: f.text?.value || '' }); fb('ok', r.status === 'pending' ? '📸 Submitted! Waiting for review.' : '✅ Done!'); drawPlay(); }); });
  },

  caption(el, v, out) {
    const pic = `<img class="fg-photo" style="max-height:340px;margin:0 auto" src="${esc(v.imageUrl)}"><p class="fg-big center mt">${esc(v.prompt || 'Write a caption!')}</p>`;
    if (v.phase === 'submit') {
      const left = (v.maxPerPerson || 1) - v.mine.filter((m) => !['rejected', 'removed'].includes(m.status)).length;
      el.innerHTML = `${out}${pic}${v.mine.length ? `<div class="list mt">${v.mine.map((m) => `<div class="item"><div class="grow">“${esc(m.text)}”</div><span class="pill ${m.status === 'approved' ? 'green' : 'yellow'}">${esc({ approved: 'Entered', pending: 'Waiting for approval', rejected: 'Not approved', removed: 'Removed' }[m.status])}</span></div>`).join('')}</div>` : ''}
        ${left > 0 ? `<form class="row mt" id="cp-f"><input class="input grow" name="t" maxlength="200" placeholder="Your caption…"><button class="btn primary">Submit</button></form>` : '<p class="muted mt">You’re in! Voting opens when submissions close.</p>'}<p class="muted mt" style="font-size:13px">${v.entries} caption${v.entries === 1 ? '' : 's'} entered so far.</p>`;
      el.querySelector('#cp-f')?.addEventListener('submit', async (e) => { e.preventDefault(); await busy(e.submitter, async () => { const r = await act({ kind: 'caption', text: e.target.t.value }); fb('ok', r.status === 'pending' ? 'Submitted! An admin will approve it before voting.' : '✅ Caption entered!'); drawPlay(); }); });
      return;
    }
    const list = (v.captions || []).map((c) => `<div class="item"><div class="grow">“${esc(c.text)}”${v.phase === 'results' ? `<div class="muted" style="font-size:13px">by ${esc(c.by)}</div>` : ''}</div>${v.phase === 'results' ? `<b>${c.votes} vote${c.votes === 1 ? '' : 's'}</b>` : c.mine ? '<span class="pill">Yours</span>' : `<button class="btn sm ${c.voted ? 'primary' : ''}" data-vote="${c.id}">${c.voted ? '★ Voted' : 'Vote'}</button><button class="linkbtn" title="Report" data-report="${c.id}">⚑</button>`}</div>`).join('');
    el.innerHTML = `${out}${pic}<h3 class="mt">${v.phase === 'results' ? 'Results' : 'Vote for your favorite'}</h3><div class="list">${list || empty('💬', 'No captions')}</div>`;
    wire(el, '[data-vote]', (b) => busy(b, async () => { await act({ kind: 'vote', subId: b.dataset.vote }); drawPlay(); }));
    wire(el, '[data-report]', (b) => reportModal({ kind: 'report', subId: b.dataset.report }));
  },

  whosthat(el, v, out) {
    if (v.phase === 'collect') {
      const left = (v.maxFacts || 1) - v.mine.filter((m) => !['rejected', 'removed'].includes(m.status)).length;
      el.innerHTML = `${out}<p class="fg-big">Share a surprising fact about yourself</p><p class="ink2">Facts are shown without names and coworkers guess who it is. ${v.submitted} ${v.submitted === 1 ? 'person has' : 'people have'} shared so far.</p>
        ${v.mine.length ? `<div class="list">${v.mine.map((m) => `<div class="item"><div class="grow">“${esc(m.text)}” ${m.theme ? `<span class="pill">${esc(m.theme)}</span>` : ''}</div><span class="pill ${m.status === 'approved' ? 'green' : 'yellow'}">${esc({ approved: 'In', pending: 'Waiting for approval', rejected: 'Not approved', removed: 'Removed' }[m.status])}</span></div>`).join('')}</div>` : ''}
        ${v.optedOut ? '<div class="fg-feedback info">You opted out of sharing. You can still guess when the game starts, or share a fact to opt back in.</div>' : ''}
        ${left > 0 ? `<form id="wt-f" class="mt">${v.themes?.length ? field('Theme', select('theme', [['', 'Any'], ...v.themes])) : ''}${field('Your fact', textarea('t', '', 'maxlength="200" placeholder="I once appeared on a television game show." required'))}<button class="btn primary">Share it</button> ${v.optedOut ? '' : '<button type="button" class="btn" data-optout>I’d rather not share</button>'}</form>` : ''}`;
      el.querySelector('#wt-f')?.addEventListener('submit', async (e) => { e.preventDefault(); await busy(e.submitter, async () => { await act({ kind: 'fact', text: e.target.t.value, theme: e.target.theme?.value || '' }); fb('ok', 'Thanks! Your fact is in.'); drawPlay(); }); });
      el.querySelector('[data-optout]')?.addEventListener('click', (e) => busy(e.target, async () => { await act({ kind: 'optout' }); drawPlay(); }));
      return;
    }
    if (v.phase === 'review') { el.innerHTML = `${out}${empty('🙋', 'Facts are being reviewed. Guessing starts soon!')}`; return; }
    el.innerHTML = `${out}<div class="spread mb"><b>Who's that?</b><span class="fg-score">${fmt(v.score)} pts</span></div>${(v.round || []).map((f, i) => `<div class="ed-sec"><div class="muted">Fact ${i + 1}${f.theme ? ` · ${esc(f.theme)}` : ''}</div><p class="fg-big" style="font-size:19px">“${esc(f.text)}”</p>
      ${f.own ? '<span class="pill">This one is yours!</span>' : `<div class="fg-choices" style="grid-template-columns:1fr 1fr">${f.options.map((o) => `<button data-f="${f.factId}" data-u="${o.id}" ${f.guess ? 'disabled' : ''} class="${f.answer && o.id === f.answer.id ? 'right' : f.guess === o.id ? 'wrong' : ''}">${esc(o.name)}</button>`).join('')}</div>`}</div>`).join('') || empty('🙋', 'No facts this round')}
      ${v.done ? doneBox(`You scored ${fmt(v.score)}`) : ''}`;
    wire(el, '[data-f]', (b) => busy(b, async () => { const r = await act({ kind: 'guess', factId: b.dataset.f, userId: b.dataset.u }); fb(r.correct ? 'ok' : 'bad', r.correct ? '✅ You got it!' : '❌ Nope!'); drawPlay(); }));
  },

  thisorthat(el, v, out) {
    el.innerHTML = `${out}${v.theme ? `<p class="muted">${esc(v.theme)}</p>` : ''}${v.questions.map((q) => {
      const side = (k) => { const o = q[k]; return `<button data-q="${q.id}" data-c="${k}" class="${q.vote === k ? 'sel' : ''}" ${q.vote ? 'disabled' : ''}>${o.imageUrl ? `<img src="${esc(o.imageUrl)}">` : `<span class="e">${esc(o.emoji || '')}</span>`}${esc(o.label)}</button>`; };
      const t = q.tally;
      return `<div class="ed-sec">${q.q ? `<b>${esc(q.q)}</b>` : ''}<div class="tt-q mt">${side('a')}<span class="or">OR</span>${side('b')}</div>
        ${!q.vote && v.predict ? `<label class="row mt muted" style="font-size:14px">Bonus: which will most people pick? <select class="input" style="width:auto" data-predict="${q.id}"><option value="">Skip</option><option value="a">${esc(q.a.label)}</option><option value="b">${esc(q.b.label)}</option></select></label>` : ''}
        ${t ? `<div class="tt-bar">${t.total ? `<span style="flex:${t.a || 0.001};background:var(--orange)">${Math.round((t.a / t.total) * 100)}%</span><span style="flex:${t.b || 0.001};background:var(--navy-600)">${Math.round((t.b / t.total) * 100)}%</span>` : ''}</div><div class="muted" style="font-size:12px">${t.total} vote${t.total === 1 ? '' : 's'}${q.voters ? ` · ${esc(q.a.label)}: ${esc(q.voters.a.join(', ') || '—')} · ${esc(q.b.label)}: ${esc(q.voters.b.join(', ') || '—')}` : ''}</div>` : q.vote ? '<p class="muted">Results appear when voting closes.</p>' : ''}
        ${q.commentList ? `<div class="list mt">${q.commentList.map((c) => `<div class="item" style="font-size:14px"><div class="grow"><b>${esc(c.by)}</b> ${esc(c.text)}</div><button class="linkbtn" data-report="${c.id}" title="Report">⚑</button></div>`).join('')}</div><form class="row mt" data-comment="${q.id}"><input class="input grow" name="t" placeholder="Add a comment" maxlength="300"><button class="btn sm">Post</button></form>` : ''}</div>`;
    }).join('')}${v.done ? `<p class="center muted">All votes in! ${fmt(v.score)} points so far.</p>` : ''}`;
    wire(el, '[data-c]', (b) => busy(b, async () => { const predict = el.querySelector(`[data-predict="${b.dataset.q}"]`)?.value || ''; await act({ kind: 'vote', qid: b.dataset.q, choice: b.dataset.c, predict }); drawPlay(); }));
    el.querySelectorAll('[data-comment]').forEach((f) => f.onsubmit = async (e) => { e.preventDefault(); await busy(e.submitter, async () => { await act({ kind: 'comment', qid: f.dataset.comment, text: f.t.value }); drawPlay(); }); });
    wire(el, '[data-report]', (b) => reportModal({ kind: 'report', subId: b.dataset.report }));
  },

  bingo(el, v, out) {
    el.innerHTML = `${out}<div class="spread mb"><b>${v.bingo ? '🎉 BINGO!' : `Goal: ${esc({ line: 'any line', 'two-lines': 'two lines', x: 'both diagonals', corners: 'four corners', blackout: 'the whole card' }[v.pattern] || v.pattern)}`}</b><span class="muted">${v.lines} line${v.lines === 1 ? '' : 's'} · +${v.points.square} per square, +${v.points.line} per line, +${v.points.blackout} full card</span></div>
      <div class="bg-card" style="grid-template-columns:repeat(${v.size},1fr)">${v.card.map((s) => `<button class="bg-sq ${s.marked ? 'on' : s.pending ? 'wait' : ''}" data-sq="${s.id}" ${s.marked || s.pending || s.id === 'free' ? 'disabled' : ''}>${s.emoji ? `<span class="e">${esc(s.emoji)}</span>` : ''}${esc(s.text)}${s.pending ? '<small>waiting</small>' : s.proof && s.proof !== 'none' && !s.marked ? `<small>${s.proof === 'photo' ? '📷' : '✏️'}</small>` : ''}</button>`).join('')}</div>`;
    wire(el, '[data-sq]', (b) => {
      const s = v.card.find((x) => x.id === b.dataset.sq);
      const go = async (extra = {}) => { const r = await act({ kind: 'mark', squareId: s.id, ...extra }); fb(r.pending ? 'info' : 'ok', r.pending ? 'Submitted for review.' : r.bingo && !v.bingo ? '🎉 BINGO!' : '✅ Marked!'); drawPlay(); };
      if (!s.proof || s.proof === 'none') return modal({ title: esc(s.text), body: '<p>Did you do it? Mark this square.</p>', submitLabel: 'Mark it', onSubmit: () => go() });
      modal({ title: esc(s.text), body: `${s.proof === 'photo' ? field('Photo proof', photoInput()) : ''}${field(s.proof === 'text' ? 'How did you do it?' : 'Note (optional)', input('text', '', 'maxlength="300"'))}`, submitLabel: 'Submit',
        onSubmit: async (vals, form) => go({ photo: await readPhoto(form), text: vals.text }) });
    });
  },

  race(el, v, out) {
    const cur = v.checkpoints.find((c) => !c.done && !c.locked && !c.bonus) || v.checkpoints.find((c) => !c.done && !c.locked);
    el.innerHTML = `${out}<h3 style="margin-top:0">${esc(v.theme || 'The race is on!')}</h3>
      <div class="ed-sec"><b>Race standings</b>${v.teams.map((t) => `<div class="rc-lane"><span style="min-width:130px;font-weight:${t.mine ? 800 : 600}">${t.finished ? '🏁' : '🏃'} ${esc(t.name)}</span><div class="bar"><span style="width:${(t.progress / v.total) * 100}%"></span></div><span class="muted">${t.progress}/${v.total}</span></div>`).join('')}</div>
      ${v.done ? doneBox('You crossed the finish line! 🏁', `<p>Score: <b>${fmt(v.score)}</b>. Finish bonuses: ${v.finishBonus.map((b, i) => `${['1st', '2nd', '3rd'][i] || `#${i + 1}`} +${b}`).join(', ')}</p>`) : ''}
      <div class="rc-track">${v.checkpoints.map((c, i) => `<div class="rc-cp ${c.done ? 'done' : c.locked ? 'locked' : c === cur ? 'cur' : ''}"><div class="spread"><b>${c.done ? '✅' : c.locked ? '🔒' : '📍'} Checkpoint ${i + 1}: ${esc(c.title)}</b><span class="pill yellow">${c.bonus ? 'Bonus · ' : ''}+${c.points}</span></div>
        ${!c.done && !c.locked ? `<p class="ink2">${esc(c.prompt || '')}</p>${c.imageUrl ? `<img class="fg-photo" src="${esc(c.imageUrl)}">` : ''}${cpForm(c)}` : ''}</div>`).join('')}</div>`;
    el.querySelectorAll('[data-cp]').forEach((f) => f.onsubmit = async (e) => { e.preventDefault(); await busy(e.submitter, async () => {
      const c = v.checkpoints.find((x) => x.id === f.dataset.cp);
      const answer = f.querySelector('[name=ans]:checked')?.value ?? f.ans?.value ?? '';
      const photo = c.kind === 'photo' ? await readPhoto(f) : '';
      const r = await act({ kind: 'solve', cpId: c.id, answer, photo });
      fb(r.correct ? 'ok' : 'bad', r.correct ? (r.finished ? '🏁 Finished!' : '✅ Checkpoint complete! On to the next one.') : `❌ Not quite (attempt ${r.attempts}). Try again!`); drawPlay();
    }); });
    function cpForm(c) {
      if (c.kind === 'trivia' || c.kind === 'scenario') return `<form data-cp="${c.id}"><div class="fg-choices">${(c.options || []).map((o, i) => `<label class="row"><input type="radio" name="ans" value="${i}" required> ${esc(o)}</label>`).join('')}</div><button class="btn primary sm">Submit</button></form>`;
      if (c.kind === 'scramble') return `<form data-cp="${c.id}"><p class="fg-big center" style="letter-spacing:8px">${esc(c.scrambled || '')}</p><div class="row"><input class="input grow" name="ans" autocomplete="off" placeholder="Unscrambled word" required><button class="btn primary sm">Submit</button></div></form>`;
      if (c.kind === 'photo') return `<form data-cp="${c.id}">${photoInput()}<button class="btn primary sm mt">Submit photo</button></form>`;
      return `<form data-cp="${c.id}"><textarea class="input" name="ans" maxlength="300" required placeholder="Your team's answer"></textarea><button class="btn primary sm mt">Submit</button></form>`;
    }
  },

  story(el, v, out) {
    el.innerHTML = `${out}<div class="fg-howto"><b>${esc(v.theme || 'Story')} · ${v.phase === 'write' ? `add one sentence (max ${v.wordLimit} words) when you can` : v.phase === 'vote' ? `vote for the ${esc(v.voteCategory || 'best story').toLowerCase()}` : 'final results'}</b><div class="muted" style="font-size:13px">Every sentence is screened for inappropriate language before it appears. Use ⚑ to report anything that slips through.</div></div>
      ${v.stories.map((st) => `<div class="ed-sec"><div class="spread"><b>${esc(st.title)}</b><span class="pill ${st.done ? 'green' : 'blue'}">${st.done ? 'Finished' : `${st.count} / ${v.length} sentences`}</span></div>
        <div class="st-story mt"><span class="st-prompt">${esc(v.prompt)}</span> ${st.sentences.map((s) => `<span class="s">${esc(s.text)}<span class="by">— ${esc(s.by)}</span>${s.mine || s.reported ? '' : `<button data-report="${st.id}:${s.id}" title="Report">⚑</button>`}</span> `).join('')}</div>
        ${v.phase === 'write' && !st.done ? (st.canAdd ? `<form class="mt" data-add="${st.id}"><textarea class="input" name="t" rows="2" maxlength="300" placeholder="Add the next sentence…"></textarea><div class="spread mt"><span class="muted" data-wc style="font-size:12px">0 / ${v.wordLimit} words</span><button class="btn primary sm">Add sentence</button></div></form>`
          : `<p class="muted mt" style="font-size:14px">${st.turn ? (st.turn.mine ? 'Your turn!' : `Waiting for ${esc(st.turn.name)}.`) : st.myCount >= v.perPerson ? `You've added your ${v.perPerson} sentences.` : 'Let someone else add the next sentence, then jump back in.'}</p>`) : ''}
        ${v.phase === 'vote' ? `<button class="btn ${st.myVote ? 'primary' : ''} sm mt" data-vote="${st.id}">${st.myVote ? '★ Your vote' : 'Vote for this story'}</button>` : ''}${v.phase === 'results' ? `<p class="mt"><b>${st.votes} vote${st.votes === 1 ? '' : 's'}</b></p>` : ''}</div>`).join('')}`;
    el.querySelectorAll('[data-add]').forEach((f) => {
      const wc = f.querySelector('[data-wc]');
      f.t.addEventListener('input', () => { const n = f.t.value.trim() ? f.t.value.trim().split(/\s+/).length : 0; wc.textContent = `${n} / ${v.wordLimit} words`; wc.style.color = n > v.wordLimit ? 'var(--red)' : ''; });
      f.onsubmit = async (e) => { e.preventDefault(); await busy(e.submitter, async () => { await act({ kind: 'add', storyId: f.dataset.add, text: f.t.value }); fb('ok', '✍️ Added to the story!'); drawPlay(); }); };
    });
    wire(el, '[data-vote]', (b) => busy(b, async () => { await act({ kind: 'vote', storyId: b.dataset.vote }); drawPlay(); }));
    wire(el, '[data-report]', (b) => { const [storyId, sentenceId] = b.dataset.report.split(':'); reportModal({ kind: 'report', storyId, sentenceId }); });
  },
};

function reportModal(body) {
  modal({ title: 'Report content', body: field('What is wrong with it?', select('reason', ['Offensive or inappropriate', 'Harassment or bullying', 'Hateful', 'Spam', 'Other'])), submitLabel: 'Report',
    onSubmit: async (v) => { const r = await act({ ...body, reason: v.reason }); toast(r.message || 'Reported'); drawPlay(); } });
}
function parseRemaining(t) { const m = (t?.textContent || '').match(/(?:(\d+)m\s*)?(\d+)s/); return m ? (+(m[1] || 0)) * 60 + +m[2] : 0; }
const shuffled = {};
function shuffleOnce(key, arr) {
  if (!shuffled[key] || shuffled[key].length !== arr.length) { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } shuffled[key] = a; }
  return shuffled[key];
}
