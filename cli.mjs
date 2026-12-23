#!/usr/bin/env node
// Usage: node cli.mjs "your theme" [--data-only] [--json] [--query "keywords"] [--model claude-sonnet-5-6]
import { assess, toMarkdown } from './agent.js';
const args = process.argv.slice(2), flag = (n) => { const i = args.indexOf(n); return i < 0 ? false : (args.splice(i, 1), true); };
const value = (n) => { const i = args.indexOf(n); return i < 0 ? undefined : args.splice(i, 2)[1]; };
const json = flag('--json'), dataOnly = flag('--data-only'), query = value('--query'), model = value('--model');
const theme = args.join(' ').trim(), claudeKey = dataOnly ? undefined : process.env.ANTHROPIC_API_KEY;
if (!theme) { console.error('Usage: node cli.mjs "your theme" [--data-only] [--json] [--query "keywords"] [--model id]'); process.exit(1); }
if (!claudeKey) console.error('Data-only mode: 6 of the 36 questions. Set ANTHROPIC_API_KEY for all of them.');
try {
  const r = await assess(theme, { claudeKey, openalexKey: process.env.OPENALEX_API_KEY, model, query, trials: true, onStep: (_, m) => console.error(`■ ${m}`) });
  console.log(json ? JSON.stringify(r, null, 2) : toMarkdown(r));
} catch (e) { console.error(`Stopped: ${e.message}`); process.exit(1); }
