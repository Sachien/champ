import {
  esc,
  formatDateDisplay,
  formatINR,
  todayISO,
} from "../core/formatters.js";

export function openAdjustments(popover, adjustments) {
  const list =
    (adjustments || [])
      .map(
        (adjustment) => `
      <div class="flex items-center justify-between py-1.5 px-2 border-b border-gray-6 text-xs">
        <div><span class="font-medium">${esc(adjustment.label)}</span> <span class="text-gray-11 font-mono-num">(${formatDateDisplay(adjustment.date)})</span></div>
        <div class="flex items-center gap-3">
          <span class="font-mono-num ${adjustment.amount >= 0 ? "cj-pnl-pos" : "cj-pnl-neg"}">${formatINR(adjustment.amount)}</span>
          <button data-del-adj="${esc(adjustment.id)}" class="text-red-text hover:underline">Delete</button>
        </div>
      </div>
    `,
      )
      .join("") ||
    '<div class="p-3 text-xs text-gray-11">No adjustments recorded.</div>';

  popover.wrapModal(
    "Account Adjustments",
    `
      <div class="rounded border border-gray-6 bg-gray-1 mb-3 max-h-48 overflow-y-auto">${list}</div>
      <form data-adj-form class="grid grid-cols-3 gap-2">
        <input name="label" placeholder="Description" required class="col-span-3 sm:col-span-1 h-8 px-2 rounded border border-gray-7 bg-gray-1 text-xs" />
        <input name="date" type="date" value="${todayISO()}" required class="h-8 px-2 rounded border border-gray-7 bg-gray-1 text-xs font-mono-num" />
        <input name="amount" type="number" placeholder="Amount (+/-)" required class="h-8 px-2 rounded border border-gray-7 bg-gray-1 text-xs font-mono-num" />
        <button type="submit" class="col-span-3 h-8 rounded bg-accent-9 text-white text-xs font-medium">+ Add Adjustment</button>
      </form>
    `,
  );

  popover.querySelectorAll("[data-del-adj]").forEach((button) => {
    button.addEventListener("click", () => {
      popover.dispatchEvent(
        new CustomEvent("delete-adjustment", {
          bubbles: true,
          composed: true,
          detail: { id: button.dataset.delAdj },
        }),
      );
      popover.close();
    });
  });
  popover
    .querySelector("[data-adj-form]")
    .addEventListener("submit", (event) => {
      event.preventDefault();
      const form = event.currentTarget;
      popover.dispatchEvent(
        new CustomEvent("add-adjustment", {
          bubbles: true,
          composed: true,
          detail: {
            label: form.label.value,
            date: form.date.value,
            amount: Number(form.amount.value),
          },
        }),
      );
      popover.close();
    });
}
