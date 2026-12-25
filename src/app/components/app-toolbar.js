/**
 * <app-toolbar> — Sub-header toolbar with segmented view switcher, search, filter, sort, and settings.
 *
 * Attributes:
 * - mode: 'trade' | 'positions' | 'summary'
 * - tab: active summary period ('Monthly' | 'Quarterly' | 'Yearly')
 * - search: current search text
 * - quick-filter: 'all' | 'long' | 'short' | 'open' | 'closed' | 'winning' | 'losing'
 * - total-count: number of matching trades
 * - ltp-loading: 'true' while refreshing API LTPs on positions page
 * - ltp-status: 'success' | 'error' | '' for CMP API status dot
 * - ltp-updated-at: local timestamp when cached quotes were last updated
 *
 * Custom Events:
 * - tab-change: { detail: { tab } }
 * - search-change: { detail: { search } }
 * - filter-change: { detail: { quickFilter, tag } }
 * - sort-change: { detail: { column, dir } }
 * - export-click, open-settings, refresh-ltp
 */
import { SORTABLE_COLUMNS } from "../core/columns-config.js";
import { esc } from "../core/formatters.js";
import { formatLtpAge, startLtpAgeRefresh } from "../utils/ltp-age.js";

const QUICK_FILTERS = [
  { key: "all", label: "All Trades" },
  { key: "long", label: "Long Positions" },
  { key: "short", label: "Short Positions" },
  { key: "open", label: "Open Positions" },
  { key: "closed", label: "Closed Trades" },
  { key: "winning", label: "Winning Trades" },
  { key: "losing", label: "Losing Trades" },
];

class AppToolbar extends HTMLElement {
  static get observedAttributes() {
    return [
      "mode",
      "tab",
      "search",
      "quick-filter",
      "total-count",
      "ltp-loading",
      "ltp-status",
      "ltp-updated-at",
    ];
  }

  connectedCallback() {
    this.render();
    this.ageTimer = startLtpAgeRefresh(this);
  }

  disconnectedCallback() {
    window.clearInterval(this.ageTimer);
  }

  attributeChangedCallback(name, oldValue, newValue) {
    if (oldValue === newValue) return;
    if (name === "search" && this.querySelector('[data-role="search"]')) return;
    this.render();
  }

