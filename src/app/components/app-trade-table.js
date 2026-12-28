/**
 * <app-trade-table> — Dense AG-Grid-style table with pinned left/right columns and inline SL/CMP edit.
 *
 * Properties:
 * - data: { mode: 'trade'|'pm', rows: Array<Object>, visibleColumns: string[] }
 *
 * Custom Events:
 * - open-trade: { detail: { id } }
 * - selection-change: { detail: { ids } }
 * - inline-edit-sl: { detail: { id, currentSl } }
 * - inline-edit-cmp: { detail: { symbol, cmp } }
 * - open-delta-details: { detail: { symbol, details } }
 */
import { TRADE_GRID_COLUMNS, PM_GRID_COLUMNS } from "../core/columns-config.js";
import "./app-current-sl-dialog.js";
import { copyText } from "../utils/clipboard.js";
import { showNotification } from "../utils/notifications.js";
import { esc, formatDateDisplay, formatINR } from "../core/formatters.js";
import {
  cellBackground,
  formatTableCell,
  pnlCls,
} from "./trade-table-format.js";

class AppTradeTable extends HTMLElement {
  constructor() {
    super();
    this._selected = new Set();
  }

  set data({ mode = "trade", rows = [], visibleColumns = [] }) {
    this._mode = mode;
    this._rows = rows;
    this._visibleColumns = visibleColumns;
    this.render();
  }

