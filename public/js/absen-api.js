// Klien tipis fungsi absen ISL HUB (docs/kesepakatan/kontrak-fungsi-absen-depo.md). Tanpa aturan absen: semua diperiksa server.
import { ALAMAT_ABSEN_HUB } from "./konfigurasi.js";

export const KODE_TETAP = ["TOKEN_TIDAK_VALID", "TOKEN_KEDALUWARSA", "AKUN_BELUM_TERTAUT", "AKUN_NONAKTIF", "PERAN_DITOLAK", "ASAL_DITOLAK", "ABSENSI_NONAKTIF", "DATA_TIDAK_VALID", "FOTO_TIDAK_VALID", "AKURASI_BURUK", "TIDAK_TERJADWAL", "SUDAH_MASUK", "BELUM_MASUK", "SUDAH_PULANG", "BATAS_PULANG_LEWAT", "PULANG_AWAL", "DI_LUAR_ZONA", "DINAS_DITOLAK", "DINAS_SUDAH_ADA", "PENGAJUAN_TIDAK_DITEMUKAN", "VERSI_LAMA", "TERLALU_SERING", "GALAT_SERVER"];
export const BATAS_FOTO = 1_000_000; // bita setelah decode (kontrak: <= 1 MB)

export class GalatAbsen extends Error {
  constructor(kode, rinci = {}, status = 0) { super(kode); this.kode = kode; this.rinci = rinci; this.status = status; }
}
// Kunci kamus untuk sebuah kode galat; kode asing jatuh ke pesan umum.
export const kunciGalat = (kode) => (KODE_TETAP.includes(kode) || kode === "JARINGAN") ? "absen.g." + kode : "galat.umum";
export const isiGalat = (g) => ({ akurasi: g.rinci?.akurasi ?? "", jarak: g.rinci?.jarak ?? "", selesai: g.rinci?.selesai ?? "", detik: g.rinci?.tungguDetik ?? "" });
// Galat yang aman diulang dengan idKlien yang sama (hasil pertama tidak tercatat ganda).
export const bolehUlangSama = (kode) => ["JARINGAN", "GALAT_SERVER", "TERLALU_SERING", "TOKEN_KEDALUWARSA"].includes(kode);
export const idKlien = () => crypto.randomUUID();

// POST JSON dengan Bearer ID token akun DEPO. TOKEN_KEDALUWARSA dan galat jaringan diulang satu kali.
export async function panggil(nama, badan, { ambilToken, fetchFn = (...a) => fetch(...a), alamat = ALAMAT_ABSEN_HUB } = {}) {
  let paksa = false;
  for (let coba = 0; coba < 2; coba++) {
    let r;
    try {
      const token = await ambilToken(paksa);
      r = await fetchFn(alamat + nama, { method: "POST", headers: { "Content-Type": "application/json", Authorization: "Bearer " + token }, body: JSON.stringify(badan || {}), credentials: "omit", cache: "no-store" });
    } catch (e) { if (coba === 0) continue; throw new GalatAbsen("JARINGAN"); }
    let j;
    try { j = await r.json(); } catch (e) { throw new GalatAbsen("GALAT_SERVER", {}, r.status); }
    if (j && j.ok === true) return j.data;
    const kode = j && j.kode;
    if (kode === "TOKEN_KEDALUWARSA" && coba === 0) { paksa = true; continue; }
    throw new GalatAbsen(KODE_TETAP.includes(kode) ? kode : "GALAT_SERVER", (j && j.rinci) || {}, r.status);
  }
  throw new GalatAbsen("GALAT_SERVER");
}

export const ukuranBase64 = (b64) => Math.floor(b64.length * 3 / 4) - (b64.endsWith("==") ? 2 : b64.endsWith("=") ? 1 : 0);
// Turunkan kualitas bertahap (jumlah piksel tetap, supaya tajam saat di-zoom) sampai <= batas. enkode(kualitas) -> base64 JPEG.
export async function kompresBertahap(enkode, { batas = BATAS_FOTO, awal = 0.92, langkah = 0.08, minimal = 0.4 } = {}) {
  for (let q = awal; q >= minimal - 1e-9; q -= langkah) {
    const b64 = await enkode(Math.round(q * 100) / 100);
    if (ukuranBase64(b64) <= batas) return b64;
  }
  throw new GalatAbsen("FOTO_TIDAK_VALID");
}
export function kompresKanvas(kanvas) {
  return kompresBertahap((q) => new Promise((ok, gagal) => kanvas.toBlob((b) => {
    if (!b) return gagal(new GalatAbsen("FOTO_TIDAK_VALID"));
    const fr = new FileReader(); fr.onload = () => ok(String(fr.result).split(",")[1]); fr.onerror = () => gagal(new GalatAbsen("FOTO_TIDAK_VALID")); fr.readAsDataURL(b);
  }, "image/jpeg", q)));
}
// Lampiran dinas luar: maks 3 berkas x 1 MB (JPEG/PNG/WebP/PDF); dibaca apa adanya, tanpa kompresi.
export const LAMPIRAN_JENIS = ["image/jpeg", "image/png", "image/webp", "application/pdf"];
export function lampiranSah(berkas) { return berkas.length <= 3 && berkas.every((f) => f.size > 0 && f.size <= BATAS_FOTO && LAMPIRAN_JENIS.includes(f.type)); }
export const bacaBase64 = (f) => new Promise((ok, gagal) => { const fr = new FileReader(); fr.onload = () => ok(String(fr.result).split(",")[1]); fr.onerror = gagal; fr.readAsDataURL(f); });
// Token foto tim dari server: hanya bentuk aman yang dijadikan tautan.
export const tautanFoto = (token, alamat = ALAMAT_ABSEN_HUB) => /^[A-Za-z0-9_-]{16,300}$/.test(String(token)) ? alamat + "absenFoto?t=" + token : "";
