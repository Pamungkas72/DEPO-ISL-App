// Lembar IR masuk, A5 landscape (docs/kesepakatan/cetak-ir.md, acuan tampilan docs/prototipe/cetak-ir-c.html).
import { t } from "./bahasa.js";
import { DENAH } from "./cetak-ir-denah.js";
import qrcode from "./qr.js";

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
export const JENIS = (tipe) => ({ RF: "rf", TNK: "tk", FLT: "fr" }[tipe] || "dry");
const NAMA_TIPE = { DRY: "Dry", HQ: "HC", RF: "Reefer", TNK: "ISO Tank", FLT: "Flat Rack" };
const SISI6 = ["depan", "belakang", "kiri", "kanan", "trukDepan", "trukSamping"];
const KODE = ["B", "M", "Br", "S", "H", "C", "D", "T", "L", "F", "O"];
const PER_LANJUTAN = 6;

/** Halaman 1 memuat foto pertama D1 dan D2; semua foto lain ke lanjutan, urut nomor temuan. */
export function bagiFoto(temuan) {
  const semua = temuan.flatMap((x, i) => (x.foto?.length ? x.foto : [""]).map((f, j) => ({ no: i + 1, x, f, utama: i < 2 && j === 0 })));
  const sisa = semua.filter((k) => !k.utama), lanjut = [];
  for (let i = 0; i < sisa.length; i += PER_LANJUTAN) lanjut.push(sisa.slice(i, i + PER_LANJUTAN));
  return { utama: semua.filter((k) => k.utama), lanjut };
}

export function qrSvg(teks) {
  const q = qrcode(0, "M"); q.addData(teks); q.make();
  const n = q.getModuleCount();
  let d = "";
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) d += `M${x + 1} ${y + 1}h1v1h-1z`;
  return `<svg class="ir-qr" viewBox="0 0 ${n + 2} ${n + 2}" shape-rendering="crispEdges"><path d="${d}"/></svg>`;
}

const gambar = (url) => (url ? `<img src="${esc(url)}" alt="">` : `<span>${t("cir.tanpafoto")}</span>`);
const kartu = ({ no, x, f }, url) => `<div class="ir-kartu"><div class="ir-kh"><b class="ir-d">D${no}</b><b class="ir-nm">${esc(x.kode)} · ${KODE.includes(x.kode) ? t("k.kr." + x.kode) : ""}</b><span>${esc(t("k.ss." + x.sisi))}</span></div><div class="ir-foto">${gambar(url[f])}</div>${x.ket ? `<p>${esc(x.ket)}</p>` : ""}</div>`;

function legenda(dipakai) {
  const urut = [...KODE].sort((a, b) => t("k.kr." + a).localeCompare(t("k.kr." + b)));
  const sel = urut.map((k) => `<div class="${dipakai.has(k) ? "on" : ""}"><b>${k}</b><span>${t("k.kr." + k)}</span></div>`).join("");
  return `<div class="ir-lg"><h4 class="${dipakai.size ? "" : "tengah"}"><span>${t("cir.kode")}</span>${dipakai.size ? `<em><i></i>${t("cir.ttemuan")}</em>` : ""}</h4><div class="ir-lgg">${sel}${urut.length % 2 ? "<div></div>" : ""}</div></div>`;
}

/**
 * d: {nomor, ukuran, tipe, seal, lokasi, sopir, nopol, tglMasuk, jamMasuk, ir:{nomor, waktu "YYYY-MM-DD HH:mm", oleh}, temuan[]}
 * o: {logo, url: {idFoto: src}, sisi: {depan: src}, tautan}
 */
