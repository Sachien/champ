const HOLIDAYS = new Set([
  "2026-01-15",
  "2026-01-26",
  "2026-03-03",
  "2026-03-26",
  "2026-03-31",
  "2026-04-03",
  "2026-04-14",
  "2026-05-01",
  "2026-05-28",
  "2026-06-26",
  "2026-09-14",
  "2026-10-02",
  "2026-10-20",
  "2026-11-10",
  "2026-11-24",
  "2026-12-25",
  "2027-01-26",
  "2027-03-10",
  "2027-03-22",
  "2027-03-26",
  "2027-04-14",
  "2027-04-15",
  "2027-04-19",
  "2027-05-17",
  "2027-06-16",
  "2027-10-29",
]);

/**
 * Calculates total calendar days and trading days (weekdays excluding holidays)
 * between two ISO date strings. Order of arguments does not matter; the interval
 * is half-open [earlierDate, laterDate) using UTC midnight to avoid daylight-saving
 * and timezone shifts.
 *
 * @param {string} dateA - Date string in "YYYY-MM-DD" format.
 * @param {string} dateB - Date string in "YYYY-MM-DD" format.
 * @param {Set<string>} [holidays=HOLIDAYS] - Optional set of "YYYY-MM-DD" holiday strings to exclude.
 * @returns {{ days: number, tradingDays: number }} Total calendar days and non-holiday weekdays between the dates.
 */
export function getDaysAndTradingDays(dateA, dateB, holidays = HOLIDAYS) {
  const toUTCDate = (str) => {
    const [y, m, d] = str.split("-").map(Number);
    return new Date(Date.UTC(y, m - 1, d));
  };

  const toISODate = (date) => date.toISOString().slice(0, 10);

  const start = toUTCDate(dateA);
  const end = toUTCDate(dateB);
  const msPerDay = 86_400_000;

  const days = Math.round(Math.abs(end - start) / msPerDay);
  const minDate = start <= end ? start : end;
  const maxDate = start <= end ? end : start;

  let tradingDays = 0;
  for (
    const cur = new Date(minDate);
    cur < maxDate;
    cur.setUTCDate(cur.getUTCDate() + 1)
  ) {
    const day = cur.getUTCDay(); // 0 = Sun, 6 = Sat
    if (day >= 1 && day <= 5 && !holidays.has(toISODate(cur))) {
      tradingDays++;
    }
  }

  return { days, tradingDays };
}
