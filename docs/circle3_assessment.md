# Deep circle 3 — assessment (written before changes)

## Design and philosophy
- The look holds: dark GT green glass, one number style, Georgian throughout. What was left was polish that a careful reader trips on, not new layout.
- Accessibility audit (axe-core, WCAG 2.1 A/AA) across 27 pages found 52 problems:
  - 20 text links that were only coloured, no underline (hard to tell from text).
  - 24 sheet cells whose green background left the number below 4.5:1 contrast.
  - 7 drop-downs with no name for a screen reader.
  - 1 scrolling table that a keyboard could not reach.

## Logic
- Similar tenders: 628 of 1,679 tenders (37%) have no product type. For them the finder matched on category only, so an aerial platform was "54% similar" to electric cars and mowers, and the 18-backhoe tender CON260001168 showed sewer trucks and motor insurance at 55%.
- Pipeline page:
  - "Budget left by buyer" was built from market-research money, which is 0 in most rows. It showed nothing true.
  - Two numbers were typed in by hand and were out of date ("46 dates missing", "344 / 995 delivery").
  - The contracts table was the first 300 rows of the file, unsorted, with no search.
- Tender page: the contract was one plain line (number · supplier · value · dates), with no sign of how the price compares to the estimate or whether delivery is late.
- Search: tender titles are English summaries, so a Georgian product word ("ექსკავატორი", "ნაგავმზიდი") found 0 tenders by title.

## Data spot-check (22 numbers, recomputed from the export with Python)
- Contracts:
  - 1,198 contracts, total 724.5 მლნ ₾.
  - 1,044 with a delivery date.
  - 238 still due on or after 20 Dec 2026, 124.0 მლნ ₾.
  - GT companies: 27 due, 34.8 მლნ ₾.
  - 390 signed in 2026.
- NAT240000635 contract: 37.8 მლნ ₾, which is 95% of the 39.6 მლნ estimate. Signed 2024-04-18, delivery date 2025-12-30.
- Market research:
  - 2,091 in total: 278 in 2025, 1,813 in 2026.
  - 2025: 166 followed by a tender (60%).
  - 2026: 873 followed by a tender (48%).
  - Vehicles 2026: 802, with 550 followed by a tender.
- Library: 48 titles mention "excavator", 56 mention "backhoe", 628 tenders have no type.

All match what the site shows after the changes. Before them, the pipeline showed none of these.
