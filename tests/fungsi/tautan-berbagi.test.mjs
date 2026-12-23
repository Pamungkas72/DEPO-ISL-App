// Tautan berbagi (keputusan 22 Des 2026): penerima report, dua jenis tautan, kode, 2 perangkat, hari ke-7, report, catatan akses. Data fiktif.
// Kesepakatan: docs/kesepakatan/tautan-berbagi.md.
import { test, before, beforeEach, after } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { initializeApp } from 'firebase-admin/app';
import { getFirestore, Timestamp } from 'firebase-admin/firestore';

const P = 'demo-depo-isl', FN = `http://127.0.0.1:5001/${P}/asia-southeast2`, AUTH = 'http://127.0.0.1:9099';
initializeApp({ projectId: P });
const db = getFirestore();
const dev = (c) => c.repeat(43);

let n = 0;
async function daftar(role) {
  const r = await (await fetch(`${AUTH}/identitytoolkit.googleapis.com/v1/accounts:signUp?key=x`, { method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ email: `tb${++n}-${role}@contoh.test`, password: 'sandi-uji-123', returnSecureToken: true }) })).json();
  await db.doc(`users/${r.localId}`).set({ role, nama: `Pegawai ${role}`, aktif: true });
  return { uid: r.localId, token: r.idToken };
}
async function panggil(nama, data, u) {
  const h = { 'content-type': 'application/json' }; if (u) h.authorization = `Bearer ${u.token}`;
  const r = await fetch(`${FN}/${nama}`, { method: 'POST', headers: h, body: JSON.stringify({ data }) });
  const j = await r.json(); return { hasil: j.result, galat: j.error && j.error.status, alasan: j.error?.details?.alasan, rinci: j.error?.details };
}
const ok = (r) => { assert.equal(r.galat, undefined, `${r.galat} ${r.alasan || ''}`); assert.equal(r.hasil.ok, true); return r.hasil; };
const bersih = (k) => db.recursiveDelete(db.collection(k));
const buka = (t, p, lain = {}) => panggil('tautanBaca', { token: t.token, perangkat: p, ...lain });
const email = async (kepada) => (await db.collection('emailTiruan').where('kepada', '==', kepada).get()).docs.map((d) => d.data()).sort((a, b) => a.waktu.toMillis() - b.waktu.toMillis());
const tokenDari = (e) => ({ token: e.teks.match(/\/lihat#([A-Za-z0-9_-]{43})/)[1] });
const kodeDari = (e) => e.teks.match(/\b(\d{6})\b/)[1];
const simpan = async (data) => ok(await panggil('penerimaSimpan', { bahasa: 'id', ...data }, admin)).id;
const buat = async (penerimaId) => ok(await panggil('tautanBuat', { penerimaId }, admin));
const masukKontainer = async (customerId, nomor) => ok(await panggil('kontainerCatatMasuk', { bersama: { customerId, consignee: 'PT Importir Contoh', ukuran: 20, isi: 'FCL', arah: 'imp', seal: 'SL1', nopolMasuk: 'B 1 XY', sopir: 'Sopir Rahasia', hp: '081234500000' }, items: [{ nomor }] }, admin)).ids[0];

let krani, admin, K, GRUP;
before(async () => {
  for (const [id, nama] of [['TB_A', 'PT Contoh Alfa'], ['TB_B', 'PT Contoh Beta'], ['TB_C', 'PT Contoh Gama']]) await db.doc(`customers/${id}`).set({ nama, jenis: 'forwarder' });
  await db.doc('customers/TB_A/kontrak/k1').set({ tarif: 'TARIF-RAHASIA' }); await db.doc('customers/TB_A/pic/p1').set({ hp: 'PIC-RAHASIA' });
  [krani, admin] = [await daftar('krani'), await daftar('admin')];
  await bersih('batasLaju');
  K = { a: await masukKontainer('TB_A', 'TBXU1000001'), b: await masukKontainer('TB_B', 'TBXU1000002'), c: await masukKontainer('TB_C', 'TBXU1000003') };
});
beforeEach(() => bersih('batasLaju'));
after(() => bersih('batasLaju'));

test('penerimaSimpan: admin ke atas; satu catatan per customer; isian buruk dan customer tak dikenal ditolak', async () => {
  const d = { tipe: 'customer', customerId: 'TB_A', email: ['alfa@contoh.test'], bahasa: 'id' };
  assert.equal((await panggil('penerimaSimpan', d, krani)).galat, 'PERMISSION_DENIED');
  assert.equal((await panggil('penerimaSimpan', d)).galat, 'UNAUTHENTICATED');
  assert.equal(await simpan(d), 'c_TB_A'); assert.equal(await simpan(d), 'c_TB_A');
  assert.equal((await panggil('penerimaSimpan', { ...d, customerId: 'TIDAK_ADA' }, admin)).galat, 'NOT_FOUND');
  assert.equal((await panggil('penerimaSimpan', { ...d, email: [] }, admin)).galat, 'INVALID_ARGUMENT');
  assert.equal((await panggil('penerimaSimpan', { ...d, id: 'c_TB_B' }, admin)).galat, 'INVALID_ARGUMENT');
  assert.equal((await panggil('penerimaSimpan', { tipe: 'grup', id: 'c_TB_A', nama: 'Grup Palsu', customerIds: ['TB_A', 'TB_B'], email: ['x@contoh.test'], bahasa: 'id' }, admin)).galat, 'INVALID_ARGUMENT');
});

test('tautan satu customer: tanpa kode; hanya kontainer customer itu; tanpa tarif, PIC, sopir', async () => {
  const t = await buat(await simpan({ tipe: 'customer', customerId: 'TB_A', email: ['alfa@contoh.test'] }));
  const r = ok(await buka(t, dev('a')));
  assert.equal(r.tipe, 'customer'); assert.deepEqual(r.kontainer.map((k) => k.id), [K.a]);
  const teks = JSON.stringify(r);
  for (const x of ['TARIF-RAHASIA', 'PIC-RAHASIA', 'Sopir Rahasia', '081234500000', 'TB_A', 'TBXU1000002']) assert.equal(teks.includes(x), false, x);
  for (const id of [K.b, K.c]) assert.equal((await buka(t, dev('a'), { id })).galat, 'NOT_FOUND');
  assert.equal((await buka(t, 'pendek')).alasan, 'perangkat');
});

test('2 perangkat per tautan: perangkat ke-3 ditolak di semua aksi; dua perangkat terdaftar tetap bisa', async () => {
  const t = await buat('c_TB_A');
  ok(await buka(t, dev('a'))); ok(await buka(t, dev('b')));
  assert.equal((await buka(t, dev('c'))).alasan, 'batas-perangkat');
  assert.equal((await buka(t, dev('c'), { id: K.a })).alasan, 'batas-perangkat');
  for (const [nama, lain] of [['tautanKomentar', { id: K.a, nama: 'Budi Contoh', kontak: 'b@contoh.test', teks: 'cek seal' }], ['tautanFotoBanyak', { ids: [K.a] }], ['tautanDataMinta', { periode: '6', nama: 'Budi Contoh', kontak: 'b@contoh.test', alasan: 'audit' }]]) {
    assert.equal((await panggil(nama, { token: t.token, perangkat: dev('c'), ...lain })).alasan, 'batas-perangkat', nama);
  }
  ok(await buka(t, dev('a'))); ok(await buka(t, dev('b'), { id: K.a }));
  const s = (await db.doc(`tautan/${t.id}`).get()).data();
  assert.equal(s.perangkat.length, 2); assert.equal(JSON.stringify(s).includes(dev('a')), false); // hanya hash penanda
});

test('pembukaan serentak tidak melewati batas 2 perangkat', async () => {
  const t = await buat('c_TB_A');
  const r = await Promise.all(['e', 'f', 'g', 'h', 'i'].map((c) => buka(t, dev(c))));
  assert.equal(r.filter((x) => !x.galat).length, 2, JSON.stringify(r.map((x) => x.alasan)));
  assert.equal((await db.doc(`tautan/${t.id}`).get()).data().perangkat.length, 2);
});

test('mati di hari ke-7, juga untuk perangkat terdaftar', async () => {
  const t = await buat('c_TB_A');
  ok(await buka(t, dev('a')));
  const s = (await db.doc(`tautan/${t.id}`).get()).data();
  assert.equal(s.kedaluwarsa.toMillis() - s.dibuatAt.toMillis(), 7 * 86400_000);
  await db.doc(`tautan/${t.id}`).update({ kedaluwarsa: Timestamp.fromMillis(Date.now() - 1) });
  assert.equal((await buka(t, dev('a'))).galat, 'NOT_FOUND');
});

test('grup forwarder: cakupan kode pilihan saja; kode 6 angka ke email terdaftar per perangkat', async () => {
  await bersih('emailTiruan');
  GRUP = await simpan({ tipe: 'grup', nama: 'Grup Contoh', customerIds: ['TB_A', 'TB_B'], email: ['satu@contoh.test', 'dua@contoh.test'] });
  const t = await buat(GRUP);
  const minta = await buka(t, dev('a'));
  assert.equal(minta.alasan, 'perlu-kode'); assert.equal(minta.rinci.email.length, 2); assert.equal(minta.rinci.email.join().includes('satu@'), false);
  assert.equal((await panggil('tautanKomentar', { token: t.token, perangkat: dev('a'), id: K.a, nama: 'Budi Contoh', kontak: 'b@contoh.test', teks: 'cek seal' })).galat, 'NOT_FOUND');
  assert.equal((await panggil('tautanKodeMinta', { token: t.token, perangkat: dev('a'), ke: 'lain@contoh.test' })).galat, 'INVALID_ARGUMENT');
  ok(await panggil('tautanKodeMinta', { token: t.token, perangkat: dev('a'), ke: 1 }));
  assert.equal((await panggil('tautanKodeMinta', { token: t.token, perangkat: dev('a'), ke: 1 })).galat, 'RESOURCE_EXHAUSTED'); // jeda 60 detik
  assert.equal((await email('satu@contoh.test')).length, 0);
  const kode = kodeDari((await email('dua@contoh.test'))[0]);
  const salah = String((Number(kode) + 1) % 1_000_000).padStart(6, '0');
  const cek = (p, k) => panggil('tautanKodeCek', { token: t.token, perangkat: p, kode: k });
  assert.equal((await cek(dev('a'), salah)).alasan, 'kode-salah');
  assert.equal((await cek(dev('b'), kode)).alasan, 'kode-habis'); // kode milik perangkat lain
  ok(await cek(dev('a'), kode));
  const r = ok(await buka(t, dev('a')));
  assert.equal(r.tipe, 'grup'); assert.deepEqual(r.kontainer.map((k) => k.id).sort(), [K.a, K.b].sort());
  assert.equal(JSON.stringify(r).includes('TBXU1000003'), false);
  assert.equal((await buka(t, dev('a'), { id: K.c })).galat, 'NOT_FOUND');
  assert.equal((await buka(t, dev('b'))).alasan, 'perlu-kode'); // perangkat baru tetap diminta kode
});

test('kode: hangus setelah 5 salah atau lewat 10 menit; tautan satu customer tidak punya kode', async () => {
  const t = await buat(GRUP);
  const cek = (k) => panggil('tautanKodeCek', { token: t.token, perangkat: dev('a'), kode: k });
  await bersih('emailTiruan');
  ok(await panggil('tautanKodeMinta', { token: t.token, perangkat: dev('a'), ke: 0 }));
  const kode = kodeDari((await email('satu@contoh.test'))[0]), salah = String((Number(kode) + 1) % 1_000_000).padStart(6, '0');
  for (let i = 0; i < 5; i++) assert.equal((await cek(salah)).alasan, 'kode-salah');
  assert.equal((await cek(kode)).alasan, 'kode-habis');
  const kol = db.collection(`tautan/${t.id}/kode`);
  const k = (await kol.get()).docs[0];
  await k.ref.update({ coba: 0, sampai: Date.now() - 1 });
  assert.equal((await cek(kode)).alasan, 'kode-habis');
  for (const buruk of ['12345', 'abcdef', 123456, undefined]) assert.equal((await cek(buruk)).alasan, 'kode-salah');
  const c = await buat('c_TB_A');
  assert.equal((await panggil('tautanKodeMinta', { token: c.token, perangkat: dev('a'), ke: 0 })).galat, 'NOT_FOUND');
  assert.equal((await panggil('tautanKodeCek', { token: c.token, perangkat: dev('a'), kode: '000000' })).galat, 'NOT_FOUND');
});

test('laporanKirim: Excel + tautan baru ke semua email, tautan lama mati; gagal kirim mempertahankan yang lama', async () => {
  await bersih('emailTiruan');
  const id = await simpan({ tipe: 'customer', customerId: 'TB_B', email: ['beta@contoh.test', 'beta2@contoh.test'] });
  const lama = await buat(id);
  assert.equal((await panggil('laporanKirim', { penerimaId: id }, krani)).galat, 'PERMISSION_DENIED');
  const h = ok(await panggil('laporanKirim', { penerimaId: id }, admin));
  assert.equal(h.terkirim, 2); assert.equal('token' in h, false);
  const [e] = await email('beta@contoh.test');
  assert.match(e.lampiran[0].nama, /\.xlsx$/);
  const isi = Buffer.from(e.lampiran[0].isi, 'base64').toString('latin1');
  assert.ok(isi.includes('TBXU1000002')); for (const x of ['TBXU1000001', 'Sopir Rahasia', '081234500000']) assert.equal(isi.includes(x), false, x);
  const baru = tokenDari(e);
  assert.equal((await buka(lama, dev('a'))).galat, 'NOT_FOUND');
  assert.deepEqual(ok(await buka(baru, dev('a'))).kontainer.map((k) => k.id), [K.b]);
  // semua alamat gagal: tautan yang berlaku tetap hidup
  await db.doc(`penerimaReport/${id}`).update({ email: ['gagal@contoh.test'] });
  assert.equal((await panggil('laporanKirim', { penerimaId: id }, admin)).alasan, 'kirim-gagal');
  ok(await buka(baru, dev('a')));
});

test('cakupan atau email berubah, atau penerima dihapus: tautan lama mati', async () => {
  const d = { tipe: 'grup', id: GRUP, nama: 'Grup Contoh', customerIds: ['TB_A', 'TB_B'], email: ['satu@contoh.test', 'dua@contoh.test'], bahasa: 'id' };
  const t1 = await buat(GRUP);
  assert.equal(ok(await panggil('penerimaSimpan', { ...d, bahasa: 'en' }, admin)).tautanDicabut, false);
  assert.equal((await buka(t1, dev('a'))).alasan, 'perlu-kode');
  assert.equal(ok(await panggil('penerimaSimpan', { ...d, customerIds: ['TB_A', 'TB_C'] }, admin)).tautanDicabut, true);
  assert.equal((await buka(t1, dev('a'))).galat, 'NOT_FOUND');
  const t2 = await buat(GRUP);
  ok(await panggil('penerimaHapus', { id: GRUP }, admin));
  assert.equal((await buka(t2, dev('a'))).galat, 'NOT_FOUND');
  assert.equal((await panggil('tautanBuat', { penerimaId: GRUP }, admin)).galat, 'NOT_FOUND');
});

test('catatan akses: pembukaan dan penolakan, 30 hari, Admin ke atas', async () => {
  await bersih('aksesTautan');
  const t = await buat('c_TB_A');
  ok(await buka(t, dev('a'))); ok(await buka(t, dev('b'))); await buka(t, dev('c'));
  await db.collection('aksesTautan').add({ tautanId: t.id, label: 'lama', hasil: 'dibuka', waktu: Timestamp.fromMillis(Date.now() - 31 * 86400_000) });
  assert.equal((await panggil('tautanAkses', {}, krani)).galat, 'PERMISSION_DENIED');
  assert.equal((await panggil('tautanAkses', {})).galat, 'UNAUTHENTICATED');
  for (const u of [admin, await daftar('head')]) {
    const l = ok(await panggil('tautanAkses', {}, u)).akses;
    assert.deepEqual(l.map((x) => x.hasil).sort(), ['dibuka', 'dibuka', 'ditolak']);
    for (const x of l) assert.ok(x.waktu && x.perangkat && x.ip && x.tanda && x.label === 'PT Contoh Alfa');
  }
  const d = (await db.collection('aksesTautan').where('hasil', '==', 'ditolak').get()).docs[0].data();
  assert.ok(Math.abs(d.hapusPada.toMillis() - Date.now() - 30 * 86400_000) < 60_000);
});

const tolakan = async (t) => (await db.collection('aksesTautan').where('tautanId', '==', t.id).get()).docs.filter((d) => d.data().hasil === 'ditolak').length;
const dokTautan = async (t) => (await db.doc(`tautan/${t.id}`).get()).data();
const asing = (i) => `asing${i}`.padEnd(43, 'z'); // penanda perangkat berganti di tiap panggilan
const hariWib = (geser = 0) => new Date(Date.now() + 7 * 3600_000 + geser * 86400_000).toISOString().slice(0, 10);

test('penolakan: 50 catatan per tautan per hari WIB, selebihnya hanya dihitung; Admin melihat jumlahnya', async () => {
  const t = await buat('c_TB_A');
  ok(await buka(t, dev('a'))); ok(await buka(t, dev('b')));
  for (let i = 0; i < 53; i++) assert.equal((await buka(t, asing(i))).alasan, 'batas-perangkat', String(i));
  assert.equal(await tolakan(t), 50);
  let d = await dokTautan(t);
  assert.deepEqual([d.tolakHari, d.tolakHariN, d.tolakLebihN, d.perangkat.length], [hariWib(), 50, 3, 2]);
  ok(await buka(t, dev('a')));
  const daftarTautan = async () => ok(await panggil('tautanDaftar', {}, admin)).tautan.find((x) => x.id === t.id);
  assert.equal((await daftarTautan()).tolakLebihN, 3);
  // Hari WIB berganti: dicatat lagi satu per satu; hitungan lama tetap.
  await db.doc(`tautan/${t.id}`).update({ tolakHari: hariWib(-1) });
  assert.equal((await buka(t, asing(100))).alasan, 'batas-perangkat');
  d = await dokTautan(t);
  assert.deepEqual([await tolakan(t), d.tolakHari, d.tolakHariN, d.tolakLebihN], [51, hariWib(), 1, 3]);
});

test('penolakan serentak tidak melewati batas catatan', async () => {
  const t = await buat('c_TB_A');
  ok(await buka(t, dev('a'))); ok(await buka(t, dev('b')));
  await db.doc(`tautan/${t.id}`).update({ tolakHari: hariWib(), tolakHariN: 46 });
  const r = await Promise.all(Array.from({ length: 10 }, (_, i) => buka(t, asing(i))));
  assert.ok(r.every((x) => x.alasan === 'batas-perangkat'), JSON.stringify(r.map((x) => x.alasan)));
  const d = await dokTautan(t);
  assert.deepEqual([await tolakan(t), d.tolakHariN, d.tolakLebihN], [4, 50, 6]);
});

test('pembuatan serentak menyisakan tepat satu tautan aktif', async () => {
  const id = await simpan({ tipe: 'customer', customerId: 'TB_A', email: ['serentak@contoh.test'] });
  await Promise.all([buat(id), buat(id), buat(id)]);
  const q = await db.collection('tautan').where('sasaran', '==', id).get();
  assert.equal(q.docs.filter((d) => d.data().dicabut !== true).length, 1);
});
test('skrip deploy mencakup semua fungsi yang diekspor', () => {
  const skrip = readFileSync('scripts/deploy-fungsi.sh', 'utf8');
  for (const f of readdirSync('functions').filter((x) => x.endsWith('.js'))) {
    if (/^export const \w+ = (fn|onCall)\(/m.test(readFileSync(`functions/${f}`, 'utf8'))) assert.ok(skrip.includes(`functions/${f}`), f);
  }
});
test('salinan penulis xlsx/zip di functions sama persis dengan public/js', () => {
  for (const f of ['ekspor.js', 'zip.js']) assert.equal(readFileSync(`functions/berbagi/${f}`, 'utf8'), readFileSync(`public/js/${f}`, 'utf8'), f);
});
