export function formatLtpAge(updatedAt) {
  if (!updatedAt) return "";
  const updatedAtMs = new Date(updatedAt).getTime();
  if (!Number.isFinite(updatedAtMs)) return "";

  const elapsedMinutes = Math.max(
    0,
    Math.floor((Date.now() - updatedAtMs) / 60_000),
  );
  const hours = String(Math.floor(elapsedMinutes / 60)).padStart(2, "0");
  const minutes = String(elapsedMinutes % 60).padStart(2, "0");
  return `${hours}:${minutes} hours ago`;
}

export function startLtpAgeRefresh(toolbar) {
  if (toolbar.getAttribute("mode") !== "positions") return null;
  return window.setInterval(() => {
    const ageLabel = toolbar.querySelector('[data-role="ltp-age"]');
    if (ageLabel) {
      ageLabel.textContent = formatLtpAge(
        toolbar.getAttribute("ltp-updated-at"),
      );
    }
  }, 60_000);
}
