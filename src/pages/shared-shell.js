/**
 * Shared page shell wiring <app-navbar>, <app-trade-modal>, <app-trade-detail-modal>,
 * and <app-settings-popover> events to the reactive store.
 */
import "../components/app-navbar.js";
import "../components/app-toolbar.js";
import "../components/app-trade-modal.js";
import "../components/app-trade-detail-modal.js";
import "../components/app-settings-popover.js";
import {
  getState,
  getActiveJournal,
  setTheme,
  addTrade,
  updateTrade,
  addTradeLeg,
  deleteTradeLeg,
  addTradeNote,
  setVisibleColumns,
  addAdjustment,
  deleteAdjustment,
  importDatabase,
  resetDatabase,
  setLtpMap,
} from "../core/store.js";
import { exportJournalJSON } from "../core/journal-storage.js";

/**
 * Attaches common navbar & modal event listeners on a page root.
 * @param {() => Array<Object>} getComputedTrades
 */
export function wireSharedShell(getComputedTrades) {
  const navbar = document.querySelector("app-navbar");
  const tradeModal = document.querySelector("app-trade-modal");
  const detailModal = document.querySelector("app-trade-detail-modal");
  const settingsPop = document.querySelector("app-settings-popover");

  const syncNavbar = () => {
    const st = getState();
    const j = getActiveJournal(st);
    if (!navbar) return;
    navbar.setAttribute("journal-name", j.name);
    navbar.setAttribute("theme", st.settings?.theme || "light");
  };

  const openTradeById = (id) => {
    const list = getComputedTrades();
    const idx = list.findIndex((t) => t.id === id);
    if (idx === -1 || !detailModal) return;
    detailModal.open(list[idx], {
      hasPrev: idx > 0,
      hasNext: idx < list.length - 1,
    });
  };

  document.addEventListener("open-new-trade", () => tradeModal?.openCreate());
  document.addEventListener("toggle-theme", () => setTheme());
  document.addEventListener("open-help", () => settingsPop?.openHelp());
  document.addEventListener("open-backup", () =>
    settingsPop?.openBackup(exportJournalJSON()),
  );
  document.addEventListener("open-ltp", () => {
    const tickers = [];
    const seen = new Set();
    getComputedTrades().forEach((trade) => {
      if (!(trade.openQty > 0) || trade.archived) return;
      const ticker = {
        exchange: trade.exchange || "NSE",
        symbol: trade.symbol,
      };
      const key = `${ticker.exchange}:${ticker.symbol}`;
      if (!ticker.symbol || seen.has(key)) return;
      seen.add(key);
      tickers.push(ticker);
    });

    if (tickers.length) {
      const params = new URLSearchParams();
      tickers.forEach((ticker, index) => {
        params.set(`tickers[${index}][exchange]`, ticker.exchange);
        params.set(`tickers[${index}][symbol]`, ticker.symbol);
      });
      params.set("_data", "routes/_protected.market.ltps");
      window.open(
        `https://championjournal.com/market/ltps?${params}`,
        "_blank",
        "noopener",
      );
    }
    settingsPop?.openLtpImport(tickers.length);
  });
  document.addEventListener("import-ltp", (e) => setLtpMap(e.detail.ltpMap));

  document.addEventListener("save-trade", (e) => {
    const { mode, tradeId, payload } = e.detail;
    if (mode === "edit" && tradeId) {
      const existing = getActiveJournal().trades.find((t) => t.id === tradeId);
      const nextLegs = existing ? [...existing.legs] : [];
      if (nextLegs[0]) {
        nextLegs[0] = {
          ...nextLegs[0],
          date: payload.date,
          price: payload.price,
          qty: payload.qty,
          charges: payload.charges,
        };
      }
      updateTrade(tradeId, {
        symbol: payload.symbol,
        name: payload.name,
        sector: payload.sector,
        industry: payload.industry,
        type: payload.type,
        timeframe: payload.timeframe,
        initialSl: payload.initialSl,
        tags: payload.tags,
        legs: nextLegs,
      });
    } else {
      addTrade({
        symbol: payload.symbol,
        name: payload.name,
        exchange: payload.exchange,
        sector: payload.sector,
        industry: payload.industry,
        type: payload.type,
        timeframe: payload.timeframe,
        initialSl: payload.initialSl,
        currentSl: payload.currentSl,
        tags: payload.tags,
        notes: [],
        archived: false,
        legs: [
          {
            id: `l-${Date.now()}`,
            side: "ENTRY",
            date: payload.date,
            price: payload.price,
            qty: payload.qty,
            charges: payload.charges,
          },
        ],
      });
    }
  });

  document.addEventListener("open-trade", (e) => openTradeById(e.detail.id));
  document.addEventListener("nav-trade", (e) => {
    const list = getComputedTrades();
    const idx = list.findIndex((t) => t.id === detailModal?.currentTradeId);
    const nextIdx = e.detail.dir === "prev" ? idx - 1 : idx + 1;
    if (nextIdx >= 0 && nextIdx < list.length) openTradeById(list[nextIdx].id);
  });
  document.addEventListener("edit-trade", (e) => {
    detailModal?.close();
    tradeModal?.openEdit(e.detail.trade);
  });
  document.addEventListener("archive-trade", (e) => {
    updateTrade(e.detail.id, { archived: e.detail.archived });
    detailModal?.close();
  });
  document.addEventListener("add-leg", (e) => {
    addTradeLeg(e.detail.tradeId, e.detail.leg);
    openTradeById(e.detail.tradeId);
  });
  document.addEventListener("delete-leg", (e) => {
    deleteTradeLeg(e.detail.tradeId, e.detail.legId);
    openTradeById(e.detail.tradeId);
  });
  document.addEventListener("add-note", (e) => {
    addTradeNote(e.detail.tradeId, e.detail.text);
    openTradeById(e.detail.tradeId);
  });

  document.addEventListener("columns-change", (e) =>
    setVisibleColumns(e.detail.gridKey, e.detail.columns),
  );
  document.addEventListener("add-adjustment", (e) => addAdjustment(e.detail));
  document.addEventListener("delete-adjustment", (e) =>
    deleteAdjustment(e.detail.id),
  );
  document.addEventListener("import-json", (e) => {
    try {
      importDatabase(e.detail.json);
    } catch (err) {
      window.alert(err.message);
    }
  });
  document.addEventListener("reset-db", () => resetDatabase());

  syncNavbar();
  return { syncNavbar, openTradeById };
}
