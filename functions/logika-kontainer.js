// Logika murni halaman Kontainer (diuji tanpa emulator). Kontrak: docs/kesepakatan/model-data-kontainer.md
import { randomBytes } from "node:crypto";
import { normalisasiWa } from "./logika.js";

export class GalatInput extends Error {}
const tolak = (m) => { throw new GalatInput(m); };

// Tingkat peran (customer sengaja tidak ada: tidak memakai halaman ini).
export const RANK = { krani: 1, admin: 2, head: 3, admin_pusat: 4, owner: 4 };
export const adaPeran = (role, min) => (RANK[role] || 0) >= RANK[min];

export const MAKS_FOTO_ADMIN = 4; // foto masuk dari Admin sebelum IR; sisanya jatah Krani
export const MAKS_MASUK = 30, MAKS_FOTO = 10, MAKS_DOK = 30, MAKS_KELUAR = 30;
export const BATAS_FOTO = 1024 * 1024, BATAS_DOK = 4 * 1024 * 1024;
export const SISI = ["depan", "belakang", "kiri", "kanan", "atas", "bawah", "trukDepan", "trukSamping", "tambahan"];
const UKURAN = [20, 40, 45], ISI = ["FCL", "MTY"], ARAH = ["imp", "exp", "dom"];
const CARA = ["c2t", "c2c", "sc", "st", "behandle", "rework"], KURANG = ["foto", "dok", "seal"];
const ID_RE = /^[A-Za-z0-9_-]{1,64}$/;
const KONTROL = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/;
const EMAIL = /^[^\s@]{1,64}@[^\s@]{1,190}\.[^\s@]{2,}$/;

// ---------- primitif ----------
export function bersih(v, { maks, min = 0, nama = "isian" }) {
  if (v == null) v = "";
  if (typeof v !== "string") tolak(`${nama} harus berupa teks`);
  const t = v.normalize("NFC").trim();
  if (KONTROL.test(t)) tolak(`${nama} memuat karakter yang tidak diizinkan`);
  if (t.length < min || t.length > maks) tolak(`${nama} harus ${min}-${maks} karakter`);
  return t;
}
export const idSah = (v, nama = "id") => (typeof v === "string" && ID_RE.test(v) ? v : tolak(`${nama} tidak sah`));
export const alasan = (v, min, nama = "alasan") => bersih(v, { min, maks: 300, nama });
const bool = (v, nama) => (typeof v === "boolean" ? v : tolak(`${nama} harus benar/salah`));

export function normalisasiNomor(v) {
  const n = String(v == null ? "" : v).replace(/[\s-]/g, "").toUpperCase();
  return /^[A-Z]{4}\d{7}$/.test(n) ? n : null;
}
export const tglSah = (v) => typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v + "T00:00:00Z")) && new Date(v + "T00:00:00Z").toISOString().startsWith(v) && v >= "2000-01-01";
export const jamSah = (v) => typeof v === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(v);

// Waktu bisnis Asia/Jakarta (UTC+7, tanpa DST).
export function wib(d = new Date()) {
  const s = new Date(d.getTime() + 7 * 3600_000).toISOString();
  return { tgl: s.slice(0, 10), jam: s.slice(11, 16), yymm: s.slice(2, 4) + s.slice(5, 7) };
}
export const stempelWib = (tgl, jam) => (tglSah(tgl) ? new Date(`${tgl}T${jamSah(jam) ? jam : "00:00"}:00+07:00`) : null);
// Lama tinggal: selisih tanggal + 1 (hari masuk dihitung 1).
export const lamaTinggal = (tglMasuk, tglAkhir) => Math.round((Date.parse(tglAkhir + "T00:00:00Z") - Date.parse(tglMasuk + "T00:00:00Z")) / 86400_000) + 1;

