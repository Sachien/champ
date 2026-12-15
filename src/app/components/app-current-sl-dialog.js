/** Dialog for editing a trade's current stop-loss. */
class AppCurrentSlDialog extends HTMLElement {
  constructor() {
    super();
  }

  connectedCallback() {
    if (this.dialog) return;
    this.innerHTML = `
      <dialog class="rounded-md border border-gray-6 bg-gray-1 p-4 text-gray-12 shadow-xl backdrop:bg-black/40">
        <form method="dialog" class="min-w-64 space-y-4">
          <h2 class="font-semibold">Update Current Stoploss</h2>
          <label class="block text-sm text-gray-11">Stoploss (₹)
            <input name="currentSl" type="number" step="any" class="mt-1 w-full rounded border border-gray-6 bg-gray-1 px-2 py-1 text-gray-12" />
          </label>
          <div class="flex justify-end gap-2">
            <button type="button" data-breakeven class="rounded border border-gray-6 px-3 py-1 text-sm hover:bg-gray-3">Breakeven</button>
            <button value="cancel" class="rounded border border-gray-6 px-3 py-1 text-sm hover:bg-gray-3">Cancel</button>
            <button value="save" class="rounded bg-accent-9 px-3 py-1 text-sm text-white">Save</button>
          </div>
        </form>`;

    this.dialog = this.querySelector("dialog");
    this.input = this.querySelector("[name=currentSl]");
    this.dialog.addEventListener("click", (event) => {
      if (event.target === this.dialog) this.dialog.close("cancel");
    });
    this.querySelector("[data-breakeven]").addEventListener("click", () => {
      this.input.value = String(this.trade?.entry ?? "");
      this.input.focus();
    });
    this.dialog.addEventListener("close", () => {
      if (
        this.dialog.returnValue === "save" &&
        this.input.value !== "" &&
        Number.isFinite(Number(this.input.value))
      ) {
        this.dispatchEvent(
          new CustomEvent("save-current-sl", {
            bubbles: true,
            composed: true,
            detail: { id: this.trade.id, currentSl: Number(this.input.value) },
          }),
        );
      }
      this.remove();
    });
  }

  open(trade) {
    this.trade = trade;
    this.input.value = String(trade.currentSl);
    this.dialog.showModal();
  }
}

customElements.define("app-current-sl-dialog", AppCurrentSlDialog);
