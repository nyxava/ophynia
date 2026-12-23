// node --test test.mjs   (no network, no key)
import test from 'node:test'; import assert from 'node:assert/strict';
import { HEXAGON } from './hexagon.js'; import { assess, measure, steps, cleanQuery, toMarkdown, totals } from './agent.js';
const now = new Date('2026-12-23T12:00:00Z');
const work = (i, c) => ({ id: `https://openalex.org/W${i}`, title: `Paper ${i} | <b>x</b>`, publication_year: 2024, type: 'article', cited_by_count: c, doi: `https://doi.org/10.1/${i}`, abstract_inverted_index: { study: [1], A: [0] } });
const reply = (b, status = 200) => ({ ok: status < 400, status, headers: new Headers(), json: async () => b, text: async () => JSON.stringify(b) });
function fake({ works = 1200, claude, log = [] } = {}) {
  return async (url, init) => {
    log.push({ url: String(url), init });
    if (String(url).includes('anthropic')) { const b = JSON.parse(init.body); return claude(b); }
    if (String(url).includes('clinicaltrials')) return reply({ totalCount: 3, studies: [{ protocolSection: { identificationModule: { nctId: 'NCT1', briefTitle: 'Trial' }, statusModule: { overallStatus: 'COMPLETED' } } }] });
    const p = new URL(url).searchParams, g = p.get('group_by'), meta = { count: works };
    if (!works) return reply({ meta, results: [], group_by: [] });
    if (g === 'publication_year') return reply({ meta, group_by: [2020, 2021, 2022].map((k) => ({ key: String(k), count: 100 })).concat([2023, 2024, 2025].map((k) => ({ key: String(k), count: 160 }))) });
    if (g === 'type') return reply({ meta, group_by: [{ key: 'https://openalex.org/types/review', count: 40 }, { key: 'https://openalex.org/types/dataset', count: 4 }] });
    if (g === 'open_access.is_oa') return reply({ meta, group_by: [{ key: '1', count: 600 }, { key: '0', count: 600 }] });
    if (g) return reply({ meta, group_by: Array.from({ length: 60 }, (_, i) => ({ key: `I${i}`, count: 1 })) });
    return reply({ meta, results: p.get('filter').includes('type:review') ? [work(1, 50), work(9, 300)] : [work(1, 50), work(2, 10), work(3, 20)] });
  };
}
const say = (o, extra = {}) => reply({ stop_reason: 'end_turn', usage: { input_tokens: 10, output_tokens: 5 }, content: [{ type: 'thinking', thinking: '' }, { type: 'text', text: JSON.stringify(o) }], ...extra });
const good = (b) => { const s = b.output_config.format.schema.properties;
  if (s.query) return say({ problem: 'P', query: 'a, b' });
  if (s.unsupported) return say({ unsupported: ['2.1', '1.1'], summary: 'S', nextStep: 'N' });
  return say({ answers: s.answers.items.properties.id.enum.map((id, i) => ({ id, score: i === 1 ? null : 4, reason: 'R', refs: i === 0 ? ['[W1]', 'W999'] : [] })) }); };

test('the hexagon is 6 x 6', () => { assert.equal(HEXAGON.length, 6); for (const c of HEXAGON) assert.equal(c.questions.length, 6); assert.equal(HEXAGON.flatMap((c) => c.questions).filter((x) => x.metric).length, 6); });
test('thresholds', () => { assert.equal(steps(0, [1, 10, 100, 1000, 10000]), 0); assert.equal(steps(1000, [1, 10, 100, 1000, 10000]), 4); assert.equal(steps(1e6, [1, 10, 100, 1000, 10000]), 5); });
test('search text cannot break the filter', () => assert.equal(cleanQuery('a,type:x|b'), 'a type x b'));
test('data-only mode scores six questions, never calls Claude and gives no overall score', async () => {
  const log = [], r = await assess('x', { fetch: fake({ log }), now });
  assert.equal(r.answered, 6); assert.equal(r.score, null); assert.ok(!log.some((l) => l.url.includes('anthropic')));
  const s = Object.fromEntries(r.criteria.flatMap((c) => c.answers).filter((a) => a.score !== null).map((a) => [a.id, a.score]));
  assert.deepEqual(s, { '1.1': 4, '1.2': 4, '1.4': 5, '3.1': 2, '3.2': 2, '3.4': 4 }); assert.equal(r.criteria[0].score, 4.3);
});
test('full run: sources are verified and unsupported ones are downgraded', async () => {
  const log = [], r = await assess('x', { fetch: fake({ claude: good, log }), claudeKey: 'k', now, trials: true });
  const a = Object.fromEntries(r.criteria.flatMap((c) => c.answers).map((y) => [y.id, y]));
  assert.deepEqual(a['4.1'].refs, ['W1']); assert.equal(a['4.1'].basis, 'evidence'); // W999 does not exist
  assert.equal(a['2.1'].basis, 'judgment'); assert.ok(a['2.1'].flagged); assert.equal(a['1.1'].basis, 'measured');
  assert.equal(a['2.2'].score, null); assert.equal(r.answered, 30); assert.ok(r.score > 0 && r.score <= 5); assert.equal(r.usage.input, 80);
  assert.equal(log.filter((l) => l.url.includes('anthropic')).length, 8); assert.ok(!JSON.stringify(r).includes('"k"'));
  assert.ok(toMarkdown(r).includes('Paper 1 \\| <b>'));
});
test('one failed criterion does not stop the others', async () => {
  const r = await assess('x', { claudeKey: 'k', now, fetch: fake({ claude: (b) => (b.messages[0].content.includes('criterion "Visibility') ? say({}, { stop_reason: 'refusal' }) : good(b)) }) });
  assert.equal(r.criteria[3].score, null); assert.equal(r.score, null); assert.equal(r.warnings.length, 1); assert.equal(r.criteria[1].score, 4);
});
test('a refused key stops the run with a clear message', async () => { await assert.rejects(assess('x', { claudeKey: 'bad', now, fetch: fake({ claude: () => reply({ error: { message: 'x' } }, 401) }) }), /key was not accepted/); });
test('no publication: warning and low scores, no crash', async () => { const r = await assess('zzz', { fetch: fake({ works: 0 }), now }); assert.equal(r.warnings.length, 1); assert.equal(r.criteria[0].answers[0].score, 0); });
test('growth is not calculated on a handful of papers', () => assert.equal(measure({ stats: { works: 5, medianCitations: 0, reviews: 0, datasets: 0, openShare: 0, institutions: 1, recent: 4, before: 1, thisYear: 2026 } }).evolution, null));
test('a criterion needs three answers', () => { const c = [{ answers: [{ score: 5 }, { score: 5 }, { score: null }] }]; totals(c); assert.equal(c[0].score, null); });
