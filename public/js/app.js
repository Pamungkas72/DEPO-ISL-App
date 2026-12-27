// Cangkang aplikasi setelah masuk. Halaman per peran dibangun berikutnya; saat ini menampilkan identitas dan tombol keluar.
import { onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js";
import { doc, getDoc } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";
import { mulai } from "./firebase.js";
import { t, terapkan, pasangSakelar } from "./bahasa.js";
import { ALAMAT_MASUK } from "./konfigurasi.js";
import { bisaBeranda, mulaiBeranda } from "./beranda.js";

// Tautan QR lembar IR (#k=id kontainer): disimpan dulu karena pintu login membuang hash
const qr = /^#k=([A-Za-z0-9_-]{1,64})$/.exec(location.hash);
if (qr) { try { sessionStorage.setItem("depo-buka", qr[1]); } catch (e) { /* abaikan */ } history.replaceState(null, "", location.pathname); }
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
// replace (bukan href): halaman terlindung keluar dari riwayat, jadi tombol kembali tidak membukanya lagi
const kePintu = () => { halo.textContent = peran.textContent = akun.textContent = ""; location.replace(ALAMAT_MASUK()); };
document.getElementById("keluar").addEventListener("click", async () => { try { await signOut(auth); } finally { kePintu(); } });
// halaman yang dipulihkan dari cache tombol kembali (bfcache) diperiksa ulang ke server
addEventListener("pageshow", (e) => { if (e.persisted) location.reload(); });
onAuthStateChanged(auth, async (user) => {
  if (!user) { kePintu(); return; }
  try {
    const s = await getDoc(doc(db, "users", user.uid));
    if (!s.exists() || s.data().aktif !== true) throw new Error("nonaktif");
    profil = s.data(); surel = user.email || "";
    if (bisaBeranda(profil.role)) { mulaiBeranda({ peran: profil.role, email: surel, nama: String(profil.panggilan || profil.nama || surel.split("@")[0] || "").trim().split(/\s+/)[0].slice(0, 20), keluar: async () => { try { await signOut(auth); } finally { kePintu(); } } }); return; }
    gambar(); document.getElementById("segera").classList.remove("hidden");
  } catch (e) { try { await signOut(auth); } finally { kePintu(); } }
});
