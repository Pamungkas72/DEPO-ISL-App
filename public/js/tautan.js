// Halaman admin "Tautan berbagi". Tampilan: docs/prototipe/portal-customer.html (fungsi Admin); kontrak data: docs/kesepakatan/portal-customer.md bagian 4.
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
const sisaHari = (ms) => Math.round((Date.parse(wib(ms) + "T00:00:00Z") - Date.parse(hariIni() + "T00:00:00Z")) / HARI);

const S = { f: "aktif", q: "", tab: "l", data: null, memuat: false, galat: false, px: null, exd: 7, cb: null, rj: null, rjErr: "", sibuk: false, gen: 0 };
const C = { rank: () => 2, hp: () => false, render() {}, kirim() {}, toast() {} };
let dari = null; // elemen yang memicu dialog, untuk mengembalikan fokus

export function pasangTautan(c) { Object.assign(C, c); }
// Dipanggil saat halaman lain tampil: data dimuat ulang tiap kali halaman dibuka lagi.
export function resetTautan() { if (S.data || S.galat || S.px || S.cb || S.rj) { S.gen++; S.data = null; S.galat = false; S.memuat = false; S.px = S.cb = S.rj = null; tutup(); } }
export const tautanPre = () => { const a = document.activeElement; return a && a.id === "tl-q" ? [a.selectionStart, a.selectionEnd] : null; };
export function tautanPost(k) { if (!k) return; const q = document.getElementById("tl-q"); if (q) { q.focus(); try { q.setSelectionRange(k[0], k[1]); } catch (e) { /* abaikan */ } } }

async function muat() {
  if (S.memuat) return;
  const g = S.gen; S.memuat = true; S.galat = false;
  try { const r = await api.tautanDaftar(); if (g === S.gen) S.data = { tautan: r.tautan || [], permintaan: r.permintaan || [] }; }
  catch (e) { if (g === S.gen) S.galat = true; }
  if (g === S.gen) { S.memuat = false; C.render(); }
}
const galatT = (e) => t(({ "permission-denied": "tl.e.denied", unauthenticated: "tl.e.denied", "failed-precondition": "tl.e.pre", "not-found": "tl.e.pre" })[e && e.kode] || "tl.e.gen");

// ---- turunan data ----
const isi = (x) => x.jumlah == null ? t("tl.isi.semua") : x.jumlah === 1 ? t("tl.isi.1") : t("tl.isi.n", { n: x.jumlah });
const koreksi = (n) => n === 1 ? t("tl.koreksi.1") : t("tl.koreksi", { n });
const sisa = (x) => { if (x.status === "dicabut") return t("tl.sisa.cabut"); if (x.status !== "aktif") return t("tl.sisa.lewat"); const n = sisaHari(x.kedaluwarsa); return n > 1 ? t("tl.sisa.n", { n }) : t(n === 1 ? "tl.sisa.besok" : "tl.sisa.hari"); };
const mepet = (x) => x.status === "aktif" && sisaHari(x.kedaluwarsa) <= 1;
const hitung = (k) => S.data.tautan.filter((x) => k === "all" || x.status === k).length;
const baru = () => S.data.permintaan.filter((p) => p.status === "menunggu").length;
const saring = () => { const q = S.q.toLowerCase().trim(); return S.data.tautan.filter((x) => (S.f === "all" || x.status === S.f) && (!q || (x.customerNama + " " + isi(x)).toLowerCase().includes(q))); };
const pill = (s) => s === "aktif" ? `<span class="pill o">${t("tl.f.aktif")}</span>` : s === "lewat" ? `<span class="pill">${t("tl.f.lewat")}</span>` : `<span class="pill b">${t("tl.f.dicabut")}</span>`;
const dibuka = (x) => `<span class="sub">${x.dibukaAt ? t("tl.akt.l", { n: x.dibukaN, tgl: tgl(x.dibukaAt) }) : t("tl.akt", { n: x.dibukaN })}</span>${x.koreksiN ? `<span class="pill w">${koreksi(x.koreksiN)}</span>` : ""}`;
const aksi = (x) => x.status !== "aktif" ? `<div class="tl-acts"><span class="sub el">${t("tl.mati")}</span></div>`
  : `<div class="tl-acts"><button class="bt s" data-tl="px" data-v="${esc(x.id)}" ${C.rank() >= 3 ? "" : `disabled title="${esc(t("tl.hanyahead"))}"`}>${ic("rf")}${t("tl.perpanjang")}</button><button class="bt s dg" data-tl="cb" data-v="${esc(x.id)}">${ic("x")}${t("tl.cabut")}</button></div>`;

