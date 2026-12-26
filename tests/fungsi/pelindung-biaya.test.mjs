// Pelindung biaya tautan publik: App Check, ringkasan 15 menit, batas buka, saklar darurat, batas catatan penolakan. Data fiktif.
// Kesepakatan: docs/kesepakatan/pelindung-biaya-tautan.md.
import { test, before, beforeEach, after } from 'node:test';
import assert from 'node:assert/strict';
import { initializeApp } from 'firebase-admin/app';
import { getFirestore, Timestamp } from 'firebase-admin/firestore';
import { sha256 } from '../../functions/logika.js';
import { wib } from '../../functions/logika-kontainer.js';

const P = 'demo-depo-isl', FN = `http://127.0.0.1:5001/${P}/asia-southeast2`, AUTH = 'http://127.0.0.1:9099';
initializeApp({ projectId: P });
const db = getFirestore();
// Emulator menerima token App Check tanpa tanda tangan (hanya di emulator).
const APPCHECK = `${Buffer.from('{"alg":"none"}').toString('base64url')}.${Buffer.from('{"sub":"demo"}').toString('base64url')}.x`;
const PUBLIK = ['tautanBaca', 'tautanKodeMinta', 'tautanKodeCek', 'tautanKomentar', 'tautanDataMinta', 'tautanFoto', 'tautanFotoBanyak'];
const dev = (c) => c.repeat(43);
let nIp = 0, ip;
const gantiIp = () => { ip = `10.200.${process.pid % 250}.${++nIp}`; };

let n = 0;
async function daftar(role) {
  const r = await (await fetch(`${AUTH}/identitytoolkit.googleapis.com/v1/accounts:signUp?key=x`, { method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ email: `pb${++n}-${process.pid}@contoh.test`, password: 'sandi-uji-123', returnSecureToken: true }) })).json();
  await db.doc(`users/${r.localId}`).set({ role, nama: `Pegawai ${role}`, aktif: true });
  return { uid: r.localId, token: r.idToken };
}
async function panggil(nama, data, u, appCheck = APPCHECK) {
  const h = { 'content-type': 'application/json', 'x-forwarded-for': ip }; if (u) h.authorization = `Bearer ${u.token}`;
  if (appCheck) h['x-firebase-appcheck'] = appCheck;
  const r = await fetch(`${FN}/${nama}`, { method: 'POST', headers: h, body: JSON.stringify({ data }) });
  const j = await r.json(); return { hasil: j.result, galat: j.error && j.error.status, alasan: j.error?.details?.alasan };
}
const ok = (r) => { assert.equal(r.galat, undefined, `${r.galat} ${r.alasan || ''}`); assert.equal(r.hasil.ok, true); return r.hasil; };
const hari = () => db.doc(`sistem/tautanPublik/harian/${wib().tgl}`);
const bersihSaklar = () => Promise.all([hari().delete(), db.doc('sistem/tautanPublik').delete()]);

let admin, head;
async function tautanBaru() {
  const t = ok(await panggil('tautanBuat', { penerimaId: 'c_PB_A' }, admin));
  return { ...t, buka: (p = dev('a'), lain = {}) => panggil('tautanBaca', { token: t.token, perangkat: p, ...lain }), ref: db.doc(`tautan/${t.id}`) };
}
const kontainer = (nomor, lain = {}) => db.collection('containers').add({ nomor, customerId: 'PB_A', status: 'in', ukuran: 20, tglMasuk: wib().tgl, ...lain });
before(async () => {
  gantiIp();
  [admin, head] = [await daftar('admin'), await daftar('head')];
  await db.doc('customers/PB_A').set({ nama: 'PT Contoh Biaya', jenis: 'forwarder' });
  ok(await panggil('penerimaSimpan', { tipe: 'customer', customerId: 'PB_A', email: ['biaya@contoh.test'], bahasa: 'id' }, admin));
});
beforeEach(async () => { gantiIp(); await bersihSaklar(); });
after(bersihSaklar);

