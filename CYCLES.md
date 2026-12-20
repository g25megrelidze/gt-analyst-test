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

## Cycle 2 (Dec 20)
Checked: 19 routes on desktop and phone plus new pages, empty and wrong addresses, jsdom test.
Role walkthroughs:
- CEO: wanted a printable summary and the competitors in each market. Pages had no print layout.
- Top management: category pages were thin (one number, one placeholder); the sheet had no way into a category's own page.
- Tender specialist: no countdown on a tender, no quick way to copy its number, search needed the mouse.
- Brand manager: no page per brand; brand names led only to a filtered table.
Found:
- Buyer page for the central purchasing body showed "0 ₾" and an empty winners panel (its tenders have no winner yet).
- Ford models split into "FORD / TRANSIT", "FORD-TRANSIT", "FORD TRANSIT", "TRANSIT".
- "private person" in English among bidders.
- Unknown addresses quietly opened the home page; browser tab always said "GT Analyst".
Changed:
- New Brands section in the menu: list of all brands (offers, wins, win share, money, GT offers, categories, search, GT-only filter) and a page per brand (who offers it, models, years, categories, tenders with result).
- Brand names in tender offers, company pages, prices and search now open the brand page.
- Category page rebuilt: 4 KPIs, money by year with GT share per year, winners, buyers, brands, GT-less tenders by type, open tenders.
- Sheet total cell opens the category page.
- Buyer page rebuilt: KPIs incl. GT record, what it buys, winners or (if none yet) bidders, statuses, latest tenders.
- Tender page: days-left badge, copy-number button.
- "/" key jumps to search. Page title in the browser tab follows the page.
- Print layout (white, no menus) and a Print / PDF button on Reports.
- Model names normalised; "private person" shown as ფიზიკური პირი; "not found" page for wrong addresses.
