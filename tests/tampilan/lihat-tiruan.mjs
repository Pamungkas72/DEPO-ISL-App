// Data tiruan (fiktif) untuk uji halaman tautan customer: bentuk sama dengan respons tautanBaca dan fungsi tautan lainnya. Tanpa Node API agar bisa dimuat di browser uji.
const BARANG = ["Kain tekstil", "Suku cadang mesin", "Perabot rumah tangga", "Kemasan plastik"];
const SISI = ["depan", "belakang", "kiri", "kanan", "trukDepan", "trukSamping"];
const CONS = ["PT Contoh Penerima Alfa", "CV Contoh Beta", "PT Contoh Gamma Jaya", "PT Contoh Delta Makmur"];
const JUDUL_DOK = ["Karcis penerimaan", "Laporan kondisi", "Bon muat", "Berita acara"];
const KOND = { 2: ["Penyok pada sisi kiri", "IR-2612-0004"], 9: ["Lantai basah di bagian belakang", "IR-2612-0011"] };

const iso = (d) => d.toISOString().slice(0, 10);
const wibHariIni = (sekarang) => new Date(Date.parse(new Date(sekarang.getTime() + 7 * 36e5).toISOString().slice(0, 10) + "T00:00:00Z"));
const mundur = (h, n) => new Date(h.getTime() - n * 864e5);

/** 72 kontainer fiktif; `batasMulai` memotong yang sudah keluar lebih lama dari jendela (seperti server). */
export function dataMentah(sekarang = new Date(), { batasMulaiHari = 91, permintaan = null, jumlah = 72, batasHari } = {}) {
  const h = wibHariIni(sekarang), batas = mundur(h, batasMulaiHari);
  const semua = Array.from({ length: jumlah }, (_, i) => {
    const a = 1 + Math.round(Math.pow(i / (jumlah - 1), 1.6) * 175) + (i % 3), kel = a > 16 ? i % 9 !== 0 || a >= 60 : i % 3 === 1;
    const lama = kel ? Math.min(i % 11 === 0 ? 31 + (i % 9) : 4 + ((i * 7) % 13), a) : a, uk = i % 3 === 0 ? 40 : 20;
    const fm = i % 5 === 3 ? 4 : 6, k = KOND[i];
    return {
      id: "c" + i, nomor: "ABCU" + (1000031 + i * 8), ukuran: uk, tipe: uk === 40 && i % 2 === 0 ? "HC" : "DRY", isi: i % 4 === 0 ? "MTY" : "FCL", arah: i % 3 === 2 ? "exp" : "imp",
      dg: false, status: kel ? "out" : "in", consignee: CONS[((i * 5) % 7) % 4], seal: "SL" + (20000 + i * 37), doNo: "DO-" + (7100 + i * 13), bl: "BL-" + (3300 + i * 29), aju: null, tps: null,
      barang: BARANG[i % 4], lokasi: null, trucking: "PT Contoh Trucking", nopolMasuk: "B 1234 XX", nopolKeluar: kel ? "B 1234 XX" : null,
      tglMasuk: iso(mundur(h, a)), jamMasuk: "08:15", tglKeluar: kel ? iso(mundur(h, a - lama)) : null, jamKeluar: kel ? "14:40" : null,
      dmg: !!k, ...(k ? { kondisi: k[0], noIR: k[1] } : {}), nFotoMasuk: fm, nFotoKeluar: kel ? 6 : 0, nDokumen: kel ? 3 : 2,
    };
  });
  return {
    ok: true, customer: { nama: "PT Contoh Satu" }, kedaluwarsa: h.getTime() + 6 * 864e5 + 17 * 36e5, batasMulai: batas.getTime(), permintaan, ...(batasHari ? { batasHari } : {}),
    kontainer: semua.filter((c) => !c.tglKeluar || c.tglKeluar >= iso(batas)), terpotong: false,
  };
}
const urutDok = (k) => [JUDUL_DOK[0], ...(k.dmg ? [JUDUL_DOK[1]] : []), ...(k.status === "out" ? [JUDUL_DOK[2]] : []), JUDUL_DOK[3]].slice(0, k.nDokumen);
/** rincian satu kontainer: foto (arah, sisi) dan dokumen; jalur memenuhi pola jalur server. */
export function rincianTiruan(raw, id) {
  const k = raw.kontainer.find((x) => x.id === id);
  if (!k) return null;
  const foto = [["masuk", k.nFotoMasuk], ["keluar", k.nFotoKeluar]].flatMap(([arah, n]) => SISI.slice(0, n).map((sisi, i) => ({ path: `containers/${id}/photos/${arah}${i}tiruan01.jpg`, arah, sisi, urut: 1 })));
  const dokumen = urutDok(k).map((judul, i) => ({ path: `containers/${id}/docs/dok${i}tiruan0001.${i === 0 ? "jpg" : "pdf"}`, judul, tipe: i === 0 ? "image/jpeg" : "application/pdf" }));
  return { id, foto, dokumen, komentar: [] };
}
/** SVG tiruan untuk foto: dipakai penyaji jaringan uji. */
export const svgFoto = (label) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 600"><rect width="800" height="600" fill="#2b4a6b"/><rect x="120" y="170" width="560" height="260" rx="10" fill="#4f7fae"/>${Array.from({ length: 12 }, (_, j) => `<rect x="${140 + j * 44}" y="185" width="18" height="230" fill="rgba(255,255,255,.25)"/>`).join("")}<text x="400" y="520" text-anchor="middle" font-size="44" fill="#fff">${label.replace(/[<&>]/g, "")}</text></svg>`;