// ---- daftar tautan: tabel di desktop, kartu ringkas di HP ----
function daftar() {
  const V = saring();
  if (!V.length) return `<div class="empty pn">${t(S.data.tautan.length ? "tl.kosong" : "tl.kosong.baru")}${S.q || S.f !== "all" ? `<br><br><button class="bt s" data-tl="reset">${t("tl.reset")}</button>` : ""}</div>`;
  if (C.hp()) return `<div class="tl-cards">${V.map((x) => `<div class="tl-card${x.status !== "aktif" ? " mut" : ""}"><div class="tl-r"><b class="el">${esc(x.customerNama)}</b>${pill(x.status)}</div><div class="sub el">${esc(isi(x))}</div>
<div class="tl-mg"><div><span>${t("tl.th.dibuat")}</span><b class="el">${tgl(x.dibuatAt)}</b><small class="el">${esc(x.dibuatOlehNama)}</small></div><div><span>${t("tl.th.sampai")}</span><b class="el">${tgl(x.kedaluwarsa)}</b><small class="el${mepet(x) ? " wr" : ""}">${sisa(x)}</small></div><div><span>${t("tl.mg.dibuka")}</span><b class="el">${x.dibukaN}×</b><small class="el">${x.koreksiN ? koreksi(x.koreksiN) : t("tl.mg.nokoreksi")}</small></div></div>${aksi(x)}</div>`).join("")}</div>`;
  return `<div class="tl-tbw"><table class="tl-tb"><thead><tr><th>${t("tl.th.cu")}</th><th>${t("tl.th.dibuat")}</th><th>${t("tl.th.sampai")}</th><th>${t("tl.th.akt")}</th><th>${t("tl.th.st")}</th><th></th></tr></thead><tbody>${V.map((x) => `<tr class="${x.status !== "aktif" ? "mut" : ""}"><td><b class="el">${esc(x.customerNama)}</b><div class="sub el">${esc(isi(x))}</div></td><td>${tgl(x.dibuatAt, true)}<div class="sub el">${esc(x.dibuatOlehNama)}</div></td><td>${tgl(x.kedaluwarsa, true)}<div class="sub${mepet(x) ? " wr" : ""}">${sisa(x)}</div></td><td><div class="tl-akt">${dibuka(x)}</div></td><td>${pill(x.status)}</td><td>${x.status === "aktif" ? aksi(x) : ""}</td></tr>`).join("")}</tbody></table></div>`;
}