// ---------- skema field data kontainer ----------
const teksOpsional = (maks, nama) => (v) => bersih(v, { maks, nama });
const nopol = (nama) => (v) => { const t = bersih(v, { maks: 12, nama }).toUpperCase(); if (t && !/^[A-Z0-9 ]{3,12}$/.test(t)) tolak(`${nama} tidak sah`); return t; };
const hp = (nama) => (v) => { const t = bersih(v, { maks: 20, nama }); if (!t) return ""; return normalisasiWa(t) || tolak(`${nama} tidak sah`); };
const tgl = (nama) => (v) => { const t = bersih(v, { maks: 10, nama }); if (t && !tglSah(t)) tolak(`${nama} tidak sah`); return t; };
const jam = (nama) => (v) => { const t = bersih(v, { maks: 5, nama }); if (t && !jamSah(t)) tolak(`${nama} tidak sah`); return t; };
export const SKEMA = {
  nomor: (v) => normalisasiNomor(v) || tolak("nomor kontainer harus 4 huruf + 7 angka"),
  ukuran: (v) => (UKURAN.includes(Number(v)) ? Number(v) : tolak("ukuran harus 20, 40, atau 45")),
  tipe: (v) => { const t = bersih(v, { min: 1, maks: 12, nama: "tipe" }).toUpperCase(); return /^[A-Z0-9]{1,12}$/.test(t) ? t : tolak("tipe hanya huruf dan angka"); },
  isi: (v) => (ISI.includes(v) ? v : tolak("isi harus FCL atau MTY")),
  arah: (v) => (ARAH.includes(v) ? v : tolak("arah harus imp, exp, atau dom")),
  dg: (v) => bool(v, "dg"), cnSama: (v) => bool(v, "cnSama"), srepo: (v) => bool(v, "srepo"),
  customerId: (v) => idSah(v, "customerId"),
  customerNama: (v) => bersih(v, { maks: 120, nama: "customerNama" }),
  kc: (v) => (Number.isInteger(v) && v >= 0 && v <= 3 ? v : tolak("kc harus 0-3")), // jumlah rangkap karcis bongkar yang dicetak
  consignee: teksOpsional(120, "consignee"), seal: teksOpsional(40, "seal"), doNo: teksOpsional(60, "doNo"), bl: teksOpsional(60, "bl"),
  aju: teksOpsional(60, "aju"), tps: teksOpsional(60, "tps"), barang: teksOpsional(120, "barang"), lokasi: teksOpsional(40, "lokasi"),
  catatan: teksOpsional(500, "catatan"), trucking: teksOpsional(80, "trucking"), sopir: teksOpsional(80, "sopir"),
  nopolMasuk: nopol("nopolMasuk"), nopolKeluar: nopol("nopolKeluar"),
  hp: hp("hp"), hp2: hp("hp2"),
  tglMasuk: tgl("tglMasuk"), tglKeluar: tgl("tglKeluar"), jamMasuk: jam("jamMasuk"), jamKeluar: jam("jamKeluar"),
  ctRusakJenis: (v) => (Array.isArray(v) && v.length <= 20 ? v.map((x) => bersih(x, { min: 1, maks: 24, nama: "kode kerusakan" })) : tolak("ctRusakJenis harus daftar maks 20")),
};
export const PRIBADI = ["hp", "hp2"]; // disimpan di containers/{id}/pribadi/kontak, bukan di dokumen utama
const BOLEH_MASUK = Object.keys(SKEMA).filter((k) => k !== "kc");
const BOLEH_UBAH = Object.keys(SKEMA); // customerNama diubah fungsi menjadi customerId; nomor boleh dikoreksi (salah input); status/viewerIds/hitungan tidak ada di daftar

export function bersihkan(sumber, boleh) {
  if (sumber == null) return {};
  if (typeof sumber !== "object" || Array.isArray(sumber)) tolak("isian tidak sah");
  const h = {};
  for (const k of boleh) if (sumber[k] !== undefined) h[k] = SKEMA[k](sumber[k]);
  return h;
}

