// Uji portal customer tanpa login: jendela 3 bulan, permintaan data, daftar admin, ZIP banyak berkas. Data fiktif.
// Kontrak: docs/kesepakatan/portal-customer.md. Memakai customer sendiri (CUST_P1/CUST_P2) agar tidak mengganggu kontainer.test.mjs.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { initializeApp } from 'firebase-admin/app';
import { getFirestore, Timestamp, FieldValue } from 'firebase-admin/firestore';
import { getStorage } from 'firebase-admin/storage';
import { sha256 } from '../../functions/logika.js';
import { awalJendela, mundurBulan, wib, stempelWib } from '../../functions/logika-kontainer.js';

// Alamat tiruan: batas yang sudah terlampaui diingat di memori fungsi, jadi membersihkan batas laju juga berganti alamat.
let ip = '10.0.0.1', nIp = 1;
const gantiIp = () => { ip = `10.${process.pid % 250}.0.${++nIp}`; };
// Emulator menerima token App Check tanpa tanda tangan (hanya di emulator).
const APPCHECK = `${Buffer.from('{"alg":"none"}').toString('base64url')}.${Buffer.from('{"sub":"demo"}').toString('base64url')}.x`;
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
const DEV = 'd'.repeat(43);
const PORTAL = ['tautanBaca', 'tautanFoto', 'tautanFotoBanyak', 'tautanKomentar', 'tautanDataMinta'];
// Tautan baru untuk satu customer mematikan tautan sebelumnya milik customer itu.
async function tautan(customerId) {
  ok(await panggil('penerimaSimpan', { tipe: 'customer', customerId, email: ['pic@contoh.test'], bahasa: 'id' }, admin));
  const t = ok(await panggil('tautanBuat', { penerimaId: `c_${customerId}` }, admin));
  ok(await panggil('tautanBaca', { token: t.token })); // daftarkan perangkat uji
  return t;
}
async function panggil(nama, data, u) {
  if (PORTAL.includes(nama) && !('perangkat' in data)) data = { perangkat: DEV, ...data };
  const h = { 'content-type': 'application/json' }; if (u) h.authorization = `Bearer ${u.token}`;
  h['x-firebase-appcheck'] = APPCHECK; h['x-forwarded-for'] = ip;
  const r = await fetch(`${FN}/${nama}`, { method: 'POST', headers: h, body: JSON.stringify({ data }) });
  const j = await r.json(); return { status: r.status, hasil: j.result, galat: j.error && j.error.status, pesan: j.error && j.error.message };
}
const ok = (r) => { assert.equal(r.galat, undefined, `${r.galat}: ${r.pesan}`); assert.equal(r.hasil.ok, true); return r.hasil; };
const bersihLaju = () => { gantiIp(); return db.recursiveDelete(db.collection('batasLaju')); }; // batas laju per alamat dipakai bersama semua uji
const KEPALA = { 'image/jpeg': '\xff\xd8\xff', 'image/png': '\x89PNG\r\n\x1a\n', 'application/pdf': '%PDF-' };
// Isi tiruan diberi byte awal sesuai jenisnya (server memeriksanya).
const berkepala = (isi, tipe) => { if (KEPALA[tipe]) isi.write(KEPALA[tipe], 'latin1'); return isi; };
const unggah = (path, isi, contentType) => bucket.file(path).save(berkepala(isi, contentType), { contentType, resumable: false });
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
  T = await tautan('CUST_P1');
  await bersihLaju();
});
after(bersihLaju);

// Daftar disimpan 15 menit per tautan; uji yang mengubah data membuangnya dulu.
const basi = (token) => db.doc(`tautan/${sha256(token)}/ringkasan/daftar`).delete();
const lihat = async (token = T.token, id) => (await basi(token), ok(await panggil('tautanBaca', { token, ...(id ? { id } : {}) })));
const ids = (r) => r.kontainer.map((k) => k.id);
const tglKe = async (token = T.token) => (await lihat(token)).batasMulai;

test('tautanBuat menyimpan label, pembuat, dan penghitung awal', async () => {
  const s = (await db.doc(`tautan/${T.id}`).get()).data();
  assert.equal(s.label, 'PT Contoh Portal'); assert.equal(s.dibuatOlehNama, admin.nama); assert.equal(s.koreksiN, 0); assert.equal(s.perangkat.length, 1);
});

