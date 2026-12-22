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

## Cycle 3 (Dec 20)
Checked: scripted click-through of 20 actions on desktop and phone (filters, sort, paging, search, sheet clicks, quarter view, expand rows, prices, reports, similar, news, brands, imports), phone layouts, accessibility basics.
Role walkthroughs:
- CEO: home reads well; wanted fewer steps to the numbers he quotes (kept).
- Top management: filters gave no sign of what was active.
- Tender specialist: wanted to keep a short list of tenders to follow; on a phone the library table was unreadable.
- Brand manager: brand search worked after cycle 2; no new gaps.
Found:
- Bug: "clear filters" emptied the results but left the old values in the dropdowns.
- Bug: after choosing a category, the type list still offered every type.
- Bug: the result count next to the filters was never filled in.
- Bug: the top search box kept the previous text after a search.
- Phone: filters took a full screen before the results; library table cut off.
- No keyboard focus outline; sheet cells could not be reached with the keyboard; grey hint text slightly low contrast.
Changed:
- Filters redraw after each change: type list follows category, active filters shown as removable chips, live "N tenders match" count.
- Phone: filters fold into one "Filters (N)" line; library shows cards (number, title, buyer, value, date, GT badge).
- New "★ My list": star any tender (library, tender page), list page with days left and CSV export, count in the menu. Saved in the browser.
- Loading spinner instead of plain text; focus outlines; sheet cells open with Enter; lighter hint text.
- Top search clears after jumping to a tender.

## Cycle 4 (Dec 20)
Checked: 24 routes on desktop and phone, header at 1024/1280/1366/1440 wide, both click-through test scripts, jsdom test.
Role walkthroughs:
- CEO: the GT company page (one legal entity, 116 bids) and the home page (whole GT group, 209 bids) gave different numbers with no explanation.
- Top management: the sheet only showed how much was read; nothing showed where GT competes across categories and years.
- Tender specialist: market-research notices (837 in the export) were only a count on the pipeline page, though they come before tenders.
- Brand manager: vehicle-market brands did not lead to the brand's tender history.
Found:
- Header broke into two lines at 1366 and 1280 after the new menu items; logo text wrapped.
- Second legend still showed in GT colour mode.
Changed:
- Sheet colour switch: "reading" or "GT participation" (GT won / bid but lost / did not bid, bar = GT share); tooltips show GT bids and wins.
- Early-signal panel on New & upcoming: buyers that published market research in a GT category this year with no matching tender yet (453 leads), by category and by buyer.
- Buyer page: that buyer's market research by year and category.
- GT company page explains entity vs whole group with both numbers.
- Vehicle-market brand bars link to the brand page when the brand appears in tenders.
- Header fits on one line from 1200 px; search box grows on focus; "/" hint in the box.

## Cycle 5 (Dec 20)
Checked: 24 routes on desktop and phone (incl. a wrong address), both click-through scripts (20 + 12 checks, all pass), jsdom test, first-load and re-render timing (about 0.7 s first load locally, under 70 ms per page after).
Role walkthroughs:
- CEO: wanted one line on the home page that says what needs attention this week.
- Top management: glossary was 7 short lines and not linked anywhere; codes like CON, NAT, CPV, HS were unexplained.
- Tender specialist: on a phone the tender facts were one long column; disqualification reasons appear in English with no note why.
- Brand manager: brands table on a phone cut off by the categories column.
Changed:
- Home "this week" strip: deadlines in 7 days, new tenders, early-signal leads, my list, each a link.
- Glossary rebuilt: 18 terms (procedure codes, consolidated tenders, market research, CPV, HS, types, colour modes, win share, price basis), searchable, linked from the footer with Sources.
- Phone: tender facts in two columns; brands table drops the categories column.
- Results page notes that reasons are quoted from the protocol as stored.

# Deep circles (Dec 20, on Gio's request for three deep passes)
Full working notes per circle: docs/circle1_assessment.md, docs/circle1_roles.md (and the same for circles 2 and 3).

## Deep circle 1
Checked: 27 site numbers recomputed from the export (19 matched, 8 wrong); every feature's logic against the data; design against the page plan Doc; 4 role tasks tried end to end on desktop and phone; before and after screenshots of 13 pages; all click tests.
Found:
- Wins were undercounted for every company: 55 tenders have their winner only in the offers file (winner chosen, contract not signed). GT Group showed 55 wins instead of 62, Tegeta Toyota Centre 24 instead of 29.
- Brand wins were matched by company name, which also counted a company's losing second offer as a win (FORD showed 42 wins; the export says 40).
- Brand names still split (Ford-Werke, Ford Otomotiv, "lveco").
- Numbers typed in from status notes no longer matched the export (vehicles 2025–26: GT 47,9 მლნ shown, export 48,9 მლნ; single-bidder 62% vs 63%; "297 tenders without GT" had no clear definition).
- Head-to-head never worked: the page read its choices from the wrong place, so picking companies did nothing. The companies list ignored its search box after reload for the same reason.
- Similar tenders: a Georgian query found nothing; sizes were ignored ("10 m3 compactor" put a road plate compactor first).
- No way to compare GT group with Tegeta group (CEO question unanswerable).
- No "lost to whom" on brand pages (brand manager question unanswerable).
- Numbers mixed "1,679" and "402,3" styles.
- Hero took most of the first screen on a computer.
Changed:
- Winners now come from the offers file when the tender row has none; wins counted from offer status everywhere (companies, brands, prices, head-to-head).
- Groups: GT ჯგუფი (2 companies) and თეგეტა ჯგუფი (7) from the export's group field, each with its own profile page, usable in head-to-head. GT vs Tegeta by year on the home page.
- Companies page: live "who wins" table by year and category, groups counted together; replaces the typed-in panels.
- Results page KPIs computed live from the export, with clear labels.
- Head-to-head fixed; shows tenders where they met and who won each.
- Similar tenders rebuilt: Georgian words mapped to the English title words (35 term groups), size matching (m³, tonnes, hp, seats, litres), type learned from the best matches, each result shows winner, winning brand, contract or offer value, GT result and why it matched.
- Brand page: "lost where and to whom" (winning brand and winning company).
- Sheet: growth column (last year against the year before).
- One number style: space for thousands, comma for decimals.
- Smaller hero; numbers visible in the first screen.
After: all 27 numbers match the export (wins now 62 / 29 / 39 / 62; FORD 98 offers / 40 wins by status). Click tests 32/32 pass.
Left for circle 2: vehicle market hub sheet from the police data, re-announced tender links, chart readability, remaining "soon" boxes, phone check of the new panels.