test('App Check: tanpa token ditolak di semua fungsi publik sebelum menyentuh Firestore', async () => {
  const t = await tautanBaru();
  // Emulator tidak memeriksa tanda tangan token, jadi hanya "tanpa token" yang bisa diuji di sini.
  for (const nama of PUBLIK) assert.equal((await panggil(nama, { token: t.token, perangkat: dev('a') }, undefined, null)).galat, 'UNAUTHENTICATED', nama);
  assert.equal((await hari().get()).exists, false); // tidak terhitung: kode fungsi tidak jalan
  assert.equal((await t.ref.get()).data().perangkat.length, 0);
});

test('ringkasan daftar: dipakai ulang sampai 15 menit, disusun ulang sesudahnya atau saat jendela berubah', async () => {
  const lama = await kontainer('PBXU1000001'), t = await tautanBaru(), r = db.doc(`tautan/${t.id}/ringkasan/daftar`);
  assert.deepEqual(ok(await t.buka()).kontainer.map((k) => k.nomor), ['PBXU1000001']);
  const s = (await r.get()).data();
  assert.ok(s.isi.length > 0 && s.hapusPada);
  const baru = await kontainer('PBXU1000002');
  assert.equal(ok(await t.buka()).kontainer.length, 1); // masih ringkasan lama
  await r.update({ dibuat: Date.now() - 15 * 60_000 - 1000, klaim: 0 });
  assert.equal(ok(await t.buka()).kontainer.length, 2);
  // pembukaan lain sedang menyusun ulang: pakai yang lama
  await lama.delete(); await r.update({ dibuat: 0, klaim: Date.now() });
  assert.equal(ok(await t.buka()).kontainer.length, 2);
  await r.update({ awal: '1999-01-01' });
  assert.equal(ok(await t.buka()).kontainer.length, 1);
  await baru.delete();
});

test('batas buka 30 kali per jam per tautan; sesudahnya ditolak dari memori tanpa membaca Firestore', async () => {
  const t = await tautanBaru(), laju = db.doc(`batasLaju/${sha256(`tbb:${sha256(t.token)}`)}`);
  ok(await t.buka());
  await laju.update({ n: 29 });
  ok(await t.buka());
  assert.equal((await t.buka()).galat, 'RESOURCE_EXHAUSTED');
  await laju.delete(); // kalau masih membaca Firestore, panggilan berikut akan lolos
  assert.equal((await t.buka()).galat, 'RESOURCE_EXHAUSTED');
  assert.equal((await laju.get()).exists, false);
});

test('saklar darurat: mati melewati ambang, aplikasi internal tetap jalan, dibuka Head atau pulih hari berikutnya', async () => {
  const t = await tautanBaru();
  await db.doc('sistem/tautanPublik').set({ ambang: 2 });
  ok(await t.buka()); ok(await t.buka());
  const r = await t.buka();
  assert.equal(r.galat, 'UNAVAILABLE'); assert.equal(r.alasan, 'saklar');
  assert.equal((await hari().get()).data().mati, true);
  for (const nama of PUBLIK) assert.equal((await panggil(nama, { token: t.token, perangkat: dev('a'), id: 'x', ids: ['x'], dari: new Date().toISOString().slice(0, 10), sampai: new Date().toISOString().slice(0, 10), nama: 'Budi Contoh', kontak: 'b@contoh.test', alasan: 'audit', teks: 'cek seal' })).alasan, 'saklar', nama);
  const d = ok(await panggil('tautanDaftar', {}, admin));
  assert.deepEqual(d.saklar, { mati: true, n: 2, ambang: 2 });
  assert.equal((await panggil('tautanSaklarBuka', {}, admin)).galat, 'PERMISSION_DENIED');
  assert.equal((await panggil('tautanSaklarBuka', {})).galat, 'UNAUTHENTICATED');
  ok(await panggil('tautanSaklarBuka', {}, head));
  ok(await t.buka()); ok(await t.buka());
  assert.equal((await t.buka()).alasan, 'saklar'); // mati lagi bila terlampaui sekali lagi
  // keadaan kemarin tidak terbawa ke hari ini
  await hari().delete();
  await db.doc('sistem/tautanPublik/harian/2000-01-01').set({ n: 99, mati: true });
  ok(await t.buka());
});

