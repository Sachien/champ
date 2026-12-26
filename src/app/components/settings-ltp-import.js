import { parseLtpResponse } from "../data/market/ltp-import-parser.js";
import { copyText, pasteText } from "../utils/clipboard.js";

export function openLtpImport(popover, openPositionCount) {
  popover.wrapModal(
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

  const textarea = popover.querySelector("[data-ltp-json]");
  const status = popover.querySelector("[data-ltp-status]");
  const error = popover.querySelector("[data-ltp-error]");
  popover
    .querySelector("[data-paste-ltp]")
    .addEventListener("click", async () => {
      try {
        const clipboardText = await pasteText();
        if (!clipboardText.trim()) {
          status.textContent = "Clipboard is empty; paste the JSON manually.";
          return;
        }
        textarea.value = clipboardText;
        error.textContent = "";
        error.classList.add("hidden");
        status.textContent = "Pasted from clipboard.";
      } catch {
        status.textContent =
          "Clipboard access was blocked; paste the JSON manually.";
      }
    });
  popover
    .querySelector("[data-copy-ltp]")
    .addEventListener("click", async () => {
      try {
        await copyText(textarea.value);
        status.textContent = "Copied to clipboard.";
      } catch {
        status.textContent = "Clipboard access was blocked.";
      }
    });
  textarea.addEventListener("input", () => {
    error.textContent = "";
    error.classList.add("hidden");
    status.textContent = "";
  });
  popover.querySelector("[data-save-ltp]").addEventListener("click", () => {
    try {
      const ltpMap = parseLtpResponse(textarea.value.trim());
      popover.dispatchEvent(
        new CustomEvent("import-ltp", {
          bubbles: true,
          composed: true,
          detail: { ltpMap },
        }),
      );
      popover.close();
    } catch (cause) {
      error.textContent =
        cause instanceof Error ? cause.message : "Unable to import LTP data";
      error.classList.remove("hidden");
    }
  });
}
