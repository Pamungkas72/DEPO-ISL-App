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
test('mintaAkun: tersimpan menunggu; ganda tidak menimpa dan dijawab sama; isian buruk ditolak', async () => {
  const d = { nama: 'Budi Contoh', email: 'Budi@Contoh.test', perusahaan: 'PT Contoh', wa: '0812-3456-789' };
  assert.equal((await panggil('mintaAkun', d)).hasil.ok, true);
  const s = await db.doc(`permintaanAkun/${sha256('budi@contoh.test')}`).get();
  assert.equal(s.data().status, 'menunggu'); assert.equal(s.data().wa, '08123456789');
  const ganda = await panggil('mintaAkun', { ...d, nama: 'Nama Palsu' });
  assert.equal(ganda.hasil.ok, true);
  assert.equal((await db.doc(`permintaanAkun/${sha256('budi@contoh.test')}`).get()).data().nama, 'Budi Contoh');
  await db.doc(`permintaanAkun/${sha256('budi@contoh.test')}`).update({ status: 'disetujui' });
  await panggil('mintaAkun', { ...d, nama: 'Nama Palsu 2' });
  assert.equal((await db.doc(`permintaanAkun/${sha256('budi@contoh.test')}`).get()).data().status, 'disetujui');
  assert.equal((await panggil('mintaAkun', { ...d, email: 'x' })).galat, 'INVALID_ARGUMENT');
});
