/**
 * <app-summary-matrix> — 5-section color-coded performance matrix for /summary.
 *
 * Properties:
 * - matrix: { periods: Array<{ key, label }>, sections: Array<Object> }
 *
 * Custom Events:
 * - open-adjustments: user clicked "Adjustments" row link
 */
import { esc, formatINR, formatPct, formatR } from "../core/formatters.js";

const TONE_MAP = {
  gray: { row: "bg-gray-3", sticky: "bg-gray-4" },
  blue: { row: "bg-blue-3", sticky: "bg-blue-4" },
  orange: { row: "bg-orange-3", sticky: "bg-orange-4" },
};

function fmtVal(val, fmt) {
  if (val === null || val === undefined) return "—";
  switch (fmt) {
    case "int":
      return String(Math.round(val));
    case "num1":
      return Number(val).toFixed(1);
    case "num2":
      return Number(val).toFixed(2);
    case "pct1":
      return formatPct(val, 1);
    case "pct2":
      return formatPct(val, 2);
    case "r":
      return formatR(val);
    case "inr":
      return formatINR(val, 0);
    default:
      return String(val);
  }
}

class AppSummaryMatrix extends HTMLElement {
  set matrix(data) {
    this._matrix = data;
    this.render();
  }

  render() {
    const m = this._matrix;
    if (!m) return;
    const periods = m.periods || [];

    const headCells = periods
      .map(
        (p) =>
          `<th class="px-3 py-2 text-right font-semibold text-xs text-gray-12 border-b border-r border-gray-9/30 bg-gray-4 whitespace-nowrap min-w-[105px]">${esc(p.label)}</th>`,
      )
      .join("");

    const sectionHtml = (m.sections || [])
      .map((sec) => {
        const tone = TONE_MAP[sec.tone] || TONE_MAP.gray;
        const rowsHtml = sec.rows
          .map((r) => {
            const labelTone =
              r.textTone === "green"
                ? "text-green-9 font-semibold"
                : r.textTone === "red"
                  ? "text-red-9 font-semibold"
                  : r.textTone === "blue"
                    ? "text-blue-9 font-semibold"
                    : "text-gray-12";
            const boldCls = r.bold
              ? "font-bold text-sm"
              : "font-medium text-xs";

            const labelInner =
              r.action === "adjustments"
                ? `<button data-act="adjustments" class="underline hover:text-accent-11 text-left">${esc(r.label)} (Manage)</button>`
                : esc(r.label);

            const valCells = periods
              .map((p) => {
                const v = r.values[p.key];
                const valColor = r.pnl
                  ? v > 0
                    ? "cj-pnl-pos"
                    : v < 0
                      ? "cj-pnl-neg"
                      : "text-gray-12"
                  : labelTone;
                return `<td class="px-3 py-1.5 text-right font-mono-num ${boldCls} ${valColor} ${tone.row} border-b border-r border-gray-6 whitespace-nowrap">${fmtVal(v, r.fmt)}</td>`;
              })
              .join("");

            return `
          <tr>
            <td class="sticky left-0 z-10 px-3 py-1.5 text-left ${boldCls} ${labelTone} ${tone.sticky} border-b border-r border-gray-9/30 whitespace-nowrap min-w-[235px]">${labelInner}</td>
            ${valCells}
          </tr>
        `;
          })
          .join("");

        return `
        <tr><td colspan="${periods.length + 1}" class="h-2 bg-gray-1 border-b border-gray-9/40"></td></tr>
        ${rowsHtml}
      `;
      })
      .join("");

    this.innerHTML = `
      <div class="h-[calc(100dvh-110px)] overflow-auto border border-gray-6 rounded-sm bg-gray-1">
        <table class="border-collapse w-max min-w-full">
          <thead class="sticky top-0 z-20">
            <tr>
              <th class="sticky left-0 z-30 px-3 py-2 text-left text-xs font-semibold text-gray-12 bg-gray-4 border-b border-r border-gray-9/40 min-w-[235px]">Metric</th>
              ${headCells}
            </tr>
          </thead>
          <tbody>${sectionHtml}</tbody>
        </table>
      </div>
    `;

    this.querySelector('[data-act="adjustments"]')?.addEventListener(
      "click",
      () => {
        this.dispatchEvent(
          new CustomEvent("open-adjustments", {
            bubbles: true,
            composed: true,
          }),
        );
      },
    );
  }
}

customElements.define("app-summary-matrix", AppSummaryMatrix);
