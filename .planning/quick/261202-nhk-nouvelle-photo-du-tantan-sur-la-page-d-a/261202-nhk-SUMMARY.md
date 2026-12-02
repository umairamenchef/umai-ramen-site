---
quick_id: 261202-nhk
status: complete
date: 2026-12-02
commits: [d859b3e]
deployed: d859b3e (VPS was at f041fdd)
---

# Quick 261202-nhk: Loan's Tantan photo on the home page — Summary

Loan's photo of the 2026 Tantan is live in the home « Notre signature — Le Tantan » block (FR / EN / DE home
pages; IT / ZH have no home page).

## What changed

- `public/signature-tantan-2026.jpg`: Loan's file, byte for byte (1600×1600, sRGB, no EXIF); the 2024 studio shot
  `public/signature-tantan.jpg` is removed (now 404; the new name avoids any stale cached image).
- `SignatureSection`: square on mobile (the whole bowl shows), 5:4 next to the text, bowl framed at 45 %,
  `w-full` (found by the screenshots: from 768 to ~1300 px the stretched height widened the image over the text
  through its aspect ratio), warm `bg-umai-bg-alt` while it loads.
- Alt text `home.signatureImageAlt` describing the bowl (FR / EN / DE).
- Not changed on purpose: the hero (2024 table flat-lay) and the three menu-preview cards (one top-down studio
  series; the Tantan Umaï card keeps its matching shot so the series stays consistent and the new photo is not
  shown twice in a row). The block's text is unchanged.

## Verification

- 181/181 tests, `MESSAGES OK checks=1824`, `next build` OK.
- Headless Chromium (local build, then live): image box = its column at 768 / 820 / 1024 / 1180 / 1280 / 1440 /
  1920 px (overlap 0), no horizontal scroll at 375 px; visual before/after at 375 and 1440 px.
- Live after deploy d859b3e: new image on /fr /en /de with the localized alt, served as WebP (45 KB at w=750);
  `VERIFY OK` home fr (8) / en (10) / de (10), `VERIFY OK checks=309` ×5 menus, `VERIFY TRANSLATIONS OK
  locales=5`, `ROUTING OK checks=84`.

## Rollback

`git revert d859b3e`, push, manual SSH deploy (or VPS `git reset --hard f041fdd` + `docker compose -p umai up -d --build web`).
