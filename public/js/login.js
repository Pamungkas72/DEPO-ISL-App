// Login DEPO ISL: email dan kata sandi, pemeriksaan profil aktif, dan lupa kata sandi (khusus pegawai; customer tidak punya login).
import { signInWithEmailAndPassword, sendPasswordResetEmail, signOut } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js";
import { doc, getDoc } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";
import { mulai } from "./firebase.js";
import { t, terapkan, pasangSakelar } from "./bahasa.js";
import { ALAMAT_ISL_HUB, LOGIN_DI_PORTAL, ALAMAT_MASUK } from "./konfigurasi.js";
import "./login-portal.js";
import { pasangMataSandi } from "./mata-sandi.js";

if (LOGIN_DI_PORTAL) location.replace(ALAMAT_MASUK()); // satu pintu: login hanya di portal
terapkan(); pasangSakelar(); pasangMataSandi("password");
const $ = (id) => document.getElementById(id);
const fLogin = $("login-form"), kotakGalat = $("login-error"), info = $("lupa-info");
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
  const tombol = $("btn-submit"); tombol.disabled = true; tombol.textContent = t("masuk.proses");
  try {
    const { auth, db } = await mulai();
    const cred = await signInWithEmailAndPassword(auth, $("email").value.trim(), $("password").value);
    if (!(await profilAktif(db, cred.user.uid))) { await signOut(auth); tampilGalat("galat.nonaktif"); return; }
    location.href = "app.html";
  } catch (e) { tampilGalat(pesanGalat(e)); }
  finally { tombol.disabled = false; tombol.textContent = t("masuk.tombol"); }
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

function infoSebentar(teks) { const m = $("mob-info"); m.textContent = teks; m.classList.add("on"); clearTimeout(infoSebentar.t); infoSebentar.t = setTimeout(() => m.classList.remove("on"), 3200); }
document.querySelectorAll(".chip-segera").forEach((c) => c.addEventListener("click", () => infoSebentar(t("chip.segera", { nama: c.dataset.nama }))));

// chip ISL HUB: pindah ke portal ISL HUB bila alamatnya sudah diatur
$("chip-isl").addEventListener("click", () => {
  if (ALAMAT_ISL_HUB) { location.href = ALAMAT_ISL_HUB; return; }
  infoSebentar(t("chip.isl_belum"));
});
