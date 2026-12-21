// Layar absen DEPO: tampilan saja. Data dan aturan di ISL HUB lewat absen-api.js (kontrak-fungsi-absen-depo.md).
import { onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js";
import { doc, getDoc } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";
import { mulai } from "./firebase.js";
import { t, terapkan, pasangSakelar } from "./bahasa.js";
import { ALAMAT_MASUK, ABSEN_AKTIF } from "./konfigurasi.js";
import { panggil, GalatAbsen, kunciGalat, isiGalat, bolehUlangSama, idKlien, kompresKanvas, lampiranSah, bacaBase64, tautanFoto } from "./absen-api.js";
import { buatFetchTiruan } from "./absen-tiruan.js";

const WAJIB = ["krani", "admin", "head"]; // Krani, Admin Depo, Kepala Depo
const lokal = ["localhost", "127.0.0.1"].includes(location.hostname);
const q = new URLSearchParams(location.search);
const skenario = lokal ? q.get("tiruan") : null; // pratinjau lokal tanpa ISL HUB
const isi = document.getElementById("ab-isi"), nav = document.getElementById("ab-nav");
const S = { tab: "absen", peran: "", data: null, pesan: null, kam: null, foto: null, percobaan: null, sibuk: false, dinas: false, tim: null, galatMuat: false };
let ambilToken, fetchFn, auth;

const IK = { clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>', chart: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>', users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.6-3.6 3.2-5.5 6.5-5.5s5.9 1.9 6.5 5.5"/><circle cx="17.5" cy="9" r="2.5"/><path d="M17 14.6c2.4.2 4 1.8 4.5 4.4"/>' };
const SVG = "http://www.w3.org/2000/svg";
function svg(w, isiSvg, kelas) { const s = document.createElementNS(SVG, "svg"); s.setAttribute("viewBox", w.vb); if (w.w) { s.setAttribute("width", w.w); s.setAttribute("height", w.w); } if (kelas) s.setAttribute("class", kelas); s.setAttribute("aria-hidden", "true"); for (const n of new DOMParser().parseFromString(`<svg xmlns="${SVG}">${isiSvg}</svg>`, "image/svg+xml").documentElement.childNodes) s.append(document.importNode(n, true)); return s; } // isiSvg: markup tetap dari kode ini, bukan data pengguna
function ikon(n) { const s = svg({ vb: "0 0 24 24", w: 22 }, IK[n]); for (const [a, v] of [["fill", "none"], ["stroke", "currentColor"], ["stroke-width", "1.8"], ["stroke-linecap", "round"], ["stroke-linejoin", "round"]]) s.setAttribute(a, v); return s; }
function el(tag, attr = {}, ...anak) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attr)) { if (v === false || v == null) continue; if (k === "kelas") e.className = v; else if (k.startsWith("on")) e.addEventListener(k.slice(2), v); else e.setAttribute(k, v === true ? "" : v); }
  for (const a of anak.flat()) if (a != null && a !== false) e.append(a.nodeType ? a : document.createTextNode(String(a)));
  return e;
}
const tombol = (kunci, kelas, onclick, atr = {}) => el("button", { type: "button", kelas: "ab-btn " + kelas, onclick, ...atr }, t(kunci));

const kePintu = () => { location.replace(ALAMAT_MASUK()); };
const api = (nama, badan) => panggil(nama, badan, { ambilToken, fetchFn });
const pesan = (jenis, teks) => { S.pesan = teks ? { jenis, teks } : null; };
function galatKe(g) { const k = kunciGalat(g.kode); pesan("galat", t(k, isiGalat(g))); }

// ---------- data ----------
async function muat() {
  S.galatMuat = false;
  try { S.data = await api("absenRiwayatSaya", {}); } catch (e) { S.galatMuat = true; if (e instanceof GalatAbsen) galatKe(e); else pesan("galat", t("galat.umum")); }
  gambar();
}
const hariIniWib = () => new Date(Date.now() + 7 * 3600_000).toISOString().slice(0, 10);
async function muatTim() { // foto hanya ada pada permintaan tanggal tunggal (kontrak)
  try { S.tim = await api("absenTimDepo", { tanggal: hariIniWib() }); } catch (e) { S.tim = null; if (e instanceof GalatAbsen) galatKe(e); }
  gambar();
}

