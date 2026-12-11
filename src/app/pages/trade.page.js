/**
 * Controller for trade.html (/trade Metrics & Charts views).
 */
import "../components/app-trade-table.js";
import "../components/app-trade-charts-grid.js";
import { wireSharedShell } from "./shared-shell.js";
import { getState, getActiveJournal, subscribe } from "../core/store.js";
import { fetchLTPs } from "../core/market-api.js";
import {
  computeTradeMetrics,
  filterTrades,
  sortTrades,
} from "../core/journal-engine.js";
import { DEFAULT_TRADE_COLUMNS } from "../core/journal-storage.js";
import { TRADE_GRID_COLUMNS } from "../core/columns-config.js";
import { todayISO } from "../core/formatters.js";

export function mountPage() {
  const toolbar = document.querySelector("app-toolbar");
  const viewSlot = document.querySelector("#view-slot");
  const settingsPop = document.querySelector("app-settings-popover");

  const ui = {
    tab:
      new URLSearchParams(window.location.search).get("tab")?.toUpperCase() ===
      "CHARTS"
        ? "Charts"
        : "Metrics",
    search: "",
    quickFilter: "all",
    sortRules: [],
    peek: false,
    ltpMap: {},
    computed: [],
  };

  const pageController = new AbortController();
  const { syncNavbar } = wireSharedShell(
    () => ui.computed,
    pageController.signal,
  );

  function exportVisibleCsv(rows) {
    const headers = [
      "SNo",
      "Symbol",
      "Exchange",
      "Type",
      "Timeframe",
      "Date",
      "Quantity",
      "Entry",
      "SL",
      "ExitPrice",
      "NetProfit",
      "RR",
    ];
    const lines = [
      headers.join(","),
      ...rows.map((r) =>
        [
          r.sno,
          r.symbol,
          r.exchange,
          r.type,
          r.timeframe,
          r.date,
          r.quantity,
          r.entry.toFixed(2),
          r.sl,
          r.exitPrice ?? "",
          r.netProfit.toFixed(2),
          r.rr?.toFixed(2) ?? "",
        ].join(","),
      ),
    ];
    const blob = new Blob([lines.join("\n")], { type: "text/csv" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `champion-trades-${todayISO()}.csv`;
    a.click();
  }

  function render() {
    syncNavbar();
    const st = getState();
    const journal = getActiveJournal(st);
    const ltpMap = { ...ui.ltpMap, ...(journal.ltpMap || {}) };
    const allComputed = journal.trades.map((t) =>
      computeTradeMetrics(t, ltpMap, journal.ltpOverrides),
    );
    const filtered = filterTrades(allComputed, {
      search: ui.search,
      quickFilter: ui.quickFilter,
    });
    ui.computed = sortTrades(filtered, ui.sortRules);

    toolbar.setAttribute("tab", ui.tab);
    toolbar.setAttribute("quick-filter", ui.quickFilter);
    toolbar.setAttribute(
      "total-count",
      String(allComputed.filter((t) => !t.archived).length),
    );
    toolbar.setAttribute("peek", String(ui.peek));

    viewSlot.innerHTML = "";
    if (ui.tab === "Charts") {
      const grid = document.createElement("app-trade-charts-grid");
      viewSlot.appendChild(grid);
      grid.data = { rows: ui.computed, peek: ui.peek, pageSize: 12 };
    } else {
      const table = document.createElement("app-trade-table");
      viewSlot.appendChild(table);
      table.data = {
        mode: "trade",
        rows: ui.computed,
        visibleColumns:
          st.settings?.visibleColumns?.trade || DEFAULT_TRADE_COLUMNS,
      };
    }
  }

  toolbar.addEventListener("tab-change", (e) => {
    ui.tab = e.detail.tab;
    render();
  });
  toolbar.addEventListener("search-change", (e) => {
    ui.search = e.detail.search;
    render();
  });
  toolbar.addEventListener("filter-change", (e) => {
    ui.quickFilter = e.detail.quickFilter;
    render();
  });
  toolbar.addEventListener("sort-change", (e) => {
    ui.sortRules = [e.detail];
    render();
  });
  toolbar.addEventListener("peek-change", (e) => {
    ui.peek = e.detail.peek;
    render();
  });
  toolbar.addEventListener("export-click", () => exportVisibleCsv(ui.computed));
  toolbar.addEventListener("open-settings", () => {
    const st = getState();
    settingsPop.openColumns({
      gridKey: "trade",
      catalog: TRADE_GRID_COLUMNS,
      visibleColumns:
        st.settings?.visibleColumns?.trade || DEFAULT_TRADE_COLUMNS,
      defaultColumns: DEFAULT_TRADE_COLUMNS,
    });
  });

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
