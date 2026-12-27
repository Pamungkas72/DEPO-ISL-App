// Penyusun isi laporan customer (murni, tanpa DOM): Excel E2 dan PDF P2 sesuai docs/kesepakatan/laporan-excel-pdf-customer.md.
// Teks datang dari pemanggil lewat t(kunci, param) dan fmt (tanggal) supaya satu sumber kamus.
import { hariIni, tambahBulan, namaBulan, lewatBatas } from "./lihat-logika.js";

// tk: k = kunci (selalu ada), r = ringkas, s = standar, l = lengkap. Kunci mesin (id) tetap Inggris di sheet Kamus.
export const KOLOM = [
  { kunci: "nomor", id: "container_no", tk: "k", tipe: "teks", contoh: "ABCD1234567" },
  { kunci: "status", id: "status", tk: "k", tipe: "teks", contoh: "lihat.status.in" },
  { kunci: "masuk", id: "date_in", tk: "k", tipe: "tanggal", contoh: "2026-12-01" },
  { kunci: "pemilik", id: "consignee_shipper", tk: "k", tipe: "teks", contoh: "PT Contoh" },
  { kunci: "ukuran", id: "size_ft", tk: "r", tipe: "angka", contoh: "20" },
  { kunci: "keluar", id: "date_out", tk: "r", tipe: "tanggal", contoh: "2026-12-10" },
  { kunci: "lama", id: "days", tk: "r", tipe: "angka", contoh: "10" },
  { kunci: "tipe", id: "type", tk: "s", tipe: "teks", contoh: "DRY" },
  { kunci: "isi", id: "load", tk: "s", tipe: "teks", contoh: "FCL" },
  { kunci: "seal", id: "seal_no", tk: "s", tipe: "teks", contoh: "SL12345" },
  { kunci: "arah", id: "direction", tk: "s", tipe: "teks", contoh: "lihat.arah.imp" },
  { kunci: "bl", id: "bl_no", tk: "s", tipe: "teks", contoh: "BL-0001" },
  { kunci: "lewat", id: "over_limit", tk: "s", tipe: "teks", contoh: "lihat.xl.ya" },
  { kunci: "ir", id: "ir_no", tk: "s", tipe: "teks", contoh: "IR-2612-0001" },
  { kunci: "jamMasuk", id: "time_in", tk: "l", tipe: "teks", contoh: "08:15" },
  { kunci: "jamKeluar", id: "time_out", tk: "l", tipe: "teks", contoh: "14:40" },
  { kunci: "trucking", id: "trucking", tk: "l", tipe: "teks", contoh: "PT Contoh Trucking" },
  { kunci: "nopol", id: "plate_no", tk: "l", tipe: "teks", contoh: "B 1234 XX" },
];
export const PRESET = { ringkas: ["k", "r"], standar: ["k", "r", "s"], lengkap: ["k", "r", "s", "l"] };
export const kolomPreset = (p) => KOLOM.filter((c) => (PRESET[p] || PRESET.standar).includes(c.tk));

// Excel: bila data lama disetujui, awal = awal jendela data. Selain itu awal = yang lebih baru antara awal jendela data dan
// min(1 Jan tahun berjalan, tanggal masuk terlama kontainer yang masih di depo); akhir = hari ini.
export function periodeExcel(depo, batasMulai, sekarang = new Date(), disetujui = false) {
  const h = hariIni(sekarang), y1 = h.slice(0, 4) + "-01-01";
  if (disetujui && batasMulai) return { awal: batasMulai, akhir: h, mundur: false, disetujui: true };
  const minD = depo.map((k) => k.masuk).filter(Boolean).sort()[0] || y1, a = minD < y1 ? minD : y1, awal = batasMulai && batasMulai > a ? batasMulai : a;
  return { awal, akhir: h, mundur: awal < y1, disetujui: false };
}
// PDF: awal = tanggal masuk terlama yang masih di depo; akhir = hari cetak.
export function periodePdf(depo, sekarang = new Date()) {
  const h = hariIni(sekarang);
  return { awal: depo.map((k) => k.masuk).filter(Boolean).sort()[0] || h, akhir: h };
}
const bulanKe = (iso) => iso.slice(0, 7);
export function volumeBulanan(kontainer, awal, akhir, bhs) {
  const hasil = []; let m = awal.slice(0, 8) + "01";
  const dari = tambahBulan(akhir.slice(0, 8) + "01", -23); // maks 24 bulan agar grafik tetap terbaca
  if (m < dari) m = dari;
  for (; bulanKe(m) <= bulanKe(akhir); m = tambahBulan(m, 1)) {
    hasil.push({ bulan: namaBulan(m, bhs) + " " + m.slice(0, 4), masuk: kontainer.filter((k) => bulanKe(k.masuk || "") === bulanKe(m)).length, keluar: kontainer.filter((k) => bulanKe(k.keluar || "") === bulanKe(m)).length });
  }
  return hasil;
}
const urutPemilik = (a, b) => (a.pemilik || "").localeCompare(b.pemilik || "") || (b.masuk || "").localeCompare(a.masuk || "") || a.nomor.localeCompare(b.nomor);

