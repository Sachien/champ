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
  setActiveJournal,
  setTheme,
  addTrade,
  updateTrade,
  deleteTrade,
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
import {
  exportJournalJSON,
  exportBackupsJSON,
} from "../core/journal-storage.js";
import { todayISO } from "../core/formatters.js";
import { saveFirebaseJournalIfChanged } from "../core/firebase-save.js";
import { showNotification } from "../utils/notifications.js";
import { loadLocalUISettings } from "../core/local-ui-settings.js";

/**
 * Attaches common navbar & modal event listeners on a page root.
 * @param {() => Array<Object>} getComputedTrades
 */
export function wireSharedShell(getComputedTrades, signal) {
  const navbar = document.querySelector("app-navbar");
  const tradeModal = document.querySelector("app-trade-modal");
  const detailModal = document.querySelector("app-trade-detail-modal");
  const settingsPop = document.querySelector("app-settings-popover");
  let firebaseSaveInFlight = false;
  let leftPage = false;

  async function saveToFirebase(notificationTimeout = 3000) {
    if (firebaseSaveInFlight) return;
    firebaseSaveInFlight = true;
    try {
      const saved = await saveFirebaseJournalIfChanged();
      if (!saved) return;
      showNotification(
        "Journal saved to Firebase.",
        "success",
        notificationTimeout,
      );
    } catch (err) {
      showNotification(`Firebase save failed: ${err.message}`, "error");
    } finally {
      firebaseSaveInFlight = false;
    }
  }

  const syncNavbar = () => {
    const st = getState();
    const j = getActiveJournal(st);
    if (!navbar) return;
    navbar.journals = st.journals;
    navbar.setAttribute("journal-id", j.id);
    navbar.setAttribute("theme", loadLocalUISettings().theme);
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

  const listen = (type, callback) =>
    document.addEventListener(type, callback, { signal });
  const journalSymbols = () =>
    getActiveJournal().trades.map((trade) => trade.symbol);
  listen("open-new-trade", () => tradeModal?.openCreate(journalSymbols()));
  listen("firebase-save", () => saveToFirebase());
  const saveWhenLeaving = () => {
    if (leftPage) return;
    leftPage = true;
    saveToFirebase();
  };
  const handleVisibilityChange = () => {
    if (document.visibilityState === "hidden") saveWhenLeaving();
    else leftPage = false;
  };
  document.addEventListener("visibilitychange", handleVisibilityChange, {
    signal,
  });
  window.addEventListener("pagehide", saveWhenLeaving, { signal });
  listen("toggle-theme", () => setTheme());
  listen("journal-change", (e) => setActiveJournal(e.detail.journalId));
  listen("open-backup", () =>
    settingsPop?.openBackup(exportJournalJSON(), exportBackupsJSON()),
  );
  listen("open-ltp", () => {
    const tickers = [];
    const seen = new Set();
    getComputedTrades().forEach((trade) => {
      if (!(trade.openQty > 0) || trade.archived) return;
      const ticker = { symbol: trade.symbol };
      const key = ticker.symbol;
      if (!ticker.symbol || seen.has(key)) return;
      seen.add(key);
      tickers.push(ticker);
    });

    const baseUrl = String(getState().settings?.ltpImportBaseUrl || "")
      .trim()
      .replace(/\/$/, "");
    if (!tickers.length) return;
    if (baseUrl) {
      const params = new URLSearchParams();
      tickers.forEach((ticker, index) => {
        params.set(`tickers[${index}][exchange]`, "NSE");
        params.set(`tickers[${index}][symbol]`, ticker.symbol);
      });
      params.set("_routes", "routes/_protected.market.ltps");
      window.open(`${baseUrl}/ltps.data?${params}`, "_blank", "noopener");
    } else {
      showNotification(
        "No LTP import URL configured in settings.ltpImportBaseUrl.",
        "error",
        0,
      );
    }
    settingsPop?.openLtpImport(tickers.length);
  });
  listen("import-ltp", (e) => setLtpMap(e.detail.ltpMap));

  listen("save-trade", (e) => {
    const { mode, tradeId, payload } = e.detail;
    if (mode === "edit" && tradeId) {
      const existing = getActiveJournal().trades.find((t) => t.id === tradeId);
      const nextLegs = existing ? [...existing.legs] : [];
      const notes = [...(existing?.notes || [])];
      if (payload.note) {
        notes.unshift({
          id: `n-${Date.now()}`,
          date: todayISO(),
          text: payload.note,
        });
      }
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
        type: payload.type,
        timeframe: payload.timeframe,
        future: payload.future,
        initialSl: payload.initialSl,
        tags: payload.tags,
        legs: nextLegs,
        notes,
      });
    } else {
      addTrade({
        symbol: payload.symbol,
        type: payload.type,
        timeframe: payload.timeframe,
        future: payload.future,
        initialSl: payload.initialSl,
        currentSl: payload.currentSl,
        tags: payload.tags,
        notes: payload.note
          ? [{ id: `n-${Date.now()}`, date: todayISO(), text: payload.note }]
          : [],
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

  listen("open-trade", (e) => openTradeById(e.detail.id));
  listen("nav-trade", (e) => {
    const list = getComputedTrades();
    const idx = list.findIndex((t) => t.id === detailModal?.currentTradeId);
    const nextIdx = e.detail.dir === "prev" ? idx - 1 : idx + 1;
    if (nextIdx >= 0 && nextIdx < list.length) openTradeById(list[nextIdx].id);
  });
  listen("edit-trade", (e) => {
    detailModal?.close();
    tradeModal?.openEdit(e.detail.trade, journalSymbols());
  });
  listen("archive-trade", (e) => {
    updateTrade(e.detail.id, { archived: e.detail.archived });
    detailModal?.close();
  });
  listen("delete-trade", (e) => deleteTrade(e.detail.id));
  listen("add-leg", (e) => {
    addTradeLeg(e.detail.tradeId, e.detail.leg, e.detail.clearFuture);
    openTradeById(e.detail.tradeId);
  });
  listen("delete-leg", (e) => {
    deleteTradeLeg(e.detail.tradeId, e.detail.legId);
    openTradeById(e.detail.tradeId);
  });
  listen("add-note", (e) => {
    addTradeNote(e.detail.tradeId, e.detail.text);
    openTradeById(e.detail.tradeId);
  });

  listen("columns-change", (e) =>
    setVisibleColumns(e.detail.gridKey, e.detail.columns),
  );
  listen("add-adjustment", (e) => addAdjustment(e.detail));
  listen("delete-adjustment", (e) => deleteAdjustment(e.detail.id));
  listen("import-json", (e) => {
    try {
      importDatabase(e.detail.json);
    } catch (err) {
      showNotification(err.message, "error");
    }
  });
  listen("reset-db", () => resetDatabase());

  syncNavbar();
  return { syncNavbar, openTradeById };
}
