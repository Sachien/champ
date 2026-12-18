let notificationHost;

function getHost() {
  if (notificationHost?.isConnected) return notificationHost;
  notificationHost = document.createElement("div");
  notificationHost.className = "app-notifications";
  notificationHost.setAttribute("aria-label", "Notifications");
  notificationHost.setAttribute("aria-live", "polite");
  document.body.append(notificationHost);
  return notificationHost;
}

/** @param {string} message @param {'success'|'error'|'warning'} [type] @param {number} [timeout] */
export function showNotification(message, type = "warning", timeout = 3000) {
  const kind = ["success", "error", "warning"].includes(type)
    ? type
    : "warning";
  const toast = document.createElement("div");
  toast.className = `app-notification app-notification-${kind}`;
  toast.setAttribute("role", kind === "error" ? "alert" : "status");

  const text = document.createElement("span");
  text.className = "app-notification-message";
  text.textContent = String(message);

  const close = document.createElement("button");
  close.className = "app-notification-close";
  close.type = "button";
  close.setAttribute("aria-label", "Dismiss notification");
  close.textContent = "×";

  let timer;
  const dismiss = () => {
    clearTimeout(timer);
    toast.remove();
  };
  close.addEventListener("click", dismiss);
  toast.append(text, close);
  getHost().append(toast);

  if (timeout > 0) timer = setTimeout(dismiss, timeout);
  return dismiss;
}
