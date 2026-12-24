import { esc } from "../core/formatters.js";

export function openColumns(
  popover,
  { gridKey, catalog, visibleColumns, defaultColumns, isCompactTable = false },
) {
  const checks = catalog
    .map(
      (column) => `
      <label class="flex items-center gap-2 text-xs py-1 cursor-pointer">
        <input data-column type="checkbox" value="${column.key}" ${visibleColumns.includes(column.key) ? "checked" : ""} class="accent-[var(--gold-9)]" />
        <span>${esc(column.description || column.label)}</span>
      </label>
    `,
    )
    .join("");

  popover.wrapModal(
    "Table Column Settings",
    `
      <div class="grid grid-cols-2 gap-1 max-h-64 overflow-y-auto p-2 rounded border border-gray-6 bg-gray-1">${checks}</div>
      <div class="flex justify-between pt-3">
        <div class="flex items-center gap-3">
          <button data-reset-cols class="h-8 px-3 rounded border border-gray-7 hover:bg-gray-a4 text-xs">Reset Defaults</button>
          ${
            gridKey === "positionManager"
              ? `<label class="flex items-center gap-1.5 text-xs cursor-pointer"><input data-compact-table type="checkbox" ${isCompactTable ? "checked" : ""} class="accent-[var(--gold-9)]" />Compact</label>`
              : ""
          }
        </div>
        <button data-close class="h-8 px-4 rounded bg-accent-9 text-white text-xs font-medium">Done</button>
      </div>
    `,
  );

  const emit = () => {
    const columns = [...popover.querySelectorAll("[data-column]:checked")].map(
      (input) => input.value,
    );
    popover.dispatchEvent(
      new CustomEvent("columns-change", {
        bubbles: true,
        composed: true,
        detail: { gridKey, columns },
      }),
    );
  };
  popover
    .querySelectorAll("[data-column]")
    .forEach((checkbox) => checkbox.addEventListener("change", emit));
  popover
    .querySelector("[data-compact-table]")
    ?.addEventListener("change", (event) => {
      popover.dispatchEvent(
        new CustomEvent("compact-table-change", {
          bubbles: true,
          composed: true,
          detail: { isCompactTable: event.currentTarget.checked },
        }),
      );
    });
  popover.querySelector("[data-reset-cols]").addEventListener("click", () => {
    popover.dispatchEvent(
      new CustomEvent("columns-change", {
        bubbles: true,
        composed: true,
        detail: { gridKey, columns: [...defaultColumns] },
      }),
    );
    popover.close();
  });
}