// Satu baris sheet data; _lewat memberi baris kuning, _kondisi memberi sel merah di kolom No. IR.
export function barisExcel(k, { t, batas }) {
  return {
    nomor: k.nomor, status: t("lihat.status." + (k.kelompok === "keluar" ? "out" : k.status === "plan" ? "plan" : "in")), masuk: k.masuk, pemilik: k.pemilik,
    ukuran: Number(k.ukuran) || "", keluar: k.keluar, lama: k.hari, tipe: k.tipe, isi: k.isi, seal: k.seal,
    arah: ["imp", "exp", "dom"].includes(k.arah) ? t("lihat.arah." + k.arah) : k.arah, bl: k.bl,
    lewat: lewatBatas(k, batas) ? t("lihat.xl.ya") : "", ir: k.ir, jamMasuk: k.jamMasuk, jamKeluar: k.jamKeluar, trucking: k.trucking, nopol: k.nopol,
    _lewat: lewatBatas(k, batas), _kondisi: k.kondisi,
  };
}

/** Susunan lengkap argumen buatXlsx (E2): Ringkasan, Di depo, Sudah keluar, Kamus. */
export function susunExcel({ kontainer, batas, batasMulai, disetujui = false, preset, customer, t, fmt, bhs, sekarang = new Date() }) {
  const depo = kontainer.filter((k) => k.kelompok === "depo"), per = periodeExcel(depo, batasMulai, sekarang, disetujui);
  const keluar = kontainer.filter((k) => k.kelompok === "keluar" && (k.keluar || "") >= per.awal && (k.keluar || "") <= per.akhir);
  const kol = kolomPreset(preset), judulKol = (c) => t("lihat.xl." + c.kunci, { n: batas });
  const kolom = kol.map((c) => ({ kunci: c.kunci, judul: judulKol(c), tipe: c.tipe }));
  const gaya = { barisKuning: (b) => b._lewat, selMerah: (b, kunci) => kunci === "ir" && b._kondisi };
  const baris = (arr) => [...arr].sort(urutPemilik).map((k) => barisExcel(k, { t, batas }));
  const lewat = depo.filter((k) => lewatBatas(k, batas)), isu = kontainer.filter((k) => k.kondisi);
  const rata = depo.length ? Math.round((depo.reduce((a, k) => a + k.hari, 0) / depo.length) * 10) / 10 : 0;
  const bulan = volumeBulanan(kontainer, per.awal, per.akhir, bhs);
  const atas = [
    [t("lihat.xl.rs.judul", { customer })],
    [t("lihat.xl.rs.periode"), fmt(per.awal) + " – " + fmt(per.akhir) + (per.mundur ? " (" + t("lihat.xl.rs.mundur") + ")" : per.disetujui ? " (" + t("lihat.xl.rs.disetujui") + ")" : "")],
    [t("lihat.xl.rs.dibuat"), fmt(per.akhir)],
    [],
    [t("lihat.xl.rs.depo"), depo.length],
    [t("lihat.xl.rs.keluar"), keluar.length],
    [t("lihat.xl.rs.rata"), rata],
    [t("lihat.xl.rs.lewat", { n: batas }), lewat.length],
    [t("lihat.xl.rs.isu"), isu.length],
    [],
  ];
  const barisAwal = atas.length; // baris judul tabel bulanan (0-based)
  const tabel = [[t("lihat.xl.rs.bulan"), t("lihat.xl.rs.masuk"), t("lihat.xl.rs.keluarN")], ...bulan.map((b) => [b.bulan, b.masuk, b.keluar])];
  const perhatian = [...lewat.map((k) => [k.nomor, k.pemilik, k.hari, t("lihat.xl.rs.ket.lewat", { n: batas })]), ...isu.filter((k) => !lewatBatas(k, batas)).map((k) => [k.nomor, k.pemilik, k.hari, t("lihat.xl.rs.ket.kondisi") + (k.ir ? " " + k.ir : "")])].slice(0, 100);
  const tabel2 = perhatian.length ? [[], [t("lihat.xl.rs.perhatian")], [t("lihat.xl.nomor"), t("lihat.xl.pemilik"), t("lihat.xl.lama"), t("lihat.xl.rs.ket")], ...perhatian] : [];
  const ringkasan = {
    nama: t("lihat.xl.sh.ringkasan"), baris: [...atas, ...tabel, ...tabel2],
    judulBaris: [barisAwal, ...(perhatian.length ? [barisAwal + tabel.length + 2] : [])],
    grafik: { judul: t("lihat.xl.rs.grafik"), kolomKategori: 0, barisAwal, jumlah: bulan.length, seri: [{ kolom: 1 }, { kolom: 2 }], jangkar: { kolom: 4, baris: 3, lebar: 8, tinggi: 17 } },
  };
  const kamus = {
    nama: t("lihat.xl.sh.kamus"),
    kolom: ["nama", "id", "tipe", "contoh", "wajib", "arti"].map((x) => ({ kunci: x, judul: t("lihat.xl.kms." + x), tipe: "teks" })),
    baris: [
      ...KOLOM.map((c) => ({ nama: judulKol(c), id: c.id, tipe: t("lihat.xl.tipe." + c.tipe), contoh: c.contoh.startsWith("lihat.") ? t(c.contoh) : c.contoh, wajib: c.tk === "k" ? t("lihat.xl.ya") : t("lihat.xl.tidak"), arti: t("lihat.xl.ket." + c.kunci, { n: batas }) })),
      { nama: t("lihat.xl.kms.kuning"), id: "(color)", tipe: "", contoh: "", wajib: "", arti: t("lihat.xl.kms.kuning.arti", { n: batas }), _lewat: true },
      { nama: t("lihat.xl.kms.merah"), id: "(color)", tipe: "", contoh: "", wajib: "", arti: t("lihat.xl.kms.merah.arti"), _merah: true },
    ],
    gaya: { barisKuning: (b) => !!b._lewat, selMerah: (b, kunci) => !!b._merah && kunci === "nama" },
  };
  return {
    periode: per, jumlah: { depo: depo.length, keluar: keluar.length },
    argumen: {
      ringkasan,
      lembar: [
        { nama: t("lihat.xl.sh.depo"), kolom, baris: baris(depo), kelompok: "pemilik", gaya },
        { nama: t("lihat.xl.sh.keluar"), kolom, baris: baris(keluar), kelompok: "pemilik", gaya },
        kamus,
      ],
    },
  };
}

