# GT Analyst test site: improvement cycles

Each cycle = design sweep (desktop 1366 and phone 390, every page screenshotted), function sweep (console errors, overflow check, jsdom test), role walkthroughs (CEO, top management, tender specialist, brand manager), then improvements.

## Cycle 1 (Dec 20)
Checked: 20 routes on desktop and phone, console errors, horizontal overflow, jsdom smoke test.
Found:
- PIN gate overlay stayed visible behind every page; Gio asked to drop the PIN.
- Sheet showed new tenders in red even when read.
- Filter bar ran past the page edge (long buyer list); library, calendar and reports wider than the screen.
- Very long English titles made library rows and lists hard to scan.
- Calendar month in English; vehicles page had English labels and notes.
- Company page brand list duplicated (IVECO / IVECO S.P.A. / TOYOTA MOTOR CORPORATION).
- GT company page marked most wins as "participated" (name match instead of company code).
- News page rendered all 300 headlines (26,000 px on a phone).
- Placeholder boxes pushed their text to the right (CSS class clash).
- Phone: menu took four lines, sheet numbers hidden, KPI cards one per row.
Changed:
- PIN removed. Sheet colour now green by how much is read; new counts as read.
- New home page: hero, 4 KPIs, latest tenders, nearest deadlines, GT's latest wins, GT by year table, "where GT does not bid" by money, sections, categories.
- Filter bar: 7 main filters in a grid, rest under "more filters", clear button, result count.
- Titles clamped to 1–2 lines everywhere with full text on hover; two-line rows (title + buyer).
- Library search now also finds brand, model and bidder names.
- Brand names normalised; company page brands as bars linking to the library.
- Similar tenders page starts with open tenders to pick from.
- Upcoming: days left on each open tender.
- Prices: brand table (offers, wins, win share) for brand managers.
- Imports: all HS headings in Georgian, year chart per heading, fastest-growing list, year table with change.
- News: search, source filter, 40 at a time.
- Search: covers brands in offers, news; links to full library result.
- Phone: one-line scrolling menu, 2-column KPIs, sticky first column in the sheet.
