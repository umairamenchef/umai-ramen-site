// Builds the proposed menu (menu-2026.json + accepted/adapted GPT findings + extras) and validates it with the patched rules.
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { validateTranslations, translatableFields } from './proposal/translation-rules.mjs';
const HERE = import.meta.dirname;
const REPO = '/Users/ekitcho/Desktop/dev-claude-lab/umai2026';
const menu = JSON.parse(readFileSync(`${REPO}/scripts/menu-2026/menu-2026.json`, 'utf8'));
const idmap = JSON.parse(readFileSync(join(HERE, 'idmap.json'), 'utf8'));
const triage = JSON.parse(readFileSync(join(HERE, 'triage.json'), 'utf8'));
const extras = JSON.parse(readFileSync(join(HERE, 'extras.json'), 'utf8'));
const byPath = new Map(translatableFields(menu).map((f) => [f.path, f]));
const changes = [];
const ui = [];
const add = (lang, id, final, source) => {
  if (id.startsWith('m')) {
    const f = byPath.get(idmap[id]);
    if (!f) throw new Error(`no field for ${id}`);
    if (f.value[lang] === final) return;
    changes.push({ lang, id, path: f.path, from: f.value[lang], to: final, source });
    f.value[lang] = final; // the Loc object lives inside `menu`
  } else if (id.startsWith('u:')) ui.push({ lang, key: id.slice(2), to: final, source });
  else throw new Error(`unexpected id ${id}`);
};
for (const [k, t] of Object.entries(triage)) {
  if (t.decision === 'reject') continue;
  const [lang, ...rest] = k.split(':');
  add(lang, rest.join(':'), t.final, 'gpt');
}
for (const e of extras) add(e.lang, e.id, e.final, 'claude');
const errors = validateTranslations(menu);
writeFileSync(join(HERE, 'proposal/menu-2026.proposed.json'), `${JSON.stringify(menu, null, 2)}\n`);
writeFileSync(join(HERE, 'proposal/changes.json'), JSON.stringify({ menu: changes, ui }, null, 1));
console.log(`PROPOSAL menu-fields=${changes.length} ui-strings=${ui.length} errors=${errors.length}`);
for (const e of errors) console.log('  ', e);
