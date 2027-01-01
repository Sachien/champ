import {
  esc,
  formatDateDisplay,
  formatINR,
  formatPct,
  formatPrice,
  formatR,
} from "../core/formatters.js";
import { pnlCls } from "./trade-table-format.js";

const ALERT_ICON = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="var(--red-9)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="w-3 h-3 shrink-0" aria-hidden="true"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3"></path><path d="M12 9v4"></path><path d="M12 17h.01"></path></svg>`;

function formatShortDate(isoDate) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(isoDate || ""));
  return match ? `${match[3]}/${match[2]}` : formatDateDisplay(isoDate);
}

function formatSigned(value, decimals = 2) {
  const num = Number(value);
  if (!Number.isFinite(num)) return "—";
  const sign = num > 0 ? "+" : num < 0 ? "-" : "";
  return `${sign}${Math.abs(num).toFixed(decimals)}`;
}

function formatCompactR(value) {
  const formatted = formatR(value, false);
  return formatted === "—" ? formatted : `${formatted.replace(/\.?0+$/, "")}R`;
}

function renderShareBar(pct) {
  const safe = Number.isFinite(pct) ? Math.max(0, pct) : 0;
  const width = Math.min(100, safe);
  return `<div class="flex flex-col items-end text-xs text-gray-11 leading-4">
    <span class="min-w-[6ch]">${safe.toFixed(2)}%</span>
    <span class="h-1 w-16 shrink-0 overflow-hidden bg-gray-4" aria-hidden="true"><span class="block h-full bg-gray-11" style="width:${width.toFixed(2)}%"></span></span>
  </div>`;
}

export function positionCellBackground(row, key) {
  if (key === "date" && row.tradingDays >= 5 && row.openPct === 100)
    return "var(--green-4)";
  if (key === "cmp") {
    if (row.cmpSource === "avgEntry") return "var(--gold-7)";
    if (row.cmpSource === "override") return "var(--orange-4)";
  }
  if (key === "openRisk" && row.unrealisedR > 1 && row.openRiskR < 0)
    return "var(--green-4)";
  if (key === "unrealisedProfit" && row.unrealisedR >= 4 && row.openPct === 100)
    return "var(--green-4)";
  return null;
}

export function formatPositionSymbolCell(row) {
  const contract = row.future ? row.future : "Cash";
  const meta = `${row.type}, ${row.timeframe}, ${contract}`;
  const cmp = Number(row.cmp);
  const sl = Number(row.currentSl);
  let badge = "";
  if (Number.isFinite(cmp) && Number.isFinite(sl)) {
    if (row.type === "Short" && cmp >= sl) badge = "Above SL";
    else if (row.type !== "Short" && cmp <= sl) badge = "Below SL";
  }
  const badgeHtml = badge
    ? `<span class="inline-flex shrink-0 items-center text-gray-12" title="${badge}" aria-label="${badge}">${ALERT_ICON}</span>`
    : "";
  return `<div class="flex flex-col min-w-0 leading-tight">
    <div class="flex items-center gap-1.5 min-w-0">
      <button data-open="${esc(row.id)}" class="block truncate text-left font-medium underline decoration-gray-8 underline-offset-2 text-gray-12 hover:opacity-80">${esc(row.symbol)}</button>
      ${badgeHtml}
    </div>
    <span class="truncate text-xs font-normal text-gray-11 leading-4">${esc(meta)}</span>
  </div>`;
}

export function formatPositionCell(row, key, totals) {
  switch (key) {
    case "date":
      return `<div class="flex flex-col leading-tight">
        <div class="truncate">${formatShortDate(row.date)}</div>
        <div class="truncate text-xs text-gray-11 leading-4">${formatINR(row.days, 0)}(${formatINR(row.tradingDays, 0)})</div>
      </div>`;
    case "exposure": {
      const share =
        totals.exposure > 0
          ? (Math.max(0, Number(row.exposure || 0)) / totals.exposure) * 100
          : 0;
      return `<div class="flex flex-col leading-tight">
        <div class="truncate">${formatINR(row.exposure, 0)}</div>
        ${renderShareBar(share)}
      </div>`;
    }
    case "openQty":
      return `<div class="flex flex-col leading-tight">
        <div class="truncate">${formatINR(row.openQty, 0)}</div>
        <div class="truncate text-xs text-gray-11 leading-4">${formatPct(row.openPct, 2)}</div>
      </div>`;
    case "entry":
      return `<div class="flex flex-col items-end leading-tight">
        <button data-copy-value="${formatPrice(row.entry)}" class="underline decoration-dotted hover:text-accent-11" title="Copy Entry Price">${formatPrice(row.entry)}</button>
        <div class="text-xs text-gray-11 leading-4">
          <button data-copy-value="${formatPrice(row.oneR)}" class="underline decoration-dotted hover:text-accent-11" title="Copy 1R">${formatPrice(row.oneR)}</button><span>(${formatINR(row.rpt, 0)})</span>
        </div>
      </div>`;
    case "currentSl":
      return `<div class="flex flex-col items-end leading-tight">
        <button data-edit-sl="${esc(row.id)}" data-copy-value="${formatPrice(row.currentSl)}" data-val="${row.currentSl}" class="underline decoration-dotted hover:text-accent-11" title="Click to copy Current SL; double-click to edit">${formatPrice(row.currentSl)}</button>
        <div class="truncate text-xs text-gray-11 leading-4">${formatPrice(row.sl)}(${formatPct(row.slPct, 2)})</div>
      </div>`;
    case "openRisk": {
      const share =
        row.openRisk < 0 && totals.negRisk > 0
          ? (Math.abs(row.openRisk) / totals.negRisk) * 100
          : 0;
      return `<div class="flex flex-col leading-tight">
        <div class="truncate"><span class="${pnlCls(row.openRisk)}">${formatINR(row.openRisk, 0)}(${formatCompactR(row.openRiskR)})</span></div>
        ${renderShareBar(share)}
      </div>`;
    }
    case "cmp":
      return `<div class="flex flex-col items-end leading-tight">
        <button data-edit-cmp="${esc(row.symbol)}" data-val="${row.cmp}" data-source="${esc(row.cmpSource || "")}" data-date="${esc(row.cmpDate || "")}" class="underline decoration-dotted hover:text-accent-11" title="Edit Current Market Price">${formatPrice(row.cmp)}</button>
        <div class="truncate text-xs leading-4 ${pnlCls(row.changePct)}">${formatPct(row.changePct, 2)}</div>
      </div>`;
    case "deltaChanges": {
      if (row.deltaChanges === null || !row.deltaChangeDetails) return "—";
      const { previous, latest } = row.deltaChangeDetails;
      const diff = Number(latest.price) - Number(previous.price);
      const pct = previous.price > 0 ? (diff / previous.price) * 100 : 0;
      return `<div class="flex flex-col items-end leading-tight">
        <button data-delta-details="${esc(row.id)}" class="underline decoration-dotted ${pnlCls(row.deltaChanges)}" title="View 1Day Δ calculation">${formatINR(row.deltaChanges, 0)}</button>
        <div class="truncate text-xs text-gray-11 leading-4">${formatSigned(diff, 2)}(${formatSigned(pct, 2)}%)</div>
      </div>`;
    }
    case "unrealisedProfit":
      return `<div class="flex flex-col items-end leading-tight">
        <div class="truncate ${pnlCls(row.unrealisedProfit)}">${formatINR(row.unrealisedProfit, 0)}</div>
        <div class="truncate text-xs leading-4 ${pnlCls(row.unrealisedR)}">${formatCompactR(row.unrealisedR)}</div>
      </div>`;
    case "netProfit":
      return `<span class="${pnlCls(row.netProfit)}">${formatINR(row.netProfit, 0)}</span>`;
    case "tags": {
      const tagsHtml = (row.tags || [])
        .map(
          (tag) =>
            `<span class="inline-block px-1.5 py-0.5 rounded bg-gray-3 text-[11px] mr-1 mb-0.5 leading-3">${esc(tag)}</span>`,
        )
        .join("");
      return tagsHtml
        ? `<div class="line-clamp-2 whitespace-normal break-words max-w-[140px]">${tagsHtml}</div>`
        : "—";
    }
    case "recentNote":
      return `<span class="line-clamp-2 whitespace-normal break-words max-w-[200px] text-xs text-gray-11">${esc(row.recentNote || "—")}</span>`;
    default:
      return esc(row[key] ?? "—");
  }
}
