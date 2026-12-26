/**
 * <app-trade-modal> — "+ New Trade" / "Edit Trade" 4-section dialog with live risk & charges calculator.
 *
 * Methods:
 * - openCreate(symbols): opens blank New Trade dialog
 * - openEdit(trade, symbols): opens Edit dialog for an existing trade
 *
 * Custom Events:
 * - save-trade: { detail: { mode: 'create'|'edit', tradeId?: string, payload } }
 */
import { esc, todayISO } from "../core/formatters.js";
import { calculateBrokerage } from "../utils/trades.js";
import { bindTradeModalCalculations } from "./trade-modal-calculations.js";
import { bindSymbolSuggestions } from "./trade-modal-symbol-suggestions.js";

const FUTURE_OPTIONS = [
  ["", "Cash"],
  ...Array.from({ length: 12 }, (_, month) => [
    new Date(2000, month).toLocaleString("en", { month: "short" }),
    new Date(2000, month).toLocaleString("en", { month: "short" }),
  ]),
];

const currentMonth = () => FUTURE_OPTIONS[new Date().getMonth() + 1][0];

function closestSegment(trade, leg) {
  const savedCharges = Number(leg.charges || 0);
  const side = trade.type === "Long" ? "buy" : "sell";
  const qty = Number(leg.qty || trade.quantity || 0);
  const price = Number(leg.price || trade.entry || 0);
  const amount = (segment) => calculateBrokerage(segment, side, qty, price);
  return Math.abs(savedCharges - amount("eq")) <
    Math.abs(savedCharges - amount("fut"))
    ? "eq"
    : "fut";
}

class AppTradeModal extends HTMLElement {
  openCreate(symbols = []) {
    this._mode = "create";
    this._tradeId = null;
    this._symbols = symbols;
    this._initial = {
      date: todayISO(),
      type: "Long",
      timeframe: "Daily",
      symbol: "",
      future: currentMonth(),
      seg: "fut",
      price: "",
      sl: "",
      qty: "",
      charges: "",
      tags: "",
      note: "",
    };
    this.render();
  }

  openEdit(trade, symbols = []) {
    this._mode = "edit";
    this._tradeId = trade.id;
    this._symbols = symbols;
    const firstLeg = trade.legs?.[0] || {};
    this._initial = {
      date: firstLeg.date || trade.date || todayISO(),
      type: trade.type || "Long",
      timeframe: trade.timeframe || "Daily",
      symbol: trade.symbol || "",
      future: trade.future,
      seg: closestSegment(trade, firstLeg),
      price: firstLeg.price || trade.entry || "",
      sl: trade.initialSl || trade.sl || "",
      qty: firstLeg.qty || trade.quantity || "",
      charges: firstLeg.charges ?? 0,
      tags: (trade.tags || []).join(", "),
      note: "",
    };
    this.render();
  }

  close() {
    this._cleanupSymbolSuggestions?.();
    this._cleanupSymbolSuggestions = null;
    this.innerHTML = "";
  }