// ---------- kamera dan lokasi ----------
async function bukaKamera() {
  tutupKamera(); pesan(null);
  try {
    S.kam = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user", width: { ideal: 1280 }, height: { ideal: 1280 } }, audio: false });
    S.foto = null;
  } catch (e) { pesan("galat", t("absen.kamera_galat")); }
  gambar();
}
function tutupKamera() { if (S.kam) S.kam.getTracks().forEach((x) => x.stop()); S.kam = null; }
function ambilFoto(video) { // foto asli, tidak dicermin; jumlah piksel dipertahankan
  const k = document.createElement("canvas"); k.width = video.videoWidth; k.height = video.videoHeight;
  k.getContext("2d").drawImage(video, 0, 0); S.foto = k; tutupKamera(); gambar();
}
const lokasi = () => new Promise((ok, gagal) => navigator.geolocation
  ? navigator.geolocation.getCurrentPosition((p) => ok({ lat: p.coords.latitude, lng: p.coords.longitude, akurasi: Math.round(p.coords.accuracy) }), gagal, { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 })
  : gagal(new Error("tak ada")));

// ---------- kirim absen ----------
function jenisBerikut() { const h = S.data && S.data.hariIni; return !h || !h.masuk ? "masuk" : !h.pulang ? "pulang" : null; }
async function kirim(awal = false) {
  const jenis = jenisBerikut(); if (!jenis || !S.foto || S.sibuk) return;
  S.sibuk = true; pesan("info", t("absen.membaca_lokasi")); gambar();
  try {
    let pos; try { pos = await lokasi(); } catch (e) { pesan("galat", t("absen.lokasi_galat")); return; }
    pesan("info", t("absen.mengirim")); gambar();
    const foto = await kompresKanvas(S.foto);
    // idKlien sama saat mengulang percobaan yang gagal jaringan/server; baru bila foto atau jenis berganti
    if (!S.percobaan || S.percobaan.jenis !== jenis || S.percobaan.awal !== awal) S.percobaan = { id: idKlien(), jenis, awal };
    const h = await api("absenCatat", { idKlien: S.percobaan.id, jenis, lat: pos.lat, lng: pos.lng, akurasi: pos.akurasi, foto, ...(awal ? { awal: true } : {}) });
    S.percobaan = null; S.foto = null; S.kodeGalat = null; S.konfirmasiAwal = false; S.dinas = false;
    pesan("ok", jenis === "pulang" ? t(h.pulangStatus === "awal" ? "absen.ok_pulang_awal" : "absen.ok_pulang")
      : h.status === "dinas" ? t("absen.ok_dinas") : h.terlambat ? t("absen.ok_telat", { menit: h.telatMenit }) : t("absen.ok_tepat"));
    await muat();
  } catch (e) {
    if (e instanceof GalatAbsen) {
      if (!bolehUlangSama(e.kode)) S.percobaan = null;
      if (e.kode === "PULANG_AWAL") S.konfirmasiAwal = true;
      S.kodeGalat = e.kode; galatKe(e);
    } else pesan("galat", t("galat.umum"));
  } finally { S.sibuk = false; gambar(); }
}

