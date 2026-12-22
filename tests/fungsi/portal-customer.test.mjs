// Uji portal customer tanpa login: jendela 3 bulan, permintaan data, perpanjang, daftar admin, ZIP banyak berkas. Data fiktif.
// Kontrak: docs/kesepakatan/portal-customer.md. Memakai customer sendiri (CUST_P1/CUST_P2) agar tidak mengganggu kontainer.test.mjs.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { initializeApp } from 'firebase-admin/app';
import { getFirestore, Timestamp, FieldValue } from 'firebase-admin/firestore';
import { getStorage } from 'firebase-admin/storage';
import { sha256 } from '../../functions/logika.js';
import { awalJendela, mundurBulan, wib, stempelWib } from '../../functions/logika-kontainer.js';

const P = 'demo-depo-isl', FN = `http://127.0.0.1:5001/${P}/asia-southeast2`, AUTH = 'http://127.0.0.1:9099';
initializeApp({ projectId: P, storageBucket: `${P}.appspot.com` });
const db = getFirestore(), bucket = getStorage().bucket();

let n = 0;
async function daftar(role, aktif = true, entitasId = null) {
  const r = await (await fetch(`${AUTH}/identitytoolkit.googleapis.com/v1/accounts:signUp?key=x`, { method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ email: `p${++n}-${role}@contoh.test`, password: 'sandi-uji-123', returnSecureToken: true }) })).json();
  await db.doc(`users/${r.localId}`).set({ role, nama: `Pegawai ${role} P${n}`, aktif, entitasId });
  return { uid: r.localId, token: r.idToken, nama: `Pegawai ${role} P${n}` };
}
async function panggil(nama, data, u) {
  const h = { 'content-type': 'application/json' }; if (u) h.authorization = `Bearer ${u.token}`;
  const r = await fetch(`${FN}/${nama}`, { method: 'POST', headers: h, body: JSON.stringify({ data }) });
  const j = await r.json(); return { status: r.status, hasil: j.result, galat: j.error && j.error.status, pesan: j.error && j.error.message };
}
const ok = (r) => { assert.equal(r.galat, undefined, `${r.galat}: ${r.pesan}`); assert.equal(r.hasil.ok, true); return r.hasil; };
const bersihLaju = () => db.recursiveDelete(db.collection('batasLaju')); // batas laju per alamat dipakai bersama semua uji
const unggah = (path, isi, contentType) => bucket.file(path).save(isi, { contentType, resumable: false });
const BERSAMA = { customerId: 'CUST_P1', consignee: 'PT Contoh Penerima', ukuran: 20, isi: 'FCL', arah: 'imp', seal: 'SL0001', nopolMasuk: 'B 1234 XYZ' };
const hariIni = () => wib().tgl, bulanLalu = (b) => mundurBulan(hariIni(), b);

let krani, admin, head, cust, K, T; // K: id kontainer; T: tautan utama
before(async () => {
  await db.doc('customers/CUST_P1').set({ nama: 'PT Contoh Portal', jenis: 'forwarder' });
  await db.doc('customers/CUST_P2').set({ nama: 'PT Contoh Lain', jenis: 'importir' });
  [krani, admin, head, cust] = [await daftar('krani'), await daftar('admin'), await daftar('head'), await daftar('customer', true, 'CUST_P1')];
  const masuk = async (nomor, bersama = {}) => ok(await panggil('kontainerCatatMasuk', { bersama: { ...BERSAMA, ...bersama }, items: [{ nomor }] }, admin)).ids[0];
  const keluarkan = (id, tgl, status = 'out') => db.doc(`containers/${id}`).update({ status, tglKeluar: tgl, jamKeluar: '10:00' });
  K = {
    depoLama: await masuk('PRTU5000014'), keluarBaru: await masuk('PRTU5000022'), keluar2: await masuk('PRTU5000030'), keluar5: await masuk('PRTU5000048'),
    keluar9: await masuk('PRTU5000055'), keluar14: await masuk('PRTU5000063'), tagihLama: await masuk('PRTU5000071'), tagihBaru: await masuk('PRTU5000089'),
    hapus: await masuk('PRTU5000097'), lain: await masuk('PRTU5000105', { customerId: 'CUST_P2' }),
  };
  await db.doc(`containers/${K.depoLama}`).update({ tglMasuk: '2025-01-05' }); // masih di depo walau masuk lama sekali
  ok(await panggil('kontainerKeluar', { ids: [K.keluarBaru], nopolKeluar: 'B 5 ABC' }, admin));
  await keluarkan(K.keluar2, bulanLalu(2)); await keluarkan(K.keluar5, bulanLalu(5)); await keluarkan(K.keluar9, bulanLalu(9)); await keluarkan(K.keluar14, bulanLalu(14));
  await keluarkan(K.tagihLama, bulanLalu(8), 'inv'); await keluarkan(K.tagihBaru, bulanLalu(1), 'inv');
  ok(await panggil('kontainerHapus', { id: K.hapus, alasan: 'Dobel dengan catatan lain' }, head));
  T = ok(await panggil('tautanBuat', { customerId: 'CUST_P1', hari: 3 }, admin));
  await bersihLaju();
});
after(bersihLaju);

