export const MOCK_LTP_MAP = {
  "NSE:INFY": {
    symbol: "INFY",
    exchange: "NSE",
    ltp: 1252.8,
    date: "2026-12-09",
  },
  "NSE:ICICIBANK": {
    symbol: "ICICIBANK",
    exchange: "NSE",
    ltp: 1665.3,
    date: "2026-12-09",
  },
  "NSE:BSE": {
    symbol: "BSE",
    exchange: "NSE",
    ltp: 4114.5,
    date: "2026-12-09",
  },
  "NSE:HDFCBANK": {
    symbol: "HDFCBANK",
    exchange: "NSE",
    ltp: 866.5,
    date: "2026-12-09",
  },
  "NSE:DIVISLAB": {
    symbol: "DIVISLAB",
    exchange: "NSE",
    ltp: 12628,
    date: "2026-12-09",
  },
};

// prettier-ignore
export const MOCK_TRADES = [
  {"id": "t-20","sno": 20,"symbol": "INFY","name": "INFY","exchange": "NSE","sector": "Equities","industry": "General","type": "Long","timeframe": "Daily","initialSl": 1100,"currentSl": 1835,"tags": ["Breakout"],"notes": [{"id": "n-1","date": "2026-12-07","text": "Clean VCP breakout above 20 EMA with volume expansion."}],"archived": false,"legs": [{"id": "t-20-l1","side": "ENTRY","date": "2026-12-07","price": 1150,"qty": 603,"charges": 823.41}]},
  {"id": "t-19","sno": 19,"symbol": "EICHERMOT","name": "Eicher Motors Ltd","exchange": "NSE","sector": "Automobile","industry": "2/3 Wheelers","type": "Short","timeframe": "Weekly","initialSl": 5040,"currentSl": 5040,"tags": ["Pullback"],"notes": [],"archived": false,"legs": [{"id": "t-19-l1","side": "ENTRY","date": "2026-12-03","price": 4940,"qty": 282,"charges": 920},{"id": "t-19-x1","side": "EXIT","date": "2026-12-06","price": 4923.6,"qty": 282,"charges": 810}]},
  {"id": "t-18","sno": 18,"symbol": "ICICIBANK","name": "ICICIBANK","exchange": "NSE","sector": "Equities","industry": "General","type": "Long","timeframe": "Daily","initialSl": 1600,"currentSl": 1290,"tags": ["Leader"],"notes": [{"id": "n-2","date": "2026-11-28","text": "Holding above base pivot; trailing SL below prior day low."}],"archived": false,"legs": [{"id": "t-18-l1","side": "ENTRY","date": "2026-11-26","price": 1665,"qty": 700,"charges": 1383.92}]},
  {"id": "t-17","sno": 17,"symbol": "BSE","name": "BSE","exchange": "NSE","sector": "Equities","industry": "General","type": "Long","timeframe": "Daily","initialSl": 5140,"currentSl": 5250,"tags": ["Momentum"],"notes": [{"id": "n-3","date": "2026-11-29","text": "Strong relative strength vs Nifty 50."}],"archived": false,"legs": [{"id": "t-17-l1","side": "ENTRY","date": "2026-11-26","price": 4000,"qty": 200,"charges": 949.92}]},
  {"id": "t-16","sno": 16,"symbol": "TRENT","name": "Trent Ltd","exchange": "NSE","sector": "Consumer","industry": "Retailing","type": "Long","timeframe": "Daily","initialSl": 6510,"currentSl": 6510,"tags": ["Breakout","Leader"],"notes": [],"archived": false,"legs": [{"id": "t-16-l1","side": "ENTRY","date": "2026-11-25","price": 6690,"qty": 450,"charges": 1450},{"id": "t-16-x1","side": "EXIT","date": "2026-12-04","price": 6712.3,"qty": 450,"charges": 1120}]},
  {"id": "t-15","sno": 15,"symbol": "UNIONBANK","name": "Union Bank of India","exchange": "NSE","sector": "Financials","industry": "Banks - Public","type": "Long","timeframe": "Daily","initialSl": 114,"currentSl": 114,"tags": ["PSU"],"notes": [],"archived": false,"legs": [{"id": "t-15-l1","side": "ENTRY","date": "2026-11-23","price": 118.5,"qty": 8850,"charges": 980},{"id": "t-15-x1","side": "EXIT","date": "2026-12-01","price": 120.4,"qty": 8850,"charges": 885}]},
  {"id": "t-14","sno": 14,"symbol": "ADANIPORTS","name": "Adani Ports & SEZ","exchange": "NSE","sector": "Infrastructure","industry": "Port & Services","type": "Long","timeframe": "Daily","initialSl": 1265,"currentSl": 1265,"tags": ["Gap Up"],"notes": [],"archived": false,"legs": [{"id": "t-14-l1","side": "ENTRY","date": "2026-11-25","price": 1295,"qty": 475,"charges": 620},{"id": "t-14-x1","side": "EXIT","date": "2026-11-29","price": 1285.2,"qty": 475,"charges": 590}]},
  {"id": "t-13","sno": 13,"symbol": "HDFCBANK","name": "HDFCBANK","exchange": "NSE","sector": "Equities","industry": "General","type": "Long","timeframe": "Daily","initialSl": 1705,"currentSl": 1742,"tags": ["Leader"],"notes": [{"id": "n-4","date": "2026-11-27","text": "Booked 50% at 1R, riding remainder with raised stop."}],"archived": false,"legs": [{"id": "t-13-l1","side": "ENTRY","date": "2026-11-20","price": 900,"qty": 1300,"charges": 1389.27},{"id": "t-13-x1","side": "EXIT","date": "2026-11-27","price": 1753.2,"qty": 650,"charges": 710}]},
  {"id": "t-12","sno": 12,"symbol": "ANGELONE","name": "Angel One Ltd","exchange": "NSE","sector": "Financials","industry": "Stockbroking","type": "Long","timeframe": "Weekly","initialSl": 2910,"currentSl": 2910,"tags": ["Earnings"],"notes": [],"archived": false,"legs": [{"id": "t-12-l1","side": "ENTRY","date": "2026-11-18","price": 3020,"qty": 500,"charges": 1180},{"id": "t-12-x1","side": "EXIT","date": "2026-11-25","price": 2860.8,"qty": 500,"charges": 1090}]},
  {"id": "t-11","sno": 11,"symbol": "DLF","name": "DLF Ltd","exchange": "NSE","sector": "Real Estate","industry": "Real Estate","type": "Long","timeframe": "Daily","initialSl": 836,"currentSl": 836,"tags": ["Pullback"],"notes": [],"archived": false,"legs": [{"id": "t-11-l1","side": "ENTRY","date": "2026-11-23","price": 858,"qty": 950,"charges": 740},{"id": "t-11-x1","side": "EXIT","date": "2026-11-26","price": 849.5,"qty": 950,"charges": 690}]},
  {"id": "t-10","sno": 10,"symbol": "DIVISLAB","name": "DIVISLAB","exchange": "NSE","sector": "Equities","industry": "General","type": "Long","timeframe": "Daily","initialSl": 5740,"currentSl": 5820,"tags": ["Breakout"],"notes": [{"id": "n-5","date": "2026-12-02","text": "Steady trend continuation."}],"archived": false,"legs": [{"id": "t-10-l1","side": "ENTRY","date": "2026-11-23","price": 12600,"qty": 100,"charges": 1496.13}]},
  {"id": "t-9","sno": 9,"symbol": "ABB","name": "ABB India Ltd","exchange": "NSE","sector": "Capital Goods","industry": "Electrical Equipment","type": "Short","timeframe": "Daily","initialSl": 7560,"currentSl": 7560,"tags": ["Breakdown"],"notes": [],"archived": false,"legs": [{"id": "t-9-l1","side": "ENTRY","date": "2026-10-21","price": 7420,"qty": 125,"charges": 890},{"id": "t-9-x1","side": "EXIT","date": "2026-11-04","price": 7131.5,"qty": 125,"charges": 880}]},
  {"id": "t-8","sno": 8,"symbol": "BHARATFORG","name": "Bharat Forge Ltd","exchange": "NSE","sector": "Automobile","industry": "Forgings","type": "Short","timeframe": "Daily","initialSl": 1502,"currentSl": 1502,"tags": ["Breakdown"],"notes": [],"archived": false,"legs": [{"id": "t-8-l1","side": "ENTRY","date": "2026-10-19","price": 1465,"qty": 500,"charges": 760},{"id": "t-8-x1","side": "EXIT","date": "2026-10-29","price": 1389.6,"qty": 500,"charges": 740}]},
  {"id": "t-7","sno": 7,"symbol": "TCS","name": "Tata Consultancy Services","exchange": "NSE","sector": "IT","industry": "Computers - Software","type": "Short","timeframe": "Daily","initialSl": 4215,"currentSl": 4215,"tags": ["Pullback"],"notes": [],"archived": false,"legs": [{"id": "t-7-l1","side": "ENTRY","date": "2026-10-07","price": 4110,"qty": 675,"charges": 1340},{"id": "t-7-x1","side": "EXIT","date": "2026-10-15","price": 4162.4,"qty": 675,"charges": 1320}]},
  {"id": "t-6","sno": 6,"symbol": "SUZLON","name": "Suzlon Energy Ltd","exchange": "NSE","sector": "Power","industry": "Renewable Energy","type": "Short","timeframe": "Daily","initialSl": 69,"currentSl": 69,"tags": ["Momentum"],"notes": [],"archived": false,"legs": [{"id": "t-6-l1","side": "ENTRY","date": "2026-10-07","price": 66.8,"qty": 25400,"charges": 810},{"id": "t-6-x1","side": "EXIT","date": "2026-10-14","price": 66.12,"qty": 25400,"charges": 790}]},
  {"id": "t-5","sno": 5,"symbol": "ULTRACEMCO","name": "UltraTech Cement Ltd","exchange": "NSE","sector": "Materials","industry": "Cement","type": "Short","timeframe": "Daily","initialSl": 11790,"currentSl": 11790,"tags": ["Breakdown"],"notes": [],"archived": false,"legs": [{"id": "t-5-l1","side": "ENTRY","date": "2026-10-06","price": 11580,"qty": 100,"charges": 720},{"id": "t-5-x1","side": "EXIT","date": "2026-10-16","price": 11423,"qty": 100,"charges": 700}]},
  {"id": "t-4","sno": 4,"symbol": "BHEL","name": "Bharat Heavy Electricals","exchange": "NSE","sector": "Capital Goods","industry": "Heavy Electricals","type": "Long","timeframe": "Daily","initialSl": 249,"currentSl": 249,"tags": ["PSU"],"notes": [],"archived": false,"legs": [{"id": "t-4-l1","side": "ENTRY","date": "2026-10-06","price": 256.4,"qty": 2625,"charges": 680},{"id": "t-4-x1","side": "EXIT","date": "2026-10-10","price": 252.55,"qty": 2625,"charges": 650}]},
  {"id": "t-3","sno": 3,"symbol": "RVNL","name": "Rail Vikas Nigam Ltd","exchange": "NSE","sector": "Infrastructure","industry": "Railways","type": "Short","timeframe": "Daily","initialSl": 464,"currentSl": 464,"tags": ["PSU"],"notes": [],"archived": false,"legs": [{"id": "t-3-l1","side": "ENTRY","date": "2026-10-01","price": 452,"qty": 1925,"charges": 790},{"id": "t-3-x1","side": "EXIT","date": "2026-10-06","price": 453.6,"qty": 1925,"charges": 770}]},
  {"id": "t-2","sno": 2,"symbol": "RECLTD","name": "REC Ltd","exchange": "NSE","sector": "Financials","industry": "Power Finance","type": "Short","timeframe": "Daily","initialSl": 548,"currentSl": 548,"tags": ["PSU"],"notes": [],"archived": false,"legs": [{"id": "t-2-l1","side": "ENTRY","date": "2026-09-18","price": 536,"qty": 1600,"charges": 720},{"id": "t-2-x1","side": "EXIT","date": "2026-09-25","price": 535.9,"qty": 1600,"charges": 710}]},
  {"id": "t-1","sno": 1,"symbol": "NYKAA","name": "FSN E-Commerce Ventures","exchange": "NSE","sector": "Consumer","industry": "E-Retail","type": "Long","timeframe": "Daily","initialSl": 161.5,"currentSl": 161.5,"tags": ["Breakout"],"notes": [],"archived": false,"legs": [{"id": "t-1-l1","side": "ENTRY","date": "2026-08-14","price": 168,"qty": 3125,"charges": 640},{"id": "t-1-x1","side": "EXIT","date": "2026-08-29","price": 175.4,"qty": 3125,"charges": 650}]}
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
  const basePrice = 1000;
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
