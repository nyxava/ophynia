#!/usr/bin/env node
// Measures how well Ophynia agrees with experts.
// Usage: node validate.mjs results/*.json   (JSON files exported from the page, with expert scores)
import { readFileSync } from 'node:fs';
import { compare, pairsOf } from './agent.js';
import { HEXAGON } from './hexagon.js';
const files = process.argv.slice(2); if (!files.length) { console.error('Usage: node validate.mjs result1.json result2.json ...'); process.exit(1); }
const all = [], versions = new Set(); let themes = 0, blind = 0;
for (const f of files) {
  let r; try { r = JSON.parse(readFileSync(f, 'utf8')); } catch { console.error(`Skipped ${f}: not readable JSON.`); continue; }
  const p = r.version === 2 && r.criteria ? pairsOf(r) : []; if (!p.length) { console.error(`Skipped ${f}: no expert score to compare.`); continue; }
  themes++; if (r.expertBlind) blind++; versions.add(r.protocol.measures); all.push(...p);
}
if (!all.length) process.exit(1);
const line = (name, c) => console.log(`| ${name} | ${c.n} | ${Math.round(c.withinOne * 100)}% | ${c.meanError} | ${c.bias > 0 ? '+' : ''}${c.bias} | ${c.kappa ?? '·'} |`);
console.log(`# Agreement with experts\n\n${themes} themes, ${blind} scored blind.${versions.size > 1 ? ' Warning: these results use different versions of the measures.' : ''}\n\n| | Scores | Within one point | Mean error | Bias | Weighted kappa |\n|---|:---:|:---:|:---:|:---:|:---:|`);
line('**All**', compare(all));
HEXAGON.forEach((c, i) => { const x = compare(all.filter(([, , id]) => id.startsWith(`${i + 1}.`))); if (x) line(`${i + 1}. ${c.short}`, x); });
const worst = HEXAGON.flatMap((c) => c.questions).map((q) => [q, compare(all.filter(([, , id]) => id === q.id))]).filter(([, c]) => c && c.meanError > 1).sort((a, b) => b[1].meanError - a[1].meanError).slice(0, 6);
if (worst.length) console.log(`\n## Measures to revise first\n\n${worst.map(([q, c]) => `- ${q.id} ${q.ask} Mean error ${c.meanError}, bias ${c.bias > 0 ? '+' : ''}${c.bias}.`).join('\n')}`);
