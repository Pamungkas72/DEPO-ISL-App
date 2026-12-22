// Inisialisasi Firebase. Konfigurasi web dibaca dari /__/firebase/init.json (disajikan Hosting); lokal memakai emulator.
import { initializeApp } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-app.js";
import { getAuth, connectAuthEmulator } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js";
import { getFirestore, connectFirestoreEmulator } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";
import { getStorage, connectStorageEmulator } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-storage.js";
import { getFunctions, connectFunctionsEmulator } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-functions.js";
import { EMULATOR, REGION_FUNGSI } from "./konfigurasi.js";

const lokal = ["localhost", "127.0.0.1"].includes(location.hostname);
let siap;
export function mulai() {
  if (siap) return siap;
  siap = (async () => {
    const cfg = lokal
      ? { apiKey: "demo-key", authDomain: "localhost", projectId: "demo-depo-isl", storageBucket: "demo-depo-isl.appspot.com", appId: "demo" }
      : await (await fetch("/__/firebase/init.json")).json();
    const app = initializeApp(cfg);
    const auth = getAuth(app), db = getFirestore(app), fungsi = getFunctions(app, REGION_FUNGSI), storage = getStorage(app);
    if (lokal) {
      connectAuthEmulator(auth, "http://" + EMULATOR.auth.join(":"), { disableWarnings: true });
      connectFirestoreEmulator(db, ...EMULATOR.firestore);
      connectFunctionsEmulator(fungsi, ...EMULATOR.fungsi);
      connectStorageEmulator(storage, ...EMULATOR.storage);
    }
    return { app, auth, db, fungsi, storage };
  })();
  return siap;
}
