// Prints the GPT findings (non-ok verdicts) of out/results.json, grouped by language, for triage.
//   node show.mjs [lang] [severity,...]
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const results = JSON.parse(readFileSync(join(import.meta.dirname, 'out/results.json'), 'utf8'));
const [lang, sev] = process.argv.slice(2);
const wanted = sev ? sev.split(',') : ['major', 'minor', 'style'];
for (const r of results) {
  if (r.verdict === 'ok' || (lang && lang !== 'all' && r.lang !== lang) || !wanted.includes(r.severity)) continue;
  console.log(`[${r.lang} ${r.id} ${r.severity.toUpperCase()}] ${r.cat} › ${r.field}`);
  console.log(`  FR : ${r.fr}`);
  console.log(`  NOW: ${r.text}`);
  console.log(`  GPT: ${r.suggestion}`);
  console.log(`  WHY: ${r.problem_fr}`);
}
