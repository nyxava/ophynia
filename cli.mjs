#!/usr/bin/env node
// Usage: node cli.mjs "your theme" [--data-only] [--quick] [--json | --ris] [--xlsx file.xlsx] [--query "keywords"] [--model id]
import { writeFileSync } from 'node:fs';
import { assess, toMarkdown, toRis } from './agent.js';
import { resultWorkbook } from './xlsx.js';
const args = process.argv.slice(2), flag = (n) => { const i = args.indexOf(n); return i < 0 ? false : (args.splice(i, 1), true); };
const value = (n) => { const i = args.indexOf(n); return i < 0 ? undefined : args.splice(i, 2)[1]; };
const json = flag('--json'), ris = flag('--ris'), quick = flag('--quick'), dataOnly = flag('--data-only'), query = value('--query'), model = value('--model'), xlsx = value('--xlsx');
const theme = args.join(' ').trim(), aiKey = dataOnly ? undefined : process.env.AI_API_KEY || process.env.ANTHROPIC_API_KEY;
if (!theme) { console.error('Usage: node cli.mjs "your theme" [--data-only] [--quick] [--json | --ris] [--xlsx file.xlsx] [--query "keywords"] [--model id]'); process.exit(1); }
if (!aiKey) console.error('Data-only mode: 6 of the 36 questions. Set AI_API_KEY for all of them.');
try {
  const r = await assess(theme, { aiKey, openalexKey: process.env.OPENALEX_API_KEY, model, query, depth: quick ? 'quick' : 'panel', onStep: (_, m) => console.error(`■ ${m}`) });
  if (xlsx) writeFileSync(xlsx, resultWorkbook(r));
  console.log(json ? JSON.stringify(r, null, 2) : ris ? toRis(r) : toMarkdown(r));
} catch (e) { console.error(`Stopped: ${e.message}`); process.exit(1); }
