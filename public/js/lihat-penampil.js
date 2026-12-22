// Rincian kontainer (panel kanan di desktop, layar penuh di HP) dengan foto dan dokumen yang bisa dilihat langsung di halaman, plus penampil foto/dokumen.
import { t, bahasa } from "./bahasa.js";
import { h, ikon, tombol, kosongkan } from "./lihat-dom.js";
import { S, kontainerById } from "./lihat-keadaan.js";
import { fmtIso, bisaDipratinjau } from "./lihat-logika.js";
import { pill, ukTipe, labelArah } from "./lihat-daftar.js";
import { rincianDari, gambarSiap, tarikGambar, adaGambarGagal } from "./lihat-berkas.js";

const SISI_STANDAR = 6;
export const labelSisi = (f) => (t("lihat.sisi." + f.sisi) !== "lihat.sisi." + f.sisi ? t("lihat.sisi." + f.sisi) : f.sisi) + (f.urut > 1 ? " " + f.urut : "");
const fotoArah = (r, dir) => r.foto.filter((f) => f.arah === dir);

// Kotak gambar: blob bila siap, tempat kosong dengan label bila gagal/memuat. data-pv dipakai perbaruiGambar.
function kotakGambar(id, berkas, label, kelas) {
  const w = h("span", { class: "pv " + (kelas || ""), "data-pv": berkas.path, "data-id": id, "data-label": label });
  isiKotak(w, id, berkas.path, label);
  return w;
}
function isiKotak(w, id, path, label) {
  const u = gambarSiap(id, path);
  kosongkan(w);
  if (u) w.append(h("img", { src: u, alt: label, loading: "lazy", decoding: "async" }));
  else {
    w.append(ikon("cam"), h("span", "pv-l", u === false ? label : t("lihat.memuat.kecil")));
    // Tombol hanya di pratinjau besar (kotak kecil ada di dalam tombol lain); untuk deret foto ada baris "Coba lagi" di tab Foto.
    if (u === false && w.classList.contains("besar")) w.append(tombol("ulangg", { class: "bt s", "data-v": path }, t("lihat.coba")));
    if (u === null) tarikGambar(id, path);
  }
}
export function perbaruiGambar(id, path) {
  document.querySelectorAll("[data-pv]").forEach((w) => { if (w.dataset.pv === path && w.dataset.id === id) isiKotak(w, id, path, w.dataset.label || ""); });
}

