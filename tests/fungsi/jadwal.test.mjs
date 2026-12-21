import { test } from 'node:test';
import assert from 'node:assert/strict';
import { susunEntri, pecahBagian, hashIsi, badan, MAKS_ENTRI, MAKS_HARI } from '../../functions/jadwal.js';

test('susunEntri: shift 1/2 dan libur eksplisit; nilai dan uid aneh dibuang; urut', () => {
  const e = susunEntri([{ id: '2026-12-22', shifts: { uidB12345: 2, uidA12345: null, 'x y': 1, uidC12345: 3, uidD12345: 'a' } }, { id: 'salah', shifts: { uidA12345: 1 } }, { id: '2026-12-21', shifts: { uidA12345: 1 } }]);
  assert.deepEqual(e, [{ uidDepo: 'uidA12345', tanggal: '2026-12-21', shift: 1 }, { uidDepo: 'uidA12345', tanggal: '2026-12-22', shift: null }, { uidDepo: 'uidB12345', tanggal: '2026-12-22', shift: 2 }]);
});
test('pecahBagian: maks 120 entri dan 62 hari per bagian; tanggal tidak terpecah', () => {
  const mk = (n, orang) => { const x = []; for (let i = 0; i < n; i++) { const t = new Date(Date.UTC(2026, 11, 1 + i)).toISOString().slice(0, 10); for (let o = 0; o < orang; o++) x.push({ uidDepo: 'uid' + String(o).padStart(6, '0'), tanggal: t, shift: 1 }); } return x; };
  const a = pecahBagian(mk(30, 4)); assert.equal(a.length, 1); assert.equal(a[0].entri.length, 120);
  const b = pecahBagian(mk(31, 4)); assert.equal(b.length, 2); assert.ok(b.every((x) => x.entri.length <= MAKS_ENTRI));
  const c = pecahBagian(mk(70, 1)); assert.equal(c.length, 2); assert.ok(c.every((x) => (Date.parse(x.sampai) - Date.parse(x.dari)) / 86400000 + 1 <= MAKS_HARI));
  assert.equal(c.flatMap((x) => x.entri).length, 70);
  assert.deepEqual(pecahBagian([]), []);
});
test('hashIsi: isi sama = hash sama, isi berbeda = hash berbeda; badan sesuai kontrak', () => {
  const b = pecahBagian([{ uidDepo: 'uidA12345', tanggal: '2026-12-21', shift: 1 }]);
  assert.equal(hashIsi('depo-hlc', b), hashIsi('depo-hlc', JSON.parse(JSON.stringify(b))));
  assert.notEqual(hashIsi('depo-hlc', b), hashIsi('depo-lain', b));
  assert.deepEqual(Object.keys(badan('depo-hlc', 3, b[0])), ['depoId', 'versi', 'dari', 'sampai', 'entri']);
});
test('pecahBagian: tanggal yang dikosongkan di tepi rentang tetap masuk rentang; bagian bersambung', () => {
  const e = [{ uidDepo: 'uidA12345', tanggal: '2026-12-22', shift: 1 }];
  const a = pecahBagian(e, ['2026-12-21', '2026-12-22', '2026-12-25']); // 21 dan 25 dikosongkan
  assert.equal(a.length, 1); assert.equal(a[0].dari, '2026-12-21'); assert.equal(a[0].sampai, '2026-12-25'); assert.equal(a[0].entri.length, 1);
  const dua = ['2026-12-01', '2027-01-20', '2027-02-05'].map((tanggal) => ({ uidDepo: 'uidA12345', tanggal, shift: 1 })); // rentang 67 hari: dua bagian
  const b = pecahBagian(dua, dua.map((x) => x.tanggal));
  assert.equal(b.length, 2); assert.equal(b[1].dari, '2027-01-21'); assert.equal(b[1].sampai, '2027-02-05'); // bagian kedua mulai sehari setelah bagian pertama berakhir: tanpa celah
  assert.equal(pecahBagian([], []).length, 0);
});
