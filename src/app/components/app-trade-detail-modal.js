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
 * - add-leg: { detail: { tradeId, leg } }
 * - delete-leg: { detail: { tradeId, legId } }
 * - add-note: { detail: { tradeId, text } }
 */
import "./app-chart-widget.js";
import {
  esc,
  formatDateDisplay,
  formatINR,
  formatPrice,
  formatR,
  todayISO,
} from "../core/formatters.js";
import { calculateBrokerage } from "../utils/trades.js";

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

    const legsHtml = (t.legs || [])
      .map((l, index) => {
        const sideBadge =
          l.side === "ENTRY"
            ? '<span class="px-1.5 py-0.5 rounded bg-blue-3 text-blue-9 text-[11px] font-semibold">ENTRY</span>'
            : '<span class="px-1.5 py-0.5 rounded bg-orange-3 text-orange-9 text-[11px] font-semibold">EXIT</span>';
        const dir = t.type === "Short" ? -1 : 1;
        const legPnl =
          l.side === "EXIT"
            ? dir * (l.price - t.entry) * l.qty - l.charges
            : -l.charges;
        const legR = l.side === "EXIT" && t.rpt ? legPnl / t.rpt : null;
        return `
        <tr class="border-b border-gray-6 text-xs">
          <td class="py-1.5 px-2">${sideBadge}</td>
          <td class="py-1.5 px-2 font-mono-num">${formatDateDisplay(l.date)}</td>
          <td class="py-1.5 px-2 text-right font-mono-num">${formatPrice(l.price)}</td>
          <td class="py-1.5 px-2 text-right font-mono-num">${formatINR(l.qty)}</td>
          <td class="py-1.5 px-2 text-right font-mono-num">${formatINR(l.charges)}</td>
          <td class="py-1.5 px-2 text-right font-mono-num ${legPnl >= 0 ? "cj-pnl-pos" : "cj-pnl-neg"}">${formatINR(legPnl)}</td>
          <td class="py-1.5 px-2 text-right font-mono-num">${legR !== null ? formatR(legR) : "—"}</td>
          <td class="py-1.5 px-2 text-right">
            ${index > 0 ? `<button data-del-leg="${l.id}" class="text-red-text hover:underline">Delete</button>` : "—"}
          </td>
        </tr>
      `;
      })
      .join("");

    const notesHtml =
      (t.notes || [])
        .map(
          (n) => `
      <div class="p-2.5 rounded border border-gray-6 bg-gray-1 text-xs">
        <div class="text-[11px] text-gray-11 font-mono-num mb-1">${formatDateDisplay(n.date)}</div>
        <div class="text-gray-12">${esc(n.text)}</div>
      </div>
    `,
        )
        .join("") || '<div class="text-xs text-gray-11">No notes yet.</div>';

    this.innerHTML = `
      <div class="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-3" data-backdrop>
        <div class="w-full max-w-5xl rounded-lg border border-gray-6 bg-gray-2 p-5 shadow-lg text-gray-12 max-h-[94dvh] overflow-y-auto space-y-4">
          <div class="flex flex-wrap items-center justify-between gap-2 border-b border-gray-6 pb-3">
            <div>
              <div class="flex items-center gap-2">
                <h2 class="text-xl font-bold ${pnlCls}">${esc(t.symbol)}</h2>
                <span class="px-2 py-0.5 rounded bg-gray-3 text-xs">${esc(t.type)} • ${esc(t.timeframe)}</span>
                <span class="text-xs text-gray-11">${esc(t.name)}</span>
              </div>
            </div>
            <div class="flex flex-wrap items-center gap-1.5">
              <button data-act="edit" class="h-8 px-2.5 rounded border border-gray-7 bg-gray-1 hover:bg-gray-a4 text-xs font-medium">Edit</button>
              <button data-act="archive" class="h-8 px-2.5 rounded border border-gray-7 bg-gray-1 hover:bg-gray-a4 text-xs font-medium">${t.archived ? "Unarchive" : "Archive"}</button>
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

          <div data-chart-slot></div>

          <div class="rounded border border-gray-6 bg-gray-1 p-3 space-y-3">
            <div class="flex items-center justify-between"><h3 class="text-sm font-semibold">Orders / Legs</h3><span class="text-xs font-mono-num ${pnlCls}">Net Profit: ${formatINR(t.netProfit)} (${t.rr !== null ? formatR(t.rr) : "Open"})</span></div>
            <div class="overflow-x-auto">
              <table class="w-full border-collapse">
                <thead><tr class="bg-gray-3 text-[11px] text-gray-11 text-left"><th class="p-2">Type</th><th class="p-2">Date</th><th class="p-2 text-right">Price</th><th class="p-2 text-right">Qty</th><th class="p-2 text-right">Charges</th><th class="p-2 text-right">Profit</th><th class="p-2 text-right">R</th><th class="p-2 text-right">Action</th></tr></thead>
                <tbody>${legsHtml}</tbody>
              </table>
            </div>
            <form data-leg-form class="grid grid-cols-2 sm:grid-cols-7 gap-2 pt-2 border-t border-gray-6">
              <select name="side" class="h-8 px-2 rounded border border-gray-7 bg-gray-1 text-xs"><option value="EXIT">EXIT</option><option value="ENTRY">PYRAMID (ENTRY)</option></select>
              <input name="date" type="date" value="${todayISO()}" required class="h-8 px-2 rounded border border-gray-7 bg-gray-1 text-xs font-mono-num" />
              <input name="price" type="number" step="0.01" placeholder="Price" required class="h-8 px-2 rounded border border-gray-7 bg-gray-1 text-xs font-mono-num" />
              <input name="qty" type="number" min="1" placeholder="Qty" required class="h-8 px-2 rounded border border-gray-7 bg-gray-1 text-xs font-mono-num" />
              <input name="charges" type="number" step="0.01" placeholder="Charges" required class="h-8 px-2 rounded border border-gray-7 bg-gray-1 text-xs font-mono-num" />
              <div class="text-xs text-gray-11">Charges Calculator
                <div class="flex items-center gap-2 mt-1">
                  <label class="flex items-center gap-1"><input type="radio" name="seg" value="eq" checked /> Equity</label>
                  <label class="flex items-center gap-1"><input type="radio" name="seg" value="fut" /> Futures</label>
                </div>
              </div>
              <button type="submit" class="h-8 px-3 rounded bg-accent-9 text-white text-xs font-medium">+ Add Leg</button>
            </form>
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

    const chartEl = document.createElement("app-chart-widget");
    chartEl.config = { trade: t, peekBars: 5, compact: false };
    this.querySelector("[data-chart-slot]").appendChild(chartEl);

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
    const legForm = this.querySelector("[data-leg-form]");
    const qtyInput = legForm.elements.namedItem("qty");
    const legs = t.legs || [];
    const entryQty = legs
      .filter((leg) => leg.side === "ENTRY")
      .reduce((total, leg) => total + Number(leg.qty || 0), 0);
    const exitQty = legs
      .filter((leg) => leg.side === "EXIT")
      .reduce((total, leg) => total + Number(leg.qty || 0), 0);
    const remainingQty = Math.max(0, entryQty - exitQty);
    const validateExitQty = () => {
      const exceedsRemaining =
        legForm.side.value === "EXIT" &&
        qtyInput.value &&
        Number(qtyInput.value) > remainingQty;
      qtyInput.setCustomValidity(
        exceedsRemaining
          ? `Exit quantity cannot exceed the remaining open quantity of ${remainingQty}.`
          : "",
      );
      return !exceedsRemaining;
    };
    const updateCharges = () => {
      if (legForm.seg.value && legForm.qty.value && legForm.price.value) {
        const isBuy = (t.type === "Long") === (legForm.side.value === "ENTRY");
        legForm.charges.value = calculateBrokerage(
          legForm.seg.value,
          isBuy ? "buy" : "sell",
          Number(legForm.qty.value),
          Number(legForm.price.value),
          t.exchange || "NSE",
        );
      }
    };
    legForm.addEventListener("input", () => {
      updateCharges();
      validateExitQty();
    });
    // legForm.addEventListener("change", updateCharges);
    // legForm.addEventListener("input", validateExitQty);
    // legForm.addEventListener("change", validateExitQty);
    updateCharges();
    validateExitQty();

    legForm.addEventListener("submit", (e) => {
      e.preventDefault();
      if (!validateExitQty()) {
        qtyInput.reportValidity();
        return;
      }
      const f = e.currentTarget;
      this.dispatchEvent(
        new CustomEvent("add-leg", {
          bubbles: true,
          composed: true,
          detail: {
            tradeId: t.id,
            leg: {
              side: f.side.value,
              date: f.date.value,
              price: Number(f.price.value),
              qty: Number(f.qty.value),
              charges: Number(f.charges.value || 0),
            },
          },
        }),
      );
    });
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
