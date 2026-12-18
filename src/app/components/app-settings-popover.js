/**
 * <app-settings-popover> — Dialog manager for Column Visibility, JSON Backup/Import, Adjustments, and Help.
 *
 * Methods:
 * - openColumns({ gridKey, catalog, visibleColumns, defaultColumns })
 * - openBackup(jsonPayload)
 * - openAdjustments(adjustments)
 * - openHelp()
 *
 * Custom Events:
 * - columns-change: { detail: { gridKey, columns } }
 * - import-json: { detail: { json } }
 * - reset-db
 * - add-adjustment: { detail: { label, date, amount } }
 * - delete-adjustment: { detail: { id } }
 */
import {
  esc,
  formatDateDisplay,
  formatINR,
  todayISO,
} from "../core/formatters.js";
import { parseLtpResponse } from "../core/market-api.js";
import { copyText, pasteText } from "../utils/clipboard.js";

class AppSettingsPopover extends HTMLElement {
  close() {
    this.innerHTML = "";
  }

  wrapModal(title, bodyHtml) {
    this.innerHTML = `
      <div class="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" data-backdrop>
        <div class="w-full max-w-lg rounded-lg border border-gray-6 bg-gray-2 p-5 shadow-lg text-gray-12 max-h-[85dvh] overflow-y-auto">
          <div class="flex items-center justify-between border-b border-gray-6 pb-2.5 mb-3">
            <h3 class="text-base font-semibold">${esc(title)}</h3>
            <button data-close class="w-7 h-7 rounded hover:bg-gray-a4 text-gray-11">✕</button>
          </div>
          ${bodyHtml}
        </div>
      </div>
    `;
    this.querySelectorAll("[data-close]").forEach((b) =>
      b.addEventListener("click", () => this.close()),
    );
    this.querySelector("[data-backdrop]").addEventListener("click", (e) => {
      if (e.target === e.currentTarget) this.close();
    });
  }

  openColumns({ gridKey, catalog, visibleColumns, defaultColumns }) {
    const checks = catalog
      .map(
        (c) => `
      <label class="flex items-center gap-2 text-xs py-1 cursor-pointer">
        <input type="checkbox" value="${c.key}" ${visibleColumns.includes(c.key) ? "checked" : ""} class="accent-[var(--gold-9)]" />
        <span>${esc(c.description || c.label)}</span>
      </label>
    `,
      )
      .join("");

    this.wrapModal(
      "Table Column Settings",
      `
      <div class="grid grid-cols-2 gap-1 max-h-64 overflow-y-auto p-2 rounded border border-gray-6 bg-gray-1">${checks}</div>
      <div class="flex justify-between pt-3">
        <button data-reset-cols class="h-8 px-3 rounded border border-gray-7 hover:bg-gray-a4 text-xs">Reset Defaults</button>
        <button data-close class="h-8 px-4 rounded bg-accent-9 text-white text-xs font-medium">Done</button>
      </div>
    `,
    );

    const emit = () => {
      const cols = [
        ...this.querySelectorAll('input[type="checkbox"]:checked'),
      ].map((i) => i.value);
      this.dispatchEvent(
        new CustomEvent("columns-change", {
          bubbles: true,
          composed: true,
          detail: { gridKey, columns: cols },
        }),
      );
    };
    this.querySelectorAll('input[type="checkbox"]').forEach((cb) =>
      cb.addEventListener("change", emit),
    );
    this.querySelector("[data-reset-cols]").addEventListener("click", () => {
      this.dispatchEvent(
        new CustomEvent("columns-change", {
          bubbles: true,
          composed: true,
          detail: { gridKey, columns: [...defaultColumns] },
        }),
      );
      this.close();
    });
  }

