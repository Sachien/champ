/**
 * <app-trade-detail-modal> — Trade Detail inspection modal (/trade/:tradeId equivalent).
 *
 * Methods:
 * - open(trade, { hasPrev, hasNext }): opens detail modal for a computed trade
 *
 * Custom Events:
 * - nav-trade: { detail: { dir: 'prev'|'next' } }
 * - edit-trade: { detail: { trade } }
 * - archive-trade: { detail: { id, archived } }
 * - delete-trade: { detail: { id } }
 * - add-leg: { detail: { tradeId, leg } }
 * - delete-leg: { detail: { tradeId, legId } }
 * - add-note: { detail: { tradeId, text } }
 */
import {
  esc,
  formatINR,
  formatPrice,
  formatR,
} from "../core/formatters.js";
import {
  bindTradeLegForm,
  renderTradeLegForm,
} from "./trade-detail-leg-form.js";
import {
  renderLegRows,
  renderTradeNotes,
  renderTradeStatus,
} from "./trade-detail-rows.js";

class AppTradeDetailModal extends HTMLElement {
  open(trade, nav = { hasPrev: false, hasNext: false }) {
    this._trade = trade;
    this._nav = nav;
    this.render();
  }

  close() {
    this._trade = null;
    this.innerHTML = "";
  }

  get currentTradeId() {
    return this._trade?.id || null;
  }

