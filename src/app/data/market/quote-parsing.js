import { todayISO } from "../../core/formatters.js";
import { getPreviousWorkingDayISO, isWorkingDay } from "../../utils/dates.js";

export function utcTimestampToLocalDateISO(timestamp) {
  const raw = String(timestamp || "").trim();
  if (!raw) return todayISO();
  const normalized = /^\d{4}-\d{2}-\d{2}[ T]\d{2}:\d{2}:\d{2}(\.\d+)?$/.test(
    raw,
  )
    ? `${raw.replace(" ", "T")}Z`
    : /^\d{4}-\d{2}-\d{2}$/.test(raw)
      ? `${raw}T00:00:00Z`
      : raw;
  const date = new Date(normalized);
  if (Number.isNaN(date.getTime())) return todayISO();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  const localDate = `${year}-${month}-${day}`;
  const minutesOfDay = date.getHours() * 60 + date.getMinutes();
  return minutesOfDay < 9 * 60 + 15 || !isWorkingDay(localDate)
    ? getPreviousWorkingDayISO(localDate)
    : localDate;
}

export function datedQuote(lastPrice, change, latestDate) {
  const ltp = Number(lastPrice);
  if (!Number.isFinite(ltp) || ltp <= 0) return null;
  const amountChanged = Number(change);
  const prevDate = getPreviousWorkingDayISO(latestDate);
  const previousPrice = Number.isFinite(amountChanged)
    ? Number((ltp - amountChanged).toFixed(4))
    : null;
  return {
    ...(previousPrice !== null && previousPrice > 0
      ? { [prevDate]: previousPrice }
      : {}),
    [latestDate]: ltp,
  };
}

export function normalizeSymbol(value) {
  return String(value || "")
    .trim()
    .toUpperCase();
}
