/**
 * <app-position-table> — Two-line Position Manager grid with pinned #/Symbol,
 * inline SL badges, share-of-total bars, and copy/edit actions.
 *
 * Properties:
 * - data: { rows: Array<Object>, visibleColumns: string[], sortRule?: { column: string, dir: 'asc'|'desc' } }
 *
 * Custom Events:
 * - open-trade: { detail: { id } }
 * - sort-change: { detail: { column, dir } }
 * - inline-edit-sl: { detail: { id, currentSl } }
 * - inline-edit-cmp: { detail: { symbol, cmp } }
 * - open-delta-details: { detail: { symbol, details } }
 */
import { PM_GRID_COLUMNS } from "../core/columns-config.js";
import "./app-current-sl-dialog.js";
import { copyText } from "../utils/clipboard.js";
import { showNotification } from "../utils/notifications.js";
import { formatDateDisplay } from "../core/formatters.js";
import {
  formatPositionCell,
  formatPositionSymbolCell,
  positionCellBackground,
} from "./position-table-format.js";

class AppPositionTable extends HTMLElement {
  set data({ rows = [], visibleColumns = [], sortRule }) {
    this._rows = rows;
    this._visibleColumns = visibleColumns;
    this._sortRule = sortRule || { column: "date", dir: "asc" };
    this.render();
  }

  render() {
    const rows = this._rows || [];
    const visible = this._visibleColumns || [];
    const activeSort = this._sortRule || { column: "date", dir: "asc" };
    const showSno = visible.includes("sno");
    const cols = PM_GRID_COLUMNS.filter(
      (c) => c.key !== "sno" && visible.includes(c.key),
    );
    const symbolLeft = showSno ? "left-12" : "left-0";
    const nonSortable = new Set(["tags", "recentNote"]);
    const sortArrow = (key) =>
      activeSort.column === key
        ? `<span class="ml-1 text-[10px]">${activeSort.dir === "asc" ? "↑" : "↓"}</span>`
        : "";
    const totals = {
      exposure: rows.reduce(
        (s, r) => s + Math.max(0, Number(r.exposure || 0)),
        0,
      ),
      negRisk: rows.reduce(
        (s, r) => (r.openRisk < 0 ? s + Math.abs(Number(r.openRisk)) : s),
        0,
      ),
    };

    const headCols = cols
      .map((c) => {
        const align =
          c.align === "right"
            ? "text-right"
            : c.align === "center"
              ? "text-center"
              : "text-left";
        const sortable = !nonSortable.has(c.key);
        const sortAttr = sortable
          ? ` data-sort="${c.key}" class="${align} !h-auto !py-2 !px-3 align-middle cursor-pointer hover:bg-sand-4"`
          : ` class="${align} !h-auto !py-2 !px-3 align-middle"`;
        const caption = c.caption
          ? `<div class="text-[11px] font-normal text-gray-11 leading-4">${c.caption}</div>`
          : "";
        return `<th${sortAttr}>${c.label}${sortable ? sortArrow(c.key) : ""}${caption}</th>`;
      })
      .join("");

    const bodyRows = rows.length
      ? rows
          .map((r) => {
            const cells = cols
              .map((c) => {
                const align =
                  c.align === "right"
                    ? "text-right"
                    : c.align === "center"
                      ? "text-center"
                      : "text-left";
                const mono = c.mono ? "font-mono-num" : "";
                const bg = positionCellBackground(r, c.key);
                return `<td class="${align} ${mono} !h-14 !py-1.5 !px-3 align-middle"${bg ? ` style="background-color:${bg}"` : ""}>${formatPositionCell(r, c.key, totals)}</td>`;
              })
              .join("");

            return `<tr data-trade-row tabindex="-1">
              ${showSno ? `<td class="cj-sticky-left left-0 w-12 !h-14 !px-2 text-center font-mono-num text-gray-11 align-middle">${r.sno}</td>` : ""}
              <td class="cj-sticky-left ${symbolLeft} !h-14 !py-1.5 !px-3 text-left align-middle">${formatPositionSymbolCell(r)}</td>
              ${cells}
            </tr>`;
          })
          .join("")
      : `<tr><td colspan="${cols.length + 2}" class="text-center py-10 text-gray-11">No matching positions found.</td></tr>`;

    this.innerHTML = `
      <div class="cj-grid-wrap h-[calc(100dvh-205px)] rounded-sm">
        <table class="cj-grid">
          <thead>
            <tr>
              ${showSno ? `<th data-sort="sno" class="cj-sticky-left left-0 w-12 !h-auto !py-2 !px-2 text-center align-middle cursor-pointer hover:bg-sand-4">#${sortArrow("sno")}</th>` : ""}
              <th data-sort="symbol" class="cj-sticky-left ${symbolLeft} !h-auto !py-2 !px-3 text-left align-middle cursor-pointer hover:bg-sand-4">
                Symbol${sortArrow("symbol")}
                <div class="text-[11px] font-normal text-gray-11 leading-4">Type, Timeframe, Seg</div>
              </th>
              ${headCols}
            </tr>
          </thead>
          <tbody>${bodyRows}</tbody>
        </table>
      </div>
    `;

    this.wireEvents(rows);
  }

  wireEvents(rows) {
    this.querySelectorAll("thead [data-sort]").forEach((el) => {
      el.addEventListener("click", () => {
        const column = el.dataset.sort;
        const current = this._sortRule || { column: "date", dir: "asc" };
        let next;
        if (column === "date") {
          next = {
            column: "date",
            dir:
              current.column === "date" && current.dir === "asc"
                ? "desc"
                : "asc",
          };
        } else if (current.column !== column) {
          next = { column, dir: "asc" };
        } else if (current.dir === "asc") {
          next = { column, dir: "desc" };
        } else {
          next = { column: "date", dir: "asc" };
        }
        this.dispatchEvent(
          new CustomEvent("sort-change", {
            bubbles: true,
            composed: true,
            detail: next,
          }),
        );
      });
    });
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
            detail: { symbol: row.symbol, details: row.deltaChangeDetails },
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

customElements.define("app-position-table", AppPositionTable);
