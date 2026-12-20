# Deep circle 1: assessment (written before any change)

## A. Data accuracy: 24 numbers checked against the export
Method: every number recomputed in Python straight from data/*.json (the Monday export), then read off the rendered site in a headless browser.

| # | Number on the site | Site | Export | Result |
|---|---|---|---|---|
| 1 | Tenders in scope (home) | 1,679 | 1,679 | match |
| 2 | Contract money (home) | 402,3 მლნ ₾ | 402.3 M | match |
| 3 | GT won / bid (home, whole group) | 101 / 209 | 101 / 209 | match |
| 4 | GT money won (home) | 123,6 მლნ ₾ | 123.6 M | match |
| 5 | GT by year 2024 row | 519 · 66 · 36 · 72,1 · 43% | same | match |
| 6 | GT by year 2025 row | 592 · 71 · 38 · 29,4 · 19% | same | match |
| 7 | GT by year 2026 row | 568 · 72 · 27 · 22,1 · 27% | same | match |
| 8 | Read whole / part / new (hub) | 1,570 / 83 / 25 | 1,570 / 83 / 25 | match |
| 9 | Sheet: vehicles 2025 | 333 | 333 | match |
| 10 | Sheet: tractors 2025 | 27 | 27 | match |
| 11 | Sheet: waste containers 2024 | 113 | 113 | match |
| 12 | Sheet: earth-moving 2026 | 56 | 56 | match |
| 13 | Tractors category: tenders, money, GT | 63 · 2,5 მლნ · 1/2 | same | match |
| 14 | GT Group (entity) bids / money | 116 / 91,3 მლნ | 116 / 91.3 M | match |
| 15 | GT Group (entity) wins | **55** | **62** | MISMATCH |
| 16 | Tegeta Toyota Centre wins | **24** | **29** | MISMATCH |
| 17 | GT Motors wins | **35** | **39** | MISMATCH |
| 18 | Caucasus Motors wins | **59** | **62** | MISMATCH |
| 19 | JCB offers / wins | 39 / **24** | 39 / **26** | MISMATCH (wins) |
| 20 | FORD offers | **97** | **103** (incl. Ford-Werke, Ford Otomotiv) | MISMATCH |
| 21 | Disqualified offers | 297 | 297 | match |
| 22 | Reports, year 2025 tenders | 592 | 592 | match |
| 23 | Municipal Development Fund: tenders, contracts | 8 · 24,0 მლნ | 8 · 24.0 M | match |
| 24 | Imports HS 2710, 2025 | 1360,1 მლნ $ | 1360.1 M | match |
| 25 | Vehicles 2025–26: GT money (companies page, typed in from a chat) | **47,9 მლნ, 59** | **48,9 M, 60** | MISMATCH (stale) |
| 26 | Vehicles 2025–26: tenders without GT (results page, typed in) | **297** | **493** (all vehicle tenders) | definition unclear |
| 27 | Single-bidder share, vehicles (results, typed in) | **62%** | **63%** | stale |

Root causes:
1. **55 tenders have a winner only in the offers file** (offer status "won"), while the tender row has no winner (winner chosen, contract not yet signed). The site counts wins from the tender row only, so every company's win count is too low, and 55 tenders show "winner: —".
2. **Brand wins are matched by company name** instead of the offer's own status; name spellings differ, so some wins are lost.
3. **Brand names** still split: Ford-Werke GmbH, Ford Otomotiv Sanayi (Ford Trucks maker), "FORD TRUCK", "lveco" typo.
4. **Several numbers were typed in from status notes** (vehicles 2025–26 block, waste containers block, results KPIs) and no longer match the export.

## B. Logic of each feature
- **Filters**: correct after cycle 3; filter state in the address works. OK.
- **Sheet colours**: read mode counts "new" as read (as Gio asked); part-read lowers the colour. GT mode OK. OK.
- **Similar tenders**: weak. (a) Text search only matches English words in titles, so a Georgian query ("ნაგავმზიდი") finds nothing. (b) Sizes are ignored: "10 m3 compactor" puts *vibrating plate compactors* first and 21 m3 trucks above 10 m3 ones. (c) Results don't show who won and at what price on the card line, which is the point of the page. (d) Win chance counts group wins via flags, fine, but is shown even for text queries with mixed types.
- **Early signals**: logic sound (same buyer + category, same year or later). Buyer names matched after removing quotes and legal forms; 235 of 459 research buyers match a tender buyer. OK, keep marked proposed.
- **My list**: per browser, works. OK.
- **Counts in tiles**: "297" tile on hub (disqualifications) and "297" results KPI (tenders without GT) are unrelated numbers that look the same. Confusing.
- **Number format**: thousands use a comma ("1,679") while decimals also use a comma ("402,3 მლნ"); averages use a point ("1.4"). Mixed and ambiguous for Georgian readers.

## C. Design style and philosophy
Strengths: one coherent dark + GT green glass language, Georgian UI, consistent KPI cards and lists since the earlier rounds, readable on a phone.
Problems:
1. **First screen is mostly hero** on desktop (title, slogan, big button take ~55% of 900 px). Managers open it for numbers; the numbers start below the fold.
2. **"Soon" boxes**: 16 placeholders across pages. Each says what is missing, but on pages like Results, Pipeline and Company they make the page look unfinished.
3. **Charts** are plain columns with raw value labels, no axis or unit line; two charts use the same teal for every bar, so GT is not visible in them.
4. **Older list styles** survive on Results (disqualifications, lost bids), Pipeline and the tender page "after" block: long unformatted lines.
5. **English text inside Georgian pages** (tender titles, reasons) is data, not UI; the site should say so once rather than look half-translated.
6. **Win/loss colour language** is missing: a GT win, a loss and a disqualification use similar pills.

## D. Information architecture against the page plan Doc
Built and matching the plan: Home, Tenders hub + 7 working pages, Tender card, Company profile, Buyer profile, Head-to-head (on Companies), Category page, Search, Sources, Glossary; plus Brands, My list (extras).
Partly built: Vehicle market (1 page instead of the planned hub with type × year sheet; data for that sheet is in police_summary: first registrations and fleet by type and quarter), Imports (no type sheet), Re-announced tracker (placeholder, but buildable from the data: same buyer, similar title, cancelled earlier).
Not built (needs data we don't have or a job): morning e-mail, competition watch agent, supplier map, complaints, yearly plans per buyer, asking prices.
Missing from the plan's "rules": PNG export of a chart; "GT group vs rival group" view (export has a group field: GT Group 2 companies, Tegeta group 7 companies).

## E. Priorities for circle 1
1. Fix the win data (winner from won offers), brand wins by status, brand aliases, replace typed-in numbers with live ones.
2. Similar tenders: Georgian→English term matching, size-aware scoring (m3, tonnes, hp, seats, units), winner + price on each result.
3. Number format: one Georgian style everywhere.
4. Group view: GT group vs Tegeta group on home and companies (CEO question).
5. Tighter first screen on desktop.
