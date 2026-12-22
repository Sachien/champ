import { getState } from "./store.js";
import { saveFirebaseJournal } from "./firebase.js";

let lastSavedJSON = null;
let saveInFlight = null;

function getComparableJSON(database) {
  const data = { ...database };
  delete data.lastSavedAt;
  return JSON.stringify(data);
}

/** Marks the current local state as matching the journal just fetched from Firebase. */
export function markFirebaseJournalCurrent() {
  lastSavedJSON = getComparableJSON(getState());
}

/** Saves the current database only when it differs from the last successful cloud save. */
export async function saveFirebaseJournalIfChanged() {
  if (saveInFlight) await saveInFlight;

  const snapshot = structuredClone(getState());
  const json = getComparableJSON(snapshot);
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