const ROMAWI = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII"];
// Nomor sementara dari waktu cetak (penomoran resmi menunggu server): HHmm-DDMM/DPO/<bulan romawi>/<tahun>.
export function nomorDokumen(sekarang = new Date()) {
  const w = new Date(sekarang.getTime() + 7 * 36e5), p = (n) => String(n).padStart(2, "0");
  return p(w.getUTCDate()) + p(w.getUTCMonth() + 1) + "-" + p(w.getUTCHours()) + p(w.getUTCMinutes()) + "/DPO/" + ROMAWI[w.getUTCMonth()] + "/" + w.getUTCFullYear();
}

/** PDF P2: hanya kontainer di depo, dikelompokkan per pemilik dengan subtotal. */
export function susunPdf({ kontainer, batas, customer, t, fmt, sekarang = new Date() }) {
  const depo = kontainer.filter((k) => k.kelompok === "depo").sort(urutPemilik), per = periodePdf(depo, sekarang), grup = new Map();
  for (const k of depo) { const g = k.pemilik || t("lihat.pdf.tanpa"); if (!grup.has(g)) grup.set(g, []); grup.get(g).push(k); }
  return {
    customer, nomor: nomorDokumen(sekarang), periode: fmt(per.awal) + " – " + fmt(per.akhir), dicetak: fmt(per.akhir), jumlah: depo.length,
    grup: [...grup].map(([nama, L]) => ({
      nama, subtotal: t("lihat.pdf.subtotal", { nama, n: L.length }),
      baris: L.map((k) => ({ nomor: k.nomor, bl: k.bl || "–", seal: k.seal || "–", masuk: fmt(k.masuk), keluar: "–", lama: String(k.hari) + (lewatBatas(k, batas) ? " ⚠" : ""), ket: k.kondisi ? t("lihat.pdf.kondisi") + (k.ir ? " " + k.ir : "") : "", _lewat: lewatBatas(k, batas) })),
    })),
  };
}
