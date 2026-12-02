// Maps each review-sheet row (m001…m178) to its menu-2026.json field (translatableFields order) and checks the FR texts match.
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { translatableFields } from '/Users/ekitcho/Desktop/dev-claude-lab/umai2026/scripts/menu-2026/translation-rules.mjs';
const HERE = import.meta.dirname;
const menu = JSON.parse(readFileSync('/Users/ekitcho/Desktop/dev-claude-lab/umai2026/scripts/menu-2026/menu-2026.json', 'utf8'));
const fields = translatableFields(menu);
const sheet = readFileSync(join(HERE, 'sheet-live.csv'), 'utf8').replace(/^﻿/, '');
// rows are already parsed by review.mjs into results.json; re-derive FR column here with the same parser
const { default: _ } = { default: null };
const rows = []; let row = [], cell = '', q = false;
for (let i = 0; i < sheet.length; i++) { const c = sheet[i];
  if (q) { if (c === '"' && sheet[i+1] === '"') { cell += '"'; i++; } else if (c === '"') q = false; else cell += c; }
  else if (c === '"') q = true; else if (c === ';') { row.push(cell); cell = ''; }
  else if (c === '\n') { row.push(cell); rows.push(row); row = []; cell = ''; } else if (c !== '\r') cell += c; }
const data = rows.slice(1);
console.log('sheet rows', data.length, 'json fields', fields.length);
const map = {}; let mismatch = 0;
data.forEach((r, i) => { const f = fields[i]; const id = `m${String(i + 1).padStart(3, '0')}`;
  const same = f && f.value.fr.trim() === r[2] && ['en','de','it','zh'].every((l, k) => (f.value[l] ?? '') === r[3 + k]);
  if (!same) { mismatch++; console.log('MISMATCH', id, r[1], '|', f?.path); }
  map[id] = f?.path; });
writeFileSync(join(HERE, 'idmap.json'), JSON.stringify(map, null, 1));
console.log('mismatches', mismatch);
