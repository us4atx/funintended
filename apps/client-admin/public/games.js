// Fun & Games on the management site: create, customize, schedule and run games, review submissions,
// set point awards and see reports. app.js hands the #/games routes to gamesAdmin().
import { esc, fmt, fmtDate, timeAgo, icon, toast, modal, field, input, textarea, select, toggle, empty, hero } from './shared/fi.js';
import { fgapi, uploadImage, MODE_LABEL, PHASE_LABEL, statusPill, when, duration, gameArt } from './shared/fg.js';

let ENV = {}; // { isAdmin }
let A = null; // admin bootstrap
let draft = null; // game being edited
const rootEl = () => document.getElementById('fg-admin');

export function gamesAdmin(tab = '', id = '', env = {}) {
  ENV = env;
  setTimeout(() => mount(tab || 'games', id), 0);
  return `<div id="fg-admin" class="fg"><section class="card panel"><div class="muted">Loading Fun &amp; Games…</div></section></div>`;
}
async function load() { A = await fgapi('/admin'); return A; }
async function mount(tab, id) {
  const el = rootEl(); if (!el) return;
  try {
    await load();
    if (tab === 'edit' && id) return editPage(el, id);
    if (tab === 'report' && id) return reportPage(el, id);
    const pages = { games: gamesPage, library: libraryPage, review: reviewPage, reports: reportsPage, settings: settingsPage };
    (pages[tab] || gamesPage)(el);
  } catch (e) { el.innerHTML = `<section class="card panel">${empty('⚠️', e.message)}</section>`; console.error(e); }
}
const go = (hash) => { if (location.hash === hash) mount(...hash.replace('#/games/', '').split('/')); else location.hash = hash; };
function tabs(on) {
  const pending = A.overview.pending.length;
  const t = [['games', 'Games'], ['library', 'Game Library'], ['review', `Review${pending ? ` (${pending})` : ''}`], ['reports', 'Reports'], ['settings', 'Points & Settings']];
  return `${hero({ title: 'Fun &amp; Games', subtitle: 'Launch games, set the rules and rewards, and see who’s playing.', action: `<button class="btn primary big" data-new>${icon('plus')} New game</button>` })}
  <div class="tabs">${t.map(([k, l]) => `<button class="${on === k ? 'on' : ''}" onclick="location.hash='#/games/${k}'">${l}</button>`).join('')}</div>`;
}
function wireCommon(el) { el.querySelector('[data-new]')?.addEventListener('click', () => newGameModal()); }

// ---------- games list ----------
function gamesPage(el) {
  const by = (sts) => A.games.filter((g) => sts.includes(g.statusNow));
  const row = (g) => `<tr><td><div class="row">${gameArt(g, 'sq')}<div><a href="#/games/edit/${g.id}"><b>${esc(g.title)}</b></a><div class="muted" style="font-size:12px">${esc(g.typeName)} · ${esc(MODE_LABEL[g.mode])}${g.department ? ` · ${esc(g.department)} only` : ''}</div></div></div></td>
    <td>${statusPill(g.statusNow)}${g.phase && g.statusNow !== 'closed' ? `<div class="muted" style="font-size:12px">${esc(PHASE_LABEL[g.phase] || g.phase)}</div>` : ''}</td>
    <td class="muted" style="font-size:13px">${g.startAt ? `Opens ${when(g.startAt)}<br>` : ''}${g.endAt ? `Ends ${when(g.endAt)}` : g.statusNow === 'live' ? 'No end date' : ''}</td>
    <td>${g.players}</td><td>${g.pending ? `<a class="pill yellow" href="#/games/review">${g.pending} to review</a>` : ''}</td>
    <td><div class="row" style="justify-content:flex-end"><a class="btn sm" href="#/games/edit/${g.id}">${icon('edit')} Edit</a><a class="btn sm" href="#/games/report/${g.id}">${icon('chart')}</a></div></td></tr>`;
  const table = (title, list, note) => `<section class="card panel"><div class="card-head"><h2>${title}</h2><span class="pill">${list.length}</span></div>${list.length ? `<div class="table-wrap"><table class="table"><thead><tr><th>Game</th><th>Status</th><th>Schedule</th><th>Players</th><th></th><th></th></tr></thead><tbody>${list.map(row).join('')}</tbody></table></div>` : `<p class="muted">${note}</p>`}</section>`;
  const t = A.overview.totals;
  el.innerHTML = `${tabs('games')}
  <div class="stat-row">${[['Live games', t.live], ['Players', `${t.players} of ${t.employees}`], ['Participation', `${t.participation}%`], ['Games completed', t.completed], ['Points paid', fmt(t.pointsAwarded)]].map(([k, v]) => `<div class="card stat"><div class="k">${k}</div><div class="v">${v}</div></div>`).join('')}</div>
  ${t.pointsUnpaid ? `<div class="card" style="border-left:4px solid var(--red)"><b>${fmt(t.pointsUnpaid)} game points could not be paid</b> because the company points bank was empty. Add points to the bank to keep game rewards flowing.</div>` : ''}
  ${table('Live and coming up', by(['live', 'upcoming']), 'Nothing running. Click “New game” to launch one.')}
  ${table('Drafts', by(['draft']), 'No drafts.')}
  ${table('Finished', by(['closed']), 'No finished games yet.')}`;
  wireCommon(el);
}

// ---------- library (turn game types on/off, start a game) ----------
function libraryPage(el) {
  const cats = A.categories;
  el.innerHTML = `${tabs('library')}<p class="ink2">All 17 Fun &amp; Games experiences. Switch a game type off to hide it from employees. Click <b>Create</b> to set one up with ready-made starter content you can edit.</p>
  ${cats.map((c) => `<section class="card panel"><h2 class="mb">${esc(c)}</h2><div class="fg-grid">${A.types.filter((t) => t.category === c).map((t) => `<div class="fg-card">${gameArt(t)}
    <h3>${esc(t.name)}</h3><p class="muted" style="font-size:14px;margin:0;flex:1">${esc(t.description)}</p><div class="fg-meta">${t.modes.map((m) => `<span class="pill blue">${MODE_LABEL[m]}</span>`).join('')}</div>
    <div class="spread">${ENV.isAdmin ? `<label class="toggle"><input type="checkbox" data-type="${t.type}" ${t.active ? 'checked' : ''}><span>${t.active ? 'On' : 'Off'}</span></label>` : `<span>${t.active ? 'On' : 'Off'}</span>`}<button class="btn primary sm" data-create="${t.type}" ${t.active ? '' : 'disabled'}>Create</button></div></div>`).join('')}</div></section>`).join('')}`;
  wireCommon(el);
  el.querySelectorAll('[data-type]').forEach((cb) => cb.onchange = async () => { await fgapi('/admin/settings', { method: 'PUT', body: { activeTypes: { [cb.dataset.type]: cb.checked } } }); toast(cb.checked ? 'Game turned on' : 'Game turned off'); await load(); libraryPage(el); });
  el.querySelectorAll('[data-create]').forEach((b) => b.onclick = () => newGameModal(b.dataset.create));
}

function newGameModal(type = '') {
  const active = A.types.filter((t) => t.active);
  const body = `${field('Game', `<select class="input" name="type">${A.categories.map((c) => `<optgroup label="${esc(c)}">${active.filter((t) => t.category === c).map((t) => `<option value="${t.type}" ${t.type === type ? 'selected' : ''}>${t.emoji} ${esc(t.name)}</option>`).join('')}</optgroup>`).join('')}</select>`)}
    <div data-extra></div>${field('Title (optional)', input('title', '', 'placeholder="Leave blank to use the game name"'))}`;
  const m = modal({ title: 'New game', body, submitLabel: 'Create draft', onSubmit: async (v) => {
    const g = await fgapi('/admin/games', { method: 'POST', body: v });
    toast('Draft created. Customize it, then publish.');
    location.hash = `#/games/edit/${g.id}`;
  } });
  const extra = () => {
    const t = A.types.find((x) => x.type === m.el.querySelector('[name=type]').value);
    let h = `<p class="muted" style="font-size:14px">${esc(t?.description || '')}</p>`;
    if (t?.modes.length > 1) h += field('Play mode', select('mode', t.modes.map((x) => [x, MODE_LABEL[x]])));
    if (t?.type === 'escape') h += field('Theme', select('theme', A.escapeThemes.map((x) => [x.id, x.name])));
    if (t?.type === 'showdown') h += field('Where do the answers come from?', select('source', [['collect', 'Survey our employees first'], ['library', 'Fun Intended question library (ready to play)'], ...(A.pulse.length ? [['pulse', 'Turn one of our survey questions into a game']] : [])]))
      + `<div data-lib>${field('Library question', select('libraryId', A.library.map((q) => [q.id, q.q])))}</div><div data-pulse style="display:none">${field('Survey question', select('pulseId', A.pulse.map((q) => [q.id, `${q.q} (${q.source}${q.responses ? `, ${q.responses} answers` : ''})`])))}<p class="muted" style="font-size:13px">Written answers from company surveys become the game board. Pulse questions are 1-5 ratings, so employees answer them again in their own words.</p></div>`;
    m.el.querySelector('[data-extra]').innerHTML = h;
    const src = m.el.querySelector('[name=source]');
    if (src) { const sync = () => { m.el.querySelector('[data-lib]').style.display = src.value === 'collect' ? 'none' : src.value === 'library' ? '' : 'none'; m.el.querySelector('[data-pulse]').style.display = src.value === 'pulse' ? '' : 'none'; }; src.onchange = sync; sync(); }
  };
  m.el.querySelector('[name=type]').onchange = extra; extra();
  // Library / pulse fields only matter for their source.
  m.el.querySelector('form').addEventListener('submit', () => {
    const src = m.el.querySelector('[name=source]')?.value;
    if (src !== 'library') m.el.querySelector('[name=libraryId]')?.removeAttribute('name');
    if (src !== 'pulse') m.el.querySelector('[name=pulseId]')?.removeAttribute('name');
  }, true);
}

