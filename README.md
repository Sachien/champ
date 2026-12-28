# Champion Journal

A client-side trading journal for recording trades, tracking open positions, and reviewing performance. The app runs in the browser and stores journal data in that browser's `localStorage`; it does not require a custom backend.

## Features

- **Trades:** Create and edit trades, record entry and exit legs with charges, add notes and tags, archive trades, search, filter, sort, and export the filtered results to CSV. Choose an expiry month for futures trades or Cash; Trades and Positions show a Segment column (`Future` or `Cash`).
- **Futures-to-Cash exits:** For Long trades with an expiry month, Trade Details can convert a futures position to cash using paired Sell Future and Buy Equity quantities, prices, and charges.
- **Trade adjustments:** Add an adjustment to any trade for rollover, intraday buy-sell, dividends, or a custom description. Enter paired Sell/Buy details to calculate gross P&L and charges, or manually override Gross P&L, Total Charges, and Net P&L. Adjustments contribute to trade Net Profit and R without changing open quantity, and appear separately in the Feed.
- **Position Manager:** Review open positions, exposure, open risk, unrealised profit, CMP, and R-multiples. Future trades show an `F` marker at the symbol's top-right. Update Current SL and CMP from the table.
- **Summary:** Review performance by month, quarter, or year, with journal adjustments included in the summary.
- **Multiple journals:** Keep separate trades and settings for each journal and switch between them from the navbar settings menu.
- **Customizable tables:** Choose which columns appear on Trades and Position Manager. CSV export includes all Trades columns, including hidden columns.
- **Themes:** Switch between light and dark themes.
- **Firebase journal sync:** Sign in with Google to load the shared Firebase journal into local storage. Use **Save** in the navbar to write the current journal back to Firebase on demand.
- **Market quotes:** Import a quote JSON snapshot to use its `close` value as LTP. When a market API is configured, Position Manager requests cash quotes from `/stock/list` and futures quotes from `/futures/list`. API quotes are cached locally by symbol and quote type; older flat cache entries are migrated as cash quotes. CMP refresh retains cache entries for symbols with any open trade and removes entries for symbols with no open trade. Without a configured API, deterministic mock quotes are used.
- **Backup and restore:** Download the current database, download the saved backup snapshots as a JSON array, or import a database JSON file.
- **Responsive navigation:** Page navigation moves into a menu on mobile screens.

## Run locally

The source app uses native ES modules and must be served over HTTP. It has no development build step.

