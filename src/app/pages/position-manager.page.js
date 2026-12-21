/**
 * Controller for position-manager.html (/position-manager live open risk & unrealised P&L).
 */
import "../components/app-stat-card.js";
import "../components/app-trade-table.js";
import { wireSharedShell } from "./shared-shell.js";
import {
  getState,
  getActiveJournal,
  subscribe,
  updateTrade,
  setLtpOverride,
} from "../core/store.js";
import { fetchLTPs } from "../core/market-api.js";
import {
  computeTradeMetrics,
  computePositionKPIs,
  filterTrades,
  sortTrades,
} from "../core/journal-engine.js";
import {
  DEFAULT_PM_COLUMNS,
  getVisibleColumns,
} from "../core/journal-storage.js";
import { getPreviousLtpMap } from "../core/ltp-storage.js";
import { PM_GRID_COLUMNS } from "../core/columns-config.js";
import { todayISO } from "../core/formatters.js";

function daysSince(date) {
  if (!date) return null;
  const age =
    (Date.parse(`${todayISO()}T00:00:00Z`) - Date.parse(`${date}T00:00:00Z`)) /
    86400000;
  return Number.isFinite(age) ? Math.max(0, age) : null;
}

function pnlSinceLtp(trade, row, previous, current) {
  const baselineDate = previous?.date;
  if (
    !baselineDate ||
    !Number.isFinite(Number(previous.ltp)) ||
    !Number.isFinite(Number(current))
  )
    return null;
  let baselineQty = 0;
  let postBaselineFlow = 0;
  let postBaselineCharges = 0;
  for (const leg of trade.legs || []) {
    const qty = Number(leg.qty || 0);
    const price = Number(leg.price || 0);
    if (leg.date <= baselineDate) {
      baselineQty += leg.side === "ENTRY" ? qty : -qty;
    } else {
      postBaselineFlow += leg.side === "EXIT" ? qty * price : -qty * price;
      postBaselineCharges += Number(leg.charges || 0);
    }
  }
  const direction = trade.type === "Short" ? -1 : 1;
  return (
    direction *
      (row.openQty * Number(current) +
        postBaselineFlow -
        baselineQty * Number(previous.ltp)) -
    postBaselineCharges
  );
}

export function mountPage() {
  const statCard = document.querySelector("app-stat-card");
  const toolbar = document.querySelector("app-toolbar");
  const viewSlot = document.querySelector("#view-slot");
  const settingsPop = document.querySelector("app-settings-popover");

  const ui = {
    quickFilter: "all",
    sortRules: [],
    ltpMap: {},
    openRows: [],
  };

  const pageController = new AbortController();
  const { syncNavbar } = wireSharedShell(
    () => ui.openRows,
    pageController.signal,
  );

  function render() {
    syncNavbar();
    const st = getState();
    const journal = getActiveJournal(st);
    const ltpMap = { ...ui.ltpMap, ...(journal.ltpMap || {}) };
    const previousLtpMap = getPreviousLtpMap(journal.id);
    const allComputed = journal.trades.map((t) => {
      const row = computeTradeMetrics(t, ltpMap, journal.ltpOverrides);
      const previous = Number(previousLtpMap[t.symbol]?.ltp);
      const current = Number(journal.ltpMap?.[t.symbol]?.ltp);
      const previousQuote = previousLtpMap[t.symbol];
      row.ltpChange =
        Number.isFinite(previous) && Number.isFinite(current)
          ? current - previous
          : null;
      row.ltpChangePct =
        Number.isFinite(previous) && previous > 0 && Number.isFinite(current)
          ? ((current - previous) / previous) * 100
          : null;
      row.pnlSinceLtp = pnlSinceLtp(t, row, previousQuote, current);
      row.ltpAge = daysSince(previousQuote?.date);
      return row;
    });
    statCard.kpis = computePositionKPIs(allComputed);

    const openOnly = allComputed.filter((t) => t.openQty > 0 && !t.archived);
    ui.openRows = sortTrades(
      filterTrades(openOnly, { quickFilter: ui.quickFilter }),
      ui.sortRules,
    );

    toolbar.setAttribute("quick-filter", ui.quickFilter);
    toolbar.setAttribute("total-count", String(openOnly.length));

    viewSlot.innerHTML = "";
    const table = document.createElement("app-trade-table");
    viewSlot.appendChild(table);
    table.data = {
      mode: "pm",
      rows: ui.openRows,
      visibleColumns: getVisibleColumns(st.settings, "positionManager"),
    };
  }

  toolbar.addEventListener("filter-change", (e) => {
    ui.quickFilter = e.detail.quickFilter;
    render();
  });
  toolbar.addEventListener("sort-change", (e) => {
    ui.sortRules = [e.detail];
    render();
  });
  toolbar.addEventListener("open-settings", () => {
    const st = getState();
    settingsPop.openColumns({
      gridKey: "positionManager",
      catalog: PM_GRID_COLUMNS,
      visibleColumns: getVisibleColumns(st.settings, "positionManager"),
      defaultColumns: DEFAULT_PM_COLUMNS,
    });
  });

  document.addEventListener(
    "inline-edit-sl",
    (e) => updateTrade(e.detail.id, { currentSl: e.detail.currentSl }),
    { signal: pageController.signal },
  );
  document.addEventListener(
    "inline-edit-cmp",
    (e) => setLtpOverride(e.detail.symbol, e.detail.cmp),
    { signal: pageController.signal },
  );

  async function refreshQuotes() {
    const symbols = getActiveJournal().trades.map((t) => t.symbol);
    const { ltps } = await fetchLTPs(symbols);
    if (pageController.signal.aborted) return;
    ui.ltpMap = Object.fromEntries(ltps.map((q) => [q.symbol, q]));
    render();
  }

  const unsubscribe = subscribe(() => render());
  refreshQuotes();

  return () => {
    pageController.abort();
    unsubscribe();
  };
}