// ---------- editor ----------
const DIFF = ['Easy', 'Medium', 'Hard'];
const F = (k, label, type = 'text', extra = {}) => ({ k, label, type, ...extra });
const L = (k, label, item, add, extra = {}) => ({ k, label, type: 'list', item, add, ...extra });
const rid = (p) => p + Math.random().toString(36).slice(2, 8);
const SCHEMAS = {
  jeopardy: [F('timeLimit', 'Seconds to answer', 'number'), F('penalty', 'Wrong answers lose the points', 'toggle'),
    L('categories', 'Categories', [F('name', 'Category name'), L('clues', 'Questions', [F('value', 'Points', 'number'), F('q', 'Question', 'textarea', { wide: true }), F('a', 'Answer', 'text', { hint: 'Separate accepted answers with |, e.g. USA|United States' }), F('imageUrl', 'Image', 'image')], (c) => ({ value: (c.clues.length + 1) * 100, q: '', a: '', imageUrl: '' }), { title: (x) => `${x.value} points` })],
      () => ({ name: 'New category', clues: [1, 2, 3, 4, 5].map((i) => ({ value: i * 100, q: '', a: '', imageUrl: '' })) }), { title: (x) => x.name }),
    F('final.enabled', 'Final Jeopardy round (players wager their points)', 'toggle'), F('final.category', 'Final category', 'text', { show: (c) => c.final?.enabled }), F('final.q', 'Final question', 'textarea', { show: (c) => c.final?.enabled }), F('final.a', 'Final answer', 'text', { show: (c) => c.final?.enabled })],
  showdown: [F('maxAnswers', 'Answers each employee can give', 'number'), F('minResponses', 'Minimum responses before the game', 'number'), F('show', 'Answers shown on the board', 'number'),
    F('strikes', 'Use three-strikes rule', 'toggle'), F('maxStrikes', 'Strikes allowed', 'number', { show: (c) => c.strikes }), F('clearBonus', 'Bonus for clearing the board', 'number'),
    L('questions', 'Questions', [F('q', 'Question', 'text', { wide: true }), L('answers', 'Answers (most popular first)', [F('text', 'Answer'), F('count', 'People who said it', 'number'), F('aliases', 'Also accept', 'lines')], () => ({ text: '', count: 1, aliases: [] }), { title: (x) => x.text || 'Answer' })],
      () => ({ id: rid('q'), q: '', answers: [] }), { title: (x) => x.q || 'Question' })],
  wwyd: [F('count', 'Situations per player (0 = all, random order when fewer)', 'number'),
    L('scenarios', 'Situations', [F('title', 'Title'), F('subject', 'Department or subject'), F('imageUrl', 'Image', 'image'), F('start', 'First step', 'select', { options: (c, p) => stepOpts(c, p) }),
      L('steps', 'Steps', [F('id', 'Step name'), F('text', 'What happens', 'textarea', { wide: true }), F('imageUrl', 'Image', 'image'),
        L('choices', 'Choices', [F('text', 'Choice', 'text', { wide: true }), F('points', 'Points', 'number'), F('next', 'Then go to', 'select', { options: (c, p) => [['', 'End of situation'], ...stepOpts(c, p)] }), F('outcome', 'What happens', 'textarea'), F('explanation', 'Why it was a good or poor choice', 'textarea')],
          () => ({ text: '', points: 0, outcome: '', explanation: '', next: '' }), { title: (x) => x.text || 'Choice' })],
        (s) => ({ id: `s${s.steps.length + 1}`, text: '', choices: [] }), { title: (x) => `Step ${x.id}` })],
      () => ({ id: rid('sc'), title: 'New situation', subject: '', imageUrl: '', start: 's1', steps: [{ id: 's1', text: '', choices: [{ text: '', points: 100, outcome: '', explanation: '', next: '' }, { text: '', points: 0, outcome: '', explanation: '', next: '' }] }] }), { title: (x) => x.title })],
  price: [F('theme', 'Theme'), F('timeLimit', 'Seconds per guess (0 = no limit)', 'number'), F('roundPoints', 'Points for winning a round', 'number'), F('exactBonus', 'Bonus for an exact guess', 'number'),
    F('reveal', 'Show the real price', 'select', { options: [['immediate', 'Right after each guess'], ['end', 'When the game closes']] }),
    L('rounds', 'Products', [F('name', 'Product'), F('emoji', 'Emoji (if no image)'), F('description', 'Description', 'textarea', { wide: true }), F('imageUrl', 'Image', 'image'), F('price', 'Actual price ($)', 'number')], () => ({ id: rid('r'), name: '', emoji: '🏷️', description: '', imageUrl: '', price: 0 }), { title: (x) => x.name || 'Product' })],
  mystery: [F('title', 'Case title'), F('difficulty', 'Difficulty', 'select', { options: DIFF }), F('timeLimit', 'Minutes for the time bonus', 'number'), F('intro', 'Story introduction', 'textarea', { wide: true }), F('imageUrl', 'Case image', 'image'),
    L('suspects', 'Suspects', [F('name', 'Name'), F('emoji', 'Emoji'), F('description', 'Description', 'textarea', { wide: true }), F('imageUrl', 'Photo', 'image')], () => ({ id: rid('s'), name: '', emoji: '🧑', description: '', imageUrl: '' }), { title: (x) => x.name || 'Suspect' }),
    L('clues', 'Evidence and clues (in the order they appear)', [F('title', 'Title'), F('kind', 'Type', 'select', { options: ['Evidence', 'Witness statement', 'Log', 'Document', 'Photo'] }), F('text', 'Details', 'textarea', { wide: true }), F('imageUrl', 'Image', 'image'),
      F('unlock.question', 'Question to unlock it (blank = visible from the start)', 'text', { wide: true }), F('unlock.answer', 'Unlock answer', 'text', { hint: 'Separate accepted answers with |' }), F('after', 'Appears after this clue is unlocked', 'select', { options: (c) => [['', 'Right away'], ...c.clues.map((x) => [x.id, x.title])] })],
      () => ({ id: rid('cl'), title: '', kind: 'Evidence', text: '', imageUrl: '', unlock: { question: '', answer: '' }, after: '' }), { title: (x) => x.title || 'Clue' }),
    L('questions', 'Detective questions (optional bonus points)', [F('q', 'Question', 'text', { wide: true }), F('options', 'Choices (one per line)', 'lines'), F('answer', 'Correct choice', 'select', { options: (c, p) => optIdx(c, p) }), F('points', 'Points', 'number')], () => ({ id: rid('q'), q: '', options: [], answer: 0, points: 50 }), { title: (x) => x.q || 'Question' }),
    F('solution.suspectId', 'Who did it?', 'select', { options: (c) => c.suspects.map((s) => [s.id, s.name]) }), F('solution.explanation', 'How the clues connect (shown at the end)', 'textarea', { wide: true }),
    F('scoring.solve', 'Points for solving', 'number'), F('scoring.timeBonus', 'Time bonus (max)', 'number'), F('scoring.wrongPenalty', 'Penalty for a wrong accusation', 'number')],
  escape: [F('theme', 'Room name'), F('intro', 'Story', 'textarea', { wide: true }), F('imageUrl', 'Room background image', 'image'), F('background', 'Background color (if no image)'), F('timeLimit', 'Minutes', 'number'), F('difficulty', 'Difficulty', 'select', { options: DIFF }),
    F('hintCost', 'Points a hint costs', 'number'), F('basePoints', 'Points for escaping', 'number'), F('timeBonus', 'Speed bonus (max)', 'number'),
    L('puzzles', 'Puzzles', [F('title', 'Title'), F('kind', 'Type', 'select', { options: [['code', 'Combination lock'], ['word', 'Word puzzle / riddle'], ['choice', 'Multiple choice'], ['match', 'Matching'], ['order', 'Put in order']] }),
      F('prompt', 'Puzzle text', 'textarea', { wide: true }), F('imageUrl', 'Image', 'image'),
      F('answer', 'Answer', 'text', { show: (x) => ['code', 'word', 'choice'].includes(x.kind), hint: 'For multiple choice, type the correct choice exactly. Separate accepted answers with |' }),
      F('options', 'Choices (one per line)', 'lines', { show: (x) => x.kind === 'choice' }), F('items', 'Items in the correct order (one per line, shuffled for players)', 'lines', { show: (x) => x.kind === 'order' }),
      F('pairs', 'Pairs (one per line: left = right)', 'pairs', { show: (x) => x.kind === 'match' }), F('reward', 'Clue revealed when solved', 'textarea'), F('hint', 'Hint'),
      F('requires', 'Locked until these are solved', 'checks', { options: (c, p) => c.puzzles.filter((x) => x !== get(draft.content, p)).map((x) => [x.id, x.title]) })],
      () => ({ id: rid('pz'), title: 'New puzzle', kind: 'code', prompt: '', answer: '', options: [], items: [], pairs: [], reward: '', hint: '', requires: [], imageUrl: '' }), { title: (x) => x.title }),
    L('objects', 'Objects in the room (click one to open its puzzle)', [F('label', 'Label'), F('emoji', 'Emoji'), F('puzzleId', 'Opens puzzle', 'select', { options: (c) => c.puzzles.map((x) => [x.id, x.title]) }), F('x', 'Position from left (%)', 'number'), F('y', 'Position from top (%)', 'number')],
      () => ({ id: rid('o'), label: 'Object', emoji: '📦', puzzleId: '', x: 50, y: 50 }), { title: (x) => `${x.emoji} ${x.label}` })],
  spot: [F('imageA', 'Original picture', 'image'), F('imageB', 'Changed picture', 'image'), F('diffs', 'Differences', 'spotdiffs', { wide: true }), F('timeLimit', 'Seconds', 'number'), F('penaltySeconds', 'Seconds lost per wrong click', 'number'),
    F('pointsPer', 'Points per difference', 'number'), F('speedBonus', 'Speed bonus (max)', 'number'), F('difficulty', 'Difficulty', 'select', { options: DIFF }), F('theme', 'Theme')],
  puzzle: [F('imageUrl', 'Puzzle picture', 'image'), F('rows', 'Rows', 'number'), F('cols', 'Columns', 'number'), F('timeLimit', 'Seconds for the speed bonus', 'number'), F('difficulty', 'Difficulty', 'select', { options: DIFF }), F('completePoints', 'Points for finishing', 'number'), F('speedBonus', 'Speed and accuracy bonus (max)', 'number')],
  memory: [F('display', 'Cards show', 'select', { options: [['emoji', 'Emoji'], ['words', 'Words'], ['images', 'Images']] }), F('timeLimit', 'Seconds for the time bonus', 'number'), F('difficulty', 'Difficulty', 'select', { options: DIFF }), F('basePoints', 'Starting points', 'number'), F('movePenalty', 'Points lost per extra move', 'number'),
    L('cards', 'Card pairs', [F('label', 'Emoji or word'), F('imageUrl', 'Image', 'image')], () => ({ label: '⭐', imageUrl: '' }), { title: (x) => x.label || 'Card' })],
  wordsearch: [F('words', 'Words (one per line, letters only)', 'lines', { wide: true }), F('size', 'Grid size (6 to 20)', 'number'), F('directions', 'Directions', 'select', { options: [['easy', 'Across and down'], ['medium', 'Plus diagonals'], ['hard', 'All directions, including backwards']] }),
    F('timeLimit', 'Seconds', 'number'), F('difficulty', 'Difficulty', 'select', { options: DIFF }), F('pointsPer', 'Points per word', 'number'), F('completeBonus', 'Bonus for finding them all', 'number')],
  scavenger: [F('review', 'Review submissions before they count', 'toggle'), F('completeBonus', 'Bonus for finishing the list', 'number'),
    L('items', 'Challenges', [F('title', 'Challenge', 'text', { wide: true }), F('clue', 'Clue or description', 'textarea'), F('points', 'Points', 'number'), F('proof', 'Proof', 'select', { options: [['photo', 'Photo'], ['text', 'Written note'], ['none', 'None']] }), F('imageUrl', 'Reference image', 'image')],
      () => ({ id: rid('i'), title: '', clue: '', points: 25, proof: 'photo', imageUrl: '' }), { title: (x) => x.title || 'Challenge' })],
  caption: [F('imageUrl', 'Picture', 'image'), F('prompt', 'Prompt'), F('maxPerPerson', 'Captions per person', 'number'), F('votesPerPerson', 'Votes per person', 'number'), F('moderate', 'Approve captions before voting', 'toggle'), F('anonymous', 'Hide names until results', 'toggle')],
  whosthat: [F('maxFacts', 'Facts per person', 'number'), F('approval', 'Approve facts before the game', 'toggle'), F('perRound', 'Facts in the game', 'number'), F('options', 'Names to choose from', 'number'), F('pointsPer', 'Points per correct guess', 'number'), F('themes', 'Themes (one per line)', 'lines')],
  thisorthat: [F('theme', 'Theme'), F('anonymous', 'Keep votes anonymous', 'toggle'), F('comments', 'Allow comments', 'toggle'), F('predict', 'Bonus for predicting the majority', 'toggle'), F('pointsPerVote', 'Points per vote', 'number'), F('predictBonus', 'Prediction bonus', 'number'),
    F('showResults', 'Show results', 'select', { options: [['after-vote', 'Right after voting'], ['after-close', 'When voting closes']] }),
    L('questions', 'Questions', [F('q', 'Question (optional)', 'text', { wide: true }), F('a.label', 'Choice A'), F('a.emoji', 'Emoji A'), F('a.imageUrl', 'Image A', 'image'), F('b.label', 'Choice B'), F('b.emoji', 'Emoji B'), F('b.imageUrl', 'Image B', 'image')],
      () => ({ id: rid('q'), q: '', a: { label: '', emoji: '', imageUrl: '' }, b: { label: '', emoji: '', imageUrl: '' } }), { title: (x) => `${x.a?.label || '?'} or ${x.b?.label || '?'}` })],
  bingo: [F('size', 'Card size', 'select', { options: [[3, '3 x 3'], [4, '4 x 4'], [5, '5 x 5 (free center)']] }), F('pattern', 'Winning pattern', 'select', { options: [['line', 'Any row, column or diagonal'], ['two-lines', 'Two lines'], ['x', 'Both diagonals'], ['corners', 'Four corners'], ['blackout', 'Whole card']] }),
    F('randomize', 'Shuffle squares for each player', 'toggle'), F('review', 'Review proof before a square counts', 'toggle'), F('squarePoints', 'Points per square', 'number'), F('linePoints', 'Points per line', 'number'), F('blackoutPoints', 'Full card bonus', 'number'),
    L('squares', 'Squares', [F('text', 'Activity', 'text', { wide: true }), F('emoji', 'Emoji'), F('proof', 'Proof', 'select', { options: [['none', 'None'], ['text', 'Written note'], ['photo', 'Photo']] })], () => ({ id: rid('b'), text: '', emoji: '', proof: 'none' }), { title: (x) => x.text || 'Square' })],
  race: [F('theme', 'Race theme'), F('inOrder', 'Checkpoints must be done in order', 'toggle'), F('finishBonus', 'Finish bonuses (1st, 2nd, 3rd…)', 'numbers'),
    L('checkpoints', 'Checkpoints', [F('title', 'Title'), F('kind', 'Challenge', 'select', { options: [['trivia', 'Trivia question'], ['scramble', 'Word puzzle'], ['photo', 'Photo submission'], ['scenario', 'Workplace scenario'], ['challenge', 'Team challenge (written)']] }),
      F('prompt', 'Instructions', 'textarea', { wide: true }), F('imageUrl', 'Image', 'image'), F('options', 'Choices (one per line)', 'lines', { show: (x) => ['trivia', 'scenario'].includes(x.kind) }),
      F('answer', 'Correct choice', 'select', { show: (x) => ['trivia', 'scenario'].includes(x.kind), options: (c, p) => optIdx(c, p).map(([v, l]) => [String(v), l]) }),
      F('word', 'Word to unscramble', 'text', { show: (x) => x.kind === 'scramble' }), F('answer', 'Required words (optional, use * between words)', 'text', { show: (x) => x.kind === 'challenge' }),
      F('points', 'Points', 'number'), F('bonus', 'Optional bonus checkpoint', 'toggle')],
      () => ({ id: rid('c'), title: 'Checkpoint', kind: 'trivia', prompt: '', options: [], answer: '0', word: '', points: 100, bonus: false, imageUrl: '' }), { title: (x) => x.title })],
  story: [F('prompt', 'Opening sentence', 'textarea', { wide: true }), F('theme', 'Theme', 'select', { options: ['Comedy', 'Mystery', 'Adventure', 'Science fiction', 'Workplace', 'Fairy tale'] }), F('stories', 'Stories running at once', 'number'),
    F('length', 'Sentences per story', 'number'), F('perPerson', 'Sentences per person per story', 'number'), F('wordLimit', 'Word limit per sentence', 'number'),
    F('order', 'Turn order', 'select', { options: [['random', 'Anyone (not twice in a row)'], ['fixed', 'Fixed order']] }), F('turnMinutes', 'Minutes per turn before skipping (fixed order, 0 = no limit)', 'number'),
    F('voting', 'Vote on finished stories', 'toggle'), F('voteCategory', 'Vote for', 'select', { options: ['Funniest story', 'Most creative story', 'Most unexpected story'] })],
};
const get = (o, path) => path.split('.').filter(Boolean).reduce((a, k) => (a == null ? a : a[k]), o);
function set(o, path, v) { const ks = path.split('.'); const last = ks.pop(); const t = ks.reduce((a, k) => (a[k] ??= /^\d+$/.test(k) ? [] : {}), o); t[last] = v; }
function stepOpts(c, p) { const si = +p.split('.')[1]; return (c.scenarios[si]?.steps || []).map((s) => [s.id, `Step ${s.id}`]); }
function optIdx(c, p) { const item = get(c, p.split('.').slice(0, -1).join('.')); return (item?.options || []).map((o, i) => [i, o]); }

