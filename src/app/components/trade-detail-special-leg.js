export const FUTURES_TO_CASH = "FUTURES_TO_CASH";
export const ADJUSTMENT = "ADJUSTMENT";

export function renderFuturesExit() {
  return `
    <div data-futures-exit hidden class="col-span-full grid grid-cols-1 sm:grid-cols-2 gap-3">
      ${renderConversionRow("sell", "Sell")}
      ${renderConversionRow("buy", "Buy")}
    </div>`;
}

export function renderAdjustment() {
  return `
    <div data-adjustment hidden class="col-span-full grid grid-cols-1 sm:grid-cols-2 gap-3">
      ${renderConversionRow("adjSell", "Sell")}
      ${renderConversionRow("adjBuy", "Buy")}
      <label class="text-xs text-gray-11">Description
        <input name="description" type="text" list="trade-adjustment-descriptions" placeholder="Choose or enter a description" class="mt-1 h-8 w-full rounded border border-gray-7 bg-gray-1 px-2 text-xs" />
        <datalist id="trade-adjustment-descriptions">
          <option value="Rollover"></option>
          <option value="Intraday buy-sell"></option>
          <option value="Dividend"></option>
        </datalist>
      </label>
    </div>`;
}

function renderConversionRow(prefix, label) {
  return `
    <div class="grid grid-cols-4 items-end gap-2 rounded border border-gray-6 p-2">
      <strong class="pb-2 text-xs">${label}</strong>
      <label class="text-xs text-gray-11">Qty
        <input name="${prefix}Qty" type="number" min="1" step="1" required disabled placeholder="Qty" class="mt-1 h-8 w-full rounded border border-gray-7 bg-gray-1 px-2 text-xs disabled:cursor-not-allowed disabled:opacity-60 disabled:bg-gray-3" />
      </label>
      <label class="text-xs text-gray-11">Price
        <input name="${prefix}Price" type="number" min="0.01" step="0.01" required disabled placeholder="Price" class="mt-1 h-8 w-full rounded border border-gray-7 bg-gray-1 px-2 text-xs disabled:cursor-not-allowed disabled:opacity-60 disabled:bg-gray-3" />
      </label>
      <label class="text-xs text-gray-11">Charges
        <input name="${prefix}Charges" type="number" step="0.01" tabindex="-1" required placeholder="Charges" class="mt-1 h-8 w-full rounded border border-gray-7 bg-gray-1 px-2 text-xs disabled:cursor-not-allowed disabled:opacity-60 disabled:bg-gray-3" />
      </label>
    </div>`;
}