  render() {
    const mode = this.getAttribute("mode") || "trade";
    const activeTab =
      this.getAttribute("tab") ||
      (mode === "summary"
        ? "Monthly"
        : mode === "positions"
          ? "Table"
          : "Metrics");
    const search = this.getAttribute("search") || "";
    const quick = this.getAttribute("quick-filter") || "all";
    const totalCount = this.getAttribute("total-count") || "0";
    const ltpLoading = this.getAttribute("ltp-loading") === "true";
    const ltpStatus = this.getAttribute("ltp-status") || "";
    const ltpAge = formatLtpAge(this.getAttribute("ltp-updated-at"));
    const ltpStatusDot =
      ltpStatus === "success"
        ? `<span aria-label="CMP API loaded" class="absolute -top-1 -right-1 h-2 w-2 rounded-full" style="background-color: var(--green-9)"></span>`
        : ltpStatus === "error"
          ? `<span aria-label="CMP API failed" class="absolute -top-1 -right-1 h-2 w-2 rounded-full" style="background-color: var(--red-9)"></span>`
          : "";
    const sortColumn =
      this.querySelector('[data-role="sort-col"]')?.value || "date";
    const sortDir =
      this.querySelector('[data-role="sort-dir"]')?.dataset.dir || "asc";

    const tabs = mode === "summary" ? ["Monthly", "Quarterly", "Yearly"] : [];

    const segHtml = tabs
      .map((t) => {
        const on = t === activeTab;
        const cls = on
          ? "bg-gray-1 text-gray-12 shadow-sm"
          : "text-gray-11 hover:text-gray-12";
        return `<button data-tab="${t}" class="px-3 py-1 rounded-sm text-sm font-medium transition-all ${cls}">${t}</button>`;
      })
      .join("");

    const filterOpts = QUICK_FILTERS.map(
      (f) =>
        `<option value="${f.key}" ${f.key === quick ? "selected" : ""}>${f.label}${f.key === "all" ? ` (${totalCount})` : ""}</option>`,
    ).join("");

    const sortOpts = SORTABLE_COLUMNS.map(
      (c) =>
        `<option value="${c.key}" ${c.key === sortColumn ? "selected" : ""}>${c.label}</option>`,
    ).join("");

    this.innerHTML = `
      <div class="flex justify-between items-start gap-2 py-2 px-2 bg-gray-1">
        <div class="flex flex-wrap items-center gap-2">
          ${tabs.length ? `<div class="inline-flex items-center bg-gray-3 p-1 rounded-md h-9">${segHtml}</div>` : ""}
          ${
            mode === "trade"
              ? `
            <div class="relative">
              <span class="absolute left-2.5 top-1/2 -translate-y-1/2 text-accent-11 text-xs pointer-events-none">⌕</span>
              <input data-role="search" type="search" value="${esc(search)}" placeholder="Search name, symbol, tags"
                class="h-9 sm:w-72 pl-7 pr-3 rounded-md border border-gray-7 bg-gray-1 text-sm text-gray-12 placeholder:text-gray-11 focus:outline-none focus:ring-1 focus:ring-accent-9" />
            </div>
          `
              : ""
          }
          <select data-role="filter" aria-label="Filter trades" class="h-8 px-2.5 rounded-md border border-gray-7 bg-gray-1 text-sm text-gray-12 font-medium focus:outline-none">
            ${filterOpts}
          </select>
          ${
            mode !== "summary"
              ? `
            <div class="inline-flex items-center gap-1 h-8 px-2 rounded-md border border-gray-7 bg-gray-1 text-sm">
              <span class="text-gray-11 text-xs">⇅</span>
              <select data-role="sort-col" class="bg-transparent text-gray-12 text-xs font-medium focus:outline-none">${sortOpts}</select>
              <button data-role="sort-dir" data-dir="${sortDir}" class="px-1.5 py-0.5 rounded bg-gray-3 text-xs font-mono text-gray-12 hover:bg-gray-4">${sortDir === "desc" ? "Desc" : "Asc"}</button>
            </div>
          `
              : ""
          }
        </div>
        <div class="flex items-start gap-2 flex-wrap justify-end">
          ${
            mode === "trade" && activeTab === "Metrics"
              ? `
            <button data-act="export" class="inline-flex items-center gap-1.5 h-8 px-3 rounded-md border border-gray-7 bg-gray-1 hover:bg-gray-a4 text-sm font-medium text-gray-12">↓ Export</button>
          `
              : ""
          }
          ${
            mode !== "summary"
              ? `
            <button data-act="settings" class="inline-flex items-center gap-1 h-8 px-3 rounded-md border border-gray-7 bg-gray-1 hover:bg-gray-a4 text-sm font-medium text-gray-12">⚙ Table Settings</button>
          `
              : ""
          }
          ${
            mode === "positions"
              ? `
            <div class="flex flex-col items-center gap-0.5">
              <button data-act="refresh-ltp" ${ltpLoading ? "disabled" : ""} class="relative inline-flex items-center gap-1 h-8 px-3 rounded-md border border-gray-7 bg-gray-1 hover:bg-gray-a4 text-sm font-medium text-gray-12 disabled:opacity-60" title="Refresh CMP from API">${ltpLoading ? "Refreshing…" : "↻ CMP"}${ltpStatusDot}</button>
              ${ltpAge ? `<span data-role="ltp-age" class="text-[10px] leading-none text-gray-11">${esc(ltpAge)}</span>` : ""}
            </div>
          `
              : ""
          }
        </div>
      </div>
    `;

    this.querySelectorAll("[data-tab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        this.dispatchEvent(
          new CustomEvent("tab-change", {
            bubbles: true,
            composed: true,
            detail: { tab: btn.dataset.tab },
          }),
        );
      });
    });
    this.querySelector('[data-role="search"]')?.addEventListener(
      "input",
      (e) => {
        this.dispatchEvent(
          new CustomEvent("search-change", {
            bubbles: true,
            composed: true,
            detail: { search: e.target.value },
          }),
        );
      },
    );
    this.querySelector('[data-role="filter"]')?.addEventListener(
      "change",
      (e) => {
        this.dispatchEvent(
          new CustomEvent("filter-change", {
            bubbles: true,
            composed: true,
            detail: { quickFilter: e.target.value },
          }),
        );
      },
    );
    const emitSort = () => {
      const col = this.querySelector('[data-role="sort-col"]')?.value;
      const dir =
        this.querySelector('[data-role="sort-dir"]')?.dataset.dir || "desc";
      if (col)
        this.dispatchEvent(
          new CustomEvent("sort-change", {
            bubbles: true,
            composed: true,
            detail: { column: col, dir },
          }),
        );
    };
    this.querySelector('[data-role="sort-col"]')?.addEventListener(
      "change",
      emitSort,
    );
    this.querySelector('[data-role="sort-dir"]')?.addEventListener(
      "click",
      (e) => {
        const next = e.currentTarget.dataset.dir === "desc" ? "asc" : "desc";
        e.currentTarget.dataset.dir = next;
        e.currentTarget.textContent = next === "desc" ? "Desc" : "Asc";
        emitSort();
      },
    );
    this.querySelector('[data-act="export"]')?.addEventListener("click", () =>
      this.dispatchEvent(
        new CustomEvent("export-click", { bubbles: true, composed: true }),
      ),
    );
    this.querySelector('[data-act="refresh-ltp"]')?.addEventListener(
      "click",
      () =>
        this.dispatchEvent(
          new CustomEvent("refresh-ltp", { bubbles: true, composed: true }),
        ),
    );
    this.querySelector('[data-act="settings"]')?.addEventListener("click", () =>
      this.dispatchEvent(
        new CustomEvent("open-settings", { bubbles: true, composed: true }),
      ),
    );
  }
}

customElements.define("app-toolbar", AppToolbar);
