// Daftar kontainer halaman tautan customer: kartu di HP, tabel di desktop, bilah pilihan, hitungan dan tombol Berikutnya.
import { t, bahasa } from "./bahasa.js";
import { h, ikon, tombol } from "./lihat-dom.js";
import { S, semua, tersaring, sempit } from "./lihat-keadaan.js";
import { fmtIso, lewatBatas, statusTampil, UKURAN_HALAMAN } from "./lihat-logika.js";

export const labelArah = (a) => (["imp", "exp", "dom"].includes(a) ? t("lihat.arah." + a) : a);
export const ukTipe = (k) => [k.ukuran ? k.ukuran + "'" : "", k.tipe].filter(Boolean).join(" ");

export function pill(k) {
  const s = statusTampil(k.status);
  if (k.kelompok === "keluar") return h("span", "pill b", t("lihat.status.out"));
  if (lewatBatas(k, S.data.batasHari)) return h("span", "pill w", ikon("al"), t("lihat.lewat.pill"));
  return h("span", "pill " + (s === "plan" ? "m" : "o"), t("lihat.status." + s));
}
const dipilih = (id) => S.pk.includes(id);
const kotak = (k) => tombol("pk", { class: "pk", "data-v": k.id, "aria-pressed": String(dipilih(k.id)), "aria-label": t("lihat.pilih.satu", { nomor: k.nomor }) }, dipilih(k.id) ? ikon("ok") : null);

function kartu(k, i) {
  const bhs = bahasa(), mode = S.sm;
  const r3 = h("span", "r3", h("span", "", t("lihat.f.masuk") + " " + fmtIso(k.masuk, bhs)), h("span", "", t("lihat.hari", { n: k.hari })),
    h("span", "", ikon("cam"), String(k.nFoto)), h("span", "", ikon("doc"), String(k.nDokumen)), k.kondisi ? h("span", "kond", ikon("al")) : null);
  const sw = !mode && S.sw && S.sw.id === k.id ? S.sw.s : null;
  const aksi = (a, ik, kunci) => tombol(a, { "data-v": k.id }, ikon(ik), t(kunci));
  return h("div", "cdw", mode ? kotak(k) : null, h("div", "swp",
    sw === "kanan" ? h("div", "swa l", aksi("swzip", "dl", "lihat.geser.zip")) : null,
    sw === "kiri" ? h("div", "swa r", aksi("ofoto", "cam", "lihat.geser.foto"), aksi("swkor", "doc", "lihat.geser.kor")) : null,
    h("button", { type: "button", class: "cd" + (mode && dipilih(k.id) ? " pilih" : "") + (sw ? " geser-" + sw : ""), "data-a": mode ? "pk" : "open", "data-v": k.id, "data-kartu": k.id },
      h("span", "r1", h("span", "", mode ? null : h("span", "nr", i + 1 + ". "), h("b", "", k.nomor)), pill(k)),
      h("span", "r2 el", [ukTipe(k), labelArah(k.arah), k.pemilik, k.barang].filter(Boolean).join(" · ")), r3)));
}
function baris(k, i) {
  const bhs = bahasa();
  const berkas = (aksi, ik, n, kunci) => tombol(aksi, { class: "lk2", "data-v": k.id, "aria-label": t(kunci, { nomor: k.nomor }) }, ikon(ik), String(n));
  return h("tr", { class: "k", "data-a": "open", "data-v": k.id },
    h("td", "", S.pk.length ? kotak(k) : h("span", "no", h("span", "nr", String(i + 1)), kotak(k))), h("td", "m", k.nomor), h("td", "ell", k.pemilik || "—"), h("td", "", ukTipe(k)), h("td", "", labelArah(k.arah)), h("td", "ell", k.barang || "—"),
    h("td", "", fmtIso(k.masuk, bhs)), h("td", "", fmtIso(k.keluar, bhs)), h("td", "", t("lihat.hari", { n: k.hari })), h("td", "", pill(k)),
    h("td", "", berkas("ofoto", "cam", k.nFoto, "lihat.foto.aria"), berkas("odok", "doc", k.nDokumen, "lihat.dok.aria")));
}
function tabel(L, V) {
  const semuaDipilih = L.length > 0 && L.every((k) => dipilih(k.id));
  const head = ["lihat.f.nomor", "lihat.f.pemilik", "lihat.f.ukuran", "lihat.f.arah", "lihat.f.barang", "lihat.f.masuk", "lihat.f.keluar", "lihat.f.lama2", "lihat.f.status", "lihat.f.berkas"];
  return h("div", "tbw", h("table", "", h("thead", "", h("tr", "",
    h("th", "", tombol("pkall", { class: "pk", "aria-pressed": String(semuaDipilih), "aria-label": t("lihat.pilih.semua") }, semuaDipilih ? ikon("ok") : null)), head.map((k) => h("th", "", t(k))))), h("tbody", "", V.map(baris))));
}
export function bilahPilih() {
  const n = S.pk.length;
  const L = S.sm ? tersaring() : [], al = L.length > 0 && L.every((k) => dipilih(k.id));
  return h("div", "selbar", h("b", "", t("lihat.pilih.n", { n })),
    S.sm ? tombol("pkall", "bt s", al ? t("lihat.pilih.kosongkan") : t("lihat.pilih.semuaN", { n: L.length })) : null,
    tombol("zip2", { class: "bt p s", disabled: !n }, ikon("dl"), t("lihat.zip.tombol", { n })), tombol("pkx", "bt s", t("lihat.pilih.batal")));
}

export function isiDaftar() {
  const L = tersaring(), V = L.slice(0, S.lim), total = semua().length, sisa = L.length - V.length;
  const keluar = [];
  if (S.sm || S.pk.length) keluar.push(bilahPilih());
  if (L.length) keluar.push(sempit() ? h("div", "cds", V.map(kartu)) : tabel(L, V));
  else keluar.push(h("div", "emp pn", h("b", "", t(total ? "lihat.kosong.cari" : "lihat.kosong.semua")), h("br"), total ? t("lihat.kosong.ubah") : "", total ? [h("br"), h("br"), tombol("reset", "bt s", t("lihat.reset"))] : null));
  keluar.push(h("div", "lf", h("span", { class: "info", id: "lh-hitung", role: "status", "aria-live": "polite" }, t("lihat.hitung", { n: L.length, total })),
    sisa > 0 ? tombol("more", { class: "bt", "aria-label": t("lihat.lagi.aria", { n: Math.min(UKURAN_HALAMAN, sisa) }) }, t("lihat.lagi"), ikon("dn")) : null));
  return keluar;
}
export const hitungTeks = () => t("lihat.hitung", { n: tersaring().length, total: semua().length });
