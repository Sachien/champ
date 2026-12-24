/**
 * <app-stat-card> — Side-by-side KPI summary tables for /position-manager.
 *
 * Properties:
 * - kpis: { exposure, openRisk, openRiskR, unrealisedProfit, unrealisedR, last10, thisYear, allTime }
 */
import { formatINR, formatR } from "../core/formatters.js";

function pnlCls(v) {
  if (v > 0) return "cj-pnl-pos";
  if (v < 0) return "cj-pnl-neg";
  return "text-gray-12";
}

class AppStatCard extends HTMLElement {
  set kpis(data) {
    this._kpis = data;
    this.render();
  }

  connectedCallback() {
    this.render();
  }

  render() {
    const k = this._kpis || {
      exposure: 0,
      openRisk: 0,
      openRiskR: 0,
      unrealisedProfit: 0,
      unrealisedR: 0,
      todaysChange: 0,
      last10: 0,
      thisYear: 0,
      allTime: 0,
    };

    this.innerHTML = `
      <div class="stat-panel mx-2 mb-2 rounded-md border border-gray-6 bg-gray-1">
      <div class="stat-content flex flex-wrap lg:flex-nowrap gap-4 p-2 overflow-x-auto">
        <table class="flex-1 min-w-[420px] border border-gray-6 rounded-md overflow-hidden border-collapse bg-gray-1">
          <thead>
            <tr class="bg-gray-3/80 border-b border-gray-6 text-xs font-medium text-gray-11">
              <th class="px-3 py-1.5 text-left border-r border-gray-6">Exposure <span title="Total open position value at CMP">ⓘ</span></th>
              <th class="px-3 py-1.5 text-left border-r border-gray-6">Open Risk <span title="Downside risk from entry to Current SL">ⓘ</span></th>
              <th class="px-3 py-1.5 text-left">Unrealised Gains</th>
            </tr>
          </thead>
          <tbody>
            <tr class="font-mono-num text-xl font-semibold">
              <td class="px-3 py-2 border-r border-gray-6 text-gray-12">${formatINR(k.exposure)}</td>
              <td class="px-3 py-2 border-r border-gray-6 ${pnlCls(k.openRisk)}">${formatINR(k.openRisk)} <span class="text-sm font-normal">(${formatR(k.openRiskR)})</span></td>
              <td class="px-3 py-2 ${pnlCls(k.unrealisedProfit)}">${formatINR(k.unrealisedProfit)} <span class="text-sm font-normal">(${formatR(k.unrealisedR)})</span></td>
            </tr>
          </tbody>
        </table>

        <table class="flex-1 min-w-[460px] border border-gray-6 rounded-md overflow-hidden border-collapse bg-gray-1">
          <thead>
            <tr class="bg-gray-3/80 border-b border-gray-6 text-xs font-medium text-gray-11">
              <th class="px-3 py-1.5 text-left border-r border-gray-6">Today's Change</th>
              <th class="px-3 py-1.5 text-left border-r border-gray-6">Realised Profit</br>(Last 10 Trades)</th>
              <th class="px-3 py-1.5 text-left border-r border-gray-6">Realised Profit</br>(This Year)</th>
              <th class="px-3 py-1.5 text-left">Realised Profit</br>(All-Time)</th>
            </tr>
          </thead>
          <tbody>
            <tr class="font-mono-num text-xl font-semibold">
              <td class="px-3 py-2 border-r border-gray-6 ${pnlCls(k.todaysChange)}">${formatINR(k.todaysChange)}</td>
              <td class="px-3 py-2 border-r border-gray-6 ${pnlCls(k.last10)}">${formatINR(k.last10)}</td>
              <td class="px-3 py-2 border-r border-gray-6 ${pnlCls(k.thisYear)}">${formatINR(k.thisYear)}</td>
              <td class="px-3 py-2 ${pnlCls(k.allTime)}">${formatINR(k.allTime)}</td>
            </tr>
          </tbody>
        </table>
      </div></div>
    `;
  }
}

customElements.define("app-stat-card", AppStatCard);
