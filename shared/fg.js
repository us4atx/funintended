// Fun & Games shared UI: styles and helpers used by both the employee site and the management site.
import { CFG, capi, esc } from './fi.js';

export const fgapi = (path, opts) => capi(`/fg${path}`, opts);

// Upload an image (photo proof, game art). Resizes in the browser first so uploads stay small.
export async function uploadImage(file, max = 1200) {
  if (!file) return '';
  if (!/^image\//.test(file.type)) throw new Error('Choose an image file');
  let dataUrl;
  if (file.type === 'image/gif' || file.type === 'image/svg+xml') dataUrl = await readAsDataUrl(file);
  else {
    const img = await loadImage(URL.createObjectURL(file));
    const scale = Math.min(1, max / Math.max(img.width, img.height));
    const c = document.createElement('canvas');
    c.width = Math.round(img.width * scale); c.height = Math.round(img.height * scale);
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    dataUrl = c.toDataURL('image/jpeg', 0.85);
  }
  const r = await fgapi('/upload', { method: 'POST', body: { dataUrl } });
  return `${CFG.apiBase.replace(/\/$/, '')}${r.path}${r.id}`;
}
const readAsDataUrl = (file) => new Promise((ok, bad) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = bad; r.readAsDataURL(file); });
const loadImage = (src) => new Promise((ok, bad) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => bad(new Error('Could not read that image')); i.src = src; });

