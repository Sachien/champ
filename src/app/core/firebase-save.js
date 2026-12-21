import { getState } from "./store.js";
import { saveFirebaseJournal } from "./firebase.js";

let lastSavedJSON = null;
let saveInFlight = null;

/** Marks the current local state as matching the journal just fetched from Firebase. */
export function markFirebaseJournalCurrent() {
  lastSavedJSON = JSON.stringify(getState());
}

/** Saves the current database only when it differs from the last successful cloud save. */
export async function saveFirebaseJournalIfChanged() {
  if (saveInFlight) await saveInFlight;

  const snapshot = structuredClone(getState());
  const json = JSON.stringify(snapshot);
  if (json === lastSavedJSON) return false;

  saveInFlight = saveFirebaseJournal(snapshot);
  try {
    await saveInFlight;
    lastSavedJSON = json;
    return true;
  } finally {
    saveInFlight = null;
  }
}
