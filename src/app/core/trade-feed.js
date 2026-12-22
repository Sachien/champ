/** Builds a newest-first feed from existing trade legs without storing extra data. */
export function buildTradeFeed(trades) {
  const events = [];
  for (const trade of trades) {
    let openQty = 0;
    let entryCount = 0;
    const legs = (trade.legs || [])
      .map((leg, index) => ({ leg, index }))
      .sort(
        (a, b) =>
          String(a.leg.date).localeCompare(String(b.leg.date)) ||
          a.index - b.index,
      );
    for (const { leg, index } of legs) {
      const qty = Number(leg.qty || 0);
      let category;
      if (leg.side === "ENTRY") {
        category = entryCount++ === 0 ? "opened" : "pyramid";
        openQty += qty;
      } else {
        openQty = Math.max(0, openQty - qty);
        category = openQty === 0 ? "closed" : "partial";
      }
      events.push({
        id: `${trade.id}-${leg.id || index}`,
        tradeId: trade.id,
        symbol: trade.symbol,
        direction: trade.type,
        date: leg.date,
        side: leg.side,
        qty,
        price: Number(leg.price || 0),
        charges: Number(leg.charges || 0),
        category,
      });
    }
  }
  return events.sort((a, b) => b.date.localeCompare(a.date));
}