// ---- permintaan data lama ----
const pillReq = (s) => `<span class="pill ${s === "menunggu" ? "w" : s === "disetujui" ? "o" : "b"}">${t("tl.req." + s)}</span>`;
function permintaan() {
  const P = [...S.data.permintaan].sort((a, b) => (b.status === "menunggu") - (a.status === "menunggu") || b.dibuatAt - a.dibuatAt);
  if (!P.length) return `<div class="empty pn">${t("tl.req.kosong")}</div>`;
  return `<div class="tl-reqs">${P.map((p) => { const x = S.data.tautan.find((y) => y.id === p.tautanId);
    return `<div class="pn tl-rq"><div class="tl-r"><b class="el">${esc(p.customerNama)}</b>${pillReq(p.status)}</div><dl><dt>${t("tl.req.tautan")}</dt><dd>${x ? esc(t("tl.req.tautan.isi", { isi: isi(x), tgl: tgl(x.kedaluwarsa) })) : "–"}</dd><dt>${t("tl.req.minta")}</dt><dd>${t("tl.req.sejak", { p: t("tl.per." + p.periode) })}</dd><dt>${t("tl.req.pemohon")}</dt><dd>${esc(p.nama)} · ${esc(p.kontak)}</dd><dt>${t("tl.req.alasan")}</dt><dd>${esc(p.alasan)}</dd><dt>${t("tl.req.diajukan")}</dt><dd>${tglJam(p.dibuatAt)}</dd>${p.status !== "menunggu" ? `<dt>${t("tl.req.diputus")}</dt><dd>${esc(p.diputusOlehNama)}${p.alasanTolak ? " · " + esc(p.alasanTolak) : ""}</dd>` : ""}</dl>${p.status === "menunggu" ? `<div class="tl-acts"><button class="bt p" data-tl="rsetuju" data-v="${esc(p.id)}">${t("tl.req.setuju")}</button><button class="bt" data-tl="rtolak" data-v="${esc(p.id)}">${t("tl.req.tolak")}</button></div><span class="sub">${t("tl.req.catatan")}</span>` : ""}</div>`; }).join("")}</div>`;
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
    const nb = baru(), tabs = [["l", "tl.tab.l", t("tl.tab.aktif", { n: hitung("aktif") })], ["r", "tl.tab.r", nb ? t("tl.tab.baru", { n: nb }) : ""]];
    isiHal = `<div class="tl-tabs" role="tablist" aria-label="${esc(t("tl.tab.aria"))}">${tabs.map((x) => `<button role="tab" data-tl="tab" data-v="${x[0]}" aria-selected="${S.tab === x[0]}">${t(x[1])}${x[2] ? `<small>${x[2]}</small>` : ""}</button>`).join("")}</div>`
      + (S.tab === "r" ? permintaan() : `<div class="tl-atb"><label class="tl-srch">${ic("se")}<input id="tl-q" type="search" placeholder="${esc(t("tl.cari"))}" aria-label="${esc(t("tl.cari"))}" value="${esc(S.q)}" autocomplete="off"></label><span class="tl-seg" role="group" aria-label="${esc(t("tl.f.aria"))}">${["aktif", "lewat", "dicabut", "all"].map((k) => `<button data-tl="f" data-v="${k}" aria-pressed="${S.f === k}">${t("tl.f." + k)} <small>${hitung(k)}</small></button>`).join("")}</span></div><div id="tl-al">${daftar()}</div><details class="tl-rule"><summary>${t("tl.aturan")}</summary><p>${t("tl.aturan.isi")}</p></details>`);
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
function dlgPx() {
  const x = tautanId(S.px); if (!x) return tutup();
  const jadi = Math.max(x.kedaluwarsa, Date.now() + S.exd * HARI);
  dialog(`<h2>${t("tl.px.t")}</h2><p class="sub tl-p">${esc(t("tl.px.isi", { c: x.customerNama, isi: isi(x), tgl: tgl(x.kedaluwarsa, true) }))}</p><div class="rgs" role="group" aria-label="${esc(t("tl.px.hari.aria"))}">${[1, 3, 7].map((n) => `<button type="button" class="rgc" data-tl="exd" data-v="${n}" aria-pressed="${S.exd === n}">${n === 1 ? t("tl.px.hari.1") : t("tl.px.hari", { n })}</button>`).join("")}</div><p class="sub">${t("tl.px.jadi")} <b>${tgl(jadi, true)}</b></p><span class="err" id="tl-er" role="alert"></span><div class="acts"><button type="button" class="bt" data-tl="dx">${t("tl.batal")}</button><button type="button" class="bt p" data-tl="pxok"${S.sibuk ? " disabled" : ""}>${t("tl.px.ok")}</button></div>`, t("tl.px.t"), `[data-v="${S.exd}"]`);
}
function dlgCb() {
  const x = tautanId(S.cb); if (!x) return tutup();
  dialog(`<h2>${t("tl.cb.t")}</h2><p class="sub tl-p">${esc(t("tl.cb.isi", { c: x.customerNama, isi: isi(x) }))}</p><span class="err" id="tl-er" role="alert"></span><div class="acts"><button type="button" class="bt" data-tl="dx">${t("tl.batal")}</button><button type="button" class="bt p" data-tl="cbok"${S.sibuk ? " disabled" : ""}>${t("tl.cb.ok")}</button></div>`, t("tl.cb.t"), '[data-tl="dx"]');
}
function dlgRj() {
  dialog(`<h2>${t("tl.rj.t")}</h2><label class="f" for="tl-rj">${t("tl.rj.alasan")}</label><textarea id="tl-rj" rows="3" maxlength="200">${esc(S.rjTeks || "")}</textarea><span class="sub">${t("tl.rj.maks")}</span><span class="err" id="tl-er" role="alert">${esc(S.rjErr)}</span><div class="acts"><button type="button" class="bt" data-tl="dx">${t("tl.batal")}</button><button type="button" class="bt p" data-tl="rjok"${S.sibuk ? " disabled" : ""}>${t("tl.rj.ok")}</button></div>`, t("tl.rj.t"), "#tl-rj");
}
const redraw = () => { const ta = document.getElementById("tl-rj"); if (ta) S.rjTeks = ta.value; if (S.px) dlgPx(); else if (S.cb) dlgCb(); else if (S.rj) dlgRj(); };
const salah = (m) => { const e = document.getElementById("tl-er"); if (e) e.textContent = m; };

// Jalankan satu tindakan server; sukses: tutup dialog, toast, muat ulang daftar. Gagal: pesan di dialog.
async function jalan(fn, pesan) {
  if (S.sibuk) return; S.sibuk = true; redraw();
  try { const r = await fn(); S.px = S.cb = S.rj = null; S.sibuk = false; tutup(); C.toast(typeof pesan === "function" ? pesan(r) : pesan); await muat(); }
  catch (e) { S.sibuk = false; redraw(); if (document.getElementById("tl-er")) salah(galatT(e)); else C.toast(galatT(e)); /* tanpa dialog (mis. Setujui): lewat toast */ if (e && e.kode === "failed-precondition") muat(); }
}

function klik(a, v) {
  if (a === "baru") return C.kirim();
  if (a === "tab") S.tab = v;
  else if (a === "f") S.f = v;
  else if (a === "reset") { S.q = ""; S.f = "all"; }
  else if (a === "muat") { S.galat = false; S.data = null; }
  else if (a === "px") { if (C.rank() < 3) return; S.px = v; S.exd = 7; return dlgPx(); }
  else if (a === "exd") { S.exd = +v; return dlgPx(); }
  else if (a === "pxok") return jalan(() => api.tautanPerpanjang({ id: S.px, hari: S.exd }), (r) => t("tl.toast.px", { tgl: tgl(r.kedaluwarsa, true) }));
  else if (a === "cb") { S.cb = v; return dlgCb(); }
  else if (a === "cbok") return jalan(() => api.tautanCabut({ id: S.cb }), t("tl.toast.cb"));
  else if (a === "rsetuju") return jalan(() => api.tautanDataPutus({ id: v, setuju: true }), t("tl.toast.setuju"));
  else if (a === "rtolak") { S.rj = v; S.rjTeks = ""; S.rjErr = ""; return dlgRj(); }
  else if (a === "rjok") {
    const al = (document.getElementById("tl-rj").value || "").trim().slice(0, 200); S.rjTeks = al;
    if (!al) { S.rjErr = t("tl.rj.err"); return salah(S.rjErr); }
    S.rjErr = ""; return jalan(() => api.tautanDataPutus({ id: S.rj, setuju: false, alasan: al }), t("tl.toast.tolak"));
  }
  else if (a === "dx") { S.px = S.cb = S.rj = null; return tutup(); }
  C.render();
}
let terpasang = false;
export function pasangTautanEvent() {
  if (terpasang) return; terpasang = true;
  document.addEventListener("click", (e) => {
    const el = e.target.closest("[data-tl]"); if (!el) return;
    if (el.dataset.tl === "bg") { if (e.target === el && !S.sibuk) { S.px = S.cb = S.rj = null; tutup(); } return; }
    klik(el.dataset.tl, el.dataset.v);
  });
  document.addEventListener("bahasa-berubah", redraw); // dialog yang terbuka ikut berganti bahasa
  document.addEventListener("input", (e) => { if (e.target.id === "tl-q") { S.q = e.target.value; const l = document.getElementById("tl-al"); if (l) l.innerHTML = daftar(); } });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && (S.px || S.cb || S.rj) && !S.sibuk) { S.px = S.cb = S.rj = null; tutup(); return; }
    const d = document.querySelector("#tl-md .dlg"); // fokus tetap di dalam dialog
    if (e.key === "Tab" && d) { const f = [...d.querySelectorAll("button,textarea,input")].filter((x) => !x.disabled); if (!f.length) return; const a = f[0], z = f[f.length - 1]; if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); } }
  });
}
