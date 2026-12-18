const firebaseConfig = {
  apiKey: "AIzaSyBo9pw10EKprt44iPy9vfLJ3WQ7ngSxzUk",
  authDomain: "champ-c4fa7.firebaseapp.com",
  databaseURL:
    "https://champ-c4fa7-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId: "champ-c4fa7",
  storageBucket: "champ-c4fa7.firebasestorage.app",
  messagingSenderId: "24337159407",
  appId: "1:24337159407:web:468dbf9c3b8ba90f97f71a",
  measurementId: "G-TZTMQG3GGN",
};

const firebaseBase = "https://www.gstatic.com/firebasejs/11.0.2";
let firebasePromise;

async function getFirebase() {
  if (!firebasePromise) {
    firebasePromise = Promise.all([
      import(`${firebaseBase}/firebase-app.js`),
      import(`${firebaseBase}/firebase-database.js`),
      import(`${firebaseBase}/firebase-auth.js`),
    ]).then(([appSdk, databaseSdk, authSdk]) => {
      const app = appSdk.initializeApp(firebaseConfig);
      return {
        auth: authSdk.getAuth(app),
        provider: new authSdk.GoogleAuthProvider(),
        signInWithPopup: authSdk.signInWithPopup,
        signOut: authSdk.signOut,
        onAuthStateChanged: authSdk.onAuthStateChanged,
        database: databaseSdk.getDatabase(app),
        ref: databaseSdk.ref,
        get: databaseSdk.get,
        set: databaseSdk.set,
      };
    });
  }
  return firebasePromise;
}

export async function fetchFirebaseJournal() {
  const sdk = await getFirebase();
  const snapshot = await sdk.get(sdk.ref(sdk.database, "/"));
  return snapshot.exists() ? snapshot.val() : null;
}

export async function saveFirebaseJournal(database) {
  const sdk = await getFirebase();
  if (!sdk.auth.currentUser) throw new Error("Sign in before saving to Firebase.");
  await sdk.set(sdk.ref(sdk.database, "/"), database);
}

export async function signInToFirebase() {
  const sdk = await getFirebase();
  return sdk.signInWithPopup(sdk.auth, sdk.provider);
}

export async function signOutFromFirebase() {
  const sdk = await getFirebase();
  return sdk.signOut(sdk.auth);
}

export async function watchFirebaseAuth(listener) {
  const sdk = await getFirebase();
  return sdk.onAuthStateChanged(sdk.auth, listener);
}