// ---------- catat masuk ----------
export function validasiMasuk(data, sekarang = new Date()) {
  if (!data || typeof data !== "object") tolak("isian tidak sah");
  const { bersama = {}, items } = data;
  if (typeof bersama !== "object" || bersama === null || Array.isArray(bersama)) tolak("bersama tidak sah");
  if (!Array.isArray(items) || items.length < 1 || items.length > MAKS_MASUK) tolak(`items harus 1-${MAKS_MASUK} kontainer`);
  const status = bersama.status === undefined ? "in" : bersama.status;
  if (!["in", "plan"].includes(status)) tolak("status harus in atau plan");
  const alias = (o) => (o && o.nopol !== undefined && o.nopolMasuk === undefined ? { ...o, nopolMasuk: o.nopol } : o); // klien memakai `nopol`
  const dasar = bersihkan(alias(bersama), BOLEH_MASUK.filter((k) => k !== "nomor"));
  const n = wib(sekarang), hasil = [], lihat = new Set();
  for (const it of items) {
    const g = { ...dasar, ...bersihkan(alias(it), BOLEH_MASUK) };
    if (!g.nomor) tolak("nomor kontainer wajib");
    if (lihat.has(g.nomor)) tolak(`nomor ${g.nomor} dobel dalam satu catatan`);
    lihat.add(g.nomor);
    if (!g.customerId && !g.customerNama) tolak("customerId atau customerNama wajib");
    if (g.customerId) delete g.customerNama; // id menang atas nama
    if (g.ukuran === undefined) tolak(`ukuran ${g.nomor} wajib`);
    if (!g.isi) tolak(`isi ${g.nomor} wajib`);
    if (!g.arah) tolak(`arah ${g.nomor} wajib`);
    if (status === "in") {
      if (g.tglMasuk && g.tglMasuk > n.tgl) tolak("tglMasuk tidak boleh di masa depan");
    }
    const { hp, hp2, customerNama, ...utama } = g;
    const doc = {
      tipe: "DRY", dg: false, cnSama: false, srepo: false, consignee: "", seal: "", doNo: "", bl: "", aju: "", tps: "", barang: "", lokasi: "",
      catatan: "", trucking: "", sopir: "", nopolMasuk: "", ctRusakJenis: [], kc: 0, tujuan: "", petugas: "", ...utama, status, nopolKeluar: "", tglKeluar: "", jamKeluar: "",
    };
    if (status === "in") { doc.tglMasuk = g.tglMasuk || n.tgl; doc.jamMasuk = g.jamMasuk || n.jam; }
    else { doc.tglMasuk = g.tglMasuk || ""; doc.jamMasuk = ""; }
    const pribadi = {}; if (hp) pribadi.hp = hp; if (hp2) pribadi.hp2 = hp2;
    hasil.push({ doc, pribadi, customerNama: customerNama || null });
  }
  return { status, items: hasil };
}

// ---------- ubah ----------
export function validasiUbah(data) {
  if (!data || typeof data.patch !== "object" || data.patch === null || Array.isArray(data.patch)) tolak("patch tidak sah");
  const p = data.patch, h = bersihkan(p, BOLEH_UBAH);
  let beda;
  if (p.beda !== undefined) {
    if (!p.beda || typeof p.beda !== "object") tolak("beda hanya dapat diisi {catatan}; penghapusan lewat verifikasi Kepala Depo");
    beda = bersih(p.beda.catatan, { min: 3, maks: 300, nama: "catatan beda" });
  }
  if (!Object.keys(h).length && beda === undefined) tolak("tidak ada yang diubah");
  return { patch: h, beda };
}
// Gabungkan patch ke dokumen lama, cek konsistensi, hitung stempel waktu; kembalikan { baru, diff }.
export function terapkanUbah(lama, patch) {
  const baru = {}, diff = {};
  for (const [k, v] of Object.entries(patch)) {
    if (PRIBADI.includes(k)) { diff[k] = { diubah: true }; continue; } // nomor HP tidak masuk riwayat
    if (JSON.stringify(lama[k] ?? null) === JSON.stringify(v)) continue;
    baru[k] = v; diff[k] = { dari: lama[k] ?? null, ke: v };
  }
  const g = { ...lama, ...baru };
  if (g.status !== "plan" && !g.tglMasuk) tolak("tglMasuk wajib untuk kontainer di depo");
  if (g.status !== "out" && (baru.tglKeluar || baru.jamKeluar)) tolak("tglKeluar hanya untuk kontainer yang sudah keluar");
  if (g.status === "out" && !g.tglKeluar) tolak("tglKeluar wajib untuk kontainer yang sudah keluar");
  if (g.tglMasuk && g.tglKeluar && g.tglKeluar < g.tglMasuk) tolak("tglKeluar tidak boleh sebelum tglMasuk");
  if (("tglMasuk" in baru || "jamMasuk" in baru) && g.tglMasuk) baru.masukAt = g.status === "plan" && !g.jamMasuk ? null : stempelWib(g.tglMasuk, g.jamMasuk);
  if (("tglKeluar" in baru || "jamKeluar" in baru) && g.tglKeluar) baru.keluarAt = stempelWib(g.tglKeluar, g.jamKeluar);
  return { baru, diff };
}

