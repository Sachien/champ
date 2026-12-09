/**
 * Realistic offline sample trades, OHLCV generator, and LTP quotes
 * matching NSE equities & Champion Journal workflows.
 */

/** @type {Record<string, { name: string, sector: string, industry: string, ltp: number, prevClose: number }>} */
export const MOCK_STOCK_META = {
  // INFY: { name: 'Infosys Ltd', sector: 'IT', industry: 'Computers - Software', ltp: 1894.5, prevClose: 1872.0 },
  // EICHERMOT: { name: 'Eicher Motors Ltd', sector: 'Automobile', industry: '2/3 Wheelers', ltp: 4865.0, prevClose: 4920.0 },
  // ICICIBANK: { name: 'ICICI Bank Ltd', sector: 'Financials', industry: 'Banks - Private', ltp: 1326.4, prevClose: 1310.8 },
  // BSE: { name: 'BSE Ltd', sector: 'Financials', industry: 'Capital Markets', ltp: 5492.0, prevClose: 5380.0 },
  // TRENT: { name: 'Trent Ltd', sector: 'Consumer', industry: 'Retailing', ltp: 6812.0, prevClose: 6740.0 },
  // UNIONBANK: { name: 'Union Bank of India', sector: 'Financials', industry: 'Banks - Public', ltp: 124.8, prevClose: 122.1 },
  // ADANIPORTS: { name: 'Adani Ports & SEZ', sector: 'Infrastructure', industry: 'Port & Services', ltp: 1268.0, prevClose: 1281.0 },
  // HDFCBANK: { name: 'HDFC Bank Ltd', sector: 'Financials', industry: 'Banks - Private', ltp: 1792.3, prevClose: 1775.0 },
  // ANGELONE: { name: 'Angel One Ltd', sector: 'Financials', industry: 'Stockbroking', ltp: 2890.0, prevClose: 2945.0 },
  // ABB: { name: 'ABB India Ltd', sector: 'Capital Goods', industry: 'Electrical Equipment', ltp: 7140.0, prevClose: 7050.0 },
  // BHARATFORG: { name: 'Bharat Forge Ltd', sector: 'Automobile', industry: 'Forgings', ltp: 1385.0, prevClose: 1362.0 },
  // TCS: { name: 'Tata Consultancy Services', sector: 'IT', industry: 'Computers - Software', ltp: 4160.0, prevClose: 4195.0 },
  // SUZLON: { name: 'Suzlon Energy Ltd', sector: 'Power', industry: 'Renewable Energy', ltp: 64.2, prevClose: 62.5 },
  // RECLTD: { name: 'REC Ltd', sector: 'Financials', industry: 'Power Finance', ltp: 528.0, prevClose: 534.0 },
  // ULTRACEMCO: { name: 'UltraTech Cement Ltd', sector: 'Materials', industry: 'Cement', ltp: 11420.0, prevClose: 11290.0 },
  // BHEL: { name: 'Bharat Heavy Electricals', sector: 'Capital Goods', industry: 'Heavy Electricals', ltp: 248.6, prevClose: 245.0 },
  // RVNL: { name: 'Rail Vikas Nigam Ltd', sector: 'Infrastructure', industry: 'Railways', ltp: 446.5, prevClose: 452.0 },
  // DLF: { name: 'DLF Ltd', sector: 'Real Estate', industry: 'Real Estate', ltp: 842.0, prevClose: 830.0 },
  // NYKAA: { name: 'FSN E-Commerce Ventures', sector: 'Consumer', industry: 'E-Retail', ltp: 174.5, prevClose: 176.0 },
  // DIVISLAB: { name: 'Divi\'s Laboratories', sector: 'Healthcare', industry: 'Pharmaceuticals', ltp: 5980.0, prevClose: 5910.0 },
};