```bash
git clone <repository-url>
cd <repository-directory>
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). The development server serves `src/` directly. Python 3 is required by `scripts/dev-server.py`.

### Production build

Node.js and npm are required for the production build. The GitHub Pages workflow uses Node.js 22.

```bash
npm ci
npm run build
```

The optimized static site is written to `dist/`. To build and serve that output locally:

```bash
npm run local-build
```

Tailwind CSS and the Firebase SDK are loaded from their CDNs, so the page needs network access for styling and Firebase sign-in, reads, and writes.

## Pages

| Page             | File                        | Purpose                                                              |
| ---------------- | --------------------------- | -------------------------------------------------------------------- |
| Trades           | `src/trade.html`            | Manage the complete trade history and export filtered trades to CSV. |
| Position Manager | `src/position-manager.html` | Monitor open positions, risk, exposure, and unrealised performance.  |
| Summary          | `src/summary.html`          | Review monthly, quarterly, and yearly performance.                   |
| Default entry    | `src/index.html`            | Opens the Position Manager view.                                     |

## Data, privacy, and backups

The app stores the current journal as one JSON object under `champion_journal_db_v11` in browser local storage. `lastSavedAt` uses the browser's local date and time format. Older database keys are migrated to v11 by the client. Trades may store a `future` expiry value (`Jan` through `Dec`); an empty string represents Cash, and a Futures-to-Cash exit removes the property. The database contains journals, trades and legs, tags, notes, adjustments, and up to two dated imported LTP and override values per symbol. Theme and column preferences are stored separately in browser-local settings. The Feed page derives its events from the saved trade legs without storing additional event data. Calculations remain client-side.

Google sign-in connects to the configured Firebase Realtime Database. When auth resolves to a signed-in user, the app reads the JSON at `/` and imports it into local storage, replacing that browser's current journal. The database is publicly readable under the current Firebase rules. The navbar **Save** button writes the current local database back to `/`; the app also saves changed data when the page becomes hidden or exits. Firebase rules must authorize the signed-in user to write. Sign out does not delete local or Firebase data. Treat the shared Firebase journal as cloud data, not as browser-only private storage.

At startup, a full-screen loader remains visible while Firebase resolves the auth state and, when signed in, until the remote journal has been saved locally. Login, load, and save results appear in themed notifications at the bottom right. Notifications close after three seconds unless configured to remain open until dismissed.

The app keeps the 25 most recent valid database snapshots in local storage. Each `saveJournalDB` call writes the current database immediately. The first backup call runs immediately; backup calls made within the next second are skipped. Snapshots remain in the same browser storage as the current database, so export backups periodically if you need an independent copy.

From the navbar's gear menu, open the JSON/Backup dialog:

- **Download DB** saves the current database as JSON.
- **Download backups** saves the saved snapshots as a JSON array.
- **Saved backups** can be selected by save time to place that snapshot in the editor; importing it still requires the **Import JSON** action.
- **Import JSON** replaces the current database with the imported database.
- **Reset Sample Data** replaces the current database with the seeded sample journal.

Downloaded filenames include the download date and time. Import only JSON files from a trusted source. Clearing browser storage or switching browsers/devices does not carry journal data over; use the database download to move or restore it.

## Quotes and calculations

The calculation engine lives in `src/app/core/journal-engine.js`. It derives entry and exit metrics, P&L, R-multiples, open risk, exposure, and related values from trade legs and quote inputs. Summary calculations are in `src/app/core/summary-engine.js`.

The app does not provide a market data service. In offline mock mode, quote requests use deterministic placeholder values; they are not live prices and should not be used for trading decisions. Cash and futures API quotes are cached separately by symbol; a futures trade uses the contract matching its expiry month. On refresh, the cache keeps all quote data for any symbol with an open trade and removes all data for symbols without one. Imported quote snapshots and manual CMP overrides are stored per journal and can serve as fallbacks for either trade segment. A manual CMP override takes priority over available quote data, and setting it to zero clears the override.

## Project structure

```text
src/
  index.html, trade.html, position-manager.html, summary.html
  app/
    components/     Native custom elements and UI components
    core/           Storage, state, Firebase, market data, and calculation logic
    pages/          Page controllers and shared navbar wiring
    utils/          Shared date, trade, clipboard, and notification helpers
  assets/
    images/         Static images
    styles/         Theme tokens and Tailwind CDN configuration
scripts/            Local development server and production build
```

The app is built with vanilla HTML, native JavaScript ES modules, and native Web Components. `scripts/build.mjs` uses esbuild to bundle JavaScript and prepare the static `dist/` output.

## GitHub Pages deployment

The workflow in `.github/workflows/static.yml` builds the app and deploys the `dist/` artifact to GitHub Pages when changes are pushed to `main` (or when manually run from GitHub Actions). Configure the repository's Pages deployment source to use GitHub Actions.

## Contributing

- Keep business calculations in `src/app/core/`; avoid putting calculation logic in UI components.
- Keep journal persistence within the single database managed by `src/app/core/journal-storage.js`.
- Keep raw market API requests in `src/app/data/market/market-api.js`; use endpoint and quote services from `src/app/data/market/` for response processing and caching.
- Use the existing CSS custom properties and formatting helpers where practical.
- Run `npm run build` to confirm the static production bundle can be generated.