// ---------- tampilan ----------
function bingkaiKamera(...anak) {
  const b = el("div", { kelas: "ab-kamera" }, ...anak);
  b.append(svg({ vb: "0 0 300 400" }, '<ellipse cx="150" cy="168" rx="62" ry="78"/><path d="M28 392 C34 300 80 262 150 262 C220 262 266 300 272 392"/>', "bingkai"));
  const p = el("div", { kelas: "petunjuk" }, t("absen.petunjuk")); b.append(p); return b;
}
function kartuKamera() {
  const jenis = jenisBerikut();
  const c = el("div", { kelas: "ab-kartu" });
  if (S.kam) {
    const v = el("video", { playsinline: true, muted: true, autoplay: true }); v.srcObject = S.kam; v.muted = true;
    c.append(bingkaiKamera(v), el("div", { kelas: "ab-aksi" }, tombol("absen.selfie", "utama", () => ambilFoto(v))));
  } else if (S.foto) {
    const k = el("div", { kelas: "ab-kamera" }); const prev = document.createElement("canvas"); prev.width = S.foto.width; prev.height = S.foto.height; prev.getContext("2d").drawImage(S.foto, 0, 0); k.append(prev);
    c.append(k, el("div", { kelas: "ab-aksi" },
      tombol(S.sibuk ? "absen.mengirim" : S.kodeGalat && S.percobaan ? "absen.coba" : "absen.kirim", "utama", () => kirim(false), { disabled: S.sibuk }),
      tombol("absen.ulang", "kecil", () => { S.percobaan = null; S.kodeGalat = null; S.konfirmasiAwal = false; bukaKamera(); }, { disabled: S.sibuk })));
  } else c.append(el("div", { kelas: "ab-aksi" }, tombol(jenis === "pulang" ? "absen.btn_pulang" : "absen.btn_masuk", "utama", bukaKamera)));
  return c;
}
function viewAbsen() {
  const d = S.data, f = document.createDocumentFragment();
  if (!d) return f;
  const jd = d.jadwal;
  f.append(el("div", { kelas: "ab-kartu" }, el("p", { kelas: "ab-bantu" }, t("absen.jadwal")),
    el("b", {}, jd ? t("absen.shift", { n: jd.shift, mulai: jd.mulai, selesai: jd.selesai }) : t("absen.tanpa_shift")),
    !jd ? el("p", { kelas: "ab-bantu" }, t("absen.tanpa_shift_sub")) : null,
    d.hariIni && d.hariIni.masuk ? el("p", { kelas: "ab-bantu" }, t("absen.catat_masuk", { jam: d.hariIni.masuk.jamWib }) + (d.hariIni.pulang ? " · " + t("absen.catat_pulang", { jam: d.hariIni.pulang.jamWib }) : "")) : null));
  if (!jd && !d.bisaAbsen) return f;
  if (d.bisaAbsen && jenisBerikut()) f.append(kartuKamera());
  else if (d.hariIni && d.hariIni.pulang) f.append(el("div", { kelas: "ab-pesan ok" }, t("absen.selesai")));
  if (S.konfirmasiAwal && S.foto) f.append(el("div", { kelas: "ab-aksi" }, tombol("absen.konfirmasi", "utama", () => { S.konfirmasiAwal = false; kirim(true); }), tombol("absen.batal", "kecil", () => { S.konfirmasiAwal = false; gambar(); })));
  if (S.kodeGalat === "DI_LUAR_ZONA" && !S.dinas) f.append(el("div", { kelas: "ab-aksi" }, tombol("absen.dinas_tawar", "kecil", () => { S.dinas = true; gambar(); })));
  if (S.dinas) f.append(formDinas());
  return f;
}
function formDinas() {
  const F = (id, kunci, atr = {}) => el("div", { kelas: "field" }, el("label", { for: id }, t(kunci)), el("input", { id, maxlength: 200, ...atr }));
  const form = el("form", { kelas: "ab-kartu ab-form", novalidate: true });
  const jenis = el("select", { id: "dl-jenis" }, ...[["customer", "absen.dinas_customer"], ["vendor", "absen.dinas_vendor"], ["lainnya", "absen.dinas_lain"]].map(([v, k]) => el("option", { value: v }, t(k))));
  const lamp = el("input", { id: "dl-lamp", type: "file", multiple: true, accept: "image/jpeg,image/png,image/webp,application/pdf" });
  form.append(el("h2", {}, t("absen.dinas_judul")), el("p", { kelas: "ab-bantu" }, t("absen.dinas_info")),
    el("div", { kelas: "field" }, el("label", { for: "dl-jenis" }, t("absen.dinas_jenis")), jenis),
    F("dl-nama", "absen.dinas_nama", { required: true }), F("dl-kontak", "absen.dinas_kontak", { required: true }), F("dl-hp", "absen.dinas_hp", { type: "tel", inputmode: "tel", required: true }),
    F("dl-alamat", "absen.dinas_alamat", { required: true }), F("dl-butuh", "absen.dinas_butuh", { required: true }), F("dl-alasan", "absen.dinas_alasan", { required: true }),
    el("div", { kelas: "field" }, el("label", { for: "dl-lamp" }, t("absen.dinas_lampiran")), lamp),
    el("div", { kelas: "ab-aksi" }, el("button", { type: "submit", kelas: "ab-btn utama" }, t("absen.dinas_kirim")), tombol("absen.batal", "kecil", () => { S.dinas = false; gambar(); })));
  form.addEventListener("submit", async (ev) => {
    ev.preventDefault();
    const v = (i) => document.getElementById(i).value.trim(), berkas = [...lamp.files];
    if (!["dl-nama", "dl-kontak", "dl-hp", "dl-alamat", "dl-butuh", "dl-alasan"].every(v)) { pesan("galat", t("absen.g.DATA_TIDAK_VALID")); return gambar(); }
    if (!lampiranSah(berkas)) { pesan("galat", t("absen.dinas_lampiran_besar")); return gambar(); }
    let pos = { lat: 0, lng: 0 }; try { pos = await lokasi(); } catch (e) { /* koordinat opsional bagi pengajuan; server memeriksa */ }
    try {
      const lampiran = await Promise.all(berkas.map(async (f) => ({ nama: f.name.slice(0, 80), base64: await bacaBase64(f) })));
      const r = await api("absenDinasLuarAjukan", { idKlien: idKlien(), tanggal: new Date(Date.now() + 7 * 3600_000).toISOString().slice(0, 10), jenisTujuan: v("dl-jenis") || jenis.value, namaTujuan: v("dl-nama"), kontakNama: v("dl-kontak"), kontakHp: v("dl-hp"), alamat: v("dl-alamat"), lat: pos.lat, lng: pos.lng, kebutuhan: v("dl-butuh"), alasan: v("dl-alasan"), ...(lampiran.length ? { lampiran } : {}) });
      S.dinas = false; pesan("ok", t("absen.dinas_ok", { status: t(r.status === "disetujui" ? "absen.dinas_disetujui" : "absen.dinas_menunggu") }));
    } catch (e) { if (e instanceof GalatAbsen) galatKe(e); else pesan("galat", t("galat.umum")); }
    gambar();
  });
  return form;
}

