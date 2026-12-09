export function calculateBrokerage(
  marketType,
  side,
  quantity,
  price,
  exchange = "NSE",
) {
  const charge =
    marketType === "fut"
      ? calculateDerivativeCharges(side, quantity, price, exchange)
      : calculateEquityCharges(side, quantity, price, exchange);

  return formatNumber(charge, 2);
}

function formatNumber(value, decimals = 6) {
  if (!Number.isFinite(value)) return "";
  return Number(value.toFixed(decimals));
}

function calculateDerivativeCharges(side, quantity, price, exchange) {
  const turnover = quantity * price;
  const brokerage = Math.min(turnover * 0.0003, 20);
  const stt = side.toLowerCase() === "sell" ? turnover * 0.0005 : 0;
  const transactionCharges = exchange === "NSE" ? turnover * 0.0000183 : 0;
  const sebiCharges = turnover * (10 / 10000000);
  const stampCharges = side.toLowerCase() === "buy" ? turnover * 0.00002 : 0;
  const gst = 0.18 * (brokerage + sebiCharges + transactionCharges);
  const totalCharges =
    brokerage + stt + transactionCharges + sebiCharges + stampCharges + gst;

  return Number(totalCharges.toFixed(2));
}

function calculateEquityCharges(side, quantity, price, exchange) {
  const turnover = quantity * price;
  const brokerage = 0;
  const stt = turnover * 0.001;
  const transactionCharges =
    exchange === "NSE" ? turnover * 0.0000307 : turnover * 0.0000375;
  const sebiCharges = turnover * (10 / 10000000);
  const stampCharges = side.toLowerCase() === "buy" ? turnover * 0.00015 : 0;
  const gst = 0.18 * (brokerage + sebiCharges + transactionCharges);
  const totalCharges =
    brokerage + stt + transactionCharges + sebiCharges + stampCharges + gst;

  return Number(totalCharges.toFixed(2));
}
