# Kotbari · Muzayyana Palace

## Construction ledger

- [Open the Construction tab](https://docs.google.com/spreadsheets/d/13F_n0bK_ltYwfzLpu1N1uOHCq4fcaGtzxyfskyTEP8Y/edit#gid=0). This is the only source for the reports and dashboard.
- Verified on 5 December 2026: BDT 6,686,912 across 358 entries, 19 categories, and 52 people or suppliers.
- Row 5 contains headers. Expenses start at row 6. H is date, I is person or supplier, J is description, K is amount, L is the running total formula, M is remarks, and N is expense category.
- English reports start in P3 for expenses by category and T3 for expenses by person or supplier. Both use live formulas and include an entry count.
- Contractor Shahin reconciled at BDT 1,033,200. Row 178 holds the BDT 12,000 labor payment on 7 May. Row 363 holds its separate BDT 500 labor bonus. Electric Anwar's nine matched payments total BDT 47,000.
- Faruk and Jamal received BDT 64,500 in guard wages and advances. The guard category totals BDT 126,000 including Rana. The four material purchases originally labeled Faruk Traders retain that label in a cell note. Shafif Traders remains separate from Sharif Traders pending confirmation. Billal is a separate person from Babu. No payment split was inferred from the Babu ledger entries.

## Five largest expense categories

| Category | BDT |
| --- | ---: |
| Rebar & Steel | 1,885,148 |
| Sand, Stone & Brick Chips | 1,378,823 |
| Construction Labor & Contractors | 994,200 |
| Cement | 770,700 |
| Bricks | 546,450 |

The five-floor plan, roof slabs through the third floor, and second-floor work in progress are user-supplied project details. An estimate for the remaining work needs floor-level quantities, work still due, and current rates.

[Existing Apps Script web app](https://script.google.com/macros/s/AKfycbxDJwLASN0kJQatuXl6N_v2Rxf2WDjQbCWiHKXdo5pIKcEHqtOezSXZOWyl5FOOuVDg/exec)

## Cloudflare production and deployment

- [Muzayyana Palace on Cloudflare Pages](https://muzayyana.pages.dev/) is connected to mi-chayan/Kotbari-Building, branch main. Cloudflare creates the site from the repository's dist build output. The correctly spelled hostname served the previous dashboard successfully.
- Update the website by publishing index.html, Dashboard.html, manifest.webmanifest, sw.js, icon-192.png, and icon-512.png in the GitHub repository root. Do not publish Code.gs or this memory file. Pages builds from main.
- In the existing Apps Script project, replace Code.gs and update the existing web app deployment to a new version. Use the existing /exec URL. Configure the web app to execute as the user accessing it, and keep access limited to the intended Google accounts. The backend checks that the active Google account is the account running the script. The Google Sheet's own edit permissions govern writes.
- The allowed Cloudflare origin is built into Code.gs as https://muzayyana.pages.dev. The prior GitHub Pages origin still comes from the DASHBOARD_ORIGIN script property.

## Expense entry, history, and PWA

- Read and write the Construction tab. The app edits H:K and M:N. L remains the existing running-total formula. P:V summary tables stay in place.
- New entries capture date, person/supplier, description, amount in BDT, expense category, and optional remarks. The payee and category searches read the ledger and show newly saved values. The same form edits an individual transaction.
- On a save, the date cell note preserves existing note text and records an app transaction ID, last request ID, editor identifier, and payee type. This supports safe retries and detects edits made to a row since the form opened. Existing transactions without editor metadata show under No recorded editor.
- The transaction popup has independent month, specific date, and editor filters with pagination. Mobile chart headings stick while their sections scroll; the Muzayyana Palace header remains at the top.
- The standalone installation includes maskable 192px and 512px icons. The service worker caches static site assets only. Ledger reading and writing require connectivity and Google authorization.
- Tested using simulated Google Sheets and browser sessions. The new files are ready locally; the user will publish the frontend and update Apps Script. No live expense was created or changed during development.

## Loading indicator and authorization

- Apps Script execution logs showed Version 3 failed in Session.getEffectiveUser because userinfo.email was missing. In Apps Script Project Settings, show the manifest, then use the oauthScopes from the supplied appsscript.json. Keep the existing deploy URL and select a new version. The signed-in user must grant Google access once if prompted. Use Execute as: User accessing the web app.
- The dashboard shows Loading… while an authorized refresh runs and a small Up to date check once it succeeds. Temporary failures can show the last saved view. An explicit authorization failure hides the ledger and clears the browser snapshot.
- The latest successful ledger is cached for up to 30 minutes in the authenticated Apps Script user cache and in the current browser session. The static service worker caches only the public app shell. Writes remain disabled until a fresh authorized response succeeds.
- Publish Dashboard.html and sw.js to GitHub. Place Code.gs and appsscript.json in Apps Script only. Tests simulated authorization, cached startup, and a fresh replacement; the modified deployment has not been published.

## Monthly chart interaction

Expenses by month appears first and is the only interactive chart. Selecting a month keeps all monthly bars visible and limits the three subsequent charts to that month. Selecting the active bar again clears it. More filters still applies independently, and the transaction popup retains its own filters. Monthly bar labels use K for thousands and L for lakhs. Publish Dashboard.html and sw.js together for this change.

## 6 Dec 2026
- Added Delete button beside Edit (confirm prompt, optimistic removal). Code.gs deleteExpense_ deployed as Apps Script Version 9. Upload Dashboard.html and sw.js (cache v7) to GitHub.

## 8 Dec 2026
- Cache moved from sessionStorage (30 min) to localStorage (30 days) so the app opens instantly with last data and refreshes in background. Animated header (palace mark, letter reveal, gold underline). sw.js cache v8. Upload Dashboard.html and sw.js.

## 15 Dec 2026
- Sheet fix: L5 running total changed from SUMIF(ROW()<=ROW()) over 9,109 rows (about 83M comparisons per edit) to SCAN. Same totals (BDT 6,716,912). This was the main sheet-side delay.
- Apps Script Version 11 deployed on the same /exec URL. One iframe now serves many calls. Writes with lite:true return only the changed row (no full ledger re-read). Older app versions still get the full ledger.
- Dashboard rebuilt in blue: 2.3s splash (icon, letter-by-letter Muzayyana Palace, gold line), glass header with sync pill, hero total card, ranked categories and people.
- Individual panel: own hero with total, filtered total, entries, average, last payment, built-in search, month chart, grouped list. Add for this button prefills the person (and their last category) or the category. Header search button removed.
- Background write queue saved in browser storage. Add, edit and delete show instantly and sync in order, retry on network loss, survive reload.
- GitHub push still pending: Chrome is signed in as enkorebd-commits, which cannot push to mi-chayan/Kotbari-Building. Upload Dashboard.html, sw.js (cache v10), manifest.webmanifest, index.html.

## 15 Dec 2026 (update 2)
- Search box added above Categories and People & Suppliers lists (rank numbers stay true while filtered).
- Every transaction card now shows full details: weekday date, when, payee, type, category, amount, entry number, share of total, running total, sheet row, added by, description, remarks.
- sw.js cache bumped to v11. Upload Dashboard.html and sw.js to GitHub.
- index.html is now an invisible instant redirect (removed the extra first page flash). Upload index.html too.
- Splash rebuilt as one flow: flat #0b1a4a like the Android launch splash, icon holds centered, glides up, name rises letter by letter, then the app fades in (about 3 s).
- Splash v3: no icon (Android already shows it). Gold line draws with a glow dot, "Muzayyana Palace" rises letter by letter, second line, Construction Ledger, fade to app (about 2.7 s).
- Round 3: green sync dot hidden when synced; home page background soft blue; person cards back to simple (description, category, remarks); panel header compact with icon search, no average, month chips instead of big chart, stable header on month click; sw cache v12.
- Home scroll fix: removed the scroll box inside Categories and People lists. Lists show top 10 with a Show all button, search shows every match. sw cache v13.
- Round 4 redesign: app is now page based (no popups). Home = total, Categories and People tiles, monthly bar graph, two donut charts, quick read tiles. Pages: Categories list, People list, detail (month bar chart on top, simple cards with tiny sheet Row number), All transactions, Entry form. Back button works. Delete confirms inside the card. sw cache v14.
- Home: Transactions button moved into the tile row left of Categories and People; removed from the total card. sw cache v15.
- Detail page: month bar graph area now has its own soft blue shade, selected bar turns white. sw cache v16.
- Splash v4: no dot. Top and bottom gold lines draw out together while Muzayyana Palace rises between them, moving blue background lights and drifting grid, then Construction Ledger, then app. sw cache v17.

## 15 Dec 2026 Popup scroll lock
- Breakdown popup now locks the page behind it (body fixed, position restored on close). sw.js cache v21.
- Also logged: scroll shrink fix (scroll-linked dock, fixed layout height, cache v20).

## 15 Dec 2026 Smooth header (v22)
- Scroll-linked shrink was still janky on the phone: it changed padding, font-size and max-height every frame, which forced layout (audit at 4x CPU throttle: 56 layouts and 241 ms of layout per short scroll).
- Replaced with a collapsing header. The big card scrolls natively and changes only transform scale and opacity. A fixed slim bar (total plus 3 tiles) fades in by opacity and translate. Audit after: 0 layouts and 0 ms of layout during scroll. sw.js cache v22.

## 15 Dec 2026 Bug fix (v23)
- v22 slim bar used class "mini", same as the detail month graph (months mini). The rule hiding the slim bar on inner pages hid the month graph. Renamed slim bar class to hbar. Graph restored. sw.js cache v23.

## 15 Dec 2026 Sticky chips and month graph (v24)
- Detail page: category/person chips row and month bar graph moved inside the sticky header, so they stay fixed while the list scrolls. Shadow under the sticky block. sw.js cache v24. Full regression suite passed.

## 16 Dec 2026 Percent fix (v25)
- Legend rounded shares of 10% or more to whole numbers and under 10% to one decimal, so lists never added to 100% (People showed 99.5%). New shares() helper: one decimal everywhere, largest remainder method, always sums to exactly 100.0. Used in donut legends, list pages, breakdown popup. Top payee tile now 1 decimal. sw.js cache v25.