function fieldHtml(f, base, item) {
  const path = base ? `${base}.${f.k}` : f.k;
  if (f.show && !f.show(item, path)) return '';
  const v = get(item, f.k);
  const id = `c.${path}`;
  const w = f.wide || ['textarea', 'list', 'lines', 'spotdiffs', 'pairs', 'checks'].includes(f.type) ? 'wide' : '';
  let ctl;
  switch (f.type) {
    case 'number': ctl = `<input class="input" type="number" data-p="${id}" data-t="number" value="${esc(v ?? '')}">`; break;
    case 'textarea': ctl = `<textarea class="input" rows="3" data-p="${id}">${esc(v ?? '')}</textarea>`; break;
    case 'toggle': return `<div class="${w}"><label class="toggle"><input type="checkbox" data-p="${id}" data-t="bool" ${v ? 'checked' : ''}><span>${esc(f.label)}</span></label></div>`;
    case 'select': { const opts = typeof f.options === 'function' ? f.options(draft.content, path) : f.options; ctl = `<select class="input" data-p="${id}" data-t="${typeof opts[0]?.[0] === 'number' || (Array.isArray(opts[0]) && typeof opts[0][0] === 'number') ? 'number' : 'text'}">${opts.map((o) => { const [ov, ol] = Array.isArray(o) ? o : [o, o]; return `<option value="${esc(ov)}" ${String(ov) === String(v ?? '') ? 'selected' : ''}>${esc(ol)}</option>`; }).join('')}</select>`; break; }
    case 'lines': ctl = `<textarea class="input" rows="4" data-p="${id}" data-t="lines">${esc((v || []).join('\n'))}</textarea>`; break;
    case 'numbers': ctl = `<input class="input" data-p="${id}" data-t="numbers" value="${esc((v || []).join(', '))}">`; break;
    case 'pairs': ctl = `<textarea class="input" rows="4" data-p="${id}" data-t="pairs">${esc((v || []).map((x) => `${x[0]} = ${x[1]}`).join('\n'))}</textarea>`; break;
    case 'checks': { const opts = f.options(draft.content, base); ctl = `<div class="row" style="flex-wrap:wrap">${opts.map(([ov, ol]) => `<label class="toggle"><input type="checkbox" data-p="${id}" data-t="checks" value="${esc(ov)}" ${(v || []).includes(ov) ? 'checked' : ''}><span>${esc(ol)}</span></label>`).join('') || '<span class="muted">No other puzzles yet</span>'}</div>`; break; }
    case 'image': ctl = `<div class="ed-img">${v ? `<img src="${esc(v)}" alt="">` : ''}<input class="input" data-p="${id}" value="${esc(v && !String(v).startsWith('data:') ? v : v ? '(built-in picture)' : '')}" placeholder="Image link, or upload →" ${v && String(v).startsWith('data:') ? 'readonly' : ''}><label class="btn sm">Upload<input type="file" accept="image/*" hidden data-upload="${id}"></label>${v ? `<button type="button" class="btn sm" data-clear="${id}">✕</button>` : ''}</div>`; break;
    case 'spotdiffs': return `<div class="wide"><label>${esc(f.label)}</label>${spotEditor(item)}</div>`;
    case 'list': return listHtml(f, path, v || [], item);
    default: ctl = `<input class="input" data-p="${id}" value="${esc(v ?? '')}">`;
  }
  return `<div class="field ${w}"><label>${esc(f.label)}</label>${ctl}${f.hint ? `<span class="hint">${esc(f.hint)}</span>` : ''}</div>`;
}
function listHtml(f, path, arr) {
  return `<div class="ed-sec wide"><div class="ed-h"><span>${esc(f.label)} <span class="pill">${arr.length}</span></span><button type="button" class="btn sm" data-add="${path}">${icon('plus')} Add</button></div>
    ${arr.map((x, i) => `<details class="ed-item" ${openSet.has(`${path}.${i}`) ? 'open' : ''} data-open="${path}.${i}"><summary class="ed-h"><span>${i + 1}. ${esc(f.title ? f.title(x) : '')}</span><span class="row"><button type="button" class="btn sm" data-up="${path}.${i}" title="Move up">↑</button><button type="button" class="btn sm danger" data-del="${path}.${i}" title="Remove">${icon('trash')}</button></span></summary>
      <div class="ed-grid">${f.item.map((sf) => fieldHtml(sf, `${path}.${i}`, x)).join('')}</div></details>`).join('')}</div>`;
}
const openSet = new Set();
function spotEditor(c) {
  if (!c.imageB) return '<p class="muted">Add both pictures first.</p>';
  return `<p class="muted" style="font-size:13px">Click on the changed picture to mark each difference. Click a circle to remove it.</p><div class="row" style="align-items:flex-start;flex-wrap:wrap">
    <div class="ed-spot" data-spot>${`<img src="${esc(c.imageB)}" draggable="false">`}${(c.diffs || []).map((d, i) => `<span class="sp-ring" data-diff="${i}" style="left:${d.x}%;top:${d.y}%;width:${d.r * 2}%;aspect-ratio:1;pointer-events:auto;cursor:pointer"></span>`).join('')}</div>
    <div>${field('Circle size', `<input class="input" type="number" min="2" max="20" value="${spotR}" data-spot-r>`)}<p><b>${(c.diffs || []).length}</b> differences</p></div></div>`;
}
let spotR = 6;

