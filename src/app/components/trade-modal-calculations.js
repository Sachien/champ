import { formatINR, formatPct } from "../core/formatters.js";
import { calculateBrokerage } from "../utils/trades.js";
import { bindTradeRiskSync } from "../utils/trade-modal-risk.js";

export function bindTradeModalCalculations(form, root, mode, currentMonth) {
  const updateCharges = () => {
    if (
      form.seg.value &&
      form.type.value &&
      form.qty.value &&
      form.price.value
    ) {
      form.charges.value = calculateBrokerage(
        form.seg.value,
        form.type.value === "Long" ? "buy" : "sell",
        Number(form.qty.value || 0),
        Number(form.price.value || 0),
      );
    }
  };

  const updateCalcs = () => {
    const price = Number(form.price.value || 0);
    const sl = Number(form.sl.value || 0);
    const qty = Number(form.qty.value || 0);
    const slPct =
      price > 0 && sl > 0 ? (Math.abs(price - sl) / price) * 100 : 0;
    const rpt = price > 0 && sl > 0 && qty > 0 ? Math.abs(price - sl) * qty : 0;
    const size = price * qty;
    root.querySelector('[data-calc="slPct"]').textContent = slPct
      ? formatPct(slPct, 2)
      : "—";
    root.querySelector('[data-calc="rpt"]').textContent = rpt
      ? formatINR(rpt)
      : "—";
    root.querySelector('[data-calc="size"]').textContent = size
      ? formatINR(size)
      : "—";
  };

  bindTradeRiskSync(form);
  form.addEventListener("input", (event) => {
    if (event.target === form.charges) return;
    updateCalcs();
    if (["qty", "price", "type", "seg"].includes(event.target.name)) {
      updateCharges();
    }
  });
  form.querySelectorAll('input[name="seg"]').forEach((radio) =>
    radio.addEventListener("change", () => {
      if (mode === "create") {
        form.future.value = radio.value === "eq" ? "" : currentMonth();
      }
      updateCharges();
    }),
  );
  updateCalcs();
  updateCharges();
}
