// Logika murni halaman tautan customer (tanpa DOM dan tanpa Firebase supaya bisa diuji). Pemetaan respons server ada di satu tempat: petaKontainer.
export const BATAS_HARI_BAWAAN = 14;
export const MAKS_ZIP = 20;
export const UKURAN_HALAMAN = 15;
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
export const tglIso = (v) => { const d = keTanggal(v); return d ? hariWIB(d) : ""; };
export const hariIni = (sekarang = new Date()) => hariWIB(sekarang);
const keUtc = (iso) => new Date(iso + "T00:00:00Z");
export const tambahHari = (iso, n) => new Date(keUtc(iso).getTime() + n * 864e5).toISOString().slice(0, 10);
export const selisihHari = (a, b) => Math.round((keUtc(b) - keUtc(a)) / 864e5);
export function tambahBulan(iso, n) { // geser n bulan kalender, hari dipotong ke akhir bulan bila perlu
  const d = keUtc(iso), y = d.getUTCFullYear(), m = d.getUTCMonth() + n, akhir = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
  return new Date(Date.UTC(y, m, Math.min(d.getUTCDate(), akhir))).toISOString().slice(0, 10);
}
const lokalBhs = (bhs) => (bhs === "en" ? "en-GB" : "id-ID");
export function fmtTgl(v, bhs) {
  const d = keTanggal(v);
  if (!d) return "—";
  return new Intl.DateTimeFormat(lokalBhs(bhs), { day: "2-digit", month: "short", year: "numeric", timeZone: "Asia/Jakarta" }).format(d);
}
export const fmtIso = (iso, bhs) => (iso ? new Intl.DateTimeFormat(lokalBhs(bhs), { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(keUtc(iso)) : "—");
export const fmtHariBulan = (iso, bhs) => new Intl.DateTimeFormat(lokalBhs(bhs), { day: "numeric", month: "short", timeZone: "UTC" }).format(keUtc(iso));
export const namaBulan = (iso, bhs, panjang = false) => new Intl.DateTimeFormat(lokalBhs(bhs), { month: panjang ? "long" : "short", timeZone: "UTC" }).format(keUtc(iso));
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
  const fm = +k.nFotoMasuk || 0, fk = +k.nFotoKeluar || 0, ir = String(k.noIR ?? k.ir ?? "").slice(0, 40);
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
    masuk: tglIso(k.tglMasuk),
    keluar: tglIso(k.tglKeluar),
    hari: Number.isFinite(k.hari) ? k.hari : lamaHari(k.tglMasuk, k.tglKeluar, sekarang),
    pemilik: String(k.consignee ?? ""),
    barang: String(k.barang ?? ""),
    seal: String(k.seal ?? ""),
    doNo: String(k.doNo ?? ""),
    bl: String(k.bl ?? ""),
    jamMasuk: String(k.jamMasuk ?? ""),
    jamKeluar: String(k.jamKeluar ?? ""),
    trucking: String(k.trucking ?? ""),
    nopol: String((k.nopolKeluar || k.nopolMasuk) ?? ""),
    kondisi: k.dmg === true || !!ir || !!k.kondisi,
    temuan: String(k.kondisi ?? k.temuan ?? "").slice(0, 200),
    ir,
    nFotoMasuk: fm,
    nFotoKeluar: fk,
    nFoto: fm + fk,
    nDokumen: +k.nDokumen || 0,
  };
}
const msKeIso = (v) => (Number.isFinite(+v) && v != null ? tglIso(+v) : "");
// Penanda perangkat acak (43 karakter base64url) yang disimpan peramban; server hanya menyimpan hash-nya.
export const penandaSah = (x) => typeof x === "string" && /^[A-Za-z0-9_-]{32,64}$/.test(x);
export const buatPenanda = (acak = (b) => crypto.getRandomValues(b)) => btoa(String.fromCharCode(...acak(new Uint8Array(32)))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
export function petaRespons(r, sekarang = new Date()) {
  if (!r || r.ok === false) throw Object.assign(new Error("tolak"), { code: "functions/not-found" });
  const p = r.permintaan && ["menunggu", "disetujui", "ditolak"].includes(r.permintaan.status) ? r.permintaan : null;
  return {
    customer: String((r.customer && r.customer.nama) || ""),
    kedaluwarsa: r.kedaluwarsa ?? null,
    batasHari: r.batasHari > 0 ? r.batasHari : r.customer && r.customer.batasHari > 0 ? r.customer.batasHari : BATAS_HARI_BAWAAN, // batas impor lewat hari dari server (per customer)
    // awal jendela data (tanggal WIB); kosong bila server tidak mengirim
    batasMulai: msKeIso(r.batasMulai) || batasMulaiBawaan(sekarang),
    permintaan: p && { status: p.status, dari: String(p.dari || "").slice(0, 10), sampai: String(p.sampai || "").slice(0, 10), alasanTolak: String(p.alasanTolak || "").slice(0, 200) },
    rentang: r.rentang ? { dari: String(r.rentang.dari), sampai: String(r.rentang.sampai) } : null, // data lebih lama dari 3 bulan dibuka (disetujui, atau tautan data 1 tahun)
    terpotong: r.terpotong === true,
    kontainer: (Array.isArray(r.kontainer) ? r.kontainer : []).map((k) => petaKontainer(k, sekarang)).filter((k) => k.kelompok)
      .sort((a, b) => (b.masuk || "").localeCompare(a.masuk || "") || a.nomor.localeCompare(b.nomor)),
  };
}

// Impor yang masih di depo melewati batas hari (batas bawaan 14; bisa lain per customer).
export const lewatBatas = (k, batas) => k.arah === "imp" && k.status === "in" && k.hari > batas;

export function pisahkan(daftar) {
  const depo = daftar.filter((k) => k.kelompok === "depo").sort((a, b) => b.hari - a.hari);
  const keluar = daftar.filter((k) => k.kelompok === "keluar").sort((a, b) => (keTanggal(b.tglKeluar) || 0) - (keTanggal(a.tglKeluar) || 0));
  return { depo, keluar };
}
const norm = (s) => String(s || "").toLowerCase().replace(/\s+/g, " ").trim();
// Pencarian umum: nomor kontainer, consignee, barang, nomor DO, nomor B/L (nomor kontainer boleh tanpa spasi).
export function cocokCari(k, q) {
  const n = norm(q);
  if (!n) return true;
  if (norm(k.nomor).replace(/\s/g, "").includes(n.replace(/\s/g, ""))) return true;
  return [k.pemilik, k.barang, k.doNo, k.bl].some((x) => norm(x).includes(n));
}

// ---------- saring daftar ----------
export const filterKosong = () => ({ q: "", st: "all", im: "", ar: "", uk: "", lm: "", d1: "", d2: "", per: null });
export function cocokLama(k, kode, batas) {
  if (!kode) return true;
  if (k.kelompok !== "depo") return false;
  return kode === "a" ? k.hari <= 7 : kode === "b" ? k.hari > 7 && k.hari <= batas : k.hari > batas;
}
export function saring(daftar, f, batas) {
  return daftar.filter((k) =>
    (f.st === "all" || (f.st === "depo") === (k.kelompok === "depo"))
    && (!f.im || k.pemilik === f.im)
    && (!f.ar || k.arah === f.ar)
    && (!f.uk || String(k.ukuran) === String(f.uk))
    && (!f.d1 || (k.masuk && k.masuk >= f.d1))
    && (!f.d2 || (k.masuk && k.masuk <= f.d2))
    && (!f.per || dalamBin(f.per.w === "m" ? k.masuk : k.keluar, f.per.bin))
    && cocokLama(k, f.lm, batas)
    && cocokCari(k, f.q));
}
// Jumlah filter aktif untuk lencana tombol filter (Status hanya dihitung di HP karena di desktop ada filter cepat).
export const daftarImportir = (daftar) => [...new Set(daftar.map((k) => k.pemilik).filter(Boolean))].sort((a, b) => a.localeCompare(b));
export const jumlahFilter = (f, sempit) => [f.im, f.ar, f.uk, f.lm].filter(Boolean).length + (sempit && f.st !== "all" ? 1 : 0) + (f.d1 || f.d2 ? 1 : 0);

// ---------- jendela data 3 bulan ----------
export const batasMulaiBawaan = (sekarang = new Date()) => tambahBulan(hariIni(sekarang), -3);
// Juga benar untuk tanggal di celah antara rentang lama yang dibuka dan 3 bulan terakhir.
export const terlaluAwal = (d1, batasMulai, rentang = null, sekarang = new Date()) => !!(d1 && batasMulai && (d1 < batasMulai || (rentang && d1 > rentang.sampai && d1 < batasMulaiBawaan(sekarang))));
// Permintaan data lama: paling jauh 1 tahun ke belakang (server memeriksa lagi).
export const awalSetahun = (sekarang = new Date()) => tambahBulan(hariIni(sekarang), -12);
export function rentangAwalMinta(d1, d2, sekarang = new Date()) {
  const min = awalSetahun(sekarang), dari = d1 && d1 > min ? d1 : min, h = hariIni(sekarang);
  return { dari, sampai: d2 && d2 >= dari && d2 <= h ? d2 : [tambahBulan(h, -3), dari].sort()[1] };
}
export const rentangSah = (dari, sampai, sekarang = new Date()) => !!dari && !!sampai && dari <= sampai && dari >= awalSetahun(sekarang) && sampai <= hariIni(sekarang);
export function tanggalCepat(kode, batasMulai, sekarang = new Date()) {
  const h = hariIni(sekarang);
  let d1 = kode === "m" ? h.slice(0, 8) + "01" : kode === "90" ? tambahBulan(h, -3) : tambahHari(h, -Number(kode));
  if (batasMulai && d1 < batasMulai) d1 = batasMulai;
  return { d1, d2: h };
}

// ---------- grafik masuk/keluar ----------
export const JUMLAH_BIN = { hari: 14, minggu: 8 };
export function jumlahBulan(batasMulai, sekarang = new Date()) {
  const h = hariIni(sekarang);
  if (!batasMulai) return 4;
  const a = keUtc(batasMulai), b = keUtc(h);
  return Math.max(2, Math.min(12, (b.getUTCFullYear() - a.getUTCFullYear()) * 12 + b.getUTCMonth() - a.getUTCMonth() + 1));
}
// Satu batang: rentang s..e (ISO) dan teks. bhs dipakai untuk nama bulan; labelMinggu(n) diberikan pemanggil (kamus).
export function binGrafik(g, j, { batasMulai = "", sekarang = new Date(), bhs = "id", labelMinggu = (n) => "M" + n } = {}) {
  const h = hariIni(sekarang);
  if (g === "hari") { const d = tambahHari(h, -(13 - j)); return { l: String(+d.slice(8)), s: d, e: d, t: fmtIso(d, bhs) }; }
  if (g === "minggu") { const e = tambahHari(h, -(7 - j) * 7), s = tambahHari(e, -6); return { l: labelMinggu(j + 1), s, e, t: fmtHariBulan(s, bhs) + " – " + fmtIso(e, bhs) }; }
  const N = jumlahBulan(batasMulai, sekarang), m = tambahBulan(h.slice(0, 8) + "01", -(N - 1 - j));
  const akhir = j === N - 1 ? h : tambahHari(tambahBulan(m, 1), -1);
  return { l: namaBulan(m, bhs), s: j === 0 && batasMulai > m ? batasMulai : m, e: akhir, t: namaBulan(m, bhs) + " " + m.slice(0, 4) };
}
export const dalamBin = (iso, b) => !!iso && iso >= b.s && iso <= b.e;
export const jumlahBin = (g, batasMulai, sekarang) => (g === "bulan" ? jumlahBulan(batasMulai, sekarang) : JUMLAH_BIN[g]);
export function hitungGrafik(kontainer, g, opsi = {}) {
  const n = jumlahBin(g, opsi.batasMulai, opsi.sekarang);
  return Array.from({ length: n }, (_, j) => {
    const bin = binGrafik(g, j, opsi);
    return { j, bin, masuk: kontainer.filter((k) => dalamBin(k.masuk, bin)).length, keluar: kontainer.filter((k) => dalamBin(k.keluar, bin)).length };
  });
}
export const samaPeriode = (a, b) => !!a && !!b && a.g === b.g && a.j === b.j && a.w === b.w;

// ---------- kartu angka dan grafik lama inap ----------
export function hitungKpi(kontainer, batas, sekarang = new Date()) {
  const depo = kontainer.filter((k) => k.kelompok === "depo"), awal30 = tambahHari(hariIni(sekarang), -30);
  return {
    depo: depo.length,
    keluar30: kontainer.filter((k) => k.kelompok === "keluar" && k.keluar && k.keluar >= awal30).length,
    lewat: depo.filter((k) => lewatBatas(k, batas)).length,
    rata: depo.length ? (depo.reduce((a, k) => a + k.hari, 0) / depo.length).toFixed(1) : "0",
  };
}
export function ringkasLama(kontainer, batas) {
  const d = kontainer.filter((k) => k.kelompok === "depo");
  return [["a", d.filter((k) => cocokLama(k, "a", batas)).length], ["b", d.filter((k) => cocokLama(k, "b", batas)).length], ["c", d.filter((k) => cocokLama(k, "c", batas)).length]];
}

// Teks berjalan (desktop): daftar {k: kunci kamus, p: parameter}. Sapaan mengikuti jam WIB.
export function teksBerjalan({ customer, kpi, batas, tigaBulan }, sekarang = new Date()) {
  const jam = (sekarang.getUTCHours() + 7) % 24, w = jam < 11 ? "pagi" : jam < 15 ? "siang" : jam < 18 ? "sore" : "malam";
  return [
    { k: "lihat.tk.sapa." + w, p: { customer } },
    { k: "lihat.tk.ringkas", p: { depo: kpi.depo, keluar: kpi.keluar30 } },
    kpi.lewat ? { k: "lihat.tk.lewat", p: { n: kpi.lewat, batas } } : { k: "lihat.tk.aman", p: { batas } },
    { k: "lihat.tk.berkas", p: {} },
    { k: "lihat.tk.tiga", p: {} },
  ].filter((x) => tigaBulan || x.k !== "lihat.tk.tiga");
}

// ---------- pilihan banyak dan ZIP ----------
export const urutNomor = (a, b) => a.nomor.localeCompare(b.nomor);
export const bolehZip = (n) => n >= 1 && n <= MAKS_ZIP;
const aman = (s) => String(s || "").replace(/[^A-Za-z0-9._-]+/g, "-").replace(/\.{2,}/g, ".").replace(/^[-.]+|[-.]+$/g, "").slice(0, 60) || "berkas";
export const ekstensi = (path) => { const m = /\.([A-Za-z0-9]{2,5})$/.exec(String(path || "")); return m ? m[1].toLowerCase() : "bin"; };
const pad = (n) => String(n).padStart(2, "0");
// Susunan ZIP: NN_nomor/foto-masuk|foto-keluar|dokumen/NN-nama.ext, folder urut nomor, berkas urut sama dengan tampilan.
export function namaBerkasZip(urutKontainer, k, jenis, i, { sisi = "", judul = "", path = "" } = {}) {
  const folder = pad(urutKontainer + 1) + "_" + aman(k.nomor) + "/";
  const ext = ekstensi(path);
  if (jenis === "dokumen") return folder + "dokumen/" + pad(i + 1) + "-" + aman(judul).toLowerCase() + "." + ext;
  return folder + (jenis === "keluar" ? "foto-keluar/" : "foto-masuk/") + pad(i + 1) + "-" + aman(sisi).toLowerCase() + "." + ext;
}

// Kode galat Firebase -> jenis pesan. not-found = satu pesan generik (tidak membedakan sebab).
const ALASAN = ["batas-perangkat", "perlu-kode", "kode-salah", "kode-habis", "email-belum-aktif", "kirim-gagal", "perangkat", "saklar"];
export function jenisGalat(e) {
  const alasan = e && e.details && e.details.alasan;
  if (ALASAN.includes(alasan)) return alasan === "perangkat" ? "umum" : alasan;
  const c = String((e && e.code) || "").replace("functions/", "");
  if (c === "unauthenticated") return "verifikasi"; // App Check menolak: bukan salah tautannya
  if (["not-found", "invalid-argument", "permission-denied", "failed-precondition"].includes(c)) return "tidakberlaku";
  if (c === "resource-exhausted") return "terlalu";
  if (["unavailable", "deadline-exceeded"].includes(c) || (e && /network|fetch/i.test(e.message || ""))) return "jaringan";
  return "umum";
}

// Validasi isian (koreksi dan permintaan data); kembalikan {kolom: kunciKamus}.
export function validasiKomentar(v) {
  const er = {};
  if (String(v.nama || "").trim().length < 2) er.nama = "lihat.kom.err.nama";
  if (!/^\+?[0-9][0-9\s-]{7,16}$/.test(String(v.kontak || "").trim())) er.kontak = "lihat.kom.err.kontak";
  if (String(v.teks || "").trim().length < 5) er.teks = "lihat.kom.err.teks";
  return er;
}
export const bersihKomentar = (v) => ({ nama: v.nama.trim().slice(0, 80), kontak: v.kontak.trim().slice(0, 20), teks: v.teks.trim().slice(0, 500) });
export const bersihPermintaan = (v) => ({ dari: v.dari, sampai: v.sampai, nama: v.nama.trim().slice(0, 80), kontak: v.kontak.trim().slice(0, 20), alasan: v.teks.trim().slice(0, 300) });

// Hanya https (http hanya untuk emulator lokal) sebelum membuka tautan unduh dari server.
export function urlAman(u, lokal = false) {
  try { const x = new URL(u); return x.protocol === "https:" || (lokal && x.protocol === "http:"); } catch (e) { return false; }
}

// Urutan sisi foto sama dengan server (SISI di functions/logika-kontainer.js).
const URUT_SISI = ["depan", "belakang", "kiri", "kanan", "atas", "bawah", "trukDepan", "trukSamping", "tambahan"];
const urutBerkas = (a, b) => (a.arah === b.arah ? 0 : a.arah === "masuk" ? -1 : 1) || URUT_SISI.indexOf(a.sisi) - URUT_SISI.indexOf(b.sisi) || (a.urut || 0) - (b.urut || 0);
// tautanBaca({token, id}) menambahkan `rincian`; tanpa itu dianggap tidak ditemukan.
export function petaRincian(r) {
  const x = r && r.rincian;
  if (!x) throw Object.assign(new Error("tolak"), { code: "functions/not-found" });
  return {
    foto: (x.foto || []).map((f) => ({ path: String(f.path || ""), arah: f.arah === "keluar" ? "keluar" : "masuk", sisi: String(f.sisi || ""), urut: +f.urut || 0 })).filter((f) => f.path).sort(urutBerkas),
    dokumen: (x.dokumen || []).map((d) => ({ path: String(d.path || ""), judul: String(d.judul || "").slice(0, 80), tipe: String(d.tipe || "") })).filter((d) => d.path),
  };
}
// Tautan unduh bertanda tangan berlaku 5 menit; `kedaluwarsa` (ms) dari server, bila tidak ada dianggap 4 menit dari sekarang.
const msUrl = (r, sekarang) => (Number.isFinite(r && r.kedaluwarsa) ? r.kedaluwarsa : sekarang + 240000);
export const SISA_MINIMAL_URL = 60000; // minta ulang bila sisa berlaku kurang dari ini
export const urlMasihBerlaku = (x, sekarang = Date.now()) => !!x && x.kedaluwarsa - sekarang >= SISA_MINIMAL_URL;
// Hasil tautanFoto -> {url, kedaluwarsa}; selain https ditolak.
export function petaUnduh(r, lokal = false, sekarang = Date.now()) {
  if (!r || r.ok === false || !urlAman(r.url, lokal)) throw Object.assign(new Error("tolak"), { code: "functions/not-found" });
  return { url: r.url, kedaluwarsa: msUrl(r, sekarang) };
}
// Hasil tautanFotoBanyak -> {peta: path ke {url, nama}, kedaluwarsa, terpotong}; hanya tautan https yang lolos.
export function petaBerkasBanyak(r, lokal = false, sekarang = Date.now()) {
  if (!r || r.ok === false) throw Object.assign(new Error("tolak"), { code: "functions/not-found" });
  const peta = new Map();
  for (const b of Array.isArray(r.berkas) ? r.berkas : []) if (b && b.path && urlAman(b.url, lokal)) peta.set(String(b.path), { id: String(b.id ?? ""), nomor: String(b.nomor ?? ""), url: b.url, nama: String(b.nama || "") });
  return { peta, kedaluwarsa: msUrl(r, sekarang), terpotong: r.terpotong === true };
}
export const bisaDipratinjau = (tipe, path) => /^image\//.test(tipe || "") || /\.(jpe?g|png|webp|gif)$/i.test(path || "");