const WARNA = { tepat: "var(--success)", terlambat: "var(--danger)", dinas: "var(--accent)", tdk: "var(--muted)" };
function donat(seg) {
  const R = 40, C = 2 * Math.PI * R, n = seg.reduce((a, x) => a + x[0], 0) || 1; let o = 0, m = "";
  for (const [v, w] of seg) { const l = v / n * C; m += `<circle cx="60" cy="60" r="${R}" fill="none" stroke="${w}" stroke-width="16" stroke-dasharray="${l} ${C - l}" stroke-dashoffset="${-o}" transform="rotate(-90 60 60)"/>`; o += l; }
  const s = svg({ vb: "0 0 120 120", w: 120 }, `<circle cx="60" cy="60" r="${R}" fill="none" stroke="var(--border)" stroke-width="16"/>${m}`);
  const tx = (y, uk, w, ft, k) => { const e = document.createElementNS(SVG, "text"); e.setAttribute("x", 60); e.setAttribute("y", y); e.setAttribute("text-anchor", "middle"); e.setAttribute("font-size", uk); e.setAttribute("font-weight", w); e.setAttribute("fill", ft); e.textContent = k; return e; };
  s.append(tx(58, 22, 800, "var(--text)", seg.reduce((a, x) => a + x[0], 0)), tx(76, 11, 400, "var(--muted)", t("absen.hari"))); s.removeAttribute("aria-hidden"); s.setAttribute("role", "img"); s.setAttribute("aria-label", t("absen.komposisi")); return s;
}
const kelasStatus = (s) => s === "tepat" ? "ok" : s === "terlambat" || s === "tidak_hadir" ? "bad" : "";
function viewSaya() {
  const d = S.data, f = document.createDocumentFragment(); if (!d) return f;
  const r = d.ringkasan || {};
  const kpi = [["absen.kpi_hadir", r.hadir], ["absen.kpi_telat", r.terlambat], ["absen.kpi_dinas", r.dinas], ["absen.kpi_tdk", r.tidakHadir], ["absen.kpi_awal", r.pulangAwal]];
  f.append(el("div", { kelas: "ab-kpi" }, kpi.map(([k, n]) => el("div", {}, el("b", {}, n ?? 0), el("small", {}, t(k))))));
  const seg = [[r.hadir || 0, WARNA.tepat, "absen.kpi_hadir"], [r.terlambat || 0, WARNA.terlambat, "absen.kpi_telat"], [r.dinas || 0, WARNA.dinas, "absen.kpi_dinas"], [r.tidakHadir || 0, WARNA.tdk, "absen.kpi_tdk"]];
  f.append(el("div", { kelas: "ab-kartu" }, el("h2", {}, t("absen.komposisi")), el("div", { kelas: "ab-inf" }, donat(seg.map((x) => [x[0], x[1]])),
    el("div", { kelas: "ab-lg" }, seg.map((x) => el("div", {}, el("i", { style: "background:" + x[1] }), t(x[2]), el("b", {}, x[0])))))));
  const rw = (d.riwayat || []).slice(0, 14).reverse(); // terlama ke terbaru
  if (rw.length) f.append(el("div", { kelas: "ab-kartu" }, el("h2", {}, t("absen.tren")), el("div", { kelas: "ab-batang", role: "img", "aria-label": t("absen.tren") },
    rw.map((x) => el("span", { style: `height:${Math.min(100, 12 + (x.telatMenit || 0) * 2)}%;background:${x.status === "terlambat" ? WARNA.terlambat : x.status === "dinas" ? WARNA.dinas : x.status === "tepat" ? WARNA.tepat : WARNA.tdk}`, title: x.tanggal })))));
  f.append(el("h2", { style: "font-size:15px" }, t("absen.riwayat")));
  if (!d.riwayat || !d.riwayat.length) f.append(el("p", { kelas: "ab-bantu" }, t("absen.kosong")));
  for (const x of d.riwayat || []) f.append(el("div", { kelas: "ab-baris" }, el("div", {}, el("b", {}, x.tanggal), el("small", {}, t("absen.masuk_pulang", { masuk: x.masuk ? x.masuk.jamWib : "–", pulang: x.pulang ? x.pulang.jamWib : "–" }))), el("span", { kelas: "ab-tag " + kelasStatus(x.status) }, t("absen.st." + x.status))));
  return f;
}
function viewTim() {
  const d = S.tim, f = document.createDocumentFragment();
  f.append(el("div", { kelas: "ab-pesan" }, t("absen.tim_info")));
  if (!d) return f;
  const a = d.anggota || [], r = d.ringkasan || {};
  const tot = a.length || 1, bagian = [["tepat", WARNA.tepat], ["terlambat", WARNA.terlambat], ["dinas", WARNA.dinas]];
  f.append(el("div", { kelas: "ab-kartu" }, el("h2", {}, t("absen.tim_ringkas")), el("div", { kelas: "ab-tumpuk", role: "img", "aria-label": t("absen.tim_ringkas") }, bagian.map(([k, w]) => el("span", { style: `width:${(r[k] || 0) / tot * 100}%;background:${w}` }))),
    el("div", { kelas: "ab-lg" }, [["tepat", "ok"], ["terlambat", "bad"], ["dinas", ""], ["belum", ""], ["tidakHadir", "bad"]].map(([k]) => el("div", {}, t("absen.st." + (k === "tidakHadir" ? "tidak_hadir" : k)), el("b", {}, r[k] || 0))))));
  f.append(el("h2", { style: "font-size:15px" }, t("absen.tim_judul")));
  if (!a.length) f.append(el("p", { kelas: "ab-bantu" }, t("absen.tim_kosong")));
  for (const m of a) {
    const foto = m.masuk && m.masuk.foto && tautanFoto(m.masuk.foto.t);
    f.append(el("div", { kelas: "ab-baris" }, el("div", {}, el("b", {}, m.nama), el("small", {}, `${t("absen.shift", { n: m.shift, mulai: "", selesai: "" }).replace(" · –", "")}${m.masuk ? " · " + t("absen.catat_masuk", { jam: m.masuk.jamWib }) : ""}`)),
      foto ? el("a", { href: foto, target: "_blank", rel: "noopener noreferrer", kelas: "ab-tag" }, t("absen.foto")) : null, el("span", { kelas: "ab-tag " + kelasStatus(m.status) }, t("absen.st." + m.status))));
  }
  return f;
}