  render() {
    const t = this._trade;
    if (!t) return;
    const pnlCls =
      t.netProfit > 0
        ? "cj-pnl-pos"
        : t.netProfit < 0
          ? "cj-pnl-neg"
          : "text-gray-12";

    const legsHtml = renderLegRows(t);
    const notesHtml = renderTradeNotes(t);

    this.innerHTML = `
      <div class="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-3" data-backdrop>
        <div class="w-full max-w-5xl rounded-lg border border-gray-6 bg-gray-2 p-5 shadow-lg text-gray-12 max-h-[94dvh] overflow-y-auto space-y-4">
          <div class="flex flex-wrap items-center justify-between gap-2 border-b border-gray-6 pb-3">
            <div>
              <div class="flex items-center gap-2">
                <h2 class="text-xl font-bold ${pnlCls}">${esc(t.symbol)}</h2>
                ${renderTradeStatus(t)}
              </div>
            </div>
            <div class="ml-auto flex flex-wrap items-center justify-end gap-1.5">
              <button data-act="edit" class="h-8 px-2.5 rounded border border-gray-7 bg-gray-1 hover:bg-gray-a4 text-xs font-medium">Edit</button>
              <button data-act="archive" class="h-8 px-2.5 rounded border border-gray-7 bg-gray-1 hover:bg-gray-a4 text-xs font-medium">${t.archived ? "Unarchive" : "Archive"}</button>
              <button data-act="delete" type="button" title="Delete trade" aria-label="Delete trade" class="inline-flex h-8 w-8 items-center justify-center rounded border border-gray-7 bg-gray-1 hover:bg-red-3">
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="var(--red-9)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="h-4 w-4" aria-hidden="true"><path d="M3 6h18"></path><path d="M8 6V4h8v2"></path><path d="m19 6-1 14H6L5 6"></path><path d="M10 11v6"></path><path d="M14 11v6"></path></svg>
              </button>
              <button data-nav="prev" ${!this._nav.hasPrev ? "disabled" : ""} class="h-8 px-2.5 rounded border border-gray-7 bg-gray-1 hover:bg-gray-a4 text-xs disabled:opacity-40">Previous</button>
              <button data-nav="next" ${!this._nav.hasNext ? "disabled" : ""} class="h-8 px-2.5 rounded border border-gray-7 bg-gray-1 hover:bg-gray-a4 text-xs disabled:opacity-40">Next</button>
              <button data-close class="w-8 h-8 rounded hover:bg-gray-a4 text-gray-11">✕</button>
            </div>
          </div>

          <div class="grid grid-cols-2 sm:grid-cols-5 gap-2">
            <div class="p-2.5 rounded border border-gray-6 bg-gray-1"><div class="text-[11px] text-gray-11">Avg. Entry Price</div><div class="font-mono-num font-semibold">${formatPrice(t.entry)}</div></div>
            <div class="p-2.5 rounded border border-gray-6 bg-gray-1"><div class="text-[11px] text-gray-11">Avg. Exit Price</div><div class="font-mono-num font-semibold">${formatPrice(t.exitPrice)}</div></div>
            <div class="p-2.5 rounded border border-gray-6 bg-gray-1"><div class="text-[11px] text-gray-11">Stoploss</div><div class="font-mono-num font-semibold">${formatPrice(t.sl)}</div></div>
            <div class="p-2.5 rounded border border-gray-6 bg-gray-1"><div class="text-[11px] text-gray-11">RPT</div><div class="font-mono-num font-semibold">${formatINR(t.rpt)}</div></div>
            <div class="p-2.5 rounded border border-gray-6 bg-gray-1"><div class="text-[11px] text-gray-11">Position Size</div><div class="font-mono-num font-semibold">${formatINR(t.positionSize)}</div></div>
          </div>

          <div class="rounded border border-gray-6 bg-gray-1 p-3 space-y-3">
            <div class="flex items-center justify-between"><h3 class="text-sm font-semibold">Orders / Legs</h3><span class="text-xs font-mono-num ${pnlCls}">Net Profit: ${formatINR(t.netProfit)} (${t.rr !== null ? formatR(t.rr) : "Open"})</span></div>
            <div class="overflow-x-auto">
              <table class="w-full border-collapse">
                <thead><tr class="bg-gray-3 text-[11px] text-gray-11 text-left"><th class="p-2">Type</th><th class="p-2">Date</th><th class="p-2 text-right">Price</th><th class="p-2 text-right">Qty</th><th class="p-2 text-right">Charges</th><th class="p-2 text-right">Profit</th><th class="p-2 text-right">R</th><th class="p-2 text-right">Action</th></tr></thead>
                <tbody>${legsHtml}</tbody>
              </table>
            </div>
            ${renderTradeLegForm(t)}
          </div>

          <div class="rounded border border-gray-6 bg-gray-1 p-3 space-y-2">
            <h3 class="text-sm font-semibold">Notes</h3>
            <form data-note-form class="flex gap-2">
              <input name="text" type="text" placeholder="Add execution note or post-trade review…" required class="flex-1 h-8 px-2.5 rounded border border-gray-7 bg-gray-1 text-xs" />
              <button type="submit" class="h-8 px-3 rounded border border-gray-7 hover:bg-gray-a4 text-xs font-medium">Add Note</button>
            </form>
            <div class="space-y-1.5">${notesHtml}</div>
          </div>
        </div>
      </div>
    `;

    this.querySelector("[data-close]").addEventListener("click", () =>
      this.close(),
    );
    this.querySelector("[data-backdrop]").addEventListener("click", (e) => {
      if (e.target === e.currentTarget) this.close();
    });
    this.querySelector('[data-act="edit"]').addEventListener("click", () =>
      this.dispatchEvent(
        new CustomEvent("edit-trade", {
          bubbles: true,
          composed: true,
          detail: { trade: t },
        }),
      ),
    );
    this.querySelector('[data-act="archive"]').addEventListener("click", () =>
      this.dispatchEvent(
        new CustomEvent("archive-trade", {
          bubbles: true,
          composed: true,
          detail: { id: t.id, archived: !t.archived },
        }),
      ),
    );
    this.querySelector('[data-act="delete"]').addEventListener("click", () => {
      if (
        !window.confirm(
          `Delete ${t.symbol} from the journal? This cannot be undone.`,
        )
      )
        return;
      this.dispatchEvent(
        new CustomEvent("delete-trade", {
          bubbles: true,
          composed: true,
          detail: { id: t.id },
        }),
      );
      this.close();
    });
    this.querySelectorAll("[data-nav]").forEach((b) =>
      b.addEventListener("click", () =>
        this.dispatchEvent(
          new CustomEvent("nav-trade", {
            bubbles: true,
            composed: true,
            detail: { dir: b.dataset.nav },
          }),
        ),
      ),
    );
    this.querySelectorAll("[data-del-leg]").forEach((b) =>
      b.addEventListener("click", () =>
        this.dispatchEvent(
          new CustomEvent("delete-leg", {
            bubbles: true,
            composed: true,
            detail: { tradeId: t.id, legId: b.dataset.delLeg },
          }),
        ),
      ),
    );
    bindTradeLegForm(
      this.querySelector("[data-leg-form]"),
      t,
      (leg, clearFuture) =>
        this.dispatchEvent(
        new CustomEvent("add-leg", {
          bubbles: true,
          composed: true,
          detail: { tradeId: t.id, leg, clearFuture },
        }),
      ),
    );
    this.querySelector("[data-note-form]").addEventListener("submit", (e) => {
      e.preventDefault();
      const f = e.currentTarget;
      this.dispatchEvent(
        new CustomEvent("add-note", {
          bubbles: true,
          composed: true,
          detail: { tradeId: t.id, text: f.text.value },
        }),
      );
    });
  }
}

customElements.define("app-trade-detail-modal", AppTradeDetailModal);
