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
  for (const k of ["tl.f.aktif", "tl.f.lewat", "tl.f.dicabut", "tl.f.all", "tl.req.menunggu", "tl.req.disetujui", "tl.req.ditolak", "tl.url.tahun", "tl.url.bulan", "k.r.2", "k.r.3", "k.r.4", "k.nav.link"]) assert.ok(k in KAMUS.id && k in KAMUS.en, k);
});
test("tautan.js: tanpa atribut on*, skema berbahaya, eval, atau tulis Firestore dari klien; teks dari server di-escape", () => {
  assert.doesNotMatch(JS, /\son(click|change|input|submit|load|error|keydown)\s*=/i);
  assert.doesNotMatch(JS, /javascript:|\beval\(|new Function\(|\b(addDoc|setDoc|updateDoc|deleteDoc|writeBatch)\b|gstatic/);
  for (const f of ["label", "perangkat", "ip", "dibuatOlehNama", "nama", "kontak", "alasan", "diputusOlehNama", "alasanTolak"]) assert.match(JS, new RegExp(`esc\\([^)]*\\.${f}\\b`), f);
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
const T = (o) => ({ dibukaN: 0, dibukaAt: null, koreksiN: 0, dibuatOlehNama: "Admin Contoh A", tipe: "customer", sasaran: "c_cu1", perangkatN: 1, ...o });
const id = (c) => c.repeat(64);
const tautan = () => [
  T({ id: id("a"), label: "PT Contoh Alfa", dibuatAt: kini - 2 * H, kedaluwarsa: kini + 4.5 * H, status: "aktif", dibukaN: 3, dibukaAt: kini - H }),
  T({ id: id("b"), label: "PT Contoh Alfa", dibuatAt: kini - 3 * H, kedaluwarsa: kini + 2.5 * H, status: "aktif", dibukaN: 1, dibukaAt: kini - 2 * H, koreksiN: 2 }),
  T({ id: id("c"), label: "PT Contoh Beta", dibuatAt: kini - 12 * H, kedaluwarsa: kini - 5 * H, status: "lewat", dibukaN: 9, dibukaAt: kini - 6 * H }),
  T({ id: id("d"), label: "PT Contoh Beta", tipe: "grup", dibuatAt: kini - 14 * H, kedaluwarsa: kini - 7 * H, status: "dicabut" }),
  T({ id: id("e"), label: "PT Contoh Beta Dengan Nama Perusahaan Yang Sangat Panjang Sekali Sampai Terpotong", dibuatAt: kini - H, kedaluwarsa: kini + 6.5 * H, status: "aktif" }),
];
const permintaan = () => [
  { id: "r1", tautanId: id("a"), customerNama: "PT Contoh Alfa", dari: "2026-06-01", sampai: "2026-09-01", nama: "Pemohon Contoh", kontak: "0800-0000-0000", alasan: "Audit request.", status: "menunggu", dibuatAt: kini - 3600e3 },
  { id: "r2", tautanId: id("c"), customerNama: "PT Contoh Beta", dari: "2025-12-22", sampai: "2026-03-01", nama: "Pemohon Dua", kontak: "dua@contoh.test", alasan: "Yearly check.", status: "ditolak", dibuatAt: kini - 5 * H, diputusOlehNama: "Kepala Contoh", alasanTolak: "Use the last 3 months." },
];
const penerima = () => [
  { id: "c_cu1", tipe: "customer", label: "PT Contoh Alfa", customerIds: ["cu1"], email: ["alfa@contoh.test"], bahasa: "id" },
  { id: "g1", tipe: "grup", label: "Grup Contoh", customerIds: ["cu1", "cu2"], email: ["satu@contoh.test", "dua@contoh.test"], bahasa: "en" },
];
const akses = () => [
  { id: "l1", tautanId: id("a"), label: "PT Contoh Alfa", waktu: kini - 3600e3, hasil: "dibuka", baru: true, perangkat: "Android · Chrome", tanda: "ab12cd", ip: "203.0.113.5" },
  { id: "l2", tautanId: id("a"), label: "PT Contoh Alfa", waktu: kini - 1800e3, hasil: "ditolak", baru: false, perangkat: "Windows · Edge", tanda: "99ff00", ip: "203.0.113.9" },
];
function fungsiTiruan(gagal = {}, { emailSiap = true } = {}) {
  const S = { tautan: tautan(), permintaan: permintaan() };
  return async (n, d) => {
    if (gagal[n]) return { __galat: gagal[n] };
    if (n === "tautanDaftar") return { ok: true, emailSiap, penerima: penerima(), tautan: S.tautan, permintaan: S.permintaan };
    if (n === "tautanAkses") return { ok: true, akses: akses() };
    if (n === "tautanBuat") return { ok: true, url: "https://contoh.test/lihat#" + "t".repeat(43), kedaluwarsa: Date.now() + 7 * H };
    if (n === "laporanKirim") return { ok: true, terkirim: 2, gagal: 0 };
    if (n === "penerimaSimpan") return { ok: true, id: "c_cu1", tautanDicabut: false };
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

test("peramban desktop: tabel, hitungan filter, pencarian, jumlah perangkat, tanpa Perpanjang, tanpa galat konsol", opsi, async () => {
  const { page, galat, ctx } = await buka({ role: "admin", uid: "u2", fungsi: fungsiTiruan() });
  await keTautan(page, false);
  assert.equal(await page.locator("#tl-al tbody tr").count(), 3); // filter awal: Aktif
  assert.match(await page.locator(".tl-tabs").innerText(), /3 aktif[\s\S]*Penerima[\s\S]*Catatan akses[\s\S]*Permintaan data\s*1 baru/);
  assert.deepEqual(await page.locator(".tl-seg button").allInnerTexts().then((a) => a.map((x) => x.replace(/\s+/g, " "))), ["Aktif 3", "Kedaluwarsa 1", "Dicabut 1", "Semua 5"]);
  assert.match(await page.locator("#tl-al").innerText(), /1\/2 perangkat/);
  assert.equal(await page.locator("[data-tl=px]").count(), 0);
  await page.click("[data-tl=f][data-v=all]"); assert.equal(await page.locator("#tl-al tbody tr").count(), 5);
  await page.fill("#tl-q", "beta"); assert.equal(await page.locator("#tl-al tbody tr").count(), 3);
  await page.fill("#tl-q", "forwarder"); assert.equal(await page.locator("#tl-al tbody tr").count(), 1);
  await page.fill("#tl-q", "zzz"); assert.match(await page.locator("#tl-al").innerText(), /Tidak ada tautan yang cocok/);
  await page.click("[data-tl=reset]"); assert.equal(await page.locator("#tl-al tbody tr").count(), 5);
  assert.equal(await page.locator(".tl-baru .tl-tx").isVisible(), true); // desktop: tombol berteks
  assert.deepEqual(galat, []); await ctx.close();
});

test("peramban: cabut lewat dialog; Escape menutup tanpa panggilan", opsi, async () => {
  const { page, panggilan, galat, ctx } = await buka({ role: "admin", uid: "u3", fungsi: fungsiTiruan() });
  await keTautan(page, false);
  await page.click("[data-tl=cb] >> nth=1"); assert.match(await page.locator("#tl-md .dlg").innerText(), /langsung berhenti bekerja/);
  await page.keyboard.press("Escape"); assert.equal(await page.locator("#tl-md .dlg").count(), 0);
  assert.equal(panggilan.filter((x) => x[0] === "tautanCabut").length, 0);
  await page.click("[data-tl=cb] >> nth=1"); await page.click("#tl-md [data-tl=cbok]"); await page.waitForTimeout(150);
  assert.deepEqual(panggilan.find((x) => x[0] === "tautanCabut"), ["tautanCabut", { id: id("b") }]);
  assert.deepEqual(galat, []); await ctx.close();
});

test("peramban: kegagalan server tampil di dialog (tanpa menutupnya)", opsi, async () => {
  const { page, ctx } = await buka({ role: "admin", uid: "u3", fungsi: fungsiTiruan({ tautanCabut: "permission-denied" }) });
  await keTautan(page, false);
  await page.click("[data-tl=cb] >> nth=0"); await page.click("#tl-md [data-tl=cbok]"); await page.waitForTimeout(150);
  assert.match(await page.locator("#tl-er").innerText(), /tidak punya hak/);
  assert.equal(await page.locator("#tl-md .dlg").count(), 1); await ctx.close();
});

test("peramban: penerima - kirim report, buat tautan, simpan grup dengan validasi, hapus", opsi, async () => {
  const { page, panggilan, galat, ctx } = await buka({ role: "admin", uid: "u2", fungsi: fungsiTiruan() });
  await keTautan(page, false); await page.click("[data-tl=tab][data-v=p]");
  assert.equal(await page.locator(".tl-rq").count(), 2);
  await page.click("[data-tl=kirim] >> nth=0"); assert.match(await page.locator("#tl-md .dlg").innerText(), /Tautan lama langsung mati/);
  await page.click("#tl-md [data-tl=kirimok]"); await page.waitForSelector("#toast:not([hidden])");
  assert.deepEqual(panggilan.find((x) => x[0] === "laporanKirim"), ["laporanKirim", { penerimaId: "c_cu1" }]);
  await page.click("[data-tl=buat] >> nth=1"); await page.check("#tl-th"); await page.click("#tl-md [data-tl=buatok]"); await page.waitForSelector("#tl-url");
  assert.equal(panggilan.find((x) => x[0] === "tautanBuat")[1].setahun, true); assert.match(await page.locator("#tl-md .dlg").innerText(), /1 tahun terakhir/);
  assert.match(await page.inputValue("#tl-url"), /\/lihat#t{43}$/); await page.click("#tl-md [data-tl=dx]");
  await page.click("[data-tl=ubah][data-v='']");
  await page.selectOption("#tl-ft", "grup"); await page.fill("#tl-fn", "Grup Baru"); await page.fill("#tl-fe", "bukan-email");
  await page.click("#tl-md [data-tl=fmok]"); assert.match(await page.locator("#tl-er").innerText(), /email yang sah/);
  await page.fill("#tl-fe", "a@contoh.test, b@contoh.test"); await page.click("#tl-md [data-tl=fmok]"); assert.match(await page.locator("#tl-er").innerText(), /2-20 customer/);
  await page.locator("#tl-md [name=cids]").nth(0).check(); await page.locator("#tl-md [name=cids]").nth(1).check();
  await page.click("#tl-md [data-tl=fmok]"); await page.waitForTimeout(150);
  assert.deepEqual(panggilan.find((x) => x[0] === "penerimaSimpan")[1], { tipe: "grup", email: ["a@contoh.test", "b@contoh.test"], bahasa: "id", nama: "Grup Baru", customerIds: ["cu1", "cu2"] });
  await page.click("[data-tl=hapus] >> nth=1"); await page.click("#tl-md [data-tl=hapusok]"); await page.waitForTimeout(150);
  assert.deepEqual(panggilan.find((x) => x[0] === "penerimaHapus"), ["penerimaHapus", { id: "g1" }]);
  assert.deepEqual(galat, []); await ctx.close();
});

test("peramban: email belum aktif - Kirim report mati dan diberi penjelasan", opsi, async () => {
  const { page, ctx } = await buka({ role: "admin", uid: "u2", fungsi: fungsiTiruan({}, { emailSiap: false }) });
  await keTautan(page, false); await page.click("[data-tl=tab][data-v=p]");
  assert.equal(await page.locator("[data-tl=kirim]").first().isDisabled(), true);
  assert.match(await page.locator(".tl-ingat").innerText(), /penyedia email belum dipilih/); await ctx.close();
});

test("peramban: catatan akses desktop dan HP tanpa gulir mendatar", opsi, async () => {
  for (const hp of [false, true]) {
    const { page, ctx, galat } = await buka({ role: "head", uid: "u3", fungsi: fungsiTiruan(), ...(hp ? { lebar: 390, tinggi: 844 } : {}) });
    await keTautan(page, hp); await page.click("[data-tl=tab][data-v=a]");
    await page.waitForSelector(hp ? ".tl-card" : ".tl-tb");
    const s = await page.locator(".tl").innerText();
    for (const x of ["Perangkat baru", "Ditolak", "203.0.113.9"]) assert.ok(s.includes(x), x);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    await page.click("[data-tl=tab][data-v=p]"); assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    assert.deepEqual(galat, []); await ctx.close();
  }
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
  const f = fungsiTiruan(); const jahat = async (n, d) => { const r = await f(n, d); if (n === "tautanDaftar") r.tautan[0].label = "<img src=x onerror=window.__x=1>"; return r; };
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
    assert.equal(await page.locator(".tl-baru .tl-tx").isVisible(), false); assert.equal(await page.locator(".tl-baru").getAttribute("aria-label"), "Penerima baru");
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
    assert.equal(await page.locator(".tl-card .tl-mg").first().evaluate((e) => getComputedStyle(e).gridTemplateColumns.split(" ").length), 3);
    assert.deepEqual(galat, []); await ctx.close();
  }
});

test("peramban: Penerima baru dan 'Kirim ke customer' di Kontainer membuka daftar penerima", opsi, async () => {
  const { page, ctx } = await buka({ role: "head", uid: "u3", fungsi: fungsiTiruan() });
  await keTautan(page, false); await page.click("[data-tl=baru]");
  await page.waitForSelector("#tl-md #tl-fm"); await page.click("#tl-md [data-tl=dx]");
  assert.equal(await page.locator("[data-tl=tab][data-v=p]").getAttribute("aria-selected"), "true"); await ctx.close();
});

test("peramban English: halaman dan dialog tanpa teks Indonesia tersisa", opsi, async () => {
  const { page, ctx } = await buka({ role: "head", uid: "u3", fungsi: fungsiTiruan(), bahasa: "en" });
  await keTautan(page, false);
  const ambil = () => page.evaluate(() => [...document.querySelectorAll(".tl, #tl-md")].map((e) => e.innerText).join("\n"));
  const periksa = async (l) => { const s = (await ambil()).split("\n").filter((x) => !/Contoh|contoh|Pemohon|Audit|Yearly|Use the last|Indonesia$/.test(x)).join("\n"); assert.doesNotMatch(s, KATA_ID, l); };
  await periksa("daftar"); await page.click("[data-tl=f][data-v=all]"); await periksa("semua");
  await page.click("[data-tl=cb] >> nth=0"); await periksa("cabut"); await page.click("#tl-md [data-tl=dx]");
  await page.click("[data-tl=tab][data-v=p]"); await periksa("penerima");
  for (const a of ["kirim", "hapus"]) { await page.click(`[data-tl=${a}] >> nth=0`); await periksa(a); await page.click("#tl-md [data-tl=dx]"); }
  await page.click("[data-tl=ubah][data-v='']"); await periksa("form"); await page.selectOption("#tl-ft", "grup"); await page.click("#tl-md [data-tl=fmok]"); await periksa("form grup"); await page.click("#tl-md [data-tl=dx]");
  await page.click("[data-tl=buat] >> nth=0"); await periksa("buat"); await page.click("#tl-md [data-tl=buatok]"); await page.waitForSelector("#tl-url"); await periksa("url"); await page.click("#tl-md [data-tl=dx]");
  await page.click("[data-tl=tab][data-v=a]"); await page.waitForSelector(".tl-tb"); await periksa("akses");
  await page.click("[data-tl=tab][data-v=r]"); await periksa("permintaan"); await page.click("[data-tl=rtolak]"); await page.click("#tl-md [data-tl=rjok]"); await periksa("tolak");
  assert.equal(await page.evaluate(() => document.documentElement.lang), "en"); await ctx.close();
});

test("peramban: tanda banyak percobaan dan saklar darurat; Admin Depo tanpa tombol buka, Kepala Depo membukanya (HP dan desktop, ID/EN)", opsi, async () => {
  const fungsi = () => {
    const dasar = fungsiTiruan(); let mati = true;
    return async (n, d) => {
      if (n === "tautanSaklarBuka") { mati = false; return { ok: true }; }
      const r = await dasar(n, d);
      if (n !== "tautanDaftar") return r;
      return { ...r, saklar: { mati, n: 3000, ambang: 3000 }, tautan: r.tautan.map((x, i) => (i ? x : { ...x, banyakTolak: { tgl: "2026-12-22", n: 73 } })) };
    };
  };
  for (const [lebar, hp] of [[1280, false], [390, true]]) {
    const a = await buka({ role: "admin", uid: "u2", fungsi: fungsi(), lebar });
    await keTautan(a.page, hp);
    assert.match(await a.page.locator("#tl-al").innerText(), /Banyak percobaan: 73 \(22 Des\)/);
    assert.match(await a.page.locator(".tl-saklar").innerText(), /melewati 3000 panggilan[\s\S]*Kepala Depo/);
    assert.equal(await a.page.locator("[data-tl=skbuka]").count(), 0);
    if (hp) { await a.page.click("[data-tl=f][data-v=all]"); assert.equal((await a.page.$$eval(".tl-card", (e) => new Set(e.map((x) => Math.round(x.getBoundingClientRect().height))).size)), 1, "tanda tidak boleh meninggikan kartu"); }
    const h = await buka({ role: "head", uid: "u4", fungsi: fungsi(), lebar, bahasa: "en" });
    await keTautan(h.page, hp);
    assert.match(await h.page.locator("#tl-al").innerText(), /Many attempts: 73 \(22 Dec\)/);
    await h.page.click("[data-tl=skbuka]"); await h.page.waitForSelector(".tl-saklar", { state: "detached" });
    assert.ok(h.panggilan.some((x) => x[0] === "tautanSaklarBuka"));
    assert.ok(await h.page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    assert.deepEqual([...a.galat, ...h.galat], []); await a.ctx.close(); await h.ctx.close();
  }
});