test('jendela 3 bulan: di depo selalu tampil, keluar/ditagih hanya dalam 3 bulan, lainnya tidak dikirim', async () => {
  const r = await lihat();
  const tampil = new Set(ids(r));
  for (const x of ['depoLama', 'keluarBaru', 'keluar2', 'tagihBaru']) assert.ok(tampil.has(K[x]), x);
  for (const x of ['keluar5', 'keluar9', 'keluar14', 'tagihLama', 'hapus', 'lain']) assert.equal(tampil.has(K[x]), false, x);
  assert.equal(r.batasMulai, stempelWib(awalJendela(), '00:00').getTime()); assert.equal(r.permintaan, null);
  assert.equal(JSON.stringify(r).includes('PRTU5000048'), false); // nomor di luar jendela tidak ikut terkirim
});
test('tautanBaca: rencana masuk tidak dikirim, terpotong salah, batasHari dari customer (bawaan 14, di luar 1-365 diabaikan)', async () => {
  const rencana = ok(await panggil('kontainerCatatMasuk', { bersama: { ...BERSAMA, status: 'plan', seal: '', consignee: '' }, items: [{ nomor: 'PRTU5000113' }] }, admin)).ids[0];
  const r = await lihat();
  assert.equal(ids(r).includes(rencana), false); assert.equal(r.terpotong, false); assert.equal(r.batasHari, 14);
  const ref = db.doc('customers/CUST_P1');
  try {
    for (const [nilai, hasil] of [[30, 30], [365, 365], [0, 14], [366, 14], [7.5, 14], ['30', 14]]) { await ref.update({ batasHari: nilai }); assert.equal((await lihat()).batasHari, hasil, String(nilai)); }
  } finally { await ref.update({ batasHari: FieldValue.delete() }); }
  assert.equal((await lihat()).batasHari, 14);
});
test('tautanBaca dengan id: hanya kontainer itu (tanpa memuat daftar), struktur lain tetap; rincian punya jatah sendiri 120/jam', async () => {
  await bersihLaju();
  const r = await lihat(T.token, K.keluar2);
  assert.deepEqual(r.kontainer.map((k) => k.id), [K.keluar2]); assert.equal(r.rincian.id, K.keluar2); assert.equal(r.terpotong, false);
  for (const f of ['customer', 'kedaluwarsa', 'batasMulai', 'permintaan', 'batasHari']) assert.ok(f in r, f);
  // batas per token: isi penghitung sampai penuh lewat dokumen batasLaju, lalu panggilan berikutnya ditolak
  const t = await tautan('CUST_P2');
  await db.collection('batasLaju').doc(sha256(`tbb:${sha256(t.token)}`)).set({ n: 30, mulai: Date.now(), hapusPada: Timestamp.fromMillis(Date.now() + 7200_000) });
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
  const t = await tautan('CUST_P1'), ref = db.doc(`tautan/${t.id}`);
  await ref.update({ dibukaN: 0, dibukaAt: null });
  await lihat(t.token);
  let s = (await ref.get()).data(); assert.equal(s.dibukaN, 1); assert.ok(s.dibukaAt);
  await lihat(t.token); assert.equal((await ref.get()).data().dibukaN, 1); // masih dalam semenit
  await lihat(t.token, K.depoLama); assert.equal((await ref.get()).data().dibukaN, 1); // rincian tidak dihitung
  await ref.update({ dibukaAt: Timestamp.fromMillis(Date.now() - 120_000) });
  await lihat(t.token); assert.equal((await ref.get()).data().dibukaN, 2);
  ok(await panggil('tautanKomentar', { token: t.token, id: K.depoLama, nama: 'Budi Contoh', kontak: 'budi@contoh.test', teks: 'Mohon dicek seal.' }));
  assert.equal((await ref.get()).data().koreksiN, 1);
});
test('tautan model lama (tanpa jenis) mati dan tidak muncul di daftar', async () => {
  const token = 'L'.repeat(43), id = sha256(token);
  await db.doc(`tautan/${id}`).set({ customerId: 'CUST_P1', kedaluwarsa: Timestamp.fromMillis(Date.now() + 86400_000), dibuatOleh: admin.uid, dibuatAt: Timestamp.now(), dicabut: false, hapusPada: Timestamp.fromMillis(Date.now() + 2 * 86400_000) });
  assert.equal((await panggil('tautanBaca', { token })).galat, 'NOT_FOUND');
  assert.equal(ok(await panggil('tautanDaftar', {}, admin)).tautan.some((x) => x.id === id), false);
  await db.doc(`tautan/${id}`).delete();
});

