import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { KAMUS } from '../../public/js/kamus.js';
import { panggil, GalatAbsen, KODE_TETAP, kunciGalat, kompresBertahap, ukuranBase64, tautanFoto, lampiranSah, bolehUlangSama } from '../../public/js/absen-api.js';
import { buatFetchTiruan } from '../../public/js/absen-tiruan.js';

const balas = (j, status = 200) => ({ status, json: async () => j });
const opt = (fetchFn, tokens = []) => ({ ambilToken: async (paksa) => { tokens.push(paksa); return "tok" + tokens.length; }, fetchFn, alamat: "https://x.example/api/absen/" });

test('setiap kode galat kontrak punya teks ID dan EN', () => {
  for (const k of [...KODE_TETAP, "JARINGAN"]) { assert.ok(KAMUS.id["absen.g." + k], k); assert.ok(KAMUS.en["absen.g." + k], k); }
  assert.equal(kunciGalat("KODE_ASING"), "galat.umum");
});
test('kontrak mesin: daftar kode galat sama dengan dokumen kontrak', () => {
  const md = readFileSync('docs/kesepakatan/kontrak-fungsi-absen-depo.md', 'utf8');
  const dok = [...md.matchAll(/^\| `([A-Z_]+)` \| \d{3} \|/gm)].map((m) => m[1]).sort();
  assert.deepEqual([...KODE_TETAP].sort(), dok);
});
test('panggil: kirim Bearer + JSON, kembalikan data', async () => {
  let r; const d = await panggil("absenRiwayatSaya", { a: 1 }, opt(async (u, o) => { r = [u, o]; return balas({ ok: true, data: { x: 1 } }); }));
  assert.deepEqual(d, { x: 1 });
  assert.equal(r[0], "https://x.example/api/absen/absenRiwayatSaya");
  assert.equal(r[1].headers.Authorization, "Bearer tok1"); assert.equal(r[1].credentials, "omit");
});
test('panggil: TOKEN_KEDALUWARSA menyegarkan token dan mengulang sekali', async () => {
  const tokens = []; let n = 0;
  const d = await panggil("f", {}, opt(async () => (++n === 1 ? balas({ ok: false, kode: "TOKEN_KEDALUWARSA" }, 401) : balas({ ok: true, data: 7 })), tokens));
  assert.equal(d, 7); assert.deepEqual(tokens, [false, true]);
  await assert.rejects(panggil("f", {}, opt(async () => balas({ ok: false, kode: "TOKEN_KEDALUWARSA" }, 401))), (e) => e.kode === "TOKEN_KEDALUWARSA");
});
test('panggil: galat jaringan diulang sekali lalu JARINGAN; kode asing jadi GALAT_SERVER', async () => {
  let n = 0;
  await assert.rejects(panggil("f", {}, opt(async () => { n++; throw new TypeError("x"); })), (e) => e instanceof GalatAbsen && e.kode === "JARINGAN");
  assert.equal(n, 2);
  await assert.rejects(panggil("f", {}, opt(async () => balas({ ok: false, kode: "ANEH" }, 400))), (e) => e.kode === "GALAT_SERVER");
  await assert.rejects(panggil("f", {}, opt(async () => balas({ ok: false, kode: "DI_LUAR_ZONA", rinci: { jarak: 320 } }, 422))), (e) => e.kode === "DI_LUAR_ZONA" && e.rinci.jarak === 320);
});
test('percobaan ulang aman hanya untuk galat jaringan/server', () => {
  assert.ok(bolehUlangSama("JARINGAN") && bolehUlangSama("GALAT_SERVER")); assert.ok(!bolehUlangSama("SUDAH_MASUK") && !bolehUlangSama("DI_LUAR_ZONA"));
});
test('kompres foto: kualitas turun bertahap sampai <= 1 MB; gagal bila tetap besar', async () => {
  const lihat = []; const b = await kompresBertahap(async (q) => { lihat.push(q); return "A".repeat(q > 0.7 ? 2_000_000 : 400_000); });
  assert.ok(ukuranBase64(b) <= 1_000_000); assert.ok(lihat[0] === 0.92 && lihat.at(-1) <= 0.7);
  await assert.rejects(kompresBertahap(async () => "A".repeat(3_000_000)), (e) => e.kode === "FOTO_TIDAK_VALID");
});
test('lampiran dinas luar: maks 3 berkas x 1 MB, jenis terbatas', () => {
  const f = (size, type = "image/png") => ({ size, type });
  assert.ok(lampiranSah([f(1000), f(1_000_000, "application/pdf")]));
  assert.ok(!lampiranSah([f(1), f(1), f(1), f(1)])); assert.ok(!lampiranSah([f(1_000_001)])); assert.ok(!lampiranSah([f(10, "text/html")]));
});
test('tautan foto tim: hanya token bentuk aman', () => {
  assert.match(tautanFoto("abcdEFGH_1234-5678"), /absenFoto\?t=abcdEFGH_1234-5678$/);
  assert.equal(tautanFoto('x"><script>'), ""); assert.equal(tautanFoto("pendek"), "");
});
test('tiruan: absen masuk, masuk kedua ditolak, DI_LUAR_ZONA, hub mati', async () => {
  const kirim = (f, nama, badan) => panggil(nama, badan, { ambilToken: async () => "t", fetchFn: f, alamat: "/api/absen/" });
  const f = buatFetchTiruan("normal");
  assert.equal((await kirim(f, "absenRiwayatSaya", {})).bisaAbsen, true);
  assert.equal((await kirim(f, "absenCatat", { jenis: "masuk", foto: "AAAAAAAAAAAA" })).status, "tepat");
  await assert.rejects(kirim(f, "absenCatat", { jenis: "masuk", foto: "AAAAAAAAAAAA" }), (e) => e.kode === "SUDAH_MASUK");
  await assert.rejects(kirim(buatFetchTiruan("luar"), "absenCatat", { jenis: "masuk", foto: "AAAAAAAAAAAA" }), (e) => e.kode === "DI_LUAR_ZONA" && e.rinci.jarak === 320);
  await assert.rejects(kirim(buatFetchTiruan("hub-mati"), "absenRiwayatSaya", {}), (e) => e.kode === "JARINGAN");
});
test('hosting: izin kamera/lokasi hanya origin sendiri; CSP mengizinkan ISL HUB; layar absen no-store', () => {
  const fb = JSON.parse(readFileSync('firebase.json', 'utf8')), h = fb.hosting.headers;
  const semua = Object.fromEntries(h.find((x) => x.source === '**').headers.map((x) => [x.key, x.value]));
  assert.match(semua['Permissions-Policy'], /camera=\(\)/); assert.match(semua['Permissions-Policy'], /geolocation=\(\)/); assert.match(semua['Permissions-Policy'], /microphone=\(\)/); // semua halaman: tertutup
  const absen = h.find((x) => x.source === '/absen{,.html}').headers.find((x) => x.key === 'Permissions-Policy').value;
  assert.match(absen, /camera=\(self\)/); assert.match(absen, /geolocation=\(self\)/); assert.match(absen, /microphone=\(\)/); // hanya /absen
  assert.match(semua['Content-Security-Policy'], /connect-src[^;]*https:\/\/system-marketing-bd-isl-2026\.web\.app/);
  assert.doesNotMatch(semua['Content-Security-Policy'], /asia-southeast2-system-marketing-bd-isl-2026\.cloudfunctions\.net/); // klien hanya memanggil web.app/api/absen; jadwal dikirim dari server
  assert.doesNotMatch(semua['Content-Security-Policy'], /unsafe-inline.*script|script-src[^;]*unsafe-inline/);
  assert.ok(h.find((x) => x.source === '/absen{,.html}').headers.some((x) => x.value === 'no-store'));
});
test('absen.js: tidak menyimpan data absen di DEPO dan tidak membaca Firestore selain profil', () => {
  const js = readFileSync('public/js/absen.js', 'utf8');
  assert.doesNotMatch(js, /(setDoc|addDoc|updateDoc|collection\()/);
  assert.equal((js.match(/getDoc\(/g) || []).length, 1);
  assert.doesNotMatch(js, /innerHTML\s*=/); // isian pengguna/server tidak pernah masuk HTML mentah
});