function ringkasan(k, bhs) {
  const baris = (a, b) => [h("dt", "", t(a)), h("dd", "", b || "—")];
  return [
    h("div", "pn", h("h4", "", t("lihat.det.perjalanan")), h("div", "tl",
      h("div", "", h("i"), h("span", "", h("b", "", t("lihat.det.masuk")), h("br"), h("span", "sub", fmtIso(k.masuk, bhs)))),
      h("div", k.kelompok === "keluar" ? "" : "no", h("i"), h("span", "", h("b", "", t(k.kelompok === "keluar" ? "lihat.det.keluar" : "lihat.det.belum")), h("br"),
        h("span", "sub", k.kelompok === "keluar" ? fmtIso(k.keluar, bhs) + " · " + t("lihat.det.lama", { n: k.hari }) : t("lihat.det.sudah", { n: k.hari })))))),
    k.kondisi ? h("div", "pn kond-pn", h("h4", "", ikon("al"), t("lihat.det.kondisi")),
      h("dl", "", k.temuan ? baris("lihat.det.temuan", k.temuan) : [], k.ir ? [h("dt", "", t("lihat.det.ir")), h("dd", "", h("b", "", k.ir))] : []),
      h("p", "sub lh-petunjuk", t("lihat.det.kondisi.info"))) : null,
    h("div", "pn", h("dl", "", baris("lihat.det.ukuran", ukTipe(k)), baris("lihat.det.isi", k.isi && ["FCL", "MTY"].includes(k.isi) ? t("lihat.isi." + k.isi) : k.isi), baris("lihat.det.arah", labelArah(k.arah)),
      baris("lihat.f.pemilik", k.pemilik), baris("lihat.f.barang", k.barang), baris("lihat.f.seal", k.seal), baris("lihat.f.do", k.doNo), baris("lihat.f.bl", k.bl))),
    h("div", "act", tombol("zip", "bt p", ikon("dl"), t("lihat.det.zip")), tombol("kor", "bt", t("lihat.det.koreksi"))),
  ];
}
function tabFoto(k, r) {
  const dir = S.dir, n = dir === "masuk" ? k.nFotoMasuk : k.nFotoKeluar, L = fotoArah(r, dir);
  const seg = h("div", { class: "seg s", role: "group" }, ["masuk", "keluar"].map((d) => tombol("dir", { "data-v": d, "aria-pressed": String(dir === d) }, t("lihat.det.foto." + d, { n: d === "masuk" ? k.nFotoMasuk : k.nFotoKeluar }))));
  if (r.status === "memuat") return [seg, h("div", "emp pn", t("lihat.berkas.memuat"))];
  if (r.status === "gagal") return [seg, h("div", "emp pn", t("lihat.berkas.gagal"), h("br"), h("br"), tombol("ulang", "bt s", t("lihat.coba")))];
  if (!L.length) return [seg, h("div", "emp pn", t(dir === "keluar" && k.kelompok !== "keluar" ? "lihat.det.foto.belumkeluar" : "lihat.det.foto.kosong"))];
  return [seg,
    h("div", "act", tombol("dlfoto", "bt s", ikon("dl"), t("lihat.det.foto.semua", { arah: t("lihat.det.arah." + dir), n: L.length })), h("span", "info", t("lihat.det.foto.zoom"))),
    adaGambarGagal(k.id) ? h("div", "act", h("span", "info", t("lihat.gambar.gagal")), tombol("ulangg", "bt s", t("lihat.coba"))) : null,
    h("div", "ph", L.map((f, i) => h("div", "pt", tombol("vw", { "data-v": String(i), "aria-label": t("lihat.det.perbesar", { sisi: labelSisi(f) }) }, kotakGambar(k.id, f, labelSisi(f))),
      h("div", "pl", h("span", "", labelSisi(f)), tombol("dl", { class: "mini", "data-v": f.path, "aria-label": t("lihat.det.unduh", { nama: labelSisi(f) }) }, ikon("dl")))))),
    dir === "masuk" && L.length < SISI_STANDAR ? h("p", "info", t("lihat.det.foto.kurang")) : null];
}
const jenisDok = (d) => (/pdf/i.test(d.tipe) || /\.pdf$/i.test(d.path) ? "PDF" : bisaDipratinjau(d.tipe, d.path) ? t("lihat.dok.gambar") : t("lihat.dok.berkas"));
function tabDokumen(k, r) {
  if (r.status === "memuat") return [h("div", "emp pn", t("lihat.berkas.memuat"))];
  if (r.status === "gagal") return [h("div", "emp pn", t("lihat.berkas.gagal"), h("br"), h("br"), tombol("ulang", "bt s", t("lihat.coba")))];
  if (!r.dokumen.length) return [h("div", "emp pn", t("lihat.berkas.kosong"))];
  return r.dokumen.map((d, i) => h("div", "dk", ikon("doc"), h("span", "tx", h("b", "el", d.judul || t("lihat.dok.tanpa")), h("span", "sub", jenisDok(d))),
    tombol("dk", { class: "bt s", "data-v": String(i) }, t("lihat.det.lihat")), tombol("dl", { class: "bt s", "data-v": d.path, "aria-label": t("lihat.det.unduh", { nama: d.judul || t("lihat.dok.tanpa") }) }, ikon("dl"))));
}