/** Kode modul pengganti lihat-api.js di browser uji; skenario dibaca dari globalThis.__SK. Panggilan dicatat di globalThis.__PANGGIL. */
export const kodeApiTiruan = (sumber) => `${sumber}
import { petaRespons, petaRincian, petaBerkasBanyak, petaUnduh } from "./lihat-logika.js";
const SK = globalThis.__SK || {}, jeda = (ms) => new Promise((r) => setTimeout(r, ms));
const raw = () => dataMentah(new Date(), SK.data || {});
const catat = (...a) => (globalThis.__PANGGIL = globalThis.__PANGGIL || []).push(a);
let nUnduh = 0, nBanyak = 0;
const gagal = (code, alasan, lain) => Object.assign(new Error("x"), { code: "functions/" + code, ...(alasan ? { details: { alasan, ...lain } } : {}) });
let terverifikasi = false;
export const bacaTautan = async () => { await jeda(SK.lambat || 0); if (SK.galat) throw gagal(SK.galat, SK.alasan); if (SK.kode && !terverifikasi) throw gagal("failed-precondition", "perlu-kode", { email: ["a***@c***.test", "b***@c***.test"] }); return petaRespons(raw()); };
export const mintaKode = async (t, ke) => { await jeda(30); catat("kode-minta", ke); if (SK.kode === "belum") throw gagal("failed-precondition", "email-belum-aktif"); return { ok: true }; };
export const cekKode = async (t, kode) => { await jeda(30); catat("kode-cek", kode); if (kode !== "123456") throw gagal("invalid-argument", "kode-salah"); terverifikasi = true; return { ok: true }; };
export const bacaRincian = async (t, id) => { catat("rincian", id); await jeda(SK.jedaRincian || 30); const r = rincianTiruan(raw(), id); if (!r) throw Object.assign(new Error("x"), { code: "functions/not-found" }); return petaRincian({ rincian: r }); };
export const kirimKomentar = async () => { await jeda(30); globalThis.__KIRIM = (globalThis.__KIRIM || 0) + 1; };
export const mintaData = async (t, v) => { await jeda(30); globalThis.__MINTA = v; };
// tautan unduh bernomor urut (?n=) supaya uji bisa memastikan tautan baru diminta; berlaku SK.umurUrl ms (bawaan 5 menit)
export const tautanUnduh = async (t, id, path) => { catat("unduh", path); return petaUnduh({ ok: true, url: location.origin + "/__mock/" + encodeURIComponent(path) + "?n=" + (++nUnduh), kedaluwarsa: Date.now() + (SK.umurUrl || 300000) }, true); };
export const tautanBanyak = async (t, ids) => {
  catat("banyak", ids.join(","));
  const nomor = ++nBanyak, hilang = SK.hilangBanyak || 0;
  const berkas = ids.flatMap((id) => { const r = rincianTiruan(raw(), id), k = raw().kontainer.find((x) => x.id === id); return [...r.foto, ...r.dokumen].map((b) => ({ id, nomor: k.nomor, path: b.path, nama: b.path.split("/").pop(), url: location.origin + "/__mock/" + encodeURIComponent(b.path) + "?b=" + nomor })); }).slice(0, SK.maksBanyak || 1e6);
  return petaBerkasBanyak({ ok: true, berkas: hilang ? berkas.filter((_, i) => i % hilang) : berkas, kedaluwarsa: Date.now() + (SK.umurUrl || 300000), terpotong: !!SK.terpotong }, true);
};
`;