function tabs() { return [["absen", "clock", "absen.tab_absen"], ["saya", "chart", "absen.tab_saya"], ...(S.peran === "head" ? [["tim", "users", "absen.tab_tim"]] : [])]; }
function gambar() {
  if (!S.peran) return;
  nav.replaceChildren(...tabs().map(([id, ik, k]) => el("button", { type: "button", kelas: "ab-tab", "aria-current": S.tab === id ? "page" : false, onclick: () => { S.tab = id; pesan(null); tutupKamera(); if (id === "tim") muatTim(); else gambar(); } }, ikon(ik), t(k))));
  const bagian = [];
  if (S.pesan) bagian.push(el("div", { kelas: "ab-pesan " + S.pesan.jenis, role: S.pesan.jenis === "galat" ? "alert" : "status" }, S.pesan.teks));
  if (S.galatMuat) bagian.push(tombol("absen.coba", "kecil", muat));
  else bagian.push(S.tab === "absen" ? viewAbsen() : S.tab === "saya" ? viewSaya() : viewTim());
  isi.replaceChildren(...bagian);
}
document.addEventListener("bahasa-berubah", () => { if (S.pesan && S.pesan.jenis !== "info") S.pesan = null; gambar(); });

// ---------- mulai ----------
terapkan(); pasangSakelar();
addEventListener("pageshow", (e) => { if (e.persisted) location.reload(); });
document.getElementById("keluar").addEventListener("click", async () => { tutupKamera(); try { if (auth) await signOut(auth); } finally { kePintu(); } });

