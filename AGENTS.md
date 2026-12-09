# Champion Journal Clone — AI Handoff Guide (`AGENTS.md`)

100% client-side, frontend-only multi-page trading journal built with Vanilla HTML5, Native ES Modules (`type="module"`), Native Web Components (`customElements`), and Tailwind CSS (Play CDN) + CSS custom properties.

## 1. Local Dev Commands

Zero build step required. Serve the workspace root over HTTP (required for ES modules):

```bash
python3 -m http.server 3000
# or: npx serve -l 3000
```

Then open `http://localhost:3000` (auto-redirects to `trade.html`).

---

## 2. Folder Map & Architectural Rules

- `index.html`, `trade.html`, `position-manager.html`, `summary.html` — Multi-page HTML entrypoints.
- `assets/styles/theme.css` — Light/dark Radix Sand & Gold CSS tokens (`--sand-*`, `--gold-*`, `--green-*`, `--red-*`, `--blue-*`, `--orange-*`) + dense grid styles (`.cj-grid`).
- `assets/styles/tailwind-config.js` — Maps CSS custom properties into Tailwind `gray-*`, `accent-*`, `green-*`, `red-*`, `blue-*`, `orange-*`.
- `assets/images/` — Local SVG assets (`logo.svg`, `empty-chart.svg`); no external image hotlinks.
- `src/core/` — Pure data, storage, market fetchers, and calculation logic (zero DOM code).
- `src/components/` — Stateless Native Web Components (`<app-*>`) using Custom Elements API.
- `src/pages/` — Page controllers (`shared-shell.js`, `trade.page.js`, `position-manager.page.js`, `summary.page.js`).

### Non-Negotiable Rules

1. **Zero Custom Backend**: All P&L, R-multiples, win rates, open risk, exposure, and summary analytics run in `src/core/journal-engine.js`.
2. **Single-JSON User Data**: All user data persists as one JSON object in `localStorage` (`champion_journal_db_v1`).
3. **Market Data Isolation**: `src/core/market-api.js` handles read-only quote/chart fetching with deterministic mock fallback. Pasted LTP snapshots are separately parsed and persisted per journal in `ltpMap`.
4. **File Size Cap**: Keep every `.js` and `.html` file concise (under 150–200 lines).

---

## 3. Single-JSON User Data Schema (`src/core/journal-storage.js`)

```json
{
  "version": 1,
  "activeJournalId": "journal-sachin",
  "settings": {
    "theme": "light",
    "visibleColumns": { "trade": ["..."], "positionManager": ["..."] },
    "chartSettings": { "showVolume": true, "showSlLine": true }
  },
  "journals": [
    {
      "id": "journal-sachin",
      "name": "Sachin",
      "accountCapital": 2500000,
      "trades": [
        {
          "id": "t-20", "sno": 20, "symbol": "INFY", "name": "Infosys Ltd",
          "exchange": "NSE", "sector": "IT", "industry": "Computers - Software",
          "type": "Long", "timeframe": "Daily",
          "initialSl": 1815, "currentSl": 1835,
          "tags": ["Breakout"], "notes": [{ "id": "n-1", "date": "2026-12-07", "text": "..." }],
          "archived": false,
          "legs": [{ "id": "l1", "side": "ENTRY", "date": "2026-12-07", "price": 1860, "qty": 603, "charges": 1697 }]
        }
      ],
      "tags": ["Breakout"],
      "savedFilters": [{ "id": "f-may", "name": "Q4 Breakouts", "criteria": { "tag": "Breakout" } }],
      "adjustments": [{ "id": "adj-1", "date": "2026-11-15", "label": "DP & AMC Charges", "amount": -450 }],
      "ltpOverrides": {},
      "ltpMap": {
        "NSE:ICICIBANK": { "symbol": "ICICIBANK", "exchange": "NSE", "ltp": 1657.9, "date": "2026-12-09" }
      }
    }
  ]
}
```

### `journal-storage.js` Exports

- `loadJournalDB()` / `saveJournalDB(db)`
- `exportJournalJSON()` -> `string`
- `importJournalJSON(jsonString)` -> `JournalDatabase`
- `resetJournalDB()` -> `JournalDatabase`

---

## 4. Store, Market API & Engine Signatures

