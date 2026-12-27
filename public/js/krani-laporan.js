// Layar Krani melapor (HP): docs/prototipe/krani-laporan.html, aturan: docs/kesepakatan/laporan-krani.md.
// Server: kontainerLaporanKrani (memeriksa peran, status, validasi). Penanda di daftar Admin dan tombol "Tandai ditindak" sudah ada di kontainer.js.
import { t } from "./bahasa.js";
import { api, E } from "./kontainer-data.js";

const MAKS = 300; // sama dengan validasi server (logika-kontainer.js)
const S = { tab: "daf", q: "", sel: null, k: [], rusak: false, cat: "", err: "", sibuk: false };
const C = { baris: () => [], render() {}, ke() {}, toast() {} };
const KURANG = ["foto", "dok", "seal"];
const SV = { se: '<circle cx="11" cy="11" r="6"/><path d="M16 16l4 4"/>', ok: '<path d="M5 12l5 5 9-10"/>', pr: '<path d="M15 6l-6 6 6 6"/>', list: '<path d="M5 6h14M5 12h14M5 18h14"/>', fl: '<path d="M5 21V4M5 5h12l-2 4 2 4H5"/>' };
const ic = (n) => `<svg class="kl-ic" viewBox="0 0 24 24" aria-hidden="true">${SV[n]}</svg>`;

export function pasangLaporan(c) { Object.assign(C, c); }
export function resetLapor() { S.sel = null; S.tab = "daf"; S.err = ""; }
// Dipanggil dari detail kontainer: buka formulir untuk satu kontainer.
export function bukaLapor(fid) { Object.assign(S, { tab: "daf", sel: fid, k: [], rusak: false, cat: "", err: "", sibuk: false }); C.ke("lapor"); C.render(); }
export const laporPre = () => { const a = document.activeElement; return a && (a.id === "kl-q" || a.id === "kl-cat") ? [a.id, a.selectionStart, a.selectionEnd] : null; };
export function laporPost(k) { if (!k) return; const e = document.getElementById(k[0]); if (e) { e.focus(); try { e.setSelectionRange(k[1], k[2]); } catch (x) { /* abaikan */ } } }

const di = () => C.baris().filter((r) => !r.gone && r.st === "in");
const nomor = (r) => r.no.replace(/\s+/g, "");
const sub = (r) => `${r.cuN} · ${r.sz}' ${r.tp} · ${r.cs}`;
const pill = (l) => l ? (l.open ? `<span class="pill w">${t("kl.st.tunggu")}</span>` : `<span class="pill o">${t("kl.st.selesai")}</span>`) : "";
const label = (l) => [...l.kurang.filter((k) => KURANG.includes(k)).map((k) => t("kl.k." + k)), ...(l.rusak ? [t("kl.rusak")] : [])];
const galatT = (e) => ({ "permission-denied": t("k.e.denied"), unauthenticated: t("k.e.denied"), "resource-exhausted": t("k.e.busy"), "failed-precondition": t("kl.err.keluar"), "invalid-argument": t("k.e.fail") })[e && e.kode] || t("k.e.gen");

