// Data halaman Kontainer: pendengar Firestore, adaptor dokumen → baris tampilan, dan pembungkus fungsi server.
// Klien hanya MEMBACA containers; semua perubahan lewat callable (docs/kesepakatan/model-data-kontainer.md).
import { collection, doc, getDoc, query, where, orderBy, limit, startAfter, onSnapshot, getDocs } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";
import { httpsCallable } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-functions.js";
import { mulai } from "./firebase.js";

const WIB = "Asia/Jakarta";
export const hariIni = () => new Intl.DateTimeFormat("sv-SE", { timeZone: WIB }).format(new Date()); // YYYY-MM-DD
export const jamKini = () => new Intl.DateTimeFormat("sv-SE", { timeZone: WIB, hour: "2-digit", minute: "2-digit" }).format(new Date());
const selisihHari = (a, b) => Math.round((Date.parse(b + "T00:00:00Z") - Date.parse(a + "T00:00:00Z")) / 864e5);
export const lamaHari = (d) => d.status === "plan" || !d.tglMasuk ? 0 : selisihHari(d.tglMasuk, d.status === "in" ? hariIni() : (d.tglKeluar || hariIni())) + 1;
export const formatNomor = (n) => /^[A-Z]{4}\d{7}$/.test(n) ? `${n.slice(0, 4)} ${n.slice(4, 10)} ${n.slice(10)}` : n;
export const normNomor = (s) => String(s || "").toUpperCase().replace(/\s+/g, "");

