// Halaman tautan customer (tanpa login): token dari fragmen URL, dibuang dari bilah alamat segera setelah dibaca.
import { KAMUS } from "./kamus.js";
import { KAMUS_LIHAT } from "./kamus-lihat.js";
import { bahasa, t, terapkan, pasangSakelar } from "./bahasa.js";
import { ambilToken, fmtTgl, sisaHari, lewatBatas, pisahkan, cocokCari, jenisGalat, validasiKomentar, bersihKomentar, statusTampil, tglIso } from "./lihat-logika.js";
import { bacaTautan, bacaRincian, kirimKomentar, tautanUnduh } from "./lihat-api.js";

// Gabungkan kamus halaman ini (idempotent; aman bila kamus.js sudah menggabungkannya).
Object.assign(KAMUS.id, KAMUS_LIHAT.id); Object.assign(KAMUS.en, KAMUS_LIHAT.en);

const KT = "lihat-token"; // sessionStorage: hanya agar muat ulang halaman tidak memutus akses; hilang saat tab ditutup
let token = ambilToken(location.hash);
if (location.hash) history.replaceState(null, "", location.pathname); // tidak masuk riwayat, referer, atau log
try { if (token) sessionStorage.setItem(KT, token); else token = ambilToken(sessionStorage.getItem(KT)); } catch (e) { /* abaikan */ }

const $ = (id) => document.getElementById(id);
const S = { data: null, tab: "depo", q: "", batas: 60, kom: null, rincian: new Map() };
const UKURAN_HALAMAN = 60;

function h(tag, kelas, ...anak) {
  const e = document.createElement(tag);
  if (kelas) e.className = kelas;
  for (const a of anak.flat()) if (a != null && a !== false) e.append(a);
  return e;
}
const tampil = (el, ya) => el.classList.toggle("hidden", !ya);
function toast(teks) {
  const e = $("lh-toast"); e.textContent = teks; e.classList.add("is-ada");
  clearTimeout(toast.w); toast.w = setTimeout(() => e.classList.remove("is-ada"), 4000);
}
const labelArah = (a) => (["imp", "exp", "dom"].includes(a) ? t("lihat.arah." + a) : a);
const labelIsi = (i) => (["FCL", "MTY"].includes(i) ? t("lihat.isi." + i) : i);
const ikon = { in: "●", plan: "◷", out: "✓" };

function chipStatus(k) {
  const s = statusTampil(k.status);
  return h("span", "lh-chip st-" + s, h("i", "", ikon[s]), t("lihat.status." + s));
}
function tombolBerkas(jenis, n, k) {
  const b = h("button", "lh-btn lh-kecil", (jenis === "foto" ? "📷 " : "📄 ") + n + " · " + t(jenis === "foto" ? "lihat.foto" : "lihat.dok"));
  b.type = "button"; b.disabled = !n;
  b.setAttribute("aria-label", t(jenis === "foto" ? "lihat.foto.aria" : "lihat.dok.aria", { nomor: k.nomor }));
  b.addEventListener("click", () => bukaBerkas(k, jenis));
  return b;
}
function kartu(k) {
  const lewat = lewatBatas(k, S.data.batasHari), b = bahasa();
  const meta = h("dl", "lh-meta");
  for (const [lbl, val] of [["lihat.f.masuk", fmtTgl(k.tglMasuk, b)], ["lihat.f.keluar", fmtTgl(k.tglKeluar, b)], ["lihat.f.lama", k.tglMasuk ? t("lihat.hari", { n: k.hari }) : "—"]]) meta.append(h("div", "", h("dt", "", t(lbl)), h("dd", "", val)));
  const salah = h("button", "lh-btn lh-kecil lh-salah", "💬 " + t("lihat.salah")); salah.type = "button";
  salah.addEventListener("click", () => bukaKomentar(k));
  const baris = [k.bl && t("lihat.f.bl") + ": " + k.bl, k.seal && t("lihat.f.seal") + ": " + k.seal].filter(Boolean).join(" · ");
  return h("article", "lh-kartu" + (lewat ? " lewat" : ""),
    h("header", "", h("b", "lh-no", k.nomor), chipStatus(k)),
    h("p", "lh-ket", [k.ukuran ? k.ukuran + "' " + k.tipe : k.tipe, labelIsi(k.isi), labelArah(k.arah)].filter(Boolean).join(" · ")),
    meta,
    h("p", "lh-baris", k.pemilik ? t("lihat.f.pemilik") + ": " + k.pemilik : "—"),
    h("p", "lh-baris", baris || "—"),
    h("p", "lh-tanda", lewat ? h("span", "lh-chip wn", "⚠ " + t("lihat.lewat.chip", { n: S.data.batasHari })) : ""),
    h("div", "lh-aksi", tombolBerkas("foto", k.nFoto, k), tombolBerkas("dokumen", k.nDokumen, k), salah));
}

