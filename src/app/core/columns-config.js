/**
 * Column definitions for the /trade Metrics grid and /position-manager grid.
 */

/** @type {Array<{ key: string, label: string, align?: 'left'|'right'|'center', mono?: boolean, group?: 'trade'|'pm'|'both' }>} */
export const TRADE_GRID_COLUMNS = [
  { key: "sno", label: "#", align: "right", mono: true },
  { key: "name", label: "Name", align: "left" },
  { key: "exchange", label: "Exchange", align: "center" },
  { key: "type", label: "Type", align: "center" },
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

/** @type {Array<{ key: string, label: string, description: string, align?: 'left'|'right'|'center', mono?: boolean, group?: 'trade'|'pm'|'both' }>} */
export const PM_GRID_COLUMNS = [
  { key: "sno", label: "#", align: "right", mono: true },
  { key: "exchange", label: "Exchange", align: "center" },
  { key: "type", label: "Type", align: "center" },
  { key: "timeframe", label: "Timeframe", align: "center" },
  { key: "date", label: "Date", align: "center", mono: true },
  { key: "days", label: "Days", align: "right", mono: true },
  {
    key: "tradingDays",
    label: "TDs",
    description: "Trading Days",
    align: "right",
    mono: true,
  },
  { key: "openRiskR", label: "Open Risk R", align: "right", mono: true },
  {
    key: "unrealisedR",
    label: "URM",
    description: "Unrealised R Multiple",
    align: "right",
    mono: true,
  },
  { key: "openPct", label: "Open %", align: "right", mono: true },
  { key: "exposure", label: "Exposure", align: "right", mono: true },
  { key: "openRisk", label: "Open Risk", align: "right", mono: true },
  {
    key: "unrealisedProfit",
    label: "Unr Profit",
    description: "Unrealised Profit",
    align: "right",
    mono: true,
  },
  {
    key: "rpt",
    label: "RPT",
    description: "Risk Per Trade",
    align: "right",
    mono: true,
  },
  { key: "openQty", label: "Open Qty", align: "right", mono: true },
  { key: "entry", label: "Entry Price", align: "right", mono: true },
  { key: "sl", label: "SL", align: "right", mono: true },
  { key: "currentSl", label: "Current SL", align: "right", mono: true },
  { key: "slPct", label: "SL %", align: "right", mono: true },
  { key: "oneR", label: "1R", align: "right", mono: true },
  { key: "cmp", label: "CMP", align: "right", mono: true },
  { key: "changePct", label: "Change %", align: "right", mono: true },
  { key: "netProfit", label: "Net Profit", align: "right", mono: true },
  { key: "tags", label: "Tags", align: "left" },
  { key: "recentNote", label: "Recent Note", align: "left" },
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