// escape HTML sekali di adaptor (idempoten dengan esc di tampilan)
export const E = (s) => String(s == null ? "" : s).replace(/&(?!(?:amp|lt|gt|quot|#39);)/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
const waktuStr = (ts) => ts && ts.toDate ? ts.toDate().toLocaleString("sv-SE", { timeZone: WIB }).slice(0, 16) : "";

// Baris tampilan: bentuk sama dengan prototipe (id numerik stabil per dokumen, fid = id Firestore).
const NOMOR = new Map(); let urut = 0, UID = ""; // UID: akun yang sedang masuk (untuk "Laporan saya")
export const idLokal = (fid) => { if (!NOMOR.has(fid)) NOMOR.set(fid, urut++); return NOMOR.get(fid); };
export function keBaris(fid, d, cuNama) {
  const lap = d.lapKrani || null, hapus = d.ajuanHapus || null;
  return {
    id: idLokal(fid), fid, gone: d.dihapus ? 1 : 0,
    no: E(formatNomor(d.nomor || "")), cu: d.customerId || "", cuN: E(cuNama(d.customerId)),
    perlu: d.perluDilengkapi ? 1 : 0, lap_: E(d.lapangan || ""), ir: d.ir ? E(d.ir.nomor) : "", temuan: (d.temuan || []).map((x) => ({ kode: E(x.kode), sisi: E(x.sisi), ket: E(x.ket || "") })), diperiksa: !!d.ir,
    sz: d.ukuran || 20, tp: E(d.tipe || "DRY"), ei: d.arah || "imp", cs: d.isi || "FCL", dg: d.dg ? 1 : 0,
    st: d.status || "in", din: d.tglMasuk || "", tin: d.jamMasuk || "", dout: d.tglKeluar || "", tout: d.jamKeluar || "",
    days: lamaHari(d), dmg: d.dmg ? 1 : 0, diff: d.beda ? 1 : 0, bedaInfo: d.beda ? { catatan: E(d.beda.catatan || "") } : null,
    seal: E(d.seal || "–"), do: E(d.doNo || "–"), bl: E(d.bl || "–"), cn: E(d.consignee || ""), cnSama: !!d.cnSama,
    aju: E(d.aju || ""), tps: E(d.tps || ""), note: E(d.catatan || ""), pos: E(d.lokasi || ""),
    drv: E(d.sopir || ""), pl: E(d.nopolMasuk || ""), plo: E(d.nopolKeluar || ""),
    tk: E(d.trucking || ""), br: E(d.barang || ""), sr: d.srepo ? 1 : 0,
    ph: d.nFotoMasuk || 0, pt: d.nFotoTemuan || 0, po: d.nFotoKeluar || 0, nd: d.nDokumen || 0,
    docs: Array.from({ length: d.nDokumen || 0 }, () => ({ lazy: 1 })), hx: [], cc: [], kc: d.kc || 0, bon: d.bonMuat ? d.bonMuat.nomor : "",
    lap: lap ? { at: waktuStr(lap.at), kurang: lap.kurang || [], rusak: lap.rusak ? 1 : 0, open: lap.buka ? 1 : 0, catatan: E(lap.catatan || ""), mine: !!UID && lap.oleh === UID, by: E(lap.olehNama || ""), selesaiOlehNama: E(lap.selesaiOlehNama || "") } : null,
    del: hapus ? { reason: E(hapus.alasan), by: E(hapus.olehNama || "–"), at: waktuStr(hapus.at) } : null,
    nCc: d.nKomentarBuka || 0, hp: "", hp2: "",
  };
}

// Pendengar: kontainer aktif (rencana/di depo) selalu dimuat; yang sudah keluar/ditagih/batal dimuat jendela terbaru.
// Arsip (muatArsip) menambah data lama sesuai rentang yang diminta kartu Beranda atau ekspor; pendengar selalu menang atas arsip.
export async function bukaData({ onBaris, onGalat, batasKeluar = 400, adminUp = false }) {
  const { db, auth } = await mulai();
  UID = (auth.currentUser && auth.currentUser.uid) || "";
  let custNama = new Map(), kegiatan = [], berita = [];
  const aktif = new Map(), selesai = new Map(), arsip = new Map(), belum = new Set(["cust", "aktif", "selesai"]);
  const cuNama = (id) => custNama.get(id) || id || "–";
  const kirim = () => {
    if (belum.has("cust") || belum.has("aktif")) return;
    const semua = [...new Map([...arsip, ...selesai, ...aktif])].map(([fid, d]) => keBaris(fid, d, cuNama));
    onBaris({
      baris: semua.sort((a, b) => (b.din || "").localeCompare(a.din || "") || (b.tin || "").localeCompare(a.tin || "") || b.id - a.id),
      customer: [...custNama].map(([id, nama]) => ({ id, nama })).sort((a, b) => a.nama.localeCompare(b.nama)), kegiatan, berita, lengkap: !belum.size,
    });
  };
  const tiba = (k) => { belum.delete(k); kirim(); };
  // dokumen yang keluar dari jendela pendengar tetap disimpan di arsip supaya tidak hilang dari hitungan
  const peta = (m, k) => (s) => { s.docChanges().forEach((c) => { if (c.type === "removed") { m.delete(c.doc.id); arsip.set(c.doc.id, c.doc.data()); } else m.set(c.doc.id, c.doc.data()); }); tiba(k); };
  const gal = (e) => onGalat && onGalat(e);
  const terbaru = (nama, n) => query(collection(db, nama), orderBy("waktu", "desc"), limit(n));
  const u = [
    onSnapshot(collection(db, "customers"), (s) => { custNama = new Map(s.docs.map((x) => [x.id, x.data().nama || x.id])); tiba("cust"); }, gal),
    onSnapshot(query(collection(db, "containers"), where("status", "in", ["plan", "in"])), peta(aktif, "aktif"), gal),
    onSnapshot(query(collection(db, "containers"), where("status", "in", ["out", "inv", "batal"]), orderBy("diubahAt", "desc"), limit(batasKeluar)), peta(selesai, "selesai"), gal),
    onSnapshot(terbaru("kegiatan", 200), (s) => { kegiatan = s.docs.map((x) => { const d = x.data(); return { id: x.id, containerId: d.containerId, no: formatNomor(d.nomor || ""), jenis: d.jenis, tanggal: d.tanggal || "", cara: d.cara || "", catatan: d.catatan || "", status: d.status || "queue" }; }); kirim(); }, gal),
  ];
  if (adminUp) u.push(onSnapshot(terbaru("beritaAcara", 200), (s) => { berita = s.docs.map((x) => { const d = x.data(); return { id: x.id, containerId: d.containerId, no: formatNomor(d.nomor || ""), jenis: d.jenis, ket: d.ket || "", status: d.status || "draft", tgl: waktuStr(d.waktu).slice(0, 10) }; }); kirim(); }, gal));
  // semua kontainer yang masuk atau keluar pada [sejak, sampai) dibaca bertahap
  const muatArsip = async (sejak, sampai) => {
    const baca = async (medan, syarat) => {
      for (let akhir = null; ;) {
        const s = await getDocs(query(collection(db, "containers"), ...syarat, orderBy(medan), ...(akhir ? [startAfter(akhir)] : []), limit(1000)));
        s.docs.forEach((x) => arsip.set(x.id, x.data()));
        if (s.size < 1000) return;
        akhir = s.docs[s.size - 1];
      }
    };
    const rentang = (m) => [where(m, ">=", sejak), ...(sampai ? [where(m, "<", sampai)] : [])];
    await Promise.all([baca("tglMasuk", rentang("tglMasuk")), baca("tglKeluar", rentang("tglKeluar")),
      // yang keluar lebih lama tetapi belum ditagih tetap dihitung kartu "Keluar belum ditagih"
      ...(sampai ? [] : [baca("tglKeluar", [where("status", "==", "out"), where("tglKeluar", "<", sejak)])])]);
    kirim();
  };
  return { muatArsip, tutup: () => u.forEach((f) => f()) };
}

// Muatan malas untuk laci detail: foto, dokumen, riwayat, komentar (+ kontak sopir untuk Admin ke atas).
export async function muatDetail(fid, { adminUp }) {
  const { db } = await mulai();
  const ambil = (sub, urut) => getDocs(urut ? query(collection(db, "containers", fid, sub), orderBy(urut, "desc")) : collection(db, "containers", fid, sub)).then((s) => s.docs.map((x) => ({ id: x.id, ...x.data() }))).catch(() => []);
  const [photos, docs, riwayat, komentar, pribadi] = await Promise.all([ambil("photos"), ambil("docs"), ambil("riwayat", "waktu"), ambil("komentar"), adminUp ? ambil("pribadi") : []]);
  const es = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, typeof v === "string" ? E(v) : v]));
  const kt = pribadi.find((x) => x.id === "kontak");
  return { photos: photos.map(es), docs: docs.map(es), riwayat: riwayat.map(es), komentar: komentar.map(es), kontak: kt ? es(kt) : null };
}
export const tglWaktu = waktuStr;

