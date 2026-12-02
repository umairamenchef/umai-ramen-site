---
quick_id: 261202-n4b
status: complete
date: 2026-12-02
commits: [f041fdd]
deployed: f041fdd (VPS was at 475c880)
sanity_tx: DFu6UOkz71WYbr5bmVldAq
---

# Quick 261202-n4b: GPT translation review applied — Summary

The 104 corrections of the GPT-6.2 Astra review (approved by EK, « Appliquer ») are live: 95 menu values in Sanity
and 9 interface strings, plus the rule and display adjustments they need.

## What changed

- **Menu (Sanity + `menu-2026.json`)**: 95 values (34 EN, 24 DE, 12 IT, 25 ZH), e.g. Japanese Coffee kept as
  printed in DE/IT and glossed 日式威士忌咖啡 in ZH, Yasai Ramen（蔬菜拉面） (no 素食: the bowl has an egg),
  Edamame（毛豆）, Diabolo → 糖浆柠檬汽水, sirop 风味 (not 果味), EN « pork/chicken chashu », « sparkling
  lemonade », « Homemade yuzu iced tea », DE datives after « mit », ABV per language (EN 4.5%, DE 4,5 % vol, ZH 4.5°).
- **Interface (`src/messages`)**: EN subtitle + « Vegetarian option available »; DE subtitle, intro, cookie banner
  (« Reichweitenmessung »), « Lieferung nach Hause über Uber Eats »; IT intro in « tu » (« Gusta »); ZH « 本店热销 »
  and meta description.
- **Rules**: ZH glosses (edamame, yasai-ramen, japanese-coffee; diabolo removed), `localizedAbv` in INVARIANT,
  NUMBERS reads 4,5 = 4.5, DE glossary accepts « marinierten Ei ».
- **Deviations (needed by the approved texts, not in the GPT proposal)**:
  - `menu-schema.mjs` rejected the ZH decimal points (« dotted degree »): the guard now skips the zh values.
  - The secondary FR name would have added « FR Asahi ~ 5° » under « Asahi ~ 5% » (9 EN + 9 DE + 6 ZH lines):
    `secondaryFrenchName` (src/lib/menu.ts) and its mirror `frenchSecondaryNames` now ignore the trailing strength.
  - The verify-translations test pinned the FR line counts: DE/IT now 25 (Japanese Coffee no longer differs from FR),
    ZH stays 26 (Japanese Coffee −1, Diabolo +1).
- **Recovery**: the scratch folder had been wiped by the macOS /tmp cleanup (2026-11-30); it was rebuilt from the
  session transcript and checked identical to the original run (164 findings per language/severity, same 166-row
  suggestion column, same 104 texts) before anything was applied.

## Verification

- Local: 181/181 tests (`node --test` on every tracked test file), `TRANSLATIONS OK categories=20 items=77
  fields=178 values=712`, `MENU JSON OK`, `MESSAGES OK checks=1818`, `next build` OK.
- Sanity: dry-run `docs=97 patched=46 set=95 conflicts=95 frDrift=0 drafts=0 missingDocs=0`; apply
  `BACKUP …/translations-backup-20261202-155534.json documents=97`, `APPLIED transactionId=DFu6UOkz71WYbr5bmVldAq
  patches=46 values=95`, `POST-APPLY CHECK OK docs=97 values=712`; revalidate 200 ×4.
- Live (after deploy f041fdd + revalidate): `VERIFY TRANSLATIONS OK locales=5` (frNames fr 0, en 25, de 25,
  it 25, zh 26), `VERIFY OK checks=309` ×5 menus, home `checks=8`, `ROUTING OK checks=84`; spot checks of 28
  corrected strings present, old wordings gone, no FR line under beers/sakes.
- `14-REVIEW-SHEET.csv` re-exported from Sanity: `SHEET (Sanity) == JSON`.

## Rollback

- Sanity: `node --env-file=.env.local scripts/menu-2026/apply-translations.mjs --rollback --backup
  .planning/phases/14-traductions-en-de-it-zh/backup/translations-backup-20261202-155534.json` (then revalidate).
- Code: `git revert f041fdd`, push, manual SSH deploy (or VPS `git reset --hard 475c880`).

Archive of the review: `.planning/phases/14-traductions-en-de-it-zh/gpt-review/` (report CSV, findings, triage,
scripts).