test('#18: tetap 2 perangkat; catatan penolakan maks 50 per tautan per hari, sisanya dihitung dan ditandai', async () => {
  const t = await tautanBaru(), catatan = async () => (await db.collection('aksesTautan').where('tautanId', '==', t.id).where('hasil', '==', 'ditolak').get()).size;
  ok(await t.buka(dev('a'))); ok(await t.buka(dev('b')));
  assert.equal((await t.buka(dev('c'))).alasan, 'batas-perangkat');
  let s = (await t.ref.get()).data();
  assert.equal(s.tolakN, 1); assert.equal(s.tolakDicatatN, 1); assert.equal(s.banyakTolak, undefined);
  await t.ref.update({ tolakN: 49, tolakDicatatN: 49 });
  await t.buka(dev('d')); await t.buka(dev('e')); await t.buka(dev('f'));
  s = (await t.ref.get()).data();
  assert.equal(s.perangkat.length, 2);
  assert.equal(s.tolakN, 52); assert.equal(s.tolakDicatatN, 50); assert.equal(await catatan(), 2); // hanya c dan d yang tercatat
  assert.deepEqual(s.banyakTolak, { tgl: wib().tgl, n: 52 });
  const x = ok(await panggil('tautanDaftar', {}, admin)).tautan.find((y) => y.id === t.id);
  assert.deepEqual(x.banyakTolak, { tgl: wib().tgl, n: 52 });
  // hari baru: hitungan dan jatah catatan mulai lagi, tanda lama tetap terlihat
  await t.ref.update({ tolakTgl: '2000-01-01' });
  await t.buka(dev('g'));
  s = (await t.ref.get()).data();
  assert.equal(s.tolakN, 1); assert.equal(s.tolakDicatatN, 1); assert.equal(s.banyakTolak.n, 52); assert.equal(await catatan(), 3);
});

test('dokumen saklar tidak bisa dibaca atau ditulis klien', async () => {
  const u = `http://127.0.0.1:8080/v1/projects/${P}/databases/(default)/documents/sistem/tautanPublik`;
  await db.doc('sistem/tautanPublik').set({ ambang: 3000, dibuat: Timestamp.now() });
  for (const metode of ['GET', 'PATCH']) {
    const r = await fetch(u, { method: metode, headers: { authorization: `Bearer ${head.token}`, 'content-type': 'application/json' }, ...(metode === 'PATCH' ? { body: '{"fields":{}}' } : {}) });
    assert.equal(r.status, 403, metode);
  }
});

test('hitungan saklar: panggilan yang ditolak tidak menambah; unduhan banyak dihitung menurut dokumen yang dibaca', async () => {
  const c = await kontainer('PBXU1000009'), t = await tautanBaru(), n = async () => (await hari().get()).data()?.n || 0;
  await Promise.all(Array.from({ length: 9 }, (_, i) => c.collection('photos').add({ path: `containers/${c.id}/photos/foto000${i}.jpg`, arah: 'masuk', sisi: 'depan', urut: i, waktu: Timestamp.now(), dibatalkan: true })));
  ok(await t.buka());
  assert.equal(await n(), 2); // 1 panggilan + 1 untuk menyusun daftar
  ok(await panggil('tautanFotoBanyak', { token: t.token, perangkat: dev('a'), ids: [c.id] }));
  assert.equal(await n(), 5); // 1 panggilan + 10 dokumen
  await db.doc(`batasLaju/${sha256(`tbb:${sha256(t.token)}`)}`).set({ n: 30, mulai: Date.now() });
  assert.equal((await t.buka()).galat, 'RESOURCE_EXHAUSTED'); // ditolak Firestore: masih dihitung
  const sesudah = await n();
  for (let i = 0; i < 3; i++) assert.equal((await t.buka()).galat, 'RESOURCE_EXHAUSTED');
  assert.equal(await n(), sesudah); // ditolak dari memori: tidak dihitung
  await c.delete();
});
