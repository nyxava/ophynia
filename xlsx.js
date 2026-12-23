// Coloured Excel workbooks, written without any dependency. Works in a browser and in Node.
import { HEXAGON, MIN_ANSWERS } from './hexagon.js';

const V = '1B093E', P = '46327F', L = 'D9FF6E', PALE = 'F3F0FA', LINE = 'D5CCE8', INK = '1B093E', SOFT = '5F5478', W = 'FFFFFF';
const esc = (s) => String(s ?? '').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g, '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]).slice(0, 32000);
export const col = (n) => { let s = ''; for (n++; n; n = Math.floor((n - 1) / 26)) s = String.fromCharCode(65 + (n - 1) % 26) + s; return s; };

// ---------- minimal workbook writer ----------

const CRC = Uint32Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; });
function zip(files) {
  const enc = new TextEncoder(), parts = [], dir = []; let at = 0, size = 0;
  for (const [name, text] of files) {
    const n = enc.encode(name), d = enc.encode(text); let c = ~0; for (const b of d) c = CRC[(c ^ b) & 255] ^ (c >>> 8); c = ~c >>> 0;
    const head = (sig, extra) => { const b = new DataView(new ArrayBuffer(extra ? 46 : 30)); let o = 0; const u2 = (v) => { b.setUint16(o, v, true); o += 2; }, u4 = (v) => { b.setUint32(o, v, true); o += 4; };
      u4(sig); if (extra) u2(20); u2(20); u2(0x800); u2(0); u2(0); u2(0x21); u4(c); u4(d.length); u4(d.length); u2(n.length); u2(0); if (extra) { u2(0); u2(0); u2(0); u4(0); u4(at); } return new Uint8Array(b.buffer); };
    parts.push(head(0x04034b50, false), n, d); const h = head(0x02014b50, true); dir.push(h, n); size += 46 + n.length; at += 30 + n.length + d.length;
  }
  const e = new DataView(new ArrayBuffer(22)); e.setUint32(0, 0x06054b50, true); e.setUint16(8, files.length, true); e.setUint16(10, files.length, true); e.setUint32(12, size, true); e.setUint32(16, at, true);
  const all = [...parts, ...dir, new Uint8Array(e.buffer)], out = new Uint8Array(all.reduce((a, b) => a + b.length, 0)); let o = 0; for (const p of all) { out.set(p, o); o += p.length; } return out;
}

class Sheet {
  constructor(name, widths, { tab = P, freeze, landscape = true, onePage } = {}) { Object.assign(this, { name, widths, tab, freeze, landscape, onePage, rows: new Map(), heights: {}, merges: [], scales: [], links: [], filter: null }); }
  /** v: text, number, null, or { f: formula, v: value } */
  set(r, c, v, style = {}) { if (!this.rows.has(r)) this.rows.set(r, new Map()); this.rows.get(r).set(c, { v, style }); return this; }
  band(r, from, to, style) { for (let c = from; c <= to; c++) if (!this.rows.get(r)?.has(c)) this.set(r, c, null, style); return this; }
  merge(r1, c1, r2, c2) { this.merges.push(`${col(c1)}${r1}:${col(c2)}${r2}`); return this; }
}

