/**
 * <app-trade-charts-grid> — Paginated grid of <app-chart-widget> cards with footer pagination.
 *
 * Properties:
 * - data: { rows: Array<Object>, peek: boolean, page: number, pageSize?: number }
 */
import "./app-chart-widget.js";

class AppTradeChartsGrid extends HTMLElement {
  constructor() {
    super();
    this._page = 1;
  }

  set data({ rows = [], peek = false, pageSize = 12 }) {
    this._rows = rows;
    this._peek = peek;
    this._pageSize = pageSize;
    const totalPages = Math.max(1, Math.ceil(rows.length / pageSize));
    if (this._page > totalPages) this._page = 1;
    this.render();
  }

  render() {
    const rows = this._rows || [];
    const pageSize = this._pageSize || 12;
    const total = rows.length;
    const totalPages = Math.max(1, Math.ceil(total / pageSize));
    const startIdx = (this._page - 1) * pageSize;
    const slice = rows.slice(startIdx, startIdx + pageSize);

    const pageBtns = Array.from({ length: totalPages }, (_, i) => i + 1)
      .map((p) => {
        const cls =
          p === this._page
            ? "bg-gray-4 text-gray-12 font-semibold"
            : "text-gray-11 hover:bg-gray-a4";
        return `<button data-page="${p}" class="w-7 h-7 rounded text-xs ${cls}">${p}</button>`;
      })
      .join("");

    this.innerHTML = `
      <div class="flex flex-col gap-3 pb-4">
        <div data-role="grid" class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3"></div>
        ${total === 0 ? '<div class="py-12 text-center text-sm text-gray-11">No matching trades to chart.</div>' : ""}
        <div class="flex items-center justify-between px-1 pt-2 border-t border-gray-6 text-xs text-gray-11">
          <span>Showing ${total ? startIdx + 1 : 0} to ${Math.min(startIdx + pageSize, total)} of ${total} items</span>
          <div class="flex items-center gap-1">
            <button data-prev class="px-2 h-7 rounded border border-gray-7 hover:bg-gray-a4" ${this._page <= 1 ? "disabled" : ""}>‹</button>
            ${pageBtns}
            <button data-next class="px-2 h-7 rounded border border-gray-7 hover:bg-gray-a4" ${this._page >= totalPages ? "disabled" : ""}>›</button>
          </div>
        </div>
      </div>
    `;

    const grid = this.querySelector('[data-role="grid"]');
    slice.forEach((trade) => {
      const card = document.createElement("app-chart-widget");
      card.config = { trade, peekBars: this._peek ? 10 : 0, compact: true };
      grid.appendChild(card);
    });

    this.querySelectorAll("[data-page]").forEach((b) => {
      b.addEventListener("click", () => {
        this._page = Number(b.dataset.page);
        this.render();
      });
    });
    this.querySelector("[data-prev]")?.addEventListener("click", () => {
      if (this._page > 1) {
        this._page -= 1;
        this.render();
      }
    });
    this.querySelector("[data-next]")?.addEventListener("click", () => {
      if (this._page < totalPages) {
        this._page += 1;
        this.render();
      }
    });
  }
}

customElements.define("app-trade-charts-grid", AppTradeChartsGrid);
