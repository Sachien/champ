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
  { key: "trades", label: "Trades", href: "./trade.html" },
  { key: "positions", label: "Positions", href: "./position-manager.html" },
  { key: "summary", label: "Summary", href: "./summary.html" },
];

class AppNavbar extends HTMLElement {
  constructor() {
    super();
    this.handleOutsideClick = (event) => {
      this.querySelectorAll("[data-nav-menu], [data-settings-menu]").forEach(
        (menu) => {
          if (!menu.contains(event.target)) menu.open = false;
        },
      );
    };
    this.handleEscape = (event) => {
      if (event.key === "Escape") {
        this.querySelectorAll("[data-nav-menu], [data-settings-menu]").forEach(
          (menu) => {
            menu.open = false;
          },
        );
      }
    };
  }

  static get observedAttributes() {
    return ["active", "journal-id", "theme", "firebase-user"];
  }

  connectedCallback() {
    document.addEventListener("click", this.handleOutsideClick);
    document.addEventListener("keydown", this.handleEscape);
    this.render();
  }

  disconnectedCallback() {
    document.removeEventListener("click", this.handleOutsideClick);
    document.removeEventListener("keydown", this.handleEscape);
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
    const firebaseUser = this.getAttribute("firebase-user") || "";

    const linksHtml = NAV_LINKS.map((item) => {
      const isActive = item.key === active;
      const cls = isActive
        ? "bg-gray-4 text-gray-12 font-medium"
        : "text-gray-11 hover:bg-gray-a4 hover:text-gray-12";
      return `<a href="${item.href}" class="px-2.5 py-1.5 rounded-md text-sm font-medium transition-colors ${cls}">${item.label}</a>`;
    }).join("");
    const mobileLinksHtml = NAV_LINKS.map((item) => {
      const isActive = item.key === active;
      const cls = isActive
        ? "bg-gray-4 text-gray-12 font-medium"
        : "text-gray-11 hover:bg-gray-a4 hover:text-gray-12";
      return `<a href="${item.href}" class="block rounded-md px-3 py-2 text-sm ${cls}">${item.label}</a>`;
    }).join("");

    this.innerHTML = `
      <header class="sticky top-0 z-40 border-b border-gray-6 bg-gray-1/95 backdrop-blur">
        <div class="flex h-12 items-center justify-between px-3 gap-2">
          <div class="flex items-center gap-2 min-w-0">
            <details data-nav-menu class="relative shrink-0 md:hidden">
              <summary aria-label="Page navigation" title="Pages" class="flex list-none cursor-pointer items-center justify-center w-8 h-8 rounded-md border border-gray-7 bg-gray-1 hover:bg-gray-a4 text-gray-12 text-lg">☰</summary>
              <nav class="absolute left-0 top-10 z-50 w-48 rounded-md border border-gray-6 bg-gray-1 p-1 shadow-lg">${mobileLinksHtml}</nav>
            </details>
            <a href="./position-manager.html" class="flex items-center gap-1.5 mr-1 shrink-0" title="Champion Journal">
              <img src="./assets/images/logo.svg" alt="CJ" class="w-6 h-6 rounded" />
            </a>
            <nav class="hidden md:flex items-center space-x-1 overflow-x-auto">${linksHtml}</nav>
          </div>
          <div class="flex items-center gap-2 shrink-0">
            <button data-act="firebase-save" title="Save journal to Firebase" class="inline-flex items-center h-8 px-2.5 rounded-md border border-gray-7 bg-gray-1 hover:bg-gray-a4 text-sm font-medium text-gray-12">Save</button>
            <button data-act="new-trade" title="Add New Trade" class="inline-flex items-center gap-1 h-8 px-3 rounded-md border border-gray-7 bg-gray-1 hover:bg-gray-a4 text-sm font-medium text-gray-12">
              <span>+ Trade</span>
            </button>
            <button data-act="ltp" title="Import LTP data" class="inline-flex items-center justify-center h-8 px-2.5 rounded-md border border-gray-7 bg-gray-1 hover:bg-gray-a4 text-sm font-medium text-gray-12">
              LTP
            </button>
            <details data-settings-menu class="relative">
              <summary aria-label="Settings" title="Settings" class="flex list-none cursor-pointer items-center justify-center w-8 h-8 rounded-md border border-gray-7 bg-gray-1 hover:bg-gray-a4 text-gray-12 text-lg">⚙</summary>
              <div class="absolute right-0 top-10 z-50 w-56 rounded-md border border-gray-6 bg-gray-1 p-2 shadow-lg">
                <label class="block text-[11px] text-gray-11 mb-1" for="journal-select">Journal</label>
                <select id="journal-select" data-journal class="h-8 w-full px-2 rounded-md border border-gray-7 bg-gray-1 text-sm text-gray-12" aria-label="Select journal">
                  ${journals.map((j) => `<option value="${esc(j.id)}" ${j.id === activeJournalId ? "selected" : ""}>${esc(j.name)}</option>`).join("")}
                </select>
                <button data-act="theme" class="mt-2 flex w-full items-center gap-2 rounded px-2 py-1.5 text-left text-sm text-gray-12 hover:bg-gray-a4">
                  <span aria-hidden="true">${isDark ? "☀" : "☾"}</span>${isDark ? "Light theme" : "Dark theme"}
                </button>
                <div class="px-2 py-1 text-[11px] text-gray-11">${firebaseUser ? `Signed in: ${esc(firebaseUser)}` : "Not signed in to Firebase"}</div>
                <button data-act="firebase-auth" class="flex w-full items-center gap-2 rounded px-2 py-1.5 text-left text-sm text-gray-12 hover:bg-gray-a4">${firebaseUser ? "Sign out of Firebase" : "Sign in with Google"}</button>
                <button data-act="backup" title="Journal JSON Backup & Data Manager" class="flex w-full items-center gap-2 rounded px-2 py-1.5 text-left text-sm text-gray-12 hover:bg-gray-a4">
                  <span aria-hidden="true">▤</span>JSON / Backup
                </button>
                <button data-act="ltp-data" title="Manage saved previous LTP quotes" class="flex w-full items-center gap-2 rounded px-2 py-1.5 text-left text-sm text-gray-12 hover:bg-gray-a4">
                  <span aria-hidden="true">↕</span>Previous LTP Data
                </button>
              </div>
            </details>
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
    this.querySelector('[data-act="firebase-save"]')?.addEventListener(
      "click",
      () => {
        this.dispatchEvent(
          new CustomEvent("firebase-save", { bubbles: true, composed: true }),
        );
      },
    );
    this.querySelector('[data-act="firebase-auth"]')?.addEventListener(
      "click",
      () => {
        this.dispatchEvent(
          new CustomEvent(firebaseUser ? "firebase-logout" : "firebase-login", {
            bubbles: true,
            composed: true,
          }),
        );
      },
    );
    this.querySelector("[data-journal]")?.addEventListener(
      "change",
      (event) => {
        this.dispatchEvent(
          new CustomEvent("journal-change", {
            bubbles: true,
            composed: true,
            detail: { journalId: event.target.value },
          }),
        );
      },
    );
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
    this.querySelector('[data-act="ltp-data"]')?.addEventListener(
      "click",
      () => {
        this.dispatchEvent(
          new CustomEvent("open-ltp-data", { bubbles: true, composed: true }),
        );
      },
    );
  }
}

customElements.define("app-navbar", AppNavbar);