// ---------- keluar dan bon ----------
export function validasiKeluar(data, sekarang = new Date()) {
  if (!data || !Array.isArray(data.ids) || data.ids.length < 1 || data.ids.length > MAKS_KELUAR) tolak(`ids harus 1-${MAKS_KELUAR} kontainer`);
  const ids = data.ids.map((x) => idSah(x));
  if (new Set(ids).size !== ids.length) tolak("ids dobel");
  const np = SKEMA.nopolKeluar(data.nopolKeluar);
  if (!np) tolak("nomor polisi keluar wajib");
  const n = wib(sekarang);
  const tglKeluar = data.tglKeluar ? SKEMA.tglKeluar(data.tglKeluar) : n.tgl;
  if (tglKeluar > n.tgl) tolak("tglKeluar tidak boleh di masa depan");
  const jamKeluar = data.jamKeluar ? SKEMA.jamKeluar(data.jamKeluar) : (data.tglKeluar ? "00:00" : n.jam);
  const sopir = SKEMA.sopir(data.sopir);
  const tujuan = bersih(data.tujuan, { maks: 120, nama: "tujuan" }), petugas = bersih(data.petugas, { maks: 80, nama: "petugas" });
  return { ids, nopolKeluar: np, sopir, tujuan, petugas, tglKeluar, jamKeluar, keluarAt: data.tglKeluar || data.jamKeluar ? stempelWib(tglKeluar, jamKeluar) : sekarang };
}
export const kelompokBon = (ids) => { const r = []; for (let i = 0; i < ids.length; i += 2) r.push(ids.slice(i, i + 2)); return r; };
export const formatBon = (yymm, n) => `BM-${yymm}-${String(n).padStart(4, "0")}`;

// ---------- lampiran ----------
export function validasiLampiran(data, id) {
  if (!data || typeof data !== "object") tolak("isian tidak sah");
  const jenis = data.jenis;
  if (!["foto", "dokumen"].includes(jenis)) tolak("jenis harus foto atau dokumen");
  const folder = jenis === "foto" ? "photos" : "docs", ekstensi = jenis === "foto" ? "(jpg|jpeg|webp)" : "(pdf|jpg|jpeg|png)";
  const re = new RegExp(`^containers/${id}/${folder}/([A-Za-z0-9_-]{8,64})\\.${ekstensi}$`);
  if (typeof data.path !== "string" || !re.test(data.path)) tolak("path berkas tidak sah");
  const h = { jenis, path: data.path, ext: data.path.split(".").pop() };
  h.nama = bersih(data.nama || data.path.split("/").pop(), { min: 1, maks: 120, nama: "nama" });
  if (data.sha256 !== undefined && data.sha256 !== null && !/^[0-9a-f]{64}$/.test(String(data.sha256))) tolak("sha256 tidak sah");
  h.sha256 = data.sha256 || null;
  if (jenis === "foto") {
    if (!["masuk", "keluar"].includes(data.arah)) tolak("arah harus masuk atau keluar");
    if (!SISI.includes(data.sisi)) tolak("sisi tidak sah");
    h.arah = data.arah; h.sisi = data.sisi;
    if (data.diambilPada != null) {
      const t = Date.parse(data.diambilPada);
      if (typeof data.diambilPada !== "string" || Number.isNaN(t) || t < Date.parse("2000-01-01") || t > Date.now() + 86400_000) tolak("diambilPada tidak sah");
      h.diambilPada = new Date(t);
    }
  } else h.judul = bersih(data.judul, { min: 1, maks: 80, nama: "judul" });
  return h;
}
// Periksa metadata berkas di Storage (sumber kebenaran server). Kembalikan pesan galat atau null.
export function cekBerkas(jenis, meta) {
  const ukuran = Number(meta && meta.size), tipe = meta && meta.contentType;
  if (!Number.isFinite(ukuran) || ukuran <= 0) return "berkas kosong";
  if (jenis === "foto") return ukuran >= BATAS_FOTO ? "foto harus kurang dari 1 MB" : !["image/jpeg", "image/webp"].includes(tipe) ? "foto harus JPEG atau WebP" : null;
  return ukuran > BATAS_DOK ? "dokumen maksimal 4 MB" : !["application/pdf", "image/jpeg", "image/png"].includes(tipe) ? "dokumen harus PDF, JPEG, atau PNG" : null;
}
export const idLampiran = (path, sha) => sha(path).slice(0, 32); // id tetap dari path: unggahan ganda ditolak atomik

