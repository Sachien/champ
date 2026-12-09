/**
 * <app-chart-widget> — Lightweight SVG OHLCV candlestick chart with entry, exit, and SL overlays.
 *
 * Properties:
 * - trade: computed TradeMetrics object
 * - peekBars: number (default 0)
 * - compact: boolean (card mode vs modal detail mode)
 *
 * Custom Events:
 * - open-trade: { detail: { id } }
 */
import { fetchChartOHLCV } from "../core/market-api.js";
import {
  esc,
  formatDateDisplay,
  formatPct,
  formatR,
} from "../core/formatters.js";

class AppChartWidget extends HTMLElement {
  set config({ trade, peekBars = 0, compact = true }) {
    this._trade = trade;
    this._peekBars = peekBars;
    this._compact = compact;
    this.loadAndRender();
  }

  async loadAndRender() {
    const t = this._trade;
    if (!t) return;
    this.innerHTML = `<div class="p-3 text-xs text-gray-11">Loading ${esc(t.symbol)} chart…</div>`;
    const data = await fetchChartOHLCV({
      ticker: t.symbol,
      exchange: t.exchange || "NSE",
      date: t.date,
      timeframe: t.timeframe === "Weekly" ? "WEEKLY" : "DAILY",
      peekBars: this._peekBars,
    });
    this.renderSvg(t, data.entries || []);
  }

  renderSvg(t, entries) {
    const W = 420;
    const H = this._compact ? 185 : 240;
    const padX = 10;
    const padY = 14;
    const prices = entries.flatMap((e) => [e.high, e.low]);
    if (t.entry) prices.push(t.entry);
    if (t.sl) prices.push(t.sl);
    const minP = Math.min(...prices) * 0.992;
    const maxP = Math.max(...prices) * 1.008;
    const range = Math.max(0.01, maxP - minP);
    const yOf = (p) => padY + ((maxP - p) / range) * (H - padY * 2 - 22);
    const step = (W - padX * 2) / Math.max(1, entries.length);
    const maxVol = Math.max(1, ...entries.map((e) => e.volume || 1));

    const bars = entries
      .map((e, i) => {
        const x = padX + i * step + step * 0.5;
        const up = e.close >= e.open;
        const color = up ? "var(--green-9)" : "var(--red-9)";
        const top = yOf(Math.max(e.open, e.close));
        const bot = yOf(Math.min(e.open, e.close));
        const bodyH = Math.max(1.5, bot - top);
        const volH = ((e.volume || 0) / maxVol) * 20;
        return `
        <rect x="${(x - step * 0.28).toFixed(1)}" y="${(H - 4 - volH).toFixed(1)}" width="${Math.max(2, step * 0.56).toFixed(1)}" height="${volH.toFixed(1)}" fill="${color}" opacity="0.22" />
        <line x1="${x.toFixed(1)}" y1="${yOf(e.high).toFixed(1)}" x2="${x.toFixed(1)}" y2="${yOf(e.low).toFixed(1)}" stroke="${color}" stroke-width="1" />
        <rect x="${(x - step * 0.28).toFixed(1)}" y="${top.toFixed(1)}" width="${Math.max(2.5, step * 0.56).toFixed(1)}" height="${bodyH.toFixed(1)}" fill="${color}" rx="0.5" />
      `;
      })
      .join("");

    const entryY = yOf(t.entry).toFixed(1);
    const slY = yOf(t.currentSl || t.sl).toFixed(1);
    const pnlColor =
      t.netProfit > 0
        ? "cj-pnl-pos"
        : t.netProfit < 0
          ? "cj-pnl-neg"
          : "text-gray-12";
    const badge =
      t.outcome === "breakeven"
        ? `<span class="px-1.5 py-0.5 rounded bg-blue-3 text-blue-9 text-[10px] font-semibold">BREAKEVEN</span>`
        : "";

    this.innerHTML = `
      <div class="border border-gray-6 rounded-lg bg-gray-1 overflow-hidden flex flex-col">
        <div class="px-3 py-2 border-b border-gray-6 bg-gray-2 flex items-start justify-between gap-2">
          <div class="min-w-0">
            <button data-open="${t.id}" class="text-sm font-semibold underline hover:opacity-80 ${pnlColor}">${esc(t.symbol)}</button>
            <span class="text-xs text-gray-11 truncate">, ${esc(t.name)}</span>
            <div class="text-[11px] text-gray-11 truncate">${esc(t.sector)} • ${esc(t.industry)}</div>
          </div>
          <div class="text-right shrink-0">
            <div class="text-xs font-mono-num font-semibold ${pnlColor}">
              ${t.tradeGainPct !== null ? formatPct(t.tradeGainPct) : "Open"} ${t.rr !== null ? `(${formatR(t.rr)})` : ""}
            </div>
            <div class="text-[11px] text-gray-11">${formatDateDisplay(t.date)} • ${t.days}d • ${t.exitPct.toFixed(0)}% Closed ${badge}</div>
          </div>
        </div>
        <svg viewBox="0 0 ${W} ${H}" class="w-full h-auto block bg-gray-1">
          <line x1="${padX}" y1="${entryY}" x2="${W - padX}" y2="${entryY}" stroke="var(--gold-9)" stroke-dasharray="4 3" stroke-width="1" />
          <line x1="${padX}" y1="${slY}" x2="${W - padX}" y2="${slY}" stroke="var(--red-9)" stroke-dasharray="2 3" stroke-width="1" />
          ${bars}
        </svg>
      </div>
    `;

    this.querySelector("[data-open]")?.addEventListener("click", () => {
      this.dispatchEvent(
        new CustomEvent("open-trade", {
          bubbles: true,
          composed: true,
          detail: { id: t.id },
        }),
      );
    });
  }
}

customElements.define("app-chart-widget", AppChartWidget);
