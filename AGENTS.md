# Champion Journal Clone — AI Handoff Guide (`AGENTS.md`)

100% client-side, frontend-only multi-page trading journal built with Vanilla HTML5, Native ES Modules (`type="module"`), Native Web Components (`customElements`), and Tailwind CSS (Play CDN) + CSS custom properties.

## 1. Local Dev Commands

Zero build step required for local development. From the repository root, run:

```bash
npm run dev
```

This serves `src/` over HTTP (required for ES modules) at `http://localhost:3000`.

---

## 2. Folder Map & Architectural Rules

- `src/index.html`, `src/trade.html`, `src/position-manager.html`, `src/summary.html` — Multi-page HTML entrypoints.
- `src/assets/styles/theme.css` — Light/dark Radix Sand & Gold CSS tokens (`--sand-*`, `--gold-*`, `--green-*`, `--red-*`, `--blue-*`, `--orange-*`) + dense grid styles (`.cj-grid`).
- `src/assets/styles/tailwind-config.js` — Maps CSS custom properties into Tailwind `gray-*`, `accent-*`, `green-*`, `red-*`, `blue-*`, `orange-*`.
- `src/app/core/` — Pure data, storage, market fetchers, and calculation logic (zero DOM code).
- `src/app/components/` — Stateless Native Web Components (`<app-*>`) using Custom Elements API.
- `src/app/pages/` — Page controllers (`shared-shell.js`, `trade.page.js`, `position-manager.page.js`, `summary.page.js`).

### Non-Negotiable Rules

1. **Zero Custom Backend**: All P&L, R-multiples, win rates, open risk, exposure, and summary analytics run in `src/app/core/journal-engine.js`.
2. **Single-JSON User Data**: All user data persists as one JSON object in `localStorage` (`champion_journal_db_v1`).
3. **Market Data Isolation**: `src/app/core/market-api.js` handles read-only quote/chart fetching with deterministic mock fallback. Pasted LTP snapshots are separately parsed and persisted per journal in `ltpMap`.
4. **File Size Cap**: Keep every `.js` and `.html` file concise (under 150–200 lines).

---

## 3. Single-JSON User Data Schema (`src/app/core/journal-storage.js`)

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

- **`src/app/core/store.js`**: `getState()`, `setState(updater)`, `subscribe(listener)`, `getActiveJournal(db)`, `setActiveJournal(journalId)`, `setTheme(theme)`, `addTrade(input)`, `updateTrade(id, patch)`, `addTradeLeg(tradeId, leg)`, `deleteTradeLeg(tradeId, legId)`, `addTradeNote(tradeId, text)`, `setLtpOverride(symbol, price)`, `setLtpMap(ltpMap)`, `setVisibleColumns(gridKey, cols)`, `addAdjustment(adj)`, `deleteAdjustment(id)`, `importDatabase(jsonStr)`, `resetDatabase()`.
- **`src/app/core/market-api.js`**:
  - `parseLtpResponse(jsonString)` -> quote map keyed by `exchange:symbol`, with `{ symbol, exchange, ltp, date }`; response `close` becomes `ltp`.
  - `fetchLTPs(symbols, exchange='NSE')` -> `Promise<{ ltps: [{ symbol, exchange, ltp, prevClose, changePct, updatedAt }] }>`
  - `fetchChartOHLCV({ ticker, exchange='NSE', date, timeframe='DAILY', peekBars=0 })` -> `Promise<{ ticker, timeframe, peekBars, entries: [{ date, open, high, low, close, volume }] }>`
  - `setMarketApiBaseUrl(url)`, `clearMarketCache()`
- **`src/app/core/journal-engine.js`** (and `summary-engine.js`):
  - `computeTradeMetrics(trade, ltpMap, ltpOverrides, refDate)`
  - CMP prefers a manual override, then the saved exchange-qualified quote, then the page quote map, and finally average entry. Setting an override to `0` deletes it.
  - Change % is based on average entry and CMP: Long = `(CMP - avgEntry) / avgEntry * 100`; Short = `(avgEntry - CMP) / CMP * 100`. It does not use `prevClose`.
  - `filterTrades(trades, { search, quickFilter, tag, includeArchived })`
  - `sortTrades(trades, [{ column, dir }])`
  - `computePositionKPIs(trades, currentYear)`
  - `computeSummaryMatrix(trades, adjustments, granularity)` (`Monthly` | `Quarterly` | `Yearly`)

### Current UI Behavior

- Trades and Positions have sortable columns; Date ascending is the default. Positions sorts its open, unarchived trades. The Summary page uses its period tabs instead.
- In Positions, Trading Days is highlighted when `tradingDays >= 5` and `openPct === 100`. Open Risk R is highlighted when `unrealisedR > 1` and `openRisk < 0`.
- Trade detail leg entry/exit charges use the Equity/Futures calculator. An EXIT cannot exceed the remaining open quantity.
- Position Manager column settings show each column's description, falling back to its label when no separate description is defined.

### LTP Import Flow

The navbar LTP button builds a market quote URL from the current page's open positions and opens it in a new tab. Paste that tab's JSON response into the LTP import dialog to save `close` as `ltp` and retain the quote `date` in the active journal's `ltpMap`. Each import replaces the previous snapshot, removing older quotes and symbols no longer present. The saved map is consumed by the Trades, Positions, and Summary pages.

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
