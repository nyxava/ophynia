import { HEXAGON } from './hexagon.js';
import { resultWorkbook, matrixWorkbook } from './xlsx.js';
import { assess, toMarkdown, toRis, show, compare, pairsOf, MODELS } from './agent.js';
const $ = (id) => document.getElementById(id);
const el = (tag, props = {}, ...kids) => { const e = document.createElement(tag); Object.assign(e, props); e.append(...kids); return e; };
const sv = (tag, a = {}, text) => { const e = document.createElementNS('http://www.w3.org/2000/svg', tag); for (const k in a) e.setAttribute(k, a[k]); if (text !== undefined) e.textContent = text; return e; };
const pol = (x, y, r, i) => [x + r * Math.sin(i * Math.PI / 3), y - r * Math.cos(i * Math.PI / 3)];
const pts = (x, y, r) => [0, 1, 2, 3, 4, 5].map((i) => pol(x, y, Array.isArray(r) ? r[i] : r, i).map((n) => n.toFixed(1)).join()).join(' ');
const safe = (u) => (/^https:\/\//.test(u) ? u : '#');

const STORE = 'ophynia-matrix-v2';
let saved = []; try { const v = JSON.parse(localStorage.getItem(STORE)); if (Array.isArray(v)) saved = v.filter((r) => r?.version === 2 && r.criteria?.length === 6); } catch {}
const save = () => { try { localStorage.setItem(STORE, JSON.stringify(saved)); } catch {} };
let current = saved[0] || null, chosen = 0, job = null;
let draft = {}; // expert scores given before a run, so without having seen the result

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
const BASIS = { measured: '■ Calculated from data', evidence: '⬡ Supported by sources', judgment: '○ AI judgment, no source', none: '· Not assessed' };
const link = (ref) => { const s = current.sources.find((y) => y.ref === ref); return s ? el('a', { href: safe(s.url), target: '_blank', rel: 'noopener', textContent: ref, title: s.title }) : ref; };
const links = (refs) => refs.flatMap((x, i) => (i ? [', ', link(x)] : [link(x)]));
const plural = (n) => (n === 1 ? '1 quote' : `${n} quotes`);
function drawPanel() {
  const c = HEXAGON[chosen], k = current?.criteria[chosen], box = $('panel'), expert = $('expert').checked;
  box.replaceChildren(el('h2', { textContent: `${chosen + 1}. ${c.title}${k?.score != null ? `: ${k.score} / 5` : ''}` }));
  c.questions.forEach((x, j) => {
    const a = k?.answers[j], d = el('div', {}, el('h3', { textContent: `${x.id} ${x.ask}` }), el('p', { textContent: a?.reason || x.check }));
    if (a) {
      const facts = [BASIS[a.basis]]; if (a.confidence) facts.push(`${a.confidence} confidence`);
      if (a.range) facts.push(a.range[0] === a.range[1] ? 'assessors agree' : `assessors from ${a.range[0]} to ${a.range[1]}`);
      d.append(el('p', { className: 'small', textContent: facts.join(' · ') }));
      if (a.support.length || a.against) {
        const more = el('details', {}, el('summary', { textContent: [a.support.length && plural(a.support.length), a.against && 'counter-argument'].filter(Boolean).join(' and ').replace(/^c/, 'C') }));
        for (const s of a.support) more.append(el('blockquote', {}, `“${s.quote}” `, link(s.ref)));
        if (a.against) more.append(el('p', {}, el('b', { textContent: 'Against: ' }), a.against));
        d.append(more);
      }
    }
    if (expert) {
      const sel = el('select', { id: `mine-${x.id}` }, el('option', { value: '', textContent: '–' }), ...[0, 1, 2, 3, 4, 5].map((n) => el('option', { value: n, textContent: n })));
      const own = current ? (current.expert ||= {}) : draft; sel.value = own[x.id] ?? '';
      sel.onchange = () => { if (sel.value === '') delete own[x.id]; else own[x.id] = Number(sel.value); if (current) { current.expertBlind = false; save(); } drawAgreement(); };
      d.append(el('div', { className: 'mine' }, el('label', { htmlFor: sel.id, textContent: 'Your score' }), sel));
      if (!a) d.append(el('p', { className: 'small', textContent: `0–1: ${x.low}. 2–3: ${x.mid}. 4–5: ${x.high}.` }));
    }
    box.append(el('div', { className: 'answer' }, el('div', { className: 'n', textContent: a ? show(a.score) : '⬡', ariaLabel: a ? (a.score === null ? 'Not assessed' : `Score ${a.score} out of 5`) : '' }), d));
  });
}
function drawAgreement() {
  const out = $('agree'); if (!$('expert').checked) { out.textContent = ''; return; }
  if (!current) { out.textContent = `${Object.keys(draft).length} of 36 scored. Score first, then run the assessment for a blind comparison.`; return; }
  const q = compare(pairsOf(current));
  out.textContent = q ? `${q.n} compared: ${Math.round(q.withinOne * 100)}% within one point, mean error ${q.meanError}${q.kappa === null ? '' : `, weighted kappa ${q.kappa}`}.${current.expertBlind ? ' Scored blind.' : ''}` : 'Give your score to a question that Ophynia answered.';
}
function drawHead() {
  const h = $('head'); h.replaceChildren(); if (!current) return;
  h.append(el('h2', { textContent: `⬡ ${current.theme}` }));
  h.append(el('p', { className: 'soft', textContent: `${current.score == null ? (current.mode === 'data' ? 'Data-only result: add a Claude key for a full score.' : 'Not enough answers for an overall score.') : `Overall ${current.score} / 5, from ${current.scoreRange[0]} to ${current.scoreRange[1]} when one criterion is left out.`} ${current.answered} of 36 questions answered.` }));
  if (current.summary) h.append(el('p', { textContent: current.summary }));
  if (current.counterCase) h.append(el('p', {}, el('b', { textContent: 'The case against: ' }), current.counterCase));
  if (current.nextStep) h.append(el('p', {}, el('b', { textContent: 'First step: ' }), current.nextStep));
  for (const w of current.warnings) h.append(el('p', { className: 'small', textContent: `● ${w}` }));
  h.append(el('p', { className: 'small soft', textContent: `Search used: ${current.protocol.query}` }));
  const xl = el('button', { className: 'main', textContent: 'Download Excel' }), md = el('button', { textContent: 'Report (Markdown)' }), js = el('button', { textContent: 'Data (JSON)' }), ris = el('button', { textContent: 'References (RIS)' }), fresh = el('button', { textContent: 'New assessment' });
  xl.onclick = () => download('xlsx', resultWorkbook(current), XLSX);
  md.onclick = () => download('md', toMarkdown(current), 'text/markdown'); js.onclick = () => download('json', JSON.stringify(current, null, 2), 'application/json');
  ris.onclick = () => download('ris', toRis(current), 'application/x-research-info-systems'); fresh.onclick = () => { current = null; draft = {}; $('theme').value = ''; $('status').textContent = ''; draw(); $('theme').focus(); };
  const row = el('div', { className: 'row' }, xl, md, js, ris, fresh); row.style.margin = '0 0 28px'; h.append(row);
}
const XLSX = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
function download(ext, text, type, label = current?.theme || 'result') {
  const name = `ophynia-${(ext === 'csv' ? 'matrix' : label).toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '-').slice(0, 50)}.${ext}`;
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
function drawReview() {
  const c = current; $('gaps').hidden = !c?.gaps.length; $('conflicts').hidden = !c?.conflicts.length; $('protocol').hidden = !c; if (!c) return;
  $('gaplist').replaceChildren(...c.gaps.map((g) => el('div', { className: 'gap' }, el('h3', { textContent: g.gap }), el('p', { className: 'soft', textContent: g.why }), el('p', {}, el('b', { textContent: 'Study: ' }), g.study, ...(g.refs.length ? [' (', ...links(g.refs), ')'] : [])))));
  $('conflictlist').replaceChildren(...c.conflicts.map((x) => el('li', {}, `${x.point} `, ...links(x.oneSide), ' against ', ...links(x.otherSide))));
  const p = c.protocol, n = (x) => Number(x).toLocaleString('en-US');
  const rows = [['Search', p.query], p.altQuery && ['Wording test', `${p.altQuery} (${n(c.stats.worksOtherWording)} publications)`], ['Databases', p.databases.join(', ')],
    ['Publications', `${n(c.stats.works)}, of which ${n(c.stats.syntheses)} systematic reviews or meta-analyses`], c.stats.trials !== null && ['Clinical trials', n(c.stats.trials)], c.stats.patents !== null && ['Life science patents', n(c.stats.patents)], ['Retracted works', `${n(c.stats.retracted)}, left out`],
    p.model && ['Model', p.model], p.model && ['Assessors', p.assessors.join(', ')], p.model && ['Quotes verified', `${c.quotes.verified} of ${c.quotes.given}`], c.agreement !== null && ['Assessor agreement', `${Math.round(c.agreement * 100)}% of the questions within one point`],
    p.model && ['Tokens used', `${n(c.usage.input)} read, ${n(c.usage.cached)} read from cache, ${n(c.usage.output)} written`], ['Versions', `agent ${p.agent}, measures ${p.measures}`], ['Date', c.date.slice(0, 16).replace('T', ' ') + ' UTC']].filter(Boolean);
  $('protolist').replaceChildren(...rows.flatMap(([a, b]) => [el('dt', { textContent: a }), el('dd', { textContent: b })]));
}
function drawSources() { $('sources').hidden = !current?.sources.length; $('list').replaceChildren(...(current?.sources || []).map((s) => el('li', {}, `${s.ref} · `, el('a', { href: safe(s.url), target: '_blank', rel: 'noopener', textContent: s.title }), s.year ? ` (${s.year})` : ''))); }
function draw() { drawHex(); drawPanel(); drawHead(); drawAgreement(); drawMatrix(); drawReview(); drawSources(); }

const mode = () => { $('mode').textContent = $('ckey').value.trim() ? 'All 36 questions. The panel takes a few minutes.' : 'Data only: 6 of 36 questions. Add a Claude key below for the rest.'; };
$('ckey').addEventListener('input', mode); mode();
$('expert').addEventListener('change', () => { drawPanel(); drawAgreement(); });
$('stop').onclick = () => job?.abort();
$('xlsx').onclick = () => download('xlsx', matrixWorkbook(saved), XLSX, 'matrix');
$('csv').onclick = () => {
  const q = (s) => { s = String(s ?? ''); if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`; return `"${s.replace(/"/g, '""')}"`; }; // no spreadsheet formulas
  download('csv', '\ufeff' + [['Theme', ...HEXAGON.map((c) => c.title), 'Overall', 'Questions answered', 'Date'], ...saved.map((r) => [r.theme, ...r.criteria.map((c) => c.score), r.score, r.answered, r.date.slice(0, 10)])].map((r) => r.map(q).join(',')).join('\r\n'), 'text/csv');
};
let sure = false; $('clear').onclick = (e) => { if (!sure) { sure = true; e.target.textContent = 'Click again to empty it'; setTimeout(() => { sure = false; e.target.textContent = 'Empty the matrix'; }, 4000); return; } saved = []; current = null; save(); draw(); };
$('form').addEventListener('submit', async (ev) => {
  ev.preventDefault(); if (job) return;
  job = new AbortController(); $('go').disabled = true; $('stop').hidden = false; $('error').textContent = '';
  try {
    const r = await assess($('theme').value, { claudeKey: $('ckey').value.trim(), openalexKey: $('okey').value.trim(), model: $('model').value, depth: $('depth').value, query: $('query').value.trim(), signal: job.signal, onStep: (_, m) => { $('status').textContent = `■ ${m}…`; } });
    if (!current && Object.keys(draft).length) { r.expert = draft; r.expertBlind = true; draft = {}; }
    current = r; saved.unshift(r); saved = saved.slice(0, 30); save(); draw(); $('status').textContent = '★ Assessment finished.'; $('head').scrollIntoView({ block: 'center' });
  } catch (e) { $('status').textContent = e.name === 'AbortError' ? 'Stopped.' : ''; if (e.name !== 'AbortError') $('error').textContent = e.message; }
  finally { job = null; $('go').disabled = false; $('stop').hidden = true; }
});
draw();
