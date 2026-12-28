import { calculateBrokerage } from "../utils/trades.js";

export function calculateAdjustment({
  sellQty,
  buyQty,
  sellPrice,
  buyPrice,
  segment,
}) {
  const grossPnl =
    sellQty && buyQty && sellPrice && buyPrice
      ? sellQty * sellPrice - buyQty * buyPrice
      : 0;
  const sellCharges =
    sellQty && sellPrice
      ? calculateBrokerage(segment, "sell", sellQty, sellPrice)
      : 0;
  const buyCharges =
    buyQty && buyPrice
      ? calculateBrokerage(segment, "buy", buyQty, buyPrice)
      : 0;
  const charges = Number(sellCharges) + Number(buyCharges);
  return {
    grossPnl,
    sellCharges,
    buyCharges,
    charges,
    netPnl: grossPnl - charges,
  };
}

export function calculateConversion(field) {
  const sellQty = Number(field("sellQty").value || 0);
  const buyQty = Number(field("buyQty").value || 0);
  const sellPrice = Number(field("sellPrice").value || 0);
  const buyPrice = Number(field("buyPrice").value || 0);
  const sellCharges =
    sellQty && sellPrice
      ? calculateBrokerage("fut", "sell", sellQty, sellPrice)
      : "";
  const buyCharges =
    buyQty && buyPrice ? calculateBrokerage("eq", "buy", buyQty, buyPrice) : "";
  const qty = sellQty > buyQty && sellPrice && buyPrice ? sellQty - buyQty : 0;
  const price = qty ? sellPrice + (buyQty / qty) * (sellPrice - buyPrice) : 0;
  return {
    sellCharges,
    buyCharges,
    qty,
    price,
    charges: Number(sellCharges || 0) + Number(buyCharges || 0),
  };
}

export function validateConversionFields(field, remainingQty) {
  const sellQty = field("sellQty");
  const buyQty = field("buyQty");
  if (!sellQty || !buyQty) return true;
  if (
    typeof sellQty.setCustomValidity !== "function" ||
    typeof buyQty.setCustomValidity !== "function"
  )
    return true;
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
}
