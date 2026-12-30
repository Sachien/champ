import {
  esc,
  formatDateDisplay,
  formatINR,
  formatPct,
  formatPrice,
  formatR,
} from "../core/formatters.js";

export function pnlCls(value) {
  if (value > 0) return "cj-pnl-pos";
  if (value < 0) return "cj-pnl-neg";
  return "cj-pnl-neutral";
}

export function cellBackground(row, key, mode) {
  // In the Position Manager, highlight Trading Days in green when the position is fully open
  // and has been held for at least five trading days.
  if (
    key === "tradingDays" &&
    mode === "pm" &&
    row.tradingDays >= 5 &&
    row.openPct === 100
  )
    return "var(--green-4)";

  // For the CMP column, highlight the displayed price based on where its value came
  // from: gold for the average-entry fallback, or orange for a manual override.
  if (key === "cmp") {
    // Red takes precedence when the CMP is at or below the current stop-loss.
    if (
      Number.isFinite(Number(row.cmp)) &&
      Number.isFinite(Number(row.currentSl)) &&
      Number(row.cmp) <= Number(row.currentSl)
    )
      return "var(--red-4)";
    if (row.cmpSource === "avgEntry") return "var(--gold-7)";
    if (row.cmpSource === "override") return "var(--orange-4)";
  }

  // In the Position Manager, highlight Open Risk R green when unrealized R is greater
  // than 1 and the position has negative open risk.
  if (
    key === "openRiskR" &&
    mode === "pm" &&
    row.unrealisedR > 1 &&
    row.openRiskR < 0
  )
    return "var(--green-4)";

  // For Unrealized R in the Position Manager, apply a green background for a strong
  // gain on a fully open position.
  if (key === "unrealisedR" && mode === "pm") {
    if (row.unrealisedR >= 4 && row.openPct === 100) return "var(--green-4)";
  }
  return null;
}

export function formatTableCell(row, key) {
  switch (key) {
    case "date":
    case "latestExitDate":
      return formatDateDisplay(row[key]);
    case "quantity":
    case "openQty":
    case "days":
    case "tradingDays":
      return formatINR(row[key], 0);
    case "entry":
    case "sl":
    case "exitPrice":
    case "oneR":
      return `<button data-copy-value="${formatPrice(row[key])}" class="underline decoration-dotted hover:text-accent-11" title="Copy ${key}">${formatPrice(row[key])}</button>`;
    case "currentSl":
      return `<button data-edit-sl="${row.id}" data-copy-value="${formatPrice(row.currentSl)}" data-val="${row.currentSl}" class="underline decoration-dotted hover:text-accent-11" title="Click to copy Current SL; double-click to edit">${formatPrice(row.currentSl)}</button>`;
    case "cmp":
      return `<button data-edit-cmp="${esc(row.symbol)}" data-val="${row.cmp}" data-source="${row.cmpSource}" data-date="${esc(row.cmpDate || "")}" class="underline decoration-dotted hover:text-accent-11" title="Edit Current Market Price">${formatPrice(row.cmp)}</button>`;
    case "slPct":
    case "exitPct":
    case "openPct":
      return formatPct(row[key], 1);
    case "tradeGainPct":
    case "changePct":
      return row[key] === null
        ? "—"
        : `<span class="${pnlCls(row[key])}">${formatPct(row[key], 2)}</span>`;
    case "positionSize":
    case "rpt":
    case "charges":
    case "exposure":
      return formatINR(row[key], 0);
    case "openRisk":
    case "unrealisedProfit":
    case "netProfit":
      return `<span class="${pnlCls(row[key])}">${formatINR(row[key], 0)}</span>`;
    case "deltaChanges":
      return row[key] === null
        ? "—"
        : `<button data-delta-details="${esc(row.id)}" class="underline decoration-dotted ${pnlCls(row[key])}" title="View 1Day Δ calculation">${formatINR(row[key], 0)}</button>`;
    case "rr":
      return row[key] === null
        ? "—"
        : `<span class="${row.outcome === "breakeven" ? "cj-pnl-neutral" : pnlCls(row[key])}">${formatR(row[key])}</span>`;
    case "openRiskR":
    case "unrealisedR":
      return row[key] === null
        ? "—"
        : `<span class="${pnlCls(row[key])}">${formatR(row[key])}</span>`;
    case "tags":
      return (
        (row.tags || [])
          .map(
            (tag) =>
              `<span class="inline-block px-1.5 py-0.2 rounded bg-gray-3 text-[11px] mr-1">${esc(tag)}</span>`,
          )
          .join("") || "—"
      );
    case "recentNote":
      return `<span class="inline-block max-w-[180px] truncate text-gray-11">${esc(row.recentNote || "—")}</span>`;
    default:
      return esc(row[key] ?? "—");
  }
}
