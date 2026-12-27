// Cetak dokumen lewat jendela cetak peramban: DOM dirender ke #cetak, @page diatur dinamis (tanpa popup, tanpa skrip inline).
// Bon muat dan karcis bongkar: A5 landscape, operasional (tanpa kop penuh), bingkai U. Laporan: A4 portrait. Teks datang dari pemanggil (kamus).
const esc = (s) => String(s == null ? "" : s).replace(/&(?!(?:amp|lt|gt|quot|#39);)/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

function pasang() {
  let el = document.getElementById("cetak");
  if (!el) { el = document.createElement("div"); el.id = "cetak"; el.setAttribute("aria-hidden", "true"); document.body.appendChild(el); }
  let st = document.getElementById("pgcetak");
  if (!st) { st = document.createElement("style"); st.id = "pgcetak"; document.head.appendChild(st); }
  return { el, st };
}
function cetak(html, { ukuran, judul, kaki, margin, selesai }) {
  const { el, st } = pasang();
  el.innerHTML = html;
  const bersihKaki = (x) => String(x).replace(/["\\\n]/g, "");
  const isiKaki = kaki ? `"${bersihKaki(kaki.awal)}" counter(page) "/" counter(pages)` : `"PT Indo Sukses Logistik · ${bersihKaki(judul)} · " counter(page) "/" counter(pages)`;
  st.textContent = `@page{size:${ukuran};margin:${margin || (ukuran.startsWith("A4") ? "14mm 12mm 16mm" : "0")};${ukuran.startsWith("A4") ? `@bottom-center{content:${isiKaki};font:8pt sans-serif;color:#555}` : ""}}`;
  const bersih = () => { document.body.classList.remove("mencetak"); el.innerHTML = ""; window.removeEventListener("afterprint", bersih); selesai && selesai(); };
  window.addEventListener("afterprint", bersih);
  document.body.classList.add("mencetak");
  // tunggu gambar (logo, foto) selesai didekode supaya tidak tercetak kosong
  return Promise.all([...el.querySelectorAll("img")].map((i) => (i.decode ? i.decode().catch(() => {}) : null))).then(() => { setTimeout(() => window.print(), 80); });
}

/** Lembar A5 landscape tanpa margin peramban (IR); `selesai` dipanggil sesudah dialog cetak ditutup. */
export const cetakHalaman = (html, { judul, selesai }) => cetak(html, { ukuran: "A5 landscape", judul, selesai });

const ttd = (judul) => `<div class="tt"><div class="tk"></div><div>${esc(judul)}</div></div>`;
const baris = (k, v) => `<div class="kv"><span>${esc(k)}</span><b>${esc(v || "–")}</b></div>`;
function halaman({ logo, judul, nomor, isi, ttdList, kaki, rangkap }) {
  return `<section class="pg"><div class="ub atas"><i></i></div><div class="ub bawah"><i></i></div>
<header class="hdr"><img src="${logo}" alt="ISL"><div><h1>${esc(judul)}</h1><div class="no">No. ${esc(nomor)}${rangkap ? ` · ${esc(rangkap)}` : ""}</div></div></header>
<main class="isi">${isi}</main><div class="ttr">${ttdList.map(ttd).join("")}</div><footer class="kaki">${esc(kaki)}</footer></section>`;
}

/** Bon muat: satu halaman A5 per bon (maks 2 kontainer per bon). T = fungsi terjemah; rows = baris kontainer (data keluar). */
export function cetakBon(bon, rows, { t, logo, lang }) {
  const peta = new Map(rows.map((r) => [r.fid, r]));
  const hal = bon.map((b) => {
    const L = b.ids.map((i) => peta.get(i)).filter(Boolean), r0 = L[0] || {};
    const isi = L.map((r) => `<div class="blok"><div class="kt">${esc(r.no)}</div><div class="g">${baris(t("pr.size"), `${r.sz}' ${r.tp}`)}${baris(t("pr.cu"), r.cuN)}${baris(t("pr.out"), `${r.dout || ""} ${r.tout || ""}`)}${baris(t("pr.tk"), r.tk)}${baris(t("pr.plo"), r.plo)}${baris(t("pr.drv"), r.drv)}</div></div>`).join("") + (r0.note ? baris(t("pr.note"), r0.note) : "");
    return halaman({ logo, judul: t("pr.bm"), nomor: b.nomor, isi, ttdList: [t("pr.t.isl"), t("pr.t.drv"), t("pr.t.alat")], kaki: `PT Indo Sukses Logistik · ${t("pr.bm")} No. ${b.nomor} · ${t("pr.hal")} 1/1` });
  }).join("");
  cetak(hal, { ukuran: "A5 landscape", judul: t("pr.bm") });
}

/** Karcis bongkar: per kontainer, sebanyak m rangkap (1 ISL arsip, 2 driver, 3 alat/operator). */
export function cetakKarcis(rows, m, { t, logo }) {
  const tujuan = [t("kc.c1"), t("kc.c2"), t("kc.c3")];
  const hal = rows.flatMap((r) => Array.from({ length: m }, (_, i) => halaman({
    logo, judul: t("pr.kc"), nomor: r.no, rangkap: `${t("pr.rk")} ${i + 1}/${m} · ${tujuan[i] || ""}`,
    isi: `<div class="blok"><div class="kt">${esc(r.no)}</div><div class="g">${baris(t("pr.size"), `${r.sz}' ${r.tp}`)}${baris(t("pr.cu"), r.cuN)}${baris(t("pr.in"), `${r.din || ""} ${r.tin || ""}`)}${baris(t("pr.tk"), r.tk)}${baris(t("pr.pl"), r.pl)}${baris(t("pr.drv"), r.drv)}${baris(t("pr.pos"), r.pos)}${baris(t("pr.seal"), r.seal)}</div></div>${r.note ? baris(t("pr.note"), r.note) : ""}`,
    ttdList: [t("pr.t.isl"), t("pr.t.drv"), t("pr.t.alat")], kaki: `PT Indo Sukses Logistik · ${t("pr.kc")} ${r.no} · ${t("pr.hal")} ${i + 1}/${m}`,
  })));
  cetak(hal.join(""), { ukuran: "A5 landscape", judul: t("pr.kc") });
}

/** Laporan A4: daftar kontainer dikelompokkan per pemilik. kolom: [[kunci, judul]]. */
export function cetakLaporan(rows, { t, judul, periode, kolom }) {
  const grup = new Map();
  rows.forEach((r) => { if (!grup.has(r.cuN)) grup.set(r.cuN, []); grup.get(r.cuN).push(r); });
  const th = kolom.map((k) => `<th>${esc(k[1])}</th>`).join("");
  const body = [...grup].map(([n, L]) => `<h3>${esc(n)} <small>(${L.length})</small></h3><table><thead><tr>${th}</tr></thead><tbody>${L.map((r) => `<tr class="${r._lewat ? "lw" : ""}">${kolom.map((k) => `<td>${esc(r[k[0]])}</td>`).join("")}</tr>`).join("")}</tbody></table>`).join("");
  cetak(`<section class="lap"><h1>${esc(judul)}</h1><div class="per">${esc(periode)} · ${rows.length}</div>${body}</section>`, { ukuran: "A4 portrait", judul });
}

/** PDF P2 (formal, A4): kop ISL penuh, bingkai tiap halaman, per pemilik dengan subtotal. d dari susunPdf; teks (judul, kolom, catatan) dari pemanggil. Kaki: "PT Indo Sukses Logistik · <judul> No. <nomor> · Hal x/n". */
export function cetakDaftarDepo(d, { judul, kolom, catatan, hal, logo, merek, sub }) {
  const th = kolom.map((k) => `<th class="${k[2] || ""}">${esc(k[1])}</th>`).join("");
  const body = d.grup.map((g) => `<tr class="gh"><td colspan="${kolom.length}">${esc(g.nama)}</td></tr>${g.baris.map((r) => `<tr class="${r._lewat ? "yl" : ""}">${kolom.map((k) => `<td class="${k[2] || ""}">${esc(r[k[0]])}</td>`).join("")}</tr>`).join("")}<tr class="sb"><td colspan="${kolom.length}">${esc(g.subtotal)}</td></tr>`).join("");
  cetak(`<section class="p2"><div class="p2-bingkai"></div><header class="p2-kop"><img src="${logo}" alt="ISL"><div><b>${esc(merek)}</b><div>${esc(sub)}</div></div></header>
<h1 class="p2-jd">${esc(judul.toUpperCase())}</h1><div class="p2-mt">${esc(d.customer)} · ${esc(d.periode)}</div>
<table class="p2-tb"><thead><tr>${th}</tr></thead><tbody>${body}</tbody></table><p class="p2-cat">${esc(catatan)}</p></section>`,
  { ukuran: "A4 portrait", judul, kaki: { awal: `${merek} · ${judul} No. ${d.nomor} · ${hal} ` }, margin: "16mm 14mm 18mm" });
}