export function halamanIR(d, o) {
  const tem = d.temuan || [], ada = tem.length > 0, url = o.url || {}, jenis = JENIS(d.tipe);
  const { utama, lanjut } = bagiFoto(tem), n = 1 + lanjut.length, qr = qrSvg(o.tautan);
  const [tglIr, jamIr] = String(d.ir.waktu || "").split(" "), tg = (s) => (s ? s.split("-").reverse().join("/") : "");
  const kepala = `<div class="ir-h"><img src="${esc(o.logo)}" alt="ISL"><div><small>PT INDO SUKSES LOGISTIK · DEPO ISL</small><b>${t("cir.judul")}</b></div><div class="ir-no">${t("cir.no")} <b>${esc(d.ir.nomor)}</b><br>${tg(tglIr)} · ${esc(jamIr)}</div>${qr}</div>`;
  const kaki = (x) => `<div class="ir-ft">${esc(t("cir.kaki", { no: d.ir.nomor, x, n }))}</div>`;
  const masuk = [d.tglMasuk && d.tglMasuk !== tglIr ? tg(d.tglMasuk).slice(0, 5) : "", d.jamMasuk].filter(Boolean).join(" ");
  const data = [["tipe", `${d.ukuran || ""}' ${NAMA_TIPE[d.tipe] || d.tipe || "Dry"}`], ["seal", d.seal], ["lokasi", d.lokasi], ["masuk", masuk], ["nopol", d.nopol], ["sopir", d.sopir], ["periksa", d.ir.oleh]];
  const pita = `<div class="ir-pita${ada ? "" : " lega"}"><b class="ir-nk">${esc(d.nomor)}</b><div class="ir-data">${data.map(([k, v]) => `<div><small>${t("cir." + k)}</small><b>${esc(v || "–")}</b></div>`).join("")}</div>${ada ? `<div class="ir-pil"><b>${t("cir.ntemuan", { n: tem.length })}</b></div>` : ""}</div>`;
  const denah = DENAH[jenis].map(([sisi, label, svg]) => {
    const nomor = tem.map((x, i) => ((x.sisi === "pintu" ? "belakang" : x.sisi) === sisi ? `D${i + 1}` : "")).filter(Boolean);
    return `<div class="ir-v"><b>${t("cir.d." + label)}</b>${nomor.length ? `<i>${nomor.join(" ")}</i>` : ""}<svg viewBox="0 0 222 78" preserveAspectRatio="none">${svg}</svg></div>`;
  }).join("");
  const kiri = `<div class="ir-lab">${t("cir.denah")}</div><div class="ir-denah">${denah}</div><div class="ir-lab">${t(ada ? "cir.temuan" : "cir.foto6")}</div>${ada
    ? `<div class="ir-dua">${utama.map((k) => kartu(k, url)).join("")}</div>`
    : `<div class="ir-enam">${SISI6.map((s) => `<div class="ir-foto">${gambar((o.sisi || {})[s])}<b>${t("cir.s." + s)}</b></div>`).join("")}</div>`}`;
  const kanan = `<table><tr><th>${t("cir.komponen")}</th><th>${t("cir.baik")}</th><th>${t("cir.rusak")}</th></tr>${t("cir.k." + jenis).split("|").map((x) => `<tr><td>${x}</td><td></td><td></td></tr>`).join("")}</table>${legenda(new Set(tem.map((x) => x.kode)))}`;
  const ttd = ["krani", "driver", "admin"].map((k) => `<div><b>${t("cir.ttd." + k)}</b><span>${t("cir.nama")}</span></div>`).join("");
  return `<div class="ir">${kepala}${pita}<div class="ir-tengah"><div class="ir-l">${kiri}</div><div class="ir-r">${kanan}</div></div><div class="ir-ttd">${ttd}</div>${kaki(1)}</div>` +
    lanjut.map((hal, i) => `<div class="ir">${kepala}<div class="ir-lab">${esc(t("cir.lanjut", { no: d.nomor }))}</div><div class="ir-grid">${hal.map((k) => kartu(k, url)).join("")}</div>${kaki(i + 2)}</div>`).join("");
}

// Muat data + foto (hanya staf; aturan Storage yang menegakkan), lalu cetak.
export async function cetakIR(fid, { logo }) {
  const [{ muatIR }, { bacaBerkas }, { mulai }, { cetakHalaman }] = await Promise.all([import("./kontainer-data.js"), import("./unggah.js"), import("./firebase.js"), import("./cetak.js")]);
  const { d, photos } = await muatIR(fid), { storage } = await mulai(), buat = [], url = {}, sisi = {};
  const ambil = async (p) => { const u = URL.createObjectURL(await bacaBerkas(storage, p.path)); buat.push(u); return u; };
  const buang = () => buat.forEach((u) => URL.revokeObjectURL(u));
  try {
    const perlu = new Set((d.temuan || []).flatMap((x) => x.foto || []));
    await Promise.all(photos.filter((p) => perlu.has(p.id)).map(async (p) => { url[p.id] = await ambil(p); }));
    if (!(d.temuan || []).length) await Promise.all(SISI6.map(async (s) => { const p = photos.find((x) => x.arah === "masuk" && x.sisi === s); if (p) sisi[s] = await ambil(p); }));
    await cetakHalaman(halamanIR(d, { logo, url, sisi, tautan: `${location.origin}/app#k=${encodeURIComponent(fid)}` }), { judul: d.ir.nomor, selesai: buang });
  } catch (e) { buang(); throw e; }
}