const lihat = async (token = T.token, id) => ok(await panggil('tautanBaca', { token, ...(id ? { id } : {}) }));
const ids = (r) => r.kontainer.map((k) => k.id);
const tglKe = async (token = T.token) => (await lihat(token)).batasMulai;

test('tautanBuat menyimpan nama customer, pembuat, jumlah, dan penghitung awal', async () => {
  const s = (await db.doc(`tautan/${T.id}`).get()).data();
  assert.equal(s.customerNama, 'PT Contoh Portal'); assert.equal(s.dibuatOlehNama, admin.nama); assert.equal(s.jumlah, null); assert.equal(s.dibukaN, 0); assert.equal(s.koreksiN, 0); assert.equal(s.dibukaAt, null);
  const t2 = ok(await panggil('tautanBuat', { customerId: 'CUST_P1', hari: 1, ids: [K.depoLama, K.keluar2] }, admin));
  assert.equal((await db.doc(`tautan/${t2.id}`).get()).data().jumlah, 2);
});

test('jendela 3 bulan: di depo selalu tampil, keluar/ditagih hanya dalam 3 bulan, lainnya tidak dikirim', async () => {
  const r = await lihat();
  const tampil = new Set(ids(r));
  for (const x of ['depoLama', 'keluarBaru', 'keluar2', 'tagihBaru']) assert.ok(tampil.has(K[x]), x);
  for (const x of ['keluar5', 'keluar9', 'keluar14', 'tagihLama', 'hapus', 'lain']) assert.equal(tampil.has(K[x]), false, x);
  assert.equal(r.batasMulai, stempelWib(awalJendela(), '00:00').getTime()); assert.equal(r.permintaan, null);
  assert.equal(JSON.stringify(r).includes('PRTU5000048'), false); // nomor di luar jendela tidak ikut terkirim
  // tautan dengan ids juga disaring jendela
  const t2 = ok(await panggil('tautanBuat', { customerId: 'CUST_P1', hari: 1, ids: [K.depoLama, K.keluar5] }, admin));
  assert.deepEqual(ids(await lihat(t2.token)), [K.depoLama]);
});
test('tautanBaca: rencana masuk tampil, terpotong salah, batasHari dari customer (bawaan 14, di luar 1-365 diabaikan)', async () => {
  const rencana = ok(await panggil('kontainerCatatMasuk', { bersama: { ...BERSAMA, status: 'plan', seal: '', consignee: '' }, items: [{ nomor: 'PRTU5000113' }] }, admin)).ids[0];
  const r = await lihat();
  assert.ok(ids(r).includes(rencana)); assert.equal(r.terpotong, false); assert.equal(r.batasHari, 14);
  const ref = db.doc('customers/CUST_P1');
  try {
    for (const [nilai, hasil] of [[30, 30], [365, 365], [0, 14], [366, 14], [7.5, 14], ['30', 14]]) { await ref.update({ batasHari: nilai }); assert.equal((await lihat()).batasHari, hasil, String(nilai)); }
  } finally { await ref.update({ batasHari: FieldValue.delete() }); }
  assert.equal((await lihat()).batasHari, 14);
  const t2 = ok(await panggil('tautanBuat', { customerId: 'CUST_P1', hari: 1, ids: [K.depoLama, rencana] }, admin)); // tautan ids juga dipotong dengan fungsi yang sama
  assert.deepEqual(new Set(ids(await lihat(t2.token))), new Set([K.depoLama, rencana])); assert.equal((await lihat(t2.token)).terpotong, false);
});
test('tautanBaca dengan id: hanya kontainer itu (tanpa memuat daftar), struktur lain tetap; batas laju per token 300/jam', async () => {
  await bersihLaju();
  const r = await lihat(T.token, K.keluar2);
  assert.deepEqual(r.kontainer.map((k) => k.id), [K.keluar2]); assert.equal(r.rincian.id, K.keluar2); assert.equal(r.terpotong, false);
  for (const f of ['customer', 'kedaluwarsa', 'batasMulai', 'permintaan', 'batasHari']) assert.ok(f in r, f);
  // batas per token: isi penghitung sampai penuh lewat dokumen batasLaju, lalu panggilan berikutnya ditolak
  const t = ok(await panggil('tautanBuat', { customerId: 'CUST_P1', hari: 1 }, admin));
  await db.collection('batasLaju').doc(sha256(`tb:${sha256(t.token)}`)).set({ n: 300, mulai: Date.now(), hapusPada: Timestamp.fromMillis(Date.now() + 7200_000) });
  assert.equal((await panggil('tautanBaca', { token: t.token })).galat, 'RESOURCE_EXHAUSTED');
  assert.equal(ok(await panggil('tautanBaca', { token: T.token })).ok, true); // token lain tidak terpengaruh
  await bersihLaju();
});
test('rincian, foto, dan komentar kontainer di luar jendela not-found yang sama dengan kontainer asing', async () => {
  const asing = await panggil('tautanBaca', { token: T.token, id: K.lain });
  assert.equal(asing.galat, 'NOT_FOUND');
  for (const x of ['keluar5', 'keluar14', 'tagihLama']) {
    const g = await panggil('tautanBaca', { token: T.token, id: K[x] });
    assert.equal(g.galat, 'NOT_FOUND', x); assert.equal(g.pesan, asing.pesan);
    assert.equal((await panggil('tautanFoto', { token: T.token, id: K[x], path: `containers/${K[x]}/photos/abcdefgh.jpg` })).galat, 'NOT_FOUND');
    assert.equal((await panggil('tautanKomentar', { token: T.token, id: K[x], nama: 'Budi Contoh', kontak: 'budi@contoh.test', teks: 'Mohon dicek.' })).galat, 'NOT_FOUND');
  }
  for (const x of ['depoLama', 'keluar2', 'tagihBaru']) assert.equal((await lihat(T.token, K[x])).rincian.id, K[x]);
  assert.equal((await db.collection(`containers/${K.keluar5}/komentar`).get()).size, 0);
});

