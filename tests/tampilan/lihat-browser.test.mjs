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
  const page = await ctx.newPage(), galat = [];
  page.on("pageerror", (e) => galat.push("pageerror: " + e.message));
  page.on("console", (m) => { if (m.type() === "error") galat.push("console: " + m.text()); });
  await page.clock.install({ time: new Date("2026-12-22T10:00:00+07:00") });
  await page.addInitScript(([t, b, s]) => { localStorage.setItem("isl-tema", t); localStorage.setItem("depo-bahasa", b); globalThis.__SK = s; }, [tema, bhs, sk]);
  await page.route("**/js/lihat-api.js", (r) => r.fulfill({ contentType: "text/javascript", body: kodeApiTiruan(SUMBER) }));
  await page.route("**/__mock/**", (r) => r.fulfill({ contentType: "image/svg+xml", body: svgFoto("foto tiruan") }));
  await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.fulfill({ status: 200, body: "" }));
  await page.goto(alamat + "/lihat.html" + (hash ? "#" + TOKEN : ""));
  return { page, ctx, galat };
}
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
  assert.equal(kirim.periode, "12"); assert.equal(kirim.nama, "Budi Contoh");
  assert.deepEqual(galat, []); await ctx.close();
});
test("peramban: kartu angka, spanduk ditolak/disetujui, status keadaan galat dan tautan salah", opsi, async () => {
  let s = await buka({ sk: { data: { permintaan: { status: "ditolak", periode: "6", alasanTolak: "Belum diperlukan" } } } });
  await siap(s.page); assert.match(await s.page.locator("#lh-note").innerText(), /ditolak: Belum diperlukan/); await s.ctx.close();
  s = await buka({ sk: { data: { permintaan: { status: "disetujui", periode: "6" } }, } });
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
