// node --test test.mjs   (no network, no key)
import test from 'node:test'; import assert from 'node:assert/strict';
import { HEXAGON } from './hexagon.js';
import { assess, measure, steps, cleanQuery, toMarkdown, toRis, totals, quoteFound, combine, confidence, compare } from './agent.js';
import { resultWorkbook, matrixWorkbook, col } from './xlsx.js';
const now = new Date('2026-12-23T12:00:00Z');
const work = (i, c) => ({ id: `https://openalex.org/W${i}`, title: `Paper ${i} | <b>x</b>`, publication_year: 2024, type: 'article', cited_by_count: c, fwci: 1.5, doi: `https://doi.org/10.1/${i}`, abstract_inverted_index: { Light: [0], 'activated,': [1], drugs: [2], shrink: [3], small: [4], 'tumours.': [5] } });
const reply = (b, status = 200) => ({ ok: status < 400, status, headers: new Headers(), json: async () => b, text: async () => JSON.stringify(b) });
const byYear = (a, b) => [2020, 2021, 2022].map((k) => ({ key: String(k), count: a })).concat([2023, 2024, 2025].map((k) => ({ key: String(k), count: b })));
function fake({ works = 1200, claude, log = [], broken } = {}) {
  return async (url, init) => {
    url = String(url); log.push({ url, init });
    if (url.includes('anthropic')) return claude(JSON.parse(init.body));
    if (url.includes('clinicaltrials')) return broken ? reply({}, 404) : reply({ totalCount: 3, studies: [{ protocolSection: { identificationModule: { nctId: 'NCT1', briefTitle: 'Trial of a light activated drug' }, statusModule: { overallStatus: 'COMPLETED' } } }] });
    if (url.includes('europepmc')) return broken ? reply({}, 404) : reply({ hitCount: 2, resultList: { result: [{ id: 'CN1', title: 'A lamp', pubYear: '2010', abstractText: 'A <i>lamp</i> for skin.' }] } });
    const p = new URL(url).searchParams, g = p.get('group_by'), f = p.get('filter'), meta = { count: works };
    if (g === 'publication_year' && !f.includes('search')) return reply({ meta, group_by: byYear(1000, 1100) });
    if (!works) return reply({ meta, results: [], group_by: [] });
    if (g === 'publication_year') return reply({ meta, group_by: byYear(100, 160) });
    if (g === 'type') return reply({ meta, group_by: [{ key: 'https://openalex.org/types/review', count: 40 }, { key: 'https://openalex.org/types/dataset', count: 4 }] });
    if (g === 'open_access.is_oa') return reply({ meta, group_by: [{ key: 'true', count: 600 }, { key: 'false', count: 600 }] });
    if (g?.includes('top_10')) return reply({ meta, group_by: [{ key: 'false', count: 850 }, { key: 'true', count: 150 }] });
    if (g === 'is_retracted') return reply({ meta, group_by: [{ key: 'false', count: 1200 }, { key: 'true', count: 7 }] });
    if (g) return reply({ meta, group_by: Array.from({ length: 60 }, (_, i) => ({ key: `I${i}`, count: 1 })) });
    if (f.includes('b other')) return reply({ meta: { count: 10 }, results: [work(5, 1)] });
    return reply({ meta, results: f.includes('type:review') ? [work(1, 50), work(9, 300)] : [work(1, 50), work(2, 10), work(3, 20)] });
  };
}
const say = (o, extra = {}) => reply({ stop_reason: 'end_turn', usage: { input_tokens: 10, cache_read_input_tokens: 100, output_tokens: 5 }, content: [{ type: 'thinking', thinking: '' }, { type: 'text', text: JSON.stringify(o) }], ...extra });
const textOf = (b) => b.messages[0].content.map((x) => x.text).join('\n'), idsIn = (b) => [...b.messages[0].content.at(-1).text.matchAll(/^(\d\.\d) /gm)].map((m) => m[1]);
const good = (b, tweak = (a) => a) => { const s = b.output_config.format.schema.properties, task = b.messages[0].content.at(-1).text;
  if (s.altQuery) return say({ problem: 'P', query: 'a, b', altQuery: 'b other' });
  if (s.unsupported) return say({ unsupported: ['2.1', '1.1'], summary: 'S', counterCase: 'C', nextStep: 'N', conflicts: [{ point: 'x', oneSide: ['W1'], otherSide: ['W2'] }, { point: 'y', oneSide: ['W1'], otherSide: ['W99'] }], gaps: [{ gap: 'g', why: 'w', study: 's', refs: ['W1', 'W99'] }] });
  return say({ answers: idsIn(b).map((id, i) => tweak({ id, score: i === 1 ? null : 4, reason: 'R', against: 'A', support: i === 0 ? [{ ref: '[W1]', quote: 'drugs shrink small tumours' }, { ref: 'W2', quote: 'drugs cure all tumours' }, { ref: 'W999', quote: 'drugs shrink small tumours' }] : [] }, task)) }); };
