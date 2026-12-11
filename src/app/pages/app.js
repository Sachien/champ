import "../components/app-navbar.js";
import "../components/app-trade-modal.js";
import "../components/app-trade-detail-modal.js";
import "../components/app-settings-popover.js";

const routes = {
  "/trade.html": {
    active: "trades", title: "Trade List | Champion Journal", mode: "trade",
    content: '<section id="view-slot" class="flex-1 min-h-0"></section>',
    load: () => import("./trade.page.js"),
  },
  "/position-manager.html": {
    active: "positions", title: "Position Manager | Champion Journal", mode: "positions",
    content: '<app-stat-card></app-stat-card><section id="view-slot" class="flex-1 min-h-0"></section>',
    load: () => import("./position-manager.page.js"),
  },
  "/summary.html": {
    active: "summary", title: "Summary | Champion Journal", mode: "summary",
    content: '<section class="flex-1 min-h-0"><app-summary-matrix></app-summary-matrix></section>',
    load: () => import("./summary.page.js"),
  },
};

const navbar = document.querySelector("app-navbar");
const main = document.querySelector("#app-main");
let unmount = null;
let routeVersion = 0;

function currentRoute() {
  const requested = new URLSearchParams(window.location.search).get("route");
  const fromQuery = requested === "positions" ? "/position-manager.html" : requested === "summary" ? "/summary.html" : "/trade.html";
  const pathname = window.location.pathname.split("/").pop();
  if (!pathname || pathname === "index.html") return routes[fromQuery];
  return routes[`/${pathname}`] || routes["/trade.html"];
}

async function renderRoute() {
  const version = ++routeVersion;
  unmount?.();
  unmount = null;
  const route = currentRoute();
  navbar.setAttribute("active", route.active);
  document.title = route.title;
  main.innerHTML = `<app-toolbar mode="${route.mode}"></app-toolbar>${route.content}`;
  if (route.active === "positions") main.classList.add("pt-2");
  else main.classList.remove("pt-2");
  const module = await route.load();
  if (version !== routeVersion) return;
  unmount = module.mountPage();
}

document.addEventListener("click", (event) => {
  const link = event.target.closest("a[href]");
  if (!link || link.target || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  const url = new URL(link.href, window.location.href);
  if (url.origin !== window.location.origin || !routes[url.pathname]) return;
  event.preventDefault();
  history.pushState({}, "", `${url.pathname}${url.search}${url.hash}`);
  renderRoute();
});
window.addEventListener("popstate", renderRoute);
renderRoute();
