// Filter daftar: lembar bawah di HP, laci kanan di desktop. Perubahan langsung berlaku di daftar di belakangnya.
import { t } from "./bahasa.js";
import { h, ikon, tombol } from "./lihat-dom.js";
import { S, semua, tersaring, sempit, permintaanMenunggu } from "./lihat-keadaan.js";
import { jumlahFilter, terlaluAwal, daftarImportir } from "./lihat-logika.js";

const seg = (kunci, opsi) => h("span", { class: "seg s full", role: "group" }, opsi.map(([v, label]) => tombol("fs", { "data-k": kunci, "data-v": v, "aria-pressed": String(S.f[kunci] === v) }, label)));
const bagian = (judul, ...isi) => h("section", "fsc", h("h5", "", judul), ...isi);

export function isiFilter(dlg) {
  const nar = sempit(), batas = S.data.batasHari, d = semua(), nd = d.filter((k) => k.kelompok === "depo").length, nf = jumlahFilter(S.f, nar);
  const cn = { all: d.length, depo: nd, keluar: d.length - nd };
  const lama = [["", t("lihat.f.semua"), t("lihat.lama.semua")], ["a", t("lihat.lama.a"), t("lihat.lama.a.ket")], ["b", t("lihat.lama.b", { n: batas }), t("lihat.lama.b.ket")], ["c", t("lihat.lama.c", { n: batas }), t("lihat.lama.c.ket")]];
  const awal = S.data.batasMulai, panjang = terlaluAwal(S.f.d1, awal);
  const peringatan = panjang ? h("div", "wn", t("lihat.f.tgl.lebih"), permintaanMenunggu() ? h("span", "sub", t("lihat.f.tgl.menunggu")) : tombol("reqd", "bt s", t("lihat.f.tgl.ajukan"))) : null;
  const imp = daftarImportir(d);
  dlg.setAttribute("aria-label", t("lihat.f.judul"));
  dlg.replaceChildren(h("div", "fsh",
    h("div", "hd"),
    h("div", "fh", h("b", "", t("lihat.f.judul")), nf ? h("span", "pill o", t("lihat.f.aktif", { n: nf })) : null, tombol("fx", { class: "x", "aria-label": t("lihat.f.tutup") }, ikon("x"))),
    h("div", "fb",
      nar ? bagian(t("lihat.f.status"), seg("st", [["all", t("lihat.f.semua") + " " + cn.all], ["depo", t("lihat.depo") + " " + cn.depo], ["keluar", t("lihat.keluar") + " " + cn.keluar]])) : null,
      imp.length > 1 || S.f.im ? bagian(t("lihat.f.importir"), h("select", { class: "pil", "data-d": "im", "aria-label": t("lihat.f.importir") }, h("option", { value: "" }, t("lihat.f.semua")), imp.map((x) => h("option", { value: x, selected: S.f.im === x }, x)))) : null,
      h("div", "f2", bagian(t("lihat.f.arah"), seg("ar", [["", t("lihat.f.semua")], ["imp", t("lihat.arah.imp")], ["exp", t("lihat.arah.exp")]])), bagian(t("lihat.f.ukuran"), seg("uk", [["", t("lihat.f.semua")], ["20", "20'"], ["40", "40'"]]))),
      bagian(t("lihat.f.lama"), h("div", "tiles", lama.map(([v, a, b]) => tombol("fs", { class: "tile" + (v === "c" ? " wr" : ""), "data-k": "lm", "data-v": v, "aria-pressed": String(S.f.lm === v) }, h("b", "", a), h("span", "", b))))),
      bagian(t("lihat.f.tgl"),
        h("div", "chips", [["7", "lihat.f.tgl.7"], ["30", "lihat.f.tgl.30"], ["m", "lihat.f.tgl.m"], ["90", "lihat.f.tgl.90"]].map(([v, k]) => tombol("dq", { class: "chip s", "data-v": v }, t(k)))),
        h("div", "dr", h("label", "", t("lihat.f.dari"), h("input", { type: "date", "data-d": "d1", value: S.f.d1 })), h("label", "", t("lihat.f.sampai"), h("input", { type: "date", "data-d": "d2", value: S.f.d2 }))), peringatan)),
    h("div", "ff", tombol("reset", "bt", t("lihat.f.hapus")), tombol("fx", "bt p", t("lihat.f.lihat", { n: tersaring().length })))));
}
