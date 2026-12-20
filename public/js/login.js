// Login DEPO ISL: email dan kata sandi, pemeriksaan profil aktif, permintaan akun, dan lupa kata sandi.
import { signInWithEmailAndPassword, sendPasswordResetEmail, signOut } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js";
import { doc, getDoc } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";
import { httpsCallable } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-functions.js";
import { mulai } from "./firebase.js";
import { t, terapkan, pasangSakelar } from "./bahasa.js";
import { ALAMAT_ISL_HUB, LOGIN_DI_PORTAL, ALAMAT_MASUK, ABSEN_AKTIF } from "./konfigurasi.js";
import "./login-portal.js";
import { pasangMataSandi } from "./mata-sandi.js";

if (LOGIN_DI_PORTAL) location.replace(ALAMAT_MASUK()); // satu pintu: login hanya di portal
terapkan(); pasangSakelar(); pasangMataSandi("password");
const $ = (id) => document.getElementById(id);
const fLogin = $("login-form"), fMinta = $("minta-form"), kotakGalat = $("login-error"), info = $("lupa-info");
// Tombol "Absen hari ini" tampil hanya bila absensi aktif untuk modul ini (kontrak login baris 7). Setelah Masuk membuka layar absen.
const btnAbsen = $("btn-absen"); if (ABSEN_AKTIF) btnAbsen.classList.remove("hidden");
let galatKunci = ""; // galat ditampilkan ulang saat bahasa berubah

function tampilGalat(kunci) { galatKunci = kunci; kotakGalat.textContent = kunci ? t(kunci) : ""; kotakGalat.classList.toggle("hidden", !kunci); }
document.addEventListener("bahasa-berubah", () => { if (galatKunci) tampilGalat(galatKunci); });

function pesanGalat(e) {
  const c = (e && e.code) || "";
  if (["auth/invalid-credential", "auth/wrong-password", "auth/user-not-found", "auth/invalid-email", "auth/missing-password"].includes(c)) return "galat.kredensial";
  if (c === "auth/too-many-requests") return "galat.terlalu_banyak";
  if (c === "auth/network-request-failed") return "galat.jaringan";
  return "galat.umum";
}

async function profilAktif(db, uid) {
  try { const s = await getDoc(doc(db, "users", uid)); return s.exists() && s.data().aktif === true; }
  catch (e) { return false; } // permission-denied: Rules menolak akun nonaktif
}

fLogin.addEventListener("submit", async (ev) => {
  ev.preventDefault(); tampilGalat(""); info.classList.add("hidden");
  const keAbsen = ev.submitter && ev.submitter.id === "btn-absen";
  const tombol = $("btn-submit"); tombol.disabled = true; btnAbsen.disabled = true; tombol.textContent = t("masuk.proses");
  try {
    const { auth, db } = await mulai();
    const cred = await signInWithEmailAndPassword(auth, $("email").value.trim(), $("password").value);
    if (!(await profilAktif(db, cred.user.uid))) { await signOut(auth); tampilGalat("galat.nonaktif"); return; }
    location.href = keAbsen ? "absen.html" : "app.html";
  } catch (e) { tampilGalat(pesanGalat(e)); }
  finally { tombol.disabled = false; btnAbsen.disabled = false; tombol.textContent = t("masuk.tombol"); }
});

$("lupa-sandi").addEventListener("click", async (ev) => {
  ev.preventDefault(); tampilGalat("");
  const email = $("email").value.trim();
  if (!email) { info.dataset.k = "masuk.lupa_butuh_email"; }
  else {
    try { const { auth } = await mulai(); await sendPasswordResetEmail(auth, email); } catch (e) { /* jawaban selalu sama: tidak membocorkan akun */ }
    info.dataset.k = "masuk.lupa_info";
  }
  info.textContent = t(info.dataset.k); info.classList.remove("hidden");
});
document.addEventListener("bahasa-berubah", () => { if (info.dataset.k) info.textContent = t(info.dataset.k); });

const tukar = (minta) => {
  tampilGalat(""); fLogin.classList.toggle("hidden", minta); fMinta.classList.toggle("hidden", !minta);
  $("tog-minta").parentElement.classList.toggle("hidden", minta); $("lupa-sandi").parentElement.classList.toggle("hidden", minta); $("tog-masuk").parentElement.classList.toggle("hidden", !minta);
  $("judul").dataset.i18n = minta ? "minta.judul" : "masuk.judul"; $("sub").dataset.i18n = minta ? "minta.sub" : "masuk.sub"; terapkan();
  (minta ? $("mk-nama") : $("email")).focus();
};
$("tog-minta").addEventListener("click", (e) => { e.preventDefault(); tukar(true); });
$("tog-masuk").addEventListener("click", (e) => { e.preventDefault(); tukar(false); });

fMinta.addEventListener("submit", async (ev) => {
  ev.preventDefault(); tampilGalat("");
  const tombol = $("mk-kirim"); tombol.disabled = true; tombol.textContent = t("minta.proses");
  try {
    const { fungsi } = await mulai();
    await httpsCallable(fungsi, "mintaAkun")({ nama: $("mk-nama").value, email: $("mk-email").value, perusahaan: $("mk-pt").value, wa: $("mk-wa").value });
    fMinta.reset(); tukar(false); info.dataset.k = "minta.berhasil"; info.textContent = t("minta.berhasil"); info.classList.remove("hidden");
  } catch (e) {
    const c = (e && e.code) || "";
    tampilGalat(c.endsWith("already-exists") ? "minta.sudah" : c.endsWith("resource-exhausted") ? "minta.terlalu" : c.endsWith("invalid-argument") ? "minta.invalid" : "galat.umum");
  } finally { tombol.disabled = false; tombol.textContent = t("minta.kirim"); }
});

function infoSebentar(teks) { const m = $("mob-info"); m.textContent = teks; m.classList.add("on"); clearTimeout(infoSebentar.t); infoSebentar.t = setTimeout(() => m.classList.remove("on"), 3200); }
document.querySelectorAll(".chip-segera").forEach((c) => c.addEventListener("click", () => infoSebentar(t("chip.segera", { nama: c.dataset.nama }))));

// chip ISL HUB: pindah ke portal ISL HUB bila alamatnya sudah diatur
$("chip-isl").addEventListener("click", () => {
  if (ALAMAT_ISL_HUB) { location.href = ALAMAT_ISL_HUB; return; }
  infoSebentar(t("chip.isl_belum"));
});
