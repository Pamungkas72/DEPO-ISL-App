// Layar penerimaan kontainer oleh Krani (prototipe docs/prototipe/krani-penerimaan.html, aturan docs/kesepakatan/penerimaan-krani.md).
// Urutan server: kontainerPeriksaSimpan (data fisik) → unggah foto + kontainerLampiran → kontainerPeriksaKunci (terbit IR).
import { t } from "./bahasa.js";
import { api, E, muatDetail } from "./kontainer-data.js";
import { unggahFoto } from "./unggah.js";
import { mulai } from "./firebase.js";

const SISI = ["depan", "belakang", "kiri", "kanan", "trukDepan", "trukSamping"];
const RUSAK = ["depan", "belakang", "kiri", "kanan", "atap", "lantai", "pintu"];
const KODE = ["B", "M", "Br", "S", "H", "C", "D"], KODE_LAIN = ["T", "L", "F", "O"];
const LAPANGAN = ["HLC", "Pasoso", "Karem"], MAKS_FOTO = 10;
const kosong = () => ({ view: "home", step: 1, q: "", fid: null, fidNomor: "", dipilih: false, yatim: 0, yatimT: 0, lamaT: 0, f: { lapangan: "HLC", nomor: "", seal: "", nopol: "", sopir: "", hp: "", lokasi: "" }, ph: {}, lama: 0, cur: 0, hasil: "lulus", temuan: [], form: null, err: "", sibuk: false, maju: "", ir: "" });
let S = kosong(), pemilik = "";
const C = { baris: () => [], render() {}, ke() {} };
export function pasangTerima(c) { Object.assign(C, c); pasangEvent(); }
export const terimaPre = () => { const a = document.activeElement; return a && /^tr-/.test(a.id) ? [a.id, a.selectionStart, a.selectionEnd] : null; };
export function terimaPost(k) { const e = k && document.getElementById(k[0]); if (e) { e.focus(); try { e.setSelectionRange(k[1], k[2]); } catch (x) { /* select */ } } }

// ---------- logika murni ----------
export const normNo = (s) => String(s || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
const NILAI = {}; for (let i = 0, n = 10; i < 26; i++, n++) { if (n % 11 === 0) n++; NILAI[String.fromCharCode(65 + i)] = n; }
/** Digit pemeriksa ISO 6346: "kosong" | "format" | "salah" | "sah". */
export function cekNomor(v) {
  const s = normNo(v);
  if (!s) return "kosong";
  if (!/^[A-Z]{4}\d{7}$/.test(s)) return "format";
  let x = 0; for (let i = 0; i < 10; i++) x += (NILAI[s[i]] ?? +s[i]) * 2 ** i;
  return x % 11 % 10 === +s[10] ? "sah" : "salah";
}
const balik = (s) => String(s || "").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, "&");
const isian = (v) => (v === "–" ? "" : balik(v));

// ---------- tampilan ----------
const adaSisi = (s) => !!S.ph[s];
const jmlSisi = () => SISI.filter(adaSisi).length;
const jmlFoto = () => S.lama + S.yatim + SISI.filter((s) => S.ph[s] && !S.ph[s].ada).length;
const jmlTemuan = () => S.lamaT + S.yatimT + [...S.temuan, ...(S.form ? [S.form] : [])].reduce((a, x) => a + x.foto.length, 0); // batas sendiri, di luar 10
const tombol = (a, v, teks, cls = "", on = null, extra = "") => `<button type="button" class="bt ${cls}" data-tr="${a}" data-v="${E(v)}"${on === null ? "" : ` aria-pressed="${on}"`} ${extra}>${teks}</button>`;
const isi = (id, label, wajib, extra = "") => `<label class="tr-f" for="tr-${id}"><span>${t(label)}${wajib ? " *" : ""} <small>(${t(wajib ? "tr.wajib" : "tr.opsi")})</small></span><input id="tr-${id}" data-isi="${id}" value="${E(S.f[id])}" autocomplete="off" ${extra}></label>`;
const pesanNomor = () => { const k = cekNomor(S.f.nomor); return k === "kosong" ? "" : `<span class="${k === "sah" ? "tr-ok" : "err"}">${t("tr.no." + k)}</span>`; };

