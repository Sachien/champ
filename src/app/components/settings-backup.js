import { esc } from "../core/formatters.js";
import { copyText, pasteText } from "../utils/clipboard.js";

export function openBackup(popover, jsonPayload, backupPayload = null) {
  popover.wrapModal(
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
        <div class="flex gap-2"><button data-import class="h-8 px-4 rounded bg-accent-9 text-white text-xs font-medium">Import JSON</button></div>
      </div>
    `,
  );

  const jsonArea = popover.querySelector("[data-json]");
  const status = popover.querySelector("[data-json-status]");
  popover
    .querySelector("[data-copy-json]")
    .addEventListener("click", async () => {
      try {
        await copyText(jsonArea.value);
        status.textContent = "Copied to clipboard.";
      } catch {
        status.textContent = "Clipboard access was blocked.";
      }
    });
  popover
    .querySelector("[data-paste-json]")
    .addEventListener("click", async () => {
      try {
        jsonArea.value = await pasteText();
        status.textContent = "Pasted from clipboard.";
      } catch {
        status.textContent =
          "Clipboard access was blocked; paste the JSON manually.";
      }
    });

  const downloadDB = (json, label) => {
    const blob = new Blob([json], { type: "application/json" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    const timestamp = new Date().toISOString().replace(/[:.]/g, "-");
    link.download = `champion-journal-${label}-${timestamp}.json`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 0);
  };
  popover.querySelector("[data-download]").addEventListener("click", () => {
    downloadDB(jsonArea.value, "db");
  });
  popover
    .querySelector("[data-download-backups]")
    .addEventListener("click", () => {
      if (backupPayload) downloadDB(backupPayload, "backups");
    });
  popover.querySelector("[data-import]").addEventListener("click", () => {
    popover.dispatchEvent(
      new CustomEvent("import-json", {
        bubbles: true,
        composed: true,
        detail: { json: jsonArea.value },
      }),
    );
    popover.close();
  });
  popover.querySelector("[data-reset-db]").addEventListener("click", () => {
    if (window.confirm("Reset journal back to seeded sample trades?")) {
      popover.dispatchEvent(
        new CustomEvent("reset-db", { bubbles: true, composed: true }),
      );
      popover.close();
    }
  });
}