const flat = (r) => Object.fromEntries(r.criteria.flatMap((c) => c.answers).map((y) => [y.id, y]));

test('the hexagon is 6 x 6', () => { assert.equal(HEXAGON.length, 6); for (const c of HEXAGON) assert.equal(c.questions.length, 6); assert.equal(HEXAGON.flatMap((c) => c.questions).filter((x) => x.metric).length, 6); });
test('thresholds', () => { assert.equal(steps(0, [1, 10]), 0); assert.equal(steps(10, [1, 10]), 2); assert.equal(steps(1e6, [1, 10]), 2); });
test('search text cannot break the filter', () => assert.equal(cleanQuery('a,type:x|b'), 'a type x b'));
test('data-only mode: six questions, no Claude call, no overall score', async () => {
  const log = [], r = await assess('x', { fetch: fake({ log }), now });
  assert.equal(r.answered, 6); assert.equal(r.score, null); assert.ok(!log.some((l) => l.url.includes('anthropic')));
  assert.deepEqual(Object.fromEntries(Object.values(flat(r)).filter((a) => a.score !== null).map((a) => [a.id, a.score])), { '1.1': 4, '1.2': 4, '1.4': 4, '3.1': 2, '3.2': 2, '3.4': 4 });
  assert.equal(r.stats.trials, 3); assert.equal(r.stats.patents, 2); assert.equal(r.stats.retracted, 7); assert.equal(r.stats.top10Share, 0.15);
});
test('growth is compared with all science', () => {
  const s = { works: 1e3, reviews: 0, datasets: 0, openShare: 0, top10Share: 0, institutions: 1, thisYear: 2026, before: 100, recent: 120 };
  assert.equal(measure({ stats: { ...s, worldBefore: 100, worldRecent: 100 } }).evolution.score, 4); assert.equal(measure({ stats: { ...s, worldBefore: 100, worldRecent: 200 } }).evolution.score, 1);
  assert.equal(measure({ stats: { ...s, before: 1, recent: 4, worldBefore: 100, worldRecent: 100 } }).evolution, null);
});
test('quotes must be word for word', () => {
  const s = { title: 'A title', text: 'Light-activated drugs shrink small tumours (n = 12).' };
  assert.ok(quoteFound('light activated drugs shrink', s)); assert.ok(quoteFound('“small tumours (n = 12)”', s));
  assert.ok(!quoteFound('drugs shrink large tumours', s)); assert.ok(!quoteFound('activated drug', s)); assert.ok(!quoteFound('ight activated drugs', s)); assert.ok(!quoteFound('drugs shrink small tumours', undefined));
});
test('full run with a panel of three', async () => {
  const log = [], r = await assess('x', { fetch: fake({ claude: good, log }), claudeKey: 'secret-key', now }), a = flat(r);
  assert.equal(log.filter((l) => l.url.includes('anthropic')).length, 20); // 1 plan + 6 criteria x 3 assessors + 1 review
  assert.deepEqual(a['4.1'].support.map((s) => s.ref), ['W1']); assert.equal(a['4.1'].basis, 'evidence'); assert.deepEqual(a['4.1'].range, [4, 4]); assert.equal(a['4.1'].votes.length, 3); assert.equal(a['4.1'].confidence, 'medium');
  assert.equal(a['2.1'].basis, 'judgment'); assert.ok(a['2.1'].flagged); assert.equal(a['2.1'].confidence, 'low'); assert.equal(a['1.1'].basis, 'measured'); assert.equal(a['2.2'].score, null);
  assert.equal(r.quotes.verified * 3, r.quotes.given); assert.equal(r.conflicts.length, 1); assert.deepEqual(r.gaps[0].refs, ['W1']); assert.equal(r.agreement, 1);
  assert.ok(r.scoreRange[0] <= r.score && r.score <= r.scoreRange[1]); assert.ok(r.warnings.some((w) => /wording/.test(w))); assert.ok(!JSON.stringify(r).includes('secret-key'));
  assert.ok(toMarkdown(r).includes('Paper 1 \\| <b>')); assert.ok(toRis(r).includes('DO  - 10.1/1'));
});
test('the evidence is sent first, identical and cached', async () => {
  const seen = []; await assess('x', { claudeKey: 'k', now, fetch: fake({ claude: (b) => { if (b.messages[0].content.length > 1) seen.push(b); return good(b); } }) });
  assert.equal(new Set(seen.map((b) => b.messages[0].content[0].text)).size, 1); assert.ok(seen.every((b) => b.messages[0].content[0].cache_control));
  assert.equal(new Set(seen.slice(0, 18).map((b) => JSON.stringify(b.output_config))).size, 1);
});
test('aiKey and the older claudeKey both work', async () => { for (const k of ['aiKey', 'claudeKey']) { const log = []; await assess('x', { depth: 'quick', [k]: 'k', now, fetch: fake({ claude: good, log }) }); assert.equal(log.filter((l) => l.url.includes('anthropic')).length, 8); } });
test('quick mode uses one assessor', async () => { const log = [], r = await assess('x', { depth: 'quick', claudeKey: 'k', now, fetch: fake({ claude: good, log }) }); assert.equal(log.filter((l) => l.url.includes('anthropic')).length, 8); assert.equal(r.agreement, null); assert.equal(flat(r)['4.1'].range, null); });
test('disagreement is shown and lowers confidence', async () => {
  const r = await assess('x', { claudeKey: 'k', now, fetch: fake({ claude: (b) => good(b, (a, t) => (a.id === '4.1' && t.startsWith('You are an expert in bringing') ? { ...a, score: 1 } : a)) }) }), a = flat(r)['4.1'];
  assert.equal(a.score, 4); assert.deepEqual(a.range, [1, 4]); assert.equal(a.confidence, 'low'); assert.ok(r.agreement < 1);
});
test('combining votes', () => {
  const v = (score, n = 0) => ({ score, reason: `r${score}`, against: '', support: Array.from({ length: n }, (_, i) => ({ ref: `W${i}`, quote: 'q' })) });
  assert.equal(combine([v(1), v(4), v(5)], 3).score, 4); assert.equal(combine([v(null), v(null), v(5)], 3).score, null); assert.equal(combine([v(3), v(4), v(null)], 3).score, 3.5); assert.equal(combine([v(3)], 1).score, 3);
  assert.equal(confidence({ score: 4, basis: 'evidence', range: [4, 5], support: [1, 2] }), 'high'); assert.equal(confidence({ score: 4, basis: 'evidence', range: null, support: [1, 2] }), 'medium');
});
test('failed assessments do not stop the others', async () => {
  const r = await assess('x', { claudeKey: 'k', now, fetch: fake({ claude: (b) => (textOf(b).includes('criterion "Visibility') ? say({}, { stop_reason: 'refusal' }) : good(b)) }) });
  assert.equal(r.criteria[3].score, null); assert.equal(r.score, null); assert.ok(r.warnings.some((w) => w.startsWith('3 of 18'))); assert.equal(r.criteria[1].score, 4);
});
test('a refused key stops the run with a clear message', async () => { await assert.rejects(assess('x', { claudeKey: 'bad', now, fetch: fake({ claude: () => reply({ error: { message: 'x' } }, 401) }) }), /key was not accepted/); });
test('trials and patents are optional', async () => { const r = await assess('x', { fetch: fake({ broken: true }), now }); assert.equal(r.stats.trials, null); assert.equal(r.answered, 6); assert.equal(r.warnings.length, 2); assert.deepEqual(r.protocol.databases, ['OpenAlex']); });
test('no publication: warning and low scores, no crash', async () => { const r = await assess('zzz', { fetch: fake({ works: 0 }), now }); assert.ok(r.warnings.some((w) => /No publication/.test(w))); assert.equal(r.criteria[0].answers[0].score, 0); });
test('a criterion needs three answers', () => { const c = [{ answers: [{ score: 5 }, { score: 5 }, { score: null }] }]; totals(c); assert.equal(c[0].score, null); });
test('agreement with an expert', () => {
  const same = Array.from({ length: 12 }, (_, i) => [i % 6, i % 6]), off = same.map(([e]) => [e, 5 - e]);
  assert.deepEqual(compare(same), { n: 12, withinOne: 1, meanError: 0, bias: 0, kappa: 1 }); assert.equal(compare(off).kappa, -1); assert.equal(compare([[1, 3]]).kappa, null); assert.equal(compare([[1, 3]]).bias, 2); assert.equal(compare([]), null);
});
test('Excel files are well formed and keep text as text', async () => {
  const r = await assess('=HYPERLINK("x") & <b>', { claudeKey: 'k', now, fetch: fake({ claude: good }) });
  for (const f of [resultWorkbook(r), matrixWorkbook([r, r])]) { const t = new TextDecoder().decode(f); assert.equal(t.slice(0, 2), 'PK'); assert.ok(t.includes('=HYPERLINK(&quot;x&quot;) &amp; &lt;b&gt;</t>')); assert.ok(!t.includes('<f>=')); }
  assert.equal(col(0), 'A'); assert.equal(col(36), 'AK');
});
