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
          : '<span class="px-1.5 py-0.5 rounded bg-orange-3 text-orange-9 text-[11px] font-semibold">EXIT</span>';
      const direction = trade.type === "Short" ? -1 : 1;
      const pnl =
        leg.side === "EXIT"
          ? direction * (leg.price - trade.entry) * leg.qty - leg.charges
          : -leg.charges;
      const rMultiple =
        leg.side === "EXIT" && trade.rpt ? pnl / trade.rpt : null;
      return `
        <tr class="border-b border-gray-6 text-xs">
          <td class="py-1.5 px-2">${sideBadge}</td>
          <td class="py-1.5 px-2 font-mono-num">${formatDateDisplay(leg.date)}</td>
          <td class="py-1.5 px-2 text-right font-mono-num">${formatPrice(leg.price)}</td>
          <td class="py-1.5 px-2 text-right font-mono-num">${formatINR(leg.qty)}</td>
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
