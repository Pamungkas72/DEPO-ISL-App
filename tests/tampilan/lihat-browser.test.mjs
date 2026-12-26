// Uji peramban halaman tautan customer (lihat.html) dengan API tiruan (lihat-tiruan.mjs, data fiktif). Dilewati bila Playwright tidak ada.
import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { createServer } from "node:http";
import { readFileSync, existsSync, statSync } from "node:fs";
import { extname, join } from "node:path";
import { kodeApiTiruan, svgFoto } from "./lihat-tiruan.mjs";

let chromium = null;
try { ({ chromium } = createRequire(import.meta.url)("playwright")); } catch (e) { /* tanpa Playwright */ }
const opsi = { skip: chromium ? false : "Playwright tidak terpasang" };

const AKAR = new URL("../../public/", import.meta.url).pathname;
const MIME = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".png": "image/png" };
const TOKEN = "Ab1_-".repeat(8) + "xyz";
const SUMBER = readFileSync(new URL("./lihat-tiruan.mjs", import.meta.url), "utf8");
const KATA_ID = /\b(dan|yang|untuk|dengan|belum|sudah|tidak|silakan|coba|lagi|halaman|Anda|kembali|tautan|kontainer|hari|berlaku|tanggal|atau|dari|ini|semua|dokumen|foto|unduh|cari|jangan|bagikan|kosong|isi|ukuran|lama|tampilkan|batal|tutup|memuat|daftar|berkas|kirim|nomor|pilih|hapus|ajukan|permintaan|minggu|bulan|selamat|pagi|siang|sore|malam|ringkasan|rincian|perjalanan|kondisi|koreksi|masuk|keluar)\b/i;
// teks data fiktif (judul dokumen, temuan, nama barang) memang tidak diterjemahkan
const DATA = /Contoh|ABCU|Karcis|Laporan kondisi|Bon muat|Berita acara|Penyok|Lantai basah|Kain tekstil|Suku cadang|Perabot|Kemasan|\.jpg|\.pdf|tiruan0/;

let server, peramban, alamat;
async function mulai() {
  if (peramban) return;
  server = createServer((q, r) => {
    const p = decodeURIComponent(q.url.split("?")[0].split("#")[0]), f = join(AKAR, p === "/" ? "index.html" : p);
    if (!f.startsWith(AKAR) || !existsSync(f) || statSync(f).isDirectory()) { r.statusCode = 404; return r.end(); }
    r.setHeader("content-type", MIME[extname(f)] || "application/octet-stream"); r.end(readFileSync(f));
  });
  await new Promise((s) => server.listen(0, "127.0.0.1", s));
  alamat = "http://127.0.0.1:" + server.address().port;
  peramban = await chromium.launch();
}
test.after(async () => { if (peramban) await peramban.close(); if (server) server.close(); });

async function buka({ w = 1440, h = 900, bhs = "id", tema = "gelap", sk = {}, hash = true } = {}) {
  await mulai();
  const ctx = await peramban.newContext({ viewport: { width: w, height: h }, hasTouch: w < 720, isMobile: w < 720, acceptDownloads: true });
  const page = await ctx.newPage(), galat = [], ctrl = { tolak: () => false }; // ctrl.tolak(url) = true: tautan dijawab 403 (meniru kedaluwarsa)
  page.on("pageerror", (e) => galat.push("pageerror: " + e.message));
  page.on("console", (m) => { if (m.type() === "error") galat.push("console: " + m.text()); });
  await page.clock.install({ time: new Date("2026-12-22T10:00:00+07:00") });
  await page.addInitScript(([t, b, s]) => { localStorage.setItem("isl-tema", t); localStorage.setItem("depo-bahasa", b); globalThis.__SK = s; }, [tema, bhs, sk]);
  await page.route("**/js/lihat-api.js", (r) => r.fulfill({ contentType: "text/javascript", body: kodeApiTiruan(SUMBER) }));
  await page.route("**/__mock/**", (r) => (ctrl.tolak(new URL(r.request().url())) ? r.fulfill({ status: 403, body: "kedaluwarsa" }) : r.fulfill({ contentType: "image/svg+xml", body: svgFoto("foto tiruan") })));
  await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.fulfill({ status: 200, body: "" }));
  await page.goto(alamat + "/lihat.html" + (hash ? "#" + TOKEN : ""));
  return { page, ctx, galat, ctrl };
}
const panggilan = (page) => page.evaluate(() => globalThis.__PANGGIL || []);
const siap = (page) => page.waitForSelector("#lh-data:not(.hidden)");
// seluruh teks yang terlihat + atribut aksesibilitas (aria-label, placeholder, title), tanpa baris data fiktif
const teks = (page) => page.evaluate(() => {
  const a = [document.body.innerText];
  document.querySelectorAll("[aria-label],[placeholder],[title]").forEach((e) => a.push(e.getAttribute("aria-label") || "", e.getAttribute("placeholder") || "", e.getAttribute("title") || ""));
  document.querySelectorAll("dialog[open] *").forEach((e) => { if (e.children.length === 0) a.push(e.textContent); });
  return a.join("\n");
});
const periksaEn = async (page, label) => assert.doesNotMatch((await teks(page)).split("\n").filter((x) => !DATA.test(x)).join("\n"), KATA_ID, label);