// ---------- laporan krani, kegiatan, berita acara ----------
export function validasiLaporanKrani(data) {
  const kurang = data && data.kurang === undefined ? [] : data && data.kurang;
  if (!Array.isArray(kurang) || kurang.some((k) => !KURANG.includes(k))) tolak("kurang harus subset foto, dok, seal");
  const rusak = data && data.rusak === undefined ? false : bool(data && data.rusak, "rusak");
  if (!kurang.length && !rusak) tolak("laporan kosong");
  return { kurang: [...new Set(kurang)], rusak, catatan: bersih(data.catatan, { maks: 300, nama: "catatan" }) };
}
export function validasiKegiatan(data, baru) {
  const h = {};
  if (baru || data.jenis !== undefined) h.jenis = ["strip", "stuff"].includes(data.jenis) ? data.jenis : tolak("jenis harus strip atau stuff");
  if (data.cara !== undefined && data.cara !== "" && !CARA.includes(data.cara)) tolak("cara tidak sah");
  if (baru || data.cara !== undefined) h.cara = data.cara || "";
  if (baru || data.tanggal !== undefined) h.tanggal = tglSah(data.tanggal) ? data.tanggal : tolak("tanggal tidak sah");
  if (data.catatan !== undefined || baru) h.catatan = bersih(data.catatan, { maks: 300, nama: "catatan" });
  if (!baru && data.status !== undefined) h.status = ["queue", "run", "done"].includes(data.status) ? data.status : tolak("status tidak sah");
  return h;
}
export const URUT_KEGIATAN = { queue: 0, run: 1, done: 2 };
export function validasiBeritaAcara(data) {
  return { jenis: bersih(data && data.jenis, { min: 1, maks: 8, nama: "jenis kerusakan" }), ket: bersih(data && data.ket, { min: 3, maks: 300, nama: "keterangan" }) };
}

// ---------- penerimaan krani (docs/kesepakatan/penerimaan-krani.md) ----------
export const LAPANGAN = ["HLC", "Pasoso", "Karem"], KODE_RUSAK = ["B", "M", "Br", "S", "H", "C", "D", "T", "L", "F", "O"];
export const SISI_RUSAK = ["depan", "belakang", "kiri", "kanan", "atap", "lantai", "pintu"], SISI_WAJIB = ["depan", "belakang", "kiri", "kanan", "trukDepan", "trukSamping"];
export const ADMIN_MENANG = ["seal"], KRANI_MENANG = ["nopolMasuk", "sopir", "lokasi"];
/** Digit pemeriksa ISO 6346; hanya dipaksakan pada catatan baru supaya data lama tidak ikut tertolak. */
export function cekDigit(nomor) {
  let x = 0;
  for (let i = 0, v = 10; i < 10; i++) {
    let n = +nomor[i];
    if (i < 4) for (n = 10, v = 0; v < nomor.charCodeAt(i) - 65; v++) if (++n % 11 === 0) n++;
    x += n * 2 ** i;
  }
  return x % 11 % 10 === +nomor[10];
}
export function validasiPeriksa(data) {
  if (!data || typeof data !== "object") tolak("isian tidak sah");
  const h = { id: data.id ? idSah(data.id) : null, nomor: SKEMA.nomor(data.nomor), seal: bersih(data.seal, { min: 1, maks: 40, nama: "seal" }),
    lapangan: LAPANGAN.includes(data.lapangan) ? data.lapangan : tolak("lapangan tidak sah"),
    nopolMasuk: SKEMA.nopolMasuk(data.nopol), sopir: SKEMA.sopir(data.sopir), lokasi: SKEMA.lokasi(data.lokasi), hp: SKEMA.hp(data.hp) };
  return h;
}
export function validasiKunci(data) {
  if (!data || typeof data !== "object") tolak("isian tidak sah");
  const t = data.temuan === undefined ? [] : data.temuan;
  if (!Array.isArray(t) || t.length > 10) tolak("temuan maksimal 10");
  return { id: idSah(data.id), temuan: t.map((x) => {
    if (!x || !KODE_RUSAK.includes(x.kode) || !SISI_RUSAK.includes(x.sisi)) tolak("kode atau sisi temuan tidak sah");
    if (!Array.isArray(x.foto) || x.foto.length < 1 || x.foto.length > 4) tolak("foto temuan wajib (1-4)");
    return { kode: x.kode, sisi: x.sisi, ket: bersih(x.ket, { maks: 200, nama: "keterangan" }), foto: [...new Set(x.foto.map((f) => idSah(f, "foto")))] };
  }) };
}

