import { esc } from "../core/formatters.js";
import { searchSymbols } from "../data/market/symbol-search.js";

export function bindSymbolSuggestions(
  input,
  searchButton,
  listbox,
  status,
  symbols,
) {
  const options = [
    ...new Set(
      symbols
        .map((symbol) =>
          String(symbol ?? "")
            .trim()
            .toUpperCase(),
        )
        .filter(Boolean),
    ),
  ].sort();
  const listenerController = new AbortController();
  let apiMode = false;
  let inputHasFocus = true;
  let activeIndex = -1;
  let debounceTimer = null;
  let requestController = null;
  let requestVersion = 0;
  let currentStatus = "";

  const hideSuggestions = () => {
    listbox.hidden = true;
    status.hidden = true;
    input.setAttribute("aria-expanded", "false");
    input.removeAttribute("aria-activedescendant");
    activeIndex = -1;
  };

  const cancelSearch = () => {
    clearTimeout(debounceTimer);
    debounceTimer = null;
    requestVersion += 1;
    requestController?.abort();
    requestController = null;
  };

  const close = () => {
    hideSuggestions();
    cancelSearch();
    listbox.innerHTML = "";
    status.textContent = "";
    currentStatus = "";
  };

  const restoreSuggestions = () => {
    if (listbox.children.length) {
      listbox.hidden = false;
      status.hidden = true;
      input.setAttribute("aria-expanded", "true");
    } else if (currentStatus) {
      listbox.hidden = true;
      status.hidden = false;
      input.setAttribute("aria-expanded", "false");
    }
  };

  const renderOptions = (matches) => {
    currentStatus = "";
    listbox.innerHTML = matches
      .map((match, index) => {
        const symbol = typeof match === "string" ? match : match.symbol;
        const details = typeof match === "string" ? "" : match.name;
        const label = [symbol, details].filter(Boolean).join(" · ");
        return `<button type="button" role="option" id="symbol-option-${index}" data-symbol="${esc(symbol)}" aria-label="${esc(label)}" aria-selected="false" class="w-full px-2.5 py-2 text-left text-sm text-gray-12 hover:bg-gray-a4"><span>${esc(symbol)}</span>${details ? `<span class="ml-2 text-xs text-gray-11">${esc(details)}</span>` : ""}</button>`;
      })
      .join("");
    listbox.hidden = !inputHasFocus || matches.length === 0;
    status.hidden = true;
    input.setAttribute("aria-expanded", String(matches.length > 0));
    activeIndex = -1;
    input.removeAttribute("aria-activedescendant");
  };

  const showStatus = (message) => {
    currentStatus = message;
    listbox.innerHTML = "";
    listbox.hidden = true;
    status.textContent = message;
    status.hidden = !inputHasFocus;
    input.setAttribute("aria-expanded", "false");
    input.removeAttribute("aria-activedescendant");
  };

  const renderLocalMatches = (query) => {
    const matches = query
      ? options
          .filter((symbol) => symbol.includes(query))
          .sort((a, b) => {
            const rank = (symbol) => (symbol.startsWith(query) ? 0 : 1);
            return rank(a) - rank(b) || a.localeCompare(b);
          })
          .slice(0, 8)
      : [];
    renderOptions(matches);
  };

  const searchApi = () => {
    const query = input.value.trim();
    clearTimeout(debounceTimer);
    requestController?.abort();
    requestController = null;
    const version = ++requestVersion;

    if (!query) {
      renderOptions([]);
      return;
    }
    currentStatus = "";
    status.hidden = true;
    debounceTimer = setTimeout(async () => {
      debounceTimer = null;
      const controller = new AbortController();
      requestController = controller;
      showStatus("Searching…");
      try {
        const matches = await searchSymbols(query, {
          signal: controller.signal,
        });
        if (version !== requestVersion) return;
        requestController = null;
        renderOptions(matches.slice(0, 8));
        if (!matches.length) showStatus("No symbols found.");
      } catch (error) {
        if (controller.signal.aborted || version !== requestVersion) return;
        requestController = null;
        console.error("Symbol search failed:", error);
        showStatus(error.message);
      }
    }, 1000);
  };

  const updateSuggestions = () => {
    if (apiMode) searchApi();
    else renderLocalMatches(input.value.trim().toUpperCase());
  };

  const updateSearchButton = () => {
    const activeClasses = [
      "border-accent-9",
      "bg-accent-9",
      "text-white",
      "hover:opacity-90",
    ];
    const inactiveClasses = [
      "border-gray-7",
      "bg-gray-1",
      "text-gray-11",
      "hover:bg-gray-a4",
    ];
    const addClasses = apiMode ? activeClasses : inactiveClasses;
    const removeClasses = apiMode ? inactiveClasses : activeClasses;
    searchButton.classList.remove(...removeClasses);
    searchButton.classList.add(...addClasses);
    searchButton.setAttribute("aria-pressed", String(apiMode));
    const label = apiMode
      ? "Switch to local symbol search"
      : "Search symbols online";
    searchButton.setAttribute("aria-label", label);
    searchButton.title = label;
  };

  const select = (symbol) => {
    input.value = symbol;
    close();
  };

  input.addEventListener("input", updateSuggestions, {
    signal: listenerController.signal,
  });
  input.addEventListener(
    "blur",
    () => {
      inputHasFocus = false;
      hideSuggestions();
    },
    { signal: listenerController.signal },
  );
  input.addEventListener(
    "focus",
    () => {
      inputHasFocus = true;
      restoreSuggestions();
    },
    { signal: listenerController.signal },
  );
  input.addEventListener(
    "keydown",
    (event) => {
      const items = [...listbox.querySelectorAll("[role=option]")];
      if (event.key === "Escape") close();
      if (!items.length || listbox.hidden) return;

      if (event.key === "ArrowDown" || event.key === "ArrowUp") {
        event.preventDefault();
        const direction = event.key === "ArrowDown" ? 1 : -1;
        activeIndex = (activeIndex + direction + items.length) % items.length;
        items.forEach((item, index) =>
          item.setAttribute("aria-selected", String(index === activeIndex)),
        );
        input.setAttribute("aria-activedescendant", items[activeIndex].id);
      } else if (event.key === "Enter" && activeIndex >= 0) {
        event.preventDefault();
        select(items[activeIndex].dataset.symbol);
      }
    },
    { signal: listenerController.signal },
  );
  searchButton.addEventListener(
    "click",
    () => {
      apiMode = !apiMode;
      updateSearchButton();
      input.focus();
      if (apiMode) {
        searchApi();
      } else {
        close();
        renderLocalMatches(input.value.trim().toUpperCase());
      }
    },
    { signal: listenerController.signal },
  );
  listbox.addEventListener("mousedown", (event) => event.preventDefault(), {
    signal: listenerController.signal,
  });
  listbox.addEventListener(
    "click",
    (event) => {
      const button = event.target.closest("[data-symbol]");
      if (button) select(button.dataset.symbol);
    },
    { signal: listenerController.signal },
  );

  return () => {
    close();
    listenerController.abort();
  };
}
