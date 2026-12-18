// Cangkang aplikasi setelah masuk. Halaman per peran dibangun berikutnya; saat ini menampilkan identitas dan tombol keluar.
import { onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js";
import { doc, getDoc } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";
import { mulai } from "./firebase.js";
import { t, terapkan, pasangSakelar } from "./bahasa.js";
import { ALAMAT_MASUK } from "./konfigurasi.js";

terapkan(); pasangSakelar();
const halo = document.getElementById("halo"), peran = document.getElementById("peran"), akun = document.getElementById("akun");
let surel = "";
let profil = null;
function gambar() {
  if (!profil) return;
  halo.textContent = t("app.halo", { nama: profil.nama || "" });
  peran.textContent = t("app.peran", { peran: t("peran." + profil.role) });
  akun.textContent = t("app.akun", { email: surel }); // identitas terlihat: mencegah masuk tak sadar sebagai akun orang lain
}
document.addEventListener("bahasa-berubah", gambar);

const { auth, db } = await mulai();
document.getElementById("keluar").addEventListener("click", async () => { await signOut(auth); location.href = ALAMAT_MASUK(); });
onAuthStateChanged(auth, async (user) => {
  if (!user) { location.href = ALAMAT_MASUK(); return; }
  try {
    const s = await getDoc(doc(db, "users", user.uid));
    if (!s.exists() || s.data().aktif !== true) throw new Error("nonaktif");
    profil = s.data(); surel = user.email || ""; gambar(); document.getElementById("segera").classList.remove("hidden");
  } catch (e) { await signOut(auth); location.href = ALAMAT_MASUK(); }
});
