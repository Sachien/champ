/**
 * Formatting helpers for Indian numbers (en-IN), prices, R-multiples, and dates.
 */

const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

/**
 * Formats a number using Indian digit grouping (e.g. 1,03,84,046).
 * @param {number|null|undefined} value
 * @param {number} [decimals=0]
 * @returns {string}
 */
export function formatINR(value, decimals = 0) {
  if (value === null || value === undefined || Number.isNaN(Number(value)))
    return "—";
  return Number(value).toLocaleString("en-IN", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

/**
 * Formats a price with 2 decimal places.
 * @param {number|null|undefined} value
 * @returns {string}
 */
export function formatPrice(value) {
  if (value === null || value === undefined || Number.isNaN(Number(value)))
    return "—";
  return formatINR(value, 2);
}

/**
 * Formats a percentage value.
 * @param {number|null|undefined} value
 * @param {number} [decimals=2]
 * @returns {string}
 */
export function formatPct(value, decimals = 2) {
  if (value === null || value === undefined || Number.isNaN(Number(value)))
    return "—";
  return `${Number(value).toFixed(decimals)}%`;
}

/**
 * Formats an R-multiple value.
 * @param {number|null|undefined} value
 * @param {boolean} [withSuffix=true]
 * @returns {string}
 */
export function formatR(value, withSuffix = true) {
  if (value === null || value === undefined || Number.isNaN(Number(value)))
    return "—";
  const num = Number(value).toFixed(2);
  return withSuffix ? `${num}R` : num;
}

/**
 * Formats an ISO date string (YYYY-MM-DD) as "07 Dec, 2026".
 * @param {string|null|undefined} isoDate
 * @returns {string}
 */
export function formatDateDisplay(isoDate) {
  if (!isoDate) return "—";
  const parts = isoDate.split("-");
  if (parts.length !== 3) return isoDate;
  const [y, m, d] = parts;
  const month = MONTHS[Number(m) - 1] || m;
  return `${d} ${month}, ${y}`;
}

/**
 * Returns today's date in YYYY-MM-DD format.
 * @returns {string}
 */
export function todayISO() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

/**
 * Escapes HTML special characters for safe template rendering.
 * @param {unknown} str
 * @returns {string}
 */
export function esc(str) {
  return String(str ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}
