#!/usr/bin/env node
// GPT cross-check of the Umaï Ramen menu translations (EN / DE / IT / ZH) against the French print.
// Scratch tool (not part of the repo). Reads the live review sheet (sheet-live.csv, exported from Sanity),
// the menu-page UI strings (src/messages/*.json) and the printed QR strings (src/lib/qr.ts).
//
//   OPENAI_API_KEY=… node review.mjs [--probe] [--lang en,de,it,zh] [--model gpt-6.2-astra] [--effort medium] [--force]
//
// Writes out/<lang>-<n>.json per chunk (resumable) and out/results.json; prints counts, tokens and cost.
// The key is read from the environment only and never printed.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { BRANDS, GLOSSARY, FORBIDDEN_TEXT } from '/Users/ekitcho/Desktop/dev-claude-lab/umai2026/scripts/menu-2026/translation-rules.mjs';

const REPO = '/Users/ekitcho/Desktop/dev-claude-lab/umai2026';
const HERE = import.meta.dirname;
const OUT = join(HERE, 'out');
mkdirSync(OUT, { recursive: true });

const argv = process.argv.slice(2);
const opt = (name, fallback) => {
  const i = argv.indexOf(name);
  return i >= 0 ? argv[i + 1] : fallback;
};
const MODEL = opt('--model', 'gpt-6.2-astra');
const EFFORT = opt('--effort', 'medium');
const LANG_FILTER = opt('--lang', 'en,de,it,zh').split(',');
const PROBE = argv.includes('--probe');
const FORCE = argv.includes('--force');
const CONCURRENCY = 5;
const CHUNK_MAX = 40;
// Standard-tier prices per 1M tokens (developers.openai.com, gpt-6.2-astra / gpt-6.2-sol).
const PRICES = { 'gpt-6.2-astra': [8, 0.4, 40], 'gpt-6.2-sol': [2, 0.1, 10] };

if (!process.env.OPENAI_API_KEY) {
  console.error('OPENAI_API_KEY missing');
  process.exit(2);
}
const scrub = (s) => String(s).replace(/sk-[A-Za-z0-9_\-*]{6,}/g, 'sk-…');

// ── inputs ────────────────────────────────────────────────────────────────────

function parseCsv(text) {
  text = text.replace(/^﻿/, '');
  const rows = [];
  let row = [];
  let cell = '';
  let quoted = false;
  for (let i = 0; i < text.length; i += 1) {
    const c = text[i];
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') {
        cell += '"';
        i += 1;
      } else if (c === '"') quoted = false;
      else cell += c;
    } else if (c === '"') quoted = true;
    else if (c === ';') {
      row.push(cell);
      cell = '';
    } else if (c === '\n') {
      row.push(cell);
      rows.push(row);
      row = [];
      cell = '';
    } else if (c !== '\r') cell += c;
  }
  if (cell !== '' || row.length) rows.push([...row, cell]);
  return rows;
}

const [, ...sheet] = parseCsv(readFileSync(join(HERE, 'sheet-live.csv'), 'utf8'));
const menuEntries = sheet.map((r, i) => ({
  id: `m${String(i + 1).padStart(3, '0')}`,
  cat: r[0],
  field: r[1],
  fr: r[2],
  tx: { en: r[3], de: r[4], it: r[5], zh: r[6] },
}));

const flat = (o, p = '') =>
  Object.entries(o).flatMap(([k, v]) => (v !== null && typeof v === 'object' ? flat(v, `${p}${k}.`) : [[`${p}${k}`, v]]));
const msgs = Object.fromEntries(
  ['fr', 'en', 'de', 'it', 'zh'].map((l) => [l, new Map(flat(JSON.parse(readFileSync(`${REPO}/src/messages/${l}.json`, 'utf8'))))]),
);
const uiEntries = [...msgs.it.keys()].map((k) => ({
  id: `u:${k}`,
  cat: 'Interface',
  field: `UI string ${k}`,
  fr: msgs.fr.get(k),
  tx: { en: msgs.en.get(k), de: msgs.de.get(k), it: msgs.it.get(k), zh: msgs.zh.get(k) },
}));