// Data mentah untuk cetak IR (teks di-escape oleh pembuat lembar, bukan di sini).
export async function muatIR(fid) {
  const { db } = await mulai();
  const [s, p] = await Promise.all([getDoc(doc(db, "containers", fid)), getDocs(collection(db, "containers", fid, "photos"))]);
  const x = s.data();
  if (!x || !x.ir) throw new Error("tanpa-ir");
  return { d: { nomor: x.nomor, ukuran: x.ukuran, tipe: x.tipe, seal: x.seal, lokasi: [x.lapangan, x.lokasi].filter(Boolean).join(" · "), sopir: x.sopir, nopol: x.nopolMasuk, tglMasuk: x.tglMasuk, jamMasuk: x.jamMasuk, temuan: x.temuan || [], ir: { nomor: x.ir.nomor, waktu: waktuStr(x.ir.at), oleh: x.ir.olehNama } }, photos: p.docs.map((f) => ({ id: f.id, ...f.data() })) };
}

// ---- fungsi server ----
let fn;
async function panggil(nama, data) {
  fn = fn || (await mulai()).fungsi;
  try { return (await httpsCallable(fn, nama)(data || {})).data; }
  catch (e) { const k = (e && e.code || "").replace("functions/", ""); const x = new Error(k || "galat"); x.kode = k; x.pesan = e && e.message; x.alasan = e && e.details && e.details.alasan; x.idBerkas = e && e.details && e.details.id; throw x; }
}
export const api = Object.fromEntries(["kontainerCatatMasuk", "kontainerKonfirmasiTiba", "kontainerPeriksaSimpan", "kontainerPeriksaKunci", "kontainerKeluar", "kontainerBatalKeluar", "kontainerBatalkan", "kontainerUbah", "kontainerVerifikasiBeda", "kontainerLampiran", "kontainerLaporanKrani", "kontainerTandaiLaporan", "kontainerAjuHapus", "kontainerHapus", "kontainerPutusHapus", "kegiatanBuat", "kegiatanUbah", "beritaAcaraBuat", "tautanBuat", "komentarSelesai", "tautanCabut", "tautanDaftar", "tautanAkses", "tautanSaklarBuka", "penerimaSimpan", "penerimaHapus", "laporanKirim", "tautanDataPutus", "jadwalLaporanSimpan", "jadwalLaporanHapus"].map((n) => [n, (d) => panggil(n, d)]));