  openBackup(jsonPayload, backupPayload = null) {
    this.wrapModal(
      "Single-JSON Journal Backup & Restore",
      `
      <p class="text-xs text-gray-11 mb-2">All trades, positions, tags, notes, and settings live in one JSON object in localStorage.</p>
      <textarea data-json rows="10" class="w-full p-2 rounded border border-gray-7 bg-gray-1 font-mono-num text-[11px]">${esc(jsonPayload)}</textarea>
      <div class="flex justify-end gap-2 pt-2">
        <button data-download class="h-8 px-3 rounded border border-gray-7 hover:bg-gray-a4 text-xs font-medium">Download DB</button>
        <button data-download-backups ${backupPayload ? "" : "disabled"} class="h-8 px-3 rounded border border-gray-7 hover:bg-gray-a4 text-xs font-medium disabled:opacity-50">Download backups</button>
        <button data-copy-json class="h-8 px-3 rounded border border-gray-7 hover:bg-gray-a4 text-xs">Copy</button><button data-paste-json class="h-8 px-3 rounded border border-gray-7 hover:bg-gray-a4 text-xs">Paste</button>
      </div>
      <p data-json-status class="text-xs text-gray-11" role="status"></p>
      <div class="flex flex-wrap justify-between gap-2 pt-3">
        <button data-reset-db class="h-8 px-3 rounded border border-red-9 text-red-text hover:bg-red-3 text-xs">Reset Sample Data</button>
        <div class="flex gap-2">
          <button data-import class="h-8 px-4 rounded bg-accent-9 text-white text-xs font-medium">Import JSON</button>
        </div>
      </div>
    `,
    );
    const jsonArea = this.querySelector("[data-json]");
    const jsonStatus = this.querySelector("[data-json-status]");
    this.querySelector("[data-copy-json]").addEventListener(
      "click",
      async () => {
        try {
          await copyText(jsonArea.value);
          jsonStatus.textContent = "Copied to clipboard.";
        } catch {
          jsonStatus.textContent = "Clipboard access was blocked.";
        }
      },
    );
    this.querySelector("[data-paste-json]").addEventListener(
      "click",
      async () => {
        try {
          jsonArea.value = await pasteText();
          jsonStatus.textContent = "Pasted from clipboard.";
        } catch {
          jsonStatus.textContent =
            "Clipboard access was blocked; paste the JSON manually.";
        }
      },
    );
    const downloadDB = (json, label) => {
      const blob = new Blob([json], {
        type: "application/json",
      });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      const timestamp = new Date().toISOString().replace(/[:.]/g, "-");
      a.download = `champion-journal-${label}-${timestamp}.json`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 0);
    };
    this.querySelector("[data-download]").addEventListener("click", () => {
      downloadDB(jsonArea.value, "db");
    });
    this.querySelector("[data-download-backups]").addEventListener("click", () => {
      if (backupPayload) {
        downloadDB(backupPayload, "backups");
      }
    });
    this.querySelector("[data-import]").addEventListener("click", () => {
      this.dispatchEvent(
        new CustomEvent("import-json", {
          bubbles: true,
          composed: true,
          detail: { json: this.querySelector("[data-json]").value },
        }),
      );
      this.close();
    });
    this.querySelector("[data-reset-db]").addEventListener("click", () => {
      if (window.confirm("Reset journal back to seeded sample trades?")) {
        this.dispatchEvent(
          new CustomEvent("reset-db", { bubbles: true, composed: true }),
        );
        this.close();
      }
    });
  }

  openLtpImport(openPositionCount) {
    this.wrapModal(
      "Import LTP Data",
      `
      <p class="text-xs text-gray-11 mb-2">${
        openPositionCount
          ? `Opened a market tab for ${openPositionCount} open position${openPositionCount === 1 ? "" : "s"}. Paste its JSON response below.`
          : "No open positions were found to request LTP data for."
      }</p>
      <label class="block text-xs font-medium text-gray-11">LTP response JSON
        <textarea data-ltp-json rows="10" placeholder="Click to paste from clipboard, or paste JSON here" class="mt-1 w-full p-2 rounded border border-gray-7 bg-gray-1 font-mono-num text-[11px]"></textarea>
      </label>
      <p data-ltp-status class="mt-1 text-xs text-gray-11" role="status"></p>
      <p data-ltp-error class="hidden mt-2 text-xs text-red-text" role="alert"></p>
      <div class="flex items-center justify-between gap-2 pt-3">
        <div class="flex gap-2">
          <button data-copy-ltp class="h-8 px-3 rounded border border-gray-7 hover:bg-gray-a4 text-xs">Copy</button>
          <button data-paste-ltp class="h-8 px-3 rounded border border-gray-7 hover:bg-gray-a4 text-xs">Paste</button>
        </div>
        <div class="flex gap-2">
        <button data-close class="h-8 px-3 rounded border border-gray-7 hover:bg-gray-a4 text-xs">Cancel</button>
        <button data-save-ltp class="h-8 px-4 rounded bg-accent-9 text-white text-xs font-medium">Save LTP data</button>
        </div>
      </div>
    `,
    );

    const textarea = this.querySelector("[data-ltp-json]");
    const statusElement = this.querySelector("[data-ltp-status]");
    const errorElement = this.querySelector("[data-ltp-error]");

    this.querySelector("[data-paste-ltp]").addEventListener(
      "click",
      async () => {
        try {
          const clipboardText = await pasteText();
          if (!clipboardText.trim()) {
            statusElement.textContent =
              "Clipboard is empty; paste the JSON manually.";
            return;
          }
          textarea.value = clipboardText;
          errorElement.textContent = "";
          errorElement.classList.add("hidden");
          statusElement.textContent = "Pasted from clipboard.";
        } catch {
          statusElement.textContent =
            "Clipboard access was blocked; paste the JSON manually.";
        }
      },
    );
    this.querySelector("[data-copy-ltp]").addEventListener(
      "click",
      async () => {
        try {
          await copyText(textarea.value);
          statusElement.textContent = "Copied to clipboard.";
        } catch {
          statusElement.textContent = "Clipboard access was blocked.";
        }
      },
    );
    textarea.addEventListener("input", () => {
      errorElement.textContent = "";
      errorElement.classList.add("hidden");
      statusElement.textContent = "";
    });

    this.querySelector("[data-save-ltp]").addEventListener("click", () => {
      try {
        const ltpMap = parseLtpResponse(textarea.value.trim());
        this.dispatchEvent(
          new CustomEvent("import-ltp", {
            bubbles: true,
            composed: true,
            detail: { ltpMap },
          }),
        );
        this.close();
      } catch (error) {
        const message =
          error instanceof Error ? error.message : "Unable to import LTP data";
        errorElement.textContent = message;
        errorElement.classList.remove("hidden");
      }
    });
  }

  openAdjustments(adjustments) {
    const list =
      (adjustments || [])
        .map(
          (a) => `
      <div class="flex items-center justify-between py-1.5 px-2 border-b border-gray-6 text-xs">
        <div><span class="font-medium">${esc(a.label)}</span> <span class="text-gray-11 font-mono-num">(${formatDateDisplay(a.date)})</span></div>
        <div class="flex items-center gap-3">
          <span class="font-mono-num ${a.amount >= 0 ? "cj-pnl-pos" : "cj-pnl-neg"}">${formatINR(a.amount)}</span>
          <button data-del-adj="${a.id}" class="text-red-text hover:underline">Delete</button>
        </div>
      </div>
    `,
        )
        .join("") ||
      '<div class="p-3 text-xs text-gray-11">No adjustments recorded.</div>';

    this.wrapModal(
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

    this.querySelectorAll("[data-del-adj]").forEach((b) => {
      b.addEventListener("click", () => {
        this.dispatchEvent(
          new CustomEvent("delete-adjustment", {
            bubbles: true,
            composed: true,
            detail: { id: b.dataset.delAdj },
          }),
        );
        this.close();
      });
    });
    this.querySelector("[data-adj-form]").addEventListener("submit", (e) => {
      e.preventDefault();
      const f = e.currentTarget;
      this.dispatchEvent(
        new CustomEvent("add-adjustment", {
          bubbles: true,
          composed: true,
          detail: {
            label: f.label.value,
            date: f.date.value,
            amount: Number(f.amount.value),
          },
        }),
      );
      this.close();
    });
  }

  openHelp() {
    this.wrapModal(
      "Champion Journal — Quick Guide",
      `
      <ul class="space-y-2 text-xs text-gray-11 list-disc pl-4">
        <li><strong class="text-gray-12">100% Client-Side:</strong> All trades, legs, notes, and calculations run locally in your browser and persist in <code>localStorage</code>.</li>
        <li><strong class="text-gray-12">Trades Page:</strong> Click any symbol to inspect legs, pyramid/exit, or add notes.</li>
        <li><strong class="text-gray-12">Position Manager:</strong> Click underlined <em>Current SL</em> or <em>CMP</em> values to update open risk and unrealised gains live.</li>
        <li><strong class="text-gray-12">LTP:</strong> Open the market quote tab, copy its JSON response, then paste and save it to use those LTPs across the journal.</li>
        <li><strong class="text-gray-12">Backup:</strong> Use the <strong>JSON</strong> button in the header to export or restore your entire database.</li>
      </ul>
    `,
    );
  }
}

customElements.define("app-settings-popover", AppSettingsPopover);