export const MODE_LABEL = { individual: 'Individual', team: 'Team', company: 'Company-wide' };
export const STATUS_PILL = { live: ['green', 'Live'], upcoming: ['blue', 'Coming up'], closed: ['', 'Closed'], draft: ['yellow', 'Draft'], archived: ['', 'Archived'] };
export const PHASE_LABEL = { collect: 'Collecting answers', review: 'Answers being reviewed', play: 'Playing', submit: 'Taking submissions', vote: 'Voting', write: 'Writing', results: 'Results' };
export const statusPill = (st) => { const [c, l] = STATUS_PILL[st] || ['', st]; return `<span class="pill ${c}">${esc(l)}</span>`; };
export function when(d) {
  if (!d) return '';
  const dt = new Date(d);
  return isNaN(dt) ? '' : dt.toLocaleString(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
}
export function duration(secs) {
  if (secs == null) return '';
  const m = Math.floor(secs / 60), s = Math.round(secs % 60);
  return m ? `${m}m ${String(s).padStart(2, '0')}s` : `${s}s`;
}
export function gameArt(g, cls = '') {
  const bg = g.imageUrl ? `background-image:url('${esc(g.imageUrl)}');background-size:cover;background-position:center` : `background:linear-gradient(135deg, ${g.color || '#6d83e8'}, color-mix(in srgb, ${g.color || '#6d83e8'} 60%, #1b2559))`;
  return `<div class="fg-art ${cls}" style="${bg}">${g.imageUrl ? '' : `<span>${esc(g.emoji || '🎮')}</span>`}</div>`;
}

// A countdown that calls onEnd once. Returns a stop function.
export function countdown(el, seconds, onEnd) {
  if (!el || seconds == null) return () => {};
  const end = Date.now() + seconds * 1000;
  let done = false;
  const tickFn = () => {
    const left = Math.max(0, (end - Date.now()) / 1000);
    el.textContent = duration(Math.ceil(left));
    el.classList.toggle('low', left <= 10);
    if (left <= 0 && !done) { done = true; clearInterval(t); onEnd?.(); }
  };
  const t = setInterval(tickFn, 250);
  tickFn();
  return () => { done = true; clearInterval(t); };
}

// ---------- styles ----------
const CSS = `
.fg .fg-art{width:100%;aspect-ratio:16/9;border-radius:12px;display:flex;align-items:center;justify-content:center;font-size:44px;color:#fff;box-shadow:inset 0 -30px 40px rgba(0,0,0,.12)}
.fg .fg-art.sq{width:48px;height:48px;aspect-ratio:auto;font-size:24px;border-radius:10px;flex:none}
.fg .fg-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:16px}
.fg .fg-card{background:var(--card-solid);border:1px solid var(--line);border-radius:14px;padding:14px;display:flex;flex-direction:column;gap:8px}
.fg .fg-card h3{margin:4px 0 0;font-size:17px}
.fg .fg-meta{display:flex;flex-wrap:wrap;gap:6px;font-size:12px}
.fg .fg-chips{display:flex;flex-wrap:wrap;gap:8px;margin:0 0 14px}
.fg .fg-chips button{border:1px solid var(--line);background:#fff;border-radius:999px;padding:6px 14px;font-weight:700;color:var(--ink-2);cursor:pointer}
.fg .fg-chips button.on{background:var(--navy-700);color:#fff;border-color:var(--navy-700)}
.fg .fg-feature{display:grid;grid-template-columns:minmax(0,260px) 1fr;gap:18px;align-items:center}
@media (max-width:700px){.fg .fg-feature{grid-template-columns:1fr}}
.fg .fg-stage{background:var(--card-solid);border:1px solid var(--line);border-radius:16px;padding:18px;min-height:240px}
.fg .fg-top{display:flex;align-items:center;gap:12px;flex-wrap:wrap;margin-bottom:12px}
.fg .fg-top .grow{flex:1;min-width:160px}
.fg .fg-timer{font-family:var(--font-display);font-size:22px;font-weight:700;background:#eef0fb;border-radius:10px;padding:4px 12px;min-width:74px;text-align:center}
.fg .fg-timer.low{background:#fde2e2;color:var(--red)}
.fg .fg-score{font-family:var(--font-display);font-size:22px;font-weight:700;color:var(--navy-700)}
.fg .fg-howto{background:#f6f7fe;border-radius:12px;padding:12px 16px;margin:10px 0}
.fg .fg-howto ol{margin:6px 0 0 18px;padding:0}
.fg .fg-howto li{margin:3px 0}
.fg .fg-big{font-family:var(--font-display);font-size:24px;font-weight:700;line-height:1.25}
.fg .fg-feedback{border-radius:12px;padding:12px 14px;margin:10px 0;font-weight:600}
.fg .fg-feedback.ok{background:#e3f6ea;color:#14532d}
.fg .fg-feedback.bad{background:#fde2e2;color:#7f1d1d}
.fg .fg-feedback.info{background:#eef0fb;color:var(--ink)}
/* jeopardy */
.fg .jp-board{display:grid;gap:6px}
.fg .jp-board .h{background:var(--navy-700);color:#fff;font-weight:800;text-align:center;padding:10px 4px;border-radius:8px;font-size:13px;display:flex;align-items:center;justify-content:center;min-height:48px}
.fg .jp-board button{background:linear-gradient(180deg,#3651ad,#1b2559);color:#fbbf24;border:0;border-radius:8px;font-family:var(--font-display);font-size:22px;font-weight:700;padding:14px 0;cursor:pointer}
.fg .jp-board button:disabled{background:#e2e5f4;color:var(--muted);font-size:14px;cursor:default}
.fg .jp-board button.right{background:#d1f2dd;color:#14532d}
.fg .jp-board button.wrong{background:#fde2e2;color:#7f1d1d}
/* showdown */
.fg .sd-board{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:12px 0}
.fg .sd-slot{background:linear-gradient(180deg,#3651ad,#1b2559);color:#fff;border-radius:10px;padding:12px 14px;display:flex;justify-content:space-between;font-weight:800;min-height:48px;align-items:center}
.fg .sd-slot.hidden{color:#fbbf24;justify-content:center;font-family:var(--font-display);font-size:20px}
.fg .sd-slot.missed{background:#7d84a8}
.fg .sd-strikes{font-size:26px;color:var(--red);letter-spacing:4px;font-weight:900}
/* choices */
.fg .fg-choices{display:grid;gap:10px;margin:12px 0}
.fg .fg-choices button{text-align:left;border:2px solid var(--line);background:#fff;border-radius:12px;padding:12px 14px;font-size:16px;font-weight:600;cursor:pointer;color:var(--ink)}
.fg .fg-choices button:hover{border-color:var(--navy-600)}
.fg .fg-choices button.sel{border-color:var(--navy-600);background:#eef0fb}
.fg .fg-choices button.right{border-color:var(--green);background:#e3f6ea}
.fg .fg-choices button.wrong{border-color:var(--red);background:#fde2e2}
/* memory */
.fg .mm-grid{display:grid;gap:8px;max-width:560px}
.fg .mm-card{aspect-ratio:3/4;border-radius:10px;border:0;cursor:pointer;font-size:34px;background:linear-gradient(135deg,var(--navy-600),var(--navy-800));color:#fff;display:flex;align-items:center;justify-content:center;overflow:hidden;padding:4px;font-weight:800;transition:transform .2s}
.fg .mm-card.up{background:#fff;border:2px solid var(--line);color:var(--ink);font-size:30px}
.fg .mm-card.done{background:#e3f6ea;border:2px solid var(--green)}
.fg .mm-card img{max-width:100%;max-height:100%;object-fit:contain}
.fg .mm-card small{font-size:14px}
/* word search */
.fg .ws-wrap{display:flex;gap:20px;flex-wrap:wrap;align-items:flex-start}
.fg .ws-grid{display:grid;gap:2px;user-select:none;touch-action:none}
.fg .ws-grid span{width:30px;height:30px;display:flex;align-items:center;justify-content:center;font-weight:800;border-radius:6px;cursor:pointer;background:#f6f7fe}
@media (max-width:600px){.fg .ws-grid span{width:22px;height:22px;font-size:12px}}
.fg .ws-grid span.sel{background:var(--yellow)}
.fg .ws-grid span.found{background:#bbf7d0}
.fg .ws-words{display:flex;flex-direction:column;gap:4px;min-width:140px}
.fg .ws-words .done{text-decoration:line-through;color:var(--muted)}
/* spot the difference */
.fg .sp-pair{display:grid;grid-template-columns:1fr 1fr;gap:10px}
@media (max-width:700px){.fg .sp-pair{grid-template-columns:1fr}}
.fg .sp-img{position:relative;border-radius:10px;overflow:hidden;cursor:crosshair;border:2px solid var(--line)}
.fg .sp-img img{display:block;width:100%;user-select:none;-webkit-user-drag:none}
.fg .sp-ring{position:absolute;border:3px solid var(--green);border-radius:50%;transform:translate(-50%,-50%);pointer-events:none;box-shadow:0 0 0 2px #fff}
.fg .sp-ring.miss{border-color:var(--red)}
.fg .sp-ring.show{border-color:var(--orange);border-style:dashed}
/* puzzle */
.fg .pz-wrap{display:flex;gap:16px;flex-wrap:wrap}
.fg .pz-board{display:grid;gap:1px;background:#d4d8ee;border-radius:8px;overflow:hidden;flex:none}
.fg .pz-slot{background:#eef0fb;position:relative}
.fg .pz-slot.over{outline:3px solid var(--orange);outline-offset:-3px}
.fg .pz-tray{display:flex;flex-wrap:wrap;gap:6px;align-content:flex-start;max-width:420px}
.fg .pz-piece{cursor:grab;border-radius:4px;box-shadow:0 2px 6px rgba(0,0,0,.25);touch-action:none}
.fg .pz-piece.pick{outline:3px solid var(--orange)}
/* escape */
.fg .er-room{position:relative;border-radius:14px;min-height:340px;overflow:hidden;background-size:cover;background-position:center}
.fg .er-obj{position:absolute;transform:translate(-50%,-50%);background:rgba(255,255,255,.92);border:0;border-radius:14px;padding:8px 10px;cursor:pointer;display:flex;flex-direction:column;align-items:center;font-weight:800;font-size:12px;color:var(--ink);box-shadow:0 6px 18px rgba(0,0,0,.25);min-width:76px}
.fg .er-obj b{font-size:30px;line-height:1.1}
.fg .er-obj.solved{background:#bbf7d0}
.fg .er-obj.locked{opacity:.75}
.fg .er-clues{display:flex;flex-direction:column;gap:6px;margin-top:12px}
.fg .er-clue{background:#fff7e6;border-left:4px solid var(--yellow);padding:8px 12px;border-radius:8px}
.fg .er-order{display:flex;flex-direction:column;gap:6px}
.fg .er-order div{display:flex;gap:6px;align-items:center;background:#f6f7fe;border-radius:8px;padding:6px 10px}
.fg .er-order div span{flex:1;font-weight:700}
/* bingo */
.fg .bg-card{display:grid;gap:6px;max-width:620px}
.fg .bg-sq{aspect-ratio:1;border:2px solid var(--line);background:#fff;border-radius:10px;padding:6px;font-size:12px;font-weight:700;cursor:pointer;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;gap:4px;color:var(--ink)}
.fg .bg-sq.on{background:var(--green);border-color:var(--green);color:#fff}
.fg .bg-sq.wait{background:#fff7e6;border-color:var(--yellow)}
.fg .bg-sq .e{font-size:20px}
/* race */
.fg .rc-track{display:flex;flex-direction:column;gap:10px}
.fg .rc-cp{border:2px solid var(--line);border-radius:12px;padding:12px 14px;background:#fff}
.fg .rc-cp.done{border-color:var(--green);background:#f0fbf4}
.fg .rc-cp.locked{opacity:.55}
.fg .rc-cp.cur{border-color:var(--orange);box-shadow:0 0 0 3px color-mix(in srgb,var(--orange) 20%,transparent)}
.fg .rc-lane{display:flex;align-items:center;gap:10px;margin:6px 0}
.fg .rc-lane .bar{flex:1}
/* story */
.fg .st-story{background:#fffdf7;border:1px solid #f3e7c9;border-radius:14px;padding:16px;font-size:17px;line-height:1.6}
.fg .st-story .s{display:inline}
.fg .st-story .s .by{font-size:11px;color:var(--muted);font-weight:700;margin:0 4px}
.fg .st-story .s button{border:0;background:none;color:var(--muted);cursor:pointer;font-size:11px;padding:0 2px}
.fg .st-prompt{font-style:italic;color:var(--ink-2)}
/* this or that */
.fg .tt-q{display:grid;grid-template-columns:1fr auto 1fr;gap:10px;align-items:stretch}
.fg .tt-q button{border:2px solid var(--line);background:#fff;border-radius:14px;padding:16px 8px;font-size:18px;font-weight:800;cursor:pointer;color:var(--ink);display:flex;flex-direction:column;align-items:center;gap:6px}
.fg .tt-q button .e{font-size:40px}
.fg .tt-q button img{max-width:100%;max-height:120px;border-radius:8px}
.fg .tt-q button.sel{border-color:var(--orange);background:#fff4ea}
.fg .tt-q .or{align-self:center;font-weight:900;color:var(--muted)}
.fg .tt-bar{display:flex;height:30px;border-radius:8px;overflow:hidden;font-weight:800;color:#fff;font-size:13px;margin-top:8px}
.fg .tt-bar span{display:flex;align-items:center;justify-content:center;min-width:34px}
/* badges & tables */
.fg .fg-badges{display:grid;grid-template-columns:repeat(auto-fill,minmax(120px,1fr));gap:10px}
.fg .fg-badge{border:1px solid var(--line);border-radius:12px;padding:10px;text-align:center;background:#fff}
.fg .fg-badge .e{font-size:30px}
.fg .fg-badge.off{opacity:.4;filter:grayscale(1)}
.fg .fg-podium{display:flex;gap:8px;align-items:flex-end;justify-content:center;margin:10px 0}
.fg .fg-podium div{background:#eef0fb;border-radius:10px 10px 0 0;padding:8px;text-align:center;width:110px;font-weight:700;font-size:13px}
.fg .fg-podium .p1{height:120px;background:#fde68a}.fg .fg-podium .p2{height:95px}.fg .fg-podium .p3{height:75px;background:#fed7aa}
.fg .fg-rows{width:100%;border-collapse:collapse}
.fg .fg-rows td,.fg .fg-rows th{padding:8px;border-bottom:1px solid var(--line);text-align:left;font-size:14px}
.fg .fg-rows tr.me td{background:#fff7e6;font-weight:700}
.fg .fg-two{display:grid;grid-template-columns:minmax(0,1fr) 300px;gap:16px}
@media (max-width:1000px){.fg .fg-two{grid-template-columns:1fr}}
.fg .fg-photo{max-width:100%;max-height:220px;border-radius:10px;display:block;margin-top:6px}
/* admin editor */
.fg .ed-sec{border:1px solid var(--line);border-radius:12px;padding:12px;margin:10px 0;background:#fbfbff}
.fg .ed-sec > .ed-h{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px;font-weight:800}
.fg .ed-item{border:1px dashed #cfd4ee;border-radius:10px;padding:10px;margin:8px 0;background:#fff}
.fg .ed-item > .ed-h{display:flex;justify-content:space-between;align-items:center;font-weight:700;color:var(--ink-2);margin-bottom:6px}
.fg .ed-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:10px}
.fg .ed-grid .wide{grid-column:1/-1}
.fg .ed-img{display:flex;gap:8px;align-items:center}
.fg .ed-img img{width:56px;height:42px;object-fit:cover;border-radius:6px;border:1px solid var(--line)}
.fg .ed-spot{position:relative;display:inline-block;max-width:100%;cursor:crosshair}
.fg .ed-spot img{display:block;max-width:100%;max-height:360px}
.fg .ed-spot .sp-ring{border-color:var(--orange)}
.fg .ed-type{display:flex;gap:12px;align-items:flex-start}
.fg .stat-row{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:12px;margin-bottom:16px}
.fg .hbar{display:flex;align-items:center;gap:8px;margin:5px 0;font-size:13px}
.fg .hbar .bar{flex:1}
.fg .hbar b{min-width:34px;text-align:right}
.fg .trend{display:flex;align-items:flex-end;gap:4px;height:120px;padding-top:8px}
.fg .trend div{flex:1;background:var(--navy-600);border-radius:4px 4px 0 0;min-height:2px;position:relative}
.fg .trend div span{position:absolute;top:-16px;left:0;right:0;text-align:center;font-size:10px;color:var(--muted)}
`;
if (!document.getElementById('fg-css')) { const s = document.createElement('style'); s.id = 'fg-css'; s.textContent = CSS; document.head.appendChild(s); }