function readInto(el, target) {
  const p = el.dataset.p; if (!p) return;
  const t = el.dataset.t;
  let v = el.value;
  if (t === 'number') v = el.value === '' ? 0 : Number(el.value);
  if (t === 'bool') v = el.checked;
  if (t === 'lines') v = el.value.split('\n').map((x) => x.trim()).filter(Boolean);
  if (t === 'numbers') v = el.value.split(/[,\s]+/).map(Number).filter((n) => !isNaN(n) && n >= 0);
  if (t === 'pairs') v = el.value.split('\n').map((l) => l.split('=').map((x) => x.trim())).filter((x) => x.length >= 2 && x[0] && x[1]).map((x) => [x[0], x.slice(1).join('=')]);
  if (t === 'checks') v = [...el.closest('.row').querySelectorAll('input[type=checkbox]')].filter((x) => x.checked).map((x) => x.value);
  if (el.readOnly) return;
  set(target, p.slice(2), v);
}

const toLocal = (iso) => { if (!iso) return ''; const d = new Date(iso); if (isNaN(d)) return ''; const off = d.getTimezoneOffset() * 6e4; return new Date(d - off).toISOString().slice(0, 16); };
const fromLocal = (v) => (v ? new Date(v).toISOString() : '');

async function editPage(el, id) {
  const g = A.games.find((x) => x.id === id) || await fgapi(`/admin/games/${id}`);
  draft = JSON.parse(JSON.stringify(g));
  if (draft.type === 'escape') for (const pz of draft.content.puzzles) if (pz.kind === 'order' && pz.answer) pz.items = pz.answer.split('|');
  drawEditor(el);
}
function drawEditor(el, keepScroll = false) {
  const y = window.scrollY;
  const g = draft, t = A.types.find((x) => x.type === g.type);
  const phases = g.phases || [];
  const pending = g.submissions.filter((s) => s.status === 'pending' || (s.kind === 'report' && s.status === 'open'));
  const nextPhase = phases[phases.indexOf(g.phase) + 1];
  const status = g.statusNow;
  el.innerHTML = `
  <div class="fg-top"><a class="btn sm" href="#/games/games">← All games</a>${gameArt(g, 'sq')}<div class="grow"><h2 style="margin:0">${esc(g.title)}</h2><div class="fg-meta">${statusPill(status)}<span class="pill">${esc(t.name)}</span><span class="pill blue">${esc(MODE_LABEL[g.mode])}</span>${g.phase ? `<span class="pill yellow">${esc(PHASE_LABEL[g.phase] || g.phase)}</span>` : ''}<span class="pill">${g.players} players</span></div></div>
    <div class="row" style="flex-wrap:wrap">${status === 'draft' ? `<button class="btn primary" data-st="publish">${icon('rocket')} Publish</button>` : ''}${['live', 'upcoming'].includes(status) ? `<button class="btn" data-st="close">Close game</button>` : ''}${status === 'closed' ? '<button class="btn" data-st="reopen">Reopen</button>' : ''}
    <a class="btn" href="#/games/report/${g.id}">${icon('chart')} Report</a><button class="btn" data-dup>Duplicate</button><button class="btn danger" data-delete>${icon('trash')}</button></div></div>
  ${phases.length && status !== 'draft' && status !== 'closed' ? `<div class="card" style="border-left:4px solid var(--orange)"><div class="spread"><div><b>Stage: ${esc(PHASE_LABEL[g.phase] || g.phase)}</b><div class="muted" style="font-size:14px">${phaseHelp(g)}</div></div>
    <div class="row">${g.type === 'showdown' && ['collect', 'review'].includes(g.phase) ? '<button class="btn" data-regroup>Group answers now</button>' : ''}${nextPhase ? `<button class="btn primary" data-phase="${nextPhase}">Move to: ${esc(PHASE_LABEL[nextPhase] || nextPhase)}</button>` : ''}</div></div></div>` : ''}
  ${pending.length ? `<div class="card"><b>${pending.length} submission${pending.length > 1 ? 's' : ''} waiting for review.</b> <a href="#/games/review">Review now</a></div>` : ''}
  <form id="ed" class="fi-stack">
  <section class="card panel"><h2 class="mb">Basics</h2><div class="ed-grid">
    ${field('Title', input('title', g.title))}${field('Emoji', input('emoji', g.emoji))}
    <div class="field wide"><label>Description</label>${textarea('description', g.description)}</div>
    ${field('Play mode', select('mode', g.modes.map((m) => [m, MODE_LABEL[m]]), g.mode))}
    ${field('Department competition', select('department', [['', 'Everyone'], ...A.departments.map((d) => [d, `${d} only`])], g.department), 'Limit the game to one department.')}
    ${field('Opens', `<input class="input" type="datetime-local" name="startAt" value="${toLocal(g.startAt)}">`, 'Blank = as soon as you publish')}
    ${field('Closes', `<input class="input" type="datetime-local" name="endAt" value="${toLocal(g.endAt)}">`, 'Winners get their points when it closes')}
    ${phases.filter((p, i) => i < phases.length - 1 && p !== 'review').map((p) => field(`${PHASE_LABEL[p] || p} ends`, `<input class="input" type="datetime-local" name="phase:${p}" value="${toLocal(g.phaseEnds?.[p])}">`, 'Blank = move it on yourself')).join('')}
  </div></section>
  <section class="card panel"><h2 class="mb">Fun Rewards points</h2><p class="muted" style="font-size:14px">Paid automatically from the company points bank.</p><div class="ed-grid">
    ${[['participate', 'Playing'], ['complete', 'Finishing'], ['win', '1st place'], ['second', '2nd place'], ['third', '3rd place'], ...(g.mode === 'team' ? [['team', 'Team competition']] : [])].map(([k, l]) => field(l, `<input class="input" type="number" min="0" name="pt:${k}" value="${esc(g.points?.[k] ?? A.settings.points[k])}">`)).join('')}
  </div></section>
  ${g.mode === 'team' ? teamsHtml(g) : ''}
  <section class="card panel"><h2 class="mb">${esc(t.name)} content</h2>${g.type === 'escape' ? `<div class="row mb">${select('theme', A.escapeThemes.map((x) => [x.id, x.name]), g.content.themeId)}<button type="button" class="btn" data-theme>Load this prebuilt theme</button></div>` : ''}
    ${g.type === 'wordsearch' && g.content.grid ? `<details class="mb"><summary class="muted" style="cursor:pointer">Preview the current grid</summary><pre style="font-family:monospace;letter-spacing:6px;line-height:1.4">${esc(g.content.grid.join('\n'))}</pre></details>` : ''}
    ${g.type === 'showdown' ? `<div class="row mb">${select('libq', [['', 'Add a question from the library…'], ...A.library.map((q) => [q.id, q.q])])}</div>` : ''}
    <div class="ed-grid" id="ed-content">${(SCHEMAS[g.type] || []).map((f) => fieldHtml(f, '', g.content)).join('')}</div></section>
  <div class="row" style="position:sticky;bottom:10px;justify-content:flex-end"><button class="btn primary big" type="submit">Save changes</button>${status === 'draft' ? `<button class="btn big" type="button" data-st="publish">Save &amp; publish</button>` : ''}</div>
  </form>`;
  if (keepScroll) window.scrollTo(0, y);
  wireEditor(el);
}
function phaseHelp(g) {
  return {
    collect: g.type === 'showdown' ? 'Employees are answering the survey. When enough have answered, group the answers and review them.' : 'Employees are sharing facts. Approve them in Review, then start the guessing.',
    review: g.type === 'showdown' ? 'Check the grouped answers below (merge, rename or remove), then open the game board.' : 'Approve facts in Review, then start the guessing.',
    play: 'The game is on.', submit: 'Employees are writing captions.', vote: 'Employees are voting.', write: 'Employees are writing the stories.', results: 'Final results are in.',
  }[g.phase] || '';
}
function teamsHtml(g) {
  const people = A.people.filter((p) => !g.department || p.department === g.department);
  return `<section class="card panel"><div class="card-head"><h2>Teams</h2><div class="row"><button type="button" class="btn sm" data-auto="department">Teams by department</button><button type="button" class="btn sm" data-auto="random">Random teams</button><button type="button" class="btn sm" data-addteam>${icon('plus')} Add team</button></div></div>
    <label class="toggle mb"><input type="checkbox" name="teamChoice" ${g.teamChoice ? 'checked' : ''}><span>Let employees pick their team when they join (otherwise they go on the smallest team)</span></label>
    <div class="fg-grid">${g.teams.map((t, i) => `<div class="fg-card"><div class="row"><input class="input" data-team="${i}" value="${esc(t.name)}"><button type="button" class="btn sm danger" data-delteam="${i}">${icon('trash')}</button></div>
      <select class="input" multiple size="6" data-members="${i}">${people.map((p) => `<option value="${p.id}" ${t.memberIds.includes(p.id) ? 'selected' : ''}>${esc(p.name)}${p.department ? ` (${esc(p.department)})` : ''}</option>`).join('')}</select><span class="muted" style="font-size:12px">${t.memberIds.length} members. Ctrl/Cmd-click to pick several.</span></div>`).join('') || '<p class="muted">No teams yet. They are made automatically when the first person joins, or set them up here.</p>'}</div></section>`;
}
function collect(el) {
  const f = el.querySelector('#ed');
  const g = draft;
  g.title = f.title.value; g.emoji = f.emoji.value; g.description = f.description.value; g.mode = f.mode.value; g.department = f.department.value;
  g.startAt = fromLocal(f.startAt.value); g.endAt = fromLocal(f.endAt.value);
  g.phaseEnds = { ...(g.phaseEnds || {}) };
  f.querySelectorAll('[name^="phase:"]').forEach((x) => { const k = x.name.slice(6); if (x.value) g.phaseEnds[k] = fromLocal(x.value); else delete g.phaseEnds[k]; });
  g.points = { ...(g.points || {}) };
  f.querySelectorAll('[name^="pt:"]').forEach((x) => { g.points[x.name.slice(3)] = Number(x.value || 0); });
  if (f.teamChoice) g.teamChoice = f.teamChoice.checked;
  el.querySelectorAll('[data-team]').forEach((x) => { g.teams[+x.dataset.team].name = x.value; });
  el.querySelectorAll('[data-members]').forEach((x) => { g.teams[+x.dataset.members].memberIds = [...x.selectedOptions].map((o) => o.value); });
  el.querySelectorAll('#ed-content [data-p]').forEach((x) => { if (x.dataset.t !== 'checks' || x === x.closest('.row').querySelector('input')) readInto(x, { c: g.content }); });
  if (g.type === 'escape') for (const pz of g.content.puzzles) if (pz.kind === 'order') pz.answer = (pz.items || []).join('|');
}
async function saveDraft(el) {
  collect(el);
  const g = draft;
  const saved = await fgapi(`/admin/games/${g.id}`, { method: 'PUT', body: { title: g.title, emoji: g.emoji, description: g.description, mode: g.mode, department: g.department, startAt: g.startAt, endAt: g.endAt, phaseEnds: g.phaseEnds, points: g.points, teamChoice: g.teamChoice, teams: g.teams, content: g.content } });
  draft = saved;
  if (draft.type === 'escape') for (const pz of draft.content.puzzles) if (pz.kind === 'order' && pz.answer) pz.items = pz.answer.split('|');
  return saved;
}
function wireEditor(el) {
  const f = el.querySelector('#ed');
  const rerender = () => { collect(el); drawEditor(el, true); };
  f.onsubmit = async (e) => { e.preventDefault(); try { await saveDraft(el); toast('Saved'); await load(); drawEditor(el, true); } catch (err) { toast(err.message, true); } };
  el.querySelectorAll('details[data-open]').forEach((d) => d.addEventListener('toggle', () => { d.open ? openSet.add(d.dataset.open) : openSet.delete(d.dataset.open); }));
  el.querySelector('#ed-content').addEventListener('click', async (e) => {
    const b = e.target.closest('[data-add],[data-del],[data-up],[data-clear]');
    if (!b) return;
    e.preventDefault(); e.stopPropagation();
    collect(el);
    const c = draft.content;
    if (b.dataset.add) {
      const path = b.dataset.add;
      const parentPath = path.split('.').slice(0, -1).join('.');
      const spec = findSpec(SCHEMAS[draft.type], path);
      const arr = get(c, path) || (set(c, path, []), get(c, path));
      arr.push(spec.add(parentPath ? get(c, parentPath) : c));
      openSet.add(`${path}.${arr.length - 1}`);
    } else if (b.dataset.del || b.dataset.up) {
      const p = b.dataset.del || b.dataset.up; const ks = p.split('.'); const i = +ks.pop(); const arr = get(c, ks.join('.'));
      if (b.dataset.del) arr.splice(i, 1); else if (i > 0) [arr[i - 1], arr[i]] = [arr[i], arr[i - 1]];
    } else if (b.dataset.clear) set(c, b.dataset.clear.slice(2), '');
    drawEditor(el, true);
  });
  el.querySelectorAll('[data-upload]').forEach((inp) => inp.onchange = async () => {
    try { toast('Uploading…'); const url = await uploadImage(inp.files[0]); collect(el); set(draft.content, inp.dataset.upload.slice(2), url); drawEditor(el, true); } catch (err) { toast(err.message, true); }
  });
  el.querySelectorAll('#ed-content select[data-p], #ed-content input[data-t=bool]').forEach((s) => s.addEventListener('change', rerender));
  const spot = el.querySelector('[data-spot]');
  if (spot) {
    el.querySelector('[data-spot-r]').onchange = (e) => { spotR = Math.max(2, Math.min(20, +e.target.value || 6)); };
    spot.addEventListener('click', (e) => {
      collect(el);
      const ring = e.target.closest('[data-diff]');
      if (ring) draft.content.diffs.splice(+ring.dataset.diff, 1);
      else { const r = spot.getBoundingClientRect(); (draft.content.diffs ||= []).push({ x: Math.round(((e.clientX - r.left) / r.width) * 1000) / 10, y: Math.round(((e.clientY - r.top) / r.height) * 1000) / 10, r: spotR }); }
      drawEditor(el, true);
    });
  }
  el.querySelector('[name=libq]')?.addEventListener('change', async (e) => {
    const q = A.library.find((x) => x.id === e.target.value); if (!q) return;
    collect(el);
    draft.content.questions.push({ id: rid('q'), q: q.q, answers: [] });
    toast(draft.content.source === 'library' ? 'Added. Fill in the answers, or survey employees for them.' : 'Added. Employees will answer it in the survey.');
    drawEditor(el, true);
  });
  el.querySelector('[data-theme]')?.addEventListener('click', () => modal({ title: 'Load prebuilt theme?', body: '<p>This replaces the room, puzzles and story with the prebuilt theme.</p>', submitLabel: 'Load theme',
    onSubmit: async () => { draft = await fgapi(`/admin/games/${draft.id}`, { method: 'PUT', body: { loadTheme: el.querySelector('[name=theme]').value } }); if (draft.type === 'escape') for (const pz of draft.content.puzzles) if (pz.kind === 'order' && pz.answer) pz.items = pz.answer.split('|'); drawEditor(el); } }));
  el.querySelectorAll('[data-auto]').forEach((b) => b.onclick = async () => {
    const by = b.dataset.auto;
    const run = async (count = 2) => { await saveDraft(el); draft = await fgapi(`/admin/games/${draft.id}/teams`, { method: 'POST', body: { by, count } }); drawEditor(el, true); };
    if (by === 'department') return run();
    modal({ title: 'Random teams', body: field('How many teams?', input('n', 2, 'type="number" min="2" max="20"')), submitLabel: 'Make teams', onSubmit: (v) => run(v.n) });
  });
  el.querySelector('[data-addteam]')?.addEventListener('click', () => { collect(el); draft.teams.push({ id: rid('t'), name: `Team ${draft.teams.length + 1}`, memberIds: [] }); drawEditor(el, true); });
  el.querySelectorAll('[data-delteam]').forEach((b) => b.onclick = () => { collect(el); draft.teams.splice(+b.dataset.delteam, 1); drawEditor(el, true); });
  el.querySelector('#ed [name=mode]').addEventListener('change', rerender);
  el.querySelectorAll('[data-st]').forEach((b) => b.onclick = async () => {
    const st = b.dataset.st;
    try {
      if (st === 'publish') await saveDraft(el);
      const go2 = async () => { draft = await fgapi(`/admin/games/${draft.id}/status`, { method: 'POST', body: { status: st } }); toast({ publish: 'Published! Employees can see it now.', close: 'Game closed. Winners have been paid.', reopen: 'Game reopened' }[st]); await load(); drawEditor(el); };
      if (st === 'close') return modal({ title: 'Close this game?', body: '<p>Final standings are locked in and 1st, 2nd and 3rd place points are paid out.</p>', submitLabel: 'Close game', onSubmit: go2 });
      await go2();
    } catch (err) { toast(err.message, true); }
  });
  el.querySelector('[data-phase]')?.addEventListener('click', async (e) => {
    try { await saveDraft(el); draft = await fgapi(`/admin/games/${draft.id}/phase`, { method: 'POST', body: { phase: e.target.dataset.phase } }); toast('Stage changed'); await load(); drawEditor(el); } catch (err) { toast(err.message, true); }
  });
  el.querySelector('[data-regroup]')?.addEventListener('click', async () => { try { draft = await fgapi(`/admin/games/${draft.id}/regroup`, { method: 'POST' }); toast('Answers grouped. Review them below.'); drawEditor(el, true); } catch (err) { toast(err.message, true); } });
  el.querySelector('[data-dup]').onclick = async () => { const c = await fgapi(`/admin/games/${draft.id}/duplicate`, { method: 'POST' }); toast('Copied as a new draft'); location.hash = `#/games/edit/${c.id}`; };
  el.querySelector('[data-delete]').onclick = () => modal({ title: 'Delete this game?', body: `<p>${draft.players ? 'People have played it, so it will be archived and kept in reports.' : 'It has not been played, so it will be removed.'}</p>`, submitLabel: 'Delete',
    onSubmit: async () => { await fgapi(`/admin/games/${draft.id}`, { method: 'DELETE' }); toast('Deleted'); location.hash = '#/games/games'; } });
}
function findSpec(schema, path) {
  const ks = path.split('.').filter((k) => !/^\d+$/.test(k));
  let list = schema, spec = null;
  for (const k of ks) { spec = list.find((x) => x.k === k); list = spec?.item || []; }
  return spec;
}