function render() {
  if (!S.data) return;
  const d = S.data, { depo, keluar } = pisahkan(d.kontainer), b = bahasa();
  const lewat = depo.filter((k) => lewatBatas(k, d.batasHari)).length;
  $("lh-sapa").textContent = t("lihat.sapa", { customer: d.customer });
  $("lh-sub").textContent = t("lihat.sub", { tgl: fmtTgl(new Date(), b) });
  $("lh-berlaku").textContent = d.kedaluwarsa ? t("lihat.berlaku", { tgl: fmtTgl(d.kedaluwarsa, b), hari: sisaHari(d.kedaluwarsa) }) : "";
  const kpi = $("lh-kpi"); kpi.replaceChildren();
  for (const [n, lbl, kelas] of [[depo.length, t("lihat.depo"), ""], [keluar.length, t("lihat.keluar"), ""], [lewat, t("lihat.lewat", { n: d.batasHari }), lewat ? "wn" : ""]]) kpi.append(h("div", "lh-kpi-k " + kelas, h("b", "", String(n)), h("span", "", lbl)));
  for (const [id, lst] of [["depo", depo], ["keluar", keluar]]) {
    const tb = $("tab-" + id); tb.textContent = t("lihat." + id) + " (" + lst.length + ")"; tb.setAttribute("aria-selected", String(S.tab === id));
  }
  $("lh-unduh").textContent = t("lihat.unduh.xlsx");
  $("lh-info").textContent = d.terpotong ? t("lihat.terpotong", { n: d.kontainer.length }) : "";
  const lst = (S.tab === "depo" ? depo : keluar), hasil = lst.filter((k) => cocokCari(k, S.q)), daftar = $("lh-daftar");
  daftar.replaceChildren();
  if (!hasil.length) daftar.append(h("p", "lh-kosong", t(S.q.trim() ? "lihat.kosong.cari" : "lihat.kosong." + S.tab)));
  else hasil.slice(0, S.batas).forEach((k) => daftar.append(kartu(k)));
  const sisa = hasil.length - S.batas;
  $("lh-lagi").textContent = t("lihat.lagi", { n: Math.max(0, sisa) }); tampil($("lh-lagi"), sisa > 0);
  if ($("lh-dlg").open && S.kom) $("lh-dlg-judul").textContent = t("lihat.kom.judul", { nomor: S.kom.nomor });
}

function galat(jenis) {
  tampil($("lh-muat"), false); tampil($("lh-data"), false); tampil($("lh-galat"), true);
  $("lh-galat-teks").textContent = t("lihat.galat." + jenis);
  tampil($("lh-coba"), jenis !== "tidakberlaku");
  S.jenisGalat = jenis;
}
async function muat() {
  tampil($("lh-galat"), false); tampil($("lh-muat"), true);
  if (!token) return galat("tidakberlaku");
  try {
    S.data = await bacaTautan(token);
    tampil($("lh-muat"), false); tampil($("lh-data"), true); render();
  } catch (e) { galat(jenisGalat(e)); }
}

function picuUnduh(url, nama) {
  const a = document.createElement("a");
  a.href = url; a.rel = "noopener noreferrer"; if (nama) a.download = nama;
  document.body.append(a); a.click(); a.remove();
}
// Daftar berkas satu kontainer (foto atau dokumen), diambil dari server saat dibuka; tiap berkas punya tombol unduh sendiri.
function barisBerkas(k, label, path) {
  const b = h("button", "lh-btn lh-kecil", "⬇ " + t("lihat.berkas.unduh")); b.type = "button";
  b.addEventListener("click", async () => {
    b.disabled = true;
    try { picuUnduh(await tautanUnduh(token, k.id, path)); toast(t("lihat.unduh.mulai")); }
    catch (e) { toast(t(jenisGalat(e) === "terlalu" ? "lihat.galat.terlalu" : "lihat.unduh.gagal")); }
    finally { b.disabled = false; }
  });
  return h("div", "lh-brs", h("span", "lh-brs-nama", label), b);
}
async function bukaBerkas(k, jenis) {
  const dlg = $("lh-berkas"), isi = $("lh-berkas-isi"), info = $("lh-berkas-info");
  $("lh-berkas-judul").textContent = t(jenis === "foto" ? "lihat.berkas.foto" : "lihat.berkas.dok", { nomor: k.nomor });
  isi.replaceChildren(); info.textContent = t("lihat.berkas.memuat");
  if (!dlg.open) dlg.showModal();
  try {
    if (!S.rincian.has(k.id)) S.rincian.set(k.id, await bacaRincian(token, k.id));
    const r = S.rincian.get(k.id), daftar = jenis === "foto" ? r.foto : r.dokumen;
    info.textContent = daftar.length ? "" : t("lihat.berkas.kosong");
    daftar.forEach((f) => isi.append(barisBerkas(k, jenis === "foto" ? t("lihat.arahfoto." + f.arah) + " · " + (KAMUS.id["lihat.sisi." + f.sisi] ? t("lihat.sisi." + f.sisi) : f.sisi) + (f.urut > 1 ? " " + f.urut : "") : f.judul || "—", f.path)));
  } catch (e) { info.textContent = t(jenisGalat(e) === "terlalu" ? "lihat.galat.terlalu" : "lihat.berkas.gagal"); }
}

