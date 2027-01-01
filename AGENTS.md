# Champion Journal Clone — AI Handoff Guide (`AGENTS.md`)

100% client-side, frontend-only multi-page trading journal built with Vanilla HTML5, Native ES Modules (`type="module"`), Native Web Components (`customElements`), and Tailwind CSS (Play CDN) + CSS custom properties.

## 1. Local Dev Commands

Zero build step required for local development. From the repository root, run:

```bash
npm run dev
```

This serves `src/` over HTTP (required for ES modules) at `http://localhost:3000`. Python 3 is required by `scripts/dev-server.py`.

For the production bundle, run `npm ci && npm run build`; output is written to `dist/`. `npm run local-build` builds and serves that output on port 3000. GitHub Pages builds with Node.js 22 using `.github/workflows/static.yml`.

### Formatting

After editing files, run Prettier on every changed file using explicit paths (for example, `npx prettier --write src/app/components/example.js`). Do this before lint/build/test validation. Avoid `npm run pretty` for targeted changes because it formats the whole repository.

---

## 2. Folder Map & Architectural Rules

- `src/index.html`, `src/trade.html`, `src/position-manager.html`, `src/summary.html`, `src/feed.html` — Multi-page HTML entrypoints.
- `src/assets/styles/theme.css` — Light/dark Radix Sand & Gold CSS tokens (`--sand-*`, `--gold-*`, `--green-*`, `--red-*`, `--blue-*`, `--orange-*`) + dense grid styles (`.cj-grid`).
- `src/assets/styles/tailwind-config.js` — Maps CSS custom properties into Tailwind `gray-*`, `accent-*`, `green-*`, `red-*`, `blue-*`, `orange-*`.
- `src/app/core/` — Journal data, storage, and pure calculations (no DOM access).
- `src/app/data/market/` — Market API transport and endpoint-specific data services; UI code imports services, not the raw API client.
- `src/app/core/journal-migrations.js` — Database migrations, legacy-key lookup, and persistence input normalization.
- `src/app/core/ltp-quotes.js` — Pure dated LTP and override lookup and delta calculation helpers.
- `src/app/core/firebase.js` — Firebase SDK loading, Google auth, and explicit Realtime Database reads/writes.
- `src/app/core/journal-defaults.js` — Seed database and default visible-column sets.
- `src/app/components/` — Native Web Components (`<app-*>`) and focused view/format helpers. Components may own transient UI state; persistent journal data belongs in the store.
- `src/app/pages/` — Route and page controllers. `app.js` owns routing and applies the selected theme to the document; `shared-shell.js` wires shared page events.
- `src/app/utils/notifications.js` — Themed toast notifications shared by page controllers.

### Non-Negotiable Rules