// function makeTrade(
//   id,
//   sno,
//   symbol,
//   type,
//   tf,
//   date,
//   entry,
//   sl,
//   qty,
//   charges,
//   exitLegs = [],
//   tags = [],
//   notes = [],
//   currentSl = null,
// ) {
//   const meta = MOCK_STOCK_META[symbol] || {
//     name: symbol,
//     sector: "Equities",
//     industry: "General",
//   };
//   const legs = [
//     { id: `${id}-l1`, side: "ENTRY", date, price: entry, qty, charges },
//     ...exitLegs.map((ex, i) => ({
//       id: `${id}-x${i + 1}`,
//       side: ex.side || "EXIT",
//       ...ex,
//     })),
//   ];
//   return {
//     id,
//     sno,
//     symbol,
//     name: meta.name,
//     exchange: "NSE",
//     sector: meta.sector,
//     industry: meta.industry,
//     type,
//     timeframe: tf,
//     initialSl: sl,
//     currentSl: currentSl ?? sl,
//     tags,
//     notes,
//     archived: false,
//     legs,
//   };
// }

// prettier-ignore
export const DEFAULT_TRADES = [
  // makeTrade('t-20', 20, 'INFY', 'Long', 'Daily', '2026-12-07', 1860, 1815, 603, 1697, [], ['Breakout'], [{ id: 'n-1', date: '2026-12-07', text: 'Clean VCP breakout above 20 EMA with volume expansion.' }], 1835),
  // makeTrade('t-19', 19, 'EICHERMOT', 'Short', 'Weekly', '2026-12-03', 4940, 5040, 282, 920, [{ date: '2026-12-06', price: 4923.6, qty: 282, charges: 810 }], ['Pullback'], []),
  // makeTrade('t-18', 18, 'ICICIBANK', 'Long', 'Daily', '2026-11-26', 1304, 1272, 700, 50, [], ['Leader'], [{ id: 'n-2', date: '2026-11-28', text: 'Holding above base pivot; trailing SL below prior day low.' }], 1290),
  // makeTrade('t-17', 17, 'BSE', 'Long', 'Daily', '2026-11-26', 5340, 5140, 200, 34, [], ['Momentum'], [{ id: 'n-3', date: '2026-11-29', text: 'Strong relative strength vs Nifty 50.' }], 5250),
  // makeTrade('t-16', 16, 'TRENT', 'Long', 'Daily', '2026-11-25', 6690, 6510, 450, 1450, [{ date: '2026-12-04', price: 6712.3, qty: 450, charges: 1120 }], ['Breakout', 'Leader'], []),
  // makeTrade('t-15', 15, 'UNIONBANK', 'Long', 'Daily', '2026-11-23', 118.5, 114.0, 8850, 980, [{ date: '2026-12-01', price: 120.4, qty: 8850, charges: 885 }], ['PSU'], []),
  // makeTrade('t-14', 14, 'ADANIPORTS', 'Long', 'Daily', '2026-11-25', 1295, 1265, 475, 620, [{ date: '2026-11-29', price: 1285.2, qty: 475, charges: 590 }], ['Gap Up'], []),
  // makeTrade('t-13', 13, 'HDFCBANK', 'Long', 'Daily', '2026-11-20', 1742, 1705, 1300, 1420, [{ date: '2026-11-27', price: 1753.2, qty: 650, charges: 710 }], ['Leader'], [{ id: 'n-4', date: '2026-11-27', text: 'Booked 50% at 1R, riding remainder with raised stop.' }], 1742),
  // makeTrade('t-12', 12, 'ANGELONE', 'Long', 'Weekly', '2026-11-18', 3020, 2910, 500, 1180, [{ date: '2026-11-25', price: 2860.8, qty: 500, charges: 1090 }], ['Earnings'], []),
  // makeTrade('t-11', 11, 'DLF', 'Long', 'Daily', '2026-11-23', 858, 836, 950, 740, [{ date: '2026-11-26', price: 849.5, qty: 950, charges: 690 }], ['Pullback'], []),
  // makeTrade('t-10', 10, 'DIVISLAB', 'Long', 'Daily', '2026-11-23', 5890, 5740, 100, 50, [], ['Breakout'], [{ id: 'n-5', date: '2026-12-02', text: 'Steady trend continuation.' }], 5820),
  // makeTrade('t-9', 9, 'ABB', 'Short', 'Daily', '2026-10-21', 7420, 7560, 125, 890, [{ date: '2026-11-04', price: 7131.5, qty: 125, charges: 880 }], ['Breakdown'], []),
  // makeTrade('t-8', 8, 'BHARATFORG', 'Short', 'Daily', '2026-10-19', 1465, 1502, 500, 760, [{ date: '2026-10-29', price: 1389.6, qty: 500, charges: 740 }], ['Breakdown'], []),
  // makeTrade('t-7', 7, 'TCS', 'Short', 'Daily', '2026-10-07', 4110, 4215, 675, 1340, [{ date: '2026-10-15', price: 4162.4, qty: 675, charges: 1320 }], ['Pullback'], []),
  // makeTrade('t-6', 6, 'SUZLON', 'Short', 'Daily', '2026-10-07', 66.8, 69.0, 25400, 810, [{ date: '2026-10-14', price: 66.12, qty: 25400, charges: 790 }], ['Momentum'], []),
  // makeTrade('t-5', 5, 'ULTRACEMCO', 'Short', 'Daily', '2026-10-06', 11580, 11790, 100, 720, [{ date: '2026-10-16', price: 11423.0, qty: 100, charges: 700 }], ['Breakdown'], []),
  // makeTrade('t-4', 4, 'BHEL', 'Long', 'Daily', '2026-10-06', 256.4, 249.0, 2625, 680, [{ date: '2026-10-10', price: 252.55, qty: 2625, charges: 650 }], ['PSU'], []),
  // makeTrade('t-3', 3, 'RVNL', 'Short', 'Daily', '2026-10-01', 452.0, 464.0, 1925, 790, [{ date: '2026-10-06', price: 453.6, qty: 1925, charges: 770 }], ['PSU'], []),
  // makeTrade('t-2', 2, 'RECLTD', 'Short', 'Daily', '2026-09-18', 536.0, 548.0, 1600, 720, [{ date: '2026-09-25', price: 535.9, qty: 1600, charges: 710 }], ['PSU'], []),
  // makeTrade('t-1', 1, 'NYKAA', 'Long', 'Daily', '2026-08-14', 168.0, 161.5, 3125, 640, [{ date: '2026-08-29', price: 175.4, qty: 3125, charges: 650 }], ['Breakout'], []),
];

