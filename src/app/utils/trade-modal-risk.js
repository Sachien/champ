function calculateOpenRisk(price, stoploss, qty, type) {
  if (price <= 0 || stoploss <= 0 || qty <= 0) return null;
  const direction = type === "Short" ? -1 : 1;
  return direction * (stoploss - price) * qty;
}

function calculateStoploss(price, openRisk, qty, type) {
  if (price <= 0 || qty <= 0) return null;
  const direction = type === "Short" ? -1 : 1;
  return price + openRisk / (qty * direction);
}

/** Keep the last-edited risk field authoritative as related inputs change. */
export function bindTradeRiskSync(form) {
  let openRiskIsSource = false;

  const updateFromOpenRisk = () => {
    const price = Number(form.price.value || 0);
    const qty = Number(form.qty.value || 0);
    if (!form.openRisk.value || price <= 0 || qty <= 0) return;
    const stoploss = calculateStoploss(
      price,
      Number(form.openRisk.value),
      qty,
      form.type.value,
    );
    if (stoploss !== null) form.sl.value = stoploss.toFixed(2);
  };

  const updateFromStoploss = () => {
    const risk = calculateOpenRisk(
      Number(form.price.value || 0),
      Number(form.sl.value || 0),
      Number(form.qty.value || 0),
      form.type.value,
    );
    form.openRisk.value = risk === null ? "" : risk.toFixed(2);
  };

  form.addEventListener("input", (event) => {
    const target = event.target;
    if (target === form.openRisk) openRiskIsSource = true;
    else if (target === form.sl) openRiskIsSource = false;
    else if (
      target !== form.price &&
      target !== form.qty &&
      target !== form.type
    )
      return;

    if (openRiskIsSource) updateFromOpenRisk();
    else updateFromStoploss();
  });

  updateFromStoploss();
}
