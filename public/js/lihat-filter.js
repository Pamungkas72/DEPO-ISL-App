// Filter daftar: lembar bawah di HP, laci kanan di desktop. Perubahan langsung berlaku di daftar di belakangnya.
import { t } from "./bahasa.js";
import { h, ikon, tombol } from "./lihat-dom.js";
import { S, semua, tersaring, sempit, permintaanMenunggu } from "./lihat-keadaan.js";
import { jumlahFilter, terlaluAwal, daftarImportir, awalSetahun } from "./lihat-logika.js";

const seg = (kunci, opsi) => h("span", { class: "seg s full", role: "group" }, opsi.map(([v, label]) => tombol("fs", { "data-k": kunci, "data-v": v, "aria-pressed": String(S.f[kunci] === v) }, label)));
const bagian = (judul, ...isi) => h("section", "fsc", h("h5", "", judul), ...isi);

const cocok = (nama) => nama.toLowerCase().includes(S.iq.toLowerCase().trim());
// Mengetik hanya menyembunyikan baris (tanpa gambar ulang) supaya fokus dan posisi gulir tetap.
export function cariImportir(el) {
  S.iq = el.value;
  const d = el.closest(".fsc"); let n = 0;
  for (const b of d.querySelectorAll(".ils button[data-v]")) if (b.dataset.v) { b.hidden = !cocok(b.dataset.v); if (!b.hidden) n++; }
  d.querySelector(".ils p").hidden = n > 0;
}
function daftarPilihImportir(imp) {
  const baris = (v, label) => tombol("fs", { "data-k": "im", "data-v": v, "aria-pressed": String(S.f.im === v), hidden: !!v && !cocok(v) }, h("span", "el", label));
  return bagian(t("lihat.f.importir"),
    h("label", "asr", ikon("se"), h("input", { type: "search", id: "lh-iq", value: S.iq, placeholder: t("lihat.f.importir.cari"), "aria-label": t("lihat.f.importir.cari"), autocomplete: "off", maxlength: "60" })),
    h("div", { class: "ils", role: "group", "aria-label": t("lihat.f.importir") }, baris("", t("lihat.f.importir.semua")), imp.map((x) => baris(x, x)),
      h("p", { class: "sub", hidden: imp.some(cocok) }, t("lihat.f.importir.kosong"))));
}
export function isiFilter(dlg) {
  const gulir = [".fb", ".ils"].map((k) => dlg.querySelector(k)?.scrollTop || 0);
  const nar = sempit(), batas = S.data.batasHari, d = semua(), nd = d.filter((k) => k.kelompok === "depo").length, nf = jumlahFilter(S.f, nar);
  const cn = { all: d.length, depo: nd, keluar: d.length - nd };
  const lama = [["", t("lihat.f.semua"), t("lihat.lama.semua")], ["a", t("lihat.lama.a"), t("lihat.lama.a.ket")], ["b", t("lihat.lama.b", { n: batas }), t("lihat.lama.b.ket")], ["c", t("lihat.lama.c", { n: batas }), t("lihat.lama.c.ket")]];
  const awal = S.data.batasMulai, panjang = terlaluAwal(S.f.d1, awal, S.data.rentang);
  const peringatan = panjang ? h("div", "wn", t("lihat.f.tgl.lebih"), permintaanMenunggu() ? h("span", "sub", t("lihat.f.tgl.menunggu")) : tombol("reqd", "bt s", t("lihat.f.tgl.ajukan"))) : null;
  const imp = daftarImportir(d);
  dlg.setAttribute("aria-label", t("lihat.f.judul"));
  dlg.replaceChildren(h("div", "fsh",
    h("div", "hd"),
    h("div", "fh", h("b", "", t("lihat.f.judul")), nf ? h("span", "pill o", t("lihat.f.aktif", { n: nf })) : null, tombol("fx", { class: "x", "aria-label": t("lihat.f.tutup") }, ikon("x"))),
    h("div", "fb",
      nar ? bagian(t("lihat.f.status"), seg("st", [["all", t("lihat.f.semua") + " " + cn.all], ["depo", t("lihat.depo") + " " + cn.depo], ["keluar", t("lihat.keluar") + " " + cn.keluar]])) : null,
      imp.length > 1 || S.f.im ? daftarPilihImportir(imp) : null,
      h("div", "f2", bagian(t("lihat.f.arah"), seg("ar", [["", t("lihat.f.semua")], ["imp", t("lihat.arah.imp")], ["exp", t("lihat.arah.exp")]])), bagian(t("lihat.f.ukuran"), seg("uk", [["", t("lihat.f.semua")], ["20", "20'"], ["40", "40'"]]))),
      bagian(t("lihat.f.lama"), h("div", "tiles", lama.map(([v, a, b]) => tombol("fs", { class: "tile" + (v === "c" ? " wr" : ""), "data-k": "lm", "data-v": v, "aria-pressed": String(S.f.lm === v) }, h("b", "", a), h("span", "", b))))),
      bagian(t("lihat.f.tgl"),
        h("div", "chips", [["7", "lihat.f.tgl.7"], ["30", "lihat.f.tgl.30"], ["m", "lihat.f.tgl.m"], ["90", "lihat.f.tgl.90"]].map(([v, k]) => tombol("dq", { class: "chip s", "data-v": v }, t(k)))),
        h("div", "dr", h("label", "", t("lihat.f.dari"), h("input", { type: "date", "data-d": "d1", min: awalSetahun(), value: S.f.d1 })), h("label", "", t("lihat.f.sampai"), h("input", { type: "date", "data-d": "d2", value: S.f.d2 }))), peringatan)),
    h("div", "ff", tombol("reset", "bt", t("lihat.f.hapus")), tombol("fx", "bt p", t("lihat.f.lihat", { n: tersaring().length })))));
  [".fb", ".ils"].forEach((k, i) => { const e = dlg.querySelector(k); if (e) e.scrollTop = gulir[i]; });
}