1. **Zero Custom Backend**: `src/app/core/journal-engine.js` calculates trade metrics, P&L, R-multiples, open risk, and exposure using pure helpers from `src/app/core/ltp-quotes.js`; period summary aggregation runs in `src/app/core/summary-engine.js`.
2. **Single-JSON User Data**: Journal data persists as one JSON object in `localStorage` (`champion_journal_db_v12`). The latest 25 valid save snapshots are retained under `champion_journal_db_v12_backups`; the first `saveBackup()` call runs immediately and subsequent calls within one second are skipped. Legacy database keys are read through the migration module and written to the current v12 key after migration. The v9-to-v10 migration moves `theme` and `hiddenColumns` to browser-local settings, preserving an existing local settings entry. The v10-to-v11 migration carries forward browser-local settings and backups. The v11-to-v12 migration carries forward v11 backups, LTP cache, and local settings while pruning retired Position Manager column keys.
3. **Market Data Isolation**: `src/app/data/market/market-api.js` owns raw read-only market endpoint requests. Endpoint services (`symbol-search.js`, `stock-quotes.js`, and `futures-quotes.js`) handle their response parsing and normalization; `quote-service.js` coordinates quote refreshes, and `quote-cache.js` manages the dated LTP cache. Pages and components import endpoint or quote services, never the raw API client. API quotes are cached in localStorage under `champion_journal_db_v12_ltp_cache`, scoped to the current local calendar day, as per-symbol `cash` dated quotes and `futures` dated quotes keyed by expiry; the cache includes a local-time `updatedAt` whenever new quotes are saved. The v10-to-v11 migration wraps legacy flat API quotes as cash quotes; the old v10 cache key is retained. On CMP refresh, all cached quote data is retained for symbols with any open cash or futures trade; all data for symbols with no open trade is removed. Failed requests retain prior quotes for open symbols. LTP quotes are not cached in memory; symbol-search responses are cached in memory by exact trimmed query for the page lifetime. Pasted LTP snapshots and manual overrides remain symbol-keyed in each journal and are fallbacks for both cash and futures trades.
4. **Firebase Sync**: `src/app/core/firebase.js` owns Google authentication and Firebase Realtime Database access. When Firebase auth resolves to a signed-in user, the root JSON is fetched and imported through `importDatabase()`, which persists it with `saveJournalDB()`. Cloud writes come from the navbar Save action or a page-hidden/page-exit save, require an authenticated user plus Firebase write permission, and skip a database JSON identical to the last successful save when comparing all fields except `lastSavedAt`.
5. **File Size Target**: Keep every `.js` and `.html` file at or below 250 lines. Split larger files into focused modules without changing user-facing behavior.
6. **Database Migrations**: Put all database migrations and persistence compatibility normalization in `src/app/core/journal-migrations.js`, with a separate focused function for each migration or normalization. `migrateJournalDatabase()` only coordinates them. Keep ordinary loading and saving in `journal-storage.js`; remove retired functions when their source data is no longer supported.

---

## 3. Single-JSON User Data Schema (`src/app/core/journal-storage.js`)

```json
{
  "activeJournalId": "journal-user",
  "version": 12,
  "lastSavedAt": "12/18/2026, 5:30:00 PM",
  "settings": {
    "marketApiBaseUrl": "",
    "ltpImportBaseUrl": ""
  },
  "journals": [
    {
      "id": "journal-user",
      "name": "User",
      "trades": [
        {
          "id": "t-20",
          "sno": 20,
          "symbol": "INFY",
          "type": "Long",
          "timeframe": "Daily",
          "future": "Dec",
          "initialSl": 1815,
          "currentSl": 1835,
          "tags": ["Breakout"],
          "notes": [{ "id": "n-1", "date": "2026-12-07", "text": "..." }],
          "archived": false,
          "legs": [
            {
              "id": "l1",
              "side": "ENTRY",
              "date": "2026-12-07",
              "price": 1860,
              "qty": 603,
              "charges": 1697
            }
          ]
        }
      ],
      "tags": ["Breakout"],
      "adjustments": [
        {
          "id": "adj-1",
          "date": "2026-11-15",
          "label": "DP & AMC Charges",
          "amount": -450
        }
      ],
      "ltpOverrides": {
        "INFY": {
          "2026-12-21": 1260,
          "2026-12-22": 1268.5
        }
      },
      "ltpMap": {
        "ICICIBANK": {
          "2026-12-21": 1657.9,
          "2026-12-22": 1661.2
        }
      }
    }
  ]
}
```

### `journal-storage.js` Exports

- `loadJournalDB()` / `saveJournalDB(db)`
- `exportJournalJSON()` -> `string`
- `exportBackupsJSON()` -> formatted JSON array of all saved snapshots, or `null`
- `importJournalJSON(jsonString)` -> `JournalDatabase`
- `resetJournalDB()` -> `JournalDatabase`

---

## 4. Store, Market API & Engine Signatures

