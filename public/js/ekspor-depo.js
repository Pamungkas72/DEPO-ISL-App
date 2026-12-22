// Susunan Excel "DATA BASE <tahun>" depo: 25 kolom, urutan dan judul persis arsip depo, jadi tidak ikut bahasa tampilan.
import { sah } from "./beranda-hitung.js";

const HIJAU = "FF00B050", KUNING = "FFFFFF00", KELUAR = "FF92D050";
const K = (kunci, judul, lebar, tipe = "teks", x = {}) => ({ kunci, judul, lebar, tipe, isiJudul: HIJAU, ...x });
export const KOLOM_DEPO = [
  K("urut", "No.", 7, "angka"), K("fwdr", "FWDR", 22), K("party", "PARTY", 7, "angka"), K("nomor", "NO. CONTAINER", 18), K("bl", "NO. B/L", 24),
  K("consigne", "CONSIGNE", 46), K("tipe", "TYPE", 7), K("ukuran", "SIZE", 7, "angka"), K("bb", "BB", 5), K("tps", "TPS ASAL", 11),
  K("masuk", "TGL. IN", 12, "tanggal", { fmt: 165 }), K("nopolMasuk", "NO POLISI", 13), K("trucking", "TRUCKING", 16), K("jamMasuk", "JAM IN", 9, "jam", { fmt: 20 }),
  K("keluar", "TGL OUT", 12, "tanggal", { fmt: 165, isi: KELUAR }), K("nopolKeluar", "NOPOL", 13), K("jamKeluar", "JAM OUT", 9, "jam", { fmt: 20 }),
  K("lama", "Final Duration Days", 11, "rumus", { fmt: 1 }), K("barang", "Deskripsi Barang", 24), K("sts", "STS", 6), K("aju", "AJU", 12), K("depo", "DEPO", 11),
  K("revo", "STATUS REVO", 13), K("catatan", "CATATAN", 32, "teks", { isiJudul: KUNING }), K("invoice", "NO INVOICE", 28, "teks", { isiJudul: KUNING }),
];
const STS = { imp: "I", exp: "E", dom: "D" };
const isi = (s) => (!s || s === "–" || s === "-" ? "" : s);
const waktu = (r) => `${r.din} ${r.tin || ""} ${String(r.id).padStart(9, "0")}`;
const lunak = (a, b) => (a < b ? -1 : a > b ? 1 : 0);

/** PARTY = urutan kontainer dalam satu customer dan B/L, dihitung dari semua data (bukan hanya yang diekspor). */
export function partai(R) {
  const g = new Map(), hasil = new Map();
  for (const r of R) { if (!sah(r) || !isi(r.bl)) continue; const k = r.cu + "|" + r.bl.toUpperCase().trim(); (g.get(k) || g.set(k, []).get(k)).push(r); }
  for (const L of g.values()) L.sort((a, b) => lunak(waktu(a), waktu(b))).forEach((r, i) => hasil.set(r.fid, i + 1));
  return hasil;
}

/** Baris Kontainer → satu lembar per tahun masuk (terbaru dulu); rencana, batal, dan terhapus tidak ikut. */
export function lembarDepo(L, semua = L, { depo = "HLC" } = {}) {
  const p = partai(semua), th = new Map();
  for (const r of L.filter(sah).sort((a, b) => lunak(waktu(a), waktu(b)))) { const y = r.din.slice(0, 4); (th.get(y) || th.set(y, []).get(y)).push(r); }
  return [...th].sort((a, b) => b[0] - a[0]).map(([y, rows]) => ({
    nama: "DATA BASE " + y, kolom: KOLOM_DEPO, kotak: true, beku: [2, 1],
    baris: rows.map((r, i) => ({
      urut: i + 1, fwdr: r.cuN, party: p.get(r.fid) || 1, nomor: r.no.replace(/\s+/g, ""), bl: isi(r.bl), consigne: isi(r.cn),
      tipe: r.cs === "MTY" ? "MTY" : r.tp, ukuran: r.sz, bb: r.dg ? "Y" : "N", tps: isi(r.tps), masuk: r.din, nopolMasuk: isi(r.pl), trucking: isi(r.tk), jamMasuk: r.tin,
      keluar: r.dout, nopolKeluar: isi(r.plo), jamKeluar: r.tout, lama: { rumus: `IF(O${i + 2}="","",O${i + 2}-K${i + 2}+1)`, nilai: r.dout ? r.days : "" },
      barang: isi(r.br), sts: r.cs === "MTY" ? "K" : STS[r.ei] || "", aju: isi(r.aju), depo, revo: +r.sr > 0 ? "REPO" : "", catatan: isi(r.note), invoice: "",
    })),
  }));
}