function daftar() {
  const q = normNo(S.q);
  const L = C.baris().filter((r) => !r.gone && !r.ir && (r.st === "plan" || r.st === "in") && (!q || normNo(r.no).includes(q) || normNo(r.pl).includes(q)));
  if (!L.length) return `<div class="empty pn">${t(q ? "tr.kosong.cari" : "tr.kosong")}</div>`;
  const kartu = (r) => `<div class="tr-qi"><div class="el"><b class="mono el">${r.no}</b><small class="el">${[r.pl, r.drv].filter((x) => x && x !== "–").join(" · ") || "–"}</small></div>${tombol("pilih", r.fid, t("tr.periksa"), "s p")}</div>`;
  return [["plan", "tr.h.plan"], ["in", "tr.h.in"]].map(([st, h]) => { const g = L.filter((r) => r.st === st); return g.length ? `<h3>${t(h)} (${g.length})</h3>${g.slice(0, q ? 50 : 10).map(kartu).join("")}` : ""; }).join("");
}
const beranda = () => `<div class="tr"><h2>${t("tr.judul")}</h2><input id="tr-q" class="tr-cari" type="search" data-cari="1" value="${E(S.q)}" placeholder="${E(t("tr.cari"))}" aria-label="${E(t("tr.cari"))}" autocomplete="off">
<button type="button" class="tr-hero" data-tr="baru"><b>${t("tr.baru")}</b><small>${t("tr.baru.s")}</small></button><div id="tr-lst" class="tr-lst">${daftar()}</div></div>`;

const kepala = () => `<div class="tr-prog" aria-hidden="true">${[1, 2, 3].map((i) => `<i class="${i < S.step ? "done" : i === S.step ? "on" : ""}"></i>`).join("")}</div>
<div class="tr-sh"><small>${t("tr.s" + S.step)} · ${t("tr.langkah", { n: S.step })}</small><b class="mono">${E(S.f.nomor || "— — —")}</b><small>${E(S.f.lapangan)}</small></div>`;