- **`src/core/store.js`**: `getState()`, `setState(updater)`, `subscribe(listener)`, `getActiveJournal(db)`, `setTheme(theme)`, `addTrade(input)`, `updateTrade(id, patch)`, `addTradeLeg(tradeId, leg)`, `deleteTradeLeg(tradeId, legId)`, `addTradeNote(tradeId, text)`, `setLtpOverride(symbol, price)`, `setLtpMap(ltpMap)`, `setVisibleColumns(gridKey, cols)`, `addAdjustment(adj)`, `deleteAdjustment(id)`, `importDatabase(jsonStr)`, `resetDatabase()`.
- **`src/core/market-api.js`**:
  - `parseLtpResponse(jsonString)` -> quote map keyed by `exchange:symbol`, with `{ symbol, exchange, ltp, date }`; response `close` becomes `ltp`.
  - `fetchLTPs(symbols, exchange='NSE')` -> `Promise<{ ltps: [{ symbol, exchange, ltp, prevClose, changePct, updatedAt }] }>`
  - `fetchChartOHLCV({ ticker, exchange='NSE', date, timeframe='DAILY', peekBars=0 })` -> `Promise<{ ticker, timeframe, peekBars, entries: [{ date, open, high, low, close, volume }] }>`
  - `setMarketApiBaseUrl(url)`, `clearMarketCache()`
- **`src/core/journal-engine.js`** (and `summary-engine.js`):
  - `computeTradeMetrics(trade, ltpMap, ltpOverrides, refDate)`
  - CMP prefers the saved exchange-qualified quote, then a manual override, then the page quote map, and finally average entry.
  - Change % is based on average entry and CMP: Long = `(CMP - avgEntry) / avgEntry * 100`; Short = `(avgEntry - CMP) / CMP * 100`. It does not use `prevClose`.
  - `filterTrades(trades, { search, quickFilter, tag, includeArchived })`
  - `sortTrades(trades, [{ column, dir }])`
  - `computePositionKPIs(trades, currentYear)`
  - `computeSummaryMatrix(trades, adjustments, granularity)` (`Monthly` | `Quarterly` | `Yearly`)

### LTP Import Flow

The navbar LTP button builds a market quote URL from the current page's open positions and opens it in a new tab. Paste that tab's JSON response into the LTP import dialog to save `close` as `ltp` and retain the quote `date` in the active journal's `ltpMap`. Imports merge with previously saved symbols, and the saved map is consumed by the Trades, Positions, and Summary pages.

---

## 5. `<app-*>` Web Component Registry

| Tag                          | File                          | Attributes / Props                                                                           | Custom Events                                                                                                                              |
| :--------------------------- | :---------------------------- | :------------------------------------------------------------------------------------------- | :----------------------------------------------------------------------------------------------------------------------------------------- |
| `<app-navbar>`             | `app-navbar.js`             | Attrs: `active`, `journal-name`, `theme`                                               | `open-new-trade`, `toggle-theme`, `open-backup`, `open-help`, `open-ltp`                                                                       |
| `<app-toolbar>`            | `app-toolbar.js`            | Attrs: `mode`, `tab`, `search`, `quick-filter`, `total-count`, `peek`            | `tab-change`, `search-change`, `filter-change`, `sort-change`, `peek-change`, `export-click`, `open-settings`, `open-help` |
| `<app-trade-table>`        | `app-trade-table.js`        | Prop: `.data = { mode, rows, visibleColumns }`                                             | `open-trade`, `selection-change`, `inline-edit-sl`, `inline-edit-cmp`                                                              |
| `<app-chart-widget>`       | `app-chart-widget.js`       | Prop: `.config = { trade, peekBars, compact }`                                             | `open-trade`                                                                                                                             |
| `<app-trade-charts-grid>`  | `app-trade-charts-grid.js`  | Prop: `.data = { rows, peek, pageSize }`                                                   | (bubbles `open-trade`)                                                                                                                   |
| `<app-stat-card>`          | `app-stat-card.js`          | Prop: `.kpis = { exposure, openRisk, ... }`                                                | —                                                                                                                                         |
| `<app-summary-matrix>`     | `app-summary-matrix.js`     | Prop: `.matrix = { periods, sections }`                                                    | `open-adjustments`                                                                                                                       |
| `<app-trade-modal>`        | `app-trade-modal.js`        | Methods: `openCreate()`, `openEdit(trade)`                                               | `save-trade`                                                                                                                             |
| `<app-trade-detail-modal>` | `app-trade-detail-modal.js` | Method: `open(trade, { hasPrev, hasNext })`                                                | `nav-trade`, `edit-trade`, `archive-trade`, `add-leg`, `delete-leg`, `add-note`                                                |
| `<app-settings-popover>`   | `app-settings-popover.js`   | Methods: `openColumns(...)`, `openBackup(...)`, `openAdjustments(...)`, `openLtpImport(count)`, `openHelp()` | `columns-change`, `import-json`, `import-ltp`, `reset-db`, `add-adjustment`, `delete-adjustment`                                               |