// Isi dialog detail; dipanggil ulang saat tab, arah, bahasa, atau rincian berubah (gulir dipertahankan).
export function isiDetail(dlg) {
  const k = kontainerById(S.sel);
  if (!k) return;
  const bhs = bahasa(), r = S.tab === "info" ? null : rincianDari(k.id), lama = dlg.querySelector(".db"), y = lama ? lama.scrollTop : 0;
  const tab = (id, label) => h("button", { type: "button", role: "tab", "data-a": "tab", "data-v": id, "aria-selected": String(S.tab === id) }, label);
  const isi = S.tab === "info" ? ringkasan(k, bhs) : S.tab === "foto" ? tabFoto(k, r) : tabDokumen(k, r);
  dlg.setAttribute("aria-label", t("lihat.det.aria", { nomor: k.nomor }));
  dlg.replaceChildren(h("div", "dtl",
    h("div", "dh", h("b", "el", k.nomor), pill(k), h("span", "isi-sisa"), tombol("close", { class: "x", "aria-label": t("lihat.tutup") }, ikon("x"))),
    h("div", { class: "tabs", role: "tablist" }, tab("info", t("lihat.det.tab.info")), tab("foto", t("lihat.det.tab.foto", { n: k.nFoto })), tab("dok", t("lihat.det.tab.dok", { n: k.nDokumen }))),
    h("div", "db", isi)));
  const baru = dlg.querySelector(".db"); if (baru) baru.scrollTop = y;
}

// ---------- penampil ----------
export function isiPenampil(dlg) {
  const k = kontainerById(S.sel);
  if (!k) return;
  const r = rincianDari(k.id);
  if (S.vw != null) {
    const L = fotoArah(r, S.dir), f = L[S.vw];
    if (!f) return;
    const label = labelSisi(f);
    dlg.setAttribute("aria-label", t("lihat.pv.aria", { nomor: k.nomor }));
    dlg.replaceChildren(h("div", "vw",
      h("div", "vt", tombol("vwx", { class: "x", "aria-label": t("lihat.pv.tutup") }, ikon("x")), h("span", "", `${label} · ${t("lihat.det.arah." + S.dir)} · ${S.vw + 1}/${L.length}`),
        tombol("zoom", { class: "bt s", "aria-pressed": String(S.zoom) }, ikon("zm"), t(S.zoom ? "lihat.pv.normal" : "lihat.pv.besar"))),
      h("div", { class: "vb" + (S.zoom ? " z" : ""), tabindex: "0" }, kotakGambar(k.id, f, label, "besar")),
      h("div", "vf", tombol("vp", { class: "bt", disabled: S.vw === 0 }, ikon("pr"), t("lihat.pv.sebelumnya")), tombol("vn", { class: "bt", disabled: S.vw >= L.length - 1 }, t("lihat.pv.berikutnya"), ikon("nx")), tombol("dl", { class: "bt", "data-v": f.path }, ikon("dl"), t("lihat.berkas.unduh")))));
    return;
  }
  const d = r.dokumen[S.dk];
  if (!d) return;
  const judul = d.judul || t("lihat.dok.tanpa"), bisa = bisaDipratinjau(d.tipe, d.path);
  dlg.setAttribute("aria-label", judul);
  dlg.replaceChildren(h("div", "vw",
    h("div", "vt", tombol("dkx", { class: "x", "aria-label": t("lihat.pv.tutup") }, ikon("x")), h("span", "", judul), tombol("dl", { class: "bt s", "data-v": d.path }, ikon("dl"), t("lihat.berkas.unduh"))),
    h("div", "vb", bisa ? kotakGambar(k.id, d, judul, "besar") : h("div", "sh", ikon("doc"), h("b", "", judul), h("span", "sub", t("lihat.pv.tanpa")), tombol("dl", { class: "bt p", "data-v": d.path }, ikon("dl"), t("lihat.berkas.unduh"))))));
}
// Geser dengan pointer saat diperbesar (di layar sentuh gulir bawaan sudah cukup).
export function pasangGeser(dlg) {
  let a = null;
  dlg.addEventListener("pointerdown", (e) => { const vb = e.target.closest(".vb.z"); if (!vb || e.pointerType === "touch") return; a = { vb, x: e.clientX, y: e.clientY, sl: vb.scrollLeft, st: vb.scrollTop }; vb.setPointerCapture(e.pointerId); vb.classList.add("geser"); });
  dlg.addEventListener("pointermove", (e) => { if (!a) return; a.vb.scrollLeft = a.sl - (e.clientX - a.x); a.vb.scrollTop = a.st - (e.clientY - a.y); });
  const stop = () => { if (a) a.vb.classList.remove("geser"); a = null; };
  dlg.addEventListener("pointerup", stop); dlg.addEventListener("pointercancel", stop);
}
