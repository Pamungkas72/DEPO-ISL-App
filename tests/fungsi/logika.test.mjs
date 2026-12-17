import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sha256, buatKode, kodeBentukSah, normalisasiWa, validasiPermintaan } from '../../functions/logika.js';

test('kode: 256 bit acak, bentuk sah, tidak berulang; hash heksadesimal 64', () => {
  const a = buatKode(), b = buatKode();
  assert.ok(kodeBentukSah(a)); assert.notEqual(a, b); assert.equal(a.length, 43);
  assert.match(sha256(a), /^[0-9a-f]{64}$/);
  for (const x of ['', 'pendek', 'a'.repeat(100), 'x'.repeat(41) + '!', null, 123]) assert.equal(kodeBentukSah(x), false);
});
test('nomor WhatsApp dinormalkan ke 08…; yang tidak sah ditolak', () => {
  assert.equal(normalisasiWa('+62 812-3456-789'), '0812123456789'.slice(0, 0) + '0812' + '3456789');
  assert.equal(normalisasiWa('08123456789'), '08123456789');
  assert.equal(normalisasiWa('6281234567890'), '081234567890');
  for (const x of ['abc', '123', '', null, '0812345']) assert.equal(normalisasiWa(x), null);
});
test('validasi permintaan akun', () => {
  const ok = validasiPermintaan({ nama: ' Budi Contoh ', email: 'Budi@Contoh.test', perusahaan: 'PT Contoh', wa: '08123456789' });
  assert.deepEqual(ok, { nama: 'Budi Contoh', email: 'budi@contoh.test', perusahaan: 'PT Contoh', wa: '08123456789' });
  const buruk = [null, {}, { nama: 'A', email: 'a@b.cc', perusahaan: 'PT Contoh', wa: '08123456789' },
    { nama: 'Budi', email: 'bukan-email', perusahaan: 'PT Contoh', wa: '08123456789' },
    { nama: 'Budi', email: 'a@b.cc', perusahaan: '', wa: '08123456789' },
    { nama: 'Budi', email: 'a@b.cc', perusahaan: 'PT Contoh', wa: 'x' },
    { nama: 'B'.repeat(81), email: 'a@b.cc', perusahaan: 'PT Contoh', wa: '08123456789' }];
  for (const x of buruk) assert.equal(validasiPermintaan(x), null);
});
