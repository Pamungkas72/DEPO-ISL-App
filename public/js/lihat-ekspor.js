// Unduhan halaman tautan customer: Excel E2, PDF P2 (cetak), dan ZIP foto/dokumen. Batas data (aturan 3 bulan) sudah ditegakkan server pada daftar yang dikirim.
import { t, bahasa } from "./bahasa.js";
import { unduhBlob } from "./lihat-dom.js";
import { S, semua, kontainerById, hook, diperluas } from "./lihat-keadaan.js";
import { fmtIso, hariIni, bolehZip, urutNomor, namaBerkasZip } from "./lihat-logika.js";
import { susunExcel, susunPdf } from "./lihat-laporan.js";
import { rincianDari, tarikBytes, penyediaUrl } from "./lihat-berkas.js";
import { bacaRincian } from "./lihat-api.js";

const XLSX = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
const fmt = () => { const b = bahasa(); return (iso) => fmtIso(iso, b); };

function buatExcel(kontainer, preset) {
  return import("./ekspor.js").then((m) => {
    const x = susunExcel({ kontainer, batas: S.data.batasHari, batasMulai: S.data.batasMulai, disetujui: diperluas(), preset, customer: S.data.customer, t, fmt: fmt(), bhs: bahasa() });
    return m.buatXlsx(x.argumen);
  });
}
export async function unduhExcel() {
  const data = await buatExcel(semua(), S.xp);
  unduhBlob(data, XLSX, "kontainer-" + hariIni() + ".xlsx");
}
export async function unduhPdf() {
  const depo = semua().filter((k) => k.kelompok === "depo");
  if (!depo.length) return hook.toast(t("lihat.pdf.kosong"));
  const d = susunPdf({ kontainer: semua(), batas: S.data.batasHari, customer: S.data.customer, t, fmt: fmt() });
  const { cetakDaftarDepo } = await import("./cetak.js");
  cetakDaftarDepo(d, {
    judul: t("lihat.pdf.judul"), merek: "PT Indo Sukses Logistik", sub: t("lihat.pdf.sub"), logo: "assets/icon-192.png", hal: t("lihat.pdf.hal"),
    kolom: [["nomor", t("lihat.pdf.k.nomor")], ["bl", t("lihat.pdf.k.bl")], ["seal", t("lihat.pdf.k.seal")], ["masuk", t("lihat.pdf.k.masuk")], ["keluar", t("lihat.pdf.k.keluar")], ["lama", t("lihat.pdf.k.lama"), "r"], ["ket", t("lihat.pdf.k.ket")]],
    catatan: t("lihat.pdf.catatan", { n: S.data.batasHari }),
  });
}

// Susun daftar berkas ZIP untuk beberapa kontainer: rincian tiap kontainer (urutan sisi). Tautan unduh sengaja belum dibuat (lihat penyediaUrl).
async function daftarBerkasZip(ids, progres) {
  const hasil = [], Z = ids.map(kontainerById).filter(Boolean).sort(urutNomor), rin = new Map();
  for (const k of Z) { progres(t("lihat.zip.baca", { n: rin.size + 1, m: Z.length })); rin.set(k.id, S.rin.get(k.id)?.status === "siap" ? S.rin.get(k.id) : await bacaRincian(S.token, k.id)); }
  Z.forEach((k, u) => {
    const r = rin.get(k.id);
    for (const arah of ["masuk", "keluar"]) r.foto.filter((f) => f.arah === arah).forEach((f, i) => hasil.push({ id: k.id, path: f.path, nama: namaBerkasZip(u, k, arah, i, { sisi: f.sisi + (f.urut > 1 ? "-" + f.urut : ""), path: f.path }) }));
    r.dokumen.forEach((d, i) => hasil.push({ id: k.id, path: d.path, nama: namaBerkasZip(u, k, "dokumen", i, { judul: d.judul, path: d.path }) }));
  });
  return { hasil, Z };
}
const galatKosong = () => Object.assign(new Error("kosong"), { kode: "kosong" });
/** Hasil: {n: berkas di ZIP, hilang: berkas tanpa tautan (tidak ikut), terpotong: server memotong daftar}. */
export async function unduhZip(ids, { ringkasan = true, progres = () => {} } = {}) {
  if (!bolehZip(ids.length)) throw Object.assign(new Error("maks"), { kode: "maks" });
  const { hasil, Z } = await daftarBerkasZip(ids, progres), pv = penyediaUrl(Z.map((k) => k.id));
  const { hasil: bytes, hilang } = await tarikBytes(hasil, { ambilUrl: pv.ambilUrl, progres: (a, b) => progres(t("lihat.zip.tarik", { n: a, m: b })) });
  const berkas = hasil.map((x, i) => ({ nama: x.nama, data: bytes[i] })).filter((x) => x.data);
  if (!berkas.length && !ringkasan) throw galatKosong();
  const { buatZip } = await import("./zip.js");
  if (ringkasan) berkas.push({ nama: "ringkasan.xlsx", data: await buatExcel(Z, "standar") });
  unduhBlob(buatZip(berkas), "application/zip", "kontainer-" + hariIni() + ".zip");
  return { n: berkas.length, hilang, terpotong: pv.info.terpotong };
}
// Semua foto satu arah dari satu kontainer jadi satu ZIP (foto utuh, tanpa dikompres ulang). Hasil seperti unduhZip.
export async function unduhFotoArah(k, arah) {
  const r = rincianDari(k.id), L = r.foto.filter((f) => f.arah === arah);
  if (!L.length) return { n: 0, hilang: 0, terpotong: false };
  const pv = penyediaUrl([k.id]);
  const daftar = L.map((f, i) => ({ id: k.id, path: f.path, nama: namaBerkasZip(0, k, arah, i, { sisi: f.sisi + (f.urut > 1 ? "-" + f.urut : ""), path: f.path }).replace(/^[^/]+\/[^/]+\//, "") }));
  const { hasil: bytes, hilang } = await tarikBytes(daftar, { ambilUrl: pv.ambilUrl });
  const berkas = daftar.map((x, i) => ({ nama: x.nama, data: bytes[i] })).filter((x) => x.data);
  if (!berkas.length) throw galatKosong();
  const { buatZip } = await import("./zip.js");
  unduhBlob(buatZip(berkas), "application/zip", k.nomor + "_foto-" + arah + ".zip");
  return { n: berkas.length, hilang, terpotong: pv.info.terpotong };
}