// Daftar Excel (ekspor.js): dua lembar Di depo / Sudah keluar, dikelompokkan per pemilik; baris kuning = impor melewati batas hari.
async function unduhDaftar() {
  const tb = $("lh-unduh"), awal = tb.textContent; tb.disabled = true; tb.textContent = t("lihat.unduh.proses");
  const kolom = [["nomor", "lihat.kol.nomor"], ["ukuran", "lihat.kol.ukuran", "angka"], ["tipe", "lihat.kol.tipe"], ["isi", "lihat.kol.isi"], ["arah", "lihat.kol.arah"], ["status", "lihat.kol.status"], ["pemilik", "lihat.f.pemilik"], ["bl", "lihat.f.bl"], ["seal", "lihat.f.seal"], ["masuk", "lihat.f.masuk", "tanggal"], ["keluar", "lihat.f.keluar", "tanggal"], ["lama", "lihat.kol.lama", "angka"]].map(([kunci, k, tipe]) => ({ kunci, judul: t(k), tipe: tipe || "teks" }));
  const baris = (k) => ({ nomor: k.nomor, ukuran: k.ukuran, tipe: k.tipe, isi: k.isi, arah: k.arah, status: t("lihat.status." + statusTampil(k.status)), pemilik: k.pemilik, bl: k.bl, seal: k.seal, masuk: tglIso(k.tglMasuk), keluar: tglIso(k.tglKeluar), lama: k.hari, _lewat: lewatBatas(k, S.data.batasHari) });
  const { depo, keluar } = pisahkan(S.data.kontainer), gaya = { barisKuning: (b) => b._lewat };
  try {
    const m = await import("./ekspor.js");
    const data = m.buatXlsx({ lembar: [{ nama: t("lihat.depo"), kolom, baris: depo.map(baris), kelompok: "pemilik", gaya }, { nama: t("lihat.keluar"), kolom, baris: keluar.map(baris), kelompok: "pemilik" }] });
    const u = URL.createObjectURL(new Blob([data], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }));
    picuUnduh(u, "kontainer-" + new Date().toISOString().slice(0, 10) + ".xlsx"); setTimeout(() => URL.revokeObjectURL(u), 10000);
    toast(t("lihat.unduh.mulai"));
  } catch (e) { toast(t("lihat.unduh.gagal")); }
  finally { tb.textContent = awal; tb.disabled = false; }
}

function bukaKomentar(k) {
  S.kom = k; const f = $("lh-form"); f.reset();
  f.querySelectorAll("[data-e]").forEach((x) => { x.textContent = ""; }); $("lh-form-galat").textContent = "";
  $("lh-dlg-judul").textContent = t("lihat.kom.judul", { nomor: k.nomor });
  $("lh-dlg").showModal(); f.elements.nama.focus();
}
async function kirim(ev) {
  ev.preventDefault();
  const f = ev.target, v = Object.fromEntries(new FormData(f)), er = validasiKomentar(v);
  f.querySelectorAll("[data-e]").forEach((x) => { x.textContent = er[x.dataset.e] ? t(er[x.dataset.e]) : ""; });
  $("lh-form-galat").textContent = "";
  if (Object.keys(er).length) { f.querySelector("[data-e]:not(:empty)")?.previousElementSibling?.focus(); return; }
  const tb = $("lh-kirim"), awal = tb.textContent; tb.disabled = true; tb.textContent = t("lihat.kom.proses");
  try { await kirimKomentar(token, S.kom.id, bersihKomentar(v)); $("lh-dlg").close(); toast(t("lihat.kom.ok")); }
  catch (e) { const j = jenisGalat(e); $("lh-form-galat").textContent = t(j === "terlalu" ? "lihat.galat.terlalu" : j === "jaringan" ? "lihat.galat.jaringan" : "lihat.kom.gagal"); }
  finally { tb.textContent = awal; tb.disabled = false; }
}

terapkan(); pasangSakelar();
document.addEventListener("bahasa-berubah", () => { if (!$("lh-galat").classList.contains("hidden") && S.jenisGalat) $("lh-galat-teks").textContent = t("lihat.galat." + S.jenisGalat); render(); });
$("lh-tema").addEventListener("click", () => window.ISLTema.berikut());
document.querySelectorAll("[data-tab]").forEach((b) => b.addEventListener("click", () => { S.tab = b.dataset.tab; S.batas = UKURAN_HALAMAN; render(); }));
$("lh-cari").addEventListener("input", (e) => { S.q = e.target.value; S.batas = UKURAN_HALAMAN; render(); });
$("lh-lagi").addEventListener("click", () => { S.batas += UKURAN_HALAMAN; render(); });
$("lh-unduh").addEventListener("click", unduhDaftar);
$("lh-coba").addEventListener("click", muat);
$("lh-form").addEventListener("submit", kirim);
$("lh-batal").addEventListener("click", () => $("lh-dlg").close());
$("lh-berkas-tutup").addEventListener("click", () => $("lh-berkas").close());
muat();