- **`src/app/core/store.js`**: `getState()`, `setState(updater)`, `subscribe(listener)`, `getActiveJournal(db)`, `setActiveJournal(journalId)`, `setTheme(theme)` and `setVisibleColumns(gridKey, cols)` (persist browser-local preferences separately from journal data), `addTrade(input)`, `updateTrade(id, patch)`, `deleteTrade(id)`, `addTradeLeg(tradeId, leg, clearFuture?)`, `deleteTradeLeg(tradeId, legId)`, `addTradeNote(tradeId, text)`, `setLtpOverride(symbol, price)`, `setLtpMap(ltpMap)`, `addAdjustment(adj)`, `deleteAdjustment(id)`, `importDatabase(jsonStr)`, `resetDatabase()`.
- **`src/app/data/market/market-api.js`**: Raw endpoint calls `fetchStockList(symbols)`, `fetchFuturesList(symbols)`, and `fetchSymbolSearch(query)`; `setMarketApiBaseUrl(url)` and `isMarketApiConfigured()`. Only data-layer services import this client.
- **`src/app/data/market/symbol-search.js`**: `searchSymbols(query, { signal })` -> normalized symbol/company matches; caches successful results and 404 no-result messages in memory by exact trimmed query for the page lifetime, and exposes only the API message for a 404 no-result response.
- **`src/app/data/market/stock-quotes.js`** and **`futures-quotes.js`**: `fetchStockQuotes(symbols)` and `fetchFuturesQuotes(symbols)` fetch and normalize their respective API responses.
- **`src/app/data/market/quote-service.js`**: `fetchLTPs(trades, { forceRefresh })` -> `Promise<{ ltpMap, failedSymbols, allFailed, timestamp? }>`; coordinates stock/futures requests, updates the quote cache, and retains cached quotes on request failures. Also exports `pruneMarketLtpCache(trades)` and `clearMarketCache()`.
- **`src/app/data/market/quote-cache.js`**: Persistent dated LTP quote-cache operations.
- **`src/app/data/market/ltp-import-parser.js`**: `parseLtpResponse(jsonString)` -> quote map keyed by plain symbol, with `{ ltp }`; response `close` becomes `ltp`.
- **`src/app/core/firebase.js`**: `fetchFirebaseJournal()`, `saveFirebaseJournal(database)`, `signInToFirebase()`, `signOutFromFirebase()`, `watchFirebaseAuth(listener)`. Reads the configured Realtime Database root; writes are explicit and require a signed-in user.
- **`src/app/core/journal-engine.js`** and **`summary-engine.js`**:
  - `computeTradeMetrics(trade, ltpMap, ltpOverrides, refDate, apiLtpMap)`; API CMP lookup selects cash or the futures contract matching the trade's expiry month, then falls back to symbol-keyed overrides and imported LTPs.
- CMP uses `resolveCmpQuote()` in `src/app/core/ltp-quotes.js` with priority: latest dated manual override → latest dated API quote (`apiLtpMap`) → latest dated imported quote (`ltpMap`) → average entry. Each symbol retains at most two dated override prices. Setting an override to `0` deletes all dated overrides for that symbol.
- The Positions **1Day Δ** column compares the latest consecutive working-day snapshots present across `ltpOverrides`, `apiLtpMap`, and `ltpMap`, using the market calendar in `src/app/utils/dates.js` and per-date priority `Override > API > LTP`. It includes entries and exits between those dates and excludes charges. A trade must have open quantity on the earlier price date; missing either working-day snapshot or no earlier open quantity displays `—`. The 1Day Changes KPI also includes trades closed within the snapshot interval.
- Clicking a numeric **1Day Δ** value opens a dialog with both dates, the selected prices, and whether each price came from an imported LTP, API LTP, or manual override.
- Clicking CMP shows its current value, source, and date in the edit prompt.
  - Change % is based on average entry and CMP: Long = `(CMP - avgEntry) / avgEntry * 100`; Short = `(avgEntry - CMP) / CMP * 100`. It does not use `prevClose`.
  - `filterTrades(trades, { search, quickFilter, tag, includeArchived })`
  - `sortTrades(trades, [{ column, dir }])`
  - `computePositionKPIs(trades, currentYear)`
  - `computeSummaryMatrix(trades, adjustments, granularity, periodTrades?)` (`Monthly` | `Quarterly` | `Yearly`)

