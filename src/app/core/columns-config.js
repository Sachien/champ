/**
 * Column definitions for the /trade Metrics grid and /position-manager grid.
 */

/** @type {Array<{ key: string, label: string, align?: 'left'|'right'|'center', mono?: boolean, group?: 'trade'|'pm'|'both' }>} */
export const TRADE_GRID_COLUMNS = [
  { key: "sno", label: "#", align: "right", mono: true },
  { key: "type", label: "Type", align: "center" },
  { key: "segment", label: "Segment", align: "center" },
  { key: "timeframe", label: "Timeframe", align: "center" },
  { key: "date", label: "Date", align: "center", mono: true },
  { key: "quantity", label: "Quantity", align: "right", mono: true },
  { key: "entry", label: "Entry", align: "right", mono: true },
  { key: "sl", label: "SL", align: "right", mono: true },
  { key: "slPct", label: "SL %", align: "right", mono: true },
  { key: "positionSize", label: "Position Size", align: "right", mono: true },
  { key: "rpt", label: "RPT", align: "right", mono: true },
  { key: "exitPct", label: "Exit %", align: "right", mono: true },
  { key: "exitPrice", label: "Exit Price", align: "right", mono: true },
  {
    key: "latestExitDate",
    label: "Latest Exit Date",
    align: "center",
    mono: true,
  },
  { key: "tradeGainPct", label: "Trade Gain %", align: "right", mono: true },
  { key: "days", label: "Days", align: "right", mono: true },
  { key: "rr", label: "RR", align: "right", mono: true },
  { key: "tags", label: "Tags", align: "left" },
  { key: "charges", label: "Charges", align: "right", mono: true },
];

/** @type {Array<{ key: string, label: string, caption?: string, description?: string, align?: 'left'|'right'|'center', mono?: boolean }>} */
export const PM_GRID_COLUMNS = [
  { key: "sno", label: "#", align: "center", mono: true },
  {
    key: "date",
    label: "Date",
    caption: "Days (T Days)",
    description: "Entry Date, Days (Trading Days)",
    align: "left",
    mono: true,
  },
  {
    key: "openRisk",
    label: "Open Risk",
    caption: "Share of Total",
    description: "Open Risk (R) and % of Total Negative Risk",
    align: "right",
    mono: true,
  },
  {
    key: "unrealisedProfit",
    label: "Unr. RM",
    caption: "R Multiple",
    description: "Unrealised Profit and R Multiple",
    align: "right",
    mono: true,
  },
  {
    key: "exposure",
    label: "Exposure",
    caption: "Share of Total",
    description: "Open Exposure and % of Total",
    align: "right",
    mono: true,
  },
  {
    key: "openQty",
    label: "Open Qty",
    caption: "Open %",
    description: "Remaining Quantity and Open %",
    align: "right",
    mono: true,
  },
  {
    key: "entry",
    label: "Entry Price",
    caption: "1R (RPT)",
    description: "Avg Entry Price, 1R Target (Risk Per Trade)",
    align: "right",
    mono: true,
  },
  {
    key: "currentSl",
    label: "Stop Loss",
    caption: "Initial SL (%)",
    description: "Current SL, Initial SL and SL %",
    align: "right",
    mono: true,
  },
  {
    key: "cmp",
    label: "CMP",
    caption: "Change %",
    description: "Current Market Price and Change %",
    align: "right",
    mono: true,
  },
  {
    key: "deltaChanges",
    label: "1Day Change",
    caption: "Price (Change %)",
    description: "Gross value change across two latest dates",
    align: "right",
    mono: true,
  },
  { key: "netProfit", label: "Net Profit", align: "right", mono: true },
  { key: "tags", label: "Tags", align: "left" },
  { key: "recentNote", label: "Recent Note", align: "left" },
];

export const compactPMTable = [
  "sno",
  "date",
  "exposure",
  "openQty",
  "entry",
  "currentSl",
  "tags",
  "recentNote",
];

export const SORTABLE_COLUMNS = [
  { key: "sno", label: "#" },
  { key: "symbol", label: "Symbol" },
  { key: "date", label: "Date" },
  { key: "quantity", label: "Quantity" },
  { key: "positionSize", label: "Position Size" },
  { key: "tradeGainPct", label: "Trade Gain %" },
  { key: "rr", label: "RR" },
  { key: "days", label: "Days" },
  { key: "netProfit", label: "Net Profit" },
];
