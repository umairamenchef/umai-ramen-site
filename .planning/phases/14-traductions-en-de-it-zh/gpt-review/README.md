# GPT cross-check of the menu translations (EN / DE / IT / ZH)

Second opinion on the Phase 14 translations, asked by EK on 2026-11-25 and applied on 2026-12-02
(quick task 261202-n4b).

## Method

- Model: OpenAI `gpt-6.2-astra` (flagship), Chat Completions, `reasoning_effort: high`, strict JSON schema output.
  Key from another project's `.env.local`, read through the environment only (never printed or stored).
- Input: the live review sheet (178 fields × 4 languages = 712 texts, exported from Sanity, identical to
  `14-REVIEW-SHEET.csv`), the 48 menu-page interface strings of each language and the printed QR labels:
  916 texts, reviewed language by language against the French, with the deliberate rules of
  `scripts/menu-2026/translation-rules.mjs` in the prompt (kept Japanese names, ZH « Name（中文） », brands,
  glossary, no invented ingredient or allergen).
- Verdict per text: ok, or an issue with a severity (major / minor / style), the problem in French and a suggestion.
- Claude triaged every finding: accept, adapt (own wording) or reject (reason given); then GPT re-read the
  104 retained texts (`--recheck`).
- Cost: about $3.05 (first pass) + $0.56 (second pass).

## Result

| | EN | DE | IT | ZH | Total |
|---|---|---|---|---|---|
| GPT findings | 49 | 37 | 29 | 49 | 164 |
| Applied (menu + interface) | 36 | 28 | 13 | 27 | 104 |

- 164 findings: 58 accepted, 44 reworded, 62 rejected (deliberate rules, correct terms, two GPT mistakes),
  plus 2 consistency fixes added by Claude (DE dative on the Yuzu Ramen, DE « Wasser mit Sirup »).
- Second pass on the 104 texts: 87 OK, 7 revised after GPT's remark, 10 kept with a reason (column
  « Contre-vérification » of the CSV).
- The printed QR labels had no finding: the print files did not change.

## Files

- `GPT-REVIEW-traductions.csv`: one row per finding (FR, current text, GPT's remark and suggestion, Claude's
  decision and comment, retained text, second-pass result). French Excel (UTF-8 BOM, `;`).
- `gpt-findings.json` (164), `gpt-recheck-findings.json` (17): GPT's non-OK verdicts.
- `triage.json`, `extras.json`: Claude's decision per finding; `changes.json`: the 95 menu values and 9 interface
  strings that were applied.
- `scripts/`: the scratch tools (absolute paths of the original scratch folder). `review.mjs` holds the prompt and the
  output schema; run it with `OPENAI_API_KEY` set to repeat the check after a menu change.

The scratch folder was wiped by the macOS `/tmp` cleanup before the corrections were applied. It was rebuilt from
the session transcript (scripts, GPT outputs printed during the triage). The rebuild was checked against the
original run: same 164 findings per language and severity, same suggestion column in the 166 report rows, and the
same 104 texts.
