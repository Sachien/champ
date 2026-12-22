/**
 * Controller for the trade list view.
 */
import "../components/app-trade-table.js";
import { wireSharedShell } from "./shared-shell.js";
import { getState, getActiveJournal, subscribe } from "../core/store.js";
import { fetchLTPs } from "../core/market-api.js";
import {
  computeTradeMetrics,
  filterTrades,
  sortTrades,
} from "../core/journal-engine.js";
import {
  DEFAULT_TRADE_COLUMNS,
  getVisibleColumns,
} from "../core/journal-storage.js";
import { TRADE_GRID_COLUMNS } from "../core/columns-config.js";
import {
  formatDateDisplay,
  formatINR,
  formatPct,
  formatPrice,
  formatR,
  todayISO,
} from "../core/formatters.js";

export function mountPage() {
  const toolbar = document.querySelector("app-toolbar");
  const viewSlot = document.querySelector("#view-slot");
  const settingsPop = document.querySelector("app-settings-popover");

  const ui = {
    search: "",
    quickFilter: "all",
    sortRules: [{ column: "date", dir: "desc" }],
    ltpMap: {},
    computed: [],
  };

  const pageController = new AbortController();
  const { syncNavbar } = wireSharedShell(
    () => ui.computed,
    pageController.signal,
  );

  function exportTradesCsv(rows) {
    const columns = [
      { key: "sno", label: "SNo" },
      { key: "symbol", label: "Symbol" },
      ...TRADE_GRID_COLUMNS.filter((column) => column.key !== "sno"),
      { key: "netProfit", label: "Net Profit" },
    ];
    const csvValue = (value) => {
      const text = Array.isArray(value)
        ? value.join("; ")
        : String(value ?? "");
      return `"${text.replaceAll('"', '""')}"`;
    };
    const formatExportValue = (row, key) => {
      const value = row[key];
      switch (key) {
        case "sno":
        case "quantity":
        case "days":
          return formatINR(value, 0);
        case "entry":
        case "sl":
        case "exitPrice":
          return formatPrice(value);
        case "slPct":
        case "exitPct":
          return formatPct(value, 1);
        case "tradeGainPct":
          return formatPct(value, 2);
        case "positionSize":
        case "rpt":
        case "charges":
        case "netProfit":
          return formatINR(value, 0);
        case "rr":
          return formatR(value);
        case "date":
        case "latestExitDate":
          return formatDateDisplay(value);
        case "tags":
          return value?.length ? value.join("; ") : "—";
        default:
          return value ?? "—";
      }
    };
    const lines = [
      columns.map((column) => csvValue(column.label)).join(","),
      ...rows.map((row) =>
        columns
          .map((column) => csvValue(formatExportValue(row, column.key)))
          .join(","),
      ),
    ];
    const blob = new Blob([lines.join("\n")], { type: "text/csv" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `champion-trades-${todayISO()}.csv`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 0);
  }

  function render() {
    const sortRule = ui.sortRules[0];
    const sortColumn = toolbar.querySelector('[data-role="sort-col"]');
    const sortDirection = toolbar.querySelector('[data-role="sort-dir"]');
    if (sortColumn && sortRule) sortColumn.value = sortRule.column;
    if (sortDirection && sortRule) {
      sortDirection.dataset.dir = sortRule.dir;
      sortDirection.textContent = sortRule.dir === "desc" ? "Desc" : "Asc";
    }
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

    toolbar.setAttribute("quick-filter", ui.quickFilter);
    toolbar.setAttribute(
      "total-count",
      String(allComputed.filter((t) => !t.archived).length),
    );

    viewSlot.innerHTML = "";
    const table = document.createElement("app-trade-table");
    viewSlot.appendChild(table);
    table.data = {
      mode: "trade",
      rows: ui.computed,
      visibleColumns: getVisibleColumns(st.settings, "trade"),
    };
  }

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
  toolbar.addEventListener("export-click", () => exportTradesCsv(ui.computed));
  toolbar.addEventListener("open-settings", () => {
    const st = getState();
    settingsPop.openColumns({
      gridKey: "trade",
      catalog: TRADE_GRID_COLUMNS,
      visibleColumns: getVisibleColumns(st.settings, "trade"),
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