test('dibukaN/dibukaAt: dihitung pada panggilan tanpa id, maksimal sekali per menit; koreksiN naik oleh komentar', async () => {
  await bersihLaju();
  const t = ok(await panggil('tautanBuat', { customerId: 'CUST_P1', hari: 2 }, admin)), ref = db.doc(`tautan/${t.id}`);
  await lihat(t.token);
  let s = (await ref.get()).data(); assert.equal(s.dibukaN, 1); assert.ok(s.dibukaAt);
  await lihat(t.token); assert.equal((await ref.get()).data().dibukaN, 1); // masih dalam semenit
  await lihat(t.token, K.depoLama); assert.equal((await ref.get()).data().dibukaN, 1); // rincian tidak dihitung
  await ref.update({ dibukaAt: Timestamp.fromMillis(Date.now() - 120_000) });
  await lihat(t.token); assert.equal((await ref.get()).data().dibukaN, 2);
  ok(await panggil('tautanKomentar', { token: t.token, id: K.depoLama, nama: 'Budi Contoh', kontak: 'budi@contoh.test', teks: 'Mohon dicek seal.' }));
  assert.equal((await ref.get()).data().koreksiN, 1);
});
test('tautan lama tanpa field baru tetap jalan (nilai bawaan)', async () => {
  const token = 'L'.repeat(43), id = sha256(token);
  await db.doc(`tautan/${id}`).set({ customerId: 'CUST_P1', kedaluwarsa: Timestamp.fromMillis(Date.now() + 86400_000), dibuatOleh: admin.uid, dibuatAt: Timestamp.now(), dicabut: false, hapusPada: Timestamp.fromMillis(Date.now() + 2 * 86400_000) });
  const r = await lihat(token);
  assert.equal(r.permintaan, null); assert.ok(r.kontainer.length >= 4);
  ok(await panggil('tautanKomentar', { token, id: K.depoLama, nama: 'Budi Contoh', kontak: 'budi@contoh.test', teks: 'Komentar tautan lama.' }));
  const d = (await db.doc(`tautan/${id}`).get()).data(); assert.equal(d.koreksiN, 1); assert.equal(d.dibukaN, 1);
  const l = ok(await panggil('tautanDaftar', {}, admin)).tautan.find((x) => x.id === id);
  assert.equal(l.customerNama, 'PT Contoh Portal'); assert.equal(l.dibuatOlehNama, admin.nama); assert.equal(l.jumlah, null); assert.equal(l.status, 'aktif');
  await db.doc(`tautan/${id}`).delete();
});

