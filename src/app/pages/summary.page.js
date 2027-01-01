/**
 * Controller for summary.html (/summary Monthly/Quarterly/Yearly analytics matrix).
 */
import "../components/app-summary-matrix.js";
import { wireSharedShell } from "./shared-shell.js";
import { getState, getActiveJournal, subscribe } from "../core/store.js";
import {
  computeTradeMetrics,
  computeSummaryMatrix,
  filterTrades,
} from "../core/journal-engine.js";

export function mountPage() {
  const toolbar = document.querySelector("app-toolbar");
  const matrixEl = document.querySelector("app-summary-matrix");
  const settingsPop = document.querySelector("app-settings-popover");

  const ui = {
    granularity: "Monthly",
    quickFilter: "all",
    computed: [],
  };

  const pageController = new AbortController();
  const { syncNavbar } = wireSharedShell(
    () => ui.computed,
    pageController.signal,
  );

  function render() {
    syncNavbar();
    const journal = getActiveJournal(getState());
    const allComputed = journal.trades.map((t) =>
      computeTradeMetrics(t, journal.ltpMap || {}, journal.ltpOverrides),
    );
    const periodTrades = filterTrades(allComputed);
    ui.computed = filterTrades(allComputed, { quickFilter: ui.quickFilter });

    toolbar.setAttribute("tab", ui.granularity);
    toolbar.setAttribute("quick-filter", ui.quickFilter);
    toolbar.setAttribute(
      "total-count",
      String(allComputed.filter((t) => !t.archived).length),
    );

    matrixEl.matrix = computeSummaryMatrix(
      ui.computed,
      journal.adjustments,
      ui.granularity,
      periodTrades,
    );
  }

  toolbar.addEventListener("tab-change", (e) => {
    ui.granularity = e.detail.tab;
    render();
  });
  toolbar.addEventListener("filter-change", (e) => {
    ui.quickFilter = e.detail.quickFilter;
    render();
  });
  document.addEventListener(
    "open-adjustments",
    () => {
      settingsPop.openAdjustments(getActiveJournal().adjustments);
    },
    { signal: pageController.signal },
  );

  const unsubscribe = subscribe(() => render());
  render();

  return () => {
    pageController.abort();
    unsubscribe();
  };
}
