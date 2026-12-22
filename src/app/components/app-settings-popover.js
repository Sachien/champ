/**
 * <app-settings-popover> — Dialog host for columns, backup, LTP, adjustments, and help.
 * Its focused dialog views live in adjacent settings-* modules.
 */
import { esc } from "../core/formatters.js";
import { openColumns } from "./settings-columns.js";
import { openBackup } from "./settings-backup.js";
import { openLtpImport } from "./settings-ltp-import.js";
import { openDeltaDetails } from "./settings-delta-details.js";
import { openAdjustments } from "./settings-adjustments.js";
import { openHelp } from "./settings-help.js";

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
    this.querySelectorAll("[data-close]").forEach((button) =>
      button.addEventListener("click", () => this.close()),
    );
    this.querySelector("[data-backdrop]").addEventListener("click", (event) => {
      if (event.target === event.currentTarget) this.close();
    });
  }

  openColumns(options) {
    openColumns(this, options);
  }

  openBackup(jsonPayload, backupPayload = null) {
    openBackup(this, jsonPayload, backupPayload);
  }

  openLtpImport(openPositionCount) {
    openLtpImport(this, openPositionCount);
  }

  openDeltaDetails(options) {
    openDeltaDetails(this, options);
  }

  openAdjustments(adjustments) {
    openAdjustments(this, adjustments);
  }

  openHelp() {
    openHelp(this);
  }
}

customElements.define("app-settings-popover", AppSettingsPopover);