function workbook(sheets) {
  const fonts = [], fills = ['<fill><patternFill patternType="none"/></fill>', '<fill><patternFill patternType="gray125"/></fill>'], borders = ['<border><left/><right/><top/><bottom/><diagonal/></border>'], xfs = [];
  const add = (list, x) => { const i = list.indexOf(x); return i < 0 ? list.push(x) - 1 : i; };
  const style = (s) => {
    const f = add(fonts, `<font>${s.bold ? '<b/>' : ''}${s.link ? '<u/>' : ''}<sz val="${s.size || 11}"/><color rgb="FF${s.color || INK}"/><name val="Calibri"/><family val="2"/></font>`);
    const l = s.fill ? add(fills, `<fill><patternFill patternType="solid"><fgColor rgb="FF${s.fill}"/><bgColor indexed="64"/></patternFill></fill>`) : 0;
    const e = (t) => `<${t} style="${s.edge === W ? 'medium' : 'thin'}"><color rgb="FF${s.edge}"/></${t}>`, b = s.edge ? add(borders, `<border>${['left', 'right', 'top', 'bottom'].map(e).join('')}<diagonal/></border>`) : 0;
    return add(xfs, `<xf numFmtId="${s.format === '0.0' ? 164 : 0}" fontId="${f}" fillId="${l}" borderId="${b}" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="${s.align || 'left'}" vertical="${s.valign || 'center'}"${s.wrap === false ? '' : ' wrapText="1"'}${s.indent ? ` indent="${s.indent}"` : ''}/></xf>`);
  };
  style({ wrap: false });
  const used = new Set(), files = [];
  for (const s of sheets) { const base = s.name.replace(/[\\/?*[\]:]/g, ' ').replace(/^'+|'+$/g, '').replace(/\s+/g, ' ').trim().slice(0, 28) || 'Sheet'; let n = base, i = 2; while (used.has(n.toLowerCase())) n = `${base.slice(0, 25)} ${i++}`; used.add(n.toLowerCase()); s.id = n; }
  sheets.forEach((s, i) => {
    const rows = [...s.rows].sort((a, b) => a[0] - b[0]).map(([r, cells]) => `<row r="${r}"${s.heights[r] ? ` ht="${s.heights[r]}" customHeight="1"` : ''}>${[...cells].sort((a, b) => a[0] - b[0]).map(([c, { v, style: t }]) => {
      const at = `r="${col(c)}${r}" s="${style(t)}"`, num = (x) => (typeof x === 'number' ? `<v>${x}</v>` : '');
      if (v && typeof v === 'object') return typeof v.v === 'number' ? `<c ${at}><f>${esc(v.f)}</f>${num(v.v)}</c>` : `<c ${at} t="str"><f>${esc(v.f)}</f><v></v></c>`;
      if (typeof v === 'number') return `<c ${at}>${num(v)}</c>`;
      return v === null || v === undefined || v === '' ? `<c ${at}/>` : `<c ${at} t="inlineStr"><is><t xml:space="preserve">${esc(v)}</t></is></c>`; // always text, so never run as a formula
    }).join('')}</row>`).join('');
    const pane = s.freeze ? `<pane${s.freeze[1] ? ` xSplit="${s.freeze[1]}"` : ''}${s.freeze[0] ? ` ySplit="${s.freeze[0]}"` : ''} topLeftCell="${col(s.freeze[1])}${s.freeze[0] + 1}" activePane="${s.freeze[1] ? (s.freeze[0] ? 'bottomRight' : 'topRight') : 'bottomLeft'}" state="frozen"/>` : '';
    files.push([`xl/worksheets/sheet${i + 1}.xml`, `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheetPr><tabColor rgb="FF${s.tab}"/><pageSetUpPr fitToPage="1"/></sheetPr><sheetViews><sheetView showGridLines="0" workbookViewId="0"${i ? '' : ' tabSelected="1"'}>${pane}</sheetView></sheetViews><sheetFormatPr defaultRowHeight="16"/><cols>${s.widths.map((w, c) => `<col min="${c + 1}" max="${c + 1}" width="${w}" customWidth="1"/>`).join('')}</cols><sheetData>${rows}</sheetData>${s.filter ? `<autoFilter ref="${s.filter}"/>` : ''}${s.merges.length ? `<mergeCells count="${s.merges.length}">${s.merges.map((m) => `<mergeCell ref="${m}"/>`).join('')}</mergeCells>` : ''}${s.scales.map((ref, n) => `<conditionalFormatting sqref="${ref}"><cfRule type="colorScale" priority="${n + 1}"><colorScale><cfvo type="num" val="0"/><cfvo type="num" val="2.5"/><cfvo type="num" val="5"/><color rgb="FFF29B8E"/><color rgb="FFFBE7A1"/><color rgb="FF8FD14F"/></colorScale></cfRule></conditionalFormatting>`).join('')}${s.links.length ? `<hyperlinks>${s.links.map(([ref, u], n) => (u.startsWith('#') ? `<hyperlink ref="${ref}" location="${esc(u.slice(1))}"/>` : `<hyperlink ref="${ref}" r:id="rId${n + 1}"/>`)).join('')}</hyperlinks>` : ''}<pageMargins left="0.4" right="0.4" top="0.5" bottom="0.5" header="0.3" footer="0.3"/><pageSetup paperSize="9" orientation="${s.landscape ? 'landscape' : 'portrait'}" fitToWidth="1" fitToHeight="${s.onePage ? 1 : 0}"/></worksheet>`]);
    const out = s.links.map(([, u], n) => [u, n]).filter(([u]) => !u.startsWith('#')); if (out.length) files.push([`xl/worksheets/_rels/sheet${i + 1}.xml.rels`, `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${out.map(([u, n]) => `<Relationship Id="rId${n + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/hyperlink" Target="${esc(u)}" TargetMode="External"/>`).join('')}</Relationships>`]);
  });
  const X = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>', T = 'application/vnd.openxmlformats-officedocument.spreadsheetml', R = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships', list = (t, a) => `<${t} count="${a.length}">${a.join('')}</${t}>`;
  return zip([['[Content_Types].xml', `${X}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="${T}.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="${T}.styles+xml"/>${sheets.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="${T}.worksheet+xml"/>`).join('')}</Types>`],
    ['_rels/.rels', `${X}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="${R}/officeDocument" Target="xl/workbook.xml"/></Relationships>`],
    ['xl/workbook.xml', `${X}<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="${R}"><sheets>${sheets.map((s, i) => `<sheet name="${esc(s.id)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets>${sheets.some((s) => s.filter) ? `<definedNames>${sheets.map((s, i) => (s.filter ? `<definedName name="_xlnm._FilterDatabase" localSheetId="${i}" hidden="1">'${esc(s.id.replace(/'/g, "''"))}'!${s.filter.replace(/([A-Z]+)(\d+)/g, '$$$1$$$2')}</definedName>` : '')).join('')}</definedNames>` : ''}<calcPr calcId="191029" fullCalcOnLoad="1"/></workbook>`],
    ['xl/_rels/workbook.xml.rels', `${X}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${sheets.map((_, i) => `<Relationship Id="rId${i + 1}" Type="${R}/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('')}<Relationship Id="rId${sheets.length + 1}" Type="${R}/styles" Target="styles.xml"/></Relationships>`],
    ['xl/styles.xml', `${X}<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><numFmts count="1"><numFmt numFmtId="164" formatCode="0.0"/></numFmts>${list('fonts', fonts)}${list('fills', fills)}${list('borders', borders)}<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>${list('cellXfs', xfs)}<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`], ...files]);
}

// ---------- the sheets ----------

const lines = (text, width) => String(text ?? '').split('\n').reduce((a, l) => a + Math.max(1, Math.ceil(l.length / (width * 1.02))), 0);
const HEAD = { fill: P, color: W, bold: true, edge: W, align: 'center' }, SCORE = { fill: PALE, bold: true, align: 'center', edge: W, format: '0.0' };
function title(s, text, sub, last) {
  s.set(1, 0, text, { fill: V, color: W, bold: true, size: 20, indent: 1 }).band(1, 1, last, { fill: V }).merge(1, 0, 1, last); s.heights[1] = 44;
  s.set(2, 0, sub, { fill: V, color: L, size: 12, indent: 1 }).band(2, 1, last, { fill: V }).merge(2, 0, 2, last); s.heights[2] = 26; s.heights[3] = 12;
}
function legend(s, r, from) {
  s.set(r, from, 'Scale', { color: SOFT, align: 'right' }); for (let i = 0; i < 6; i++) s.set(r, from + 1 + i, i, { ...SCORE, format: '' }); s.scales.push(`${col(from + 1)}${r}:${col(from + 6)}${r}`);
  s.set(r + 1, from + 1, 'low', { color: SOFT, align: 'center', size: 10 }).set(r + 1, from + 6, 'high', { color: SOFT, align: 'center', size: 10 });
}

function resultSheet(r, name = 'Matrix 6x6') {
  const s = new Sheet(name, [26, 25, 25, 25, 25, 25, 25, 13], { tab: L, onePage: true });
  title(s, r.theme, `Ophynia · ${r.answered} of 36 questions answered · ${r.date.slice(0, 10)}`, 7); if (r.theme.length > 85) s.heights[1] = 64;
  ['Criterion', 'Question 1', 'Question 2', 'Question 3', 'Question 4', 'Question 5', 'Question 6', 'Average'].forEach((h, c) => s.set(4, c, h, HEAD)); s.heights[4] = 26;
  r.criteria.forEach((c, i) => {
    const q = 5 + i * 2, n = q + 1;
    s.set(q, 0, `${i + 1}. ${c.title}`, { fill: V, color: W, bold: true, edge: W, indent: 1 }).set(n, 0, null, { fill: V, edge: W }).merge(q, 0, n, 0);
    c.answers.forEach((a, j) => { s.set(q, j + 1, a.ask, { fill: PALE, color: SOFT, size: 10, edge: W, align: 'center' }); s.set(n, j + 1, a.score, { ...SCORE, size: 18, format: Number.isInteger(a.score) ? '' : '0.0' }); });
    const f = { f: `IF(COUNT(B${n}:G${n})>=${MIN_ANSWERS},ROUND(AVERAGE(B${n}:G${n}),1),"")`, v: c.score ?? '' };
    s.set(q, 7, f, { ...SCORE, size: 18 }).set(n, 7, null, { ...SCORE, size: 18 }).merge(q, 7, n, 7);
    s.heights[q] = Math.max(32, 14 * Math.max(...c.answers.map((a) => lines(a.ask, 23)))) + 4; s.heights[n] = 34; s.scales.push(`B${n}:G${n}`, `H${q}`);
  });
  const avg = r.criteria.map((_, i) => `H${5 + i * 2}`).join(',');
  s.set(17, 0, 'Overall score', { fill: V, color: L, bold: true, size: 14, indent: 1, edge: W }).band(17, 1, 6, { fill: V }).merge(17, 0, 17, 6);
  s.set(17, 7, { f: `IF(COUNT(${avg})=6,ROUND(AVERAGE(${avg}),1),"")`, v: r.score ?? '' }, { ...SCORE, size: 20 }); s.heights[17] = 40; s.scales.push('H17');
  legend(s, 19, 0);
  let at = 22; const note = (k, t) => { if (!t) return; s.set(at, 0, k, { bold: true, valign: 'top', fill: PALE, indent: 1, edge: W }).set(at, 1, t, { valign: 'top', fill: PALE, edge: W }).band(at, 2, 7, { fill: PALE, edge: W }).merge(at, 1, at, 7); s.heights[at] = Math.max(24, 16 * lines(t, 150) + 8); at++; };
  if (r.problem !== r.theme) note('Problem assessed', r.problem); note('Summary', r.summary); note('The case against', r.counterCase); note('First step', r.nextStep);
  if (r.score === null) note('Note', `An overall score needs all six criteria, and a criterion needs at least ${MIN_ANSWERS} answers.${r.mode === 'data' ? ' This result uses publication data only.' : ''}`);
  return s;
}

function tableSheet(name, heading, sub, widths, heads, rows, opt = {}) {
  const s = new Sheet(name, widths, { freeze: [4, opt.freeze || 0], ...opt }), last = heads.length - 1; title(s, heading, sub, last);
  heads.forEach((h, c) => s.set(4, c, h, HEAD)); s.heights[4] = 30;
  rows.forEach((row, i) => { const r = 5 + i; let h = 1;
    row.forEach((v, c) => { const t = (v && typeof v === 'object' && v.style) || {}, x = t && v && typeof v === 'object' && 'text' in v ? v.text : v; s.set(r, c, x, { valign: 'top', edge: LINE, fill: i % 2 ? PALE : W, ...t }); if (typeof x === 'string') h = Math.max(h, lines(x, widths[c])); if (v?.url) s.links.push([`${col(c)}${r}`, v.url]); });
    s.heights[r] = Math.min(400, h * 15.5 + 6); });
  if (rows.length && opt.filter !== false) s.filter = `A4:${col(last)}${4 + rows.length}`;
  return s;
}

const BASIS = { measured: 'Calculated', evidence: 'Sourced', judgment: 'AI judgment', none: 'Not assessed' }, TONE = { high: 'D6F2B4', medium: 'FBEFC0', low: 'F9D2CB' };
const mid = { align: 'center' }, web = (u) => (/^https?:\/\//.test(u) ? u : undefined);

/** One workbook for one result: 6x6 matrix, details, gaps, sources, protocol. */
export function resultWorkbook(r) {
  const all = r.criteria.flatMap((c, i) => c.answers.map((a) => [c, i, a])), sub = r.theme, P0 = r.protocol, n = all.length;
  const d = tableSheet('Details', 'The 36 answers', sub, [7, 16, 34, 9, 10, 12, 14, 46, 38, 52, 10, 11], ['No.', 'Criterion', 'Question', 'Score', 'Assessors', 'Confidence', 'Basis', 'Why', 'Counter-argument', 'Quotes from the sources', 'Expert', 'Difference'],
    all.map(([c, i, a], k) => [a.id, c.short, a.ask, { text: a.score, style: { ...SCORE, edge: LINE, size: 13, format: Number.isInteger(a.score) ? '' : '0.0' } }, { text: a.range ? `${a.range[0]} to ${a.range[1]}` : null, style: mid }, { text: a.confidence, style: { ...mid, ...(a.confidence && { fill: TONE[a.confidence] }) } }, { text: BASIS[a.basis], style: mid }, a.reason, a.against, a.support.map((s) => `[${s.ref}] “${s.quote}”`).join('\n'),
      { text: r.expert?.[a.id] ?? null, style: { ...SCORE, edge: LINE, fill: 'FFFFFF', format: '' } }, { text: { f: `IF(AND(ISNUMBER(D${5 + k}),ISNUMBER(K${5 + k})),D${5 + k}-K${5 + k},"")`, v: a.score !== null && r.expert?.[a.id] !== undefined ? a.score - r.expert[a.id] : '' }, style: mid }]), { freeze: 3 });
  d.scales.push(`D5:D${4 + n}`, `K5:K${4 + n}`);
  const sheets = [resultSheet(r), d];
  if (r.gaps.length) sheets.push(tableSheet('Gaps', 'Gaps, and studies that could close them', sub, [6, 44, 50, 62, 18], ['No.', 'Gap', 'Why it exists', 'Study', 'Sources'], r.gaps.map((g, i) => [i + 1, { text: g.gap, style: { bold: true } }, g.why, g.study, g.refs.join(', ')])));
  if (r.conflicts.length) sheets.push(tableSheet('Conflicts', 'Where the sources disagree', sub, [70, 24, 24], ['Point', 'One side', 'Other side'], r.conflicts.map((c) => [c.point, c.oneSide.join(', '), c.otherSide.join(', ')])));
  if (r.sources.length) sheets.push(tableSheet('Sources', 'Sources', `${r.sources.length} retrieved`, [8, 80, 9, 26, 52], ['Ref.', 'Title', 'Year', 'Type', 'Link'], r.sources.map((x) => [{ text: x.ref, style: { bold: true, ...mid } }, x.title, { text: x.year, style: mid }, { text: x.type, style: mid }, { text: x.url, url: web(x.url), style: { color: '5B3FC4', link: true } }])));
  const st = r.stats; sheets.push(tableSheet('Protocol', 'Protocol', 'Everything needed to repeat this assessment', [34, 90], ['Item', 'Value'], [['Agent version', P0.agent], ['Version of the measures', P0.measures], ['Date (UTC)', r.date], ['Search', P0.query], ['Wording test', P0.altQuery], ['Databases', P0.databases.join(', ')], ['Publications', st.works], ['Systematic reviews and meta-analyses', st.syntheses], ['Clinical trials', st.trials], ['Life science patents', st.patents], ['Retracted works, left out', st.retracted], ['Model', P0.model || 'None, publication data only'], ['Assessors', P0.assessors.join(', ')], ['Quotes verified', P0.model ? `${r.quotes.verified} of ${r.quotes.given}` : ''], ['Range of the overall score when one criterion is left out', r.scoreRange ? r.scoreRange.join(' to ') : ''], ['Assessors within one point', r.agreement === null ? '' : `${Math.round(r.agreement * 100)}% of the questions`], ...r.warnings.map((w) => ['Warning', w])].filter(([, v]) => v !== '' && v !== null && v !== undefined).map(([a, b]) => [{ text: a, style: { bold: true } }, b]), { filter: false }));
  return workbook(sheets);
}

/** One workbook for all themes: comparison, the 36 scores side by side, then the 6x6 matrix of each theme. */
export function matrixWorkbook(results) {
  const s = new Sheet('Matrix', [48, 15, 15, 15, 15, 15, 15, 13, 13, 13], { tab: L, freeze: [4, 1] }), n = results.length, end = 4 + n;
  title(s, 'Problem–measure matrix', `Ophynia · ${n} ${n === 1 ? 'theme' : 'themes'} · select a theme to open its 6x6 matrix`, 9);
  ['Theme', ...HEXAGON.map((c, i) => `${i + 1}. ${c.short}`), 'Overall', 'Answered', 'Date'].forEach((h, c) => s.set(4, c, h, HEAD)); s.heights[4] = 34;
  const each = results.map((r, i) => resultSheet(r, `${i + 1} ${r.theme}`)), quoted = (x) => `'${x.id.replace(/'/g, "''")}'`;
  const g = new Sheet('36 scores', [44, ...Array(36).fill(5.6)], { freeze: [5, 1] }); title(g, 'The 36 scores', 'One theme per row. The questions are listed under the table.', 36);
  g.set(4, 0, 'Theme', HEAD).set(5, 0, null, HEAD).merge(4, 0, 5, 0); g.heights[4] = 24; g.heights[5] = 22;
  HEXAGON.forEach((c, i) => { const a = 1 + i * 6; g.set(4, a, `${i + 1}. ${c.short}`, { ...HEAD, fill: i % 2 ? P : V }).band(4, a + 1, a + 5, { ...HEAD, fill: i % 2 ? P : V }).merge(4, a, 4, a + 5); c.questions.forEach((q, j) => g.set(5, a + j, q.id, { ...HEAD, fill: i % 2 ? P : V, size: 10, wrap: false })); });
  const wb = () => { // sheet names are settled first, because the links and formulas use them
    results.forEach((r, i) => { const q = quoted(each[i]), row = 5 + i, cell = (at, v) => ({ f: `IF(ISNUMBER(${q}!${at}),${q}!${at},"")`, v: v ?? '' });
      s.set(row, 0, r.theme, { bold: true, edge: LINE, indent: 1, fill: PALE, color: '4A2FB0', link: true }); s.links.push([`A${row}`, `#${q}!A1`]);
      r.criteria.forEach((c, k) => s.set(row, k + 1, cell(`H${5 + k * 2}`, c.score), { ...SCORE, size: 16 })); s.set(row, 7, cell('H17', r.score), { ...SCORE, size: 16 }).set(row, 8, `${r.answered} / 36`, { align: 'center', edge: LINE, color: SOFT }).set(row, 9, r.date.slice(0, 10), { align: 'center', edge: LINE, color: SOFT });
      s.heights[row] = Math.max(36, 16 * lines(r.theme, 44) + 8);
      g.set(6 + i, 0, r.theme, { bold: true, edge: LINE, indent: 1, fill: PALE }); g.heights[6 + i] = Math.max(26, 16 * lines(r.theme, 40) + 6);
      r.criteria.forEach((c, k) => c.answers.forEach((a, j) => g.set(6 + i, 1 + k * 6 + j, cell(`${col(j + 1)}${6 + k * 2}`, a.score), { ...SCORE, format: '', edge: W }))); });
    s.scales.push(`B5:H${end}`); g.scales.push(`B6:AK${5 + n}`); legend(s, end + 2, 0);
    let at = 8 + n; HEXAGON.forEach((c, i) => { g.set(at, 0, `${i + 1}. ${c.title}`, { bold: true, color: P }); g.heights[at++] = 32; c.questions.forEach((q) => { g.set(at, 0, `${q.id} ${q.ask}`, { indent: 1, color: SOFT, wrap: false }); at++; }); });
  };
  const used = new Set(['matrix', '36 scores']); // same rule as the writer
  for (const x of each) { const base = x.name.replace(/[\\/?*[\]:]/g, ' ').replace(/^'+|'+$/g, '').replace(/\s+/g, ' ').trim().slice(0, 28) || 'Sheet'; let id = base, i = 2; while (used.has(id.toLowerCase())) id = `${base.slice(0, 25)} ${i++}`; used.add(id.toLowerCase()); x.id = id; }
  wb(); return workbook([s, g, ...each]);
}