  render() {
    const mode = this._mode || "trade";
    const rows = this._rows || [];
    const catalog = mode === "pm" ? PM_GRID_COLUMNS : TRADE_GRID_COLUMNS;
    const cols = catalog.filter(
      (c) => c.key !== "sno" && this._visibleColumns.includes(c.key),
    );
    const showSno = this._visibleColumns.includes("sno");
    const symbolLeft =
      mode === "trade"
        ? showSno
          ? "left-[84px]"
          : "left-9"
        : showSno
          ? "left-12"
          : "left-0";
    const showRightNet = mode === "trade";
    const maxHeightCls =
      mode === "pm" ? "h-[calc(100dvh-205px)]" : "h-[calc(100dvh-105px)]";

    const headCols = cols
      .map((c) => {
        const align =
          c.align === "right"
            ? "text-right"
            : c.align === "center"
              ? "text-center"
              : "text-left";
        return `<th class="${align}">${c.label}</th>`;
      })
      .join("");

    const bodyRows = rows.length
      ? rows
          .map((r) => {
            const symCls =
              r.outcome === "open" ? "text-gray-12" : pnlCls(r.netProfit);
            const rowCls =
              mode === "trade" && r.openQty > 0 ? "cj-row-open" : "";
            const cells = cols
              .map((c) => {
                const align =
                  c.align === "right"
                    ? "text-right"
                    : c.align === "center"
                      ? "text-center"
                      : "text-left";
                const mono = c.mono ? "font-mono-num" : "";
                const backgroundColor = cellBackground(r, c.key, mode);
                return `<td class="${align} ${mono}"${backgroundColor ? ` style="background-color:${backgroundColor}"` : ""}>${formatTableCell(r, c.key)}</td>`;
              })
              .join("");

            return `
        <tr class="${rowCls}" data-trade-row tabindex="-1">
          ${mode === "trade" ? `<td class="cj-sticky-left left-0 w-9 text-center"><input type="checkbox" data-sel="${r.id}" ${this._selected.has(r.id) ? "checked" : ""} class="accent-[var(--gold-9)]" /></td>` : ""}
          ${showSno ? `<td class="cj-sticky-left ${mode === "trade" ? "left-9" : "left-0"} w-12 text-right font-mono-num text-gray-11">${r.sno}</td>` : ""}
          <td class="cj-sticky-left ${symbolLeft} min-w-[120px] font-medium">
            <button data-open="${r.id}" class="relative inline-block pr-5 underline hover:opacity-80 ${symCls}">${esc(r.symbol)}${r.segment === "Future" ? `<span class="absolute right-0 top-0 text-[9px] leading-none text-gray-11 no-underline" title="Futures - ${esc(r.future)}">${esc(r.future)}</span>` : ""}</button>
          </td>
          ${cells}
          ${showRightNet ? `<td class="cj-sticky-right text-right font-mono-num font-medium min-w-[105px] ${pnlCls(r.netProfit)}">${formatINR(r.netProfit, 0)}</td>` : ""}
        </tr>
      `;
          })
          .join("")
      : `<tr><td colspan="${cols.length + 4}" class="text-center py-10 text-gray-11">No matching trades found.</td></tr>`;

    this.innerHTML = `
      <div class="cj-grid-wrap ${maxHeightCls} rounded-sm">
        <table class="cj-grid">
          <thead>
            <tr>
              ${mode === "trade" ? `<th class="cj-sticky-left left-0 w-9 text-center"><input type="checkbox" data-sel-all class="accent-[var(--gold-9)]" /></th>` : ""}
              ${showSno ? `<th class="cj-sticky-left ${mode === "trade" ? "left-9" : "left-0"} w-12 text-center">#</th>` : ""}
              <th class="cj-sticky-left ${symbolLeft} min-w-[120px] text-center">Symbol</th>
              ${headCols}
              ${showRightNet ? `<th class="cj-sticky-right text-right min-w-[105px]">Net Profit</th>` : ""}
            </tr>
          </thead>
          <tbody>${bodyRows}</tbody>
        </table>
      </div>
    `;

    this.querySelector("tbody")?.addEventListener("click", (event) => {
      event.target.closest("[data-trade-row]")?.focus({ preventScroll: true });
    });
    this.querySelectorAll("[data-open]").forEach((el) => {
      el.addEventListener("click", () =>
        this.dispatchEvent(
          new CustomEvent("open-trade", {
            bubbles: true,
            composed: true,
            detail: { id: el.dataset.open },
          }),
        ),
      );
    });
    this.querySelectorAll("[data-delta-details]").forEach((el) => {
      el.addEventListener("click", () => {
        const row = rows.find((item) => item.id === el.dataset.deltaDetails);
        if (!row?.deltaChangeDetails) return;
        this.dispatchEvent(
          new CustomEvent("open-delta-details", {
            bubbles: true,
            composed: true,
            detail: {
              symbol: row.symbol,
              details: row.deltaChangeDetails,
            },
          }),
        );
      });
    });
    this.querySelector("[data-sel-all]")?.addEventListener("change", (e) => {
      this._selected = e.target.checked
        ? new Set(rows.map((r) => r.id))
        : new Set();
      this.render();
      this.dispatchEvent(
        new CustomEvent("selection-change", {
          bubbles: true,
          composed: true,
          detail: { ids: [...this._selected] },
        }),
      );
    });
    this.querySelectorAll("[data-sel]").forEach((el) => {
      el.addEventListener("change", (e) => {
        if (e.target.checked) this._selected.add(el.dataset.sel);
        else this._selected.delete(el.dataset.sel);
        this.dispatchEvent(
          new CustomEvent("selection-change", {
            bubbles: true,
            composed: true,
            detail: { ids: [...this._selected] },
          }),
        );
      });
    });
    this.querySelectorAll("[data-copy-value]").forEach((el) => {
      el.addEventListener("click", async (event) => {
        if (el.hasAttribute("data-edit-sl") && event.detail > 1) return;
        try {
          const value = el.dataset.copyValue?.replaceAll(",", "");
          await copyText(value);
          showNotification(`${value} copied to clipboard.`, "success");
        } catch (error) {
          console.error("Could not copy value", error);
        }
      });
    });
    this.querySelectorAll("[data-edit-sl]").forEach((el) => {
      el.addEventListener("dblclick", () => {
        const row = rows.find((item) => item.id === el.dataset.editSl);
        if (!row) return;
        const editor = document.createElement("app-current-sl-dialog");
        editor.addEventListener(
          "save-current-sl",
          (event) => {
            this.dispatchEvent(
              new CustomEvent("inline-edit-sl", {
                bubbles: true,
                composed: true,
                detail: event.detail,
              }),
            );
          },
          { once: true },
        );
        this.appendChild(editor);
        editor.open(row);
      });
    });
    this.querySelectorAll("[data-edit-cmp]").forEach((el) => {
      el.addEventListener("click", () => {
        const source =
          el.dataset.source === "override"
            ? "LTP override"
            : el.dataset.source === "api"
              ? "API LTP"
              : el.dataset.source === "importedQuote"
                ? "Imported LTP"
                : "Average entry fallback";
        const next = window.prompt(
          `Current CMP for ${el.dataset.editCmp}: ₹${el.dataset.val}\nSource: ${source}\nDate: ${formatDateDisplay(el.dataset.date)}\n\nEnter a new CMP (₹):`,
          el.dataset.val,
        );
        if (next !== null && !Number.isNaN(Number(next))) {
          this.dispatchEvent(
            new CustomEvent("inline-edit-cmp", {
              bubbles: true,
              composed: true,
              detail: { symbol: el.dataset.editCmp, cmp: Number(next) },
            }),
          );
        }
      });
    });
  }
}

customElements.define("app-trade-table", AppTradeTable);