test('permintaan data: minta, ganda ditolak, tolak dengan alasan, setuju memundurkan jendela, yang terluas menang', async () => {
  await bersihLaju();
  const t = ok(await panggil('tautanBuat', { customerId: 'CUST_P1', hari: 5 }, admin)), token = t.token;
  const minta = (periode, lebih = {}) => panggil('tautanDataMinta', { token, periode, nama: 'Budi Contoh', kontak: 'budi@contoh.test', alasan: 'Perlu untuk rekonsiliasi', ...lebih });
  for (const b of [{ periode: '3' }, { nama: 'B' }, { kontak: 'x' }, { alasan: '' }, { alasan: 'x'.repeat(301) }]) assert.equal((await minta('6', b)).galat, 'INVALID_ARGUMENT', JSON.stringify(b).slice(0, 30));
  assert.equal((await panggil('tautanDataMinta', { token: 'z'.repeat(43), periode: '6', nama: 'Budi Contoh', kontak: 'budi@contoh.test', alasan: 'Perlu' })).galat, 'NOT_FOUND');
  assert.equal((await db.collection('permintaanData').where('tautanId', '==', t.id).get()).size, 0);
  ok(await minta('6'));
  assert.deepEqual((await lihat(token)).permintaan, { status: 'menunggu', periode: '6', alasanTolak: null });
  assert.equal((await minta('12')).galat, 'ALREADY_EXISTS'); // satu menunggu per tautan
  const q = (await db.collection('permintaanData').where('tautanId', '==', t.id).get()).docs; assert.equal(q.length, 1);
  const p1 = q[0]; assert.equal(p1.data().status, 'menunggu'); assert.equal(p1.data().customerId, 'CUST_P1'); assert.equal(p1.data().nama, 'Budi Contoh'); assert.ok(p1.data().dibuatAt && p1.data().hapusPada);
  // keluar 5 bulan belum tampil selama menunggu
  assert.equal(ids(await lihat(token)).includes(K.keluar5), false);
  // keputusan: hanya admin ke atas; tolak wajib alasan <= 200; data tidak ada
  assert.equal((await panggil('tautanDataPutus', { id: p1.id, setuju: true }, krani)).galat, 'PERMISSION_DENIED');
  assert.equal((await panggil('tautanDataPutus', { id: p1.id, setuju: true }, cust)).galat, 'PERMISSION_DENIED');
  assert.equal((await panggil('tautanDataPutus', { id: p1.id, setuju: true })).galat, 'UNAUTHENTICATED');
  assert.equal((await panggil('tautanDataPutus', { id: p1.id, setuju: true }, await daftar('admin', false))).galat, 'PERMISSION_DENIED');
  assert.equal((await panggil('tautanDataPutus', { id: p1.id, setuju: false }, admin)).galat, 'INVALID_ARGUMENT');
  assert.equal((await panggil('tautanDataPutus', { id: p1.id, setuju: false, alasan: 'x'.repeat(201) }, admin)).galat, 'INVALID_ARGUMENT');
  assert.equal((await panggil('tautanDataPutus', { id: 'tidakada', setuju: true }, admin)).galat, 'NOT_FOUND');
  ok(await panggil('tautanDataPutus', { id: p1.id, setuju: false, alasan: 'Data belum perlu dibuka' }, admin));
  const d1 = (await p1.ref.get()).data(); assert.equal(d1.status, 'ditolak'); assert.equal(d1.alasanTolak, 'Data belum perlu dibuka'); assert.equal(d1.diputusOleh, admin.uid); assert.equal(d1.diputusOlehNama, admin.nama); assert.ok(d1.diputusAt);
  assert.deepEqual((await lihat(token)).permintaan, { status: 'ditolak', periode: '6', alasanTolak: 'Data belum perlu dibuka' });
  assert.equal((await panggil('tautanDataPutus', { id: p1.id, setuju: true }, head)).galat, 'FAILED_PRECONDITION'); // sudah diputuskan
  assert.equal(ids(await lihat(token)).includes(K.keluar5), false);
  // ajukan ulang setelah ditolak, disetujui 6 bulan: keluar 5 bulan tampil, 9 bulan belum
  ok(await minta('6'));
  const p2 = (await db.collection('permintaanData').where('tautanId', '==', t.id).where('status', '==', 'menunggu').get()).docs[0];
  ok(await panggil('tautanDataPutus', { id: p2.id, setuju: true }, head));
  let r = await lihat(token); assert.deepEqual(r.permintaan, { status: 'disetujui', periode: '6', alasanTolak: null });
  assert.equal(r.batasMulai, stempelWib(mundurBulan(hariIni(), 6), '00:00').getTime());
  assert.ok(ids(r).includes(K.keluar5)); assert.equal(ids(r).includes(K.keluar9), false); assert.equal(ids(r).includes(K.keluar14), false);
  assert.equal((await lihat(token, K.keluar5)).rincian.id, K.keluar5); assert.equal((await panggil('tautanBaca', { token, id: K.keluar9 })).galat, 'NOT_FOUND');
  // 12 bulan, lalu 'all'; permintaan 6 bulan sesudahnya tidak menyempitkan lagi
  await bersihLaju();
  for (const [periode, tampil, tidak] of [['12', ['keluar9', 'tagihLama'], ['keluar14']], ['all', ['keluar14'], []], ['6', ['keluar14'], []]]) {
    ok(await minta(periode));
    const m = (await db.collection('permintaanData').where('tautanId', '==', t.id).where('status', '==', 'menunggu').get()).docs[0];
    ok(await panggil('tautanDataPutus', { id: m.id, setuju: true }, admin));
    r = await lihat(token);
    for (const x of tampil) assert.ok(ids(r).includes(K[x]), `${periode} ${x}`);
    for (const x of tidak) assert.equal(ids(r).includes(K[x]), false, `${periode} ${x}`);
  }
  assert.equal(r.batasMulai, stempelWib('2000-01-01', '00:00').getTime());
  // tautan lain milik customer yang sama tidak ikut mundur
  assert.equal(ids(await lihat(T.token)).includes(K.keluar5), false);
});
test('permintaan data dibatasi laju per alamat', async () => {
  await bersihLaju();
  const t = ok(await panggil('tautanBuat', { customerId: 'CUST_P1', hari: 1 }, admin));
  let kena = null;
  for (let i = 0; i < 14 && kena === null; i++) {
    const g = await panggil('tautanDataMinta', { token: t.token, periode: '6', nama: 'Budi Contoh', kontak: 'budi@contoh.test', alasan: `Alasan ${i}` });
    if (g.galat === 'RESOURCE_EXHAUSTED') kena = i; else assert.ok(g.hasil || g.galat === 'ALREADY_EXISTS', `${g.galat} ${g.pesan}`);
  }
  assert.ok(kena !== null && kena <= 10, `batas laju tidak aktif: ${kena}`);
  await bersihLaju();
});

