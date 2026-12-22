import {
  formatDateDisplay,
  formatINR,
  formatPrice,
} from "../core/formatters.js";

export function openDeltaDetails(popover, { symbol, details }) {
  const priceRow = (label, item) => `
    <tr>
      <td class="py-2 pr-3 text-gray-11">${label}</td>
      <td class="py-2 pr-3 font-mono-num">${formatDateDisplay(item.date)}</td>
      <td class="py-2 pr-3 text-right font-mono-num">${formatPrice(item.price)}</td>
      <td class="py-2 text-right text-gray-11">${item.source === "Override" ? "LTP override" : "Imported LTP"}</td>
    </tr>`;
  popover.wrapModal(
    `Δ Changes · ${symbol}`,
    `
      <p class="mb-2 text-xs text-gray-11">Prices used for the two dated value snapshots. A manual override takes priority on its date.</p>
      <div class="overflow-x-auto">
        <table class="w-full text-xs">
          <thead><tr class="border-b border-gray-6 text-gray-11"><th class="text-left font-medium">Snapshot</th><th class="text-left font-medium">Date</th><th class="text-right font-medium">Price</th><th class="text-right font-medium">Source</th></tr></thead>
          <tbody>${priceRow("Earlier", details.previous)}${priceRow("Latest", details.latest)}</tbody>
        </table>
      </div>
      <div class="mt-3 flex justify-between border-t border-gray-6 pt-3 text-sm">
        <span class="font-medium">Δ Changes</span>
        <span class="font-mono-num font-medium">${formatINR(details.delta, 0)}</span>
      </div>
      <p class="mt-2 text-[11px] text-gray-11">Includes trade entries and exits between these dates. Charges are excluded.</p>
    `,
  );
}