## Deep circle 2
Checked: 20 more numbers on pages not covered in circle 1 (vehicles, deadlines, prices, research, contracts): all match the export, but 2 are distorted by a data outlier; every chart on desktop and phone; 4 new role tasks; regression of the 27 circle-1 numbers (unchanged); all click tests.
Found:
- A road-construction works tender (Tbilisi bypass, DEP250000054, 490 მლნ estimate, offers up to 952 მლნ) and a bridge rehabilitation sit in "tractors" (portal coding, kept in on Gio's decision). They topped value sorting and the price maximums.
- Charts were scaled pictures: on a phone the values shrank to about 6 px; no unit line; GT never visible inside a chart.
- No buyers list (CEO question "which buyers matter next year" unanswerable).
- Sheet showed counts only; money by category and year needed a visit to each category.
- Vehicle market had no type × year view, though the data is there.
- Re-announced tenders were a "soon" box, though the data can do it.
- Brand pages: no market registrations beside tender wins; models listed variant by variant (IVECO: ten EUROCARGO lines of 1 offer).
- Open tenders gave no hint of who usually wins that kind.
Changed:
- Works tenders marked (banner on the tender, pill in the library), kept out of price benchmarks and similar-tender results, with a note.
- New chart component: real text at every size, unit line, partial years drawn dashed, a second value inside the bar (GT share on category pages, wins on brand pages).
- New Buyers page: 356 buyers with tenders, contracts, GT won/bid, GT share, open tenders now and 2026 market research; sort by money, count, research, or "where GT is least present".
- Sheet: count / money switch, growth column follows it, note that last-year money is still being signed.
- Vehicle market sheet: families × years 2017–2026 (first registrations or fleet), open a family to see its types, change against the same quarters of last year.
- Re-announced tracker: 54 cancelled tenders linked to their later re-run (same buyer, category, close title), on New & upcoming and on both tender pages.
- Brand page: first registrations by year from police data next to tender results; model families.
- Open tenders: "similar ones usually won by …" and GT bid badge.
- Phone: companies table drops code and categories columns.
Left for circle 3: overall visual polish and hierarchy, remaining "soon" boxes, accessibility audit, export of charts, data health page, final full regression.

## Deep circle 3
Checked:
- Accessibility audit of 27 pages (WCAG 2.1 A/AA).
- Similar-tender quality on tenders with no type: 15 samples by hand, plus 7 free-text searches.
- Pipeline page logic.
- Tender page contract block.
- Search with Georgian words.
- 22 new numbers against the export, all matching.
- Regression of the circle-1 and circle-2 numbers: 64 page values unchanged, apart from one intended tile change.
- All click tests on desktop and phone.
Found:
- 52 accessibility problems: links that were colour only, low-contrast sheet cells, unnamed drop-downs, a table a keyboard could not reach.
- 628 tenders (37%) have no product type, and their "similar tenders" were near random (backhoe loaders matched sewer trucks and insurance).
- The pipeline "budget left" panel was built on research money that is mostly 0. Two of its numbers were typed in and stale. The contracts table could not be searched or sorted.
- The tender page contract was one plain line.
- Georgian product words found nothing in search, because titles are English summaries.
Changed:
- Accessibility: underlined text links, darker sheet cells (4.5:1 or better), names on every drop-down, keyboard-reachable scroll tables. axe-core now reports 0 problems on all pages checked.
- Similar tenders:
  - For tenders with no type, matching uses the goods named at the start of the title. Rare words weigh more, and the type is learned from the best matches.
  - Words only one tender has are ignored, and buyer words like "buys" or "municipality" are dropped.
  - The 18 backhoe loaders tender now shows backhoe tenders with winners and prices. Free-text searches like "ექსკავატორი" and "ტრაქტორი 80 ცხ.ძ" also improved.
- Pipeline page rebuilt:
  - Live counts at every step.
  - New "research → tender" table by category and year (2025 60%, 2026 48%).
  - Searchable contracts table: by supplier, buyer or number, filter by year, sort newest, by value or "delivery soon". GT rows are marked and the total is shown.
- Tender page: a contract card with supplier (GT marked), value as % of estimate, signing date, and delivery days left or "passed".
- Search and library: a Georgian word also looks for its English equivalents and says so ("ეძებს ასევე: excavator"). A link opens similar-tender search for the same words.
Left (needs data, not design):
- Complaints board, specification summaries and plan budgets are still marked "soon".
- The research-to-tender match is by buyer name, so it is a lower bound.

## Restructure (Dec 20)
Gio's feedback: the site read as "GT Tender Analyst". Home was a tenders page, and the Detective's company work could not be found. He asked to rethink every other section with the same depth as tenders.

Assessment by section, for the four roles:
- **Home:** tender numbers only. The other four sources were small tiles at the bottom.
- **News:** 300 raw headlines from five general sites (netgazeti, batumelebi, forbes_ge, agronews, ipn).
  - Read one by one: 14 of 295 distinct headlines touch GT's brands, rivals, buyers or market. That is 5%.
  - The rest is politics, crime, weather and sport.
  - The page showed all 300 with the source's own tags, so a CEO or brand manager had nothing to act on.
- **Imports:** 48 customs headings in one list, sorted by value.
  - The top line was petroleum (1.36 bn $), which has nothing to do with GT's sales.
  - It had no link to vehicle registrations or tenders.
- **Vehicle market:** a good type × year sheet and a top-30 brands bar, but no view of GT's own brands over time and no share. It also had three "soon" tiles.
- **Companies:** the tender side only. The page didn't show the same company's brands on the market, its import lines, news, or the Detective's profile.
- **Brands:** tender offers only. GT's brands had no market view, and nothing showed who else offers GT's brands in tenders (grey sellers).
- **Reports:** existed only inside tenders. The Detective's work was nowhere.

Changed:
- **Home is now a door to six areas:** tenders, vehicle market, companies, imports, news and reports.
  - Each door shows two or three live numbers, one sentence on what they mean, and links to the most used pages.
  - A "this week" strip runs across the areas.
  - A "where the sources meet" row has three cross-source findings: tractors imported vs registered, Ford in the market vs in tenders, and a buyer from the news with its tender record.
- **Tenders became one section.** Everything built before is kept. The old home content (KPIs, newest, deadlines, GT wins, GT by year, where GT doesn't bid) is now the top of the tenders page.
- **News:**
  - Each of the 295 headlines was read. The 14 that matter carry a topic (rivals, buyers, demand and state programmes, loans and rates, rules, fuel), one line on what it means for GT, and links to the matching company, buyer, category, brand or import line.
  - The other 281 headlines are folded away.
  - New headlines that aren't read yet are matched by names and words, and marked that way.
  - The page says plainly that the sources are general news, and that auto, agri, construction and business sources would bring more.
- **Imports:**
  - Headings are grouped into nine GT business lines: trucks and special vehicles, agri machinery, construction and lifting, parts and tyres, lubricants, waste and municipal, marine, wine and food machinery, lighting and electrical.
  - Petroleum and the rest sit in a folded "other" list.
  - Each line shows the year chart, its headings, pieces and price per piece, and the same line in other sources: imports, first registrations of the matching vehicle family, and tender contracts in the matching category.
  - Finding: in 2025, 4,094 tractors came in but only 1,496 farm machines were first registered. Average tractor price fell from 19.4k $ (2024) to 17.1k $.
- **Vehicle market:**
  - New "GT's brands on the market" table, 2021–2026, with rank and share, and the biggest rival brands under it.
  - GT's brands are 16% of 2026 first registrations (Q1–Q3).
  - The "soon" tiles are removed.
- **Companies:** every company and group page now has "the same company in other sources": the Detective's profile and reports, its brands' registrations and rank, its import lines, and news that mentions it.
- **Brands:**
  - New top table for GT's brands: registrations, tender offers and wins, and the other companies that offered the same brand in tenders.
  - Brand pages link to import lines and news.
  - A market-only page now shows for brands that were never offered in tenders (before, it said "not found").
- **Reports:** a new section in the menu and on home, with company reports, profiles and tender reports. Report and profile pages render the Detective's markdown with a table of contents.
- **Menu:** ტენდერები · ავტობაზარი · კომპანიები · ბრენდები · იმპორტი · სიახლეები · ანგარიშები. Sources moved to the footer.

Cut, and why:
- The raw 300-headline feed as the main news view: 95% of it doesn't concern GT. It is folded, not deleted.
- Petroleum (2710) and the other non-GT headings as the top of imports: they hid GT's own lines.
- The "soon" tiles on the vehicle market (brand card, regions, movements): they promised features without data. Brand cards now exist as brand pages.
- The GT vs Tegeta panel on home: it moved to the companies door and the companies page.

Detective profiles (added after Gio's screenshots, Dec 20 01:47):
- The notebook session exported the Detective's work: 1,027 profiles (959 companies, 2 groups, 66 brands) and the two group reports, GT and Tegeta. 145 private persons and every staff or owner name were removed before export. The "2 PDFs" were HTML files, so the site renders their text.
- New pages: Reports (company reports, group and brand profiles, a search over all company profiles ranked by meetings with GT), one page per report with a table of contents, and one page per profile with its tender record and KPIs against GT.
- Company and brand pages link to their Detective profile.
- The 19 Nov English and Georgian versions of the two reports were asked for from the notebook; they go in when they arrive.

Role walk-throughs after the restructure:
- CEO: home answers "where do we stand this week" in one screen (7-day deadlines, new tenders, market change, GT news, watchlist), then six doors. Passed.
- Top management: GT and Tegeta reports are two clicks from home (Reports door). Passed.
- Tender specialist: tenders still one click away, with the old overview now at the top of the tenders hub. Passed.
- Brand manager: brands page opens on GT's brands with registrations, offers, wins and other sellers. Passed.

## Agent cycle A: truth and reading (Dec 20)

What went in first: Gio's screenshots asked for the 19 Nov Detective reports in both languages, and for everything the 15 agents worked out to go into the site. The notes from that study are in docs/agents-study.md.

**Reports in two languages.** The four 19 Nov reports (GT and Tegeta, Georgian and English) now load from data/reports/ with a ქართული / English switch that is remembered. The table of contents stays in view while you read. Numeric columns line up by column, not cell by cell. One mobile number on a group company's contact line was removed as a precaution.

**Philosophy (Philosopher, Economist).** The two laws, "no star without a source" and "no line without a record", were turned into a rule for every block.
- Each main block ends in one quiet line: its mark, source, date and period rule, plus "რა არ ჩანს" where a limit applies. This now appears on home (one per door), the vehicle market, imports, news, the category page, the company page and the brands page.
- Marks are shapes as well as colours: ● confirmed, ◐ proposed, ○ weak. Three new marks were added: ◇ derived (2025 Q4), ≤ ceiling (waste containers in customs) and ✎ our reading (news).
- New page "რისი ცოდნა არ შეგვიძლია" lists 14 limits in one place, each with what it means for the reader.

**UX.**
- A finding sentence now comes before the chart on the vehicle market, imports, the category page and the company page. It says what happened; the chart shows it.
- Every column chart has a "ცხრილი" switch that turns it into a table, which also serves screen readers.
- Bar lists keep their exact values on every row, so they need no switch.

**Design.**
- Home opens with the Presenter's equation as three links: სახელმწიფო + კერძო = მთელი ბაზარი. A line under it says the two sides are read together but never added.
- The data bar shows how fresh each source is. On a phone it keeps only the tender date and the limits link.

**Logic (Economist rules).**
- A share never stands alone: it reads "27 / 72 (38%)".
- Under 10 cases a table shows "—" instead of a percent.
- "Chance of winning" on similar tenders became "GT's result in similar tenders", because the site predicts nothing.
- "Where we don't bid" and "without GT's participation" became "ტენდერები GT-ის შეთავაზების გარეშე" everywhere. The block adds that this doesn't mean GT could have bid.
- New quarter chart on the vehicle market: 2025 Q4 is striped and marked derived, and 2026 Q2 carries the excise tag.

**Role walk-throughs (rolesA.js, 14 checks at 1366 and 390, all pass):**
- CEO: every home door names its source and mark, and the freshness line links to the limits page.
- Top management: the GT report switches between Georgian and English and remembers the choice; its contents links scroll to their sections.
- Tender specialist: no "missed" wording anywhere; "რა არ ჩანს" lands on the right limit.
- Brand manager: the quarter chart turns into a table that shows the derived note, and the GT brands table names its source.

Other checks: interact 28/28 at 1366 and 390, interact2 and jsdom pass, axe shows 0 issues on 8 pages, and the numbers scrape matches the last deploy except where formats changed on purpose.

Cut, and why: no blocks were cut this cycle. The bare percentages were cut: a percent without its counts can't be checked.

## Agent cycle B: the Economist's five answers (Dec 20)

**Philosophy.** The Economist's method is what each category page now follows. It asks five questions: how big is the market, who sells, who buys, which tenders went ahead without a GT bid, and what is coming. Before, the category page was a set of charts. Now it is those five answers in order, each opening with a finding.

**Logic.**
- **Who sells:** groups count as one seller, so GT ჯგუფი and თეგეტა ჯგუფი appear as single rows. Each seller has these figures:
  - tenders in its own types;
  - tenders it entered;
  - won of entered, as "92 / 186 (49%)";
  - money won and its share;
  - share without its biggest contract;
  - median offer against the maximum price;
  - discount (1 − sum of offers ÷ sum of maximum prices);
  - wins at 99% or more of the maximum.
- Figures built from fewer than 5 offers show "—". Offers whose maximum price is per unit (ratio over 105% or under 20%) are left out of the price figures. The auction cut isn't in the export, so it isn't shown.
- **GT's record:** lost tenders and to whom, the median price gap to the winner, how many losses were within 3%, and disqualifications with the reason from the protocol. Vehicles 2024–26: GT lost 60 tenders where it bid. Its offer was a median 4.5% above the winner, and 25 / 60 (42%) were within 3%.
- **Who buys:** contract money, average bidders, discount per buyer, and GT won / bid. A tag marks buyers that bought in 2025–26 where GT hasn't won yet (138 for vehicles), with the full list folded underneath.
- **Without a GT bid:** narrowed to types GT has bid in before. Single bidder is compared with competition. Vehicles: 311 / 577 had one bidder. The price fell 12.3% below the maximum with one bidder and 21.4% with competition (checked in Python: 276 and 246 tenders).
- **What is coming:** open tenders, market research with no tender after it (2025–26), and tenders from the last 30 days. Each purchase is counted once, at its furthest step.
- **Market size:** state contracts sit beside first registrations of the same vehicle families and imports of the matching business line, without adding them.
- **Period switch** (all years / 2024 / 2025 / 2026) rewrites every finding and is kept in the address. Section chips jump to each answer.

**Functionality.**
- **Head to head:** with two companies picked, the page shows every shared tender with both lowest offers, the gap and the winner. GT vs Tegeta: Tegeta was cheaper in 32 / 55 meetings where both prices are known. GT won 20 and Tegeta 27. (This is the Detective's "against GT" table.)
- **Brand pages:** model families now show offers, wins, number of sellers and the winning price (min · median · max). A GT mark appears where GT offered the model. Prices are whole offers, because quantities are not in the export, and the page says so.
- **Results page:** a finding gives the median price gap across all lost tenders and how many were within 3%.

**Design.** Wide tables fold on a phone: secondary columns hide, headers wrap and padding shrinks. The brand models table fits a 390 px screen. The big seller table still scrolls sideways on a phone, as the Philosopher's rule allows ("glance on a phone, study at a desk"): its finding sentence carries the answer.

**Role walk-throughs (rolesB.js, 13 checks at 1366 and 390, all pass):**
- CEO: one page gives all five answers, and the market finding names GT's share with its amounts.
- Tender specialist: the year switch rewrites the findings and stays in the address, section links land, single bidder is compared, and the GT record shows the gap.
- Top management: GT vs Tegeta says who was cheaper, with counts.
- Brand manager: the models table carries the GT mark and fits the phone.

Other checks: interact 28/28 at both widths, jsdom passes, and axe shows 0 issues on the category, brand, head-to-head and results pages.

Cut, and why:
- The old category charts "who wins" (it counted GT companies separately) and "brands in this category": the first is replaced by the seller table, and the second lives on brand pages.
- "Chance of winning" was already renamed in cycle A.

## Agent cycle C: daily use (Dec 20)

**Philosophy (Dreamer, Brain decisions 82 and 83).** The site is meant to be opened every day beside the morning mail. The Dreamer's finish test: a sales colleague finds a live or coming purchase in their own scope within 2 minutes. There is no CRM; whatever is personal stays on the person's own device.

**Functionality.**
- **ჩემი მიმართულება (my line):** home asks "რომელ მიმართულებაზე მუშაობ?" and offers 7 lines:
  - cars;
  - trucks, buses and special vehicles;
  - waste, municipal and fire;
  - farm machinery;
  - construction machinery;
  - parts;
  - marine.
- One tap opens a panel with that line's open tenders, its market research with no tender yet, how many tenders are new since the last visit, GT's record there this year, and the matching registrations and imports. A link opens the library filtered to the line, with a chip to remove the filter.
- The choice is stored on the device only. Finish test: one tap, 7 rows, under 0.1 s.
- Lines map to tender categories and vehicle types. Where the type is unknown, English title words decide, so passenger cars are kept apart from trucks.
- **New since your last visit:** a pale blue dot marks tenders announced after the last day you opened the site. This shows in every tender list, the library table and phone cards, and as a library filter.
- **დღის მიმოხილვა (morning page):** shows what the 10:00 e-mail would bring:
  - deadlines in 7 days, or the next ones when the week is empty;
  - new tenders since the last visit;
  - GT's latest results;
  - news for GT;
  - the market figure.
- The morning page follows "my line" unless you ask for everything. "ტექსტად კოპირება" puts a plain-text version, ready to paste into an e-mail, on the clipboard (or downloads it), and the page also prints.
- **One search** now also finds buyers, Detective profiles, import lines and headings, site pages and category pages, beside tenders, companies, brands and news.
- **პრეზენტაციის რეჟიმი** (footer): hides the marks on single rows and numbers, keeps one per block, and makes key numbers larger. It is remembered on the device.
- **A print button on every tender card** prints one page for a meeting. Print hides switches, links and the personal panel.

**Design.** The "my line" chips use the same pill as the site's other chips. A chosen chip turns teal. On a phone the choices fold behind "შეცვლა", and the report's table of contents gets larger tap targets.

**Logic.**
- Registrations of municipal and fire types are too few in the police dictionary to compare, so the panel shows the count with that reason instead of "-80%".
- Vehicle market research is counted for the cars and trucks lines only, because its type isn't known.

**Role walk-throughs (rolesC.js, 12 checks at 1366 and 390, all pass):**
- Sales colleague: one tap shows live and coming purchases, the line is remembered, and the library filters to it.
- CEO: the morning page has its five parts, a Georgian date and follows the line.
- Top management: presentation mode keeps 5 block marks and hides all row marks, and it is remembered.
- Tender specialist: the library shows only tenders new since the last visit (13 dots), and the tender card prints.
- Brand manager: one search for "iveco" finds 30 tenders, 2 brands, 3 profiles and an import heading, and "ტრაქტორ" offers the category page.

Other checks: rolesA and rolesB are re-run and pass, interact passes 28/28 at both widths, jsdom passes, and axe shows 0 issues on home, the morning page, tenders, the report, a profile and the vehicle market.

Cut, and why: nothing was cut. The tender hub's category heading now says each category has five answers, so the chips say where they lead.

## What the three agent cycles took from each agent

- Philosopher: a source and mark under each block, marks as shapes, a finding before each chart, chart-to-table switches, presentation mode, the print card, and "glance on a phone, study at a desk".
- Economist: shares shown with their counts, no percent under 10 cases, the five answers per category with the six seller figures, single-bidder discount, GT's price gap, and "without a GT bid" wording.
- Presenter: the state + private = whole market equation on home, one number per tile with its source.
- Registrar: the quarter chart with the derived 2025 Q4 and the excise tag, the live fleet as a range, and the notes on the 2021 and 2022 anomalies.
- Dreamer: the "what we cannot know" page, "my line" and its finish test.
- Detective: both reports in two languages, and the head-to-head table tender by tender.
- Reporter: news keeps headline, then why it matters, then the source, marked as our reading.
- Brain, Librarian and Surveyor: the limits page (2025 Q4, regions, waste-container ceiling, oil in the diesel code, imports never added to registrations), the morning page and the personal device-only choices (no CRM).
- Not built, and why:
  - Currency switch: the National Bank rates are not on the site yet.
  - A new visual style: the Philosopher's design grill is still open for Gio.
  - The live stage screen (decision 100): it needs live data that the static export doesn't carry.

## Georgian first (20 Dec 2026)

Gio's correction: a lot of important text was in English. Goal: Georgian by default, English one tap away.

- Tender titles: all 1,679 translated into Georgian (`title_ka`). The site shows Georgian; the tender page shows the English original under the title; hovering a title in lists shows the other language. Similarity and search use both languages.
- Disqualification reasons: all 187 English reasons translated (`dq_ka`); the original shows on hover.
- Detective: all 1,027 profile summaries and every company, group and brand profile text (6,200+ sections) in Georgian (`summary_ka`, `text_ka`). Repeating lines were translated by fixed rules, the rest by hand-checked batches.
- Header switch ქართ / EN (stored as `gta-lang`). EN shows the original English titles, reasons and profile texts; the interface itself stays Georgian.
- Leftover English labels fixed: company tree table (status, country, headers), data file names on Sources, offer brand/model notes, "private person", similar-tender reasons ("რატომ ჰგავს"), placeholders.
- Privacy: staff names removed from profile texts; private persons' and sole traders' names removed from offer brand fields.
- Left in English on purpose: company, brand and model names as the companies write them; web addresses; codes; news headlines in their source language.

## Café structure, Pirosmani shell (21 Dec 2026)

Gio's ask: rebuild the test site around the new front door and café from his design channel, with marked placeholders for every picture and video he is still making. Structure only; all data, numbers, Georgian-first texts and features kept.

- Front door (first visit in a browser session, at the root address): painted black canvas background (soft horizontal strokes, slight ochre, lighter centre, vignette), round lamp badge placeholder for the 5 s lighting-up video, glass pill GEO | ENG with შესვლა / Start. GEO/ENG sets the same language switch as the header.
- Start: building placeholder with the sign "ანალიტიკოსების კანცელარია", zoom-to-doorman placeholder, calm doorman placeholder with 4 liquid-glass code boxes. Wrong code: frown placeholder and the boxes shake. Right code: door-opening placeholder, then the café. The code is visual only; it is kept in the code as a hash, and the PINS list has a level field for CEO / manager / sales later. Deep links (a tender, a company) open straight away; footer "შესასვლელი თავიდან" replays the entry.
- Café (#/): café painting placeholder, nothing clickable inside, no numbers. Computer: one bottom row of 5 glass tabs with a thin cream outline. Phone: bottom bar with 5 icons and short names.
- Tabs: ტენდერები, ავტობაზარი, კომპანიები, იმპორტი, სიახლეები. Opening a tab from the café plays the blind rolling up; work areas sit on the black canvas with the existing teal glass panels; the lamp at top left returns to the café; tabs stay visible.
- Reports: no tab. Tender reports stay inside Tenders; the GT and Tegeta reports, Detective profiles and brands now sit in a panel at the top of Companies (their pages highlight the Companies tab). The old home gateway is kept at #/overview, linked from the footer, together with reports and brands links.
- Header: lamp, search, ★ my list, sound button placeholder (off by default, toggles only the icon), ქართ / EN.
- Front-door intro (21 Dec, Gio's ask): the screen starts black, six wide brush bands sweep in from alternating sides and paint the canvas, the warm centre glows up, the lamp badge fades in (about 2 s) and the GEO | ENG pill with შესვლა rises last (about 3 s). Any tap or key skips to the end; reduced-motion shows the end state. All in CSS, ready to be swapped for a Higgsfield video.

## Tenders tab rebuild and product map (21 Dec 2026)

Gio's two grill stages, built straight through on his "Execute".

- Tenders front: "ჩემი დღე" with four glass blocks (new in my line since the last visit, or the last 7 days on a first visit; deadlines in 7 days; ★ my list with tenders and watched research; open research signals). Each block opens the right square already filtered. Below: six squares in Gio's order.
- Similar tenders: number / words / "what we sell" input, cards or compare table, show opponents, 10 then more, likely winning price range behind a button, Excel and a one-page print. Each card has the rival dot and the GT fit dot.
- Library: saved views (my line, GT lost, GT didn't bid, this month, over 1M ₾, cancelled and re-run, plus own views in this browser), floating filter pill, command search, visible chips for every active filter with "remove all".
- Reports: four charts with chip filters, PNG and Excel each. Market research: no expected dates, only the year the research opened; watch star; watched research also on ★ my list. Database info: day sheet in Pirosmani colours.
- Product map: 1,679 tenders sorted by title into a 150-node tree (family, type, size) by Claude, 242 marked unsure. Carousel of the 15 categories with line icons; grey "…" for groups GT doesn't sell (names only); an amber card with the unsure count opens a review list for Gio and Andro (Excel too). Each node: summary by year, quarterly line, GT's products from GT's own offers (or a "coming soon" mark), rivals' products from offers, GT against its most frequent rival, buttons for CPV, tenders, buyers, winners and prices, GT win share, research, and tenders without a GT offer. Tender pages show their place in the tree and the GT fit dot; brand pages link to their place in the tree.

## Circle 1 (21 Dec 2026)

Assessment:
- Structure: the six squares and the map hang together, but tenders the portal misfiled into our categories (insurance, laboratory goods, food, roadworks: 148 of 1,679) still counted in market size and in similar-tender matches.
- Functionality: the tenders page took 4.5 s to open, because the research signals compared every buyer name with every tender each time.
- Design: on the phone the similar-tenders input panel, the library pill and the report charts were a little wider than the screen; the compare table stretched the page on the computer.
- Logic: "new since last visit" showed 0 on a first visit; library filters that live under "more" were invisible once set.

Data checks against the library: every tender placed in the tree; every node's count equals its own tenders plus its children's; GT's bid and win flags match GT's offers exactly (209 bids, 0 mismatches); no implausible sizes; category cards plus misfiled tenders equal the library count for every category; discount skips the 63 contracts above the estimate.

Walk-throughs: sales, tender specialist, management and data roles on computer (1366) and phone (390) across 18 pages; no script errors.

Fixed and upgraded:
- Research signals indexed once: tenders page 4,457 ms → 13 ms; product map first open 1,876 ms → 98 ms.
- Misfiled tenders are marked, left out of market size, top buyers, price pages and similar tenders, and explained with a banner on their page.
- First visit counts the last 7 days; visible chips for every active library filter; overflow fixed on phone and in the compare view.
- GT Motors' name was cut off in the portal export (trailing "~"); cleaned on display.

Before / after: 4 overflow warnings at 390 and 1 at 1366 → 0; tenders page 4.5 s → instant.

## Circle 2 (21 Dec 2026)

Assessment:
- Structure: the tender page, the page people open most, had no ? help on any block, and the company names in its offers table had no tip.
- Functionality: similar tenders matched on the old rough product type; the new product tree and sizes were not used yet.
- Design: the "quiet face" rule (terms, names and numbers explain themselves) held on the squares but not on the tender page, the database figures or the product summary.
- Logic: a company's tip stayed locked after moving away (by design, as Gio asked: it closes on a tap elsewhere or Escape).

Data checks: similar-tender results for an aerial platform, a sewer truck, "10 მ³ ნაგავმზიდი" and "1100 ლ კონტეინერი" all return the same product node first (20 of 20 top cards), with sizes close to the query; GT's products in each node come only from GT's own offers.

Walk-throughs: same four roles, computer and phone, Georgian and the EN switch; no script errors, no overflow.

Fixed and upgraded:
- Tender page: ? on every block; tips on estimate, contract, bidders, category (with its CPV code), discount shown next to the contract; company tips (bids, wins, money, source) on the winner and on every bidder; rival dot next to each rival.
- Database figures and the product summary now say where each number comes from.
- Similar tenders use the product tree first: same product scores highest, a related product (same parent) next, with the size from the tree; free text finds its product node from the best word matches. The reason line names the product, for example "იგივე პროდუქტი: პლასტმასის ბორბლიანი კონტეინერი · დიდი (660–1100 ლ)".

Before / after: tender page with 0 help marks and 1 tip → 6 help marks and 9 tips; similar tenders now say which product they match.

## Circle 3 (21 Dec 2026)

Assessment:
- Structure: the other four tabs (vehicle market, companies, imports, news), reports, brands, company and buyer pages, search, sources, limits and the old tender views all still open from the new shell; nothing orphaned.
- Functionality: every page opens in under 0.1 s except "new and upcoming" (0.3 s) and the full pipeline (0.1 s).
- Design: screen-reader checks on the new pages found product cards, size chips and the GT dots announced wrongly, and the saved-view row marked as tabs while it holds a save button.
- Logic: no GT Zoho or Orisi numbers anywhere (they appear only in the line that says they are left out); the product file holds only tender numbers and tree positions; the PIN is still only a hash.

Data checks: product tree, library and category cards reconcile (circle 1 checks re-run); GT's 209 bids and their wins match offers; similar-tender top cards stay on the same product.

Walk-throughs: sales, tender specialist, management, data roles; entry and café flow; computer and phone; Georgian and EN.

Fixed: accessibility on the product carousel, size chips (now marked as the current one), GT fit dots, rival dots and "new" dots (announced as images with their meaning), saved views (pressed buttons instead of tabs). Accessibility check on the 11 tender pages: 4 rules broken on 14 kinds of element → 0.

## Review mode (21 Dec 2026)

Gio's ask, for the line-by-line session with Andro: mark and comment on the site with the mouse.
- Pen button at the bottom right, or the C key, turns review mode on and off; Esc closes a note, then the list, then review mode. While it's on, links and buttons don't fire, so any spot can be marked.
- Click a spot: a numbered pin with a note box. Drag a box: an area tagged დატოვე / შეცვალე / ამოიღე, with a note. Right-click (long press on the phone): 👍 ❌ ? or a note, without typing.
- Notes list: every note on every page, grouped by page with its section, a click jumps to the page and opens the note, each can be marked done; "who is writing" field.
- ყველას კოპირება collects every note with page and section as text to paste into chat; Excel (CSV) download too.
- Pins are attached to the element under them (a path in the page plus a position inside it), so they stay in place when scrolling, resizing or on the phone layout.
- Notes are kept in this browser only (for now); a separate file, review.js, so nothing else on the site changed.

## Scrolling and the stage sheet (21 Dec 2026)

Gio: the scrollbars looked and worked badly, and the database square should be the stage sheet from the Monday prep.
- Scrolling, site-wide: thin dark GT-teal scrollbars that widen on hover (no white tracks, Firefox too); tables no longer scroll inside their own box: the page scrolls and a copy of the header follows at the top; date and tender number (first column on other tables) stay on the left when a table scrolls sideways, which fixes the cut-off date; soft fades on the side where more is hidden; Shift + wheel and mouse drag scroll sideways; a back-to-top button on long pages.
- Library: tighter columns and a "სვეტები" button to hide or show columns (category hidden by default, choice kept in this browser).
- Database info: the stage sheet is the main view: 15 categories (▸ opens their types) × 2024 Q1 to 2026 Q4, yearly and grand totals, each cell the tender count coloured teal (all read in full), ochre (some only partly), red (some not read yet), a white dot for tenders added on 19 Dec. Tapping a cell shows the split with links to those tenders in the library. The day-by-day calendar stays as a second view.
- Review mode: its bar now sits above the tabs instead of over the content, and it no longer shows when review mode is off.

## Gio's 18 review notes + notebook export 2 + plain look (21 Dec 2026, ~22:00 UTC)
- Total War windows site-wide: hover tip sticks, "უფრო ღრმად ↗" opens a draggable, resizable, stackable window; counts open tender lines in a window with extend one / extend all; Esc closes the top one. ? help on every block and many column heads.
- Similar tenders: two sides (roll-up search + my tender card / list with announce, deadline, status, winner, expandable rows), compare up to 5, stricter matching (same product family).
- Product map: brand carousels opening into models (model = tender window); consolidated tenders placed in several nodes as references; NAT240000635 moved to fire water tenders 4 m³; GT catalogue (124 products, 29 brands, each marked confirmed / proposed / weak).
- Database: unread and partly-read counts inside coloured cells; day-by-day view removed; new "all categories 2017–2026" sheet (92,668 tenders, 228 categories) with the 2024/2025 coverage warning.
- Tender texts: "what was asked" (items, terms, other terms, buyer's own text with cut marks) and complaints, loaded per tender only when its page or window opens.
- Research: real publish and end dates, titles per signal. Imports: months and partner countries per heading; 8716 fixed (was counted twice).
- My day removed; library "extend all" visible; companies tab as squares; news rebuilt as cards with why it matters to GT.
- Plain look: Pirosmani art switched off (PLAIN flag in app.js), dark black-grey, GT Group logo entry with GEO/ENG + Start, plain PIN box, plain start page with the 5 areas.

## Deep circle 1 (21 Dec 2026, ~22:30 UTC)
Assessed against the Total War way (quiet face, sticky tips, deeper windows, ? everywhere) and acted out four scenes: sales before a bid (search → similar → product map → tender page), tender specialist checking rivals (companies → board → company → h2h → brands), management before Monday (overview → reports → database all years → vehicles → imports → news → research), phone (same paths at 390 px).
Found and changed:
- Tender readings were in English on a Georgian-first site → 5,600 lines (summaries, terms, other terms, item kinds and specs, complaint notes) machine-translated to Georgian by checked batches (every id present, every number kept); marked "მანქანური თარგმანი", EN switch shows the original.
- Discount was inflated on 447 vehicle+service tenders (estimate covers vehicle + service, contract often vehicle only; e.g. NAT240000182 showed 26.8%, real 1.4%) → discount now uses the winner's full offer (vehicle + service) from 6,180 price lines; where the two can't be matched (111 tenders) no discount is shown, with a note on the tender page.
- Tender page: new "ფასები ხაზებად" panel (each bidder's brand, model, qty, unit price, service, ownership price, total). Windows show the winner's per-vehicle price.
- Similar: when fewer than 5 close matches, a "less similar: same family, other type" group follows, clearly marked.
- Catalogue product types in Georgian. Window front-class renamed (it clashed with the header style and squeezed window headers).
- Phone: my-tender card on Similar folds so the list is in view.
- Private persons: price lines carry "private person" only (no names, no codes); company codes dropped from site files.

## Painted entrance + deep circle 2 (21 Dec 2026, ~23:00 UTC)
Entrance (Gio, design channel: "when everything is ready we will put all of it on site"):
- The painted speakeasy entrance from the design package is now the way in: lamp logo + GEO/ENG + Start, the building, zoom to the door, the hatch and PIN, the bar with 40 guests and their cards, five tabs that roll the painting up over the real work area.
- Changes against the package: the site's own PIN check (salted hash, never the package's test PIN; the test PIN line is gone), review notes button/panel and marks removed, GEO/ENG is the site's own language setting both ways, the tabs open #/tenders, #/vehicles, #/companies, #/imports, #/news and the painting rolls up over them, a "ბარი" button in the header lowers the painting again (shown once the PIN has been passed in this session).
- Deep links and returns in the same session skip the entrance; its files load only when it is shown; pictures and videos load scene by scene (house during the logo, door during the house, bar during the door), so the site's data starts first (checked: data finished in about 0.35 s locally with the entrance up).
- Media stays hot-linked on the design storage (Higgsfield), as in the package. Switch: ENTRANCE = false in app.js brings back the plain GT logo entry; PLAIN stays on for the work areas.
Circle 2 (scenes again, now starting at the entrance, 1366 and 390 px):
- 2017–2023 history page (#/tenders/history), buyer and company 2017–2023 panels, buyer legal form and city, brand models by registrations, tender page USD/EUR at the announce date and contract lines with amendments, research items inside each signal. All 2017–2023 figures marked as portal facts not read by us and kept out of 2024–2026 totals.
- Database "all categories": English category names hidden in Georgian mode (shown in ENG).
- Checked: no personal names or contacts in the new files (plates and VINs in contract amendments redacted).

## Gio's 9 review notes + glass entrance (22 Dec 2026)
- Entrance: Pirosmani building, door and bar switched off (ENTRANCE = 'glass'; 'painted' and 'plain' still in the code). The hand-painted black canvas fades in, then the GT logo, then a liquid glass card with GEO/ENG and the 4-digit PIN (same PIN, hash check).
- 1 What the tender asked for: shown open at the top of every tender card (similar page, windows, opened rows): summary, items with quantity and key specs, main terms; full text and complaints one click away.
- 2 Catalogues: "ტენდერების კატალოგი" (models seen in tender offers, GT and rivals) and "ვებ-კატალოგი" (brand catalogues and sites, each row with its source) are separate blocks in the product panel.
- 3 Companies: two tabs, tender reports (who wins, company list, buyers, head to head, 2017–2023) and other data reports (GT and Tegeta profiles, all Detective profiles, brands).
- 4 Profiles redone: hero, key figures carousel, company tree (owner chain, lanes by status, share rings, click for the company's part of the report), finance infographics (paired bars per statement, revenue split by company), brands carousel, state sales timeline, disputes, key facts, open questions, sources, full text. Same design for GT, Tegeta and all 1,027 Detective profiles.
- 5 Every data sheet: click a column head to sort, funnel button to filter (text contains or min–max), active filters shown as chips with a row count. Buyers list now shows all 356.
- 6 "უფრო ღრმად" removed where it only opened the same text; kept as "კომპანიის ფანჯარა" where it opens a company window.
- 7–8 The "data is fresh" line and the footer text are gone; their links, the data dates and the marks legend are in a ? menu in the header.
- 9 New tenders square "შესყიდვების განახლებები": new tenders and market research on the product tree with icons and counts (7/30/90 days/year), updates (announced, deadline, contract signed, with current status), favourites (★ list with status updates, documents and a comment kept in the browser). Data stops at 19 Dec; the page says so.

## Web catalogue from the web + finance fix (22 Dec 2026, ~11:15 UTC)
- Web catalogue (data/web_catalogue.json, 187 rows, read 22 Dec 2026 from makers' and official dealers' sites): GT brands without a notebook catalogue (BMW, MINI, Jaguar, Land Rover, Suzuki, BMW Motorrad, BYD, Shacman, JMC, Astra, CRRC buses, New Holland Agriculture and Construction, Case CE, Manitou, Sumitomo, Sunward, Lonking, Corbins, Spedo, Agriway, Prinoth, Donaldson) plus winter-equipment models (Iveco, New Holland) and rival models where rivals bid (Aebi Schmidt, Pronar, Karba, MAN, JCB, Hidromek, Caterpillar, Foton, Sinotruk, BMC, Çınar, Otokar). Each row: model, type, size, up to 3 specs in Georgian, source link and mark (maker's site / dealer or other / weak). Brands with nothing usable are listed on the page with the reason (Castrol, Aral, Vatoil, AdBlue: no lubricant node; Sraml, Speidel, Willmes, Perdomini IOC: winery equipment; Dongfeng: no model list; Astra: no winter version). A Shacman snow-truck row from a Chinese vehicle database was left out.
- Profiles: non-money rows (employees) shown as numbers, not lari (Europroduct 790 people).

## Dec 22: Gio's 23 review notes (round 3)
- Updates first tab; today / 3-day windows; red data date from manifest; research cards with start/deadline; status vs comment switches; list windows sized to content with estimate sums; windows grow from centre, nested step outward.
- Products: two sections, horizontal tree left, info panel right; dealers per brand; plain labels on panel numbers. Research grouped by category and product.
- Reports: layered filters, chart builder, CSV/JSON/PNG exports. Database: whole data 2017–2026 first, plain-words read shares, cleaner sheet, CPV/product carousel.
- Vehicles: police data only, map first with filters and 5 chart styles, "?" per type. Companies: buyers + competitors tab, profiles tab, all-companies tab.
- Imports reworked (customs only); news reworked (news only).

## Dec 22: mismatch page + brand pages by source (Gio: "Execute")
- New #/tenders/xcheck: state vs market cross-check (128 rows, 4 kinds), each row with its sources; linked from database and reports pages.
- Brand pages (#/brand/X): three tabs, tenders / registrations (police.ge) / other sources (Detective profile, imports), each with a source line.

## Dec 22: bug sweep before Gio's next review (round 3c)
- Wins counted from each offer's own status. The old fallback "company name = tender winner" matched every "private person" bidder, so the products page showed TOYOTA 64 wins instead of 44 (also hit the tender page's winner label, the dealer tables and the compare window).
- Brand pages: registrations tab no longer carries tender numbers; import group chosen from what the brand sold (product tree), left out with a reason where no tracked group fits (TOYOTA: passenger cars).
- Column charts measured from zero against the plot area only (brand year charts, police years, vehicle stacks, news days); reports chart gets headroom so the top label isn't cut.
- Comparison page: plain type names beside codes; 17 of 32 import-vs-registration rows set aside where customs codes cover more than the vehicle types.
- Similar tenders and library rows: status, winner and GT columns wrap instead of cutting.
- List windows close when the page changes.
- Downloads checked against the screen; tender CSVs now carry the Georgian title, import CSVs Georgian headers and country names.

## Dec 22: second bug round + Import Export Geostat (round 3d, PC only)
- Comparison page: 870410 (off-highway dumpers) set aside against CON-12 concrete pump; 37 state-bought rows set aside where the type is not in police.ge at all (boats, mowers, refuse trucks ...); 57 set aside in all, note and button at the top, count on each card.
- Updates page category totals leave out misfiled tenders, so they match the products page (214 / 44 / 6).
- GT took part + tender stopped or failed now reads "GT მონაწილეობდა, ტენდერი შეწყდა / ჩაიშალა".
- Brands: placeholders, countries and individual entrepreneurs' names dropped; clear duplicates merged (KIA/კია, TOYOTA/ტოიოტა, MAN TRUCK & BUS, NEW HOLLAND variants, ISUZU ...); Georgian names no longer turned to capitals; model "CAMRY;" merged. Personal names also removed from offers.json and offer_lines.json.
- Brand year chart legend gets the offers colour; cut texts end with … and keep the full text on hover; tender page: type from the product tree when untyped, dates as dd.mm.yyyy, "2023 ან უფრო ახალი", "რას ყიდულობენ"; companies header double arrow; imports note on unit counts.
- Imports tab renamed "იმპორტი და ექსპორტი · საქსტატი" / "Import Export Geostat"; exports "not yet" notice under the title. Address stays #/imports.
- Tender rows at ≤900 px become small cards (phone check postponed by Gio).

## Round 3d-2 (Dec 22): two brand-page fixes found in the live check
- GT price range on a brand page now uses only GT's own offers (TOYOTA showed a range under "0 GT offers").
- "Where it lost and to whom" marks the brand itself as "same brand, other seller".

## Round 3e (Dec 22): six leftovers from the coordinator's live check (PC only)
- Database page: top notice says the numbers are what our sheet holds, not every portal tender; 2017-2024 have 35-39 categories, 2025-2026 all (~220), so years before and after 2025 can't be compared; our 15 categories collected every year. Same wording fixed in the help texts and year window.
- Brands: Georgian legal entities (შპს/სს) and foreign trading houses (DIŞ TİCARET, import-export) are no longer brands; the make is taken from the model when known (Caucasus Motors -> MITSUBISHI 85). Long legal tails cut. ÇUKUROVA/CUKUROVA merged, more duplicate spellings merged. One more individual entrepreneur's name removed from the data.
- Geostat page shows the real table dates (25.11 and 07.12.2026).
- Brand pages: "?" on the four KPI cards and on the registrations panel; product-map link goes to the brand's main group (TOYOTA -> passenger cars), not private sellers' used cars.
- GT result wording: "GT-მა შეთავაზება შეიტანა, შედეგი ჯერ არ არის" when bidding closed or under evaluation.

## Round 3f (Dec 22): collected-but-unread tenders shown in the database sheet, information only
- Gio 13:44: "add them to sheet as info only please fast". Yearly totals from the notebook's count of saved pages: +216,332 (2017 28,906 ... 2024 25,424; 2025 0; 2026 62), ~309,000 in all.
- Shown grey and separate: banner, a facts line with "?", "+N info" beside each year, a "+ collected, not read" row under the sheet total. Not in read %, market sizes, wins or charts.
- Wording: the sheet has two parts; 35-39 categories refers to the reading sheet only; 2026 incomplete (~3,800 since late Nov outside GT categories not collected).
- Ready for data/read_sheet_added.json (same format as read_all.json: cats + rows [ci,y,q,t,w,p,n]); until then a placeholder file. With the file, each category row gets "+N" marks and new codes appear as info-only rows.

## Round 3g (Dec 22 ~13:55): real yearly totals on the database page
- Notebook pushed data/read_sheet_added.json (babb6dc): 216,332 by category and quarter, yearly totals match exactly.
- Gio: "all years put real numbers". Year strip: one bold full total per year (2017 33,933 ... 2026 27,801), bar = reading-sheet parts + hatched information-only part, % read of the full total; split in hover and "?". Legend added.
- Headline: 309,000 collected, then read in full / partly / not read as % of 309,000. Table footer: total collected, of which in reading sheet, of which information only.
- Still not in market sizes, wins or other pages. 2026 incomplete note stays.

## Round 4 · Dec 22 2026 · news tab
- News tab shows the news agent's 230 stories (data/news_items.json): topic, category and date filters, priority and check marks, why it matters for GT, type and buyer chips, source links; sponsored stories labelled and last. Older headline list folded below.
- index.html versions app.js and styles.css (?v=r4n) so browsers load new code.
