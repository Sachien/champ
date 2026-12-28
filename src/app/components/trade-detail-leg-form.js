import { todayISO } from "../core/formatters.js";
import { calculateBrokerage } from "../utils/trades.js";

export const FUTURES_TO_CASH = "FUTURES_TO_CASH";

export function renderTradeLegForm(trade) {
  const hasFuture =
    trade.type === "Long" && Boolean(String(trade.future || "").trim());
  return `
    <form data-leg-form class="grid grid-cols-2 sm:grid-cols-7 gap-2 pt-2 border-t border-gray-6">
      <select name="side" class="h-8 px-2 rounded border border-gray-7 bg-gray-1 text-xs">
        <option value="EXIT" ${hasFuture ? "" : "selected"}>EXIT</option>
        <option value="ENTRY">PYRAMID (ENTRY)</option>
        ${hasFuture ? `<option value="${FUTURES_TO_CASH}" selected>EXIT (Fut⇄Cash)</option>` : ""}
      </select>
      <input name="date" type="date" value="${todayISO()}" required class="h-8 px-2 rounded border border-gray-7 bg-gray-1 text-xs font-mono-num" />
      <input name="qty" type="number" min="1" placeholder="Qty" required class="h-8 px-2 rounded border border-gray-7 bg-gray-1 text-xs font-mono-num disabled:cursor-not-allowed disabled:opacity-60 disabled:bg-gray-3" />
      <input name="price" type="number" step="0.01" placeholder="Price" required class="h-8 px-2 rounded border border-gray-7 bg-gray-1 text-xs font-mono-num disabled:cursor-not-allowed disabled:opacity-60 disabled:bg-gray-3" />
      <input name="charges" type="number" step="0.01" placeholder="Charges" required class="h-8 px-2 rounded border border-gray-7 bg-gray-1 text-xs font-mono-num disabled:cursor-not-allowed disabled:opacity-60 disabled:bg-gray-3" />
      <div class="text-xs text-gray-11">Charges Calculator
        <div class="flex items-center gap-2 mt-1">
          <label class="flex items-center gap-1"><input type="radio" name="seg" value="eq" /> Equity</label>
          <label class="flex items-center gap-1"><input type="radio" name="seg" value="fut" checked/> Futures</label>
        </div>
      </div>
      <button type="submit" class="h-8 px-3 rounded bg-accent-9 text-white text-xs font-medium">+ Add Leg</button>
      ${
        hasFuture
          ? `<div data-futures-exit hidden class="col-span-full grid grid-cols-1 sm:grid-cols-2 gap-3">
          ${renderConversionRow("sell", "Sell")}
          ${renderConversionRow("buy", "Buy")}
        </div>`
          : ""
      }
    </form>`;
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

export function bindTradeLegForm(form, trade, onSave) {
  const field = (name) => form.elements.namedItem(name);
  const section = form.querySelector("[data-futures-exit]");
  const hasFuture = Boolean(section);
  const primaryFields = ["qty", "price", "charges"].map(field);
  const conversionFields = hasFuture
    ? [
        "sellQty",
        "buyQty",
        "sellPrice",
        "buyPrice",
        "sellCharges",
        "buyCharges",
      ].map(field)
    : [];
  const calculatorRadios = form.querySelectorAll('input[name="seg"]');
  const qtyInput = field("qty");
  const entries = (trade.legs || [])
    .filter((leg) => leg.side === "ENTRY")
    .reduce((total, leg) => total + Number(leg.qty || 0), 0);
  const exits = (trade.legs || [])
    .filter((leg) => leg.side === "EXIT")
    .reduce((total, leg) => total + Number(leg.qty || 0), 0);
  const remainingQty = Math.max(0, entries - exits);
  const isConversion = () =>
    hasFuture && field("side").value === FUTURES_TO_CASH;

  const updateCharges = () => {
    if (form.seg.value && qtyInput.value && field("price").value) {
      const isBuy =
        (trade.type === "Long") === (field("side").value === "ENTRY");
      field("charges").value = calculateBrokerage(
        form.seg.value,
        isBuy ? "buy" : "sell",
        Number(qtyInput.value),
        Number(field("price").value),
      );
    }
  };

  const validateConversion = () => {
    const sellQty = field("sellQty");
    const buyQty = field("buyQty");
    const sell = Number(sellQty.value || 0);
    const buy = Number(buyQty.value || 0);
    const sellTooLarge = sell > remainingQty;
    const buyTooLarge = buy > remainingQty;
    sellQty.setCustomValidity(
      sellTooLarge
        ? `Sell quantity cannot exceed the remaining open quantity of ${remainingQty}.`
        : "",
    );
    buyQty.setCustomValidity(
      buyTooLarge
        ? `Buy quantity cannot exceed the remaining open quantity of ${remainingQty}.`
        : buyQty.value && sellQty.value && buy >= sell
          ? "Buy quantity must be less than sell quantity."
          : "",
    );
    return (
      !sellTooLarge &&
      !buyTooLarge &&
      (!sellQty.value || !buyQty.value || buy < sell)
    );
  };

  const updateConversion = () => {
    const sellQty = Number(field("sellQty").value || 0);
    const buyQty = Number(field("buyQty").value || 0);
    const sellPrice = Number(field("sellPrice").value || 0);
    const buyPrice = Number(field("buyPrice").value || 0);
    const sellCharges =
      sellQty && sellPrice
        ? calculateBrokerage("fut", "sell", sellQty, sellPrice)
        : "";
    const buyCharges =
      buyQty && buyPrice
        ? calculateBrokerage("eq", "buy", buyQty, buyPrice)
        : "";
    field("sellCharges").value = sellCharges;
    field("buyCharges").value = buyCharges;
    primaryFields.forEach((input) => (input.value = ""));
    if (
      sellQty > buyQty &&
      sellPrice &&
      buyPrice &&
      sellCharges !== "" &&
      buyCharges !== ""
    ) {
      const qty = sellQty - buyQty;
      field("qty").value = qty;
      field("price").value =
        sellPrice + (buyQty / qty) * (sellPrice - buyPrice);
      field("charges").value = Number(sellCharges) + Number(buyCharges);
    }
    validateConversion();
  };

  const syncMode = () => {
    const conversion = isConversion();
    if (section) section.hidden = !conversion;
    primaryFields.forEach((input) => (input.disabled = conversion));
    calculatorRadios.forEach((radio) => (radio.disabled = conversion));
    conversionFields.forEach((input) => {
      input.disabled = !conversion;
      input.required = conversion;
    });
    if (conversion) updateConversion();
    else updateCharges();
  };

  const validate = () => {
    if (isConversion()) return validateConversion();
    const exceeds =
      field("side").value === "EXIT" && Number(qtyInput.value) > remainingQty;
    qtyInput.setCustomValidity(
      exceeds
        ? `Exit quantity cannot exceed the remaining open quantity of ${remainingQty}.`
        : "",
    );
    return !exceeds;
  };

  form.addEventListener("input", (event) => {
    if (
      event.target === field("charges") ||
      event.target === field("sellCharges") ||
      event.target === field("buyCharges")
    )
      return validate();
    if (
      isConversion()
        ? ["sellQty", "buyQty", "sellPrice", "buyPrice"].includes(
            event.target.name,
          )
        : ["qty", "price", "seg"].includes(event.target.name)
    ) {
      if (isConversion()) updateConversion();
      else updateCharges();
    }
    validate();
  });
  field("side").addEventListener("change", syncMode);
  syncMode();
  validate();

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    if (!validate()) {
      form.reportValidity();
      return;
    }
    onSave(
      {
        side: isConversion() ? "EXIT" : field("side").value,
        date: field("date").value,
        price: Number(field("price").value),
        qty: Number(field("qty").value),
        charges: Number(field("charges").value || 0),
      },
      isConversion(),
    );
  });
}
