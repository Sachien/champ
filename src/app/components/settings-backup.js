import { esc } from "../core/formatters.js";

function formatDatabase(database) {
  if (!database || typeof database !== "object" || Array.isArray(database))
    return JSON.stringify(database, null, 2);
  const { activeJournalId, version, lastSavedAt, ...remaining } = database;
  return JSON.stringify(
    { activeJournalId, version, lastSavedAt, ...remaining },
    null,
    2,
  );
}

export function openBackup(popover, jsonPayload, backupPayload = null) {
  let backups = [];
  try {
    const parsed = JSON.parse(backupPayload || "[]");
    if (Array.isArray(parsed)) backups = parsed;
  } catch {
    backups = [];
  }
  let initialJSON = jsonPayload;
  try {
    initialJSON = formatDatabase(JSON.parse(jsonPayload));
  } catch {
    // Keep the supplied text visible if it is not valid JSON.
  }

  popover.wrapModal(
    "Single-JSON Journal Backup & Restore",
    `
      <p class="text-xs text-gray-11 mb-2">All trades, positions, tags, notes, and settings live in one JSON object in localStorage.</p>
      <label class="block text-xs text-gray-11 mb-2">Saved backups
        <select data-backup-select ${backups.length ? "" : "disabled"} class="mt-1 w-full h-9 px-2 rounded border border-gray-7 bg-gray-1 text-sm text-gray-12">
          <option value="">Select a backup</option>
          ${backups.map((backup, index) => `<option value="${index}">${esc(backup.lastSavedAt || "Unknown save time")}</option>`).join("")}
        </select>
      </label>
      <p class="text-xs text-gray-11 mb-2">Selecting a backup fills the editor; it does not import it.</p>
      <textarea data-json rows="10" class="w-full p-2 rounded border border-gray-7 bg-gray-1 font-mono-num text-[11px]">${esc(initialJSON)}</textarea>
      <div class="flex justify-end gap-2 pt-2">
        <button data-download class="h-8 px-3 rounded border border-gray-7 hover:bg-gray-a4 text-xs font-medium">Download DB</button>
        <button data-download-backups ${backups.length ? "" : "disabled"} class="h-8 px-3 rounded border border-gray-7 hover:bg-gray-a4 text-xs font-medium disabled:opacity-50">Download backups</button>
      </div>
      <div class="flex flex-wrap justify-between gap-2 pt-3">
        <button data-reset-db class="h-8 px-3 rounded border border-red-9 text-red-text hover:bg-red-3 text-xs">Reset Sample Data</button>
        <div class="flex gap-2"><button data-import class="h-8 px-4 rounded bg-accent-9 text-white text-xs font-medium">Import JSON</button></div>
      </div>
    `,
  );

  const jsonArea = popover.querySelector("[data-json]");
  popover
    .querySelector("[data-backup-select]")
    .addEventListener("change", (event) => {
      if (!event.currentTarget.value) return;
      const backup = backups[Number(event.currentTarget.value)];
      if (backup) jsonArea.value = formatDatabase(backup);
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