test("peramban desktop: satu layar, kartu angka, teks berjalan, grafik, tabel 15 baris lalu Berikutnya", opsi, async () => {
  const { page, ctx, galat } = await buka();
  await siap(page);
  assert.equal(await page.locator(".kpi").count(), 4);
  assert.ok(await page.locator(".tkr").isVisible());
  assert.ok(!(await page.locator("#lh-kpa").isVisible())); // panah KPI hanya di HP
  assert.ok(await page.locator("#lh-grafik-dsk .pn").first().isVisible());
  assert.equal(await page.locator("tbody tr").count(), 15);
  assert.match(await page.locator("#lh-hitung").innerText(), /^52 dari 52 kontainer/);
  assert.ok(await page.evaluate(() => document.documentElement.scrollHeight <= innerHeight), "halaman tidak boleh bergulir di desktop");
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await page.click("[data-a=more]");
  assert.equal(await page.locator("tbody tr").count(), 30);
  assert.equal(await page.evaluate(() => location.hash), ""); // token dibuang dari alamat
  assert.deepEqual(galat, []); await ctx.close();
});
test("peramban desktop: cari umum, filter cepat, bar grafik, filter lama, drawer tanpa Status", opsi, async () => {
  const { page, ctx, galat } = await buka();
  await siap(page);
  const n = async () => (await page.locator("#lh-hitung").innerText()).match(/^(\d+) dari/)[1];
  await page.fill("#lh-cari", "DO-7113"); assert.equal(await n(), "1");
  await page.fill("#lh-cari", "kain"); assert.ok(+(await n()) > 3);
  await page.fill("#lh-cari", "zzzz"); assert.ok(await page.locator(".emp").isVisible());
  await page.click(".emp [data-a=reset]"); assert.equal(await n(), "52");
  await page.click("#lh-qk [data-v=depo]"); assert.equal(await n(), "13");
  await page.click("#lh-qk [data-v=keluar]"); assert.equal(await n(), "39");
  await page.click("#lh-qk [data-v=all]");
  await page.locator(".gr-hit[data-j=\"13\"][data-w=\"m\"]").dispatchEvent("click");
  assert.equal(await page.locator(".tg").count(), 1);
  await page.click(".tg button"); assert.equal(await page.locator(".tg").count(), 0);
  await page.click(".hb button[data-v=c]"); assert.equal(await n(), "4");
  await page.click(".tg button"); await page.click("#lh-qk [data-v=all]"); // bar lama ikut memilih Di depo; tombol cepat yang menampilkannya
  await page.click("#lh-fbtn");
  assert.ok(!(await page.locator("#lh-filter h5").allInnerTexts()).some((x) => /status/i.test(x)));
  await page.click("#lh-filter [data-k=ar][data-v=imp]"); await page.click("#lh-filter [data-k=uk][data-v=\"20\"]");
  assert.equal(await n(), "18");
  assert.deepEqual(galat, []); await ctx.close();
});
test("peramban: tanggal sebelum batas 3 bulan membuka dialog, form permintaan, lalu spanduk menunggu", opsi, async () => {
  const { page, ctx, galat } = await buka();
  await siap(page);
  await page.click("#lh-fbtn");
  await page.fill("#lh-filter [data-d=d1]", "2026-06-01"); await page.locator("#lh-filter [data-d=d1]").dispatchEvent("change");
  assert.equal(await page.locator("#lh-modal h2").innerText(), "Rentang lebih dari 3 bulan");
  await page.click("[data-a=limok]");
  await page.click("#lh-kirim"); assert.equal(await page.locator("#lh-modal [data-e]:not(:empty)").count(), 3);
  await page.fill("#lh-modal [name=nama]", "Budi Contoh"); await page.fill("#lh-modal [name=kontak]", "081200000000"); await page.fill("#lh-modal [name=teks]", "Perlu data lama");
  await page.click("#lh-kirim"); await page.waitForSelector("#lh-note .note");
  assert.match(await page.locator("#lh-note").innerText(), /menunggu persetujuan/);
  const kirim = await page.evaluate(() => globalThis.__MINTA);
  assert.equal(kirim.dari, "2026-06-01"); assert.ok(kirim.sampai >= kirim.dari); assert.equal(kirim.nama, "Budi Contoh");
  assert.deepEqual(galat, []); await ctx.close();
});
test("peramban: kartu angka, spanduk ditolak/disetujui, status keadaan galat dan tautan salah", opsi, async () => {
  let s = await buka({ sk: { data: { permintaan: { status: "ditolak", dari: "2026-03-01", sampai: "2026-06-01", alasanTolak: "Belum diperlukan" } } } });
  await siap(s.page); assert.match(await s.page.locator("#lh-note").innerText(), /ditolak: Belum diperlukan/); await s.ctx.close();
  s = await buka({ sk: { data: { rentang: { dari: "2026-03-01", sampai: "2026-06-01" }, permintaan: { status: "disetujui", dari: "2026-03-01", sampai: "2026-06-01" } }, } });
  await siap(s.page); assert.match(await s.page.locator("#lh-note").innerText(), /dibuka oleh admin depo/); await s.ctx.close();
  s = await buka({ sk: { galat: "not-found" } });
  await s.page.waitForSelector("#lh-galat:not(.hidden)"); assert.match(await s.page.locator("#lh-galat").innerText(), /tidak berlaku atau sudah kedaluwarsa/); await s.ctx.close();
  s = await buka({ hash: false });
  await s.page.waitForSelector("#lh-galat:not(.hidden)"); await s.ctx.close();
  s = await buka({ sk: { data: { jumlah: 0 } } });
  await siap(s.page); assert.match(await s.page.locator(".emp").innerText(), /Belum ada kontainer/); assert.deepEqual(s.galat, []); await s.ctx.close();
});
test("peramban HP: KPI tertutup bawaan, panah membuka, tanpa teks berjalan, kartu sama tinggi, tekan lama memilih", opsi, async () => {
  const { page, ctx, galat } = await buka({ w: 390, h: 844 });
  await siap(page);
  assert.ok(!(await page.locator(".kpis").isVisible()));
  assert.equal(await page.locator(".tkr").count(), 0);
  assert.equal(await page.locator("#lh-ket").innerText(), "Tautan berlaku sampai 29 Des 2026");
  assert.ok(!(await page.locator("#lh-qk").isVisible()));
  const tinggi = await page.evaluate(() => [...document.querySelectorAll(".cd")].map((e) => Math.round(e.getBoundingClientRect().height)));
  assert.equal(new Set(tinggi).size, 1); assert.equal(tinggi.length, 15);
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "tidak boleh ada gulir mendatar di HP");
  await page.click("#lh-kpa"); assert.ok(await page.locator(".kpis").isVisible()); assert.ok(await page.locator("#lh-grafik-hp .pn").first().isVisible());
  await page.click("#lh-kpa");
  await page.locator(".cd").nth(1).click({ delay: 700 });
  assert.ok(await page.locator(".selbar").isVisible());
  await page.waitForSelector(".pk"); await page.waitForTimeout(400);
  await page.locator(".cdw .cd").nth(2).click(); await page.waitForFunction(() => /^2 /.test(document.querySelector(".selbar b").textContent));
  await page.click("[data-a=pkx]"); assert.equal(await page.locator(".selbar").count(), 0);
  await page.click("#lh-fbtn");
  assert.match(await page.locator("#lh-filter h5").first().innerText(), /status/i); // Status hanya di HP
  assert.deepEqual(galat, []); await ctx.close();
});
test("peramban: detail, foto (pratinjau, zoom), dokumen, unduh Excel, ZIP berurut, PDF", opsi, async () => {
  const { page, ctx, galat } = await buka();
  await siap(page);
  await page.click("tr.k:nth-child(2) td.m");
  await page.click("[data-a=tab][data-v=foto]"); await page.waitForSelector(".pt");
  await page.click(".pt button >> nth=0"); await page.waitForSelector(".vb .pv img");
  assert.ok((await page.locator(".vb img").boundingBox()).width > 300);
  await page.click("[data-a=zoom]"); await page.click("[data-a=vwx]");
  await page.click("[data-a=tab][data-v=dok]"); await page.click("[data-a=dk][data-v=\"1\"]");
  assert.match(await page.locator(".vw").innerText(), /Pratinjau dokumen ini belum tersedia/);
  await page.click("[data-a=dkx]"); await page.click("[data-a=close]");
  // Excel: tiga preset, berkas .xlsx
  for (const p of ["ringkas", "standar", "lengkap"]) {
    await page.click("#lh-ubtn"); await page.click("[data-a=mexcel]"); await page.click(`#lh-modal [data-v=${p}]`);
    const [dl] = await Promise.all([page.waitForEvent("download"), page.click("#lh-modal [data-a=xlok]")]);
    assert.match(dl.suggestedFilename(), /\.xlsx$/);
    await page.waitForFunction(() => !document.querySelector("#lh-modal[open]"));
  }
  // ZIP dua kontainer
  await page.locator("tbody tr .pk >> nth=0").click(); await page.locator("tbody tr .pk >> nth=1").click();
  await page.click("[data-a=zip2]");
  const [zip] = await Promise.all([page.waitForEvent("download"), page.click("[data-a=zipok]")]);
  assert.match(zip.suggestedFilename(), /\.zip$/);
  assert.deepEqual(galat, []); await ctx.close();
});
test("peramban PDF: jendela cetak dipanggil, A4 dengan kop, kaki dan tanpa teks Indonesia di mode English", opsi, async () => {
  const { page, ctx } = await buka({ bhs: "en" });
  await siap(page);
  await page.evaluate(() => { window.print = () => { globalThis.__PRINT = 1; }; });
  await page.click("#lh-ubtn"); await page.click("[data-a=mpdf]"); await page.waitForFunction(() => globalThis.__PRINT === 1);
  const isi = await page.locator("#cetak").innerText();
  assert.match(isi, /LIST OF CONTAINERS AT THE DEPOT/); assert.doesNotMatch(isi.split("\n").filter((x) => !DATA.test(x)).join("\n"), KATA_ID);
  assert.match(await page.evaluate(() => document.getElementById("pgcetak").textContent), /A4 portrait[\s\S]*Page|A4 portrait/);
  assert.match(await page.evaluate(() => document.getElementById("pgcetak").textContent), /List of containers at the depot No\./);
  await ctx.close();
});
test("peramban English: tidak ada teks Indonesia tersisa di daftar, filter, rincian, foto, dokumen, dialog, ZIP, Excel, galat", opsi, async () => {
  for (const [w, h] of [[1440, 900], [390, 844]]) {
    const { page, ctx, galat } = await buka({ w, h, bhs: "en", tema: "terang" });
    await siap(page); await periksaEn(page, `daftar ${w}`);
    if (w < 720) { await page.click("#lh-kpa"); await periksaEn(page, "kpi hp"); await page.click("#lh-kpa"); }
    await page.click("#lh-fbtn"); await periksaEn(page, `filter ${w}`);
    await page.fill("#lh-filter [data-d=d1]", "2026-06-01"); await page.locator("#lh-filter [data-d=d1]").dispatchEvent("change");
    await periksaEn(page, "dialog batas"); await page.click("[data-a=limok]"); await periksaEn(page, "form permintaan");
    await page.click("#lh-kirim"); await periksaEn(page, "galat form");
    await page.click("[data-a=dlgx]");
    if (await page.locator("#lh-filter[open]").count()) await page.click("#lh-filter [data-a=fx]");
    await page.click(w < 720 ? ".cd >> nth=1" : "tr.k:nth-child(2) td.m"); await periksaEn(page, "detail");
    await page.click("[data-a=tab][data-v=foto]"); await page.waitForSelector(".pt"); await periksaEn(page, "foto");
    await page.click("[data-a=tab][data-v=dok]"); await periksaEn(page, "dokumen");
    await page.click("[data-a=dk][data-v=\"1\"]"); await periksaEn(page, "pratinjau dokumen"); await page.click("[data-a=dkx]");
    await page.click("[data-a=tab][data-v=info]"); await page.click("[data-a=kor]"); await periksaEn(page, "koreksi");
    await page.click("#lh-kirim"); await periksaEn(page, "koreksi galat");
    await page.click("[data-a=dlgx]"); await page.click("[data-a=zip]"); await periksaEn(page, "zip"); await page.click("[data-a=dlgx]");
    await page.click("[data-a=close]");
    await page.click("#lh-ubtn"); await periksaEn(page, "menu unduh"); await page.click("[data-a=mexcel]"); await periksaEn(page, "dialog Excel"); await page.click("[data-a=dlgx]");
    assert.deepEqual(galat, [], `galat ${w}`); await ctx.close();
  }
  const g = await buka({ bhs: "en", sk: { galat: "unavailable" } });
  await g.page.waitForSelector("#lh-galat:not(.hidden)"); await periksaEn(g.page, "galat jaringan"); await g.ctx.close();
});
test("peramban: tema terang dan gelap sama-sama terbaca (latar kartu berbeda dari teks) tanpa gulir mendatar", opsi, async () => {
  for (const tema of ["gelap", "terang"]) for (const [w, h] of [[1440, 900], [390, 844]]) {
    const { page, ctx } = await buka({ w, h, tema });
    await siap(page);
    const [bg, fg] = await page.evaluate(() => [getComputedStyle(document.body).backgroundColor, getComputedStyle(document.body).color]);
    assert.notEqual(bg, fg);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${tema} ${w}`);
    await ctx.close();
  }
});

test("peramban: detail memakai tautan per berkas (bukan tautanFotoBanyak); gagal sekali diulang dengan tautan segar", opsi, async () => {
  const { page, ctx, ctrl } = await buka();
  await siap(page);
  const lihat = new Map();
  ctrl.tolak = (u) => { const p = decodeURIComponent(u.pathname); lihat.set(p, (lihat.get(p) || 0) + 1); return /masuk0/.test(p) && lihat.get(p) === 1; }; // tautan pertama "sudah kedaluwarsa"
  await page.click("tr.k:nth-child(2) td.m"); await page.click("[data-a=tab][data-v=foto]"); await page.waitForSelector(".pt");
  const n = await page.locator(".pt").count();
  await page.waitForFunction((n) => document.querySelectorAll(".pt .pv img").length === n, n);
  const p = await panggilan(page);
  assert.equal(p.filter((x) => x[0] === "banyak").length, 0, "pratinjau tidak boleh memakai tautanFotoBanyak");
  assert.equal(p.filter((x) => x[0] === "unduh").length, n + 1); // satu per berkas + satu ulangan tautan segar
  assert.equal(p.filter((x) => x[0] === "unduh" && /masuk0/.test(x[1])).length, 2);
  await ctx.close();
});
test("peramban: pratinjau gagal terus menampilkan Coba lagi; setelah tautan lama kedaluwarsa diminta tautan baru", opsi, async () => {
  for (const bhs of ["id", "en"]) {
    const { page, ctx, ctrl } = await buka({ bhs });
    await siap(page);
    ctrl.tolak = (u) => /masuk1/.test(decodeURIComponent(u.pathname));
    await page.click("tr.k:nth-child(2) td.m"); await page.click("[data-a=tab][data-v=foto]"); await page.waitForSelector(".pt");
    const n = await page.locator(".pt").count();
    await page.waitForFunction((n) => document.querySelectorAll(".pt .pv img").length === n - 1 && document.querySelector(".dtl [data-a=ulangg]") !== null, n);
    const coba = page.locator(".act [data-a=ulangg]");
    assert.equal(await coba.innerText(), bhs === "id" ? "Coba lagi" : "Try again");
    assert.match(await page.locator(".dtl").innerText(), bhs === "id" ? /Sebagian foto belum bisa dimuat/ : /Some photos could not be loaded/);
    const sebelum = (await panggilan(page)).filter((x) => x[0] === "unduh" && /masuk1/.test(x[1])).length;
    assert.equal(sebelum, 2); // awal + ulangan segar, lalu menyerah
    ctrl.tolak = () => false; await page.clock.fastForward("06:00"); // tautan yang tersimpan sudah lewat 5 menit
    await coba.click();
    await page.waitForFunction((n) => document.querySelectorAll(".pt .pv img").length === n, n);
    assert.equal((await panggilan(page)).filter((x) => x[0] === "unduh" && /masuk1/.test(x[1])).length, sebelum + 1); // tautan baru, bukan yang basi
    assert.equal(await page.locator(".dtl [data-a=ulangg]").count(), 0);
    await ctx.close();
  }
});
test("peramban: pratinjau besar yang gagal punya tombol Coba lagi sendiri", opsi, async () => {
  const { page, ctx, ctrl } = await buka();
  await siap(page);
  ctrl.tolak = (u) => /masuk0/.test(decodeURIComponent(u.pathname));
  await page.click("tr.k:nth-child(2) td.m"); await page.click("[data-a=tab][data-v=foto]"); await page.waitForSelector(".pt");
  await page.click(".pt button >> nth=0"); await page.waitForSelector(".vb [data-a=ulangg]");
  ctrl.tolak = () => false; await page.click(".vb [data-a=ulangg]"); await page.waitForSelector(".vb .pv img");
  await ctx.close();
});
test("peramban: isian formulir koreksi dan fokus bertahan saat rincian selesai dimuat (dialog digambar ulang)", opsi, async () => {
  const { page, ctx } = await buka({ sk: { jedaRincian: 900 } });
  await siap(page);
  await page.click("tr.k:nth-child(2) td.m"); await page.click("[data-a=tab][data-v=foto]"); // memulai pemuatan rincian yang lambat
  await page.click("[data-a=tab][data-v=info]"); await page.click("[data-a=kor]");
  await page.evaluate(() => { globalThis.__GAMBAR = 0; new MutationObserver(() => { globalThis.__GAMBAR++; }).observe(document.querySelector("#lh-modal"), { childList: true }); });
  await page.fill("#lh-modal [name=nama]", "Budi Contoh"); await page.fill("#lh-modal [name=teks]", "Seal berbeda dengan dokumen");
  await page.locator("#lh-modal [name=teks]").press("End");
  await page.waitForFunction(() => globalThis.__GAMBAR > 0, null, { timeout: 5000 }); // rincian selesai: dialog digambar ulang
  assert.equal(await page.inputValue("#lh-modal [name=nama]"), "Budi Contoh");
  assert.equal(await page.inputValue("#lh-modal [name=teks]"), "Seal berbeda dengan dokumen");
  assert.equal(await page.evaluate(() => document.activeElement && document.activeElement.name), "teks");
  await ctx.close();
});
test("peramban ZIP: tautan diminta per kelompok (maks 5 kontainer) tepat sebelum ditarik; tautan kedaluwarsa diulang", opsi, async () => {
  const jalan = async (tolak) => {
    const { page, ctx, ctrl } = await buka();
    await siap(page); ctrl.tolak = tolak;
    for (let i = 0; i < 6; i++) await page.locator("tbody tr .pk >> nth=" + i).click();
    await page.click("[data-a=zip2]");
    const [zip] = await Promise.all([page.waitForEvent("download"), page.click("[data-a=zipok]")]);
    assert.match(zip.suggestedFilename(), /\.zip$/);
    await page.waitForFunction(() => /^ZIP siap: \d+ berkas/.test(document.querySelector("#lh-toast").textContent));
    const hasil = { toast: await page.locator("#lh-toast").innerText(), p: await panggilan(page) }; await ctx.close(); return hasil;
  };
  const normal = await jalan(() => false);
  assert.deepEqual(normal.p.filter((x) => x[0] === "banyak").map((x) => x[1].split(",").length).sort(), [1, 5]);
  assert.equal(normal.p.filter((x) => x[0] === "unduh").length, 0);
  const basi = await jalan((u) => u.searchParams.get("b") === "1"); // kelompok pertama kedaluwarsa sebelum ditarik
  assert.equal(basi.toast, normal.toast); // semua berkas tetap ikut
  assert.equal(basi.p.filter((x) => x[0] === "banyak").length, 3); // satu permintaan ulang untuk kelompok pertama
});
test("peramban ZIP: berkas tanpa tautan atau daftar terpotong diberitahukan (ID dan EN), bukan diam-diam", opsi, async () => {
  for (const [bhs, sk, re] of [["id", { hilangBanyak: 7 }, /ZIP siap: \d+ berkas\. \d+ berkas belum tersedia sehingga tidak ikut/], ["id", { hilangBanyak: 7, terpotong: true }, /melebihi batas satu unduhan/],
    ["en", { hilangBanyak: 7 }, /ZIP ready: \d+ files\. \d+ files are not available yet, so they are not included/], ["en", { hilangBanyak: 7, terpotong: true }, /exceeds the limit of one download/]]) {
    const { page, ctx } = await buka({ bhs, sk });
    await siap(page);
    await page.locator("tbody tr .pk >> nth=0").click(); await page.locator("tbody tr .pk >> nth=1").click(); await page.click("[data-a=zip2]");
    await Promise.all([page.waitForEvent("download"), page.click("[data-a=zipok]")]);
    await page.waitForFunction(() => /ZIP/.test(document.querySelector("#lh-toast").textContent) && document.querySelector("#lh-toast").classList.contains("is-ada"));
    assert.match(await page.locator("#lh-toast").innerText(), re);
    if (bhs === "en") await periksaEn(page, "toast ZIP sebagian");
    await ctx.close();
  }
});
test("peramban: batas hari dari server dipakai di kartu angka dan panel lama inap", opsi, async () => {
  const { page, ctx } = await buka({ sk: { data: { batasHari: 21 } } });
  await siap(page);
  assert.match(await page.locator(".kpi.w").innerText(), /21/);
  assert.match(await page.locator(".hb").innerText(), /21/);
  assert.doesNotMatch(await page.locator(".kpi.w span").innerText(), /14/);
  await ctx.close();
});

for (const [w, h, nama] of [[1440, 900, "desktop"], [390, 844, "HP"]]) {
  test(`peramban ${nama}: tautan grup meminta kode 6 angka dulu; kode salah ditolak; ganti bahasa; lalu daftar tampil`, opsi, async () => {
    const { page, ctx, galat } = await buka({ w, h, sk: { kode: true } });
    await page.waitForSelector("#lh-kode:not(.hidden)");
    assert.ok(!(await page.locator("#lh-data").isVisible()));
    await page.locator("#lh-kode-pilih input").nth(1).check();
    await page.click("#lh-kode-email button");
    await page.fill("#lh-kode-angka", "000000"); await page.click("#lh-kode-isi button[type=submit]");
    await page.waitForFunction(() => document.getElementById("lh-kode-galat").textContent);
    await page.click(".sakelar-bahasa [data-bahasa=en]");
    await periksaEn(page, "layar kode");
    assert.match(await page.locator("#lh-kode-galat").innerText(), /does not match/);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    await page.fill("#lh-kode-angka", "123456"); await page.click("#lh-kode-isi button[type=submit]");
    await siap(page);
    assert.deepEqual((await panggilan(page)).filter((x) => x[0].startsWith("kode")), [["kode-minta", 1], ["kode-cek", "000000"], ["kode-cek", "123456"]]);
    assert.deepEqual(galat.filter((x) => !x.startsWith("console:")), []); await ctx.close();
  });
}
test("peramban HP: perangkat ketiga ditolak tanpa tombol coba lagi (ID/EN); email belum aktif diberi tahu", opsi, async () => {
  const a = await buka({ w: 390, h: 844, sk: { galat: "permission-denied", alasan: "batas-perangkat" } });
  await a.page.waitForSelector("#lh-galat:not(.hidden)");
  assert.match(await a.page.locator("#lh-galat-teks").innerText(), /2 perangkat/);
  assert.ok(!(await a.page.locator("#lh-coba").isVisible()));
  await a.page.click(".sakelar-bahasa [data-bahasa=en]"); await periksaEn(a.page, "batas perangkat"); await a.ctx.close();
  const b = await buka({ w: 390, h: 844, sk: { kode: "belum" } });
  await b.page.waitForSelector("#lh-kode:not(.hidden)"); await b.page.click("#lh-kode-email button");
  await b.page.waitForFunction(() => /belum aktif/.test(document.getElementById("lh-kode-galat").textContent));
  await b.ctx.close();
});
test("peramban desktop: filter per importir", opsi, async () => {
  const { page, ctx } = await buka();
  await siap(page);
  await page.click("#lh-fbtn");
  const pilihan = page.locator("#lh-filter .ils button:visible"), nama = await pilihan.nth(1).innerText();
  await page.fill("#lh-iq", "zzz"); assert.equal(await pilihan.count(), 1); assert.ok(await page.locator("#lh-filter .ils p").isVisible());
  await page.fill("#lh-iq", nama.toLowerCase()); assert.equal(await pilihan.count(), 2);
  await pilihan.nth(1).click(); assert.equal(await page.inputValue("#lh-iq"), nama.toLowerCase());
  await page.click("#lh-filter [data-a=fx].p");
  assert.equal(await page.locator(".tg").count(), 1);
  const [n, semua] = (await page.locator("#lh-hitung").innerText()).match(/\d+/g).map(Number);
  assert.ok(n > 0 && n < semua); await ctx.close();
});
test("peramban desktop: nomor urut; kotak centang menggantikan nomor saat judul dicentang", opsi, async () => {
  const { page, ctx, galat } = await buka();
  await siap(page);
  assert.equal(await page.locator("tbody .nr").first().innerText(), "1");
  await page.click("[data-a=more]"); assert.equal(await page.locator("tbody .nr").last().innerText(), String(await page.locator("tbody tr").count()));
  await page.click("thead .pk"); assert.equal(await page.locator("tbody .nr").count(), 0);
  assert.equal(await page.locator("#lh-daftar .selbar [data-a=pkall]").count(), 0); // pilih semua lewat judul tabel
  await page.click("thead .pk"); assert.ok((await page.locator("tbody .nr").count()) > 0);
  assert.deepEqual(galat, []); await ctx.close();
});
test("peramban HP: geser membuka tombol tanpa langsung menjalankan; tekan lama lalu pilih semua", opsi, async () => {
  const { page, ctx, galat } = await buka({ w: 390, h: 844 });
  await siap(page);
  const tarik = async (i, dx, tahan) => {
    await page.waitForTimeout(200); const c = page.locator(".cd").nth(i); await c.scrollIntoViewIfNeeded(); const r = await c.boundingBox(), x = r.x + r.width / 2, y = r.y + r.height / 2;
    await page.mouse.move(x, y); await page.mouse.down(); if (tahan) await page.waitForTimeout(700); else await page.mouse.move(x + dx, y, { steps: 8 }); await page.mouse.up(); await page.waitForTimeout(250);
  };
  await tarik(0, 120); assert.equal(await page.locator(".swa.l [data-a=swzip]").count(), 1); assert.ok(!(await page.locator("#lh-detail").isVisible()));
  await page.click("[data-a=swzip]"); assert.ok(await page.locator("#lh-modal [data-a=zipok]").isVisible()); await page.click("#lh-modal [data-a=dlgx]");
  await tarik(1, -120); assert.equal(await page.locator(".swa.r button").count(), 2);
  await tarik(1, 120); assert.equal(await page.locator(".swa").count(), 0);
  await tarik(1, -120); await page.click("[data-a=swkor]"); assert.ok(await page.locator("#lh-modal form[data-f=kor]").isVisible());
  await page.click("#lh-modal [data-a=dlgx]"); await page.click("#lh-detail [data-a=close]");
  await tarik(2, 0, true); assert.match(await page.locator(".selbar b").innerText(), /^1 /);
  await page.click(".selbar [data-a=pkall]"); assert.equal(await page.locator(".cd.pilih").count(), await page.locator(".cd").count());
  await page.click(".selbar [data-a=pkall]"); assert.ok(await page.locator(".selbar [data-a=zip2]").isDisabled());
  await page.click(".selbar [data-a=pkx]"); await page.locator(".cd").first().click(); assert.ok(await page.locator("#lh-detail").isVisible());
  assert.ok((await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)) <= 0);
  assert.deepEqual(galat, []); await ctx.close();
});