test('tautanPerpanjang: Kepala Depo ke atas, hanya tautan aktif, hari 1/3/7 dari hari ini, tidak memendekkan', async () => {
  const t = ok(await panggil('tautanBuat', { customerId: 'CUST_P1', hari: 1 }, admin)), ref = db.doc(`tautan/${t.id}`);
  assert.equal((await panggil('tautanPerpanjang', { id: t.id, hari: 3 }, admin)).galat, 'PERMISSION_DENIED');
  assert.equal((await panggil('tautanPerpanjang', { id: t.id, hari: 3 }, krani)).galat, 'PERMISSION_DENIED');
  assert.equal((await panggil('tautanPerpanjang', { id: t.id, hari: 3 }, cust)).galat, 'PERMISSION_DENIED');
  assert.equal((await panggil('tautanPerpanjang', { id: t.id, hari: 3 })).galat, 'UNAUTHENTICATED');
  assert.equal((await panggil('tautanPerpanjang', { id: t.id, hari: 3 }, await daftar('head', false))).galat, 'PERMISSION_DENIED');
  for (const hari of [2, 0, 8, '3']) assert.equal((await panggil('tautanPerpanjang', { id: t.id, hari }, head)).galat, 'INVALID_ARGUMENT', String(hari));
  assert.equal((await panggil('tautanPerpanjang', { id: 'bukan-hash', hari: 3 }, head)).galat, 'INVALID_ARGUMENT');
  assert.equal((await panggil('tautanPerpanjang', { id: sha256('tidak-ada'), hari: 3 }, head)).galat, 'NOT_FOUND');
  const sebelum = Date.now(), h = ok(await panggil('tautanPerpanjang', { id: t.id, hari: 3 }, head));
  assert.ok(h.kedaluwarsa >= sebelum + 3 * 86400_000 && h.kedaluwarsa <= Date.now() + 3 * 86400_000 + 1000);
  const s = (await ref.get()).data();
  assert.equal(s.kedaluwarsa.toMillis(), h.kedaluwarsa); assert.equal(s.hapusPada.toMillis(), h.kedaluwarsa + 86400_000); assert.equal(s.diperpanjangOleh, head.uid); assert.equal(s.diperpanjangN, 1); assert.ok(s.diperpanjangAt);
  assert.equal((await lihat(t.token)).kedaluwarsa, h.kedaluwarsa);
  const pendek = ok(await panggil('tautanPerpanjang', { id: t.id, hari: 1 }, head)); // sisa 3 hari tidak dipotong jadi 1
  assert.equal(pendek.kedaluwarsa, h.kedaluwarsa); assert.equal((await ref.get()).data().diperpanjangN, 2);
  assert.ok(ok(await panggil('tautanPerpanjang', { id: t.id, hari: 7 }, await daftar('owner'))).kedaluwarsa <= Date.now() + 7 * 86400_000 + 1000);
  // kedaluwarsa dan dicabut tidak bisa diperpanjang
  await ref.update({ kedaluwarsa: Timestamp.fromMillis(Date.now() - 1000) });
  assert.equal((await panggil('tautanPerpanjang', { id: t.id, hari: 3 }, head)).galat, 'FAILED_PRECONDITION');
  const c = ok(await panggil('tautanBuat', { customerId: 'CUST_P1', hari: 1 }, admin));
  ok(await panggil('tautanCabut', { id: c.id }, admin));
  assert.equal((await panggil('tautanPerpanjang', { id: c.id, hari: 3 }, head)).galat, 'FAILED_PRECONDITION');
  assert.equal((await panggil('tautanBaca', { token: c.token })).galat, 'NOT_FOUND');
});

