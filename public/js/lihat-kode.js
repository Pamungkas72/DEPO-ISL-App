// Verifikasi tautan grup forwarder: pilih email terdaftar, kirim kode, masukkan 6 angka (sekali per perangkat).
import { t } from "./bahasa.js";
import { h, tampil } from "./lihat-dom.js";
import { jenisGalat } from "./lihat-logika.js";
import { mintaKode, cekKode } from "./lihat-api.js";

const $ = (id) => document.getElementById(id);
const PESAN = { "kode-salah": "salah", "kode-habis": "habis", terlalu: "tunggu", "email-belum-aktif": "belum", "kirim-gagal": "gagal" };
let daftar = [], ke = 0, kunci = "";

const tulisKe = () => { $("lh-kode-ke").textContent = t("lihat.verif.terkirim", { email: daftar[ke] || "" }); };
function pesan(k) { kunci = k; $("lh-kode-galat").textContent = k ? t(k) : ""; }
export function tampilKode(email) {
  daftar = email; pesan("");
  const box = $("lh-kode-pilih");
  box.querySelectorAll("label").forEach((x) => x.remove());
  box.append(...email.map((e, i) => h("label", "ckl", h("input", { type: "radio", name: "ke", value: String(i), checked: i === 0 }), e)));
  tampil($("lh-kode-email"), true); tampil($("lh-kode-isi"), false); tampil($("lh-kode"), true);
}
export function pasangKode(token, { selesai, galat }) {
  // Galat di luar urusan kode (tautan mati, perangkat penuh) memakai layar galat halaman.
  async function jalankan(tombol, isi) {
    pesan(""); tombol.disabled = true;
    try { await isi(); } catch (e) {
      const j = jenisGalat(e);
      if (PESAN[j]) pesan("lihat.verif." + PESAN[j]);
      else if (j === "jaringan") pesan("lihat.galat.jaringan");
      else { tampil($("lh-kode"), false); galat(j); }
    } finally { tombol.disabled = false; }
  }
  const kirim = async () => {
    await mintaKode(token, ke);
    tampil($("lh-kode-email"), false); tampil($("lh-kode-isi"), true); tulisKe(); $("lh-kode-angka").value = ""; $("lh-kode-angka").focus();
  };
  $("lh-kode-email").addEventListener("submit", (ev) => { ev.preventDefault(); ke = +new FormData(ev.target).get("ke"); jalankan(ev.submitter, kirim); });
  $("lh-kode-ulang").addEventListener("click", (ev) => jalankan(ev.currentTarget, kirim));
  $("lh-kode-isi").addEventListener("submit", (ev) => {
    ev.preventDefault();
    jalankan(ev.submitter, async () => { await cekKode(token, $("lh-kode-angka").value.trim()); await selesai(); });
  });
  document.addEventListener("bahasa-berubah", () => { tulisKe(); pesan(kunci); });
}
