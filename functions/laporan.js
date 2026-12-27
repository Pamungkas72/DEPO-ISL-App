// Report yang dikirim bersama tautan: isi email dan Excel (ID/EN). Penulis xlsx = salinan public/js/ekspor.js (dijaga sama oleh uji).
import { buatXlsx } from "./berbagi/ekspor.js";

const TEKS = {
  id: {
    subjek: "Report kontainer {nama} per {tgl}", depo: "Di depo", keluar: "Sudah keluar",
    badan: "Yth. penerima report {nama},\n\nTerlampir report kontainer per {tgl}: {depo} di depo, {keluar} sudah keluar.\n\nBuka daftar, foto, dan dokumen lewat tautan berikut (berlaku sampai {sampai}, maksimal 2 perangkat):\n{tautan}\n\nTautan ini khusus untuk Anda; jangan diteruskan. Tautan dari report sebelumnya sudah tidak berlaku.\n\nPT Indo Sukses Logistik",
    potong: "Catatan: daftar terlalu panjang sehingga tidak semua kontainer termuat.", kodeSubjek: "Kode verifikasi tautan kontainer", kodeBadan: "Kode verifikasi Anda: {kode}\nBerlaku {menit} menit. Jangan berikan kode ini kepada siapa pun.\n\nBila Anda tidak sedang membuka tautan, abaikan email ini.\n\nPT Indo Sukses Logistik",
    kol: ["No. kontainer", "Ukuran", "Tipe", "Isi", "Arah", "Importir", "No. B/L", "Seal", "Tanggal masuk", "Tanggal keluar", "Lama (hari)"],
    arah: { imp: "Impor", exp: "Ekspor", dom: "Domestik" },
  },
  en: {
    subjek: "Container report {nama} as of {tgl}", depo: "In depot", keluar: "Gated out",
    badan: "Dear {nama} report recipient,\n\nAttached is the container report as of {tgl}: {depo} in depot, {keluar} gated out.\n\nOpen the list, photos and documents with this link (valid until {sampai}, up to 2 devices):\n{tautan}\n\nThis link is for you only; please do not forward it. Links from earlier reports no longer work.\n\nPT Indo Sukses Logistik",
    potong: "Note: the list is too long, so not every container is included.", kodeSubjek: "Container link verification code", kodeBadan: "Your verification code: {kode}\nValid for {menit} minutes. Do not share this code with anyone.\n\nIf you are not opening the link, ignore this email.\n\nPT Indo Sukses Logistik",
    kol: ["Container no.", "Size", "Type", "Load", "Direction", "Importer", "B/L no.", "Seal", "Gate in", "Gate out", "Days"],
    arah: { imp: "Import", exp: "Export", dom: "Domestic" },
  },
};
const isi = (s, p) => s.replace(/\{(\w+)\}/g, (_, k) => String(p[k]));
export const tglLaporan = (ms, bhs) => new Intl.DateTimeFormat(bhs === "en" ? "en-GB" : "id-ID", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Jakarta" }).format(ms);
export const emailKode = (bhs, p) => ({ subjek: TEKS[bhs].kodeSubjek, teks: isi(TEKS[bhs].kodeBadan, p) });
const hari = (a, b) => Math.max(1, Math.round((Date.parse(b) - Date.parse(a)) / 864e5) + 1); // hari masuk dihitung 1

// daftar: hasil bentukPublik; hanya kolom di bawah yang masuk report.
export function susunReport({ bahasa, nama, daftar, terpotong = false, hariIni, tautan, kedaluwarsa }) {
  const T = TEKS[bahasa], lebar = [16, 8, 8, 7, 10, 26, 18, 14, 14, 14, 11];
  const kunci = ["nomor", "ukuran", "tipe", "isi", "arah", "consignee", "bl", "seal", "tglMasuk", "tglKeluar", "lama"];
  const kolom = kunci.map((k, i) => ({ kunci: k, judul: T.kol[i], lebar: lebar[i], tipe: k.startsWith("tgl") ? "tanggal" : ["ukuran", "lama"].includes(k) ? "angka" : "teks" }));
  const baris = (k) => ({ ...k, arah: T.arah[k.arah] || k.arah, lama: k.tglMasuk ? hari(k.tglMasuk, k.tglKeluar || hariIni) : "" });
  const depo = daftar.filter((k) => k.status === "in"), keluar = daftar.filter((k) => k.status !== "in");
  const p = { nama, tgl: tglLaporan(Date.now(), bahasa), depo: depo.length, keluar: keluar.length, sampai: tglLaporan(kedaluwarsa, bahasa), tautan };
  const data = buatXlsx({ lembar: [{ nama: T.depo, kolom, baris: depo.map(baris) }, { nama: T.keluar, kolom, baris: keluar.map(baris) }] });
  return { subjek: isi(T.subjek, p), teks: isi(T.badan, p) + (terpotong ? `\n\n${T.potong}` : ""), lampiran: [{ nama: `report-${hariIni}.xlsx`, tipe: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", isi: data }] };
}