### Current UI Behavior

- Trades and Positions have sortable columns. Trades uses the toolbar sort dropdown and defaults to Date descending; Positions sorts via clickable column headers (`Date` toggles `asc`/`desc`; other sortable columns cycle `asc` → `desc` → `Date asc`) and defaults to Date ascending for open, unarchived trades. The toolbar sort dropdown is hidden on Positions. The Summary page uses its period tabs instead.
- Trade Details has a red-stroke Delete button beside Archive. It asks for confirmation, then removes the trade from the active journal JSON and local storage. Firebase sync follows the existing navbar Save or page-exit behavior.
- Summary period columns are dynamic and sorted newest-first. They include periods containing active trade entry dates, any trade-leg dates, or standalone journal adjustment dates, and remain based on all non-archived trades when the quick filter changes. Trade counts and performance metrics are grouped by the trade's first entry date; `Total Profit (By Entry Date)` and `Total R Gained (Net ₹)` use that date, while `Total Profit (By Close Date)` and `Total R Gained (By Close Date)` include fully closed trades grouped by latest exit date.
- Positions lists only open trades, so its filter offers All Positions, Long Positions, and Short Positions; closed, winning, and losing trade filters remain available on Trades.
- Trades and Positions include a Segment column: `Future` when the trade has a futures expiry, otherwise `Cash`. Future trades also show a small `F` marker at the top-right of the symbol.
- Trades store `future` as a month abbreviation (`Jan`–`Dec`); Cash is stored as an empty string. New trades default to the current month. Equity in the Charges Calculator switches the expiry dropdown to Cash; Futures switches it to the current month. Users may change the dropdown manually. Editing selects Equity or Futures by whichever calculator result is closer to the first leg's saved charges.
- The trade modal searches existing journal symbols locally by default. Its in-field search button toggles API symbol search with a one-second debounce; existing suggestions remain visible while waiting, then “Searching…” appears when the new search starts. The active state is highlighted, and the next click returns to local search. API results and 404 no-result messages are cached in memory by exact trimmed query for the page lifetime. The mode resets to local search when the modal closes. For API no-result 404s, it displays only the response message.
- The trade detail header shows open quantity or Closed, and adds a BREAKEVEN badge for closed trades within ±0.15R. The Trades table shows breakeven R values in the neutral color.
- Feed derives events from existing trade legs without adding data to the journal JSON. The first entry is Trade Opened, later entries are Pyramid, and exits are Partial Exit or Close Trade based on remaining quantity. Its event filters toggle these four types, and View Details opens the existing trade detail modal.
- Positions uses a dedicated two-line `<app-position-table>` component (`#`, `Symbol`, `Date`, `Open Risk`, `Unr. RM`, `Exposure`, `Open Qty`, `Entry Price`, `Stop Loss`, `CMP`, `1Day Change`, `Net Profit`, `Tags`, `Recent Note`). `Symbol` shows `Type, Timeframe, Cash/Expiry` on line 2 and an inline warning icon after the symbol when breached (`Below SL` for Long when `cmp <= currentSl`; `Above SL` for Short when `cmp >= currentSl`). `Date` displays `dd/mm` with `days (tradingDays)`. `Entry Price` shows `1R (RPT)` on line 2 (`entry` and `1R` both click-to-copy). `Exposure` and `Open Risk` include share-of-total progress bars (Open Risk uses negative risks only; positive/0 shows `0%`). `1Day Change` shows colored clickable P&L delta above neutral raw `±priceDiff (±pct%)`. The `Date` cell is highlighted green when `tradingDays >= 5` and `openPct === 100`; `Open Risk` when `unrealisedR > 1` and `openRiskR < 0`; `Unr. RM` when `unrealisedR >= 4` and `openPct === 100`. `CMP` is highlighted gold (`--gold-7`) for the average-entry fallback and orange (`--orange-4`) for a manual override.
- In the Trades page, CSV export includes all `TRADE_GRID_COLUMNS`, even hidden columns, plus the pinned Symbol and Net Profit columns. Exported values use table-style number/date formatting and reflect the currently filtered rows.
- In the trade table, clicking 1R copies its displayed value. Clicking Current SL copies its displayed value; double-clicking Current SL opens the editor.
- Navbar page links are desktop navigation and a mobile-only left dropdown. The gear menu order is: journal selection, Firebase sign-in/sign-out, theme switching, **Import LTP**, and **DB-JSON / Backup**.
- The Positions toolbar includes a **↻ CMP** refresh button with a top-right status dot (green on API success, red on API error) and a label below it showing elapsed time since the cached quotes were updated (`HH:MM hours ago`), recalculated every minute. Manual CMP refresh forces the relevant stock and/or futures API request for each type of open trade and updates the localStorage cache. `trade.page.js` does not call `fetchLTPs()`.
- The navbar has a Firebase Save action before + Trade. Firebase sign-in and sign-out are in the gear menu. A full-screen loader remains visible until the initial Firebase auth state resolves and, for a signed-in user, until the remote journal is imported locally.
- The signed-in Firebase user loads the database JSON from Realtime Database `/`; this replaces the current local database. Navbar Save writes immediately when the database JSON changed. When the page becomes hidden or exits, the same save function writes only if the JSON changed since the last successful save; its success notification remains until dismissed. Firebase success/error/login status uses bottom-right notifications; these use theme green/red/orange colors, close after three seconds by default, and accept timeout `0` to remain until dismissed.
- An initially signed-out session shows a persistent **Login failed.** notification after auth resolves; sign-in failures use the same persistent notification. Signing out later does not show that login error.
- Download DB saves the current database JSON. Download backups saves all retained snapshots as a JSON array. Both filenames include the download date and time.
- The JSON/Backup dialog lists saved snapshots by `lastSavedAt`; selecting one fills the editor only. Import remains an explicit action. The dialog has no Copy or Paste buttons.
- Trade detail leg entry/exit charges use the Equity/Futures calculator. An EXIT cannot exceed the remaining open quantity.
- For a Long trade with a non-empty `future`, the leg selector defaults to **EXIT (Fut to Cash)**. This mode shows Sell Future and Buy Equity inputs, disables the ordinary leg inputs and segment radios, and leaves the date editable. Each quantity is limited to remaining open quantity, and Buy quantity must be less than Sell quantity. It calculates `qty = sellQty - buyQty`, `price = sellPrice + (buyQty / qty) * (sellPrice - buyPrice)`, and total charges as the sum of Sell Future and Buy Equity charges. Saving adds a normal `EXIT` leg and deletes the trade's `future` property.
- Trade Details also offers **ADJUSTMENT** for any Long/Short Cash/Futures trade. It shows paired Sell/Buy inputs with one Equity/Futures segment selection and optional description suggestions (Rollover, Intraday buy-sell, Dividend) while allowing free text. Gross P&L, total charges, and net P&L reuse the ordinary Qty, Price, and Charges inputs and remain manually editable; Sell/Buy values recalculate them, and direct edits keep `netPnl = grossPnl - charges`. Saving stores an `ADJUSTMENT` leg with its generated ID, date, optional description, `grossPnl`, and total `charges`; it does not change open quantity. Adjustment gross P&L and charges contribute to trade Net Profit and R, and adjustments appear as a distinct Feed event.
- Position Manager includes RPT and column settings show each column's description, falling back to its label when no separate description is defined. The Position Manager Compact checkbox starts unchecked each app load and temporarily hides the `compactPMTable` keys without saving the toggle.