function daftar() {
  const q = S.q.toUpperCase().replace(/\s+/g, ""), L = di().filter((r) => !q || nomor(r).includes(q));
  return L.length ? L.map((r) => `<button class="kl-cd" data-kl="open" data-v="${E(r.fid)}"><div class="kl-r"><b class="mono el">${r.no}</b>${pill(r.lap) || `<span class="pill">${t("kl.depo")}</span>`}</div><div class="sub el kl-m">${sub(r)}</div><div class="kl-go">${t("kl.laporkan")}</div></button>`).join("")
    : `<div class="empty pn">${t(q ? "kl.kosong.cari" : "kl.kosong.depo")}</div>`;
}
function saya() {
  const L = C.baris().filter((r) => !r.gone && r.lap && r.lap.mine).sort((a, b) => (b.lap.at || "").localeCompare(a.lap.at || ""));
  if (!L.length) return `<div class="empty pn">${t("kl.lap.kosong")}</div>`;
  return L.map((r) => { const l = r.lap; return `<div class="pn kl-lp"><div class="kl-r"><b class="mono el">${r.no}</b>${pill(l)}</div><div class="kl-chips">${label(l).map((x) => `<span class="kl-chip">${x}</span>`).join("")}</div>${l.catatan ? `<div class="sub">"${l.catatan}"</div>` : ""}<div class="sub">${E(l.at)}${l.open ? "" : " · " + (l.selesaiOlehNama ? t("kl.st.oleh", { nama: l.selesaiOlehNama }) : t("kl.st.selesai"))}</div></div>`; }).join("");
}
const ck = (a, v, on, jud, ket) => `<button type="button" class="kl-ck" data-kl="${a}" data-v="${v}" aria-pressed="${on}"><span class="kl-bx">${on ? ic("ok") : ""}</span><span class="kl-t"><b>${jud}</b><small>${ket}</small></span></button>`;
function form(r) {
  return `<div class="kl-fh"><button type="button" class="bt s kl-ib" data-kl="back" aria-label="${E(t("kl.back"))}" title="${E(t("kl.back"))}">${ic("pr")}</button><h2 class="el">${t("kl.form.t", { no: r.no })}</h2></div><div class="sub">${sub(r)}</div>
<div class="pn kl-pn"><h3>${t("kl.apa")}</h3>${KURANG.map((k) => ck("k", k, S.k.includes(k), t("kl.k." + k), t("kl.k." + k + ".s"))).join("")}</div>
<div class="pn kl-pn"><h3>${t("kl.kondisi")}</h3>${ck("rusak", "", S.rusak, t("kl.rusak"), t("kl.rusak.s"))}</div>
<div class="pn kl-pn"><h3><label for="kl-cat">${t(S.rusak ? "kl.cat.w" : "kl.cat.o")}</label></h3><textarea class="kl-tx" id="kl-cat" maxlength="${MAKS}" placeholder="${E(t("kl.cat.ph"))}">${E(S.cat)}</textarea><span class="sub">${t("kl.cat.maks")}</span><span class="err" role="alert">${E(S.err)}</span></div>
<button type="button" class="bt p kl-send" data-kl="kirim"${S.sibuk ? " disabled" : ""}>${t("kl.kirim")}</button>`;
}
export function laporHtml() {
  const r = S.sel != null ? C.baris().find((x) => x.fid === S.sel && !x.gone && x.st === "in") : null;
  if (S.sel != null && !r) S.sel = null;
  if (r) return `<div class="kl">${form(r)}</div>`;
  const tabs = [["daf", "kl.tab.daf"], ["lap", "kl.tab.lap"]];
  return `<div class="kl"><div class="kl-top"><h2>${t(S.tab === "daf" ? "kl.judul" : "kl.tab.lap")}</h2></div><div class="kl-tabs" role="tablist" aria-label="${E(t("kl.tab.aria"))}">${tabs.map((x) => `<button role="tab" data-kl="tab" data-v="${x[0]}" aria-selected="${S.tab === x[0]}">${t(x[1])}</button>`).join("")}</div>${S.tab === "daf"
    ? `<label class="kl-srch">${ic("se")}<input id="kl-q" type="search" placeholder="${E(t("kl.cari"))}" aria-label="${E(t("kl.cari"))}" value="${E(S.q)}" autocomplete="off"></label><div id="kl-lst" class="kl-lst">${daftar()}</div>` : `<div class="kl-lst">${saya()}</div>`}</div>`;
}

async function kirim() {
  const r = C.baris().find((x) => x.fid === S.sel); if (!r || S.sibuk) return;
  const cat = (document.getElementById("kl-cat") || { value: S.cat }).value.trim().slice(0, MAKS); S.cat = cat;
  if (!S.k.length && !S.rusak) { S.err = t("kl.err.kosong"); return C.render(); }
  if (S.rusak && !cat) { S.err = t("kl.err.cat"); return C.render(); }
  S.err = ""; S.sibuk = true; C.render();
  try { await api.kontainerLaporanKrani({ id: r.fid, kurang: S.k, rusak: S.rusak, catatan: cat }); S.sel = null; S.tab = "lap"; C.toast(t("kl.toast.ok")); }
  catch (e) { S.err = galatT(e); }
  S.sibuk = false; C.render();
}
let terpasang = false;
export function pasangLaporanEvent() {
  if (terpasang) return; terpasang = true;
  document.addEventListener("click", (e) => {
    const el = e.target.closest("[data-kl]"); if (!el) return;
    const a = el.dataset.kl, v = el.dataset.v, c = document.getElementById("kl-cat"); if (c) S.cat = c.value; // simpan catatan sebelum digambar ulang
    if (a === "tab") S.tab = v;
    else if (a === "open") Object.assign(S, { sel: v, k: [], rusak: false, cat: "", err: "" });
    else if (a === "back") { S.sel = null; S.err = ""; }
    else if (a === "k") S.k = S.k.includes(v) ? S.k.filter((x) => x !== v) : [...S.k, v];
    else if (a === "rusak") S.rusak = !S.rusak;
    else if (a === "kirim") return kirim();
    C.render();
  });
  document.addEventListener("input", (e) => {
    if (e.target.id === "kl-q") { S.q = e.target.value; const l = document.getElementById("kl-lst"); if (l) l.innerHTML = daftar(); }
    else if (e.target.id === "kl-cat") S.cat = e.target.value;
  });
}