// ---------- review queue ----------
function reviewPage(el) {
  const items = A.overview.pending;
  const label = { scav: 'Scavenger hunt proof', bingo: 'Bingo proof', caption: 'Caption', fact: "Who's That? fact", comment: 'Comment', report: 'Reported content', survey: 'Survey answer' };
  el.innerHTML = `${tabs('review')}<section class="card panel"><h2 class="mb">Waiting for review</h2>${items.length ? `<div class="list">${items.map((s) => `<div class="item" style="align-items:flex-start"><div class="grow"><span class="pill">${esc(label[s.kind] || s.kind)}</span> <a href="#/games/edit/${s.gameId}">${esc(s.game || '')}</a>
      <div class="mt">${s.text ? `“${esc(s.text)}”` : ''}</div>${s.photo ? `<a href="${esc(s.photo)}" target="_blank" rel="noopener"><img class="fg-photo" src="${esc(s.photo)}"></a>` : ''}<div class="muted" style="font-size:12px">${s.kind === 'report' ? 'Reported by' : 'From'} ${esc(s.by)} · ${timeAgo(s.at)}</div></div>
      <div class="row">${s.kind === 'report' ? `<button class="btn sm danger" data-rv="${s.id}" data-g="${s.gameId}" data-remove="1">Remove content</button><button class="btn sm" data-rv="${s.id}" data-g="${s.gameId}">Dismiss</button>` : `<button class="btn sm primary" data-rv="${s.id}" data-g="${s.gameId}" data-approve="1">Approve</button><button class="btn sm" data-rv="${s.id}" data-g="${s.gameId}" data-note="1">Reject</button>`}</div></div>`).join('')}</div>` : empty('✅', 'All caught up!')}</section>`;
  wireCommon(el);
  el.querySelectorAll('[data-rv]').forEach((b) => b.onclick = async () => {
    const send = async (note = '') => { await fgapi(`/admin/games/${b.dataset.g}/review`, { method: 'POST', body: { subId: b.dataset.rv, approve: !!b.dataset.approve, remove: !!b.dataset.remove, note } }); toast('Done'); await load(); reviewPage(el); };
    if (b.dataset.note) return modal({ title: 'Reject submission', body: field('Note to the employee (optional)', input('note', '')), submitLabel: 'Reject', onSubmit: (v) => send(v.note) });
    send();
  });
}

