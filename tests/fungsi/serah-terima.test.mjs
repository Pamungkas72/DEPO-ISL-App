// Uji terpadu di emulator: serah-terima kode sekali pakai dan permintaan akun.
import { test, before } from 'node:test';
import assert from 'node:assert/strict';
import { initializeApp } from 'firebase-admin/app';
import { getFirestore, Timestamp } from 'firebase-admin/firestore';
import { sha256 } from '../../functions/logika.js';

const P = 'demo-depo-isl', FN = `http://127.0.0.1:5001/${P}/asia-southeast2`, AUTH = 'http://127.0.0.1:9099';
initializeApp({ projectId: P });
const db = getFirestore();

async function daftar(email, aktif = true) {
  const r = await (await fetch(`${AUTH}/identitytoolkit.googleapis.com/v1/accounts:signUp?key=x`, { method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ email, password: 'sandi-uji-123', returnSecureToken: true }) })).json();
  await db.doc(`users/${r.localId}`).set({ role: 'krani', nama: 'Contoh', aktif, entitasId: null });
  return { uid: r.localId, token: r.idToken };
}
async function panggil(nama, data, token) {
  const h = { 'content-type': 'application/json' }; if (token) h.authorization = `Bearer ${token}`;
  const r = await fetch(`${FN}/${nama}`, { method: 'POST', headers: h, body: JSON.stringify({ data }) });
  const j = await r.json(); return { status: r.status, hasil: j.result, galat: j.error && j.error.status };
}

test('buatKodeMasuk: wajib login dan akun aktif', async () => {
  assert.equal((await panggil('buatKodeMasuk', {})).galat, 'UNAUTHENTICATED');
  const non = await daftar('nonaktif@contoh.test', false);
  assert.equal((await panggil('buatKodeMasuk', {}, non.token)).galat, 'PERMISSION_DENIED');
});
test('kode sekali pakai: tukar berhasil sekali, ulang ditolak; hanya hash tersimpan', async () => {
  const u = await daftar('aktif@contoh.test');
  const { hasil } = await panggil('buatKodeMasuk', {}, u.token);
  assert.equal(hasil.kode.length, 43);
  const simpan = await db.doc(`kodeMasuk/${sha256(hasil.kode)}`).get();
  assert.ok(simpan.exists); assert.equal(simpan.data().uid, u.uid);
  assert.equal((await db.doc(`kodeMasuk/${hasil.kode}`).get()).exists, false);
  const t1 = await panggil('tukarKodeMasuk', { kode: hasil.kode });
  assert.ok(typeof t1.hasil.token === 'string' && t1.hasil.token.length > 100);
  assert.equal((await panggil('tukarKodeMasuk', { kode: hasil.kode })).galat, 'NOT_FOUND');
});
test('kode kedaluwarsa, salah bentuk, dan akun dinonaktifkan sesudah kode terbit ditolak', async () => {
  const u = await daftar('kadaluarsa@contoh.test');
  const lama = 'L'.repeat(43);
  await db.doc(`kodeMasuk/${sha256(lama)}`).set({ uid: u.uid, kedaluwarsa: Date.now() - 1000, dipakai: false, hapusPada: Timestamp.now() });
  assert.equal((await panggil('tukarKodeMasuk', { kode: lama })).galat, 'NOT_FOUND');
  assert.equal((await panggil('tukarKodeMasuk', { kode: 'pendek' })).galat, 'INVALID_ARGUMENT');
  const { hasil } = await panggil('buatKodeMasuk', {}, u.token);
  await db.doc(`users/${u.uid}`).update({ aktif: false });
  assert.equal((await panggil('tukarKodeMasuk', { kode: hasil.kode })).galat, 'PERMISSION_DENIED');
});
// Diubah 22 Des 2026 (keputusan pemilik): tidak ada login customer, pendaftaran akun ditutup.
test('mintaAkun: ditutup dan tidak menyimpan apa pun', async () => {
  const d = { nama: 'Budi Contoh', email: 'budi@contoh.test', perusahaan: 'PT Contoh', wa: '0812-3456-789' };
  assert.equal((await panggil('mintaAkun', d)).galat, 'FAILED_PRECONDITION');
  assert.equal((await db.doc(`permintaanAkun/${sha256('budi@contoh.test')}`).get()).exists, false);
});
test('akun berperan customer tidak mendapat kode masuk', async () => {
  const u = await daftar('cust@contoh.test');
  await db.doc(`users/${u.uid}`).update({ role: 'customer' });
  assert.equal((await panggil('buatKodeMasuk', {}, u.token)).galat, 'PERMISSION_DENIED');
});
test('sesi hasil serah-terima tidak bisa membuat kode baru (batas 24 jam tidak bisa diperpanjang)', async () => {
  const u = await daftar('rantai@contoh.test');
  const { hasil } = await panggil('buatKodeMasuk', {}, u.token);
  const { hasil: tukar } = await panggil('tukarKodeMasuk', { kode: hasil.kode });
  const r = await fetch(`http://${process.env.FIREBASE_AUTH_EMULATOR_HOST}/identitytoolkit.googleapis.com/v1/accounts:signInWithCustomToken?key=demo`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ token: tukar.token, returnSecureToken: true }) }).then((x) => x.json());
  assert.ok(r.idToken);
  assert.equal((await panggil('buatKodeMasuk', {}, r.idToken)).galat, 'UNAUTHENTICATED');
});
