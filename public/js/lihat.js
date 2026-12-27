// Halaman tautan customer (tanpa login): token dari fragmen URL, dibuang dari bilah alamat segera setelah dibaca.
import { KAMUS } from "./kamus.js";
import { KAMUS_LIHAT } from "./kamus-lihat.js";
import { t, bahasa, terapkan, pasangSakelar } from "./bahasa.js";
import {
  ambilToken, fmtTgl, sisaHari, hitungKpi, teksBerjalan, filterKosong, jenisGalat, validasiKomentar, terlaluAwal, rentangAwalMinta, rentangSah, fmtIso, tanggalCepat, samaPeriode,
  UKURAN_HALAMAN, bolehZip, jumlahFilter, binGrafik,
} from "./lihat-logika.js";
import { bacaTautan, kirimKomentar, mintaData } from "./lihat-api.js";
import { pasangKode, tampilKode } from "./lihat-kode.js";
import { h, ikon, tombol, tampil, kosongkan, simpanIsian } from "./lihat-dom.js";
import { S, hook, MQ, sempit, semua, tersaring, kontainerById, diperluas } from "./lihat-keadaan.js";
import { isiDaftar } from "./lihat-daftar.js";
import { blokGrafik, opsiBin } from "./lihat-grafik.js";
import { isiFilter, cariImportir } from "./lihat-filter.js";
import { isiDetail, isiPenampil, pasangGeser, perbaruiGambar } from "./lihat-penampil.js";
import { isiModal } from "./lihat-dialog.js";
import { rincianDari, lepasBlob, unduhSatu, ulangGambar } from "./lihat-berkas.js";
import { unduhExcel, unduhPdf, unduhZip, unduhFotoArah } from "./lihat-ekspor.js";

// Gabungkan kamus halaman ini (idempotent; aman bila kamus.js sudah menggabungkannya).
Object.assign(KAMUS.id, KAMUS_LIHAT.id); Object.assign(KAMUS.en, KAMUS_LIHAT.en);

const KT = "lihat-token"; // sessionStorage: hanya agar muat ulang halaman tidak memutus akses; hilang saat tab ditutup
let token = ambilToken(location.hash);
if (location.hash) history.replaceState(null, "", location.pathname); // tidak masuk riwayat, referer, atau log
try { if (token) sessionStorage.setItem(KT, token); else token = ambilToken(sessionStorage.getItem(KT)); } catch (e) { /* abaikan */ }
S.token = token;

const $ = (id) => document.getElementById(id);
const gerakKurang = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

function toast(teks, ms = 4000) {
  const e = $("lh-toast"); e.textContent = teks; e.classList.add("is-ada");
  clearTimeout(toast.w); toast.w = setTimeout(() => e.classList.remove("is-ada"), ms);
}
const pesanGalat = (e, umum) => { const j = jenisGalat(e); return t(["terlalu", "jaringan", "saklar", "verifikasi"].includes(j) ? "lihat.galat." + j : umum); };