// ---------- tautan customer ----------
export const buatToken = () => randomBytes(32).toString("base64url"); // 43 karakter
export const tokenSah = (t) => typeof t === "string" && /^[A-Za-z0-9_-]{43}$/.test(t);
export const MAKS_HARI_TAUTAN = 7, MAKS_PERANGKAT = 2, SIMPAN_AKSES_HARI = 30;
export const perangkatSah = (t) => typeof t === "string" && /^[A-Za-z0-9_-]{32,64}$/.test(t);
const emailSah = (e) => { const t = bersih(e, { maks: 120, nama: "email" }).toLowerCase(); return EMAIL.test(t) ? t : tolak("email penerima tidak sah"); };
// Penerima report: satu kode customer (tanpa kode verifikasi) atau grup forwarder berisi beberapa kode customer (dengan kode).
export function validasiPenerima(data) {
  const d = data || {}, tipe = ["customer", "grup"].includes(d.tipe) ? d.tipe : tolak("tipe harus customer atau grup");
  if (!Array.isArray(d.email) || d.email.length < 1 || d.email.length > 5) tolak("email penerima 1-5");
  const h = { tipe, email: [...new Set(d.email.map(emailSah))], bahasa: d.bahasa === "en" ? "en" : "id" };
  if (tipe === "customer") h.customerIds = [idSah(d.customerId, "customerId")];
  else {
    h.nama = bersih(d.nama, { min: 2, maks: 60, nama: "nama grup" });
    if (!Array.isArray(d.customerIds)) tolak("pilih kode customer");
    h.customerIds = [...new Set(d.customerIds.map((x) => idSah(x, "customerId")))].sort();
    if (h.customerIds.length < 2 || h.customerIds.length > 20) tolak("grup berisi 2-20 customer");
  }
  if (d.id !== undefined && d.id !== null && d.id !== "") h.id = idSah(d.id);
  return h;
}
export const samarkanEmail = (e) => { const [a, b = ""] = String(e).split("@"), i = b.lastIndexOf("."); return `${a.slice(0, 1)}***@${b.slice(0, 1)}***${i > 0 ? b.slice(i) : ""}`; };
export function jenisPerangkat(ua) {
  const u = String(ua || ""), cari = (l) => (l.find(([r]) => r.test(u)) || [])[1];
  const os = cari([[/iPad/, "iPad"], [/iPhone/, "iPhone"], [/Android/, "Android"], [/Windows/, "Windows"], [/Mac OS X|Macintosh/, "Mac"], [/Linux/, "Linux"]]);
  const br = cari([[/Edg\//, "Edge"], [/OPR\//, "Opera"], [/SamsungBrowser/, "Samsung Internet"], [/Firefox\//, "Firefox"], [/Chrome\/|CriOS/, "Chrome"], [/Safari\//, "Safari"]]);
  return [os, br].filter(Boolean).join(" · ") || "?";
}
export function validasiKomentar(data) {
  const nama = bersih(data && data.nama, { min: 2, maks: 80, nama: "nama" });
  const kontak = bersih(data && data.kontak, { min: 3, maks: 120, nama: "kontak" });
  const teks = bersih(data && data.teks, { min: 2, maks: 1000, nama: "komentar" });
  return { nama, kontak, teks };
}
// Hanya kolom ini yang boleh sampai ke customer lewat tautan: tanpa hp, sopir, lapKrani, biaya, riwayat, ajuan hapus.
const KOLOM_PUBLIK = ["nomor", "ukuran", "tipe", "isi", "arah", "dg", "status", "consignee", "seal", "doNo", "bl", "aju", "tps", "barang", "lokasi", "trucking",
  "nopolMasuk", "nopolKeluar", "tglMasuk", "jamMasuk", "tglKeluar", "jamKeluar", "dmg", "nFotoMasuk", "nFotoKeluar", "nDokumen"];
export function bentukPublik(id, d) {
  const o = { id };
  for (const k of KOLOM_PUBLIK) o[k] = d[k] === undefined ? null : d[k];
  return o;
}

// ---------- jendela 3 bulan portal customer (docs/kesepakatan/portal-customer.md) ----------
const dua = (n) => String(n).padStart(2, "0");
// Mundur `bulan` bulan kalender dari tanggal YYYY-MM-DD; hari dipotong ke akhir bulan tujuan (31 Mei - 3 bulan = 28/29 Feb).
export function mundurBulan(tglIso, bulan) {
  const [y, m, d] = tglIso.split("-").map(Number), idx = y * 12 + (m - 1) - bulan, ny = Math.floor(idx / 12), nm = idx % 12;
  return `${String(ny).padStart(4, "0")}-${dua(nm + 1)}-${dua(Math.min(d, new Date(Date.UTC(ny, nm + 1, 0)).getUTCDate()))}`;
}
export const awalJendela = (sekarang = new Date()) => mundurBulan(wib(sekarang).tgl, 3);
// Data lama: customer memilih rentang tanggal, paling jauh 1 tahun ke belakang (keputusan 26 Des 2026).
export const awalSetahun = (sekarang = new Date()) => mundurBulan(wib(sekarang).tgl, 12);
// Digabung hanya bila bertumpuk atau bersambung, supaya tidak ada bulan yang terbuka tanpa disetujui; bila terpisah, yang terbaru menggantikan.
const besok = (tgl) => new Date(Date.parse(tgl + "T00:00:00Z") + 86400_000).toISOString().slice(0, 10);
export const gabungRentang = (a, b) => (!a || b.dari > besok(a.sampai) || a.dari > besok(b.sampai) ? b : { dari: a.dari < b.dari ? a.dari : b.dari, sampai: a.sampai > b.sampai ? a.sampai : b.sampai });
// Di depo (in) selalu lolos; rencana masuk tidak dibagikan; yang sudah keluar hanya bila tanggal keluarnya sejak awal jendela atau di dalam rentang yang disetujui.
export function lolosJendela(d, awal, rentang) {
  if (d.status === "in") return true;
  return (d.status === "out" || d.status === "inv") && typeof d.tglKeluar === "string" && d.tglKeluar !== "" && (d.tglKeluar >= awal || (!!rentang && d.tglKeluar >= rentang.dari && d.tglKeluar <= rentang.sampai));
}
// Gabung kontainer di depo dan yang keluar dalam jendela (masing-masing `{id, data()}` yang sudah lolos saringan): bila lebih dari `batas`, yang di depo didahulukan.
// `terpotong` juga benar bila salah satu kueri sampai ke batasnya (`kueriPenuh`), karena sisanya tidak terbaca.
export const BATAS_PORTAL = 500, BATAS_KUERI_PORTAL = 1000;
export function gabungPortal(depo, keluar, { kueriPenuh = false, batas = BATAS_PORTAL } = {}) {
  const urut = (a, b) => (b.data().tglMasuk || "").localeCompare(a.data().tglMasuk || "") || a.data().nomor.localeCompare(b.data().nomor);
  const semua = [...depo].sort(urut).concat([...keluar].sort(urut));
  return { daftar: semua.slice(0, batas).sort(urut), terpotong: kueriPenuh || semua.length > batas };
}
// Batas hari lewat tinggal impor per customer: bilangan bulat 1-365, selain itu 14.
export const batasHariCustomer = (d) => (d && Number.isInteger(d.batasHari) && d.batasHari >= 1 && d.batasHari <= 365 ? d.batasHari : 14);
export function validasiDataMinta(data, sekarang = new Date()) {
  const { dari, sampai } = data || {};
  if (!tglSah(dari) || !tglSah(sampai) || dari > sampai || dari < awalSetahun(sekarang) || sampai > wib(sekarang).tgl) tolak("rentang tanggal harus di dalam 1 tahun terakhir");
  return { dari, sampai, nama: bersih(data.nama, { min: 2, maks: 80, nama: "nama" }), kontak: bersih(data.kontak, { min: 3, maks: 120, nama: "kontak" }), alasan: bersih(data.alasan, { min: 2, maks: 300, nama: "alasan" }) };
}
export function validasiPutus(data) {
  const d = data || {}, setuju = bool(d.setuju, "setuju"), v = { id: idSah(d.id), setuju };
  if (!setuju) v.alasan = bersih(d.alasan, { min: 1, maks: 200, nama: "alasan penolakan" });
  return v;
}
export function validasiFotoBanyak(data) {
  const ids = data && data.ids;
  if (!Array.isArray(ids) || ids.length < 1 || ids.length > 20) tolak("ids harus 1-20 kontainer");
  return [...new Set(ids.map((x) => idSah(x)))];
}

// ---------- jadwal laporan ----------
export function validasiJadwal(data) {
  if (!data || typeof data !== "object") tolak("isian tidak sah");
  const h = { tipe: ["customer", "kelompok"].includes(data.tipe) ? data.tipe : tolak("tipe harus customer atau kelompok") };
  if (h.tipe === "customer") h.customerId = idSah(data.customerId, "customerId");
  else h.kelompok = bersih(data.kelompok, { min: 2, maks: 60, nama: "kelompok" });
  h.aktif = data.aktif === undefined ? true : bool(data.aktif, "aktif");
  h.frekuensi = ["harian", "mingguan", "bulanan", "tiapkeluar"].includes(data.frekuensi) ? data.frekuensi : tolak("frekuensi tidak sah");
  if (!Array.isArray(data.jam) || data.jam.length < 1 || data.jam.length > 6 || !data.jam.every(jamSah)) tolak("jam harus 1-6 nilai HH:mm");
  h.jam = [...new Set(data.jam)].sort();
  const hr = data.hari === undefined ? { mode: "setiap" } : data.hari;
  if (!hr || typeof hr !== "object") tolak("hari tidak sah");
  if (hr.mode === "setiap") h.hari = { mode: "setiap" };
  else if (hr.mode === "tertentu") {
    if (!Array.isArray(hr.dow) || !hr.dow.length || !hr.dow.every((x) => Number.isInteger(x) && x >= 0 && x <= 6)) tolak("hari tertentu harus 0-6");
    h.hari = { mode: "tertentu", dow: [...new Set(hr.dow)].sort() };
  } else if (hr.mode === "rentang") {
    if (!tglSah(hr.dari) || !tglSah(hr.sampai) || hr.sampai < hr.dari) tolak("rentang tanggal tidak sah");
    h.hari = { mode: "rentang", dari: hr.dari, sampai: hr.sampai };
  } else tolak("mode hari tidak sah");
  h.syarat = ["selalu", "masuk", "keluar", "masukkeluar"].includes(data.syarat) ? data.syarat : (data.syarat === undefined ? "selalu" : tolak("syarat tidak sah"));
  h.isi = ["ringkas", "standar", "lengkap"].includes(data.isi) ? data.isi : (data.isi === undefined ? "standar" : tolak("isi tidak sah"));
  const lamp = data.lampiran === undefined ? [] : data.lampiran;
  if (!Array.isArray(lamp) || lamp.some((x) => !["excel", "pdf", "zip"].includes(x))) tolak("lampiran harus excel, pdf, atau zip");
  h.lampiran = [...new Set(lamp)];
  if (!Array.isArray(data.penerima) || data.penerima.length > 5) tolak("penerima maksimal 5");
  h.penerima = [...new Set(data.penerima.map((e) => { const t = bersih(e, { maks: 120, nama: "email" }).toLowerCase(); return EMAIL.test(t) ? t : tolak("email penerima tidak sah"); }))];
  h.masaTautan = MAKS_HARI_TAUTAN; // masa tautan tetap 7 hari
  return h;
}
