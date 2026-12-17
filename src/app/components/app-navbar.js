/**
 * <app-navbar> — Shared sticky top navigation bar matching Champion Journal.
 *
 * Attributes:
 * - active: 'trades' | 'positions' | 'summary'
 * - journal-name: string (displayed in journal selector)
 * - theme: 'light' | 'dark'
 *
 * Custom Events (bubbling, composed):
 * - open-new-trade: user clicked "+ Trade"
 * - toggle-theme: user clicked theme toggle icon
 * - open-backup: user clicked profile/backup icon
 * - open-ltp: user clicked LTP
 */
import { esc } from "../core/formatters.js";

const NAV_LINKS = [
  {
    key: "dashboard",
    label: "Dashboard",
    href: "./position-manager.html",
    disabled: true,
  },
  { key: "trades", label: "Trades", href: "./trade.html" },
  { key: "positions", label: "Positions", href: "./position-manager.html" },
  { key: "summary", label: "Summary", href: "./summary.html" },
  {
    key: "feed",
    label: "Feed",
    href: "./position-manager.html",
    disabled: true,
  },
  {
    key: "diary",
    label: "Diary",
    href: "./position-manager.html",
    disabled: true,
  },
  {
    key: "playbook",
    label: "Playbook",
    href: "./position-manager.html",
    disabled: true,
  },
];

class AppNavbar extends HTMLElement {
  static get observedAttributes() {
    return ["active", "journal-id", "theme"];
  }

  connectedCallback() {
    this.render();
  }

  set journals(value) {
    this._journals = value || [];
    this.render();
  }

  attributeChangedCallback() {
    this.render();
  }

  render() {
    const active = this.getAttribute("active") || "trades";
    const journals = this._journals || [];
    const activeJournalId = this.getAttribute("journal-id") || "";
    const isDark = this.getAttribute("theme") === "dark";

    const linksHtml = NAV_LINKS.map((item) => {
      const isActive = item.key === active;
      const cls = isActive
        ? "bg-gray-4 text-gray-12 font-medium"
        : item.disabled
          ? "text-gray-11/70 hover:bg-gray-a4 hover:text-gray-12"
          : "text-gray-11 hover:bg-gray-a4 hover:text-gray-12";
      const title = item.disabled
        ? 'title="Placeholder section (focus: Trades, Positions, Summary)"'
        : "";
      return `<a href="${item.href}" ${title} class="px-2.5 py-1.5 rounded-md text-sm font-medium transition-colors ${cls}">${item.label}</a>`;
    }).join("");

    this.innerHTML = `
      <header class="sticky top-0 z-40 border-b border-gray-6 bg-gray-1/95 backdrop-blur">
        <div class="flex h-12 items-center justify-between px-3 gap-2">
          <div class="flex items-center gap-2 min-w-0">
            <a href="./position-manager.html" class="flex items-center gap-1.5 mr-1 shrink-0" title="Champion Journal">
              <img src="./assets/images/logo.svg" alt="CJ" class="w-6 h-6 rounded" />
            </a>
            <nav class="flex items-center space-x-1 overflow-x-auto">${linksHtml}</nav>
          </div>
          <div class="flex items-center gap-2 shrink-0">
            <select data-journal class="h-8 max-w-40 px-2 rounded-md border border-gray-7 bg-gray-1 text-sm text-gray-12" aria-label="Select journal">
              ${journals.map((j) => `<option value="${esc(j.id)}" ${j.id === activeJournalId ? "selected" : ""}>${esc(j.name)}</option>`).join("")}
            </select>
            <button data-act="new-trade" title="Add New Trade" class="inline-flex items-center gap-1 h-8 px-3 rounded-md border border-gray-7 bg-gray-1 hover:bg-gray-a4 text-sm font-medium text-gray-12">
              <span>+ Trade</span>
            </button>
            <button data-act="ltp" title="Import LTP data" class="inline-flex items-center justify-center h-8 px-2.5 rounded-md border border-gray-7 bg-gray-1 hover:bg-gray-a4 text-sm font-medium text-gray-12">
              LTP
            </button>
            <button data-act="theme" title="Toggle theme" class="inline-flex items-center justify-center w-8 h-8 rounded-md border border-gray-7 bg-gray-1 hover:bg-gray-a4 text-gray-12 text-sm">
              ${isDark ? "☾" : "☀"}
            </button>
            <button data-act="backup" title="Journal JSON Backup & Data Manager" class="inline-flex items-center justify-center w-8 h-8 rounded-md border border-gray-7 bg-gray-1 hover:bg-gray-a4 text-gray-12 text-xs font-semibold">
              JSON
            </button>
          </div>
        </div>
      </header>
    `;

    this.querySelector('[data-act="new-trade"]')?.addEventListener(
      "click",
      () => {
        this.dispatchEvent(
          new CustomEvent("open-new-trade", { bubbles: true, composed: true }),
        );
      },
    );
    this.querySelector("[data-journal]")?.addEventListener("change", (event) => {
      this.dispatchEvent(new CustomEvent("journal-change", {
        bubbles: true,
        composed: true,
        detail: { journalId: event.target.value },
      }));
    });
    this.querySelector('[data-act="ltp"]')?.addEventListener("click", () => {
      this.dispatchEvent(
        new CustomEvent("open-ltp", { bubbles: true, composed: true }),
      );
    });
    this.querySelector('[data-act="theme"]')?.addEventListener("click", () => {
      this.dispatchEvent(
        new CustomEvent("toggle-theme", { bubbles: true, composed: true }),
      );
    });
    this.querySelector('[data-act="backup"]')?.addEventListener("click", () => {
      this.dispatchEvent(
        new CustomEvent("open-backup", { bubbles: true, composed: true }),
      );
    });
  }
}

customElements.define("app-navbar", AppNavbar);
