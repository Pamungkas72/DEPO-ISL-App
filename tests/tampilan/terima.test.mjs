// Uji layar penerimaan Krani (public/js/terima.js). Data fiktif.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { KAMUS } from "../../public/js/kamus.js";
import { bukaPeramban } from "./peramban-tiruan.mjs";

const baca = (f) => readFileSync(new URL("../../public/" + f, import.meta.url), "utf8");
const JS = baca("js/terima.js"), CSS = baca("css/terima.css");

test("terima.js: kunci kamus ada di id dan en; tanpa on*, eval, atau tulis Firestore", () => {
  for (const m of JS.matchAll(/\bt\("([a-zA-Z0-9_.]+)"\s*[),]/g)) if (!m[1].endsWith(".")) assert.ok(m[1] in KAMUS.id && m[1] in KAMUS.en, m[1]);
  for (const k of ["tr.s1", "tr.s2", "tr.s3", "tr.no.sah", "tr.no.salah", "tr.no.format", "k.kr.O", "k.ss.pintu", "k.rw.periksakunci"]) assert.ok(k in KAMUS.id && k in KAMUS.en, k);
  assert.doesNotMatch(JS, /\son(click|change|input|submit|load|error)\s*=|javascript:|\beval\(|\b(addDoc|setDoc|updateDoc|deleteDoc)\b/i);
  assert.doesNotMatch(CSS, /#[0-9a-fA-F]{3,8}\b|rgba?\(/);
});

const peramban = await bukaPeramban();
const opsi = peramban ? {} : { skip: "Playwright tidak tersedia" };
test.after(async () => { if (peramban) await peramban.tutup(); });
let PNG; // PNG asli dari tangkapan kecil supaya bisa didekode createImageBitmap
let urut = 0;
const fungsi = async (n) => (n === "kontainerPeriksaSimpan" ? { ok: true, id: "baru1" } : n === "kontainerLampiran" ? { ok: true, id: "foto" + ++urut } : n === "kontainerPeriksaKunci" ? { ok: true, nomor: "IR-2612-0001" } : { ok: true });
async function ambil(page, klik) { const [fc] = await Promise.all([page.waitForEvent("filechooser"), page.click(klik)]); await fc.setFiles({ name: "f.png", mimeType: "image/png", buffer: PNG }); }
const gulir = (page) => page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
const kontainer = () => [{ id: "c1", data: { periksa: { at: 1 }, nomor: "ABCU1000010", customerId: "cu1", status: "plan", nopolMasuk: "B 1 ABC", sopir: "Sopir Contoh", seal: "SL1" } }];

for (const [nama, o] of [["HP id", { lebar: 390, tinggi: 844 }], ["desktop en", { lebar: 1280, tinggi: 800, bahasa: "en", tema: "terang" }]]) {
  test(`peramban ${nama}: catat baru sampai IR; urutan panggilan server benar`, opsi, async () => {
    const { page, galat, panggilan, ctx } = await peramban.sesi({ role: "krani", uid: "u-krani", kontainer: kontainer(), fungsi, ...o });
    const dir = process.env.TANGKAPAN, foto = (x) => dir && page.screenshot({ path: `${dir}/${o.lebar}-${x}.png`, fullPage: true });
    await page.waitForSelector(".tr-hero");
    PNG = await page.screenshot({ clip: { x: 0, y: 0, width: 64, height: 48 } });
    assert.equal(await page.locator(".tr-qi").count(), 1); await foto(0);
    await page.click(".tr-hero");
    await page.fill("#tr-nomor", "DEMU1234561"); await page.click("[data-tr=lanjut]"); assert.ok((await page.locator(".tr .err").last().innerText()).length > 0);
    await page.fill("#tr-nomor", "DEMU1234560"); await page.fill("#tr-seal", "SL000123"); await foto(1); await page.click("[data-tr=lanjut]");
    for (let i = 0; i < 6; i++) await ambil(page, ".tr-vf");
    await page.click("[data-tr=hasil][data-v=rusak]"); await page.click("[data-tr=tambah]"); await page.click("[data-tr=kode][data-v=D]"); await page.click("[data-tr=sisi][data-v=kiri]");
    await ambil(page, "[data-tr=fototemuan]"); await foto(2); await page.click("[data-tr=simpantemuan]"); await page.click("[data-tr=lanjut]"); await foto(3);
    assert.equal(await gulir(page) <= 0, true);
    await page.click("[data-tr=kunci]"); await page.waitForSelector(".tr-done"); await foto(4);
    assert.match(await page.locator(".tr-done").innerText(), /IR-2612-0001/);
    assert.deepEqual(panggilan.map((x) => x[0]), ["kontainerPeriksaSimpan", ...Array(7).fill("kontainerLampiran"), "kontainerPeriksaKunci"]);
    assert.equal(panggilan.at(-1)[1].temuan[0].foto.length, 1);
    if (o.bahasa === "en") assert.doesNotMatch(await page.locator(".tr").innerText(), /\b(dan|yang|belum|sudah|foto|masuk|nomor|serahkan|penerimaan)\b/i);
    assert.deepEqual(galat, []); await ctx.close();
  });
}

test("peramban: kunci gagal, nomor diketik ulang, kunci lagi: foto tidak diunggah dua kali", opsi, async () => {
  let gagal = true;
  const { page, panggilan, ctx } = await peramban.sesi({ role: "krani", uid: "u-krani2", kontainer: kontainer(), lebar: 390, tinggi: 844, fungsi: async (n) => { if (n === "kontainerPeriksaKunci" && gagal) { gagal = false; throw new Error("putus"); } return fungsi(n); } });
  await page.waitForSelector(".tr-hero");
  PNG = await page.screenshot({ clip: { x: 0, y: 0, width: 64, height: 48 } });
  await page.click(".tr-hero"); await page.fill("#tr-nomor", "DEMU1234560"); await page.fill("#tr-seal", "SL1"); await page.click("[data-tr=lanjut]");
  for (let i = 0; i < 6; i++) await ambil(page, ".tr-vf");
  await page.click("[data-tr=lanjut]"); await page.click("[data-tr=kunci]"); await page.waitForSelector(".tr .err:not(:empty)");
  await page.click("[data-tr=kembali]"); await page.click("[data-tr=kembali]");
  await page.fill("#tr-nomor", "DEMU123456"); await page.fill("#tr-nomor", "DEMU1234560");
  await page.click("[data-tr=lanjut]"); await page.click("[data-tr=lanjut]"); await page.click("[data-tr=kunci]"); await page.waitForSelector(".tr-done");
  assert.equal(panggilan.filter((x) => x[0] === "kontainerLampiran").length, 6);
  await ctx.close();
});
