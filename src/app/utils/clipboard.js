export async function copyText(text) {
  if (!navigator.clipboard?.writeText) throw new Error("Clipboard access unavailable");
  await navigator.clipboard.writeText(text);
}

export async function pasteText() {
  if (!navigator.clipboard?.readText) throw new Error("Clipboard access unavailable");
  return navigator.clipboard.readText();
}
