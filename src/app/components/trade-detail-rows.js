import {
  esc,
  formatDateDisplay,
  formatINR,
  formatPrice,
  formatR,
} from "../core/formatters.js";

export function renderLegRows(trade) {
  return (trade.legs || [])
    .map((leg, index) => {
      const sideBadge =
        leg.side === "ENTRY"
          ? '<span class="px-1.5 py-0.5 rounded bg-blue-3 text-blue-9 text-[11px] font-semibold">ENTRY</span>'
          : leg.side === "ADJUSTMENT"
            ? '<span class="px-1.5 py-0.5 rounded bg-gray-3 text-gray-11 text-[11px] font-semibold">ADJUSTMENT</span>'
            : '<span class="px-1.5 py-0.5 rounded bg-orange-3 text-orange-9 text-[11px] font-semibold">EXIT</span>';
      const direction = trade.type === "Short" ? -1 : 1;
      const pnl =
        leg.side === "ADJUSTMENT"
          ? Number(leg.grossPnl || 0) - Number(leg.charges || 0)
          : leg.side === "EXIT"
            ? direction * (leg.price - trade.entry) * leg.qty - leg.charges
            : -leg.charges;
      const rMultiple =
        (leg.side === "EXIT" || leg.side === "ADJUSTMENT") && trade.rpt
          ? pnl / trade.rpt
          : null;
      const price = leg.side === "ADJUSTMENT" ? "—" : formatPrice(leg.price);
      const qty = leg.side === "ADJUSTMENT" ? "—" : formatINR(leg.qty);
      const description =
        leg.side === "ADJUSTMENT" && leg.description
          ? `<div class="mt-1 text-gray-11">${esc(leg.description)}</div>`
          : "";
      return `
        <tr class="border-b border-gray-6 text-xs">
          <td class="py-1.5 px-2">${sideBadge}${description}</td>
          <td class="py-1.5 px-2 font-mono-num">${formatDateDisplay(leg.date)}</td>
          <td class="py-1.5 px-2 text-right font-mono-num">${price}</td>
          <td class="py-1.5 px-2 text-right font-mono-num">${qty}</td>
          <td class="py-1.5 px-2 text-right font-mono-num">${formatINR(leg.charges)}</td>
          <td class="py-1.5 px-2 text-right font-mono-num ${pnl >= 0 ? "cj-pnl-pos" : "cj-pnl-neg"}">${formatINR(pnl)}</td>
          <td class="py-1.5 px-2 text-right font-mono-num">${rMultiple !== null ? formatR(rMultiple) : "—"}</td>
          <td class="py-1.5 px-2 text-right">${index > 0 ? `<button data-del-leg="${esc(leg.id)}" class="text-red-text hover:underline">Delete</button>` : "—"}</td>
        </tr>
      `;
    })
    .join("");
}

export function renderTradeNotes(trade) {
  return (
    (trade.notes || [])
      .map(
        (note) => `
      <div class="p-2.5 rounded border border-gray-6 bg-gray-1 text-xs">
        <div class="text-[11px] text-gray-11 font-mono-num mb-1">${formatDateDisplay(note.date)}</div>
        <div class="text-gray-12">${esc(note.text)}</div>
      </div>
    `,
      )
      .join("") || '<div class="text-xs text-gray-11">No notes yet.</div>'
  );
}

export function renderTradeStatus(trade) {
  const status =
    trade.openQty > 0 ? `Open: ${formatINR(trade.openQty)}` : "Closed";
  const breakeven = trade.outcome === "breakeven";
  const symbol = String(trade.symbol || "").replace(/^NSE:/i, "");
  const chartUrl = `https://in.tradingview.com/chart/?symbol=${encodeURIComponent(`NSE:${symbol}`)}`;
  const breakevenBadge = breakeven
    ? '<span class="px-2 py-0.5 rounded bg-gray-3 text-xs font-semibold">BREAKEVEN</span>'
    : "";
  const chartLink = `
    <a href="${chartUrl}" target="_blank" rel="noopener noreferrer"
      aria-label="Open ${esc(symbol)} chart in TradingView" title="Open chart in TradingView"
      class="inline-flex h-6 w-6 items-center justify-center rounded text-gray-11 hover:bg-gray-a4 hover:text-gray-12"
    ><svg viewBox="0 0 16 16" class="h-4 w-4" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">
        <path d="M2 13.5h12M3.5 11V8m4 3V4m4 7V6"/><path d="m2.5 6 3-2 3 1 4-3"/>
      </svg>
    </a>`;
  const direction = `<span class="px-2 py-0.5 rounded bg-gray-3 text-xs">${esc(trade.type)} • ${esc(trade.timeframe)}</span>`;
  return `${direction}<span class="px-2 py-0.5 rounded bg-gray-3 text-xs">${status}</span>${breakevenBadge}${chartLink}`;
}