const qrSrc = readFileSync(`${REPO}/src/lib/qr.ts`, 'utf8');
const grabObject = (name) => {
  const body = qrSrc.match(new RegExp(`export const ${name}[^=]*=\\s*\\{([\\s\\S]*?)\\};`))[1];
  return Object.fromEntries([...body.matchAll(/(\w+):\s*(['"])(.*?)\2,/g)].map((m) => [m[1], m[3]]));
};
const qrLabels = grabObject('QR_LABELS');
const qrHints = grabObject('QR_SCAN_HINTS');
const qrTitle = qrSrc.match(/export const QR_PRINT_TITLE = '([^']+)'/)[1];
const qrEntries = [
  {
    id: 'q:label',
    cat: 'Print',
    field: 'Printed label under the QR code that opens the menu in YOUR language, written in your language (fr shows the French code label)',
    fr: qrLabels.fr,
    tx: qrLabels,
  },
  { id: 'q:scan', cat: 'Print', field: 'Printed instruction next to the QR codes', fr: qrHints.fr, tx: qrHints },
  {
    id: 'q:title',
    cat: 'Print',
    field: 'Printed title of the A4 QR sheet: ONE multilingual line (French/English, German, Italian, Chinese). Check only the word for your language; a suggestion must be the full line',
    fr: qrTitle,
    tx: { en: qrTitle, de: qrTitle, it: qrTitle, zh: qrTitle },
  },
];

// ── prompt ────────────────────────────────────────────────────────────────────

const LANGS = {
  en: { name: 'English', audience: 'English-speaking tourists (UK, US and other international visitors)' },
  de: { name: 'German', audience: 'German-speaking tourists (Germany, Switzerland, Austria; Strasbourg is on the German border)' },
  it: { name: 'Italian', audience: 'Italian tourists' },
  zh: { name: 'Simplified Chinese', audience: 'tourists from mainland China (Simplified Chinese, zh-Hans)' },
};
const GLOSSARY_FR = [
  'pak-choï',
  'daikon',
  'cébette',
  'œuf mariné',
  'œuf onsen',
  'chashu',
  'tofu teriyaki',
  'bœuf haché aux cinq épices',
  'huile de piment',
  'pâte de sésame',
  'bouillon tsuyu',
  'bœuf haché',
  'pousses de soja',
  'porc',
  'poulet',
  'bœuf',
  'poulpe',
  'légumes',
  'expresso',
];

function systemPrompt(lang) {
  const { name, audience } = LANGS[lang];
  const glossary = GLOSSARY.map((g, i) => `   - ${GLOSSARY_FR[i]} → ${g[lang].join(' / ')}`).join('\n');
  const zhRule =
    lang === 'zh'
      ? '\n1b. In Simplified Chinese, a kept Japanese / romanised name is followed by its usual Chinese name in full-width parentheses with no space, e.g. "Karaage（日式炸鸡）", "Tantan Ramen（担担拉面）". Dishes with a French name are fully translated into Chinese.'
      : '';
  return `You are a senior native ${name} reviewer specialised in restaurant menus (food and drinks). You work for Umaï Ramen, a Japanese ramen bar in Strasbourg, France.

CONTEXT
- The menu was written and printed in French. An AI translated it into English, German, Italian and Simplified Chinese for ${audience} and other visitors, who open a mobile web menu by scanning a QR code at the table. You review the ${name} version only.
- On the web menu each dish shows the ${name} name as the main title and the original French name in small type underneath, so the waiter can take the order. A translation therefore never needs to repeat the French.
- Prices, volumes and quantities are displayed separately by the page and are not part of these texts (except fixed size labels such as "25cl").

DELIBERATE RULES (do not flag these as errors)
1. Japanese dish and drink names stay as printed in every language (Tantan Ramen, Yasai Ramen, Mazesoba, Tsukemen, Udon, Karaage, Gyozas, Takoyaki, Edamame, Wantan, Chashu, Mochi, Matcha, Yuzu, Umeshu, Ramune, Highball, Little Tokyo, Mini Ramen, Natsu, Hachiko…). The description explains the dish.${zhRule}
2. Brand and proper names stay verbatim: ${BRANDS.join(', ')}.
3. Faithful to the French print: no invented ingredient, no added marketing claim, no allergen or health claim. Short, appetising menu style.
4. Glossary used consistently across the menu (French → ${name}); keep it unless a term is genuinely wrong or misleading in ${name}, and then explain why:
${glossary}
5. Technical constraint: in menu entries (ids starting with "m") never use "${FORBIDDEN_TEXT[lang].join('", "')}" (reserved for the set-menu section heading).
6. UI strings may contain ICU MessageFormat placeholders ({count}, {count, plural, one {…} other {…}}, #): they must stay valid and unchanged in structure.

FIELD LEGEND (the "field" value is in French)
"Catégorie : nom" = category heading; "Catégorie : description" = category intro line; "Catégorie : note de bas" = note at the bottom of the category; "<item> : nom" = item name; "<item> : description" = item description; "<item> : sous-groupe" = subgroup heading (e.g. bottles, draught); "<item> : libellé de prix" = label of a price variant (size or portion) shown next to its price. "UI string <key>" = interface text of the menu page (nav = navigation links, consent = cookie banner, orderModal = order dialog for Uber Eats delivery or online takeaway, footer = site footer, meta.menu = SEO title and description, menu.diet.vegetarian / glutenFree = one-letter or very short badges).

WHAT TO FLAG (every entry gets a verdict)
- major: the meaning differs from the French (wrong, missing or extra ingredient, wrong cooking method, wrong dish type), a term that means something else or misleads in ${name}, leftover French a tourist cannot understand, wrong language or script, a broken rule above, or anything embarrassing on a restaurant menu.
- minor: grammar, spelling, agreement, capitalisation, punctuation or typography errors; clearly unnatural, literal or machine-like phrasing; inconsistent terminology between entries.
- style: correct and understandable, but a native menu writer would clearly phrase it better. Use sparingly.
- none (verdict "ok"): correct and natural. Most entries should be ok: do not invent problems and do not rewrite for taste.

For each issue write problem_fr (a short explanation IN FRENCH for the restaurant owner, who reads French; quote the faulty words) and suggestion (the complete corrected ${name} text of that field, following the rules). For ok entries, severity is "none" and both strings are empty.
Return exactly one review per input id, in input order.`;
}

function userPrompt(lang, entries) {
  const lines = entries.map((e) => JSON.stringify({ id: e.id, cat: e.cat, field: e.field, fr: e.fr, text: e.tx[lang] }));
  return `Language under review: ${LANGS[lang].name} (${lang}).\nEntries (JSON lines; "text" is the current ${LANGS[lang].name} translation to review):\n${lines.join('\n')}`;
}

const SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['reviews'],
  properties: {
    reviews: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['id', 'verdict', 'severity', 'problem_fr', 'suggestion'],
        properties: {
          id: { type: 'string' },
          verdict: { type: 'string', enum: ['ok', 'issue'] },
          severity: { type: 'string', enum: ['none', 'style', 'minor', 'major'] },
          problem_fr: { type: 'string' },
          suggestion: { type: 'string' },
        },
      },
    },
  },
};

// ── API ───────────────────────────────────────────────────────────────────────

async function review(lang, entries) {
  const body = {
    model: MODEL,
    reasoning_effort: EFFORT,
    max_completion_tokens: 40000,
    messages: [
      { role: 'developer', content: systemPrompt(lang) },
      { role: 'user', content: userPrompt(lang, entries) },
    ],
    response_format: { type: 'json_schema', json_schema: { name: 'translation_review', strict: true, schema: SCHEMA } },
  };
  const res = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${process.env.OPENAI_API_KEY}` },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(295_000),
  });
  const json = await res.json().catch(() => null);
  if (!res.ok) throw new Error(scrub(`HTTP ${res.status}: ${json?.error?.message ?? 'no body'}`));
  const choice = json.choices?.[0];
  if (choice?.message?.refusal) throw new Error(`refusal: ${choice.message.refusal}`);
  if (choice?.finish_reason !== 'stop') throw new Error(`finish_reason ${choice?.finish_reason}`);
  const data = JSON.parse(choice.message.content);
  const want = entries.map((e) => e.id);
  const got = data.reviews.map((r) => r.id);
  const bad = data.reviews.filter((r) => (r.verdict === 'ok') !== (r.severity === 'none'));
  if (want.join() !== got.join()) throw new Error(`id mismatch (want ${want.length}, got ${got.length})`);
  if (bad.length) throw new Error(`verdict/severity mismatch on ${bad.map((r) => r.id).join(',')}`);
  return { reviews: data.reviews, usage: json.usage, model: json.model };
}

async function reviewWithRetry(lang, entries, label) {
  for (let attempt = 1; ; attempt += 1) {
    const t0 = Date.now();
    try {
      const r = await review(lang, entries);
      console.log(`${label} ok in ${Math.round((Date.now() - t0) / 1000)}s (attempt ${attempt})`);
      return r;
    } catch (err) {
      console.log(`${label} attempt ${attempt} failed: ${scrub(err.message)}`);
      if (attempt >= 3) throw err;
    }
  }
}

function chunkMenu(entries) {
  const byCat = [];
  for (const e of entries) {
    const last = byCat.at(-1);
    if (last && last[0].cat === e.cat) last.push(e);
    else byCat.push([e]);
  }
  const chunks = [];
  for (const group of byCat) {
    const last = chunks.at(-1);
    if (last && last.length + group.length <= CHUNK_MAX) last.push(...group);
    else chunks.push([...group]);
  }
  return chunks;
}

async function pool(tasks, size) {
  const results = new Array(tasks.length);
  let next = 0;
  await Promise.all(
    Array.from({ length: size }, async () => {
      while (next < tasks.length) {
        const i = next;
        next += 1;
        results[i] = await tasks[i]();
      }
    }),
  );
  return results;
}

// ── main ──────────────────────────────────────────────────────────────────────

if (PROBE) {
  const sample = [menuEntries[1], menuEntries[2]];
  const r = await reviewWithRetry('zh', sample, 'probe zh');
  console.log(JSON.stringify(r, null, 2));
  process.exit(0);
}

const RECHECK = argv.includes('--recheck');
const jobs = [];
if (RECHECK) {
  // Second pass on the corrected texts only (proposal/changes.json), one chunk per language.
  const changes = JSON.parse(readFileSync(join(HERE, 'proposal/changes.json'), 'utf8'));
  const all = new Map([...menuEntries, ...uiEntries].map((e) => [e.id, e]));
  mkdirSync(join(HERE, 'out-recheck'), { recursive: true });
  for (const lang of LANG_FILTER) {
    const entries = [
      ...changes.menu.filter((c) => c.lang === lang).map((c) => ({ ...all.get(c.id), tx: { [lang]: c.to } })),
      ...changes.ui.filter((c) => c.lang === lang).map((c) => ({ ...all.get(`u:${c.key}`), tx: { [lang]: c.to } })),
    ];
    if (entries.length) jobs.push({ lang, n: 0, entries, file: join(HERE, 'out-recheck', `${lang}-0.json`) });
  }
} else {
  for (const lang of LANG_FILTER) {
    const chunks = [...chunkMenu(menuEntries), [...uiEntries, ...qrEntries].filter((e) => e.tx[lang] !== undefined)];
    chunks.forEach((entries, n) => jobs.push({ lang, n, entries, file: join(OUT, `${lang}-${n}.json`) }));
  }
}
console.log(`model=${MODEL} effort=${EFFORT} jobs=${jobs.length} entries=${jobs.reduce((s, j) => s + j.entries.length, 0)}`);

await pool(
  jobs.map((job) => async () => {
    if (!FORCE && existsSync(job.file)) return;
    try {
      const r = await reviewWithRetry(job.lang, job.entries, `${job.lang}-${job.n} (${job.entries.length})`);
      writeFileSync(job.file, JSON.stringify({ lang: job.lang, effort: EFFORT, ...r }, null, 2));
    } catch (err) {
      console.log(`${job.lang}-${job.n} GAVE UP: ${scrub(err.message)}`);
    }
  }),
  CONCURRENCY,
);

const results = [];
const usage = { input: 0, cached: 0, output: 0, reasoning: 0 };
let missing = 0;
let model = MODEL;
for (const job of jobs) {
  if (!existsSync(job.file)) {
    missing += 1;
    continue;
  }
  const saved = JSON.parse(readFileSync(job.file, 'utf8'));
  model = saved.model ?? model;
  usage.input += saved.usage?.prompt_tokens ?? 0;
  usage.cached += saved.usage?.prompt_tokens_details?.cached_tokens ?? 0;
  usage.output += saved.usage?.completion_tokens ?? 0;
  usage.reasoning += saved.usage?.completion_tokens_details?.reasoning_tokens ?? 0;
  const byId = new Map(job.entries.map((e) => [e.id, e]));
  for (const r of saved.reviews) {
    const e = byId.get(r.id);
    results.push({ lang: job.lang, id: r.id, cat: e.cat, field: e.field, fr: e.fr, text: e.tx[job.lang], ...r });
  }
}
writeFileSync(join(RECHECK ? join(HERE, 'out-recheck') : OUT, 'results.json'), JSON.stringify(results, null, 2));

const count = {};
for (const r of results) count[`${r.lang}:${r.severity}`] = (count[`${r.lang}:${r.severity}`] ?? 0) + 1;
for (const lang of LANG_FILTER) {
  const c = (s) => count[`${lang}:${s}`] ?? 0;
  console.log(`${lang}: reviewed=${results.filter((r) => r.lang === lang).length} ok=${c('none')} major=${c('major')} minor=${c('minor')} style=${c('style')}`);
}
const [pin, pcached, pout] = PRICES[MODEL] ?? [0, 0, 0];
const cost = ((usage.input - usage.cached) * pin + usage.cached * pcached + usage.output * pout) / 1e6;
console.log(`served-model=${model} missing-chunks=${missing} tokens in=${usage.input} (cached ${usage.cached}) out=${usage.output} (reasoning ${usage.reasoning}) cost≈$${cost.toFixed(2)}`);