function langkah1() {
  return `<div class="pn tr-pn"><p class="sub">${t("tr.s1.p")}</p><label class="tr-f" for="tr-lapangan">${t("tr.lapangan")} *<select id="tr-lapangan" data-isi="lapangan">${LAPANGAN.map((x) => `<option${S.f.lapangan === x ? " selected" : ""}>${x}</option>`).join("")}</select></label>
${isi("nomor", "tr.nomor", true, `class="mono"${S.dipilih ? " readonly" : ""} maxlength="14"`)}<div id="tr-nomsg">${pesanNomor()}</div>${isi("seal", "tr.seal", true, 'maxlength="40"')}${isi("nopol", "tr.nopol", false, 'maxlength="12"')}${isi("sopir", "tr.sopir", false, 'maxlength="80"')}${isi("hp", "tr.hp", false, 'type="tel" inputmode="tel" maxlength="20"')}${isi("lokasi", "tr.lokasi", false, 'maxlength="40"')}<p class="sub">${t("tr.adminisi")}</p></div>`;
}
function temuanForm() {
  const F = S.form, kb = (k) => tombol("kode", k, `<small>${k}</small> ${t("k.kr." + k)}`, "tr-kode", F.kode === k);
  return `<div class="tr-temuan"><b>${t("tr.kode")}</b><div class="tr-grid">${KODE.map(kb).join("")}</div><details class="tr-lain"${KODE_LAIN.includes(F.kode) ? " open" : ""}><summary>${t("tr.kodelain")}</summary><div class="tr-grid">${KODE_LAIN.map(kb).join("")}</div></details>
<b>${t("tr.sisirusak")}</b><div class="tr-chips">${RUSAK.map((s) => tombol("sisi", s, t("k.ss." + s), "tr-chip", F.sisi === s)).join("")}</div>
<label class="tr-f" for="tr-ket">${t("tr.ket")}<textarea id="tr-ket" data-catat="1" maxlength="200" rows="2">${E(F.ket)}</textarea></label>
<b>${t("tr.fototemuan")}</b><div class="tr-thumbs">${F.foto.map((p) => `<img alt="" src="${p.url}">`).join("")}</div>
${tombol("fototemuan", "", "📷 " + t("tr.ambiltemuan"), "", null, F.foto.length >= 4 || jmlTemuan() >= MAKS_FOTO ? "disabled" : "")}${jmlTemuan() >= MAKS_FOTO ? `<p class="err">${t("tr.e.penuhtemuan")}</p>` : ""}
<div class="tr-row">${tombol("batalform", "", t("tr.batal"))}${tombol("simpantemuan", "", t("tr.simpantemuan"), "p")}</div></div>`;
}
function langkah2() {
  const i = S.cur, s = SISI[i], p = S.ph[s], lab = (x) => t("k.p." + (SISI.indexOf(x) + 1));
  return `<div class="pn tr-pn"><p class="sub">${t("tr.s2.p")}</p><button type="button" class="tr-vf" data-tr="foto" data-v="${s}" aria-label="${E(t("tr.ambil"))}: ${E(lab(s))}"${p && p.ada ? " disabled" : ""}>${p && p.url ? `<img alt="${E(lab(s))}" src="${p.url}">` : ""}<span class="tr-lbl">${t("tr.kei", { n: i + 1 })} · ${lab(s)}${p ? " ✓" : ""}</span><span class="cam" aria-hidden="true">${p ? "↻" : "📷"}</span></button>
<div class="tr-strip">${SISI.map((x, j) => `<button type="button" class="${adaSisi(x) ? "has" : ""}" data-tr="cur" data-v="${j}" aria-pressed="${i === j}" aria-label="${E(lab(x))}">${S.ph[x] && S.ph[x].url ? `<img alt="" src="${S.ph[x].url}">` : adaSisi(x) ? "✓" : j + 1}</button>`).join("")}</div><p class="sub">${t("tr.jml", { n: jmlFoto(), s: jmlSisi() })}</p></div>
<div class="pn tr-pn"><h3>${t("tr.kondisi")}</h3><div class="tr-grid">${tombol("hasil", "lulus", "✓ " + t("tr.lulus"), "tr-pick ok", S.hasil === "lulus")}${tombol("hasil", "rusak", "⚠ " + t("tr.rusak"), "tr-pick bad", S.hasil === "rusak")}</div>
${S.hasil === "rusak" ? `${S.temuan.map((x, j) => `<div class="tr-qi"><div class="el"><b>${x.kode}</b> ${t("k.kr." + x.kode)} · ${t("k.ss." + x.sisi)}<small class="el">${E(x.ket || "")}</small></div>${tombol("hapus", j, t("tr.hapus"), "s")}</div>`).join("")}${S.form ? temuanForm() : tombol("tambah", "", "＋ " + t("tr.tambah"))}` : ""}</div>`;
}
function ringkas() {
  const b = [["tr.lapangan", S.f.lapangan], ["tr.nomor", S.f.nomor], ["tr.seal", S.f.seal], ["tr.nopol", S.f.nopol], ["tr.sopir", S.f.sopir], ["tr.hp", S.f.hp], ["tr.lokasi", S.f.lokasi]];
  return `<dl class="kv">${b.map(([k, v]) => `<dt>${t(k)}</dt><dd>${v ? E(v) : t("tr.kosongisi")}</dd>`).join("")}<dt>${t("tr.foto")}</dt><dd>${jmlFoto() + jmlTemuan()}</dd><dt>${t("tr.kondisi")}</dt><dd>${S.hasil === "lulus" ? "✓ " + t("tr.lulus") : "⚠ " + S.temuan.map((x) => `${x.kode} ${t("k.ss." + x.sisi)}`).join(", ")}</dd></dl>`;
}
function formulir() {
  const isiL = S.step === 1 ? langkah1() : S.step === 2 ? langkah2() : `<div class="pn tr-pn"><h3>${t("tr.tinjau")}</h3><p class="sub">${t("tr.tinjau.p")}</p>${ringkas()}</div>`;
  return `<div class="tr">${kepala()}${isiL}<div class="err" role="alert">${E(S.err)}</div>${S.sibuk ? `<div class="sub" role="status">${E(S.maju)}</div>` : ""}<div class="tr-bar">${tombol("kembali", "", S.step === 1 ? t("tr.batal") : t("tr.kembali"), "", null, S.sibuk ? "disabled" : "")}${S.step < 3 ? tombol("lanjut", "", t("tr.lanjut"), "p") : tombol("kunci", "", "🔒 " + t("tr.kunci"), "p", null, S.sibuk ? "disabled" : "")}</div></div>`;
}
const selesai = () => `<div class="tr"><div class="pn tr-pn tr-done"><h2>${t("tr.selesai")}</h2><p class="sub">${t("tr.selesai.p")}</p><b class="mono">${E(S.ir)}</b><p class="mono">${E(S.f.nomor)}</p></div>${tombol("cetakir", "", t("k.a.cir"), "p")}${S.err ? `<p class="err">${S.err}</p>` : ""}${tombol("lagi", "", t("tr.lagi"), "p")}</div>`;
export const terimaHtml = () => (S.view === "form" ? formulir() : S.view === "done" ? selesai() : beranda());

