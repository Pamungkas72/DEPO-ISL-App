// Pengirim jadwal terhadap Firestore emulator (kirim ke ISL HUB ditiru).
import { test, before } from 'node:test';
import assert from 'node:assert/strict';
import { initializeApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { kirimJadwal } from '../../functions/jadwal-hub.js';

let db;
before(async () => {
  initializeApp({ projectId: 'demo-depo-isl' }); db = getFirestore();
  await db.doc('jadwalShift/2026-12-21').set({ shifts: { uidA12345: 1, uidB12345: 2 } });
  await db.doc('jadwalShift/2026-12-22').set({ shifts: { uidA12345: 2, uidB12345: null } });
});
const jalan = (kirim) => kirimJadwal({ db, kirim, depoId: 'depo-hlc', dari: '2026-12-21' });

test('kirim pertama: versi 1, isi sesuai kontrak; kirim ulang isi sama tidak mengirim lagi', async () => {
  const dikirim = []; const kirim = async (b) => { dikirim.push(b); return {}; };
  assert.equal((await jalan(kirim)).dikirim, 1);
  assert.equal(dikirim[0].versi, 1); assert.equal(dikirim[0].depoId, 'depo-hlc'); assert.equal(dikirim[0].entri.length, 4);
  assert.equal((await jalan(kirim)).sama, true); assert.equal(dikirim.length, 1);
});
test('gagal kirim: versi sama dipakai saat ulang (idempoten); jadwal berubah: versi naik', async () => {
  await db.doc('jadwalShift/2026-12-23').set({ shifts: { uidA12345: 1 } });
  let n = 0; const dikirim = [];
  await assert.rejects(jalan(async (b) => { dikirim.push(b); n++; throw Object.assign(new Error('x'), { kode: 'GALAT_SERVER' }); }));
  assert.equal(dikirim[0].versi, 2);
  await jalan(async (b) => { dikirim.push(b); return {}; });
  assert.equal(dikirim[1].versi, 2); // ulang dengan versi yang sama
  await db.doc('jadwalShift/2026-12-23').set({ shifts: { uidA12345: 2 } });
  await jalan(async (b) => { dikirim.push(b); return {}; });
  assert.equal(dikirim[2].versi, 3);
});
test('VERSI_LAMA dari ISL HUB: versi berikutnya melewati yang tersimpan di sana', async () => {
  await db.doc('jadwalShift/2026-12-24').set({ shifts: { uidA12345: 1 } });
  await assert.rejects(jalan(async () => { throw Object.assign(new Error('x'), { kode: 'VERSI_LAMA', rinci: { versi: 40 } }); }));
  const dikirim = []; await jalan(async (b) => { dikirim.push(b); return {}; });
  assert.equal(dikirim[0].versi, 41);
});
test('tanggal dikosongkan di tepi rentang tetap dikirim (rentang dari id dokumen)', async () => {
  await db.doc('jadwalShift/2026-12-30').set({ shifts: {} });
  const dikirim = []; await jalan(async (b) => { dikirim.push(b); return {}; });
  assert.equal(dikirim.at(-1).sampai, '2026-12-30');
});
