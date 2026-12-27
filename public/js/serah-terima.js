// Penerima serah-terima dari portal: menukar kode sekali pakai (di fragmen URL) dengan sesi masuk.
import { signInWithCustomToken } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js";
import { httpsCallable } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-functions.js";
import { mulai } from "./firebase.js";
import { t, terapkan } from "./bahasa.js";

terapkan();
const teks = document.getElementById("serah-teks"), kembali = document.getElementById("serah-kembali");
const kode = new URLSearchParams(location.hash.slice(1)).get("k") || "";
history.replaceState(null, "", location.pathname); // kode tidak tertinggal di riwayat peramban

function gagal() { teks.dataset.i18n = "serah.gagal"; teks.textContent = t("serah.gagal"); kembali.classList.remove("hidden"); }
try {
  if (!/^[A-Za-z0-9_-]{40,64}$/.test(kode)) throw new Error("kode");
  const { auth, fungsi } = await mulai();
  const { data } = await httpsCallable(fungsi, "tukarKodeMasuk")({ kode });
  // status akun sudah diperiksa server (tukarKodeMasuk) dan diperiksa lagi oleh app.js
  await signInWithCustomToken(auth, data.token);
  location.replace("app.html");
} catch (e) { gagal(); }