test('tautanDaftar: admin ke atas saja, bentuk sesuai kontrak, tanpa token asli', async () => {
  const a = ok(await panggil('tautanBuat', { customerId: 'CUST_P1', hari: 4, ids: [K.depoLama] }, admin));
  const b = ok(await panggil('tautanBuat', { customerId: 'CUST_P2', hari: 1 }, admin)); ok(await panggil('tautanCabut', { id: b.id }, admin));
  const c = ok(await panggil('tautanBuat', { customerId: 'CUST_P2', hari: 1 }, admin)); await db.doc(`tautan/${c.id}`).update({ kedaluwarsa: Timestamp.fromMillis(Date.now() - 1000) });
  await bersihLaju(); await panggil('tautanDataMinta', { token: a.token, periode: '12', nama: 'Budi Contoh', kontak: 'budi@contoh.test', alasan: 'Audit tahunan' });
  assert.equal((await panggil('tautanDaftar', {}, krani)).galat, 'PERMISSION_DENIED');
  assert.equal((await panggil('tautanDaftar', {}, cust)).galat, 'PERMISSION_DENIED');
  assert.equal((await panggil('tautanDaftar', {})).galat, 'UNAUTHENTICATED');
  assert.equal((await panggil('tautanDaftar', {}, await daftar('admin', false))).galat, 'PERMISSION_DENIED');
  for (const u of [admin, head]) {
    const r = ok(await panggil('tautanDaftar', {}, u)), tx = JSON.stringify(r);
    for (const x of [a, b, c, T]) assert.equal(tx.includes(x.token), false); // token asli tidak pernah tersimpan atau dikirim
    const la = r.tautan.find((x) => x.id === a.id), lb = r.tautan.find((x) => x.id === b.id), lc = r.tautan.find((x) => x.id === c.id);
    assert.deepEqual(Object.keys(la).sort(), ['customerId', 'customerNama', 'dibukaAt', 'dibukaN', 'dibuatAt', 'dibuatOlehNama', 'dicabut', 'diperpanjangN', 'id', 'jumlah', 'kedaluwarsa', 'koreksiN', 'status'].sort());
    assert.equal(la.customerNama, 'PT Contoh Portal'); assert.equal(la.jumlah, 1); assert.equal(la.status, 'aktif'); assert.equal(la.dibuatOlehNama, admin.nama); assert.equal(la.dibukaN, 0);
    assert.equal(lb.status, 'dicabut'); assert.equal(lb.dicabut, true); assert.equal(lc.status, 'lewat'); assert.equal(lc.customerNama, 'PT Contoh Lain');
    assert.ok(r.tautan.length <= 200 && r.permintaan.length <= 100);
    const pm = r.permintaan.find((x) => x.tautanId === a.id);
    assert.deepEqual(Object.keys(pm).sort(), ['alasan', 'alasanTolak', 'customerNama', 'dibuatAt', 'diputusOlehNama', 'id', 'kontak', 'nama', 'periode', 'status', 'tautanId'].sort());
    assert.equal(pm.status, 'menunggu'); assert.equal(pm.customerNama, 'PT Contoh Portal'); assert.equal(pm.periode, '12');
  }
  const urut = ok(await panggil('tautanDaftar', {}, admin)).tautan.map((x) => x.dibuatAt); assert.deepEqual(urut, [...urut].sort((x, y) => y - x)); // terbaru dulu
});

