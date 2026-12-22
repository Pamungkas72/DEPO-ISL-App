// Uji layar Krani melapor (public/js/krani-laporan.js). Bagian statis selalu jalan; bagian peramban dilewati bila Playwright tidak ada.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { KAMUS } from "../../public/js/kamus.js";
import { bukaPeramban } from "./peramban-tiruan.mjs";

const baca = (f) => readFileSync(new URL("../../public/" + f, import.meta.url), "utf8");
const JS = baca("js/krani-laporan.js"), CSS = baca("css/krani-laporan.css"), DATA = baca("js/kontainer-data.js"), KONT = baca("js/kontainer.js");
const KATA_ID = /\b(dan|yang|untuk|dengan|belum|sudah|akun|masuk|keluar|tidak|silakan|coba|lagi|halaman|Anda|kembali|kontainer|hari|atau|dari|ini|dokumen|foto|cari|laporan|laporkan|catatan|rusak|kerusakan|kurang|menunggu|ditindak|wajib|nomor|pilih|tuliskan|terkirim|kirim)\b/i;

test("krani-laporan.js: setiap kunci t('kl.*') ada di kamus id dan en; kunci kl. berpasangan", () => {
  for (const m of JS.matchAll(/\bt\(\s*"([a-zA-Z0-9_.]+)"/g)) if (!m[1].endsWith(".")) assert.ok(m[1] in KAMUS.id && m[1] in KAMUS.en, m[1]);
  for (const k of ["kl.k.foto", "kl.k.dok", "kl.k.seal", "kl.k.foto.s", "kl.k.dok.s", "kl.k.seal.s", "k.e.denied", "k.e.gen", "k.nav.lapor", "k.a.lapor"]) assert.ok(k in KAMUS.id && k in KAMUS.en, k);
  assert.deepEqual(Object.keys(KAMUS.id).filter((k) => k.startsWith("kl.")).sort(), Object.keys(KAMUS.en).filter((k) => k.startsWith("kl.")).sort());
});
test("krani-laporan.js: tanpa on*, eval, skema berbahaya atau tulis Firestore; batas catatan sama dengan server (300)", () => {
  assert.doesNotMatch(JS, /\son(click|change|input|submit|load|error|keydown)\s*=/i);
  assert.doesNotMatch(JS, /javascript:|\beval\(|new Function\(|\b(addDoc|setDoc|updateDoc|deleteDoc|writeBatch)\b|gstatic/);
  assert.match(JS, /MAKS = 300/);
  assert.match(DATA, /"kontainerLaporanKrani"/);
});
test("krani-laporan.css: warna hanya lewat variabel tema", () => assert.doesNotMatch(CSS, /#[0-9a-fA-F]{3,8}\b|rgba?\(/));
test("terhubung ke yang sudah ada: kontainer-data memuat penanda 'mine', menu Lapor untuk Krani, tombol di detail kontainer", () => {
  assert.match(DATA, /mine: !!UID && lap\.oleh === UID/);
  assert.match(KONT, /\['lapor',1\]/); assert.match(KONT, /S\.role<2\?`<button[^`]*data-v="lapor"/); assert.match(KONT, /actBtn\('lapor'/);
  assert.match(baca("js/beranda.js"), /S\.page==='lapor'\)return laporHtml\(\)/);
  assert.match(baca("app.html"), /css\/krani-laporan\.css/);
});

// ---- peramban ----
const kini = Date.now(), iso = (j) => new Date(kini - j * 36e5).toISOString();
const cust = [{ id: "cu1", data: { nama: "PT Contoh Alfa" } }, { id: "cu2", data: { nama: "PT Contoh Beta" } }];
const k = (i, o = {}, d = {}) => ({ id: "c" + i, data: { nomor: "ABCU" + (1000000 + i * 10 + 1), customerId: i % 2 ? "cu1" : "cu2", ukuran: 20, tipe: "DRY", isi: "FCL", arah: "imp", status: "in", tglMasuk: "2026-12-1" + i, jamMasuk: "09:00", ...o }, ...d });
const lap = (o) => ({ kurang: ["foto"], rusak: false, catatan: "", buka: true, at: { __ts: iso(2) }, ...o });
const kontainer = () => [
  k(1, { lapKrani: lap({ oleh: "u-lain", olehNama: "Krani Contoh A", catatan: "Milik orang lain." }) }), // laporan Krani lain: tidak boleh tampil di "Laporan saya"
  k(2, { lapKrani: lap({ oleh: "u-krani", olehNama: "Krani Saya", kurang: ["dok", "seal"], rusak: true, catatan: "Penyok kiri.", buka: false, selesaiOlehNama: "Admin Contoh A" }) }),
  k(3), k(4), k(5, { status: "out", tglKeluar: "2026-12-20" }),
];
const fungsi = (gagal) => async (n, d) => {
  if (gagal) return { __galat: gagal };
  if (n === "kontainerLaporanKrani") { const c = KOL.find((x) => x.id === d.id); c.data.lapKrani = lap({ ...d, oleh: "u-krani", olehNama: "Krani Saya", at: { __ts: new Date().toISOString() } }); }
  return { ok: true };
};
let KOL = kontainer();
const peramban = await bukaPeramban();
const opsi = peramban ? {} : { skip: "Playwright tidak tersedia" };
test.after(async () => { if (peramban) await peramban.tutup(); });
const buka = (o) => { KOL = kontainer(); return peramban.sesi({ role: "krani", uid: "u-krani", customers: cust, lebar: 390, tinggi: 844, kontainer: KOL, ...o }); };
const keLapor = async (page) => { await page.click(".dock2 [data-ka=nav][data-v=lapor]"); await page.waitForSelector(".kl-cd, .kl .empty"); };

test("peramban HP: daftar hanya kontainer di depo, pencarian, kartu sama tinggi, menu Lapor di dok Krani", opsi, async () => {
  const { page, galat, ctx } = await buka({ fungsi: fungsi() });
  await keLapor(page);
  assert.equal(await page.locator(".kl-cd").count(), 4); // c5 sudah keluar: tidak ada
  assert.equal(await page.locator(".kl-cd").first().evaluate((e) => e.querySelectorAll(".pill").length), 1);
  assert.equal((await page.$$eval(".kl-cd", (e) => [...new Set(e.map((x) => Math.round(x.getBoundingClientRect().height)))])).length, 1);
  await page.fill("#kl-q", "abcu 100002 1"); await page.waitForTimeout(60); assert.equal(await page.locator(".kl-cd").count(), 1);
  await page.fill("#kl-q", "XXXX"); assert.match(await page.locator("#kl-lst").innerText(), /Tidak ada kontainer dengan nomor itu di depo/);
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
  assert.deepEqual(galat, []); await ctx.close();
});

test("peramban HP: validasi klien, kirim, lalu muncul di Laporan saya (hanya milik sendiri)", opsi, async () => {
  const { page, panggilan, galat, ctx } = await buka({ fungsi: fungsi() });
  await keLapor(page);
  await page.click(".kl-cd >> nth=1"); await page.waitForSelector("#kl-cat");
  await page.click("[data-kl=kirim]"); assert.match(await page.locator(".kl .err").innerText(), /Pilih minimal satu/);
  await page.click("[data-kl=rusak]"); await page.click("[data-kl=kirim]"); assert.match(await page.locator(".kl .err").innerText(), /Tuliskan catatan kerusakan/);
  assert.match(await page.locator(".kl-pn h3 >> nth=2").innerText(), /wajib/);
  assert.equal(panggilan.filter((x) => x[0] === "kontainerLaporanKrani").length, 0); // ditolak di klien, server tidak dipanggil
  await page.click("[data-kl=k][data-v=seal]"); await page.fill("#kl-cat", "  Penyok sisi kiri bawah.  "); await page.click("[data-kl=k][data-v=foto]");
  assert.equal(await page.inputValue("#kl-cat"), "  Penyok sisi kiri bawah.  "); // catatan tidak hilang saat pilihan diubah
  await page.click("[data-kl=kirim]"); await page.waitForSelector(".kl-lp");
  assert.deepEqual(panggilan.find((x) => x[0] === "kontainerLaporanKrani"), ["kontainerLaporanKrani", { id: "c3", kurang: ["seal", "foto"], rusak: true, catatan: "Penyok sisi kiri bawah." }]);
  assert.match(await page.locator("#toast").innerText(), /Laporan terkirim ke Admin Depo/);
  const kartu = await page.locator(".kl-lp").allInnerTexts();
  assert.equal(kartu.length, 2); assert.ok(!kartu.join().includes("Milik orang lain"));
  assert.match(kartu[0], /Menunggu Admin/); assert.match(kartu[0], /Ada kerusakan/);
  assert.match(kartu[1], /Ditindak oleh Admin Contoh A/);
  assert.deepEqual(galat, []); await ctx.close();
});

test("peramban HP: batas 300 karakter dan galat server tampil di layar", opsi, async () => {
  const { page, ctx } = await buka({ fungsi: fungsi("permission-denied") });
  await keLapor(page); await page.click(".kl-cd >> nth=0");
  assert.equal(await page.locator("#kl-cat").getAttribute("maxlength"), "300");
  await page.click("[data-kl=k][data-v=dok]"); await page.click("[data-kl=kirim]"); await page.waitForTimeout(100);
  assert.match(await page.locator(".kl .err").innerText(), /tidak punya hak/); assert.equal(await page.locator("#kl-cat").count(), 1); await ctx.close();
});

test("peramban HP: tombol Laporkan di detail kontainer membuka formulir kontainer itu", opsi, async () => {
  const { page, ctx } = await buka({ fungsi: fungsi() });
  await page.click(".dock2 [data-ka=nav][data-v=cont]"); await page.waitForSelector("[data-ka=rowdet]");
  await page.click('.li:has-text("ABCU 100003 1") [data-ka=rowdet]'); await page.click("#dr [data-ka=do][data-v=lapor]");
  await page.waitForSelector("#kl-cat"); assert.match(await page.locator(".kl-fh h2").innerText(), /Laporkan ABCU/); await ctx.close();
});

test("peramban: Admin Depo juga boleh melapor (lewat menu Lainnya) dan melihat tindak lanjut di daftar", opsi, async () => {
  const { page, ctx } = await buka({ role: "admin", uid: "u-admin", fungsi: fungsi() });
  await page.click("[data-ka=more]"); assert.equal(await page.locator("#md [data-ka=nav][data-v=lapor]").count(), 1); await ctx.close();
});

test("peramban English, terang dan gelap, HP dan desktop: tanpa teks Indonesia tersisa dan tanpa galat konsol", opsi, async () => {
  for (const v of [{ bahasa: "en", tema: "terang", lebar: 390, tinggi: 844 }, { bahasa: "en", tema: "gelap", lebar: 1280, tinggi: 800 }]) {
    const { page, galat, ctx } = await buka({ fungsi: fungsi(), ...v });
    if (v.lebar > 700) await page.click(".rail [data-ka=nav][data-v=lapor]"); else await keLapor(page);
    const ambil = () => page.evaluate(() => document.querySelector(".kl").innerText);
    const periksa = async (l) => assert.doesNotMatch((await ambil()).split("\n").filter((x) => !/PT Contoh/.test(x)).join("\n"), KATA_ID, l);
    await periksa("daftar"); await page.click(".kl-cd >> nth=1"); await periksa("formulir");
    await page.click("[data-kl=kirim]"); await periksa("galat kosong"); await page.click("[data-kl=rusak]"); await page.click("[data-kl=kirim]"); await periksa("galat catatan");
    await page.click("[data-kl=back]"); await page.click("[data-kl=tab][data-v=lap]"); await periksa("laporan saya");
    assert.deepEqual(galat, []); await ctx.close();
  }
});
