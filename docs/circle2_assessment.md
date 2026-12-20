# Deep circle 2: assessment (after circle 1, before circle 2 changes)

## A. Data accuracy, second set (pages not checked in circle 1)
| # | Number | Site | Export | Result |
|---|---|---|---|---|
| 1 | Vehicles: register size (2026-09-30) | 2 106 571 | 2 106 571 | match |
| 2 | First registrations 2025 | 171 903 | 171 903 | match |
| 3 | First registrations 2026 (Q1–Q3) | 129 645 | 129 645 | match |
| 4 | Top brand 2026 | TOYOTA 18 809 | TOYOTA 18 809 | match |
| 5 | Open tenders (deadline from 20 Dec) | 13 | 13 | match |
| 6 | Deadlines in 7 days (home strip) | 8 | 8 | match |
| 7 | Cancelled / re-announced list | 94 | 94 | match |
| 8 | Prices: WST-02 containers, offers / median | 326 / 87 ათ. | 326 / 86 880 | match |
| 9 | Prices: CAR-01, winner median | 127 ათ. | 126 700 | match |
| 10 | Prices: "type undetermined" max offer | **952,0 მლნ ₾** | 952 M, a road-construction works tender | DATA OUTLIER |
| 11 | Library sort by estimated value, top row | **490 მლნ ₾** | DEP250000054, Tbilisi bypass road works filed under "tractors" | DATA OUTLIER |
| 12 | Market research rows 2026 | 681 rows, 1 813 notices | same | match |
| 13 | Early signals (research, no tender yet) | 453 | 453 (recomputed) | match |
| 14 | Contracts with delivery date | 1 044 of 1 198 | same | match |
| 15–20 | Circle-1 corrected wins (GT 62, Tegeta TC 29, GT Motors 39, CM 62, JCB 26, FORD 40) | as export | as export | match |

Finding: 20 tenders filed by the portal under "tractors" (kept in on Gio's decision, per the manifest) include road and bridge works. One of them (Tbilisi bypass, 490 მლნ estimate, offers up to 952 მლნ) dominates value sorting and the price maximums. Keep them (Gio's call) but mark works and keep them out of price benchmarks, with a visible note.

## B. Logic
- Prices "max" and library value sorting are distorted by works tenders (above).
- Model names on brand pages are too fine: IVECO shows ten "EUROCARGO ..." lines with 1 offer each. Needs model families.
- Re-announced tracker is still a "soon" box, though the data can do it (same buyer, same category, similar title, later date).
- Vehicle market has no type × year sheet although police_summary has first registrations and fleet by type and quarter.
- There is no list of buyers; buyer pages are reachable only from links.

## C. Design
- Charts are SVG scaled to the box: on a phone the value labels shrink to about 6 px and are unreadable; no unit line; GT never highlighted in charts.
- Phone: companies table rows are 100 px tall because of the categories column; "soon" tiles still on Companies (2), Vehicles (3), Imports (4).
- Home strip and panels fine after circle 1.

## D. Priorities for circle 2
1. Mark works tenders; keep them out of price statistics; note on tender page and prices page.
2. Charts readable at every size (HTML bars with value labels and a unit line; GT bar highlighted).
3. Vehicle market sheet: types × years (first registrations, fleet switch), click a type for its quarters.
4. Buyers list with GT record and 2026 research signals.
5. Re-announced tracker built from the data.
6. Brand page: model families; market registrations next to tender wins.
7. Sheet: money view as well as counts.
8. Phone: lighter companies table.
