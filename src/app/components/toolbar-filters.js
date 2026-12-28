const TRADE_FILTERS = [
  { key: "all", label: "All Trades" },
  { key: "long", label: "Long Positions" },
  { key: "short", label: "Short Positions" },
  { key: "open", label: "Open Positions" },
  { key: "closed", label: "Closed Trades" },
  { key: "winning", label: "Winning Trades" },
  { key: "losing", label: "Losing Trades" },
];

const POSITION_FILTERS = [
  { key: "all", label: "All Positions" },
  { key: "long", label: "Long Positions" },
  { key: "short", label: "Short Positions" },
];

export function getToolbarFilters(mode) {
  return mode === "positions" ? POSITION_FILTERS : TRADE_FILTERS;
}
