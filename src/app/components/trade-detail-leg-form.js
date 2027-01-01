import { todayISO } from "../core/formatters.js";
import { calculateBrokerage } from "../utils/trades.js";
import {
  ADJUSTMENT,
  FUTURES_TO_CASH,
  renderAdjustment,
  renderFuturesExit,
} from "./trade-detail-special-leg.js";
import {
  calculateAdjustment,
  calculateConversion,
  validateConversionFields,
} from "./trade-detail-leg-calculations.js";

export function renderTradeLegForm(trade) {
  const hasFuture =
    trade.type === "Long" && Boolean(String(trade.future || "").trim());
  return `
    <form data-leg-form class="grid grid-cols-2 sm:grid-cols-7 gap-2 pt-2 border-t border-gray-6">
      <select name="side" class="h-8 px-2 rounded border border-gray-7 bg-gray-1 text-xs">
        <option value="EXIT" ${hasFuture ? "" : "selected"}>EXIT</option>
        <option value="ENTRY">PYRAMID (ENTRY)</option>
        ${hasFuture ? `<option value="${FUTURES_TO_CASH}" selected>EXIT (Fut⇄Cash)</option>` : ""}
        <option value="${ADJUSTMENT}">ADJUSTMENT</option>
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
      ${renderFuturesExit()}
      ${renderAdjustment()}
    </form>`;
}

