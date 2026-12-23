import { HEXAGON } from './hexagon.js';
import { assess, toMarkdown, show, MODELS } from './agent.js';
const $ = (id) => document.getElementById(id);
const el = (tag, props = {}, ...kids) => { const e = document.createElement(tag); Object.assign(e, props); e.append(...kids); return e; };
const sv = (tag, a = {}, text) => { const e = document.createElementNS('http://www.w3.org/2000/svg', tag); for (const k in a) e.setAttribute(k, a[k]); if (text !== undefined) e.textContent = text; return e; };
const pol = (x, y, r, i) => [x + r * Math.sin(i * Math.PI / 3), y - r * Math.cos(i * Math.PI / 3)];
const pts = (x, y, r) => [0, 1, 2, 3, 4, 5].map((i) => pol(x, y, Array.isArray(r) ? r[i] : r, i).map((n) => n.toFixed(1)).join()).join(' ');
const safe = (u) => (/^https:\/\//.test(u) ? u : '#');

const STORE = 'ophynia-matrix-v1';
let saved = []; try { const v = JSON.parse(localStorage.getItem(STORE)); if (Array.isArray(v)) saved = v.filter((r) => r?.version === 1 && r.criteria?.length === 6); } catch {}
const save = () => { try { localStorage.setItem(STORE, JSON.stringify(saved)); } catch {} };
let current = saved[0] || null, chosen = 0, job = null;

for (const m of MODELS) $('model').append(el('option', { value: m.id, textContent: m.label }));

function radar(g, x, y, R, scores, big) {
  const rings = big ? [1, .8, .6, .4, .2] : [1, .5];
  rings.forEach((k, i) => g.append(sv('polygon', { points: pts(x, y, R * k), fill: i ? 'none' : (big ? '#1f0f45' : '#24124d'), stroke: '#46327f', class: i || big ? '' : 'halo', 'stroke-width': i || big ? 1 : 2 })));
  for (let i = 0; i < 6; i++) { const [a, b] = pol(x, y, R, i); g.append(sv('line', { x1: x, y1: y, x2: a, y2: b, stroke: '#46327f' })); }
  if (scores.some((s) => s !== null)) {
    // Unanswered corners are left out of the shape, so they are not mistaken for a zero.
    const known = scores.map((s, i) => [s, i]).filter(([s]) => s !== null).map(([s, i]) => pol(x, y, R * Math.max(s, .15) / 5, i));
    if (known.length > 2) g.append(sv('polygon', { points: known.map((p) => p.map((n) => n.toFixed(1)).join()).join(' '), fill: '#d9ff6e', 'fill-opacity': big ? .3 : .45, stroke: '#d9ff6e', 'stroke-width': big ? 3 : 1.5, 'stroke-linejoin': 'round' }));
    for (const [a, b] of known) g.append(sv('circle', { cx: a, cy: b, r: big ? 5 : 2.5, fill: '#d9ff6e' }));
  }
}
function drawHex() {
  const s = sv('svg', { viewBox: '0 0 640 660', role: 'group', 'aria-label': 'The 6x6 hexagon' }), cx = 320, cy = 322, R = 135, D = 232, r = 58;
  radar(s, cx, cy, R, HEXAGON.map((_, i) => current?.criteria[i].score ?? null), true);
  HEXAGON.forEach((c, i) => {
    const [x, y] = pol(cx, cy, D, i), [a, b] = pol(cx, cy, R, i), [d, e] = pol(cx, cy, D - r, i), k = current?.criteria[i];
    s.append(sv('line', { x1: a, y1: b, x2: d, y2: e, stroke: '#7a62bd', 'stroke-dasharray': '2 5' }));
    const g = sv('g', { class: 'crit', tabindex: 0, role: 'button', 'aria-pressed': i === chosen, 'aria-label': `${i + 1}. ${c.title}. ${k?.score == null ? 'Not scored' : `${k.score} out of 5`}` });
    g.append(sv('rect', { x: x - 78, y: y - r - 4, width: 156, height: r * 2 + 34, fill: 'transparent' }));
    radar(g, x, y, r, c.questions.map((_, j) => k?.answers[j].score ?? null), false);
    if (i === chosen) g.querySelector('.halo').setAttribute('stroke', '#d9ff6e');
    g.append(sv('text', { x, y: y + r + 20, 'text-anchor': 'middle', fill: i === chosen ? '#d9ff6e' : '#fff', 'font-size': 16, 'font-weight': 600 }, `${i + 1}. ${c.short}${k?.score != null ? `  ${k.score}` : ''}`));
    const pick = () => { chosen = i; drawHex(); drawPanel(); $('hex').querySelectorAll('.crit')[i].focus(); };
    g.addEventListener('click', pick); g.addEventListener('keydown', (ev) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); pick(); } });
    s.append(g);
  });
  if (current?.score != null) { s.append(sv('text', { x: cx, y: cy + 12, 'text-anchor': 'middle', fill: '#fff', stroke: '#150732', 'stroke-width': 6, 'paint-order': 'stroke', 'font-size': 42, 'font-weight': 700 }, String(current.score))); }
  $('hex').replaceChildren(s);
}
const BASIS = { measured: '■ Calculated from publication data', evidence: '⬡ Supported by sources', judgment: '○ AI judgment, no source', none: '· Not assessed' };
function drawPanel() {
  const c = HEXAGON[chosen], k = current?.criteria[chosen], box = $('panel'); box.replaceChildren(el('h2', { textContent: `${chosen + 1}. ${c.title}${k?.score != null ? `: ${k.score} / 5` : ''}` }));
  c.questions.forEach((x, j) => {
    const a = k?.answers[j], d = el('div', {}, el('h3', { textContent: `${x.id} ${x.ask}` }), el('p', { textContent: a?.reason || x.check }));
    if (a) { const p = el('p', { className: 'small' }, BASIS[a.basis]); if (a.refs.length) { p.append(': '); a.refs.forEach((ref, n) => { const s = current.sources.find((y) => y.ref === ref); if (s) p.append(n ? ', ' : '', el('a', { href: safe(s.url), target: '_blank', rel: 'noopener', textContent: ref, title: s.title })); }); } d.append(p); }
    box.append(el('div', { className: 'answer' }, el('div', { className: 'n', textContent: a ? show(a.score) : '⬡', ariaLabel: a ? (a.score === null ? 'Not assessed' : `Score ${a.score} out of 5`) : '' }), d));
  });
}
function drawHead() {
  const h = $('head'); h.replaceChildren(); if (!current) return;
  h.append(el('h2', { textContent: `⬡ ${current.theme}` }));
  h.append(el('p', { className: 'soft', textContent: `${current.score == null ? (current.mode === 'data' ? 'Data-only result: add a Claude key for a full score.' : 'Not enough answers for an overall score.') : `Overall ${current.score} / 5.`} ${current.answered} of 36 questions answered.` }));
  if (current.summary) h.append(el('p', { textContent: current.summary }));
  if (current.nextStep) h.append(el('p', {}, el('b', { textContent: 'First step: ' }), current.nextStep));
  for (const w of current.warnings) h.append(el('p', { className: 'small', textContent: `● ${w}` }));
  h.append(el('p', { className: 'small soft', textContent: `Search used: ${current.query}` }));
  const md = el('button', { textContent: 'Download the report' }), js = el('button', { textContent: 'Download the data (JSON)' });
  md.onclick = () => download('md', toMarkdown(current), 'text/markdown'); js.onclick = () => download('json', JSON.stringify(current, null, 2), 'application/json');
  const row = el('div', { className: 'row' }, md, js); row.style.margin = '0 0 28px'; h.append(row);
}
function download(ext, text, type) {
  const name = `ophynia-${(ext === 'csv' ? 'matrix' : current.theme).toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '-').slice(0, 50)}.${ext}`;
  const a = el('a', { href: URL.createObjectURL(new Blob([text], { type })), download: name }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
function drawMatrix() {
  $('matrix').hidden = !saved.length; const t = $('table'); t.replaceChildren();
  t.append(el('thead', {}, el('tr', {}, el('th', { textContent: 'Theme', scope: 'col' }), ...HEXAGON.map((c, i) => el('th', { scope: 'col', textContent: `${i + 1}. ${c.short}` })), el('th', { scope: 'col', textContent: 'Overall' }), el('th', { scope: 'col', textContent: '' }))));
  const b = el('tbody'); saved.forEach((r, n) => {
    const open = el('button', { className: 'link', textContent: r.theme }), del = el('button', { textContent: 'Remove', ariaLabel: `Remove ${r.theme}` });
    open.onclick = () => { current = r; draw(); $('head').scrollIntoView({ block: 'center' }); };
    del.onclick = () => { saved.splice(n, 1); if (current === r) current = saved[0] || null; save(); draw(); };
    b.append(el('tr', {}, el('td', {}, open), ...r.criteria.map((c) => el('td', { textContent: show(c.score) })), el('td', { textContent: show(r.score) }), el('td', {}, del)));
  }); t.append(b);
}
function drawSources() { $('sources').hidden = !current?.sources.length; $('list').replaceChildren(...(current?.sources || []).map((s) => el('li', {}, `${s.ref} · `, el('a', { href: safe(s.url), target: '_blank', rel: 'noopener', textContent: s.title }), s.year ? ` (${s.year})` : ''))); }
function draw() { drawHex(); drawPanel(); drawHead(); drawMatrix(); drawSources(); }

const mode = () => { $('mode').textContent = $('ckey').value.trim() ? 'All 36 questions' : 'Data only: 6 of 36 questions. Add a Claude key below for the rest.'; };
$('ckey').addEventListener('input', mode); mode();
$('stop').onclick = () => job?.abort();
$('csv').onclick = () => {
  const q = (s) => { s = String(s ?? ''); if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`; return `"${s.replace(/"/g, '""')}"`; }; // no spreadsheet formulas
  download('csv', '\ufeff' + [['Theme', ...HEXAGON.map((c) => c.title), 'Overall', 'Questions answered', 'Date'], ...saved.map((r) => [r.theme, ...r.criteria.map((c) => c.score), r.score, r.answered, r.date.slice(0, 10)])].map((r) => r.map(q).join(',')).join('\r\n'), 'text/csv');
};
let sure = false; $('clear').onclick = (e) => { if (!sure) { sure = true; e.target.textContent = 'Click again to empty it'; setTimeout(() => { sure = false; e.target.textContent = 'Empty the matrix'; }, 4000); return; } saved = []; current = null; save(); draw(); };
$('form').addEventListener('submit', async (ev) => {
  ev.preventDefault(); if (job) return;
  job = new AbortController(); $('go').disabled = true; $('stop').hidden = false; $('error').textContent = '';
  try {
    const r = await assess($('theme').value, { claudeKey: $('ckey').value.trim(), openalexKey: $('okey').value.trim(), model: $('model').value, query: $('query').value.trim(), signal: job.signal, onStep: (_, m) => { $('status').textContent = `■ ${m}…`; } });
    current = r; saved.unshift(r); saved = saved.slice(0, 50); save(); draw(); $('status').textContent = '★ Assessment finished.'; $('head').scrollIntoView({ block: 'center' });
  } catch (e) { $('status').textContent = e.name === 'AbortError' ? 'Stopped.' : ''; if (e.name !== 'AbortError') $('error').textContent = e.message; }
  finally { job = null; $('go').disabled = false; $('stop').hidden = true; }
});
draw();