// ---------- aksi ----------
const bebaskan = () => { [...Object.values(S.ph), ...S.temuan.flatMap((x) => x.foto), ...(S.form ? S.form.foto : [])].forEach((p) => p.url && URL.revokeObjectURL(p.url)); };
function mulaiBaru() { bebaskan(); S = kosong(); }
async function pilih(fid) {
  const r = C.baris().find((x) => x.fid === fid); if (!r) return;
  mulaiBaru(); S.view = "form"; S.fid = fid; S.dipilih = true;
  Object.assign(S.f, { nomor: normNo(r.no), seal: isian(r.seal), nopol: isian(r.pl), sopir: isian(r.drv), lokasi: isian(r.pos) });
  C.render();
  await muatFoto(fid);
}
// foto yang sudah ada (diunggah Admin atau percobaan sebelumnya) tidak perlu diambil ulang
async function muatFoto(fid) {
  const d = await muatDetail(fid, { adminUp: false });
  if (S.fid !== fid) return;
  const masuk = d.photos.filter((p) => p.arah === "masuk" && !p.dibatalkan);
  masuk.forEach((p) => { if (SISI.includes(p.sisi) && !S.ph[p.sisi]) S.ph[p.sisi] = { ada: true, lid: p.id }; });
  S.lama = masuk.filter((p) => !p.temuan).length; S.lamaT = masuk.length - S.lama; C.render();
}
// nomor di "catat baru" diganti sesudah tersimpan: catatan dan unggahan milik nomor lama tidak boleh ikut
function lepasNomorLama() {
  if (!S.fid || S.dipilih || normNo(S.f.nomor) === S.fidNomor) return;
  S.fid = null; S.lama = 0; S.yatim = 0; S.lamaT = 0; S.yatimT = 0;
  for (const s of SISI) if (S.ph[s]?.ada) delete S.ph[s];
  [...Object.values(S.ph), ...S.temuan.flatMap((y) => y.foto)].forEach((p) => { delete p.u; delete p.lid; });
}
// "catat baru" untuk nomor yang ternyata sudah tercatat: pakai catatan itu beserta fotonya
function cocokkan() {
  const r = C.baris().find((x) => normNo(x.no) === normNo(S.f.nomor) && !x.gone && (x.st === "plan" || x.st === "in"));
  if (!r) return "";
  if (r.ir) return t("tr.e.sudah");
  S.fid = r.fid; S.fidNomor = normNo(r.no); muatFoto(r.fid).catch((e) => console.error("penerimaan", e.message));
  return "";
}
function ambil(isiFoto) {
  const i = Object.assign(document.createElement("input"), { type: "file", accept: "image/jpeg,image/png,image/webp" });
  i.onchange = () => { const file = i.files[0]; if (file) { S.err = ""; isiFoto({ file, url: URL.createObjectURL(file) }); C.render(); } };
  i.click();
}
function periksaLangkah() {
  if (S.step === 1) {
    if (!S.fid && cekNomor(S.f.nomor) !== "sah") return t("tr.e.nomor");
    return S.f.seal.trim() ? "" : t("tr.e.seal");
  }
  if (jmlSisi() < SISI.length) return t("tr.e.foto");
  if (S.form) return t("tr.e.form");
  return S.hasil === "rusak" && !S.temuan.length ? t("tr.e.temuan") : "";
}
const galat = (e) => ({ "permission-denied": t("tr.e.akses"), unauthenticated: t("tr.e.akses"), "resource-exhausted": t("tr.e.sibuk"), "already-exists": t("tr.e.sudah"), "invalid-argument": t("tr.e.isian"), "failed-precondition": t("tr.e.status"), tipe_tidak_didukung: t("tr.e.jenisfoto"), foto_terlalu_besar: t("tr.e.besar") })[e && e.kode] || t("tr.e.umum");

