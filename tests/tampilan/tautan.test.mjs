// Uji halaman admin Tautan berbagi (public/js/tautan.js). Bagian statis selalu jalan; bagian peramban dilewati bila Playwright tidak ada.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { KAMUS } from "../../public/js/kamus.js";
import { KAMUS_TAUTAN as K } from "../../public/js/kamus-tautan.js";
import { bukaPeramban } from "./peramban-tiruan.mjs";

const baca = (f) => readFileSync(new URL("../../public/" + f, import.meta.url), "utf8");
const JS = baca("js/tautan.js"), CSS = baca("css/tautan.css"), DATA = baca("js/kontainer-data.js");
const KATA_ID = /\b(dan|yang|untuk|dengan|belum|sudah|akun|masuk|keluar|tidak|silakan|coba|lagi|halaman|Anda|kembali|tautan|kontainer|hari|berlaku|atau|dari|ini|dokumen|foto|cari|laporan|catatan|rusak|perpanjang|cabut|dicabut|aktif|permintaan|setujui|tolak|alasan|kedaluwarsa|semua|terpilih|dibuka|dibuat|aturan|berakhir|disetujui|ditolak|menunggu|diajukan|pemohon)\b/i;

test("kamus tautan: kunci id dan en sepadan, placeholder sama, berawalan tl. / kl. / k.nav / k.a", () => {
  assert.deepEqual(Object.keys(K.id).sort(), Object.keys(K.en).sort());
  for (const k of Object.keys(K.id)) {
    assert.match(k, /^(tl\.|kl\.|k\.nav\.|k\.a\.)/, k);
    assert.deepEqual((K.id[k].match(/\{\w+\}/g) || []).sort(), (K.en[k].match(/\{\w+\}/g) || []).sort(), k);
    assert.ok(K.id[k].trim() && K.en[k].trim(), k);
    assert.equal(KAMUS.id[k], K.id[k]); assert.equal(KAMUS.en[k], K.en[k]); // tergabung ke kamus utama
  }
});
test("kamus tautan: teks English tanpa kata Indonesia", () => {
  for (const [k, v] of Object.entries(K.en)) assert.doesNotMatch(v.replace(/\{\w+\}/g, ""), KATA_ID, `en["${k}"] = "${v}"`);
});
test("tautan.js: setiap kunci t('tl.*') yang dipakai ada di kamus id dan en", () => {
  const dipakai = new Set([...JS.matchAll(/\bt\(\s*"([a-zA-Z0-9_.]+)"/g)].map((m) => m[1]));
  for (const k of dipakai) if (!k.endsWith(".")) assert.ok(k in KAMUS.id && k in KAMUS.en, k); // awalan kunci dinamis diperiksa di bawah
  for (const k of ["tl.f.aktif", "tl.f.lewat", "tl.f.dicabut", "tl.f.all", "tl.req.menunggu", "tl.req.disetujui", "tl.req.ditolak", "tl.per.6", "tl.per.12", "tl.per.all", "k.r.2", "k.r.3", "k.r.4", "k.nav.link"]) assert.ok(k in KAMUS.id && k in KAMUS.en, k);
});
test("tautan.js: tanpa atribut on*, skema berbahaya, eval, atau tulis Firestore dari klien; teks dari server di-escape", () => {
  assert.doesNotMatch(JS, /\son(click|change|input|submit|load|error|keydown)\s*=/i);
  assert.doesNotMatch(JS, /javascript:|\beval\(|new Function\(|\b(addDoc|setDoc|updateDoc|deleteDoc|writeBatch)\b|gstatic/);
  for (const f of ["customerNama", "dibuatOlehNama", "nama", "kontak", "alasan", "diputusOlehNama", "alasanTolak"]) assert.match(JS, new RegExp(`esc\\([^)]*\\.${f}\\b`), f);
});
test("tautan.js memakai fungsi server yang terdaftar di kontainer-data.js", () => {
  for (const m of JS.matchAll(/api\.(\w+)\(/g)) assert.match(DATA, new RegExp(`"${m[1]}"`), m[1]);
});
test("tautan.css: warna hanya lewat variabel tema (tanpa hex/rgb langsung)", () => {
  assert.doesNotMatch(CSS, /#[0-9a-fA-F]{3,8}\b|rgba?\(/);
});
test("terpasang di aplikasi: menu Tautan berbagi untuk Admin Depo ke atas, halaman, CSS", () => {
  assert.match(baca("js/kontainer.js"), /\['link',2\]/);
  assert.match(baca("js/beranda.js"), /S\.page==='link'\)return tautanHtml\(\)/);
  assert.match(baca("app.html"), /css\/tautan\.css/);
});

// ---- peramban ----
const H = 864e5, kini = Date.now();
const cust = [{ id: "cu1", data: { nama: "PT Contoh Alfa" } }, { id: "cu2", data: { nama: "PT Contoh Beta" } }];
const T = (o) => ({ dibukaN: 0, dibukaAt: null, koreksiN: 0, dicabut: false, dibuatOlehNama: "Admin Contoh A", jumlah: null, ...o });
const id = (c) => c.repeat(64);
const tautan = () => [
  T({ id: id("a"), customerNama: "PT Contoh Alfa", dibuatAt: kini - 2 * H, kedaluwarsa: kini + 4.5 * H, status: "aktif", dibukaN: 3, dibukaAt: kini - H }),
  T({ id: id("b"), customerNama: "PT Contoh Alfa", jumlah: 4, dibuatAt: kini - 3 * H, kedaluwarsa: kini + 2.5 * H, status: "aktif", dibukaN: 1, dibukaAt: kini - 2 * H, koreksiN: 2 }),
  T({ id: id("c"), customerNama: "PT Contoh Beta", dibuatAt: kini - 12 * H, kedaluwarsa: kini - 5 * H, status: "lewat", dibukaN: 9, dibukaAt: kini - 6 * H }),
  T({ id: id("d"), customerNama: "PT Contoh Beta", jumlah: 1, dibuatAt: kini - 14 * H, kedaluwarsa: kini - 7 * H, status: "dicabut", dicabut: true }),
  T({ id: id("e"), customerNama: "PT Contoh Beta Dengan Nama Perusahaan Yang Sangat Panjang Sekali Sampai Terpotong", dibuatAt: kini - H, kedaluwarsa: kini + 6.5 * H, status: "aktif" }),
];
const permintaan = () => [
  { id: "r1", tautanId: id("a"), customerNama: "PT Contoh Alfa", periode: "6", nama: "Pemohon Contoh", kontak: "0800-0000-0000", alasan: "Audit request.", status: "menunggu", dibuatAt: kini - 3600e3 },
  { id: "r2", tautanId: id("c"), customerNama: "PT Contoh Beta", periode: "all", nama: "Pemohon Dua", kontak: "dua@contoh.test", alasan: "Yearly check.", status: "ditolak", dibuatAt: kini - 5 * H, diputusOlehNama: "Kepala Contoh", alasanTolak: "Use the last 3 months." },
];
function fungsiTiruan(gagal = {}) {
  const S = { tautan: tautan(), permintaan: permintaan() };
  return async (n, d) => {
    if (gagal[n]) return { __galat: gagal[n] };
    if (n === "tautanDaftar") return { ok: true, tautan: S.tautan, permintaan: S.permintaan };
    if (n === "tautanPerpanjang") return { ok: true, kedaluwarsa: Date.now() + d.hari * H };
    return { ok: true };
  };
}
const peramban = await bukaPeramban();
const opsi = peramban ? {} : { skip: "Playwright tidak tersedia" };
test.after(async () => { if (peramban) await peramban.tutup(); });
const buka = (o) => peramban.sesi({ customers: cust, ...o });
const keTautan = async (page, hp) => { if (hp) { await page.click("[data-ka=more]"); await page.click("#md [data-ka=nav][data-v=link]"); } else await page.click(".rail [data-ka=nav][data-v=link]"); await page.waitForSelector("#tl-al table, #tl-al .tl-card"); };

test("peramban: Krani tidak melihat menu Tautan berbagi; Admin Depo melihatnya", opsi, async () => {
  const k = await buka({ role: "krani", uid: "u1", fungsi: fungsiTiruan() });
  assert.equal(await k.page.locator("[data-ka=nav][data-v=link]").count(), 0);
  const a = await buka({ role: "admin", uid: "u2", fungsi: fungsiTiruan() });
  assert.equal(await a.page.locator(".rail [data-ka=nav][data-v=link]").count(), 1);
  await k.ctx.close(); await a.ctx.close();
});

test("peramban desktop: tabel, hitungan filter, pencarian, Perpanjang nonaktif untuk Admin Depo, tanpa galat konsol", opsi, async () => {
  const { page, galat, ctx } = await buka({ role: "admin", uid: "u2", fungsi: fungsiTiruan() });
  await keTautan(page, false);
  assert.equal(await page.locator("#tl-al tbody tr").count(), 3); // filter awal: Aktif
  assert.match(await page.locator(".tl-tabs").innerText(), /3 aktif[\s\S]*Permintaan data\s*1 baru/);
  assert.deepEqual(await page.locator(".tl-seg button").allInnerTexts().then((a) => a.map((x) => x.replace(/\s+/g, " "))), ["Aktif 3", "Kedaluwarsa 1", "Dicabut 1", "Semua 5"]);
  const px = page.locator("[data-tl=px]").first();
  assert.equal(await px.isDisabled(), true); assert.equal(await px.getAttribute("title"), "Hanya Kepala Depo ke atas");
  await page.click("[data-tl=f][data-v=all]"); assert.equal(await page.locator("#tl-al tbody tr").count(), 5);
  await page.fill("#tl-q", "beta"); assert.equal(await page.locator("#tl-al tbody tr").count(), 3);
  await page.fill("#tl-q", "4 kontainer"); assert.equal(await page.locator("#tl-al tbody tr").count(), 1);
  await page.fill("#tl-q", "zzz"); assert.match(await page.locator("#tl-al").innerText(), /Tidak ada tautan yang cocok/);
  await page.click("[data-tl=reset]"); assert.equal(await page.locator("#tl-al tbody tr").count(), 5);
  assert.equal(await page.locator(".tl-baru .tl-tx").isVisible(), true); // desktop: tombol berteks
  assert.deepEqual(galat, []); await ctx.close();
});

test("peramban: Kepala Depo memperpanjang dan mencabut lewat dialog; panggilan server tepat", opsi, async () => {
  const { page, panggilan, galat, ctx } = await buka({ role: "head", uid: "u3", fungsi: fungsiTiruan() });
  await keTautan(page, false);
  await page.click("[data-tl=px] >> nth=0"); await page.click("#tl-md [data-tl=exd][data-v='3']");
  assert.equal(await page.locator("#tl-md [aria-pressed=true]").innerText(), "3 hari");
  await page.click("#tl-md [data-tl=pxok]"); await page.waitForSelector("#toast:not([hidden])");
  assert.match(await page.locator("#toast").innerText(), /Tautan diperpanjang sampai/);
  assert.deepEqual(panggilan.find((x) => x[0] === "tautanPerpanjang"), ["tautanPerpanjang", { id: id("a"), hari: 3 }]);
  await page.click("[data-tl=cb] >> nth=1"); assert.match(await page.locator("#tl-md .dlg").innerText(), /langsung berhenti bekerja/);
  await page.keyboard.press("Escape"); assert.equal(await page.locator("#tl-md .dlg").count(), 0); // Escape menutup tanpa panggilan
  assert.equal(panggilan.filter((x) => x[0] === "tautanCabut").length, 0);
  await page.click("[data-tl=cb] >> nth=1"); await page.click("#tl-md [data-tl=cbok]"); await page.waitForTimeout(150);
  assert.deepEqual(panggilan.find((x) => x[0] === "tautanCabut"), ["tautanCabut", { id: id("b") }]);
  assert.deepEqual(galat, []); await ctx.close();
});

test("peramban: kegagalan server tampil di dialog (tanpa menutupnya)", opsi, async () => {
  const { page, ctx } = await buka({ role: "head", uid: "u3", fungsi: fungsiTiruan({ tautanCabut: "permission-denied" }) });
  await keTautan(page, false);
  await page.click("[data-tl=cb] >> nth=0"); await page.click("#tl-md [data-tl=cbok]"); await page.waitForTimeout(150);
  assert.match(await page.locator("#tl-er").innerText(), /tidak punya hak/);
  assert.equal(await page.locator("#tl-md .dlg").count(), 1); await ctx.close();
});

test("peramban: permintaan data, setujui, tolak wajib alasan (maks 200)", opsi, async () => {
  const { page, panggilan, galat, ctx } = await buka({ role: "admin", uid: "u2", fungsi: fungsiTiruan() });
  await keTautan(page, false); await page.click("[data-tl=tab][data-v=r]");
  assert.equal(await page.locator(".tl-rq").count(), 2); assert.equal(await page.locator("[data-tl=rsetuju]").count(), 1);
  await page.click("[data-tl=rtolak]"); assert.equal(await page.locator("#tl-rj").getAttribute("maxlength"), "200");
  await page.click("#tl-md [data-tl=rjok]"); assert.match(await page.locator("#tl-er").innerText(), /Tulis alasan/);
  assert.equal(panggilan.filter((x) => x[0] === "tautanDataPutus").length, 0);
  await page.fill("#tl-rj", "Gunakan tiga bulan dulu."); await page.click("#tl-md [data-tl=rjok]"); await page.waitForTimeout(150);
  assert.deepEqual(panggilan.find((x) => x[0] === "tautanDataPutus"), ["tautanDataPutus", { id: "r1", setuju: false, alasan: "Gunakan tiga bulan dulu." }]);
  await page.click("[data-tl=rsetuju]"); await page.waitForTimeout(150); // data tiruan tidak berubah, jadi tombol masih ada
  assert.deepEqual(panggilan.filter((x) => x[0] === "tautanDataPutus").at(-1), ["tautanDataPutus", { id: "r1", setuju: true }]);
  assert.match(await page.locator("#toast").innerText(), /Disetujui/);
  assert.deepEqual(galat, []); await ctx.close();
});

test("peramban: Setujui gagal (tanpa dialog) menampilkan toast galat, ID dan EN", opsi, async () => {
  for (const [bahasa, re] of [["id", /tidak punya hak/], ["en", /do not have permission/]]) {
    const { page, ctx, galat } = await buka({ role: "admin", uid: "u2", fungsi: fungsiTiruan({ tautanDataPutus: "permission-denied" }), bahasa });
    await keTautan(page, false); await page.click("[data-tl=tab][data-v=r]");
    await page.click("[data-tl=rsetuju]"); await page.waitForSelector("#toast:not([hidden])");
    assert.match(await page.locator("#toast").innerText(), re);
    assert.equal(await page.locator("#tl-md .dlg").count(), 0);
    assert.equal(await page.locator("[data-tl=rsetuju]").count(), 1); // tombol tetap ada untuk dicoba lagi
    assert.equal(galat.filter((x) => !/403|permission/i.test(x)).length, 0, galat.join("|")); await ctx.close();
  }
});

test("peramban: teks dari server di-escape (HTML sisipan tidak jalan)", opsi, async () => {
  const f = fungsiTiruan(); const jahat = async (n, d) => { const r = await f(n, d); if (n === "tautanDaftar") r.tautan[0].customerNama = "<img src=x onerror=window.__x=1>"; return r; };
  const { page, ctx } = await buka({ role: "admin", uid: "u2", fungsi: jahat });
  await keTautan(page, false);
  assert.equal(await page.locator("#tl-al img").count(), 0); assert.equal(await page.evaluate(() => window.__x), undefined);
  assert.match(await page.locator("#tl-al").innerText(), /<img src=x/); await ctx.close();
});

test("peramban HP: kartu ringkas sama tinggi, tombol Tautan baru hanya ikon, tanpa gulir mendatar, terang dan gelap", opsi, async () => {
  for (const tema of ["gelap", "terang"]) {
    const { page, galat, ctx } = await buka({ role: "head", uid: "u3", fungsi: fungsiTiruan(), lebar: 390, tinggi: 844, tema });
    await keTautan(page, true); await page.click("[data-tl=f][data-v=all]");
    const tinggi = await page.$$eval(".tl-card", (e) => [...new Set(e.map((x) => Math.round(x.getBoundingClientRect().height)))]);
    assert.equal(tinggi.length, 1, "tinggi kartu: " + tinggi);
    assert.equal(await page.locator(".tl-baru .tl-tx").isVisible(), false); assert.equal(await page.locator(".tl-baru").getAttribute("aria-label"), "Tautan baru");
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
    assert.equal(await page.locator(".tl-card .tl-mg").first().evaluate((e) => getComputedStyle(e).gridTemplateColumns.split(" ").length), 3);
    assert.deepEqual(galat, []); await ctx.close();
  }
});

test("peramban: Tautan baru membuka dialog Kirim ke customer di halaman Kontainer", opsi, async () => {
  const { page, ctx } = await buka({ role: "head", uid: "u3", fungsi: fungsiTiruan() });
  await keTautan(page, false); await page.click("[data-tl=baru]");
  await page.waitForSelector("#md .dlg"); assert.match(await page.locator("#md .dlg").innerText(), /Kirim ke customer/); await ctx.close();
});

test("peramban English: halaman dan dialog tanpa teks Indonesia tersisa", opsi, async () => {
  const { page, ctx } = await buka({ role: "head", uid: "u3", fungsi: fungsiTiruan(), bahasa: "en" });
  await keTautan(page, false);
  const ambil = () => page.evaluate(() => [...document.querySelectorAll(".tl, #tl-md")].map((e) => e.innerText).join("\n"));
  const periksa = async (l) => { const s = (await ambil()).split("\n").filter((x) => !/PT Contoh|Admin Contoh|Pemohon|Audit|Yearly|Kepala Contoh|Use the last/.test(x)).join("\n"); assert.doesNotMatch(s, KATA_ID, l); };
  await periksa("daftar"); await page.click("[data-tl=f][data-v=all]"); await periksa("semua");
  await page.click("[data-tl=px] >> nth=0"); await periksa("perpanjang"); await page.click("#tl-md [data-tl=dx]");
  await page.click("[data-tl=cb] >> nth=0"); await periksa("cabut"); await page.click("#tl-md [data-tl=dx]");
  await page.click("[data-tl=tab][data-v=r]"); await periksa("permintaan"); await page.click("[data-tl=rtolak]"); await page.click("#tl-md [data-tl=rjok]"); await periksa("tolak");
  assert.equal(await page.evaluate(() => document.documentElement.lang), "en"); await ctx.close();
});