test('permintaan data: minta, ganda ditolak, tolak dengan alasan, setuju membuka rentang tanggal (maks 1 tahun), rentang lama digabung', async () => {
  await bersihLaju();
  const t = await tautan('CUST_P1'), token = t.token;
  const sejak = (b, sampai = bulanLalu(3)) => ({ dari: bulanLalu(b), sampai });
  const minta = (b, lebih = {}) => panggil('tautanDataMinta', { token, ...sejak(b), nama: 'Budi Contoh', kontak: 'budi@contoh.test', alasan: 'Perlu untuk rekonsiliasi', ...lebih });
  for (const b of [{ dari: bulanLalu(13) }, { dari: undefined }, { nama: 'B' }, { kontak: 'x' }, { alasan: '' }, { alasan: 'x'.repeat(301) }]) assert.equal((await minta(6, b)).galat, 'INVALID_ARGUMENT', JSON.stringify(b).slice(0, 30));
  assert.equal((await panggil('tautanDataMinta', { token: 'z'.repeat(43), ...sejak(6), nama: 'Budi Contoh', kontak: 'budi@contoh.test', alasan: 'Perlu' })).galat, 'NOT_FOUND');
  assert.equal((await db.collection('permintaanData').where('tautanId', '==', t.id).get()).size, 0);
  ok(await minta(6));
  assert.deepEqual((await lihat(token)).permintaan, { status: 'menunggu', ...sejak(6), alasanTolak: null });
  assert.equal((await minta(12)).galat, 'ALREADY_EXISTS'); // satu menunggu per tautan
  const q = (await db.collection('permintaanData').where('tautanId', '==', t.id).get()).docs; assert.equal(q.length, 1);
  const p1 = q[0]; assert.equal(p1.data().status, 'menunggu'); assert.equal(p1.data().sasaran, 'c_CUST_P1'); assert.equal(p1.data().nama, 'Budi Contoh'); assert.ok(p1.data().dibuatAt && p1.data().hapusPada);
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
  assert.deepEqual((await lihat(token)).permintaan, { status: 'ditolak', ...sejak(6), alasanTolak: 'Data belum perlu dibuka' });
  assert.equal((await panggil('tautanDataPutus', { id: p1.id, setuju: true }, head)).galat, 'FAILED_PRECONDITION'); // sudah diputuskan
  assert.equal(ids(await lihat(token)).includes(K.keluar5), false);
  // ajukan ulang setelah ditolak, disetujui sejak 6 bulan: keluar 5 bulan tampil, 9 bulan belum
  ok(await minta(6));
  const p2 = (await db.collection('permintaanData').where('tautanId', '==', t.id).where('status', '==', 'menunggu').get()).docs[0];
  ok(await panggil('tautanDataPutus', { id: p2.id, setuju: true }, head));
  let r = await lihat(token); assert.deepEqual(r.permintaan, { status: 'disetujui', ...sejak(6), alasanTolak: null });
  assert.equal(r.batasMulai, stempelWib(mundurBulan(hariIni(), 6), '00:00').getTime());
  assert.ok(ids(r).includes(K.keluar5)); assert.equal(ids(r).includes(K.keluar9), false); assert.equal(ids(r).includes(K.keluar14), false);
  assert.equal((await lihat(token, K.keluar5)).rincian.id, K.keluar5); assert.equal((await panggil('tautanBaca', { token, id: K.keluar9 })).galat, 'NOT_FOUND');
  // rentang yang lebih jauh digabung; rentang lebih sempit sesudahnya tidak menyempitkan lagi
  await bersihLaju();
  for (const bln of [12, 6]) {
    ok(await minta(bln));
    const m = (await db.collection('permintaanData').where('tautanId', '==', t.id).where('status', '==', 'menunggu').get()).docs[0];
    ok(await panggil('tautanDataPutus', { id: m.id, setuju: true }, admin));
    r = await lihat(token);
    for (const x of ['keluar5', 'keluar9', 'tagihLama']) assert.ok(ids(r).includes(K[x]), `${bln} ${x}`);
    assert.equal(ids(r).includes(K.keluar14), false); // lebih dari 1 tahun tidak pernah terbuka
  }
  assert.deepEqual(r.rentang, sejak(12));
  assert.equal(r.batasMulai, stempelWib(bulanLalu(12), '00:00').getTime());
  // tautan baru kembali ke jendela 3 bulan
  T = await tautan('CUST_P1');
  assert.equal(ids(await lihat(T.token)).includes(K.keluar5), false);

  // hanya rentang yang diminta yang dibaca: 8-10 bulan lalu tidak membuka yang 5 bulan
  await bersihLaju();
  ok(await panggil('tautanDataMinta', { token: T.token, ...sejak(10, bulanLalu(8)), nama: 'Budi Contoh', kontak: 'budi@contoh.test', alasan: 'Audit' }));
  const c = (await db.collection('permintaanData').where('tautanId', '==', T.id).where('status', '==', 'menunggu').get()).docs[0];
  ok(await panggil('tautanDataPutus', { id: c.id, setuju: true }, admin));
  const rc = await lihat(T.token);
  assert.ok(ids(rc).includes(K.keluar9)); assert.ok(ids(rc).includes(K.keluar2)); assert.equal(ids(rc).includes(K.keluar5), false);
  // tautan baru dengan data 1 tahun
  const th = ok(await panggil('tautanBuat', { penerimaId: 'c_CUST_P1', setahun: true }, admin));
  ok(await panggil('tautanBaca', { token: th.token }));
  const rt = await lihat(th.token);
  assert.ok(ids(rt).includes(K.keluar9)); assert.equal(ids(rt).includes(K.keluar14), false); assert.equal(rt.permintaan, null);
  T = await tautan('CUST_P1');
});
test('permintaan data dibatasi laju per alamat', async () => {
  await bersihLaju();
  const t = await tautan('CUST_P1');
  T = t;
  let kena = null;
  for (let i = 0; i < 14 && kena === null; i++) {
    const g = await panggil('tautanDataMinta', { token: t.token, dari: bulanLalu(6), sampai: hariIni(), nama: 'Budi Contoh', kontak: 'budi@contoh.test', alasan: `Alasan ${i}` });
    if (g.galat === 'RESOURCE_EXHAUSTED') kena = i; else assert.ok(g.hasil || g.galat === 'ALREADY_EXISTS', `${g.galat} ${g.pesan}`);
  }
  assert.ok(kena !== null && kena <= 10, `batas laju tidak aktif: ${kena}`);
  await bersihLaju();
});

