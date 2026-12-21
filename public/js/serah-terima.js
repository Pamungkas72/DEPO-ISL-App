// Penerima serah-terima dari portal: menukar kode sekali pakai (di fragmen URL) dengan sesi masuk.
import { signInWithCustomToken, signOut } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js";
import { doc, getDoc } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";
import { httpsCallable } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-functions.js";
import { mulai } from "./firebase.js";
import { t, terapkan } from "./bahasa.js";

terapkan();
const teks = document.getElementById("serah-teks"), kembali = document.getElementById("serah-kembali");
const frag = new URLSearchParams(location.hash.slice(1)), kode = frag.get("k") || "";
const tujuan = frag.get("ke") === "absen" ? "absen.html" : "app.html"; // portal: "Absen hari ini" membuka layar absen
history.replaceState(null, "", location.pathname); // kode tidak tertinggal di riwayat peramban

function gagal() { teks.dataset.i18n = "serah.gagal"; teks.textContent = t("serah.gagal"); kembali.classList.remove("hidden"); }
try {
  if (!/^[A-Za-z0-9_-]{40,64}$/.test(kode)) throw new Error("kode");
  const { auth, db, fungsi } = await mulai();
  const { data } = await httpsCallable(fungsi, "tukarKodeMasuk")({ kode });
  const cred = await signInWithCustomToken(auth, data.token);
  const s = await getDoc(doc(db, "users", cred.user.uid));
  if (!s.exists() || s.data().aktif !== true) { await signOut(auth); throw new Error("nonaktif"); }
  location.replace(tujuan);
} catch (e) { gagal(); }
