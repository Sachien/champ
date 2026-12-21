export function openLtpData(popover, previousLtpMap) {
  popover.wrapModal(
    "Previous LTP Data",
    `
      <p class="mb-2 text-xs text-gray-11">These local quotes are the saved comparison prices used by Positions. Uploading replaces this journal's previous LTP map.</p>
      <textarea data-previous-ltp-json rows="12" spellcheck="false" readonly class="w-full rounded border border-gray-7 bg-gray-1 p-2 font-mono-num text-[11px]"></textarea>
      <p data-ltp-data-status class="mt-1 text-xs text-gray-11" role="status"></p>
      <div class="flex justify-end gap-2 pt-3">
        <button data-download-previous-ltp class="h-8 rounded border border-gray-7 px-3 text-xs font-medium hover:bg-gray-a4">Download JSON</button>
        <button data-upload-previous-ltp class="h-8 rounded bg-accent-9 px-4 text-xs font-medium text-white">Upload JSON</button>
        <input data-previous-ltp-file type="file" accept=".json,application/json" class="hidden" />
      </div>
    `,
  );

  const textarea = popover.querySelector("[data-previous-ltp-json]");
  const status = popover.querySelector("[data-ltp-data-status]");
  const fileInput = popover.querySelector("[data-previous-ltp-file]");
  textarea.value = JSON.stringify(previousLtpMap || {}, null, 2);

  popover
    .querySelector("[data-download-previous-ltp]")
    .addEventListener("click", () => {
      const blob = new Blob([textarea.value], { type: "application/json" });
      const link = document.createElement("a");
      link.href = URL.createObjectURL(blob);
      link.download = `previous-ltp-${new Date().toISOString().slice(0, 10)}.json`;
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 0);
    });

  popover
    .querySelector("[data-upload-previous-ltp]")
    .addEventListener("click", () => fileInput.click());
  fileInput.addEventListener("change", async () => {
    const file = fileInput.files?.[0];
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text());
      if (!parsed || typeof parsed !== "object" || Array.isArray(parsed))
        throw new Error("JSON must be an object keyed by symbol.");
      for (const [symbol, quote] of Object.entries(parsed)) {
        if (
          !symbol ||
          symbol.startsWith("NSE:") ||
          !Number.isFinite(Number(quote?.ltp)) ||
          Number(quote.ltp) <= 0 ||
          !/^\d{4}-\d{2}-\d{2}$/.test(quote.date || "")
        )
          throw new Error(
            `Invalid previous LTP quote for ${symbol || "symbol"}.`,
          );
      }
      textarea.value = JSON.stringify(parsed, null, 2);
      popover.dispatchEvent(
        new CustomEvent("import-previous-ltp", {
          bubbles: true,
          composed: true,
          detail: { ltpMap: parsed },
        }),
      );
      popover.close();
    } catch (error) {
      status.textContent =
        error instanceof Error ? error.message : "Unable to upload LTP JSON.";
    } finally {
      fileInput.value = "";
    }
  });
}