test('tautanDaftar: admin ke atas saja, bentuk sesuai kontrak, tanpa token asli', async () => {
  await bersihLaju();
  const a = await tautan('CUST_P1');
  const b = await tautan('CUST_P2'); ok(await panggil('tautanCabut', { id: b.id }, admin));
  const c = await tautan('CUST_P2'); await db.doc(`tautan/${c.id}`).update({ kedaluwarsa: Timestamp.fromMillis(Date.now() - 1000) });
  await bersihLaju(); ok(await panggil('tautanDataMinta', { token: a.token, dari: bulanLalu(12), sampai: hariIni(), nama: 'Budi Contoh', kontak: 'budi@contoh.test', alasan: 'Audit tahunan' }));
  assert.equal((await panggil('tautanDaftar', {}, krani)).galat, 'PERMISSION_DENIED');
  assert.equal((await panggil('tautanDaftar', {}, cust)).galat, 'PERMISSION_DENIED');
  assert.equal((await panggil('tautanDaftar', {})).galat, 'UNAUTHENTICATED');
  assert.equal((await panggil('tautanDaftar', {}, await daftar('admin', false))).galat, 'PERMISSION_DENIED');
  for (const u of [admin, head]) {
    const r = ok(await panggil('tautanDaftar', {}, u)), tx = JSON.stringify(r);
    for (const x of [a, b, c, T]) assert.equal(tx.includes(x.token), false); // token asli tidak pernah tersimpan atau dikirim
    const la = r.tautan.find((x) => x.id === a.id), lb = r.tautan.find((x) => x.id === b.id), lc = r.tautan.find((x) => x.id === c.id);
    assert.deepEqual(Object.keys(la).sort(), ['dibukaAt', 'dibukaN', 'dibuatAt', 'dibuatOlehNama', 'id', 'kedaluwarsa', 'koreksiN', 'banyakTolak', 'label', 'perangkatN', 'sasaran', 'status', 'tipe'].sort());
    assert.equal(la.label, 'PT Contoh Portal'); assert.equal(la.status, 'aktif'); assert.equal(la.dibuatOlehNama, admin.nama); assert.equal(la.perangkatN, 1);
    assert.equal(lb.status, 'dicabut'); assert.equal(lc.status, 'lewat'); assert.equal(lc.label, 'PT Contoh Lain');
    assert.ok(r.penerima.some((x) => x.id === 'c_CUST_P1' && x.email[0] === 'pic@contoh.test'));
    assert.ok(r.tautan.length <= 200 && r.permintaan.length <= 100);
    const pm = r.permintaan.find((x) => x.tautanId === a.id);
    assert.deepEqual(Object.keys(pm).sort(), ['alasan', 'alasanTolak', 'customerNama', 'dibuatAt', 'diputusOlehNama', 'id', 'kontak', 'nama', 'dari', 'sampai', 'status', 'tautanId'].sort());
    assert.equal(pm.status, 'menunggu'); assert.equal(pm.customerNama, 'PT Contoh Portal'); assert.equal(pm.dari, bulanLalu(12));
  }
  const urut = ok(await panggil('tautanDaftar', {}, admin)).tautan.map((x) => x.dibuatAt); assert.deepEqual(urut, [...urut].sort((x, y) => y - x)); // terbaru dulu
  T = a;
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
  // perangkat yang belum terdaftar tidak bisa mengunduh
  assert.equal((await panggil('tautanFotoBanyak', { token: T.token, perangkat: 'z'.repeat(43), ids: [K.depoLama] })).galat, 'NOT_FOUND');
  // validasi masukan dan token
  const dua0 = Array.from({ length: 20 }, (_, i) => `x${i}`);
  assert.deepEqual(ok(await panggil('tautanFotoBanyak', { token: T.token, ids: dua0 })).berkas, []);
  for (const buruk of [[...dua0, 'x20'], [], 'a', undefined, ['a/b'], [5]]) assert.equal((await panggil('tautanFotoBanyak', { token: T.token, ids: buruk })).galat, 'INVALID_ARGUMENT', JSON.stringify(buruk));
  assert.equal((await panggil('tautanFotoBanyak', { token: 'q'.repeat(43), ids: [K.depoLama] })).galat, 'NOT_FOUND');
  assert.equal((await panggil('tautanFotoBanyak', { ids: [K.depoLama] })).galat, 'NOT_FOUND');
  const tb = await tautan('CUST_P2'); ok(await panggil('tautanCabut', { id: tb.id }, admin)); assert.equal((await panggil('tautanFotoBanyak', { token: tb.token, ids: [K.lain] })).galat, 'NOT_FOUND');
  // customer lain tidak melihat berkas customer ini: tautan CUST_P2 hanya melihat miliknya
  const t2 = await tautan('CUST_P2');
  assert.deepEqual(ok(await panggil('tautanFotoBanyak', { token: t2.token, ids: [K.depoLama, K.keluar2, K.lain] })).berkas.map((b) => b.path), [fLain]);
  assert.deepEqual(ids(await lihat(t2.token)), [K.lain]);
});
// Setelah uji foto, kembalikan keluar9 ke keadaan keluar (9 bulan lalu) agar uji lain tidak terpengaruh.
const keluarLagi = (id) => db.doc(`containers/${id}`).update({ status: 'out', tglKeluar: bulanLalu(9) });

test('tautanFotoBanyak dibatasi laju per alamat', async () => {
  await bersihLaju();
  let kena = null;
  for (let i = 0; i < 24 && kena === null; i++) {
    // Tanpa berkas agar cepat: penandaan URL yang lambat bisa melewati jendela 60 detik.
    const g = await panggil('tautanFotoBanyak', { token: T.token, ids: ['tanpa-berkas'] });
    if (g.galat === 'RESOURCE_EXHAUSTED') kena = i; else assert.equal(g.hasil && g.hasil.ok, true, `${g.galat} ${g.pesan}`);
  }
  assert.ok(kena !== null && kena <= 20, `batas laju tidak aktif: ${kena}`);
  await bersihLaju();
});