/**
 * Generates deterministic OHLCV candlestick entries for offline chart rendering.
 * @param {string} ticker
 * @param {string} anchorDate
 * @param {'DAILY'|'WEEKLY'} [timeframe='DAILY']
 * @param {number} [peekBars=0]
 * @returns {Array<{ date: string, open: number, high: number, low: number, close: number, volume: number }>}
 */
export function generateMockOHLCV(
  ticker,
  anchorDate,
  timeframe = "DAILY",
  peekBars = 0,
) {
  const basePrice = MOCK_STOCK_META[ticker]?.ltp || 1000;
  let seed = [...ticker].reduce((a, c) => a + c.charCodeAt(0), 0);
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };
  const stepDays = timeframe === "WEEKLY" ? 7 : 1;
  const totalBars = 42 + Math.max(0, peekBars);
  const start = new Date(anchorDate || "2026-11-25");
  start.setDate(start.getDate() - 32 * stepDays);

  let price = basePrice * 0.94;
  const entries = [];
  for (let i = 0; i < totalBars; i++) {
    const d = new Date(start);
    d.setDate(start.getDate() + i * stepDays);
    if (timeframe === "DAILY" && (d.getDay() === 0 || d.getDay() === 6))
      d.setDate(d.getDate() + 2);
    const drift = (rand() - 0.46) * 0.028 * price;
    const open = Number(price.toFixed(2));
    const close = Number(Math.max(1, open + drift).toFixed(2));
    const spread = Math.max(open, close) * (0.008 + rand() * 0.014);
    const high = Number((Math.max(open, close) + spread * 0.6).toFixed(2));
    const low = Number(
      Math.max(1, Math.min(open, close) - spread * 0.6).toFixed(2),
    );
    const volume = Math.round(180000 + rand() * 920000);
    entries.push({
      date: d.toISOString().slice(0, 10),
      open,
      high,
      low,
      close,
      volume,
    });
    price = close;
  }
  return entries;
}
