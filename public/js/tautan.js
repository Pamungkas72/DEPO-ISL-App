// Halaman admin "Tautan berbagi": tautan, penerima report, catatan akses, permintaan data. Kesepakatan: docs/kesepakatan/tautan-berbagi.md.
// Hak akses ditegakkan fungsi server; di sini tombol hanya disembunyikan/dinonaktifkan. Semua perubahan lewat api.* (tanpa tulis Firestore dari klien).
import { t, bahasa } from "./bahasa.js";
import { api, hariIni } from "./kontainer-data.js";

const WIB = "Asia/Jakarta", HARI = 864e5;
const BLN = { id: ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"], en: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"] };
const esc = (s) => String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
const SV = { rf: '<path d="M20 12a8 8 0 11-2.3-5.7"/><path d="M20 4v5h-5"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>', se: '<circle cx="11" cy="11" r="6"/><path d="M16 16l4 4"/>', lk: '<path d="M10 14a4 4 0 0 0 6 0l3-3a4 4 0 0 0-6-6l-1 1M14 10a4 4 0 0 0-6 0l-3 3a4 4 0 0 0 6 6l1-1"/>', sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5L19 19M5 19l1.5-1.5M17.5 6.5L19 5"/>', moon: '<path d="M20 14.5A8 8 0 019.5 4 8 8 0 1020 14.5z"/>' };
const ic = (n) => `<svg class="tl-ic" viewBox="0 0 24 24" aria-hidden="true">${SV[n]}</svg>`;

// Tanggal selalu WIB; stempel waktu dari server berupa milidetik (null/0 = belum ada).
const wib = (ms) => new Intl.DateTimeFormat("sv-SE", { timeZone: WIB }).format(new Date(ms));
const tgl = (ms, tahun) => { const [y, m, d] = wib(ms).split("-"); return `${+d} ${BLN[bahasa()][+m - 1]}${tahun ? " " + y : ""}`; };
const tglJam = (ms) => `${tgl(ms, true)} ${new Intl.DateTimeFormat("sv-SE", { timeZone: WIB, hour: "2-digit", minute: "2-digit" }).format(new Date(ms))}`;
const tglIso = (s) => (s ? tgl(Date.parse(s + "T00:00:00+07:00"), true) : "–");
const sisaHari = (ms) => Math.round((Date.parse(wib(ms) + "T00:00:00Z") - Date.parse(hariIni() + "T00:00:00Z")) / HARI);

// dlg: dialog penerima yang terbuka {j: "form"|"kirim"|"hapus"|"url", id, ...}; akses: catatan akses (dimuat saat tabnya dibuka).
const S = { f: "aktif", q: "", tab: "l", data: null, akses: null, memuat: false, galat: false, cb: null, rj: null, rjErr: "", dlg: null, sibuk: false, gen: 0 };
const C = { rank: () => 2, hp: () => false, render() {}, customers: () => [], toast() {} };
let dari = null; // elemen yang memicu dialog, untuk mengembalikan fokus

export function pasangTautan(c) { Object.assign(C, c); }
// Dipanggil saat halaman lain tampil: data dimuat ulang tiap kali halaman dibuka lagi.
const bersihkan = () => { S.cb = S.rj = S.dlg = null; };
export function resetTautan() { if (S.data || S.galat || S.cb || S.rj || S.dlg) { S.gen++; S.data = S.akses = null; S.galat = false; S.memuat = false; bersihkan(); tutup(); } }
// Dari halaman Kontainer ("Kirim ke customer"): buka tab Penerima.
export function bukaPenerima() { S.tab = "p"; }
export const tautanPre = () => { const a = document.activeElement; return a && a.id === "tl-q" ? [a.selectionStart, a.selectionEnd] : null; };
export function tautanPost(k) { if (!k) return; const q = document.getElementById("tl-q"); if (q) { q.focus(); try { q.setSelectionRange(k[0], k[1]); } catch (e) { /* abaikan */ } } }

async function muat() {
  if (S.memuat) return;
  const g = S.gen; S.memuat = true; S.galat = false;
  try { const r = await api.tautanDaftar(); if (g === S.gen) S.data = { tautan: r.tautan || [], permintaan: r.permintaan || [], penerima: r.penerima || [], emailSiap: r.emailSiap === true, saklar: r.saklar || null }; }
  catch (e) { if (g === S.gen) S.galat = true; }
  if (g === S.gen) { S.memuat = false; C.render(); }
}
async function muatAkses() {
  const g = S.gen;
  try { const r = await api.tautanAkses(); if (g === S.gen) S.akses = r.akses || []; }
  catch (e) { if (g === S.gen) S.akses = "galat"; }
  if (g === S.gen) C.render();
}
const galatT = (e) => e && e.alasan ? t("tl.e." + e.alasan) : t(({ "permission-denied": "tl.e.denied", unauthenticated: "tl.e.denied", "failed-precondition": "tl.e.pre", "not-found": "tl.e.pre" })[e && e.kode] || "tl.e.gen");

// ---- turunan data ----
const jenis = (x) => t(x.tipe === "grup" ? "tl.jenis.grup" : "tl.jenis.customer");
const alat = (x) => t("tl.alat", { n: x.perangkatN });
const koreksi = (n) => n === 1 ? t("tl.koreksi.1") : t("tl.koreksi", { n });
const sisa = (x) => { if (x.status === "dicabut") return t("tl.sisa.cabut"); if (x.status !== "aktif") return t("tl.sisa.lewat"); const n = sisaHari(x.kedaluwarsa); return n > 1 ? t("tl.sisa.n", { n }) : t(n === 1 ? "tl.sisa.besok" : "tl.sisa.hari"); };
const mepet = (x) => x.status === "aktif" && sisaHari(x.kedaluwarsa) <= 1;
const hitung = (k) => S.data.tautan.filter((x) => k === "all" || x.status === k).length;
const baru = () => S.data.permintaan.filter((p) => p.status === "menunggu").length;
const saring = () => { const q = S.q.toLowerCase().trim(); return S.data.tautan.filter((x) => (S.f === "all" || x.status === S.f) && (!q || (x.label + " " + jenis(x)).toLowerCase().includes(q))); };
const pill = (s) => s === "aktif" ? `<span class="pill o">${t("tl.f.aktif")}</span>` : s === "lewat" ? `<span class="pill">${t("tl.f.lewat")}</span>` : `<span class="pill b">${t("tl.f.dicabut")}</span>`;
const dibuka = (x) => `<span class="sub">${x.dibukaAt ? t("tl.akt.l", { n: x.dibukaN, tgl: tgl(x.dibukaAt) }) : t("tl.akt", { n: x.dibukaN })}</span><span class="sub">${alat(x)}</span>${x.koreksiN ? `<span class="pill w">${koreksi(x.koreksiN)}</span>` : ""}${banyak(x)}`;
// Percobaan perangkat ditolak melebihi batas catatan sehari.
const banyak = (x) => x.banyakTolak ? `<span class="pill b" title="${esc(t("tl.banyak.ket"))}">${esc(t("tl.banyak", { n: x.banyakTolak.n, tgl: tgl(Date.parse(x.banyakTolak.tgl + "T00:00:00+07:00")) }))}</span>` : "";
const saklar = () => {
  const s = S.data.saklar;
  return s && s.mati ? `<div class="pn tl-ingat tl-saklar" role="alert"><span>${t("tl.sk.isi", { n: s.ambang })}</span>${C.rank() >= 3 ? `<button class="bt s p" data-tl="skbuka"${S.sibuk ? " disabled" : ""}>${t("tl.sk.buka")}</button>` : `<span>${t("tl.sk.head")}</span>`}</div>` : "";
};
const aksi = (x) => x.status !== "aktif" ? `<div class="tl-acts"><span class="sub el">${t("tl.mati")}</span></div>`
  : `<div class="tl-acts"><button class="bt s dg" data-tl="cb" data-v="${esc(x.id)}">${ic("x")}${t("tl.cabut")}</button></div>`;

// ---- daftar tautan: tabel di desktop, kartu ringkas di HP ----
function daftar() {
  const V = saring();
  if (!V.length) return `<div class="empty pn">${t(S.data.tautan.length ? "tl.kosong" : "tl.kosong.baru")}${S.q || S.f !== "all" ? `<br><br><button class="bt s" data-tl="reset">${t("tl.reset")}</button>` : ""}</div>`;
  if (C.hp()) return `<div class="tl-cards">${V.map((x) => `<div class="tl-card${x.status !== "aktif" ? " mut" : ""}"><div class="tl-r"><b class="el">${esc(x.label)}</b>${pill(x.status)}</div><div class="sub el">${esc(jenis(x))}</div>
<div class="tl-mg"><div><span>${t("tl.th.dibuat")}</span><b class="el">${tgl(x.dibuatAt)}</b><small class="el">${esc(x.dibuatOlehNama)}</small></div><div><span>${t("tl.th.sampai")}</span><b class="el">${tgl(x.kedaluwarsa)}</b><small class="el${mepet(x) ? " wr" : ""}">${sisa(x)}</small></div><div><span>${t("tl.mg.dibuka")}</span><b class="el">${x.dibukaN}×</b><small class="el">${alat(x)}${x.koreksiN ? " · " + koreksi(x.koreksiN) : ""}</small></div></div>${x.banyakTolak ? `<div>${banyak(x)}</div>` : ""}${aksi(x)}</div>`).join("")}</div>`;
  return `<div class="tl-tbw"><table class="tl-tb"><thead><tr><th>${t("tl.th.cu")}</th><th>${t("tl.th.dibuat")}</th><th>${t("tl.th.sampai")}</th><th>${t("tl.th.akt")}</th><th>${t("tl.th.st")}</th><th></th></tr></thead><tbody>${V.map((x) => `<tr class="${x.status !== "aktif" ? "mut" : ""}"><td><b class="el">${esc(x.label)}</b><div class="sub el">${esc(jenis(x))}</div></td><td>${tgl(x.dibuatAt, true)}<div class="sub el">${esc(x.dibuatOlehNama)}</div></td><td>${tgl(x.kedaluwarsa, true)}<div class="sub${mepet(x) ? " wr" : ""}">${sisa(x)}</div></td><td><div class="tl-akt">${dibuka(x)}</div></td><td>${pill(x.status)}</td><td>${x.status === "aktif" ? aksi(x) : ""}</td></tr>`).join("")}</tbody></table></div>`;
}

// ---- penerima report ----
function penerima() {
  const P = S.data.penerima, siap = S.data.emailSiap;
  const kartu = (x) => `<div class="pn tl-rq"><div class="tl-r"><b class="el">${esc(x.label)}</b><span class="pill">${jenis(x)}</span></div><dl><dt>${t("tl.pn.email")}</dt><dd>${x.email.map(esc).join("<br>")}</dd>${x.tipe === "grup" ? `<dt>${t("tl.pn.isi")}</dt><dd>${x.customerIds.map((i) => esc(nama(i))).join(", ")}</dd>` : ""}<dt>${t("tl.pn.bahasa")}</dt><dd>${x.bahasa === "en" ? "English" : "Indonesia"}</dd></dl><div class="tl-acts tl-bungkus"><button class="bt s p" data-tl="kirim" data-v="${esc(x.id)}" ${siap ? "" : `disabled title="${esc(t("tl.e.email-belum-aktif"))}"`}>${t("tl.pn.kirim")}</button><button class="bt s" data-tl="buat" data-v="${esc(x.id)}">${t("tl.pn.buat")}</button><button class="bt s" data-tl="ubah" data-v="${esc(x.id)}">${t("tl.pn.ubah")}</button><button class="bt s dg" data-tl="hapus" data-v="${esc(x.id)}">${t("tl.pn.hapus")}</button></div></div>`;
  return `${siap ? "" : `<div class="pn tl-ingat" role="note">${t("tl.pn.belumemail")}</div>`}<div class="tl-r"><span class="sub">${t("tl.pn.ket")}</span><button class="bt s p" data-tl="ubah" data-v="">${t("tl.pn.tambah")}</button></div>${P.length ? `<div class="tl-reqs">${P.map(kartu).join("")}</div>` : `<div class="empty pn">${t("tl.pn.kosong")}</div>`}`;
}
const nama = (id) => (C.customers().find((c) => c.id === id) || {}).nama || id;

// ---- catatan akses ----
function akses() {
  const A = S.akses;
  if (!A) return `<div class="empty pn" role="status">${t("tl.memuat.akses")}</div>`;
  if (A === "galat") return `<div class="empty pn">${t("tl.e.gen")}<br><br><button class="bt s" data-tl="akses">${t("tl.e.coba")}</button></div>`;
  if (!A.length) return `<div class="empty pn">${t("tl.ak.kosong")}</div>`;
  const hasil = (x) => `<span class="pill ${x.hasil === "ditolak" ? "b" : "o"}">${t(x.hasil === "ditolak" ? "tl.ak.ditolak" : x.baru ? "tl.ak.baru" : "tl.ak.dibuka")}</span>`;
  if (C.hp()) return `<p class="sub">${t("tl.ak.ket")}</p><div class="tl-cards">${A.map((x) => `<div class="tl-card"><div class="tl-r"><b class="el">${esc(x.label)}</b>${hasil(x)}</div><div class="sub el">${tglJam(x.waktu)}</div><div class="sub el">${esc(x.perangkat)} · ${esc(x.tanda)} · ${esc(x.ip)}</div></div>`).join("")}</div>`;
  return `<p class="sub">${t("tl.ak.ket")}</p><div class="tl-tbw"><table class="tl-tb"><thead><tr><th>${t("tl.ak.waktu")}</th><th>${t("tl.th.cu")}</th><th>${t("tl.th.st")}</th><th>${t("tl.ak.perangkat")}</th><th>${t("tl.ak.ip")}</th></tr></thead><tbody>${A.map((x) => `<tr><td>${tglJam(x.waktu)}</td><td><b class="el">${esc(x.label)}</b></td><td>${hasil(x)}</td><td>${esc(x.perangkat)} <span class="sub">${esc(x.tanda)}</span></td><td>${esc(x.ip)}</td></tr>`).join("")}</tbody></table></div>`;
}

// ---- permintaan data lama ----
const pillReq = (s) => `<span class="pill ${s === "menunggu" ? "w" : s === "disetujui" ? "o" : "b"}">${t("tl.req." + s)}</span>`;
function permintaan() {
  const P = [...S.data.permintaan].sort((a, b) => (b.status === "menunggu") - (a.status === "menunggu") || b.dibuatAt - a.dibuatAt);
  if (!P.length) return `<div class="empty pn">${t("tl.req.kosong")}</div>`;
  return `<div class="tl-reqs">${P.map((p) => { const x = S.data.tautan.find((y) => y.id === p.tautanId);
    return `<div class="pn tl-rq"><div class="tl-r"><b class="el">${esc(p.customerNama)}</b>${pillReq(p.status)}</div><dl><dt>${t("tl.req.tautan")}</dt><dd>${x ? esc(t("tl.req.tautan.isi", { isi: jenis(x), tgl: tgl(x.kedaluwarsa) })) : "–"}</dd><dt>${t("tl.req.minta")}</dt><dd>${tglIso(p.dari)} – ${tglIso(p.sampai)}</dd><dt>${t("tl.req.pemohon")}</dt><dd>${esc(p.nama)} · ${esc(p.kontak)}</dd><dt>${t("tl.req.alasan")}</dt><dd>${esc(p.alasan)}</dd><dt>${t("tl.req.diajukan")}</dt><dd>${tglJam(p.dibuatAt)}</dd>${p.status !== "menunggu" ? `<dt>${t("tl.req.diputus")}</dt><dd>${esc(p.diputusOlehNama)}${p.alasanTolak ? " · " + esc(p.alasanTolak) : ""}</dd>` : ""}</dl>${p.status === "menunggu" ? `<div class="tl-acts"><button class="bt p" data-tl="rsetuju" data-v="${esc(p.id)}">${t("tl.req.setuju")}</button><button class="bt" data-tl="rtolak" data-v="${esc(p.id)}">${t("tl.req.tolak")}</button></div><span class="sub">${t("tl.req.catatan")}</span>` : ""}</div>`; }).join("")}</div>`;
}

// ---- halaman ----
const gelap = () => { const a = document.documentElement.getAttribute("data-theme"); return a === "dark" || (a !== "light" && !matchMedia("(prefers-color-scheme: light)").matches); };
function kepala() {
  const d = gelap(), tm = t(d ? "k.th.tl" : "k.th.td");
  return `<div class="tl-top"><h2 class="tl-tt">${t("tl.judul")}</h2><span class="sub tl-rl">${t("k.r." + C.rank())}</span><span class="tl-sp"></span><button class="bt s tl-ib" data-ka="theme" data-v="${d ? "light" : "dark"}" aria-label="${esc(tm)}" title="${esc(tm)}">${ic(d ? "sun" : "moon")}</button><button class="bt p s tl-baru" data-tl="baru" aria-label="${esc(t("tl.baru"))}" title="${esc(t("tl.baru"))}">${ic("lk")}<span class="tl-tx">${t("tl.baru")}</span></button></div>`;
}
export function tautanHtml() {
  if (C.rank() < 2) return `<div class="tl"><div class="empty pn">${t("tl.e.denied")}</div></div>`;
  if (!S.data && !S.memuat && !S.galat) muat();
  let isiHal;
  if (S.galat) isiHal = `<div class="empty pn">${t("tl.e.muat")}<br><br><button class="bt s" data-tl="muat">${t("tl.e.coba")}</button></div>`;
  else if (!S.data) isiHal = `<div class="empty pn" role="status">${t("tl.memuat")}</div>`;
  else {
    const nb = baru(), tabs = [["l", "tl.tab.l", t("tl.tab.aktif", { n: hitung("aktif") })], ["p", "tl.tab.p", ""], ["a", "tl.tab.a", ""], ["r", "tl.tab.r", nb ? t("tl.tab.baru", { n: nb }) : ""]];
    isiHal = saklar() + `<div class="tl-tabs" role="tablist" aria-label="${esc(t("tl.tab.aria"))}">${tabs.map((x) => `<button role="tab" data-tl="tab" data-v="${x[0]}" aria-selected="${S.tab === x[0]}">${t(x[1])}${x[2] ? `<small>${x[2]}</small>` : ""}</button>`).join("")}</div>`
      + (S.tab === "r" ? permintaan() : S.tab === "p" ? penerima() : S.tab === "a" ? akses() : `<div class="tl-atb"><label class="tl-srch">${ic("se")}<input id="tl-q" type="search" placeholder="${esc(t("tl.cari"))}" aria-label="${esc(t("tl.cari"))}" value="${esc(S.q)}" autocomplete="off"></label><span class="tl-seg" role="group" aria-label="${esc(t("tl.f.aria"))}">${["aktif", "lewat", "dicabut", "all"].map((k) => `<button data-tl="f" data-v="${k}" aria-pressed="${S.f === k}">${t("tl.f." + k)} <small>${hitung(k)}</small></button>`).join("")}</span></div><div id="tl-al">${daftar()}</div><details class="tl-rule"><summary>${t("tl.aturan")}</summary><p>${t("tl.aturan.isi")}</p></details>`);
    if (S.tab === "a" && !S.akses) muatAkses();
  }
  return `<div class="tl">${kepala()}${isiHal}</div>`;
}

// ---- dialog (di luar kerangka halaman supaya tidak terhapus saat halaman digambar ulang) ----
function tuan() { let h = document.getElementById("tl-md"); if (!h) { h = document.createElement("div"); h.id = "tl-md"; document.body.appendChild(h); } return h; }
function tutup() { const h = document.getElementById("tl-md"); if (h) h.innerHTML = ""; if (dari && document.contains(dari)) dari.focus(); dari = null; }
function dialog(html, label, fokus) {
  const h = tuan(); if (!h.innerHTML) dari = document.activeElement;
  h.innerHTML = `<div class="mdl" data-tl="bg"><div class="dlg" role="dialog" aria-modal="true" aria-label="${esc(label)}">${html}</div></div>`;
  const f = fokus && h.querySelector(fokus); if (f) f.focus();
}
const tautanId = (id) => S.data && S.data.tautan.find((x) => x.id === id);
function dlgCb() {
  const x = tautanId(S.cb); if (!x) return tutup();
  dialog(`<h2>${t("tl.cb.t")}</h2><p class="sub tl-p">${esc(t("tl.cb.isi", { c: x.label, isi: jenis(x) }))}</p><span class="err" id="tl-er" role="alert"></span><div class="acts"><button type="button" class="bt" data-tl="dx">${t("tl.batal")}</button><button type="button" class="bt p" data-tl="cbok"${S.sibuk ? " disabled" : ""}>${t("tl.cb.ok")}</button></div>`, t("tl.cb.t"), '[data-tl="dx"]');
}
const rek = (id) => S.data && S.data.penerima.find((x) => x.id === id);
const acts = (ok, label) => `<span class="err" id="tl-er" role="alert"></span><div class="acts"><button type="button" class="bt" data-tl="dx">${t("tl.batal")}</button><button type="button" class="bt p" data-tl="${ok}"${S.sibuk ? " disabled" : ""}>${label}</button></div>`;
// Nilai formulir dibaca ke S.dlg.v sebelum dialog digambar ulang (ganti jenis, ganti bahasa, menunggu server).
function baca() {
  const d = S.dlg, f = document.getElementById("tl-fm");
  if (!d || !f) return;
  const v = d.v, g = (n) => f.querySelector(`[name=${n}]`);
  v.tipe = g("tipe") ? g("tipe").value : v.tipe;
  if (g("customerId")) v.customerId = g("customerId").value;
  if (g("nama")) v.nama = g("nama").value;
  const c = [...f.querySelectorAll("[name=cids]")]; if (c.length) v.customerIds = c.filter((x) => x.checked).map((x) => x.value);
  v.email = g("email").value; v.bahasa = g("bahasa").value;
}
function dlgForm() {
  const d = S.dlg, v = d.v, cu = C.customers(), sel = (name, id, opsi, pilih, mati) => `<select id="${id}" name="${name}"${mati ? " disabled" : ""}>${opsi.map(([k, l]) => `<option value="${esc(k)}"${k === pilih ? " selected" : ""}>${esc(l)}</option>`).join("")}</select>`;
  const lbl = (id, teks) => `<label class="f" for="${id}">${teks}</label>`, judul = t(d.id ? "tl.fm.ubah" : "tl.fm.baru");
  const isian = v.tipe === "grup"
    ? `${lbl("tl-fn", t("tl.fm.nama"))}<input id="tl-fn" name="nama" maxlength="60" value="${esc(v.nama)}"><fieldset class="tl-pilih"><legend>${t("tl.fm.kode")}</legend>${cu.map((c) => `<label><input type="checkbox" name="cids" value="${esc(c.id)}"${v.customerIds.includes(c.id) ? " checked" : ""}> <span>${esc(c.nama)}</span></label>`).join("")}</fieldset>`
    : `${lbl("tl-fc", t("tl.th.cu"))}${sel("customerId", "tl-fc", cu.map((c) => [c.id, c.nama]), v.customerId, !!d.id)}`;
  dialog(`<h2>${judul}</h2><form id="tl-fm" novalidate>${lbl("tl-ft", t("tl.fm.jenis"))}${sel("tipe", "tl-ft", [["customer", t("tl.jenis.customer")], ["grup", t("tl.jenis.grup")]], v.tipe, !!d.id)}${isian}${lbl("tl-fe", t("tl.fm.email"))}<textarea id="tl-fe" name="email" rows="2" placeholder="nama@contoh.test">${esc(v.email)}</textarea><span class="sub">${t("tl.fm.email.ket")}</span>${lbl("tl-fb", t("tl.pn.bahasa"))}${sel("bahasa", "tl-fb", [["id", "Indonesia"], ["en", "English"]], v.bahasa)}</form>${d.id ? `<p class="sub">${t("tl.fm.matikan")}</p>` : ""}${acts("fmok", t("tl.fm.simpan"))}`, judul, "#tl-ft:not([disabled]), #tl-fe");
}
function dlgTanya(j) {
  const x = rek(S.dlg.id); if (!x) return tutup();
  const judul = t("tl." + j + ".t");
  dialog(`<h2>${judul}</h2><p class="sub tl-p">${esc(t("tl." + j + ".isi", { c: x.label, n: x.email.length }))}</p>${acts(j + "ok", t("tl." + j + ".ok"))}`, judul, '[data-tl="dx"]');
}
// Tautan baru disalin sendiri; bila customer minta data lama dan tautannya sudah mati, centang data 1 tahun.
function dlgBuat() {
  const x = rek(S.dlg.id); if (!x) return tutup();
  const judul = t("tl.buat.t"), c = document.getElementById("tl-th"); if (c) S.dlg.th = c.checked;
  dialog(`<h2>${judul}</h2><p class="sub tl-p">${esc(t("tl.buat.isi", { c: x.label }))}</p><label class="tl-th"><input type="checkbox" id="tl-th"${S.dlg.th ? " checked" : ""}> <span>${t("tl.buat.tahun")}</span></label>${acts("buatok", t("tl.buat.ok"))}`, judul, '[data-tl="dx"]');
}
function dlgUrl() {
  const d = S.dlg;
  dialog(`<h2>${t("tl.url.t")}</h2><p class="sub tl-p">${esc(t("tl.url.isi", { tgl: tgl(d.kedaluwarsa, true) }))} ${t(d.setahun ? "tl.url.tahun" : "tl.url.bulan")}</p><input id="tl-url" readonly value="${esc(d.url)}" aria-label="${esc(t("tl.url.t"))}"><div class="acts"><button type="button" class="bt" data-tl="dx">${t("tl.tutup")}</button><button type="button" class="bt p" data-tl="salin">${t("tl.url.salin")}</button></div>`, t("tl.url.t"), "#tl-url");
}
function gambarDlg() { const d = S.dlg; if (d.j === "form") dlgForm(); else if (d.j === "url") dlgUrl(); else if (d.j === "buat") dlgBuat(); else dlgTanya(d.j); }
function dlgRj() {
  dialog(`<h2>${t("tl.rj.t")}</h2><label class="f" for="tl-rj">${t("tl.rj.alasan")}</label><textarea id="tl-rj" rows="3" maxlength="200">${esc(S.rjTeks || "")}</textarea><span class="sub">${t("tl.rj.maks")}</span><span class="err" id="tl-er" role="alert">${esc(S.rjErr)}</span><div class="acts"><button type="button" class="bt" data-tl="dx">${t("tl.batal")}</button><button type="button" class="bt p" data-tl="rjok"${S.sibuk ? " disabled" : ""}>${t("tl.rj.ok")}</button></div>`, t("tl.rj.t"), "#tl-rj");
}
const redraw = () => { const ta = document.getElementById("tl-rj"); if (ta) S.rjTeks = ta.value; baca(); if (S.cb) dlgCb(); else if (S.rj) dlgRj(); else if (S.dlg) gambarDlg(); };
const salah = (m) => { const e = document.getElementById("tl-er"); if (e) e.textContent = m; };

// Jalankan satu tindakan server; sukses: tutup dialog, toast, muat ulang daftar. Gagal: pesan di dialog.
async function jalan(fn, pesan) {
  if (S.sibuk) return; S.sibuk = true; redraw();
  try { const r = await fn(); bersihkan(); S.sibuk = false; tutup(); if (pesan) C.toast(typeof pesan === "function" ? pesan(r) : pesan); await muat(); return r; }
  catch (e) { S.sibuk = false; redraw(); if (document.getElementById("tl-er")) salah(galatT(e)); else C.toast(galatT(e)); /* tanpa dialog (mis. Setujui): lewat toast */ if (e && e.kode === "failed-precondition") muat(); }
}

function klik(a, v) {
  if (a === "baru") { S.tab = "p"; if (!S.data) return C.render(); }
  if (a === "tab") { S.tab = v; if (v === "a") S.akses = null; }
  else if (a === "f") S.f = v;
  else if (a === "reset") { S.q = ""; S.f = "all"; }
  else if (a === "muat") { S.galat = false; S.data = null; }
  else if (a === "akses") S.akses = null;
  else if (a === "skbuka") return jalan(() => api.tautanSaklarBuka({}), t("tl.toast.sk"));
  else if (a === "ubah" || (a === "baru" && S.data)) {
    const x = a === "ubah" && v ? rek(v) : null;
    S.dlg = { j: "form", id: x ? x.id : "", v: { tipe: x ? x.tipe : "customer", customerId: x && x.tipe === "customer" ? x.customerIds[0] : (C.customers()[0] || {}).id || "", nama: x && x.tipe === "grup" ? x.label : "", customerIds: x && x.tipe === "grup" ? [...x.customerIds] : [], email: x ? x.email.join(", ") : "", bahasa: x ? x.bahasa : "id" } };
    C.render(); return dlgForm();
  }
  else if (a === "fmok") return simpan();
  else if (a === "kirim" || a === "hapus") { S.dlg = { j: a, id: v }; return gambarDlg(); }
  else if (a === "kirimok") return jalan(() => api.laporanKirim({ penerimaId: S.dlg.id }), (r) => t(r.gagal ? "tl.toast.sebagian" : "tl.toast.kirim", { n: r.terkirim, m: r.gagal }));
  else if (a === "hapusok") return jalan(() => api.penerimaHapus({ id: S.dlg.id }), t("tl.toast.hapus"));
  else if (a === "buat") { S.dlg = { j: "buat", id: v, th: false }; return gambarDlg(); }
  else if (a === "buatok") { const setahun = document.getElementById("tl-th").checked, penerimaId = S.dlg.id; S.dlg.th = setahun; return jalan(() => api.tautanBuat({ penerimaId, setahun })).then((r) => { if (r) { S.dlg = { j: "url", url: r.url, kedaluwarsa: r.kedaluwarsa, setahun }; dlgUrl(); } }); }
  else if (a === "salin") { const d = S.dlg; return navigator.clipboard.writeText(d.url).then(() => C.toast(t("tl.toast.salin")), () => { const u = document.getElementById("tl-url"); if (u) u.select(); }); }
  else if (a === "cb") { S.cb = v; return dlgCb(); }
  else if (a === "cbok") return jalan(() => api.tautanCabut({ id: S.cb }), t("tl.toast.cb"));
  else if (a === "rsetuju") return jalan(() => api.tautanDataPutus({ id: v, setuju: true }), t("tl.toast.setuju"));
  else if (a === "rtolak") { S.rj = v; S.rjTeks = ""; S.rjErr = ""; return dlgRj(); }
  else if (a === "rjok") {
    const al = (document.getElementById("tl-rj").value || "").trim().slice(0, 200); S.rjTeks = al;
    if (!al) { S.rjErr = t("tl.rj.err"); return salah(S.rjErr); }
    S.rjErr = ""; return jalan(() => api.tautanDataPutus({ id: S.rj, setuju: false, alasan: al }), t("tl.toast.tolak"));
  }
  else if (a === "dx") { bersihkan(); return tutup(); }
  C.render();
}
async function simpan() {
  baca();
  const d = S.dlg, v = d.v, email = v.email.split(/[,;\s]+/).filter(Boolean);
  const salahKan = (k) => salah(t(k));
  if (!email.length || email.length > 5 || email.some((e) => !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e))) return salahKan("tl.fm.e.email");
  if (v.tipe === "grup" && v.nama.trim().length < 2) return salahKan("tl.fm.e.nama");
  if (v.tipe === "grup" && (v.customerIds.length < 2 || v.customerIds.length > 20)) return salahKan("tl.fm.e.kode");
  if (v.tipe === "customer" && !v.customerId) return salahKan("tl.fm.e.cu");
  const isi = v.tipe === "grup" ? { nama: v.nama.trim(), customerIds: v.customerIds } : { customerId: v.customerId };
  return jalan(() => api.penerimaSimpan({ ...(d.id ? { id: d.id } : {}), tipe: v.tipe, email, bahasa: v.bahasa, ...isi }), (r) => t(r.tautanDicabut ? "tl.toast.simpan.cabut" : "tl.toast.simpan"));
}
let terpasang = false;
export function pasangTautanEvent() {
  if (terpasang) return; terpasang = true;
  document.addEventListener("click", (e) => {
    const el = e.target.closest("[data-tl]"); if (!el) return;
    if (el.dataset.tl === "bg") { if (e.target === el && !S.sibuk && (!S.dlg || S.dlg.j !== "form")) { bersihkan(); tutup(); } return; }
    klik(el.dataset.tl, el.dataset.v);
  });
  document.addEventListener("bahasa-berubah", redraw); // dialog yang terbuka ikut berganti bahasa
  document.addEventListener("change", (e) => { if (e.target.id === "tl-ft") { baca(); dlgForm(); } });
  document.addEventListener("input", (e) => { if (e.target.id === "tl-q") { S.q = e.target.value; const l = document.getElementById("tl-al"); if (l) l.innerHTML = daftar(); } });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && (S.cb || S.rj || S.dlg) && !S.sibuk) { bersihkan(); tutup(); return; }
    const d = document.querySelector("#tl-md .dlg"); // fokus tetap di dalam dialog
    if (e.key === "Tab" && d) { const f = [...d.querySelectorAll("button,textarea,input,select")].filter((x) => !x.disabled); if (!f.length) return; const a = f[0], z = f[f.length - 1]; if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); } }
  });
}