export function bindTradeLegForm(form, trade, onSave) {
  const field = (name) => form.elements.namedItem(name);
  const futuresSection = form.querySelector("[data-futures-exit]");
  const adjustmentSection = form.querySelector("[data-adjustment]");
  const primaryFields = ["qty", "price", "charges"].map(field);
  const conversionFields = [
    "sellQty",
    "buyQty",
    "sellPrice",
    "buyPrice",
    "sellCharges",
    "buyCharges",
  ].map(field);
  const adjustmentFields = [
    "adjSellQty",
    "adjBuyQty",
    "adjSellPrice",
    "adjBuyPrice",
    "adjSellCharges",
    "adjBuyCharges",
  ].map(field);
  const calculatorRadios = form.querySelectorAll('input[name="seg"]');
  const qtyInput = field("qty");
  const entries = (trade.legs || [])
    .filter((leg) => leg.side === "ENTRY")
    .reduce((total, leg) => total + Number(leg.qty || 0), 0);
  const exits = (trade.legs || [])
    .filter((leg) => leg.side === "EXIT")
    .reduce((total, leg) => total + Number(leg.qty || 0), 0);
  const remainingQty = Math.max(0, entries - exits);
  const isConversion = () => field("side").value === FUTURES_TO_CASH;
  const isAdjustment = () => field("side").value === ADJUSTMENT;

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
    return validateConversionFields(field, remainingQty);
  };

  const updateConversion = () => {
    const result = calculateConversion(field);
    field("sellCharges").value = result.sellCharges;
    field("buyCharges").value = result.buyCharges;
    primaryFields.forEach((input) => (input.value = ""));
    field("qty").value = result.qty;
    field("price").value = result.price;
    field("charges").value = result.charges;
    validateConversion();
  };

  const updateAdjustment = () => {
    const result = calculateAdjustment({
      sellQty: Number(field("adjSellQty").value || 0),
      buyQty: Number(field("adjBuyQty").value || 0),
      sellPrice: Number(field("adjSellPrice").value || 0),
      buyPrice: Number(field("adjBuyPrice").value || 0),
      segment: form.seg.value,
    });
    field("adjSellCharges").value = result.sellCharges;
    field("adjBuyCharges").value = result.buyCharges;
    field("qty").placeholder = "Gross P&L";
    field("qty").value = result.grossPnl;
    field("price").placeholder = "Total Charges";
    field("price").value = result.charges;
    field("charges").placeholder = "Net P&L";
    field("charges").value = result.netPnl;
    field("qty").step = "0.01";
  };

  const syncMode = () => {
    const conversion = isConversion();
    const adjustment = isAdjustment();
    const special = conversion || adjustment;
    futuresSection.hidden = !conversion;
    adjustmentSection.hidden = !adjustment;
    futuresSection.style.display = conversion ? "grid" : "none";
    adjustmentSection.style.display = adjustment ? "grid" : "none";
    primaryFields.forEach((input) => {
      input.disabled = conversion;
      input.required = !conversion;
    });
    if (adjustment) {
      field("qty").removeAttribute("min");
    } else if (!conversion) {
      field("qty").setAttribute("min", "1");
    }
    calculatorRadios.forEach((radio) => (radio.disabled = conversion));
    field("description").disabled = !adjustment;
    conversionFields.forEach((input) => {
      input.disabled = !conversion;
      input.required = conversion;
    });
    adjustmentFields.forEach((input) => {
      input.disabled = !adjustment;
      input.required =
        adjustment && !String(input.name).toLowerCase().includes("charges");
    });
    ["sellCharges", "buyCharges"].forEach((name) => {
      field(name).disabled = !conversion;
      field(name).required = false;
    });
    if (!special) {
      field("qty").placeholder = "Qty";
      field("price").placeholder = "Price";
      field("charges").placeholder = "Charges";
      field("qty").value = "";
      field("price").value = "";
      field("charges").value = "";
      field("qty").step = "1";
    }
    if (conversion) updateConversion();
    else if (adjustment) updateAdjustment();
    else updateCharges();
  };

  const validate = () => {
    if (isConversion()) return validateConversion();
    if (isAdjustment()) return true;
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
    if (isAdjustment() && event.target === field("qty")) {
      field("charges").value =
        Number(field("qty").value || 0) - Number(field("price").value || 0);
      return validate();
    }
    if (isAdjustment() && event.target === field("price")) {
      field("charges").value =
        Number(field("qty").value || 0) - Number(field("price").value || 0);
      return validate();
    }
    if (isAdjustment() && event.target === field("charges")) {
      field("qty").value =
        Number(field("charges").value || 0) + Number(field("price").value || 0);
      return validate();
    }
    if (
      event.target === field("sellCharges") ||
      event.target === field("buyCharges") ||
      event.target === field("adjSellCharges") ||
      event.target === field("adjBuyCharges")
    ) {
      if (isAdjustment()) {
        const sellQty = Number(field("adjSellQty").value || 0);
        const buyQty = Number(field("adjBuyQty").value || 0);
        const sellPrice = Number(field("adjSellPrice").value || 0);
        const buyPrice = Number(field("adjBuyPrice").value || 0);
        const grossPnl =
          sellQty && buyQty && sellPrice && buyPrice
            ? sellQty * sellPrice - buyQty * buyPrice
            : 0;
        const totalCharges =
          Number(field("adjSellCharges").value || 0) +
          Number(field("adjBuyCharges").value || 0);
        field("qty").value = grossPnl;
        field("price").value = totalCharges;
        field("charges").value = grossPnl - totalCharges;
      }
      if (isConversion()) {
        field("charges").value =
          Number(field("sellCharges").value || 0) +
          Number(field("buyCharges").value || 0);
      }
      return validate();
    }
    if (event.target === field("charges")) return validate();
    if (
      isConversion()
        ? ["sellQty", "buyQty", "sellPrice", "buyPrice"].includes(
            event.target.name,
          )
        : isAdjustment()
          ? [
              "adjSellQty",
              "adjBuyQty",
              "adjSellPrice",
              "adjBuyPrice",
              "seg",
            ].includes(event.target.name)
          : ["qty", "price", "seg"].includes(event.target.name)
    ) {
      if (isConversion()) updateConversion();
      else if (isAdjustment()) updateAdjustment();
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
    if (isAdjustment()) {
      onSave(
        {
          side: ADJUSTMENT,
          date: field("date").value,
          description: field("description").value.trim(),
          grossPnl: Number(field("qty").value || 0),
          charges: Number(field("price").value || 0),
        },
        false,
      );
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
