import { wireSharedShell } from "./shared-shell.js";
import { getState, getActiveJournal, subscribe } from "../core/store.js";
import { computeTradeMetrics } from "../core/journal-engine.js";
import { buildTradeFeed } from "../core/trade-feed.js";
import {
  esc,
  formatDateDisplay,
  formatINR,
  formatPrice,
} from "../core/formatters.js";

const EVENT_TYPES = [
  { key: "opened", label: "Open Trades" },
  { key: "pyramid", label: "Pyramid Trades" },
  { key: "partial", label: "Partial Exits" },
  { key: "closed", label: "Closed Trades" },
  { key: "adjustment", label: "Adjustments" },
];

export function mountPage() {
  const viewSlot = document.querySelector("#view-slot");
  const ui = {
    selected: new Set(EVENT_TYPES.map((item) => item.key)),
    trades: [],
  };
  const controller = new AbortController();
  const { syncNavbar } = wireSharedShell(() => ui.trades, controller.signal);

  function render() {
    syncNavbar();
    const journal = getActiveJournal(getState());
    ui.trades = journal.trades.map((trade) =>
      computeTradeMetrics(trade, journal.ltpMap, journal.ltpOverrides),
    );
    const events = buildTradeFeed(journal.trades).filter((event) =>
      ui.selected.has(event.category),
    );
    viewSlot.innerHTML = `
      <div class="flex min-h-full flex-col md:flex-row">
        <aside class="w-full shrink-0 border-b border-gray-6 p-3 md:w-60 md:border-b-0 md:border-r">
          <h1 class="mb-3 text-base font-semibold">Events</h1>
          <div class="space-y-2">${EVENT_TYPES.map(
            (item) => `
            <label class="flex cursor-pointer items-center gap-2 text-sm text-gray-12">
              <input data-event-filter="${item.key}" type="checkbox" ${ui.selected.has(item.key) ? "checked" : ""} class="accent-accent-9" />
              ${item.label}
            </label>`,
          ).join("")}</div>
        </aside>
        <section class="min-w-0 flex-1 space-y-2 p-3" aria-label="Trade events">
          ${events.length ? events.map(renderEvent).join("") : '<p class="p-4 text-sm text-gray-11">No trade events match these filters.</p>'}
        </section>
      </div>`;
    viewSlot.querySelectorAll("[data-event-filter]").forEach((input) => {
      input.addEventListener("change", () => {
        if (input.checked) ui.selected.add(input.dataset.eventFilter);
        else ui.selected.delete(input.dataset.eventFilter);
        render();
      });
    });
    viewSlot.querySelectorAll("[data-view-trade]").forEach((button) => {
      button.addEventListener("click", () => {
        document.dispatchEvent(
          new CustomEvent("open-trade", {
            detail: { id: button.dataset.viewTrade },
          }),
        );
      });
    });
  }

  const unsubscribe = subscribe(render);
  render();
  return () => {
    controller.abort();
    unsubscribe();
  };
}

function renderEvent(event) {
  const titles = {
    opened: "Trade Opened Order",
    pyramid: "Pyramid Order",
    partial: "Partial Exit Order",
    closed: "Close Trade Order",
    adjustment: "Trade Adjustment",
  };
  const icons = {
    opened: "↔",
    pyramid: "⇈",
    partial: "↘",
    closed: "✕",
    adjustment: "±",
  };
  const direction =
    event.category === "opened" || event.category === "pyramid"
      ? `<span class="ml-2 font-medium text-gray-12">${esc(event.direction.toUpperCase())}</span>`
      : "";
  return `
    <article class="rounded-lg border border-gray-6 bg-gray-1 p-3 shadow-sm">
      <div class="flex items-start gap-3">
        <span class="pt-0.5 text-xl font-semibold text-gray-11" aria-hidden="true">${icons[event.category]}</span>
        <div class="min-w-0 flex-1">
          <h2 class="text-sm font-semibold">${titles[event.category]} for ${esc(event.symbol)}</h2>
          <p class="mt-1 text-sm text-gray-11">${formatDateDisplay(event.date)}${direction}</p>
          <p class="mt-2 flex flex-wrap gap-x-2 gap-y-1 text-sm">
            ${
              event.category === "adjustment"
                ? `<span>Gross P&amp;L: <span class="font-mono-num">${formatINR(event.grossPnl, 2)}</span></span>
            <span>Charges: <span class="font-mono-num">${formatINR(event.charges, 2)}</span></span>
            <span>Net P&amp;L: <span class="font-mono-num">${formatINR(event.grossPnl - event.charges, 2)}</span></span>
            ${event.description ? `<span>Description: <span class="text-gray-12">${esc(event.description)}</span></span>` : ""}`
                : `<span>Quantity: <span class="font-mono-num">${formatINR(event.qty)}</span></span>
            <span>Price: <span class="font-mono-num">${formatPrice(event.price)}</span></span>
            <span>Charges: <span class="font-mono-num">${formatINR(event.charges, 2)}</span></span>`
            }
          </p>
          <button data-view-trade="${esc(event.tradeId)}" class="mt-2 h-8 rounded-md border border-gray-7 px-3 text-sm font-medium hover:bg-gray-a4">View Details</button>
        </div>
      </div>
    </article>`;
}