// ---------- bagian halaman ----------
function gambarKepala() {
  const d = S.data, b = bahasa(), n = d.kedaluwarsa ? sisaHari(d.kedaluwarsa) : null;
  $("lh-nama").textContent = d.customer;
  const ket = $("lh-ket"); kosongkan(ket);
  if (d.kedaluwarsa) ket.append(h("span", "dka", t("lihat.ket.depo") + " "), t("lihat.ket.berlaku", { tgl: fmtTgl(d.kedaluwarsa, b) }), h("span", "dka", " " + t(n ? "lihat.ket.sisa" : "lihat.ket.hariini", { n }) + "."));
  const kpa = $("lh-kpa");
  kpa.setAttribute("aria-expanded", String(S.kp)); kpa.setAttribute("aria-label", t(S.kp ? "lihat.kpa.tutup" : "lihat.kpa.buka")); kpa.title = kpa.getAttribute("aria-label");
  const tk = $("lh-tkr"), sig = [bahasa(), sempit(), d.customer, d.kedaluwarsa, semua().length].join("|");
  if (tk.dataset.sig !== sig) { tk.dataset.sig = sig; kosongkan(tk); } else return; // animasi tidak diulang saat klik biasa
  if (!sempit()) {
    const spans = () => teksBerjalan({ customer: d.customer, kpi: hitungKpi(semua(), d.batasHari), batas: d.batasHari, tigaBulan: !diperluas() }).map((x) => h("span", "", t(x.k, x.p)));
    tk.append(h("div", { class: "tkr", role: "marquee", "aria-label": t("lihat.tk.aria"), tabindex: "0" }, h("div", "tk", h("div", "", spans()), h("div", { "aria-hidden": "true" }, spans()))));
  }
}
function gambarBanner() {
  const p = S.data.permintaan, e = kosongkan($("lh-note"));
  if (S.data.terpotong) e.append(h("div", "note", h("span", "", t("lihat.terpotong", { n: S.data.kontainer.length }))));
  const sejak = () => fmtTgl(Date.parse(S.data.batasMulai + "T00:00:00Z"), bahasa());
  const minta = () => tombol("req", "bt s", t("lihat.f.tgl.ajukan"));
  if (!p) { if (S.data.rentang) e.append(h("div", "note", h("span", "", t("lihat.note.buka", { tgl: sejak() })), minta())); return; }
  const lb = fmtIso(p.dari, bahasa()) + " – " + fmtIso(p.sampai, bahasa());
  if (p.status === "disetujui") e.append(h("div", "note", h("span", "", ikon("ok"), " ", t("lihat.note.ok", { periode: lb, tgl: fmtTgl(S.data.kedaluwarsa, bahasa()) })), minta()));
  else if (p.status === "menunggu") e.append(h("div", "note", h("span", "", t("lihat.note.menunggu", { periode: lb }))));
  else e.append(h("div", "note", h("span", "", (p.alasanTolak ? t("lihat.note.ditolak", { alasan: p.alasanTolak }) + " " : "") + t(S.data.rentang ? "lihat.note.buka" : "lihat.note.tiga", { tgl: sejak() })), minta()));
}
function gambarKpi() {
  const d = S.data, k = hitungKpi(semua(), d.batasHari), box = kosongkan($("lh-kpi")), tampilKpi = !sempit() || S.kp;
  tampil(box, tampilKpi);
  if (!tampilKpi) return;
  const kartu = (lbl, v, kecil, w) => h("div", "kpi" + (w ? " w" : ""), h("span", "", lbl), h("b", "", String(v)), h("small", "", kecil));
  box.append(kartu(t("lihat.depo"), k.depo, t("lihat.kpi.kontainer")), kartu(t("lihat.keluar"), k.keluar30, t("lihat.kpi.30")), kartu(t("lihat.kpi.lewat", { n: d.batasHari }), k.lewat, t("lihat.kpi.impor"), true), kartu(t("lihat.kpi.rata"), k.rata, t("lihat.kpi.hari")));
}
function gambarGrafik() {
  const hp = kosongkan($("lh-grafik-hp")), dsk = kosongkan($("lh-grafik-dsk"));
  if (sempit()) { if (S.kp) hp.append(blokGrafik()); } else dsk.append(blokGrafik());
}
function gambarBar() {
  const d = semua(), nd = d.filter((k) => k.kelompok === "depo").length, cn = { all: d.length, depo: nd, keluar: d.length - nd };
  const qk = kosongkan($("lh-qk"));
  for (const [v, k] of [["all", "lihat.f.semua"], ["depo", "lihat.depo"], ["keluar", "lihat.keluar"]]) qk.append(h("button", { type: "button", "data-a": "st", "data-v": v, "aria-pressed": String(S.f.st === v) }, t(k) + " ", h("small", "", String(cn[v]))));
  const n = jumlahFilter(S.f, sempit()), b = $("lh-fbdg");
  b.textContent = String(n); tampil(b, n > 0);
  const fb = $("lh-fbtn"); fb.setAttribute("aria-label", t("lihat.f.judul")); fb.setAttribute("aria-expanded", String(S.fp));
  const ub = $("lh-ubtn"); ub.setAttribute("aria-label", t("lihat.unduh")); ub.setAttribute("aria-expanded", String(S.menu));
  const mn = kosongkan($("lh-menu"));
  if (S.menu) mn.append(h("div", { class: "mnu", role: "menu" }, tombol("mexcel", { role: "menuitem" }, t("lihat.unduh.excel")), tombol("mpdf", { role: "menuitem" }, t("lihat.unduh.pdf"))));
}
function gambarTag() {
  const e = kosongkan($("lh-tag")), f = S.f, nar = sempit(), b = bahasa();
  const tag = (k, teks) => h("span", "tg", teks, tombol("fclr", { "data-k": k, "aria-label": t("lihat.tag.hapus", { nama: teks }) }, ikon("x")));
  const L2 = { imp: t("lihat.arah.imp"), exp: t("lihat.arah.exp"), a: t("lihat.lama.a"), b: t("lihat.lama.b", { n: S.data.batasHari }), c: t("lihat.lama.c", { n: S.data.batasHari }) };
  const fi = (iso) => (iso ? new Intl.DateTimeFormat(b === "en" ? "en-GB" : "id-ID", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(new Date(iso + "T00:00:00Z")) : "…");
  if (f.d1 || f.d2) e.append(tag("dr", t("lihat.tag.masuk") + " " + fi(f.d1) + " – " + fi(f.d2)));
  if (nar && f.st !== "all") e.append(tag("st", t(f.st === "depo" ? "lihat.depo" : "lihat.keluar")));
  if (f.im) e.append(tag("im", f.im));
  if (f.ar) e.append(tag("ar", L2[f.ar]));
  if (f.uk) e.append(tag("uk", f.uk + "'"));
  if (f.lm) e.append(tag("lm", L2[f.lm]));
  if (f.per) e.append(tag("per", t(f.per.w === "m" ? "lihat.tag.in" : "lihat.tag.out") + " " + f.per.bin.t));
}
function gambarDaftar() {
  gambarTag(); gambarBar();
  const lama = document.querySelector("#lh-daftar .tbw"), y = lama ? lama.scrollTop : 0;
  kosongkan($("lh-daftar")).append(...isiDaftar());
  const baru = document.querySelector("#lh-daftar .tbw"); if (baru) baru.scrollTop = y;
  if (S.go) { S.go = false; if (sempit()) $("lh-daftar").scrollIntoView({ block: "start", behavior: gerakKurang() ? "auto" : "smooth" }); }
}
function sinkronDialog(el, buka, isi) {
  if (buka) { const pulih = el.open ? simpanIsian(el) : null; if (!el.open) el.showModal(); isi(el); if (pulih) pulih(); } else if (el.open) el.close();
}
function gambarOverlay() {
  sinkronDialog($("lh-filter"), S.fp, isiFilter);
  sinkronDialog($("lh-detail"), S.sel != null, isiDetail);
  sinkronDialog($("lh-penampil"), S.sel != null && (S.vw != null || S.dk != null), isiPenampil);
  sinkronDialog($("lh-modal"), !!S.dlg, isiModal);
  document.documentElement.classList.toggle("lh-kunci", !!document.querySelector("dialog[open]"));
}
function gambar() {
  if (!S.data) return;
  const y = window.scrollY;
  gambarKepala(); gambarBanner(); gambarKpi(); gambarGrafik(); gambarDaftar(); gambarOverlay(); gambarTema();
  terapkan();
  if (window.scrollY !== y && !S.go) window.scrollTo(0, y);
}
Object.assign(hook, { gambar, gambarDaftar, gambarOverlay, toast, gambarGambar: (id, path) => perbaruiGambar(id, path) });

// ---------- tema ----------
const gelap = () => { const a = document.documentElement.getAttribute("data-theme"); return a ? a === "dark" : !matchMedia("(prefers-color-scheme: light)").matches; };
function gambarTema() {
  const b = $("lh-tema"), g = gelap(), l = t(g ? "lihat.tema.terang" : "lihat.tema.gelap");
  kosongkan(b).append(ikon(g ? "sun" : "moon")); b.setAttribute("aria-label", l); b.title = l;
}

// ---------- muat ----------
function galat(jenis) {
  tampil($("lh-muat"), false); tampil($("lh-data"), false); tampil($("lh-galat"), true);
  $("lh-galat-teks").textContent = t("lihat.galat." + jenis);
  tampil($("lh-coba"), !["tidakberlaku", "batas-perangkat"].includes(jenis));
  S.jenisGalat = jenis;
}
async function muat() {
  tampil($("lh-galat"), false); tampil($("lh-kode"), false); tampil($("lh-muat"), true);
  if (!token) return galat("tidakberlaku");
  try {
    S.data = await bacaTautan(token);
    tampil($("lh-muat"), false); tampil($("lh-data"), true); gambar();
  } catch (e) {
    const jenis = jenisGalat(e);
    if (jenis !== "perlu-kode") return galat(jenis);
    tampil($("lh-muat"), false); tampilKode(e.details.email);
  }
}

// ---------- aksi ----------
const mintaBaru = () => { S.dlg = "req"; S.rd = rentangAwalMinta(S.f.d1, S.f.d2); };
const buka = (id, tab = "info") => { const k = kontainerById(id); S.sel = id; S.tab = tab; S.dir = !k.nFotoMasuk && k.nFotoKeluar ? "keluar" : "masuk"; S.vw = S.dk = null; S.zoom = false; };
const tutupDetail = () => { if (S.sel != null) lepasBlob(S.sel); S.sel = S.vw = S.dk = null; };
const setFilter = (p) => { Object.assign(S.f, p); S.lim = UKURAN_HALAMAN; };
function pilihPer(g, j, w) {
  const bin = binGrafik(g, j, opsiBin()), per = { g, j, w, bin };
  S.f.per = samaPeriode(S.f.per, per) ? null : per;
  setFilter({ st: "all", lm: "" }); S.go = true;
}
const arah = (n) => { const L = rincianDari(S.sel).foto.filter((f) => f.arah === S.dir); S.vw = Math.max(0, Math.min(L.length - 1, S.vw + n)); S.zoom = false; };
// Pemberitahuan ZIP/Unduh semua: berkas tanpa tautan atau daftar yang dipotong server tidak boleh hilang diam-diam.
const infoSebagian = (r) => (r.hilang || r.terpotong) && toast(t(r.terpotong ? "lihat.zip.terpotong" : "lihat.zip.sebagian", { n: r.n, m: r.hilang }), 9000);
const status = (teks) => { const e = $("lh-zip-status"); if (e) e.textContent = teks; };

const AKSI = {
  open: (v) => buka(v), ofoto: (v) => buka(v, "foto"), odok: (v) => buka(v, "dok"), close: tutupDetail, tab: (v) => { S.tab = v; }, dir: (v) => { S.dir = v; },
  ulang: () => { const r = S.rin.get(S.sel); if (r) S.rin.delete(S.sel); },
  vw: (v) => { S.vw = +v; S.dk = null; S.zoom = false; }, vwx: () => { S.vw = null; }, vp: () => arah(-1), vn: () => arah(1), zoom: () => { S.zoom = !S.zoom; },
  dk: (v) => { S.dk = +v; S.vw = null; }, dkx: () => { S.dk = null; },
  dl: async (v) => { try { await unduhSatu(S.sel, v); toast(t("lihat.unduh.mulai")); } catch (e) { toast(pesanGalat(e, "lihat.unduh.gagal")); } },
  ulangg: (v) => ulangGambar(S.sel, v),
  dlfoto: async () => { const k = kontainerById(S.sel); toast(t("lihat.unduh.proses")); try { const r = await unduhFotoArah(k, S.dir); toast(t("lihat.unduh.mulai")); infoSebagian(r); } catch (e) { toast(pesanGalat(e, "lihat.unduh.gagal")); } },
  zip: () => { S.zs = [S.sel]; S.dlg = "zip"; S.zipStatus = ""; S.zipGalat = false; }, zip2: () => { S.zs = [...S.pk]; S.dlg = "zip"; S.zipStatus = ""; S.zipGalat = false; }, xs: () => { S.xs = !S.xs; },
  zipok: () => jalankanZip(),
  pk: (v) => { S.pk = S.pk.includes(v) ? S.pk.filter((x) => x !== v) : [...S.pk, v]; if (!S.pk.length) S.sm = false; },
  pkall: () => { const L = tersaring(), al = L.every((k) => S.pk.includes(k.id)); S.pk = al ? S.pk.filter((i) => !L.some((k) => k.id === i)) : [...new Set([...S.pk, ...L.map((k) => k.id)])]; },
  pkx: () => { S.pk = []; S.sm = false; },
  bar: (v, e) => pilihPer(e.dataset.g, +e.dataset.j, e.dataset.w),
  kp: () => { S.kp = !S.kp; },
  kor: () => { S.dlg = "kor"; }, req: mintaBaru, reqd: () => { S.fp = false; mintaBaru(); },
  swzip: (v) => { S.zs = [v]; S.dlg = "zip"; S.zipStatus = ""; S.zipGalat = false; }, swkor: (v) => { buka(v); S.dlg = "kor"; },
  limx: () => { S.f.d1 = S.data.batasMulai; S.dlg = null; S.lim = UKURAN_HALAMAN; }, limok: mintaBaru,
  dlgx: () => { if (!S.zipJalan) S.dlg = null; },
  menu: () => { S.menu = !S.menu; S.fp = false; }, mexcel: () => { S.menu = false; S.dlg = "xl"; }, mpdf: () => { S.menu = false; unduhPdf().then(() => toast(t("lihat.pdf.mulai")), () => toast(t("lihat.unduh.gagal"))); },
  xlp: (v) => { S.xp = v; try { localStorage.setItem("lihat-xl", v); } catch (e) { /* abaikan */ } }, xlok: () => jalankanExcel(),
  ch: (v) => { S.ch = v; },
  lm: (v) => { setFilter({ lm: S.f.lm === v ? "" : v, st: "depo" }); S.go = true; },
  st: (v) => setFilter({ st: v }), fs: (v, e) => setFilter({ [e.dataset.k]: v }),
  dq: (v) => setFilter(tanggalCepat(v, S.data.batasMulai)),
  fp: () => { S.fp = !S.fp; S.menu = false; }, fx: () => { S.fp = false; },
  fclr: (v, e) => { const k = e.dataset.k; if (k === "dr") setFilter({ d1: "", d2: "" }); else if (k === "st") setFilter({ st: "all" }); else if (k === "per") setFilter({ per: null }); else setFilter({ [k]: "" }); },
  more: () => { S.lim += UKURAN_HALAMAN; },
  reset: () => { S.f = filterKosong(); S.lim = UKURAN_HALAMAN; $("lh-cari").value = ""; },
  th: () => { window.ISLTema.set(gelap() ? "terang" : "gelap"); },
};
async function jalankanExcel() {
  const b = document.querySelector("#lh-modal [data-a=xlok]"); if (b) { b.disabled = true; b.textContent = t("lihat.unduh.proses"); }
  try { await unduhExcel(); S.dlg = null; toast(t("lihat.unduh.mulai")); } catch (e) { console.error("excel", e); toast(t("lihat.unduh.gagal")); S.dlg = "xl"; }
  gambarOverlay();
}
async function jalankanZip() {
  if (S.zipJalan || !bolehZip(S.zs.length)) return;
  S.zipJalan = true; S.zipGalat = false; S.zipStatus = t("lihat.unduh.proses"); isiModal($("lh-modal"));
  try { const r = await unduhZip(S.zs, { ringkasan: S.xs, progres: (x) => status(x) }); S.dlg = null; toast(t("lihat.zip.ok", { n: r.n })); infoSebagian(r); }
  catch (e) { console.error("zip", e.kode || e.message); S.zipGalat = true; S.zipStatus = t(e.kode === "terlalu_besar" ? "lihat.zip.besar" : e.kode === "kosong" ? "lihat.zip.kosong" : jenisGalat(e) === "terlalu" ? "lihat.galat.terlalu" : "lihat.zip.gagal"); }
  finally { S.zipJalan = false; }
  gambarOverlay();
}

// ---------- peristiwa ----------
let tekanLama = false, timerTekan = 0;
document.addEventListener("click", (ev) => {
  if (tekanLama) { tekanLama = false; ev.preventDefault(); ev.stopPropagation(); return; }
  const a = ev.target.closest("[data-a]");
  if (!ev.target.closest(".mw") && S.menu) { S.menu = false; if (!a) { gambar(); return; } }
  if (!a || a.disabled) return;
  const fn = AKSI[a.dataset.a];
  if (!fn) return;
  ev.stopPropagation();
  S.sw = null;
  fn(a.dataset.v, a);
  gambar();
}, true);
document.addEventListener("keydown", (ev) => {
  const a = ev.target.closest && ev.target.closest(".gr-hit");
  if (a && (ev.key === "Enter" || ev.key === " ")) { ev.preventDefault(); a.dispatchEvent(new MouseEvent("click", { bubbles: true })); return; }
  const pv = $("lh-penampil");
  if (pv.open && S.vw != null && (ev.key === "ArrowRight" || ev.key === "ArrowLeft")) { arah(ev.key === "ArrowRight" ? 1 : -1); gambarOverlay(); }
});
// Gestur kartu (HP): tekan lama 500 ms = mode pilih; geser kanan = Unduh ZIP, geser kiri = Foto dan Koreksi.
let geser = null;
document.addEventListener("pointerdown", (ev) => {
  clearTimeout(timerTekan);
  const c = ev.target.closest(".cd"); geser = c && !S.sm && sempit() ? { x: ev.clientX, y: ev.clientY, id: c.dataset.kartu } : null;
  if (!geser) return;
  timerTekan = setTimeout(() => { const id = geser.id; geser = null; tekanLama = true; S.sw = null; S.sm = true; if (!S.pk.includes(id)) S.pk = [...S.pk, id]; gambarDaftar(); }, 500);
});
document.addEventListener("pointermove", (ev) => { if (geser && Math.hypot(ev.clientX - geser.x, ev.clientY - geser.y) > 10) clearTimeout(timerTekan); });
document.addEventListener("pointerup", (ev) => {
  clearTimeout(timerTekan);
  if (tekanLama) setTimeout(() => { tekanLama = false; }, 80); // hanya klik dari jari yang menahan yang ditelan
  if (!geser) return;
  const dx = ev.clientX - geser.x, dy = ev.clientY - geser.y, id = geser.id; geser = null;
  if (Math.abs(dx) < 50 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
  const s = dx > 0 ? "kanan" : "kiri";
  S.sw = S.sw && S.sw.id === id && S.sw.s !== s ? null : { id, s }; // geser balik = tutup
  tekanLama = true; setTimeout(() => { tekanLama = false; }, 80); gambarDaftar(); // klik ikutan geser ditelan
});
for (const tp of ["pointercancel", "pointerleave"]) document.addEventListener(tp, () => clearTimeout(timerTekan));
document.addEventListener("pointercancel", () => { tekanLama = false; });
document.addEventListener("contextmenu", (ev) => { if (ev.target.closest(".cd")) ev.preventDefault(); });
document.addEventListener("input", (ev) => {
  if (ev.target.id === "lh-iq") return cariImportir(ev.target);
  if (ev.target.id !== "lh-cari") return;
  setFilter({ q: ev.target.value }); gambarDaftar();
});
document.addEventListener("change", (ev) => {
  const k = ev.target.dataset && ev.target.dataset.d;
  if (!k) return;
  setFilter({ [k]: ev.target.value });
  if (k === "d1" && terlaluAwal(S.f.d1, S.data.batasMulai, S.data.rentang)) { S.dlg = "lim"; S.fp = false; }
  gambar();
});
document.addEventListener("submit", async (ev) => {
  const f = ev.target.closest("form[data-f]"); if (!f) return;
  ev.preventDefault();
  const v = Object.fromEntries(new FormData(f)), er = validasiKomentar(v), jenis = f.dataset.f;
  if (jenis === "req" && !rentangSah(v.dari, v.sampai)) er.dari = "lihat.req.err.tgl";
  f.querySelectorAll("[data-e]").forEach((x) => { x.textContent = er[x.dataset.e] ? t(er[x.dataset.e]) : ""; });
  const ge = $("lh-form-galat"); ge.textContent = "";
  if (Object.keys(er).length) { f.querySelector("[data-e]:not(:empty)")?.previousElementSibling?.focus(); return; }
  const tb = $("lh-kirim"), awal = tb.textContent; tb.disabled = true; tb.textContent = t("lihat.kom.proses");
  try {
    if (jenis === "kor") { await kirimKomentar(token, S.sel, v); S.dlg = null; toast(t("lihat.kom.ok")); }
    else { await mintaData(token, v); S.data.permintaan = { status: "menunggu", dari: v.dari, sampai: v.sampai, alasanTolak: "" }; S.dlg = null; toast(t("lihat.req.ok")); }
    gambar();
  } catch (e) {
    const c = String((e && e.code) || ""), sudah = jenis === "req" && /failed-precondition|already-exists/.test(c);
    if (sudah) { S.data.permintaan = { status: "menunggu", dari: v.dari, sampai: v.sampai, alasanTolak: "" }; S.dlg = null; toast(t("lihat.req.sudah")); gambar(); return; }
    ge.textContent = pesanGalat(e, jenis === "kor" ? "lihat.kom.gagal" : "lihat.req.gagal"); tb.textContent = awal; tb.disabled = false;
  }
});
// Penutupan dialog lewat Esc atau klik latar: samakan keadaan.
const TUTUP = { "lh-filter": () => { S.fp = false; }, "lh-detail": tutupDetail, "lh-penampil": () => { S.vw = S.dk = null; }, "lh-modal": () => { if (!S.zipJalan) S.dlg = null; } };
for (const [id, fn] of Object.entries(TUTUP)) {
  const d = $(id);
  d.addEventListener("close", () => { fn(); gambar(); });
  d.addEventListener("cancel", (ev) => { if (id === "lh-modal" && S.zipJalan) ev.preventDefault(); });
  d.addEventListener("click", (ev) => { if (ev.target === d && !(id === "lh-modal" && S.zipJalan)) d.close(); });
}
pasangGeser($("lh-penampil"));

document.querySelectorAll("[data-ikon]").forEach((e) => e.append(ikon(e.dataset.ikon)));
try { const p = localStorage.getItem("lihat-xl"); if (["ringkas", "standar", "lengkap"].includes(p)) S.xp = p; } catch (e) { /* abaikan */ }
terapkan(); pasangSakelar(); gambarTema();
document.addEventListener("bahasa-berubah", () => { gambarTema(); if (!$("lh-galat").classList.contains("hidden") && S.jenisGalat) $("lh-galat-teks").textContent = t("lihat.galat." + S.jenisGalat); gambar(); });
MQ.addEventListener("change", () => { if (S.data) gambar(); });
$("lh-coba").addEventListener("click", muat);
pasangKode(token, { selesai: muat, galat });
muat();
