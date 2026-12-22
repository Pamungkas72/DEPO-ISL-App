// Hitungan Beranda dari baris Kontainer yang sama dengan halaman Kontainer (tanpa DOM dan Firebase, supaya bisa diuji).
const MS = 864e5;
export const isoDari = (ms) => new Date(ms).toISOString().slice(0, 10);
export const msDari = (iso) => Date.parse(iso + "T00:00:00Z");
export const geser = (iso, n) => isoDari(msDari(iso) + n * MS);
export const umur = (iso, kini) => Math.round((msDari(kini) - msDari(iso)) / MS);
const dalam = (d, a, b) => !!d && d >= a && d <= b;

/** Baris yang dihitung: bukan rencana, bukan dibatalkan, bukan dihapus. */
export const sah = (r) => !r.gone && r.st !== "plan" && r.st !== "batal" && !!r.din;
export const masuk = (R, a, b) => R.filter((r) => dalam(r.din, a, b));
export const keluar = (R, a, b) => R.filter((r) => dalam(r.dout, a, b));

/** Periode "bulan ini" (tgl 1 s.d. hari ini) dan tanggal yang sama di bulan lalu. */
export function bulanIni(kini) {
  const [y, m, d] = kini.split("-").map(Number), akhirLalu = new Date(Date.UTC(y, m - 1, 0));
  const hari = Math.min(d, akhirLalu.getUTCDate()), pra = akhirLalu.toISOString().slice(0, 8);
  return { a: kini.slice(0, 8) + "01", b: kini, la: pra + "01", lb: pra + String(hari).padStart(2, "0") };
}

/** Per hari a..b: [masuk, keluar, impor di depo lebih dari 14 hari pada hari itu]. */
export function perHari(R, a, b) {
  const mi = new Map(), mo = new Map(), n = umur(a, b) + 1, lama = new Array(Math.max(0, n) + 1).fill(0);
  for (const r of R) {
    mi.set(r.din, (mi.get(r.din) || 0) + 1);
    if (r.dout) mo.set(r.dout, (mo.get(r.dout) || 0) + 1);
    if (r.ei !== "imp") continue;
    // hari ke-15 = tanggal masuk + 14; pada hari keluar tidak lagi di depo
    const s = Math.max(0, umur(a, geser(r.din, 14))), e = r.dout ? Math.min(n, umur(a, r.dout)) : n;
    if (e > s) { lama[s]++; lama[e]--; }
  }
  let k = 0;
  return Array.from({ length: Math.max(0, n) }, (_, i) => { const d = geser(a, i); k += lama[i]; return { d, v: [mi.get(d) || 0, mo.get(d) || 0, k] }; });
}

/** Rentang umur kartu Lama tinggal (hari masuk dihitung 1) dan Keluar belum ditagih (sejak tanggal keluar) → rentang tanggal. */
export const RENTANG = { "dx.l.d7": [0, 7], "dx.l.d14": [8, 14], "dx.l.d30": [15, 30], "dx.l.d31": [31, null], "dx.ub.d31": [31, null] };
export function rentangTanggal(kunci, kini, hariPertama) {
  const [lo, hi] = RENTANG[kunci], g = hariPertama ? 1 : 0;
  return { to: geser(kini, -Math.max(0, lo - g)), from: hi === null ? "" : geser(kini, -(hi - g)) };
}
export const diRentang = (iso, r) => !!iso && iso <= r.to && (!r.from || iso >= r.from);

/** Jumlah per kunci, terbanyak dulu. */
export function kelompok(R, f) {
  const m = new Map();
  for (const r of R) { const k = f(r); m.set(k, (m.get(k) || 0) + 1); }
  return [...m].sort((x, y) => y[1] - x[1] || String(x[0]).localeCompare(String(y[0])));
}

/** Slot peta dari lokasi "Blok A-3-2" / "A-3-2" (blok, baris 1-5, kolom 1-8); null bila tidak cocok. */
export function slotDari(pos) {
  const m = /^(?:blok\s*)?([ABCR])\s*[-\/ ]\s*([1-5])\s*[-\/ ]\s*([1-8])$/i.exec(String(pos || "").trim());
  return m ? { b: "ABCR".indexOf(m[1].toUpperCase()), i: (m[2] - 1) * 8 + (m[3] - 1) } : null;
}

/** Jumlah kontainer di depo per hari a..b (hari keluar tidak dihitung). */
export function stokHarian(R, a, b) {
  const n = umur(a, b) + 1, h = new Array(n + 1).fill(0);
  for (const r of R) { const s = Math.max(0, umur(a, r.din)), e = r.dout ? Math.min(n, umur(a, r.dout)) : n; if (e > s) { h[s]++; h[e]--; } }
  let k = 0;
  return h.slice(0, n).map((x) => (k += x));
}

/** Kegiatan hari ini, ditambah yang lewat tanggal tetapi belum selesai (kartu Beranda dan daftar Kontainer memakai ini). */
export const kegiatanKini = (KG, kini) => KG.filter((a) => a.tanggal === kini || (a.status !== "done" && a.tanggal < kini));