// ---------- reports ----------
const bars = (rows, label, value, max) => rows.map((r) => `<div class="hbar"><span style="min-width:150px">${label(r)}</span><div class="bar"><span style="width:${max ? (value(r) / max) * 100 : 0}%"></span></div><b>${fmt(value(r))}</b></div>`).join('');
function reportsPage(el) {
  const o = A.overview, t = o.totals;
  const maxW = Math.max(1, ...o.trend.map((w) => w.plays));
  el.innerHTML = `${tabs('reports')}
  <div class="stat-row">${[['Games run', t.games], ['Times played', t.plays], ['Completed', t.completed], ['Employees playing', `${t.players} / ${t.employees}`], ['Participation', `${t.participation}%`], ['Average score', fmt(t.avgScore)], ['Points distributed', fmt(t.pointsAwarded)], ['Badges earned', t.badges]].map(([k, v]) => `<div class="card stat"><div class="k">${k}</div><div class="v">${v}</div></div>`).join('')}</div>
  <div class="fi-grid"><section class="card panel"><h2 class="mb">Most popular games</h2>${o.popular.length ? bars(o.popular, (r) => `${r.emoji} ${esc(r.name)}`, (r) => r.plays, Math.max(...o.popular.map((r) => r.plays))) : empty('🎮', 'No plays yet')}</section>
  <section class="card panel"><h2 class="mb">Plays per week</h2><div class="trend">${o.trend.map((w) => `<div style="height:${(w.plays / maxW) * 100}%" title="Week of ${w.week}: ${w.plays} plays, ${w.players} players"><span>${w.plays || ''}</span></div>`).join('')}</div><div class="spread muted" style="font-size:11px"><span>${fmtDate(o.trend[0]?.week)}</span><span>This week</span></div></section></div>
  <section class="card panel"><h2 class="mb">Participation by department</h2><div class="table-wrap"><table class="table"><thead><tr><th>Department</th><th>People</th><th>Playing</th><th>Participation</th></tr></thead><tbody>${o.departments.map((d) => `<tr><td>${esc(d.department)}</td><td>${d.people}</td><td>${d.players}</td><td style="min-width:160px"><div class="bar"><span style="width:${d.participation}%"></span></div> ${d.participation}%</td></tr>`).join('')}</tbody></table></div></section>
  ${o.teams.length ? `<section class="card panel"><h2 class="mb">Team competition results</h2><div class="list">${o.teams.map((x) => `<div class="item"><div class="grow"><b>${esc(x.game)}</b><div class="muted">${x.ranking.map((r, i) => `${i + 1}. ${esc(r.name)} (${fmt(r.score)})`).join(' · ')}</div></div><span class="pill green">🏆 ${esc(x.winner)}</span></div>`).join('')}</div></section>` : ''}
  <section class="card panel"><h2 class="mb">Employees</h2><div class="table-wrap"><table class="table"><thead><tr><th>Name</th><th>Department</th><th>Games played</th><th>Completed</th><th>Wins</th><th>Badges</th><th>Points earned</th></tr></thead><tbody>${o.people.map((p) => `<tr><td>${esc(p.name)}</td><td>${esc(p.department)}</td><td>${p.played}</td><td>${p.completed}</td><td>${p.wins}</td><td>${p.badges}</td><td>${fmt(p.points)}</td></tr>`).join('')}</tbody></table></div></section>
  <section class="card panel"><h2 class="mb">Game history</h2><div class="list">${A.games.filter((g) => g.statusNow !== 'draft').map((g) => `<div class="item">${gameArt(g, 'sq')}<div class="grow"><b>${esc(g.title)}</b><div class="muted" style="font-size:13px">${esc(g.typeName)} · ${g.players} players · ${g.publishedAt ? `started ${fmtDate(g.publishedAt)}` : ''}${g.closedAt ? ` · closed ${fmtDate(g.closedAt)}` : ''}</div></div>${statusPill(g.statusNow)}<a class="btn sm" href="#/games/report/${g.id}">Report</a></div>`).join('')}</div></section>`;
  wireCommon(el);
}
async function reportPage(el, id) {
  const r = await fgapi(`/admin/games/${id}/report`);
  const g = r.game;
  el.innerHTML = `<div class="fg-top"><a class="btn sm" href="#/games/reports">← Reports</a>${gameArt(g, 'sq')}<div class="grow"><h2 style="margin:0">${esc(g.title)}</h2><div class="fg-meta">${statusPill(g.status)}<span class="pill">${esc(g.typeName)}</span><span class="pill blue">${esc(MODE_LABEL[g.mode])}</span></div></div><a class="btn" href="#/games/edit/${g.id}">${icon('edit')} Edit</a><button class="btn" data-csv>Download CSV</button></div>
  <div class="stat-row">${[['Participants', `${r.participants} / ${r.eligible}`], ['Participation', `${r.participation}%`], ['Completed', r.completed], ['Average score', fmt(r.avgScore)], ['Points paid', fmt(r.pointsAwarded)], ['Waiting for review', r.pending]].map(([k, v]) => `<div class="card stat"><div class="k">${k}</div><div class="v">${v}</div></div>`).join('')}</div>
  <div class="fi-grid"><section class="card panel"><h2 class="mb">${g.status === 'closed' ? 'Final standings' : 'Standings so far'}</h2>${r.standings.length ? `<table class="fg-rows"><thead><tr><th>#</th><th>${g.mode === 'team' ? 'Team' : 'Player'}</th><th>Score</th><th>Time</th><th>Done</th></tr></thead><tbody>${r.standings.map((s) => `<tr><td>${s.rank}</td><td>${esc(s.name)}${s.names.length > 1 ? `<div class="muted" style="font-size:12px">${esc(s.names.join(', '))}</div>` : ''}</td><td>${fmt(s.score)}</td><td>${duration(s.seconds)}</td><td>${s.done ? '✓' : ''}</td></tr>`).join('')}</tbody></table>` : empty('🎮', 'Nobody has played yet')}</section>
  <section class="card panel"><h2 class="mb">By department</h2>${r.departments.map((d) => `<div class="hbar"><span style="min-width:120px">${esc(d.department)}</span><div class="bar"><span style="width:${d.participation}%"></span></div><b>${d.participation}%</b></div>`).join('')}</section></div>
  ${r.detail ? `<section class="card panel"><h2 class="mb">Details</h2>${detailHtml(g, r.detail)}</section>` : ''}
  <section class="card panel"><h2 class="mb">Everyone who played</h2><div class="table-wrap"><table class="table"><thead><tr><th>${g.mode === 'team' ? 'Team' : 'Player'}</th><th>Score</th><th>Status</th><th>Started</th><th>Time</th></tr></thead><tbody>${r.players.map((p) => `<tr><td>${esc(p.name)}${p.members.length > 1 ? `<div class="muted" style="font-size:12px">${esc(p.members.join(', '))}</div>` : ''}</td><td>${fmt(p.score)}</td><td>${p.done ? 'Completed' : 'In progress'}</td><td>${when(p.startedAt)}</td><td>${duration(p.seconds)}</td></tr>`).join('')}</tbody></table></div></section>`;
  el.querySelector('[data-csv]').onclick = () => {
    const rows = [['Player', 'Members', 'Score', 'Completed', 'Started', 'Seconds'], ...r.players.map((p) => [p.name, p.members.join('; '), p.score, p.done ? 'yes' : 'no', p.startedAt, p.seconds ?? ''])];
    const csv = rows.map((x) => x.map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`).join(',')).join('\n');
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' })); a.download = `${g.title.replace(/[^a-z0-9]+/gi, '-')}-report.csv`; a.click();
  };
  el.querySelectorAll('[data-mod]').forEach((b) => b.onclick = async () => { await fgapi(`/admin/games/${id}/moderate`, { method: 'POST', body: { storyId: b.dataset.story, sentenceId: b.dataset.mod, action: b.dataset.action } }); toast('Updated'); reportPage(el, id); });
  el.querySelectorAll('[data-rmsub]').forEach((b) => b.onclick = async () => { await fgapi(`/admin/games/${id}/review`, { method: 'POST', body: { subId: b.dataset.rmsub, remove: true } }); toast('Removed'); reportPage(el, id); });
}
function detailHtml(g, d) {
  const tbl = (head, rows) => `<div class="table-wrap"><table class="table"><thead><tr>${head.map((h) => `<th>${h}</th>`).join('')}</tr></thead><tbody>${rows.join('') || `<tr><td colspan="${head.length}" class="muted">Nothing yet</td></tr>`}</tbody></table></div>`;
  const pct = (a, b) => (b ? `${Math.round((a / b) * 100)}%` : '—');
  switch (g.type) {
    case 'jeopardy': return tbl(['Category', 'Value', 'Question', 'Answered', 'Correct'], d.clues.map((c) => `<tr><td>${esc(c.category)}</td><td>${c.value}</td><td>${esc(c.q)}</td><td>${c.answered}</td><td>${pct(c.correct, c.answered)}</td></tr>`));
    case 'showdown': return `<p>${d.respondents} of ${d.eligible} employees answered the survey.</p>${d.questions.map((q) => `<h3>${esc(q.q)}</h3>${bars(q.answers, (a) => esc(a.text), (a) => a.count, Math.max(1, ...q.answers.map((a) => a.count)))}`).join('')}`;
    case 'wwyd': return tbl(['Situation', 'Step', 'Answered', 'Best choice', 'Most common mistake'], d.steps.map((s) => `<tr><td>${esc(s.scenario)}<div class="muted" style="font-size:12px">${esc(s.subject || '')}</div></td><td>${esc(s.text)}</td><td>${s.answered}</td><td>${pct(s.ideal, s.answered)}</td><td>${esc(s.commonMistake || '—')}</td></tr>`)) + '<p class="muted mt" style="font-size:13px">A low “best choice” rate points to a topic where more training may help.</p>';
    case 'price': return d.rounds.map((r) => `<h3>${esc(r.name)} · $${fmt(r.price)}</h3>${r.guesses.map((x) => `<div class="hbar"><span style="min-width:150px">${esc(x.name)}</span><b>$${fmt(x.amount)}</b> ${x.won ? '<span class="pill green">Winner</span>' : x.amount > r.price ? '<span class="pill">Over</span>' : ''}</div>`).join('') || '<p class="muted">No guesses</p>'}`).join('');
    case 'mystery': return `<p>${d.solved} of ${d.finished} solved the case.</p>${bars(d.accusations, (a) => `${esc(a.name)}${a.culprit ? ' ✓' : ''}`, (a) => a.votes, Math.max(1, ...d.accusations.map((a) => a.votes)))}`;
    case 'escape': return `<p>${d.escaped} of ${d.started} escaped · average ${d.avgHints} hints</p>${tbl(['Puzzle', 'Solved by', 'Hints bought'], d.puzzles.map((p) => `<tr><td>${esc(p.title)}</td><td>${p.solved}</td><td>${p.hinted}</td></tr>`))}`;
    case 'spot': return `<p>Average found: ${d.avgFound} of ${d.total} · average wrong clicks ${d.avgMisses}</p>`;
    case 'puzzle': return `<p>${d.completed} completed · ${d.attempts} total moves · ${d.pieces} pieces</p>`;
    case 'memory': return `<p>Average moves: ${d.avgMoves}${d.bestMoves ? ` · best: ${d.bestMoves}` : ''}</p>`;
    case 'wordsearch': return bars(d.words, (w) => esc(w.word), (w) => w.found, Math.max(1, ...d.words.map((w) => w.found)));
    case 'scavenger': return tbl(['Challenge', 'Approved', 'Waiting'], d.items.map((i) => `<tr><td>${esc(i.title)}</td><td>${i.approved}</td><td>${i.pending}</td></tr>`));
    case 'caption': return tbl(['Caption', 'By', 'Votes', 'Status', ''], d.captions.map((c) => `<tr><td>${esc(c.text)}</td><td>${esc(c.by)}</td><td>${c.votes}</td><td>${esc(c.status)}${c.reports ? ` · ${c.reports} reports` : ''}</td><td>${c.status === 'approved' ? `<button class="btn sm danger" data-rmsub="${c.id}">Remove</button>` : ''}</td></tr>`));
    case 'thisorthat': return d.questions.map((q) => `<div class="hbar"><span style="min-width:220px">${esc(q.a)} vs ${esc(q.b)}</span><div class="tt-bar" style="flex:1;margin:0">${q.total ? `<span style="flex:${q.a || 0.001};background:var(--orange)">${q.a}</span><span style="flex:${q.b || 0.001};background:var(--navy-600)">${q.b}</span>` : ''}</div></div>`).join('');
    case 'bingo': return `<p>${d.winners} bingo${d.winners === 1 ? '' : 's'}</p>${bars(d.squares, (s) => esc(s.text), (s) => s.done, Math.max(1, ...d.squares.map((s) => s.done)))}`;
    case 'race': return `${tbl(['Team', 'Checkpoints', 'Finished'], d.teams.map((t) => `<tr><td>${esc(t.name)}</td><td>${t.progress}</td><td>${t.finishedAt ? when(t.finishedAt) : ''}</td></tr>`))}${tbl(['Checkpoint', 'Completed by', 'Attempts'], d.checkpoints.map((c) => `<tr><td>${esc(c.title)}</td><td>${c.done}</td><td>${c.attempts}</td></tr>`))}`;
    case 'story': return d.stories.map((st) => `<h3>${esc(st.title)} · ${st.votes} votes ${st.done ? '<span class="pill green">Finished</span>' : ''}</h3><div class="list">${st.sentences.map((s) => `<div class="item"><div class="grow" style="${s.status === 'ok' ? '' : 'text-decoration:line-through;color:var(--muted)'}">${esc(s.text)}<div class="muted" style="font-size:12px">${esc(s.by)}${s.reports ? ` · ${s.reports} reports` : ''}${s.status !== 'ok' ? ` · ${esc(s.status)}` : ''}</div></div>${s.status === 'ok' ? `<button class="btn sm danger" data-mod="${s.id}" data-story="${st.id}" data-action="remove">Remove</button>` : `<button class="btn sm" data-mod="${s.id}" data-story="${st.id}" data-action="restore">Restore</button>`}</div>`).join('') || '<p class="muted">No sentences yet</p>'}</div>`).join('');
    default: return `<pre>${esc(JSON.stringify(d, null, 2))}</pre>`;
  }
}

