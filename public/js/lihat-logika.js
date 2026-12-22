// Logika murni halaman tautan customer (tanpa DOM dan tanpa Firebase supaya bisa diuji). Pemetaan respons server ada di satu tempat: petaKontainer.
export const BATAS_HARI_BAWAAN = 14;
const POLA_TOKEN = /^[A-Za-z0-9_-]{32,64}$/;

// Token ada di fragmen URL (#<token>); kembalikan "" bila bentuknya tidak sah.
export function ambilToken(hash) {
  const h = String(hash || "").replace(/^#/, "").trim();
  return POLA_TOKEN.test(h) ? h : "";
}

// Terima ISO string, milidetik, atau {seconds|_seconds}; hasilnya Date atau null.
export function keTanggal(v) {
  if (v == null || v === "") return null;
  let d;
  if (v instanceof Date) d = v;
  else if (typeof v === "number") d = new Date(v);
  else if (typeof v === "string") d = new Date(v);
  else if (typeof v === "object" && (v.seconds != null || v._seconds != null)) d = new Date((v.seconds ?? v._seconds) * 1000);
  return d && !isNaN(d) ? d : null;
}
const hariWIB = (d) => new Date(d.getTime() + 7 * 36e5).toISOString().slice(0, 10); // tanggal kalender WIB
export function fmtTgl(v, bhs) {
  const d = keTanggal(v);
  if (!d) return "—";
  return new Intl.DateTimeFormat(bhs === "en" ? "en-GB" : "id-ID", { day: "2-digit", month: "short", year: "numeric", timeZone: "Asia/Jakarta" }).format(d);
}
// Hari masuk dihitung 1 (sama dengan aturan laporan).
export function lamaHari(masuk, keluar, sekarang = new Date()) {
  const a = keTanggal(masuk);
  if (!a) return 0;
  const b = keTanggal(keluar) || sekarang;
  return Math.max(1, Math.round((Date.parse(hariWIB(b)) - Date.parse(hariWIB(a))) / 864e5) + 1);
}
export function sisaHari(kedaluwarsa, sekarang = new Date()) {
  const d = keTanggal(kedaluwarsa);
  return d ? Math.max(0, Math.ceil((d - sekarang) / 864e5)) : 0;
}

// Kelompok tampil: plan dan in = di depo; out dan inv (sudah ditagih, istilah internal) = sudah keluar; batal tidak ditampilkan.
export function kelompokStatus(status) {
  if (status === "in" || status === "plan") return "depo";
  if (status === "out" || status === "inv") return "keluar";
  return null;
}
export const statusTampil = (s) => (s === "plan" ? "plan" : kelompokStatus(s) === "keluar" ? "out" : "in");

// Satu-satunya tempat yang tahu bentuk respons tautanBaca. Sengaja memilih kolom (tidak menyalin semuanya) agar HP sopir, biaya, dll. tak pernah tampil.
export function petaKontainer(k, sekarang = new Date()) {
  const status = String(k.status || "");
  return {
    id: String(k.id ?? ""),
    nomor: String(k.nomor ?? k.no ?? ""),
    ukuran: k.ukuran ?? "",
    tipe: String(k.tipe ?? ""),
    isi: String(k.isi ?? ""),
    arah: String(k.arah ?? ""),
    status,
    kelompok: kelompokStatus(status),
    tglMasuk: k.tglMasuk ?? null,
    tglKeluar: k.tglKeluar ?? null,
    hari: Number.isFinite(k.hari) ? k.hari : lamaHari(k.tglMasuk, k.tglKeluar, sekarang),
    pemilik: String(k.consignee ?? ""),
    seal: String(k.seal ?? ""),
    bl: String(k.bl ?? ""),
    nFoto: (+k.nFotoMasuk || 0) + (+k.nFotoKeluar || 0),
    nDokumen: +k.nDokumen || 0,
  };
}
export function petaRespons(r, sekarang = new Date()) {
  if (!r || r.ok === false) throw Object.assign(new Error("tolak"), { code: "functions/not-found" });
  return {
    customer: String((r.customer && r.customer.nama) || ""),
    kedaluwarsa: r.kedaluwarsa ?? null,
    batasHari: Number.isFinite(r.batasHari) ? r.batasHari : Number.isFinite(r.customer && r.customer.batasHari) ? r.customer.batasHari : BATAS_HARI_BAWAAN,
    terpotong: r.terpotong === true,
    kontainer: (Array.isArray(r.kontainer) ? r.kontainer : []).map((k) => petaKontainer(k, sekarang)).filter((k) => k.kelompok),
  };
}

// Impor yang masih di depo melewati batas hari (batas bawaan 14; bisa lain per customer).
export const lewatBatas = (k, batas) => k.arah === "imp" && k.status === "in" && k.hari > batas;

export function pisahkan(daftar) {
  const depo = daftar.filter((k) => k.kelompok === "depo").sort((a, b) => b.hari - a.hari);
  const keluar = daftar.filter((k) => k.kelompok === "keluar").sort((a, b) => (keTanggal(b.tglKeluar) || 0) - (keTanggal(a.tglKeluar) || 0));
  return { depo, keluar };
}
export const cocokCari = (k, q) => !q.trim() || k.nomor.toLowerCase().replace(/\s/g, "").includes(q.toLowerCase().replace(/\s/g, ""));

// Kode galat Firebase -> jenis pesan. not-found = satu pesan generik (tidak membedakan sebab).
export function jenisGalat(e) {
  const c = String((e && e.code) || "").replace("functions/", "");
  if (["not-found", "invalid-argument", "permission-denied", "unauthenticated", "failed-precondition"].includes(c)) return "tidakberlaku";
  if (c === "resource-exhausted") return "terlalu";
  if (["unavailable", "deadline-exceeded"].includes(c) || (e && /network|fetch/i.test(e.message || ""))) return "jaringan";
  return "umum";
}

// Validasi komentar sama dengan prototipe; kembalikan {kolom: kunciKamus}.
export function validasiKomentar(v) {
  const er = {};
  if (String(v.nama || "").trim().length < 2) er.nama = "lihat.kom.err.nama";
  if (!/^\+?[0-9][0-9\s-]{7,16}$/.test(String(v.kontak || "").trim())) er.kontak = "lihat.kom.err.kontak";
  if (String(v.teks || "").trim().length < 5) er.teks = "lihat.kom.err.teks";
  return er;
}
export const bersihKomentar = (v) => ({ nama: v.nama.trim().slice(0, 80), kontak: v.kontak.trim().slice(0, 20), teks: v.teks.trim().slice(0, 500) });

// Hanya https (http hanya untuk emulator lokal) sebelum membuka tautan unduh dari server.
export function urlAman(u, lokal = false) {
  try { const x = new URL(u); return x.protocol === "https:" || (lokal && x.protocol === "http:"); } catch (e) { return false; }
}

export const tglIso = (v) => { const d = keTanggal(v); return d ? hariWIB(d) : ""; };

// Urutan sisi foto sama dengan server (SISI di functions/logika-kontainer.js).
const URUT_SISI = ["depan", "belakang", "kiri", "kanan", "atas", "bawah", "trukDepan", "trukSamping", "tambahan"];
const urutBerkas = (a, b) => (a.arah === b.arah ? 0 : a.arah === "masuk" ? -1 : 1) || URUT_SISI.indexOf(a.sisi) - URUT_SISI.indexOf(b.sisi) || (a.urut || 0) - (b.urut || 0);
// tautanBaca({token, id}) menambahkan `rincian`; tanpa itu dianggap tidak ditemukan.
export function petaRincian(r) {
  const x = r && r.rincian;
  if (!x) throw Object.assign(new Error("tolak"), { code: "functions/not-found" });
  return {
    foto: (x.foto || []).map((f) => ({ path: String(f.path || ""), arah: f.arah === "keluar" ? "keluar" : "masuk", sisi: String(f.sisi || ""), urut: +f.urut || 0 })).filter((f) => f.path).sort(urutBerkas),
    dokumen: (x.dokumen || []).map((d) => ({ path: String(d.path || ""), judul: String(d.judul || "").slice(0, 80) })).filter((d) => d.path),
  };
}