  render() {
    this._cleanupSymbolSuggestions?.();
    this._cleanupSymbolSuggestions = null;
    const v = this._initial;
    const isEdit = this._mode === "edit";

    this.innerHTML = `
      <div class="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" data-backdrop>
        <div class="w-full max-w-4xl rounded-lg border border-gray-6 bg-gray-2 p-6 shadow-lg text-gray-12 max-h-[92dvh] overflow-y-auto">
          <div class="flex items-center justify-between border-b border-gray-6 pb-3 mb-4">
            <h2 class="text-lg font-semibold">${isEdit ? `Edit Trade (${esc(v.symbol)})` : "New Trade"}</h2>
            <button data-close class="w-8 h-8 rounded-md hover:bg-gray-a4 text-gray-11">✕</button>
          </div>
          <form data-form class="space-y-4">
            <div class="grid grid-cols-2 sm:grid-cols-5 gap-3">
              <label class="text-xs font-medium text-gray-11">Date*
                <input name="date" type="date" required value="${esc(v.date)}" class="mt-1 w-full h-9 px-2.5 rounded-md border border-gray-7 bg-gray-1 text-sm text-gray-12 font-mono-num" />
              </label>
              <label class="text-xs font-medium text-gray-11">Type*
                <select name="type" class="mt-1 w-full h-9 px-2.5 rounded-md border border-gray-7 bg-gray-1 text-sm text-gray-12">
                  <option value="Long" ${v.type === "Long" ? "selected" : ""}>Long</option>
                  <option value="Short" ${v.type === "Short" ? "selected" : ""}>Short</option>
                </select>
              </label>
              <label class="text-xs font-medium text-gray-11">Timeframe*
                <select name="timeframe" class="mt-1 w-full h-9 px-2.5 rounded-md border border-gray-7 bg-gray-1 text-sm text-gray-12">
                  <option value="Daily" ${v.timeframe === "Daily" ? "selected" : ""}>Daily</option>
                  <option value="Weekly" ${v.timeframe === "Weekly" ? "selected" : ""}>Weekly</option>
                </select>
              </label>
              <div class="text-xs font-medium text-gray-11">
                <label for="trade-symbol">Symbol*</label>
                <div class="relative mt-1">
                  <input id="trade-symbol" name="symbol" type="text" autocomplete="off" autocorrect="off" autocapitalize="characters" spellcheck="false" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="symbol-suggestions" required value="${esc(v.symbol)}" placeholder="e.g. INFY" class="w-full h-9 pl-2.5 pr-10 rounded-md border border-gray-7 bg-gray-1 text-sm text-gray-12 uppercase" />
                  <button data-search-symbols type="button" aria-label="Search symbols online" aria-pressed="false" title="Search symbols online" class="absolute right-1 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded border border-gray-7 bg-gray-1 text-gray-11 hover:bg-gray-a4">
                    <svg aria-hidden="true" viewBox="0 0 20 20" class="h-4 w-4" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="8.5" cy="8.5" r="5.5"></circle><path d="m13 13 4 4"></path></svg>
                  </button>
                  <ul id="symbol-suggestions" role="listbox" class="absolute left-0 right-0 top-full z-10 max-h-48 overflow-y-auto rounded-md border border-gray-6 bg-gray-2 shadow-lg" hidden></ul>
                  <div data-symbol-search-status role="status" class="absolute left-0 right-0 top-full z-10 rounded-md border border-gray-6 bg-gray-2 px-2.5 py-2 text-xs text-gray-11 shadow-lg" hidden></div>
                </div>
              </div>
              <label class="text-xs font-medium text-gray-11">Quantity*
                <input name="qty" type="number" min="1" step="1" required value="${esc(v.qty)}" placeholder="100" class="mt-1 w-full h-9 px-2.5 rounded-md border border-gray-7 bg-gray-1 text-sm text-gray-12 font-mono-num" />
              </label>
            </div>

            <div class="grid grid-cols-2 sm:grid-cols-3 gap-3 p-3 rounded-md bg-gray-1 border border-gray-6">
              <label class="text-xs font-medium text-gray-11">Price*
                <input name="price" type="number" step="0.01" required value="${esc(v.price)}" placeholder="0.00" class="mt-1 w-full h-9 px-2.5 rounded-md border border-gray-7 bg-gray-1 text-sm text-gray-12 font-mono-num" />
              </label>
              <div class="text-xs text-gray-11">RPT<div data-calc="rpt" class="mt-2 text-sm font-mono-num font-semibold text-gray-12">—</div></div>
              <div class="text-xs text-gray-11">Position Size<div data-calc="size" class="mt-2 text-sm font-mono-num font-semibold text-gray-12">—</div></div>
            </div>

            <div class="grid grid-cols-2 sm:grid-cols-3 gap-3 p-3 rounded-md bg-gray-1 border border-gray-6">
              <label class="text-xs font-medium text-gray-11">Stoploss*
                <input name="sl" type="number" step="0.01" required value="${esc(v.sl)}" placeholder="0.00" class="mt-1 w-full h-9 px-2.5 rounded-md border border-gray-7 bg-gray-1 text-sm text-gray-12 font-mono-num" />
              </label>
              <div class="text-xs text-gray-11">Stoploss %<div data-calc="slPct" class="mt-2 text-sm font-mono-num font-semibold text-gray-12">—</div></div>
              <label class="text-xs font-medium text-gray-11">New Open Risk
                <input name="openRisk" type="number" step="0.01" placeholder="e.g. -1000" title="Negative values represent loss risk; positive values lock in gains." class="mt-1 w-full h-9 px-2.5 rounded-md border border-gray-7 bg-gray-1 text-sm text-gray-12 font-mono-num" />
              </label>
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-3 gap-3 p-3 rounded-md bg-gray-1 border border-gray-6 items-end">
              <label class="text-xs font-medium text-gray-11">Charges*
                <input name="charges" type="number" step="0.01" value="${esc(v.charges)}" placeholder="Auto or manual" class="mt-1 w-full h-9 px-2.5 rounded-md border border-gray-7 bg-gray-1 text-sm text-gray-12 font-mono-num" />
              </label>
              <div class="text-xs text-gray-11">Charges Calculator
                <div class="mt-1.5 flex items-center gap-3 text-xs text-gray-12">
                  <label class="flex items-center gap-1"><input type="radio" name="seg" value="eq" ${v.seg === "eq" ? "checked" : ""} /> Equity</label>
                  <label class="flex items-center gap-1"><input type="radio" name="seg" value="fut" ${v.seg === "fut" ? "checked" : ""} /> Futures</label>
                </div>
              </div>
              <label class="text-xs font-medium text-gray-11">Expiry
                <select name="future" class="mt-1 w-full h-9 px-2.5 rounded-md border border-gray-7 bg-gray-1 text-sm text-gray-12">
                  ${FUTURE_OPTIONS.map(
                    ([value, label]) =>
                      `<option value="${esc(value)}" ${v.future === value ? "selected" : ""}>${esc(label)}</option>`,
                  ).join("")}
                </select>
              </label>
            </div>

            <section class="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3 rounded-md bg-gray-1 border border-gray-6">
              <label class="text-xs font-medium text-gray-11">Tags
                <input name="tags" type="text" value="${esc(v.tags)}" placeholder="Breakout, Leader" class="mt-1 w-full h-9 px-2.5 rounded-md border border-gray-7 bg-gray-1 text-sm text-gray-12" />
              </label>
              <label class="text-xs font-medium text-gray-11">Note
                <textarea name="note" rows="3" placeholder="Add a note about this trade" class="mt-1 w-full px-2.5 py-2 rounded-md border border-gray-7 bg-gray-1 text-sm text-gray-12">${esc(v.note)}</textarea>
              </label>
            </section>

            <div class="flex justify-end gap-2 pt-2">
              <button type="button" data-close class="h-9 px-4 rounded-md border border-gray-7 hover:bg-gray-a4 text-sm font-medium">Cancel</button>
              <button type="submit" class="h-9 px-5 rounded-md bg-accent-9 hover:opacity-90 text-sm font-medium text-white">${isEdit ? "Save Changes" : "Create"}</button>
            </div>
          </form>
        </div>
      </div>
    `;

    const form = this.querySelector("[data-form]");
    this._cleanupSymbolSuggestions = bindSymbolSuggestions(
      form.symbol,
      this.querySelector("[data-search-symbols]"),
      this.querySelector("#symbol-suggestions"),
      this.querySelector("[data-symbol-search-status]"),
      this._symbols,
    );
    form.symbol.focus();
    bindTradeModalCalculations(form, this, this._mode, currentMonth);

    this.querySelectorAll("[data-close]").forEach((b) =>
      b.addEventListener("click", () => this.close()),
    );
    this.querySelector("[data-backdrop]").addEventListener("click", (e) => {
      if (e.target === e.currentTarget) this.close();
    });

    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const symbol = form.symbol.value.trim().toUpperCase();
      const tags = form.tags.value
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
      const payload = {
        symbol,
        type: form.type.value,
        timeframe: form.timeframe.value,
        future: form.future.value,
        initialSl: Number(form.sl.value),
        currentSl: Number(form.sl.value),
        tags,
        note: form.note.value.trim(),
        date: form.date.value,
        price: Number(form.price.value),
        qty: Number(form.qty.value),
        charges: Number(form.charges.value || 0),
      };
      this.dispatchEvent(
        new CustomEvent("save-trade", {
          bubbles: true,
          composed: true,
          detail: { mode: this._mode, tradeId: this._tradeId, payload },
        }),
      );
      this.close();
    });
  }
}

customElements.define("app-trade-modal", AppTradeModal);
