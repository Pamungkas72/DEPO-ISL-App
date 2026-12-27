import { test } from 'node:test';
import assert from 'node:assert/strict';
import { halamanIR, bagiFoto, JENIS } from '../../public/js/cetak-ir.js';

const temuan = (n, foto = 1) => Array.from({ length: n }, (_, i) => ({ kode: 'D', sisi: 'kiri', ket: '', foto: Array.from({ length: foto }, (_, j) => `f${i}-${j}`) }));
const data = (x) => ({ nomor: 'ABCD1234567', ukuran: 20, tipe: 'DRY', ir: { nomor: 'IR-0000-0001', waktu: '2026-01-02 10:00', oleh: 'Krani Contoh' }, temuan: [], ...x });
const lembar = (x) => halamanIR(data(x), { logo: 'logo', tautan: 'https://contoh.test/app#k=abc' });
const hal = (h) => h.match(/class="ir"/g).length;

test('halaman: foto pertama D1 dan D2 di halaman 1, sisanya 6 per lanjutan, tidak ada yang terbuang', () => {
  const t = temuan(10, 4), { utama, lanjut } = bagiFoto(t);
  assert.deepEqual(utama.map((k) => k.f), ['f0-0', 'f1-0']);
  assert.equal(utama.length + lanjut.flat().length, 40);
  assert.ok(lanjut.every((h) => h.length <= 6));
  assert.equal(hal(lembar({ temuan: t })), 8);
  assert.equal(hal(lembar({ temuan: temuan(2) })), 1);
  assert.equal(hal(lembar({ temuan: temuan(3) })), 2);
  assert.equal(hal(lembar({})), 1);
});
test('isi pengguna di-escape', () => {
  const h = lembar({ sopir: '<img src=x onerror=a>', temuan: [{ kode: 'D', sisi: 'kiri', ket: '<script>a</script>', foto: [] }] });
  assert.doesNotMatch(h, /<script|<img src=x/);
});
test('komponen mengikuti tipe; tipe tak dikenal dianggap Dry', () => {
  assert.deepEqual(['DRY', 'HQ', 'RF', 'TNK', 'FLT', undefined].map(JENIS), ['dry', 'dry', 'rf', 'tk', 'fr', 'dry']);
  assert.match(lembar({ tipe: 'TNK' }), /Manhole (dan tutup|and cover)/);
});
test('tanpa temuan: 6 sisi, tanpa pil temuan', () => {
  const h = lembar({});
  assert.match(h, /ir-enam/);
  assert.doesNotMatch(h, /ir-pil"/);
});