async function kunci() {
  if (S.sibuk) return;
  S.sibuk = true; S.err = ""; S.maju = t("tr.menyimpan"); C.render();
  const K = S;
  try {
    const f = K.f;
    K.fid = (await api.kontainerPeriksaSimpan({ ...(K.fid ? { id: K.fid } : {}), nomor: normNo(f.nomor), seal: f.seal.trim(), lapangan: f.lapangan, nopol: f.nopol.trim().toUpperCase(), sopir: f.sopir.trim(), hp: f.hp.trim(), lokasi: f.lokasi.trim().toUpperCase() })).id;
    K.fidNomor = normNo(f.nomor);
    const { storage } = await mulai();
    const temuan = K.hasil === "rusak" ? K.temuan : [];
    const antre = [...SISI.map((s) => [s, K.ph[s]]), ...temuan.flatMap((x) => x.foto.map((p) => ["tambahan", p]))].filter(([, p]) => !p.lid);
    let n = 0;
    for (const [sisi, p] of antre) {
      K.maju = t("tr.unggah", { n: ++n, m: antre.length }); C.render();
      p.u = p.u || await unggahFoto(storage, K.fid, p.file, { arah: "masuk", sisi }); // unggahan yang sudah berhasil tidak diulang
      try { p.lid = (await api.kontainerLampiran({ id: K.fid, jenis: "foto", periksa: true, temuan: sisi === "tambahan", path: p.u.path, sha256: p.u.sha256, nama: (p.u.nama || "").slice(0, 120) || undefined, arah: "masuk", sisi, diambilPada: p.u.diambilPada || undefined })).id; }
      catch (e) { if (e.kode !== "already-exists" || !e.idBerkas) throw e; p.lid = e.idBerkas; } // jawaban sebelumnya hilang di jalan
    }
    K.ir = (await api.kontainerPeriksaKunci({ id: K.fid, temuan: temuan.map((x) => ({ kode: x.kode, sisi: x.sisi, ket: x.ket.trim(), foto: x.foto.map((p) => p.lid) })) })).nomor;
    K.view = "done";
  } catch (e) { console.error("penerimaan", e.kode || e.message); K.err = galat(e); }
  K.sibuk = false; if (S === K) C.render();
}

async function cetakHasil(K) {
  K.err = "";
  try { const [{ cetakIR }, { LOGO }] = await Promise.all([import("./cetak-ir.js"), import("./kontainer.js")]); await cetakIR(K.fid, { logo: LOGO }); }
  catch (e) { console.warn("cetak-ir", e && (e.code || e.message)); K.err = t("k.e.cir"); C.render(); }
}

