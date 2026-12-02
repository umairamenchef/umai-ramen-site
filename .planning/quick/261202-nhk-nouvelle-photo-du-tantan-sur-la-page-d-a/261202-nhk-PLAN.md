---
quick_id: 261202-nhk
mode: quick (lean, inline: EK asked to handle Loan's request in parallel and autonomously)
type: execute
---

# Quick 261202-nhk: Loan's Tantan photo on the home page

Loan (2026-12-02): « Sur la page principale tu peux mettre le tantan sur le site ? », with a new photo of the
2026 Tantan (red sesame broth with chili oil, marinated egg, naruto, bok choy; 1600×1600, sRGB, no EXIF).
EK: « avec la meilleure intégration possible », autonomous.

## Placement decision

- The home page already has a Tantan block (`SignatureSection`, « Notre signature — Le Tantan », live price) whose
  photo is the 2024 studio shot of the old, pale version: that block gets the new photo.
- Hero (2024 table flat-lay with several dishes) unchanged.
- Menu-preview cards (Entrées / Tantan Umaï / Ramen) unchanged: the three Sanity photos are one top-down studio
  series on light backgrounds; a warm 3/4 close-up would break it and repeat the signature photo a scroll later.

## Task

- `public/signature-tantan-2026.jpg` (byte copy of Loan's file; new name so no cached old image), old file removed.
- `SignatureSection`: square frame on mobile (whole bowl), 5:4 beside the text, `object-[50%_45%]` (bowl sits
  slightly above center), `w-full` so a taller text column never widens the image through its aspect ratio,
  `bg-umai-bg-alt` placeholder.
- Descriptive alt text `home.signatureImageAlt` (FR / EN / DE; IT / ZH have no home namespace).
- Verify: tests, `check-messages`, `next build`, headless screenshots 375 / 820 / 1024 / 1440 / 1920 and box
  measurement (no overlap, no horizontal scroll), then deploy and live check.