test('tautanFotoBanyak: maks 20, hanya kontainer milik tautan dan dalam jendela, URL unduh per berkas', async () => {
  await bersihLaju();
  const fid = async (id, nama, ext, tipe, isi = 5) => { const path = `containers/${id}/${ext === 'pdf' ? 'docs' : 'photos'}/${nama}.${ext}`; await unggah(path, Buffer.alloc(300, isi), tipe); return path; };
  const lampir = async (id, path, lebih) => ok(await panggil('kontainerLampiran', { id, path, ...lebih }, krani));
  const f1 = await fid(K.depoLama, 'foto0001', 'jpg', 'image/jpeg'), f2 = await fid(K.depoLama, 'foto0002', 'jpg', 'image/jpeg', 6), d1 = await fid(K.depoLama, 'dok00001', 'pdf', 'application/pdf');
  const f3 = await fid(K.keluar2, 'foto0003', 'jpg', 'image/jpeg', 7), fLama = await fid(K.keluar9, 'foto0004', 'jpg', 'image/jpeg', 8), fLain = await fid(K.lain, 'foto0005', 'jpg', 'image/jpeg', 9);
  await lampir(K.depoLama, f1, { jenis: 'foto', arah: 'masuk', sisi: 'depan' }); await lampir(K.depoLama, f2, { jenis: 'foto', arah: 'keluar', sisi: 'belakang' });
  await lampir(K.depoLama, d1, { jenis: 'dokumen', judul: 'Surat jalan contoh', nama: 'sj.pdf' }); await lampir(K.keluar2, f3, { jenis: 'foto', arah: 'masuk', sisi: 'kiri' });
  await db.doc(`containers/${K.keluar9}`).update({ status: 'in' }); await lampir(K.keluar9, fLama, { jenis: 'foto', arah: 'masuk', sisi: 'depan' }); await keluarLagi(K.keluar9);
  await lampir(K.lain, fLain, { jenis: 'foto', arah: 'masuk', sisi: 'depan' });
  const r = ok(await panggil('tautanFotoBanyak', { token: T.token, ids: [K.depoLama, K.keluar2, K.keluar9, K.lain, K.hapus, 'tidakada'] }));
  assert.deepEqual(r.berkas.map((b) => b.path), [f1, f2, d1, f3]); // urut nomor; foto masuk, foto keluar, dokumen; kontainer di luar jendela/asing/dihapus diabaikan
  assert.deepEqual(r.berkas.map((b) => b.nama), ['PRTU5000014_masuk_depan_1.jpg', 'PRTU5000014_keluar_belakang_1.jpg', 'PRTU5000014_Surat-jalan-contoh.pdf', 'PRTU5000030_masuk_kiri_1.jpg']);
  for (const b of r.berkas) { assert.match(b.url, /^https?:\/\//); assert.ok(b.id && b.nomor); }
  assert.ok(r.kedaluwarsa <= Date.now() + 5 * 60_000 + 1000);
  assert.equal(JSON.stringify(r).includes(fLama) || JSON.stringify(r).includes(fLain), false);
  // hanya kontainer yang diizinkan tautan terbatas
  const tb = ok(await panggil('tautanBuat', { customerId: 'CUST_P1', hari: 1, ids: [K.keluar2] }, admin));
  assert.deepEqual(ok(await panggil('tautanFotoBanyak', { token: tb.token, ids: [K.depoLama, K.keluar2] })).berkas.map((b) => b.id), [K.keluar2]);
  // validasi masukan dan token
  const dua0 = Array.from({ length: 20 }, (_, i) => `x${i}`);
  assert.deepEqual(ok(await panggil('tautanFotoBanyak', { token: T.token, ids: dua0 })).berkas, []);
  for (const buruk of [[...dua0, 'x20'], [], 'a', undefined, ['a/b'], [5]]) assert.equal((await panggil('tautanFotoBanyak', { token: T.token, ids: buruk })).galat, 'INVALID_ARGUMENT', JSON.stringify(buruk));
  assert.equal((await panggil('tautanFotoBanyak', { token: 'q'.repeat(43), ids: [K.depoLama] })).galat, 'NOT_FOUND');
  assert.equal((await panggil('tautanFotoBanyak', { ids: [K.depoLama] })).galat, 'NOT_FOUND');
  ok(await panggil('tautanCabut', { id: tb.id }, admin)); assert.equal((await panggil('tautanFotoBanyak', { token: tb.token, ids: [K.keluar2] })).galat, 'NOT_FOUND');
  // customer lain tidak melihat berkas customer ini: tautan CUST_P2 hanya melihat miliknya
  const t2 = ok(await panggil('tautanBuat', { customerId: 'CUST_P2', hari: 1 }, admin));
  assert.deepEqual(ok(await panggil('tautanFotoBanyak', { token: t2.token, ids: [K.depoLama, K.keluar2, K.lain] })).berkas.map((b) => b.path), [fLain]);
  assert.deepEqual(ids(await lihat(t2.token)), [K.lain]);
});
// Setelah uji foto, kembalikan keluar9 ke keadaan keluar (9 bulan lalu) agar uji lain tidak terpengaruh.
const keluarLagi = (id) => db.doc(`containers/${id}`).update({ status: 'out', tglKeluar: bulanLalu(9) });

test('tautanFotoBanyak dibatasi laju per alamat', async () => {
  await bersihLaju();
  let kena = null;
  for (let i = 0; i < 24 && kena === null; i++) {
    const g = await panggil('tautanFotoBanyak', { token: T.token, ids: [K.depoLama] });
    if (g.galat === 'RESOURCE_EXHAUSTED') kena = i; else assert.equal(g.hasil && g.hasil.ok, true, `${g.galat} ${g.pesan}`);
  }
  assert.ok(kena !== null && kena <= 20, `batas laju tidak aktif: ${kena}`);
  await bersihLaju();
});