// ---------- settings ----------
function settingsPage(el) {
  const s = A.settings, p = s.points;
  el.innerHTML = `${tabs('settings')}<form id="fg-set" class="fi-stack">
  <section class="card panel"><h2 class="mb">Default Fun Rewards points</h2><p class="muted" style="font-size:14px">Paid automatically from the company points bank when the requirement is met. Each game can override these.</p><div class="ed-grid">
    ${[['participate', 'Playing a game'], ['complete', 'Completing a game'], ['win', 'Winning (1st place)'], ['second', '2nd place'], ['third', '3rd place'], ['team', 'Joining a team competition']].map(([k, l]) => field(l, `<input class="input" type="number" min="0" name="${k}" value="${p[k]}">`)).join('')}
    ${field('Monthly challenge: games to complete', `<input class="input" type="number" min="0" name="monthlyGames" value="${p.monthlyGames}">`, '0 turns it off')}${field('Monthly challenge points', `<input class="input" type="number" min="0" name="monthlyPoints" value="${p.monthlyPoints}">`)}
    <div class="field wide"><label>Milestones (one per line: games completed = points)</label><textarea class="input" name="milestones" rows="4">${esc((p.milestones || []).map((m) => `${m.games} = ${m.points}`).join('\n'))}</textarea></div></div></section>
  <section class="card panel"><h2 class="mb">Badges and announcements</h2>${toggle('badges', s.badges, 'Award achievement badges (shown in the Trophy Case)')}<br>${toggle('announceWins', s.announceWins, 'Post game winners to the Fun Rewards feed')}
    <div class="fg-badges mt">${A.badges.map((b) => `<div class="fg-badge"><div class="e">${b.emoji}</div><b style="font-size:12px">${esc(b.name)}</b><div class="muted" style="font-size:11px">${esc(b.description)}</div></div>`).join('')}</div></section>
  <section class="card panel"><h2 class="mb">Content screening</h2><p class="muted" style="font-size:14px">Everything employees write in games (story sentences, captions, facts, comments, notes) is checked automatically for profanity, slurs, sexual content, threats and harassment, and blocked before anyone sees it. Employees can report anything that slips through, and you can remove it from Review or the game report. Add your own words or phrases to block:</p>
    <textarea class="input" name="extraWords" rows="4" placeholder="one word or phrase per line">${esc((s.moderation?.extraWords || []).join('\n'))}</textarea></section>
  ${ENV.isAdmin ? '<div class="row" style="justify-content:flex-end"><button class="btn primary big">Save settings</button></div>' : '<p class="muted">Only your company admin can change these settings.</p>'}</form>`;
  wireCommon(el);
  el.querySelector('#fg-set').onsubmit = async (e) => {
    e.preventDefault();
    const f = e.target;
    const points = Object.fromEntries(['participate', 'complete', 'win', 'second', 'third', 'team', 'monthlyGames', 'monthlyPoints'].map((k) => [k, Number(f[k].value || 0)]));
    points.milestones = f.milestones.value.split('\n').map((l) => l.split('=').map((x) => Number(x.trim()))).filter((x) => x[0] > 0).map(([games, pts]) => ({ games, points: pts || 0 }));
    try {
      await fgapi('/admin/settings', { method: 'PUT', body: { points, badges: f.badges.checked, announceWins: f.announceWins.checked, moderation: { extraWords: f.extraWords.value.split('\n') } } });
      toast('Settings saved'); await load(); settingsPage(el);
    } catch (err) { toast(err.message, true); }
  };
}