function klik(a, v) {
  if (S.sibuk) return;
  if (a === "baru") { mulaiBaru(); S.view = "form"; }
  else if (a === "pilih") return pilih(v);
  else if (a === "kembali") { if (S.step === 1) mulaiBaru(); else S.step--; S.err = ""; }
  else if (a === "lanjut") {
    S.err = periksaLangkah();
    if (!S.err && S.step === 1) { lepasNomorLama(); if (!S.fid) S.err = cocokkan(); }
    if (!S.err) S.step++;
  }
  else if (a === "cur") S.cur = +v;
  else if (a === "foto") { const k = S; return ambil((p) => { const lama = k.ph[v];
    if ((!lama || lama.lid) && jmlFoto() >= MAKS_FOTO) { URL.revokeObjectURL(p.url); k.err = t("tr.e.penuh"); return; }
    if (lama) { URL.revokeObjectURL(lama.url); if (lama.lid) k.yatim++; } // foto yang sudah terkirim tetap dihitung server
    k.ph[v] = p; const n = SISI.findIndex((s) => !k.ph[s]); if (n >= 0) k.cur = n; }); }
  else if (a === "hasil") { S.hasil = v; S.form = null; S.err = ""; }
  else if (a === "tambah") S.form = { kode: "", sisi: "", ket: "", foto: [] };
  else if (a === "kode") S.form.kode = v;
  else if (a === "sisi") S.form.sisi = v;
  else if (a === "fototemuan") { const F = S.form; return ambil((p) => F.foto.push(p)); }
  else if (a === "batalform") { S.form = null; S.err = ""; }
  else if (a === "simpantemuan") { if (!S.form.kode || !S.form.sisi || !S.form.foto.length) S.err = t("tr.e.form"); else { S.temuan.push(S.form); S.form = null; S.err = ""; } }
  else if (a === "hapus") { const [x] = S.temuan.splice(+v, 1); S.yatimT += x.foto.filter((p) => p.lid).length; }
  else if (a === "kunci") return kunci();
  else if (a === "cetakir") return cetakHasil(S);
  else if (a === "lagi") mulaiBaru();
  C.render();
}
/** Dipanggil saat akun berganti: draf milik akun sebelumnya tidak boleh terbawa. */
export function resetTerima(uid) { if (uid !== pemilik) { pemilik = uid; mulaiBaru(); } }

let terpasang = false, geserX = null, baruGeser = false;
function pasangEvent() {
  if (terpasang) return; terpasang = true;
  document.addEventListener("click", (e) => {
    const el = e.target.closest("[data-tr]"); if (!el) return;
    if (baruGeser) { baruGeser = false; return; }
    klik(el.dataset.tr, el.dataset.v);
  });
  document.addEventListener("input", (e) => {
    const x = e.target;
    if (x.dataset.isi) {
      S.f[x.dataset.isi] = x.value;
      if (S.err) { S.err = ""; const a = document.querySelector(".tr .err[role=alert]"); if (a) a.textContent = ""; }
      if (x.dataset.isi === "nomor") { const m = document.getElementById("tr-nomsg"); if (m) m.innerHTML = pesanNomor(); }
    } else if (x.dataset.cari) { S.q = x.value; const l = document.getElementById("tr-lst"); if (l) l.innerHTML = daftar(); }
    else if (x.dataset.catat && S.form) S.form.ket = x.value;
  });
  // geser bidikan foto untuk pindah sisi
  document.addEventListener("pointerdown", (e) => { baruGeser = false; geserX = e.target.closest(".tr-vf") ? e.clientX : null; });
  document.addEventListener("pointerup", (e) => {
    if (geserX === null) return;
    const d = e.clientX - geserX; geserX = null;
    if (Math.abs(d) > 50) { baruGeser = true; S.cur = (S.cur + (d < 0 ? 1 : 5)) % 6; C.render(); }
  });
}
