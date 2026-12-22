import "../components/app-navbar.js";
import "../components/app-trade-modal.js";
import "../components/app-trade-detail-modal.js";
import "../components/app-settings-popover.js";
import { getState, subscribe, importDatabase } from "../core/store.js";
import {
  fetchFirebaseJournal,
  signInToFirebase,
  signOutFromFirebase,
  watchFirebaseAuth,
} from "../core/firebase.js";
import { showNotification } from "../utils/notifications.js";
import { markFirebaseJournalCurrent } from "../core/firebase-save.js";
import { setMarketApiBaseUrl } from "../core/market-api.js";

function applyTheme(state) {
  const root = document.documentElement;
  root.classList.remove("light", "dark", "light-theme", "dark-theme");
  root.classList.add(
    ...(state.settings?.theme === "dark"
      ? ["dark", "dark-theme"]
      : ["light", "light-theme"]),
  );
}

function applyMarketApiBaseUrl(state) {
  setMarketApiBaseUrl(state.settings?.marketApiBaseUrl || "");
}

applyTheme(getState());
applyMarketApiBaseUrl(getState());
subscribe(applyTheme);
subscribe(applyMarketApiBaseUrl);

const routes = {
  "/trade.html": {
    active: "trades",
    title: "Trade List | Champion Journal",
    mode: "trade",
    content: '<section id="view-slot" class="flex-1 min-h-0"></section>',
    load: () => import("./trade.page.js"),
  },
  "/position-manager.html": {
    active: "positions",
    title: "Position Manager | Champion Journal",
    mode: "positions",
    content:
      '<app-stat-card></app-stat-card><section id="view-slot" class="flex-1 min-h-0"></section>',
    load: () => import("./position-manager.page.js"),
  },
  "/summary.html": {
    active: "summary",
    title: "Summary | Champion Journal",
    mode: "summary",
    content:
      '<section class="flex-1 min-h-0"><app-summary-matrix></app-summary-matrix></section>',
    load: () => import("./summary.page.js"),
  },
  "/feed.html": {
    active: "feed",
    title: "Trade Feed | Champion Journal",
    mode: "feed",
    toolbar: false,
    content: '<section id="view-slot" class="flex-1 min-h-0"></section>',
    load: () => import("./feed.page.js"),
  },
};

const navbar = document.querySelector("app-navbar");
const main = document.querySelector("#app-main");
const loader = document.querySelector("#app-loader");
const loaderMessage = loader?.querySelector("[data-loader-message]");
let unmount = null;
let routeVersion = 0;
let initialAuthResolved = false;

function setLoading(visible, message = "Checking Firebase login…") {
  if (!loader) return;
  loader.hidden = !visible;
  loaderMessage.textContent = message;
}

async function fetchAndSaveJournal() {
  setLoading(true, "Loading journal from Firebase…");
  try {
    const database = await fetchFirebaseJournal();
    if (!database?.journals?.length) {
      throw new Error("Firebase returned an invalid journal database.");
    }
    importDatabase(JSON.stringify(database));
    markFirebaseJournalCurrent();
    showNotification("Data fetched and saved successfully.", "success");
  } catch (error) {
    console.error("Firebase journal load failed:", error);
    showNotification(`Data fetch failed: ${error.message}`, "error");
  } finally {
    setLoading(false);
  }
}

watchFirebaseAuth(async (user) => {
  const isInitialAuthResolution = !initialAuthResolved;
  initialAuthResolved = true;
  navbar?.setAttribute("firebase-user", user?.email || "");
  if (user) await fetchAndSaveJournal();
  else {
    setLoading(false);
    if (isInitialAuthResolution) showNotification("Login failed.", "error", 0);
  }
}).catch((error) => {
  console.error("Firebase auth unavailable:", error);
  setLoading(false);
  showNotification("Login failed.", "error", 0);
});

document.addEventListener("firebase-login", async () => {
  setLoading(true, "Signing in to Firebase…");
  try {
    await signInToFirebase();
  } catch (error) {
    console.error("Firebase login failed:", error);
    setLoading(false);
    showNotification("Login failed.", "error", 0);
  }
});
document.addEventListener("firebase-logout", async () => {
  if (!window.confirm("Are you sure you want to sign out of Firebase?")) return;
  try {
    await signOutFromFirebase();
    showNotification("Successfully signed out.", "success");
  } catch (error) {
    showNotification(`Sign out failed: ${error.message}`, "error");
  }
});

function currentRoute() {
  const requested = new URLSearchParams(window.location.search).get("route");
  const fromQuery =
    requested === "trades"
      ? "/trade.html"
      : requested === "summary"
        ? "/summary.html"
        : requested === "feed"
          ? "/feed.html"
          : "/position-manager.html";
  const pathname = window.location.pathname.split("/").pop();
  if (!pathname || pathname === "index.html") return routes[fromQuery];
  return routeFromPath(pathname) || routes["/position-manager.html"];
}

function routeFromPath(pathname) {
  return routes[`/${pathname}`];
}

async function renderRoute() {
  const version = ++routeVersion;
  unmount?.();
  unmount = null;
  const route = currentRoute();
  navbar.setAttribute("active", route.active);
  document.title = route.title;
  main.innerHTML = `${route.toolbar === false ? "" : `<app-toolbar mode="${route.mode}"></app-toolbar>`}${route.content}`;
  if (route.active === "positions") main.classList.add("pt-2");
  else main.classList.remove("pt-2");
  const module = await route.load();
  if (version !== routeVersion) return;
  unmount = module.mountPage();
}

document.addEventListener("click", (event) => {
  const link = event.target.closest("a[href]");
  if (
    !link ||
    link.target ||
    event.defaultPrevented ||
    event.button !== 0 ||
    event.metaKey ||
    event.ctrlKey ||
    event.shiftKey ||
    event.altKey
  )
    return;
  const url = new URL(link.href, window.location.href);
  if (
    url.origin !== window.location.origin ||
    !routeFromPath(url.pathname.split("/").pop())
  )
    return;
  event.preventDefault();
  history.pushState({}, "", `${url.pathname}${url.search}${url.hash}`);
  renderRoute();
});
window.addEventListener("popstate", renderRoute);
renderRoute();