### LTP Import Flow

The navbar LTP button builds a market quote URL from `settings.ltpImportBaseUrl` and the current page's open positions and opens it in a new tab (or warns when `settings.ltpImportBaseUrl` is unset). Paste that tab's JSON response into the LTP import dialog. The active journal stores up to two dated LTP values per symbol: the new value is saved under today's date and the most recent earlier value is retained. Symbols absent from the import are kept while their latest quote is today or yesterday, then removed when older. The saved map is consumed by Trades, Positions, and Summary. Without an external market API configured, `fetchLTPs()` uses deterministic mock quotes; these are placeholders, not live market prices.

---

## 5. `<app-*>` Web Component Registry

See `README.md` for the GitHub-facing project overview, local setup, production build, data privacy, and deployment instructions. This handoff guide records implementation details and current behavior.

| Tag                        | File                        | Attributes / Props                                                                                                                    | Custom Events                                                                                                                       |
| :------------------------- | :-------------------------- | :------------------------------------------------------------------------------------------------------------------------------------ | :---------------------------------------------------------------------------------------------------------------------------------- |
| `<app-navbar>`             | `app-navbar.js`             | Attrs: `active`, `journal-id`, `theme`, `firebase-user`; Prop: `.journals = Array<Object>`                                            | `open-new-trade`, `journal-change`, `toggle-theme`, `open-backup`, `open-ltp`, `firebase-save`, `firebase-login`, `firebase-logout` |
| `<app-toolbar>`            | `app-toolbar.js`            | Attrs: `mode`, `tab`, `search`, `quick-filter`, `total-count`, `ltp-loading`, `ltp-status`, `ltp-updated-at`                          | `tab-change`, `search-change`, `filter-change`, `sort-change`, `export-click`, `open-settings`, `open-help`, `refresh-ltp`          |
| `<app-trade-table>`        | `app-trade-table.js`        | Prop: `.data = { mode, rows, visibleColumns }`                                                                                        | `open-trade`, `selection-change`, `inline-edit-sl`, `inline-edit-cmp`, `open-delta-details`                                         |
| `<app-position-table>`     | `app-position-table.js`     | Prop: `.data = { rows, visibleColumns, sortRule }`                                                                                    | `open-trade`, `sort-change`, `inline-edit-sl`, `inline-edit-cmp`, `open-delta-details`                                              |
| `<app-stat-card>`          | `app-stat-card.js`          | Prop: `.kpis = { exposure, openRisk, ... }`                                                                                           | —                                                                                                                                   |
| `<app-summary-matrix>`     | `app-summary-matrix.js`     | Prop: `.matrix = { periods, sections }`                                                                                               | `open-adjustments`                                                                                                                  |
| `<app-trade-modal>`        | `app-trade-modal.js`        | Methods: `openCreate()`, `openEdit(trade)`                                                                                            | `save-trade`                                                                                                                        |
| `<app-trade-detail-modal>` | `app-trade-detail-modal.js` | Method: `open(trade, { hasPrev, hasNext })`                                                                                           | `nav-trade`, `edit-trade`, `archive-trade`, `delete-trade`, `add-leg`, `delete-leg`, `add-note`                                     |
| `<app-settings-popover>`   | `app-settings-popover.js`   | Methods: `openColumns(...)`, `openBackup(...)`, `openAdjustments(...)`, `openLtpImport(count)`, `openDeltaDetails(...)`, `openHelp()` | `columns-change`, `import-json`, `import-ltp`, `reset-db`, `add-adjustment`, `delete-adjustment`                                    |

`showNotification(message, type = "warning", timeout = 3000)` from `src/app/utils/notifications.js` displays a themed notification. Supported types are `success`, `error`, and `warning`; use timeout `0` to keep it open until the user dismisses it.
