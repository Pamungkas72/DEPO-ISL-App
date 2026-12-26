// Dialog isian halaman tautan customer: koreksi data, minta data lebih lama, rentang lebih dari 3 bulan, unduh ZIP, dan pilihan kolom Excel.
import { t, bahasa } from "./bahasa.js";
import { h, tombol } from "./lihat-dom.js";
import { S, kontainerById, permintaanMenunggu } from "./lihat-keadaan.js";
import { MAKS_ZIP, fmtIso, awalSetahun, hariIni } from "./lihat-logika.js";
import { PRESET, kolomPreset } from "./lihat-laporan.js";

const medan = (nama, label, kontrol) => h("label", "lh-fl", h("span", "", label), kontrol, h("small", { class: "lh-er", "data-e": nama }));
const aksi = (...anak) => h("div", "lh-aksi", ...anak);
const teks = (nama, extra = {}) => h("input", { type: "text", name: nama, maxlength: "80", ...extra });

function formKoreksi() {
  const k = kontainerById(S.sel);
  return h("form", { class: "dlg", "data-f": "kor", novalidate: true }, h("h2", "", t("lihat.kom.judul", { nomor: k ? k.nomor : "" })),
    medan("nama", t("lihat.kom.nama"), teks("nama", { autocomplete: "name" })),
    medan("kontak", t("lihat.kom.kontak"), h("input", { type: "tel", name: "kontak", autocomplete: "tel", inputmode: "tel", maxlength: "20", placeholder: "+62 …" })),
    medan("teks", t("lihat.kom.teks"), h("textarea", { name: "teks", rows: "4", maxlength: "500" })),
    h("p", "lh-sub", t("lihat.kom.alasan")), h("p", { class: "lh-er", id: "lh-form-galat", role: "alert" }),
    aksi(tombol("dlgx", "lh-btn", t("lihat.kom.batal")), h("button", { type: "submit", class: "lh-btn lh-utama", id: "lh-kirim" }, t("lihat.kom.kirim"))));
}
function formMinta() {
  const tgl = (nama, label) => medan(nama, t(label), h("input", { type: "date", name: nama, min: awalSetahun(), max: hariIni(), value: S.rd[nama] }));
  return h("form", { class: "dlg", "data-f": "req", novalidate: true }, h("h2", "", t("lihat.req.judul")),
    h("div", "lh-dr", tgl("dari", "lihat.f.dari"), tgl("sampai", "lihat.f.sampai")),
    h("p", "lh-sub", t("lihat.req.batas", { tgl: fmtIso(awalSetahun(), bahasa()) })),
    medan("nama", t("lihat.kom.nama"), teks("nama", { autocomplete: "name" })),
    medan("kontak", t("lihat.kom.kontak"), h("input", { type: "tel", name: "kontak", autocomplete: "tel", inputmode: "tel", maxlength: "20", placeholder: "+62 …" })),
    medan("teks", t("lihat.req.alasan"), h("textarea", { name: "teks", rows: "3", maxlength: "300" })),
    h("p", "lh-sub", t("lihat.req.info")), h("p", { class: "lh-er", id: "lh-form-galat", role: "alert" }),
    aksi(tombol("dlgx", "lh-btn", t("lihat.kom.batal")), h("button", { type: "submit", class: "lh-btn lh-utama", id: "lh-kirim" }, t("lihat.req.kirim"))));
}
function dialogBatas() {
  const mnt = permintaanMenunggu();
  return h("div", { class: "dlg", role: "alertdialog", "aria-labelledby": "lh-modal-jd" }, h("h2", { id: "lh-modal-jd" }, t("lihat.lim.judul")),
    h("p", "lh-sub", t("lihat.lim.isi", { dari: fmtIso(S.f.d1, bahasa()), mulai: fmtIso(S.data.batasMulai, bahasa()) }), mnt ? " " + t("lihat.lim.menunggu") : ""),
    aksi(tombol("limx", "lh-btn", t("lihat.lim.pakai")), mnt ? null : tombol("limok", "lh-btn lh-utama", t("lihat.f.tgl.ajukan"))));
}
function dialogZip() {
  const Z = S.zs.map(kontainerById).filter(Boolean), besar = Z.length > MAKS_ZIP, sibuk = !!S.zipJalan;
  return h("div", { class: "dlg", role: "dialog", "aria-labelledby": "lh-modal-jd" }, h("h2", { id: "lh-modal-jd" }, t("lihat.zip.judul")),
    h("p", "lh-sub", t("lihat.zip.info", { n: Z.length })),
    h("label", "ckl", h("input", { type: "checkbox", "data-a": "xs", checked: S.xs }), t("lihat.zip.ringkasan")),
    besar ? h("p", { class: "lh-er", role: "alert" }, t("lihat.zip.maks", { n: MAKS_ZIP })) : null,
    h("p", { class: S.zipGalat ? "lh-er" : "lh-sub", id: "lh-zip-status", role: "status" }, S.zipStatus || ""),
    aksi(tombol("dlgx", "lh-btn", t("lihat.kom.batal")), tombol("zipok", { class: "lh-btn lh-utama", disabled: besar || sibuk || !Z.length }, t(sibuk ? "lihat.unduh.proses" : "lihat.zip.unduh"))));
}
function dialogExcel() {
  const kolom = (p) => kolomPreset(p).length, nama = { ringkas: "lihat.xl.p.ringkas", standar: "lihat.xl.p.standar", lengkap: "lihat.xl.p.lengkap" };
  return h("div", { class: "dlg", role: "dialog", "aria-labelledby": "lh-modal-jd" }, h("h2", { id: "lh-modal-jd" }, t("lihat.xl.judul")),
    h("p", "lh-sub", t("lihat.xl.info")),
    h("div", { class: "chips", role: "group", "aria-label": t("lihat.xl.kolom") }, Object.keys(PRESET).map((p) => tombol("xlp", { class: "chip s", "data-v": p, "aria-pressed": String(S.xp === p) }, t(nama[p]) + " · " + kolom(p)))),
    h("p", "lh-sub", t("lihat.xl.kunci") + " " + t("lihat.xl.warna")),
    aksi(tombol("dlgx", "lh-btn", t("lihat.kom.batal")), tombol("xlok", "lh-btn lh-utama", t("lihat.xl.unduh"))));
}
export const DIALOG = { kor: formKoreksi, req: formMinta, lim: dialogBatas, zip: dialogZip, xl: dialogExcel };
export const isiModal = (dlg) => { dlg.replaceChildren(DIALOG[S.dlg]()); };
