// Builds the French review CSV for EK from out/results.json (GPT) + triage.json (Claude's verdict per finding).
//   node report.mjs <out.csv>
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
const HERE = import.meta.dirname;
const results = JSON.parse(readFileSync(join(HERE, 'out/results.json'), 'utf8'));
const triage = JSON.parse(readFileSync(join(HERE, 'triage.json'), 'utf8'));
const LANG = { en: 'EN', de: 'DE', it: 'IT', zh: 'ZH' };
const SEV = { major: 'Majeur', minor: 'Mineur', style: 'Style' };
const DEC = { accept: 'Retenu', adapt: 'Retenu, reformulé', reject: 'Rejeté' };
const rows = [['Langue', 'Catégorie', 'Champ', 'FR', 'Traduction actuelle', 'Gravité (GPT)', 'Problème signalé par GPT', 'Proposition GPT', 'Décision Claude', 'Commentaire Claude', 'Texte retenu', 'Contre-vérification GPT du texte retenu']];
const order = { major: 0, minor: 1, style: 2 };
const flagged = results.filter((r) => r.verdict !== 'ok').sort((a, b) => a.lang.localeCompare(b.lang) || order[a.severity] - order[b.severity] || a.id.localeCompare(b.id));
for (const r of flagged) {
  const t = triage[`${r.lang}:${r.id}`];
  if (!t) throw new Error(`no triage for ${r.lang}:${r.id}`);
  rows.push([LANG[r.lang], r.cat, r.field.replace(/^UI string /, 'Interface : '), r.fr, r.text, SEV[r.severity], r.problem_fr, r.suggestion, DEC[t.decision], t.note ?? '', t.decision === 'reject' ? r.text : t.final ?? r.suggestion, t.decision === 'reject' ? '' : t.recheck ?? 'OK']);
}
const extras = JSON.parse(readFileSync(join(HERE, 'extras.json'), 'utf8'));
const recheck = JSON.parse(readFileSync(join(HERE, 'out-recheck/results.json'), 'utf8'));
const sheet = JSON.parse(readFileSync(join(HERE, 'out/results.json'), 'utf8'));
for (const e of extras) {
  const base = sheet.find((r) => r.lang === e.lang && r.id === e.id);
  const rc = recheck.find((r) => r.lang === e.lang && r.id === e.id);
  rows.push([LANG[e.lang], base.cat, base.field, base.fr, base.text, '(non relevé)', '', '', 'Ajout Claude (cohérence)', e.note, e.final, rc?.verdict === 'ok' ? 'OK' : rc?.problem_fr ?? '']);
}
const quote = (v) => { const s = String(v ?? ''); return /[;"\r\n]/.test(s) || s !== s.trim() ? `"${s.replace(/"/g, '""')}"` : s; };
writeFileSync(process.argv[2], `﻿${rows.map((row) => `${row.map(quote).join(';')}\r\n`).join('')}`);
console.log(`REPORT rows=${rows.length - 1} accept=${flagged.filter((r) => triage[`${r.lang}:${r.id}`].decision === 'accept').length} adapt=${flagged.filter((r) => triage[`${r.lang}:${r.id}`].decision === 'adapt').length} reject=${flagged.filter((r) => triage[`${r.lang}:${r.id}`].decision === 'reject').length}`);