async function jalan(peran, nama) {
  S.peran = peran; document.getElementById("ab-nama").textContent = nama || "";
  if (!WAJIB.includes(peran)) { isi.replaceChildren(el("div", { kelas: "ab-kartu" }, el("p", {}, t("absen.tdk_wajib")), el("a", { href: "app.html" }, t("absen.kembali")))); nav.replaceChildren(); return; }
  await muat();
}
if (skenario) { // pratinjau lokal: tanpa Firebase dan tanpa ISL HUB
  fetchFn = buatFetchTiruan(skenario); ambilToken = async () => "tiruan"; await jalan(q.get("peran") || "krani", "Akun Contoh");
} else if (!ABSEN_AKTIF) {
  isi.replaceChildren(el("div", { kelas: "ab-kartu" }, el("p", {}, t("absen.belum_aktif")), el("a", { href: "app.html" }, t("absen.kembali"))));
} else {
  const f = await mulai(); auth = f.auth; fetchFn = undefined;
  ambilToken = (paksa) => auth.currentUser.getIdToken(paksa);
  let siap = false;
  onAuthStateChanged(auth, async (user) => {
    if (!user) { kePintu(); return; }
    if (siap) return; siap = true;
    try {
      const s = await getDoc(doc(f.db, "users", user.uid));
      if (!s.exists() || s.data().aktif !== true) throw new Error("nonaktif");
      await jalan(s.data().role, s.data().nama || "");
    } catch (e) { try { await signOut(auth); } finally { kePintu(); } }
  });
}
