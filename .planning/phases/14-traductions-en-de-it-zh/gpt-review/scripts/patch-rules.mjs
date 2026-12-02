// Applies the proposed rule changes to a translation-rules.mjs file (path argv[2]); fails if an anchor is missing.
import { readFileSync, writeFileSync } from 'node:fs';
const file = process.argv[2];
let src = readFileSync(file, 'utf8');
const swap = (from, to) => {
  if (!src.includes(from)) throw new Error(`anchor not found: ${from.slice(0, 60)}`);
  src = src.replace(from, to);
};
swap("  edamame: '盐水毛豆',", "  edamame: '毛豆',");
swap("  'yasai-ramen': '素食担担拉面',", "  'yasai-ramen': '蔬菜拉面',");
swap("  diabolo: '果味汽水',\n", '');
swap("  'chardonnay-naturalys': '霞多丽',\n};", "  'chardonnay-naturalys': '霞多丽',\n  'japanese-coffee': '日式威士忌咖啡',\n};");
swap(
  "const numbersOf = (s) => (s.match(/\\d+(?:[.,]\\d+)?/g) ?? []).sort().join('|');",
  "const numbersOf = (s) => (s.match(/\\d+(?:[.,]\\d+)?/g) ?? []).map((n) => n.replace(',', '.')).sort().join('|');",
);
swap(
  '/** The invariant form of a field: { other, zh, noGloss } or null when the field is translated. */',
  `/**
 * Alcohol strength at the end of a kept name (« Coedo IPA ~ 4,5° »), written the way each language writes it:
 * EN « ~ 4.5% », DE « ~ 4,5 % vol » (no-break spaces), ZH « ~ 4.5° » (decimal point); FR and IT keep « ~ 4,5° ».
 */
const ABV_SUFFIX = / ~ (\\d+(?:,\\d+)?)°$/;
export function localizedAbv(name, locale) {
  const m = name.match(ABV_SUFFIX);
  if (!m) return name;
  const base = name.slice(0, m.index);
  const dot = m[1].replace(',', '.');
  if (locale === 'en') return \`\${base} ~ \${dot}%\`;
  if (locale === 'de') return \`\${base} ~ \${m[1]}\\u00a0%\\u00a0vol\`;
  if (locale === 'zh') return \`\${base} ~ \${dot}°\`;
  return name;
}

/** The invariant form of a field: { other, zh, noGloss } or null when the field is translated. */`,
);
swap(
  "        const expected = l === 'zh' ? invariant.zh : invariant.other;",
  "        const expected = localizedAbv(l === 'zh' ? invariant.zh : invariant.other, l);",
);
swap(
  "  { fr: /(œ|oe)uf mariné/i, en: ['marinated egg'], de: ['mariniertes ei'], it: ['uovo marinato'], zh: ['溏心蛋'], source: 'CONTEXT' },",
  "  { fr: /(œ|oe)uf mariné/i, en: ['marinated egg'], de: ['mariniertes ei', 'marinierten ei'], it: ['uovo marinato'], zh: ['溏心蛋'], source: 'CONTEXT' },",
);
writeFileSync(file, src);
console.log('RULES PATCHED', file);
