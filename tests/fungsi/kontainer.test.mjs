// Uji terpadu fungsi halaman Kontainer di emulator (auth + firestore + storage + functions). Data fiktif.
import { test, before } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { initializeApp } from 'firebase-admin/app';
import { getFirestore, Timestamp } from 'firebase-admin/firestore';
import { getStorage } from 'firebase-admin/storage';
import { sha256 } from '../../functions/logika.js';

// Alamat tiruan: batas yang sudah terlampaui diingat di memori fungsi, jadi membersihkan batas laju juga berganti alamat.
let ip = '10.0.0.1', nIp = 1;
const gantiIp = () => { ip = `10.${process.pid % 250}.0.${++nIp}`; };
// Emulator menerima token App Check tanpa tanda tangan (hanya di emulator).
const APPCHECK = `${Buffer.from('{"alg":"none"}').toString('base64url')}.${Buffer.from('{"sub":"demo"}').toString('base64url')}.x`;
const P = 'demo-depo-isl', FN = `http://127.0.0.1:5001/${P}/asia-southeast2`, AUTH = 'http://127.0.0.1:9099';
initializeApp({ projectId: P, storageBucket: `${P}.appspot.com` });
const db = getFirestore();
const bucket = getStorage().bucket();

let n = 0;
async function daftar(role, aktif = true, entitasId = null) {
  const r = await (await fetch(`${AUTH}/identitytoolkit.googleapis.com/v1/accounts:signUp?key=x`, { method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ email: `u${++n}-${role}@contoh.test`, password: 'sandi-uji-123', returnSecureToken: true }) })).json();
  await db.doc(`users/${r.localId}`).set({ role, nama: `Pegawai ${role} ${n}`, aktif, entitasId });
  return { uid: r.localId, token: r.idToken };
}
const DEV = 'd'.repeat(43); // penanda perangkat bawaan uji
const PORTAL = ['tautanBaca', 'tautanFoto', 'tautanFotoBanyak', 'tautanKomentar', 'tautanDataMinta'];
async function tautan(customerId, u) {
  ok(await panggil('penerimaSimpan', { tipe: 'customer', customerId, email: ['pic@contoh.test'], bahasa: 'id' }, u));
  return ok(await panggil('tautanBuat', { penerimaId: `c_${customerId}` }, u));
}
async function panggil(nama, data, u) {
  if (PORTAL.includes(nama) && !('perangkat' in data)) data = { perangkat: DEV, ...data };
  const h = { 'content-type': 'application/json' }; if (u) h.authorization = `Bearer ${u.token}`;
  h['x-firebase-appcheck'] = APPCHECK; h['x-forwarded-for'] = ip;
  const r = await fetch(`${FN}/${nama}`, { method: 'POST', headers: h, body: JSON.stringify({ data }) });
  const j = await r.json(); return { status: r.status, hasil: j.result, galat: j.error && j.error.status, pesan: j.error && j.error.message };
}
const ok = (r) => { assert.equal(r.galat, undefined, `${r.galat}: ${r.pesan}`); assert.equal(r.hasil.ok, true); return r.hasil; };
const baca = async (id) => (await db.doc(`containers/${id}`).get()).data();
const riwayat = async (id) => (await db.collection(`containers/${id}/riwayat`).get()).docs.map((d) => d.data());
const BERSAMA = { customerId: 'CUST_A', consignee: 'PT Contoh Penerima', ukuran: 20, isi: 'FCL', arah: 'imp', seal: 'SL0001', trucking: 'CV Contoh Trans', nopolMasuk: 'B 1234 XYZ', sopir: 'Sopir Contoh', hp: '0812-3456-7890', hp2: '08111222333' };
async function masuk(admin, nomor, tambah = {}, bersama = {}) {
  return ok(await panggil('kontainerCatatMasuk', { bersama: { ...BERSAMA, ...bersama }, items: [{ nomor, ...tambah }] }, admin)).ids[0];
}
let krani, admin, head, owner, cust;
before(async () => {
  await db.doc('customers/CUST_A').set({ nama: 'PT Contoh Satu', jenis: 'forwarder' });
  await db.doc('customers/CUST_B').set({ nama: 'PT Contoh Dua', jenis: 'importir' });
  [krani, admin, head, owner, cust] = [await daftar('krani'), await daftar('admin'), await daftar('head'), await daftar('owner'), await daftar('customer', true, 'CUST_A')];
});

test('wajib login, akun aktif, dan peran minimal; customer tidak boleh', async () => {
  const body = { bersama: BERSAMA, items: [{ nomor: 'ABCU2000011' }] };
  assert.equal((await panggil('kontainerCatatMasuk', body)).galat, 'UNAUTHENTICATED');
  assert.equal((await panggil('kontainerCatatMasuk', body, await daftar('admin', false))).galat, 'PERMISSION_DENIED');
  assert.equal((await panggil('kontainerCatatMasuk', body, krani)).galat, 'PERMISSION_DENIED');
  assert.equal((await panggil('kontainerCatatMasuk', body, cust)).galat, 'PERMISSION_DENIED');
  assert.equal((await panggil('kontainerBatalkan', { id: 'x', alasan: 'salah input' }, admin)).galat, 'PERMISSION_DENIED');
  assert.equal((await panggil('kontainerKeluar', { ids: ['x'], nopolKeluar: 'B 1 ABC' }, krani)).galat, 'PERMISSION_DENIED');
  assert.equal((await panggil('tautanBuat', { penerimaId: 'c_CUST_A' }, krani)).galat, 'PERMISSION_DENIED');
});

test('catat masuk: dokumen, viewerIds, HP terpisah di pribadi/kontak, riwayat; masukan buruk ditolak', async () => {
  const a = await daftar('admin');
  const h = ok(await panggil('kontainerCatatMasuk', { bersama: BERSAMA, items: [{ nomor: 'abcu 1000031' }, { nomor: 'ABCU-1000049', ukuran: 40, tipe: 'hq', dg: true }] }, a));
  assert.equal(h.ids.length, 2);
  const d = await baca(h.ids[0]), d2 = await baca(h.ids[1]);
  assert.equal(d.nomor, 'ABCU1000031'); assert.equal(d.status, 'in'); assert.deepEqual(d.viewerIds, ['CUST_A']);
  assert.equal(d2.ukuran, 40); assert.equal(d2.tipe, 'HQ'); assert.equal(d2.dg, true); assert.equal(d.tipe, 'DRY');
  assert.match(d.tglMasuk, /^\d{4}-\d{2}-\d{2}$/); assert.match(d.jamMasuk, /^\d\d:\d\d$/); assert.ok(d.masukAt instanceof Timestamp);
  assert.equal(d.nFotoMasuk, 0); assert.equal(d.nKomentarBuka, 0); assert.equal(d.dihapus, null); assert.equal(d.dibuatOleh, a.uid);
  assert.equal('hp' in d, false); assert.equal('hp2' in d, false);
  assert.equal(JSON.stringify(d).includes('08123456'), false);
  const k = (await db.doc(`containers/${h.ids[0]}/pribadi/kontak`).get()).data();
  assert.equal(k.hp, '081234567890'); assert.equal(k.hp2, '08111222333');
  const r = await riwayat(h.ids[0]);
  assert.equal(r.length, 1); assert.equal(r[0].jenis, 'masuk'); assert.equal(r[0].oleh, a.uid); assert.equal(JSON.stringify(r).includes('0812'), false);
  const buruk = async (body, kode = 'INVALID_ARGUMENT') => assert.equal((await panggil('kontainerCatatMasuk', body, a)).galat, kode, JSON.stringify(body).slice(0, 80));
  await buruk({ bersama: BERSAMA, items: [{ nomor: 'ABC1234567' }] });
  await buruk({ bersama: BERSAMA, items: [{ nomor: 'ABCU123456' }] });
  await buruk({ bersama: { ...BERSAMA, consignee: '' }, items: [{ nomor: 'ABCU2000029' }] });
  await buruk({ bersama: { ...BERSAMA, ukuran: 30 }, items: [{ nomor: 'ABCU2000029' }] });
  await buruk({ bersama: { ...BERSAMA, hp: 'abc' }, items: [{ nomor: 'ABCU2000029' }] });
  await buruk({ bersama: { ...BERSAMA, catatan: 'x'.repeat(501) }, items: [{ nomor: 'ABCU2000029' }] });
  await buruk({ bersama: BERSAMA, items: [] });
  await buruk({ bersama: BERSAMA, items: Array.from({ length: 31 }, (_, i) => ({ nomor: `TEST${String(1000000 + i)}` })) });
  await buruk({ bersama: BERSAMA, items: [{ nomor: 'ABCU2000029' }, { nomor: 'ABCU2000029' }] });
  await buruk({ bersama: { ...BERSAMA, customerId: 'TIDAK_ADA' }, items: [{ nomor: 'ABCU2000029' }] }, 'NOT_FOUND');
  await buruk({ bersama: BERSAMA, items: 'x' });
  assert.equal((await db.collection('containers').where('nomor', '==', 'ABCU2000029').get()).size, 0); // tidak ada yang tersimpan sebagian
});

test('nomor ganda ditolak (juga rencana), lolos lagi setelah dibatalkan; cnSama memakai nama customer', async () => {
  const a = await daftar('admin'), idHead = head;
  const id = await masuk(a, 'ABCU3000012', {}, { cnSama: true, consignee: '' });
  assert.equal((await baca(id)).consignee, 'PT Contoh Satu');
  const dobel = await panggil('kontainerCatatMasuk', { bersama: BERSAMA, items: [{ nomor: 'ABCU3000012' }] }, a);
  assert.equal(dobel.galat, 'ALREADY_EXISTS');
  const rencana = await panggil('kontainerCatatMasuk', { bersama: { ...BERSAMA, status: 'plan' }, items: [{ nomor: 'ABCU3000012' }] }, a);
  assert.equal(rencana.galat, 'ALREADY_EXISTS');
  assert.equal((await panggil('kontainerBatalkan', { id, alasan: 'abc' }, idHead)).galat, 'INVALID_ARGUMENT');
  ok(await panggil('kontainerBatalkan', { id, alasan: 'Salah input nomor' }, idHead));
  const b = await baca(id); assert.equal(b.status, 'batal'); assert.deepEqual(b.viewerIds, []);
  assert.equal((await panggil('kontainerBatalkan', { id, alasan: 'Salah input nomor' }, idHead)).galat, 'FAILED_PRECONDITION');
  await masuk(a, 'ABCU3000012'); // boleh lagi
});

test('rencana masuk lalu konfirmasi tiba oleh krani', async () => {
  const a = await daftar('admin');
  const h = ok(await panggil('kontainerCatatMasuk', { bersama: { ...BERSAMA, status: 'plan', seal: '', consignee: '' }, items: [{ nomor: 'ABCU4000013' }] }, a));
  const d = await baca(h.ids[0]);
  assert.equal(d.status, 'plan'); assert.equal(d.jamMasuk, ''); assert.equal(d.masukAt, null);
  assert.equal((await riwayat(h.ids[0]))[0].jenis, 'rencana');
  assert.equal((await panggil('kontainerKeluar', { ids: h.ids, nopolKeluar: 'B 1 ABC' }, a)).galat, 'FAILED_PRECONDITION'); // rencana belum di depo
  ok(await panggil('kontainerKonfirmasiTiba', { id: h.ids[0] }, krani));
  const t = await baca(h.ids[0]);
  assert.equal(t.status, 'in'); assert.match(t.jamMasuk, /^\d\d:\d\d$/); assert.ok(t.masukAt);
  assert.equal((await panggil('kontainerKonfirmasiTiba', { id: h.ids[0] }, krani)).galat, 'FAILED_PRECONDITION');
  assert.equal((await panggil('kontainerKonfirmasiTiba', { id: 'tidakada' }, krani)).galat, 'NOT_FOUND');
});

test('alur masuk, keluar (bon maks 2 kontainer), batal keluar', async () => {
  const a = await daftar('admin');
  const ids = ok(await panggil('kontainerCatatMasuk', { bersama: BERSAMA, items: ['ABCU5000014', 'ABCU5000022', 'ABCU5000030'].map((nomor) => ({ nomor })) }, a)).ids;
  assert.equal((await panggil('kontainerKeluar', { ids, nopolKeluar: '' }, a)).galat, 'INVALID_ARGUMENT');
  assert.equal((await panggil('kontainerKeluar', { ids, nopolKeluar: 'B 1 ABC', tglKeluar: '2099-01-01' }, a)).galat, 'INVALID_ARGUMENT');
  assert.equal((await panggil('kontainerKeluar', { ids, nopolKeluar: 'B 1 ABC', tglKeluar: '2001-01-01' }, a)).galat, 'INVALID_ARGUMENT'); // sebelum tanggal masuk
  const h = ok(await panggil('kontainerKeluar', { ids, nopolKeluar: 'b 9999 zz', sopir: 'Sopir Keluar' }, a));
  assert.equal(h.bon.length, 2); assert.deepEqual(h.bon[0].ids, ids.slice(0, 2)); assert.deepEqual(h.bon[1].ids, [ids[2]]);
  assert.match(h.bon[0].nomor, /^BM-\d{4}-\d{4}$/); assert.notEqual(h.bon[0].nomor, h.bon[1].nomor);
  const d = await baca(ids[0]);
  assert.equal(d.status, 'out'); assert.equal(d.nopolKeluar, 'B 9999 ZZ'); assert.equal(d.sopir, 'Sopir Keluar'); assert.equal(d.bonMuat.nomor, h.bon[0].nomor);
  assert.ok(d.keluarAt); assert.match(d.tglKeluar, /^\d{4}-\d{2}-\d{2}$/);
  assert.equal((await baca(ids[1])).bonMuat.nomor, h.bon[0].nomor);
  assert.equal((await panggil('kontainerKeluar', { ids: [ids[0]], nopolKeluar: 'B 1 ABC' }, a)).galat, 'FAILED_PRECONDITION'); // sudah keluar
  assert.equal((await panggil('kontainerBatalKeluar', { id: ids[0], alasan: 'x' }, a)).galat, 'INVALID_ARGUMENT');
  assert.equal((await panggil('kontainerBatalKeluar', { id: ids[0], alasan: 'Salah kontainer' }, krani)).galat, 'PERMISSION_DENIED');
  ok(await panggil('kontainerBatalKeluar', { id: ids[0], alasan: 'Salah kontainer' }, a));
  const b = await baca(ids[0]);
  assert.equal(b.status, 'in'); assert.equal(b.bonMuat, null); assert.equal(b.keluarAt, null); assert.equal(b.tglKeluar, ''); assert.equal(b.nopolKeluar, '');
  assert.equal((await panggil('kontainerBatalKeluar', { id: ids[0], alasan: 'Salah kontainer' }, a)).galat, 'FAILED_PRECONDITION');
  const jenis = (await riwayat(ids[0])).map((x) => x.jenis).sort();
  assert.deepEqual(jenis, ['batalkeluar', 'keluar', 'masuk']);
  await db.doc(`containers/${ids[1]}`).update({ status: 'inv' });
  assert.equal((await panggil('kontainerBatalKeluar', { id: ids[1], alasan: 'Sudah ditagih' }, a)).galat, 'FAILED_PRECONDITION'); // ditagih tidak dibatalkan
});

test('ubah: daftar putih, riwayat tanpa HP, ganti customer memperbarui viewerIds, beda dan verifikasi head', async () => {
  const a = await daftar('admin');
  const id = await masuk(a, 'ABCU6000015');
  assert.equal((await panggil('kontainerUbah', { id, patch: { status: 'out' } }, a)).galat, 'INVALID_ARGUMENT'); // status bukan field boleh
  assert.equal((await panggil('kontainerUbah', { id, patch: { viewerIds: ['CUST_B'], nFotoMasuk: 9 } }, a)).galat, 'INVALID_ARGUMENT');
  assert.equal((await panggil('kontainerUbah', { id, patch: { consignee: 'Baru' } }, krani)).galat, 'PERMISSION_DENIED');
  assert.equal((await panggil('kontainerUbah', { id, patch: { ukuran: 99 } }, a)).galat, 'INVALID_ARGUMENT');
  const r = ok(await panggil('kontainerUbah', { id, patch: { consignee: 'PT Contoh Baru', lokasi: 'A-01', hp: '08999000111', status: 'out' } }, a));
  assert.equal(r.berubah, true);
  const d = await baca(id); assert.equal(d.consignee, 'PT Contoh Baru'); assert.equal(d.lokasi, 'A-01'); assert.equal(d.status, 'in'); assert.equal('hp' in d, false);
  assert.equal((await db.doc(`containers/${id}/pribadi/kontak`).get()).data().hp, '08999000111');
  const rw = (await riwayat(id)).find((x) => x.jenis === 'ubah');
  assert.deepEqual(rw.data.diff.consignee, { dari: 'PT Contoh Penerima', ke: 'PT Contoh Baru' }); assert.equal(JSON.stringify(rw).includes('0899'), false);
  assert.equal(ok(await panggil('kontainerUbah', { id, patch: { lokasi: 'A-01' } }, a)).berubah, false); // tanpa perubahan, tanpa riwayat
  ok(await panggil('kontainerUbah', { id, patch: { customerId: 'CUST_B' } }, a));
  assert.deepEqual((await baca(id)).viewerIds, ['CUST_B']);
  assert.equal((await panggil('kontainerUbah', { id, patch: { customerId: 'TIDAK_ADA' } }, a)).galat, 'NOT_FOUND');
  // koreksi nomor: duplikat ditolak
  await masuk(a, 'ABCU6000023');
  assert.equal((await panggil('kontainerUbah', { id, patch: { nomor: 'ABCU6000023' } }, a)).galat, 'ALREADY_EXISTS');
  ok(await panggil('kontainerUbah', { id, patch: { nomor: 'ABCU6000031' } }, a));
  // beda data: diisi admin, diverifikasi Kepala Depo
  ok(await panggil('kontainerUbah', { id, patch: { beda: { catatan: 'Seal krani dan admin berbeda' } } }, a));
  assert.equal((await baca(id)).beda.catatan, 'Seal krani dan admin berbeda');
  assert.equal((await panggil('kontainerKeluar', { ids: [id], nopolKeluar: 'B 1 ABC' }, a)).galat, 'FAILED_PRECONDITION'); // ditahan sampai diverifikasi (keputusan pemilik 22 Des 2026)
  assert.equal((await panggil('kontainerVerifikasiBeda', { id, catatan: 'Sudah dicek' }, a)).galat, 'PERMISSION_DENIED');
  assert.equal((await panggil('kontainerVerifikasiBeda', { id, catatan: 'x' }, head)).galat, 'INVALID_ARGUMENT');
  ok(await panggil('kontainerVerifikasiBeda', { id, catatan: 'Sudah dicek fisik' }, head));
  assert.equal((await baca(id)).beda, null);
  assert.equal((await panggil('kontainerVerifikasiBeda', { id, catatan: 'Sudah dicek fisik' }, head)).galat, 'FAILED_PRECONDITION');
  await db.doc(`containers/${id}`).update({ status: 'inv' });
  assert.equal((await panggil('kontainerUbah', { id, patch: { lokasi: 'B-02' } }, a)).galat, 'FAILED_PRECONDITION');
});

test('ajuan hapus lalu diputus Kepala Depo: tolak, ajukan lagi, setuju (soft delete); hapus langsung oleh head', async () => {
  const a = await daftar('admin'), id = await masuk(a, 'ABCU7000016');
  assert.equal((await panggil('kontainerAjuHapus', { id, alasan: 'salah' }, a)).galat, 'INVALID_ARGUMENT'); // < 10 karakter
  assert.equal((await panggil('kontainerAjuHapus', { id, alasan: 'Salah input nomor kontainer' }, krani)).galat, 'PERMISSION_DENIED');
  ok(await panggil('kontainerAjuHapus', { id, alasan: 'Salah input nomor kontainer' }, a));
  assert.equal((await baca(id)).ajuanHapus.status, 'menunggu');
  assert.equal((await panggil('kontainerAjuHapus', { id, alasan: 'Salah input nomor kontainer' }, a)).galat, 'ALREADY_EXISTS');
  assert.equal((await panggil('kontainerPutusHapus', { id, setuju: true }, a)).galat, 'PERMISSION_DENIED'); // admin tidak memutus
  assert.equal((await panggil('kontainerPutusHapus', { id, setuju: false, catatan: '' }, head)).galat, 'INVALID_ARGUMENT'); // tolak wajib catatan
  assert.equal((await panggil('kontainerPutusHapus', { id, setuju: 'ya' }, head)).galat, 'INVALID_ARGUMENT');
  ok(await panggil('kontainerPutusHapus', { id, setuju: false, catatan: 'Data masih dipakai' }, head));
  assert.equal((await baca(id)).ajuanHapus, null);
  assert.equal((await panggil('kontainerPutusHapus', { id, setuju: true }, head)).galat, 'FAILED_PRECONDITION'); // tak ada ajuan
  ok(await panggil('kontainerAjuHapus', { id, alasan: 'Nomor ternyata salah ketik' }, a));
  ok(await panggil('kontainerPutusHapus', { id, setuju: true }, owner));
  const d = await baca(id);
  assert.equal(d.dihapus.oleh, owner.uid); assert.equal(d.dihapus.alasan, 'Nomor ternyata salah ketik'); assert.deepEqual(d.viewerIds, []); assert.equal(d.ajuanHapus.status, 'disetujui');
  assert.deepEqual((await riwayat(id)).map((x) => x.jenis).sort(), ['ajuhapus', 'ajuhapus', 'hapus', 'masuk', 'tolakhapus']);
  assert.equal((await panggil('kontainerUbah', { id, patch: { lokasi: 'Z' } }, a)).galat, 'NOT_FOUND'); // terhapus
  await masuk(a, 'ABCU7000016'); // nomor bebas lagi
  const id2 = await masuk(a, 'ABCU7000024');
  assert.equal((await panggil('kontainerHapus', { id: id2, alasan: 'pendek' }, a)).galat, 'PERMISSION_DENIED');
  assert.equal((await panggil('kontainerHapus', { id: id2, alasan: 'pendek' }, head)).galat, 'INVALID_ARGUMENT');
  ok(await panggil('kontainerHapus', { id: id2, alasan: 'Dobel dengan catatan lain' }, head));
  assert.ok((await baca(id2)).dihapus);
  const id3 = await masuk(a, 'ABCU7000032'); await db.doc(`containers/${id3}`).update({ status: 'inv' });
  assert.equal((await panggil('kontainerHapus', { id: id3, alasan: 'Dobel dengan catatan lain' }, head)).galat, 'FAILED_PRECONDITION'); // ditagih tidak dihapus
  assert.equal((await panggil('kontainerAjuHapus', { id: id3, alasan: 'Dobel dengan catatan lain' }, a)).galat, 'FAILED_PRECONDITION');
});

async function unggah(path, isi, contentType) { await bucket.file(path).save(isi, { contentType, resumable: false }); return createHash('sha256').update(isi).digest('hex'); }
test('lampiran foto: berkas harus ada, ukuran/tipe/hash diperiksa, tanpa ganda, maks 10 per arah', async () => {
  const id = await masuk(admin, 'ABCU8000017'), kecil = Buffer.alloc(2000, 7);
  const foto = (f, sisi = 'depan', arah = 'masuk', lebih = {}) => ({ id, jenis: 'foto', arah, sisi, path: `containers/${id}/photos/${f}.jpg`, ...lebih });
  assert.equal((await panggil('kontainerLampiran', foto('belumada01'), krani)).galat, 'FAILED_PRECONDITION'); // belum diunggah
  const h1 = await unggah(`containers/${id}/photos/foto0001.jpg`, kecil, 'image/jpeg');
  const r = ok(await panggil('kontainerLampiran', foto('foto0001', 'depan', 'masuk', { sha256: h1, nama: 'depan.jpg', diambilPada: '2026-12-20T03:00:00Z' }), krani));
  assert.equal(r.sha256, h1); assert.equal(r.urut, 1);
  const f = (await db.doc(`containers/${id}/photos/${r.id}`).get()).data();
  assert.equal(f.peran, 'krani'); assert.equal(f.oleh, krani.uid); assert.equal(f.ukuran, 2000); assert.equal(f.sisi, 'depan'); assert.ok(f.diambilPada); assert.equal(f.sha256, h1);
  assert.equal((await baca(id)).nFotoMasuk, 1);
  assert.equal((await panggil('kontainerLampiran', foto('foto0001'), krani)).galat, 'ALREADY_EXISTS'); // daftar ganda
  assert.equal((await baca(id)).nFotoMasuk, 1);
  assert.equal((await panggil('kontainerLampiran', foto('foto0001', 'depan', 'masuk', { sha256: 'a'.repeat(64) }), krani)).galat, 'INVALID_ARGUMENT');
  assert.equal((await panggil('kontainerLampiran', foto('foto0001', 'langit'), krani)).galat, 'INVALID_ARGUMENT');
  assert.equal((await panggil('kontainerLampiran', foto('foto0001', 'depan', 'samping'), krani)).galat, 'INVALID_ARGUMENT');
  assert.equal((await panggil('kontainerLampiran', { ...foto('foto0001'), path: 'containers/lain/photos/foto0001.jpg' }, krani)).galat, 'INVALID_ARGUMENT'); // kontainer lain
  assert.equal((await panggil('kontainerLampiran', { ...foto('foto0001'), path: `containers/${id}/photos/../docs/x.jpg` }, krani)).galat, 'INVALID_ARGUMENT');
  assert.equal((await panggil('kontainerLampiran', foto('foto0001'), cust)).galat, 'PERMISSION_DENIED');
  await unggah(`containers/${id}/photos/besar0001.jpg`, Buffer.alloc(1024 * 1024, 1), 'image/jpeg');
  assert.equal((await panggil('kontainerLampiran', foto('besar0001'), krani)).galat, 'INVALID_ARGUMENT'); // >= 1 MB
  await unggah(`containers/${id}/photos/tipe00001.jpg`, kecil, 'image/png');
  assert.equal((await panggil('kontainerLampiran', foto('tipe00001'), krani)).galat, 'INVALID_ARGUMENT'); // bukan JPEG/WebP
  // batas 10 per arah: sudah 1, tambah 9 lagi; ke-11 ditolak; arah keluar terpisah
  for (let i = 2; i <= 10; i++) { await unggah(`containers/${id}/photos/foto${String(i).padStart(4, '0')}.jpg`, Buffer.alloc(100, i), 'image/jpeg'); ok(await panggil('kontainerLampiran', foto(`foto${String(i).padStart(4, '0')}`, 'tambahan'), krani)); }
  await unggah(`containers/${id}/photos/foto0011.jpg`, Buffer.alloc(100, 11), 'image/jpeg');
  const lebih = await panggil('kontainerLampiran', foto('foto0011', 'tambahan'), admin);
  assert.equal(lebih.galat, 'FAILED_PRECONDITION'); assert.match(lebih.pesan, /10/);
  assert.equal((await baca(id)).nFotoMasuk, 10);
  ok(await panggil('kontainerLampiran', foto('foto0011', 'depan', 'keluar'), admin));
  assert.equal((await baca(id)).nFotoKeluar, 1);
  assert.equal((await db.collection(`containers/${id}/photos`).get()).docs.find((d) => d.data().oleh === admin.uid).data().peran, 'admin');
});
test('lampiran dokumen: PDF/JPEG/PNG <= 4 MB dengan judul; tipe atau ukuran buruk ditolak', async () => {
  const id = await masuk(admin, 'ABCU8000025'), pdf = Buffer.from('%PDF-1.4 contoh');
  const dok = (f, ext = 'pdf', judul = 'Surat jalan contoh') => ({ id, jenis: 'dokumen', path: `containers/${id}/docs/${f}.${ext}`, judul, nama: 'surat-jalan.pdf' });
  await unggah(`containers/${id}/docs/dokumen01.pdf`, pdf, 'application/pdf');
  const r = ok(await panggil('kontainerLampiran', dok('dokumen01'), krani));
  const d = (await db.doc(`containers/${id}/docs/${r.id}`).get()).data();
  assert.equal(d.judul, 'Surat jalan contoh'); assert.equal(d.tipe, 'application/pdf'); assert.equal(d.nama, 'surat-jalan.pdf'); assert.equal(d.sha256, createHash('sha256').update(pdf).digest('hex'));
  assert.equal((await baca(id)).nDokumen, 1);
  assert.equal((await panggil('kontainerLampiran', dok('dokumen01', 'pdf', ''), krani)).galat, 'INVALID_ARGUMENT'); // judul wajib
  assert.equal((await panggil('kontainerLampiran', dok('dokumen01', 'pdf', 'x'.repeat(81)), krani)).galat, 'INVALID_ARGUMENT');
  assert.equal((await panggil('kontainerLampiran', dok('dokumen02', 'exe'), krani)).galat, 'INVALID_ARGUMENT');
  await unggah(`containers/${id}/docs/dokumen03.pdf`, Buffer.alloc(4 * 1024 * 1024 + 1, 1), 'application/pdf');
  assert.equal((await panggil('kontainerLampiran', dok('dokumen03'), krani)).galat, 'INVALID_ARGUMENT');
  await unggah(`containers/${id}/docs/dokumen04.pdf`, pdf, 'text/html');
  assert.equal((await panggil('kontainerLampiran', dok('dokumen04'), krani)).galat, 'INVALID_ARGUMENT');
  assert.equal((await baca(id)).nDokumen, 1);
});

test('laporan krani dan ditandai ditindak', async () => {
  const id = await masuk(admin, 'ABCU9000018');
  assert.equal((await panggil('kontainerLaporanKrani', { id, kurang: [], rusak: false, catatan: '' }, krani)).galat, 'INVALID_ARGUMENT');
  assert.equal((await panggil('kontainerLaporanKrani', { id, kurang: ['bensin'], rusak: false }, krani)).galat, 'INVALID_ARGUMENT');
  ok(await panggil('kontainerLaporanKrani', { id, kurang: ['foto', 'seal'], rusak: true, catatan: 'Penyok sisi kiri' }, krani));
  const d = await baca(id);
  assert.deepEqual(d.lapKrani.kurang, ['foto', 'seal']); assert.equal(d.lapKrani.rusak, true); assert.equal(d.lapKrani.buka, true); assert.equal(d.lapKrani.oleh, krani.uid); assert.equal(d.dmg, true);
  assert.equal((await panggil('kontainerTandaiLaporan', { id }, krani)).galat, 'PERMISSION_DENIED');
  ok(await panggil('kontainerTandaiLaporan', { id }, admin));
  assert.equal((await baca(id)).lapKrani.buka, false);
  assert.equal(typeof (await baca(id)).lapKrani.selesaiOlehNama, 'string');
  assert.equal((await panggil('kontainerTandaiLaporan', { id }, admin)).galat, 'FAILED_PRECONDITION');
  const idKel = await masuk(admin, 'ABCU9000026');
  ok(await panggil('kontainerKeluar', { ids: [idKel], nopolKeluar: 'B 3 ABC' }, admin));
  assert.equal((await panggil('kontainerLaporanKrani', { id: idKel, kurang: ['foto'], rusak: false }, krani)).galat, 'FAILED_PRECONDITION'); // sudah keluar
  const idRencana = ok(await panggil('kontainerCatatMasuk', { bersama: { ...BERSAMA, status: 'plan' }, items: [{ nomor: 'ABCU9000034' }] }, admin)).ids[0];
  assert.equal((await baca(idRencana)).status, 'plan');
  assert.equal((await panggil('kontainerLaporanKrani', { id: idRencana, kurang: ['foto'], rusak: false }, krani)).galat, 'FAILED_PRECONDITION'); // belum masuk depo
});

test('stripping/stuffing: hanya kontainer di depo, status maju saja; berita acara oleh admin', async () => {
  const id = await masuk(admin, 'ABCU9100019'), idKeluar = await masuk(admin, 'ABCU9100027');
  ok(await panggil('kontainerKeluar', { ids: [idKeluar], nopolKeluar: 'B 2 ABC' }, admin));
  const dasar = { containerId: id, jenis: 'strip', cara: 'c2t', tanggal: '2026-12-22', catatan: 'Pagi' };
  assert.equal((await panggil('kegiatanBuat', { ...dasar, containerId: idKeluar }, krani)).galat, 'FAILED_PRECONDITION');
  assert.equal((await panggil('kegiatanBuat', { ...dasar, cara: 'terbang' }, krani)).galat, 'INVALID_ARGUMENT');
  assert.equal((await panggil('kegiatanBuat', { ...dasar, tanggal: '2026-13-40' }, krani)).galat, 'INVALID_ARGUMENT');
  assert.equal((await panggil('kegiatanBuat', dasar, cust)).galat, 'PERMISSION_DENIED');
  const kid = ok(await panggil('kegiatanBuat', dasar, krani)).id;
  const k = (await db.doc(`kegiatan/${kid}`).get()).data();
  assert.equal(k.status, 'queue'); assert.equal(k.nomor, 'ABCU9100019'); assert.equal(k.dibuatOleh, krani.uid);
  ok(await panggil('kegiatanUbah', { id: kid, status: 'run' }, krani));
  assert.equal((await panggil('kegiatanUbah', { id: kid, status: 'queue' }, krani)).galat, 'FAILED_PRECONDITION');
  ok(await panggil('kegiatanUbah', { id: kid, status: 'done' }, krani));
  assert.equal((await panggil('kegiatanUbah', { id: kid, catatan: 'x' }, krani)).galat, 'FAILED_PRECONDITION');
  assert.equal((await panggil('kegiatanUbah', { id: 'tidakada', status: 'run' }, krani)).galat, 'NOT_FOUND');
  assert.equal((await panggil('beritaAcaraBuat', { containerId: id, jenis: 'DT', ket: 'Penyok sisi kiri' }, krani)).galat, 'PERMISSION_DENIED');
  assert.equal((await panggil('beritaAcaraBuat', { containerId: id, jenis: '', ket: 'Penyok' }, admin)).galat, 'INVALID_ARGUMENT');
  const bid = ok(await panggil('beritaAcaraBuat', { containerId: id, jenis: 'DT', ket: 'Penyok sisi kiri' }, admin)).id;
  assert.equal((await db.doc(`beritaAcara/${bid}`).get()).data().status, 'draft'); assert.equal((await baca(id)).dmg, true);
  assert.deepEqual((await riwayat(id)).map((x) => x.jenis).sort(), ['ba', 'kegiatan', 'kegiatan', 'kegiatan', 'masuk']);
});

test('jadwal laporan: simpan, ubah, hapus; isian buruk ditolak; krani tidak', async () => {
  const j = { tipe: 'customer', customerId: 'CUST_A', frekuensi: 'harian', jam: ['17:00', '08:00'], hari: { mode: 'tertentu', dow: [1, 3, 5] }, syarat: 'keluar', isi: 'lengkap', lampiran: ['excel', 'pdf'], penerima: ['PIC@Contoh.test', 'admin@contoh.test'], masaTautan: 7 };
  assert.equal((await panggil('jadwalLaporanSimpan', j, krani)).galat, 'PERMISSION_DENIED');
  const id = ok(await panggil('jadwalLaporanSimpan', j, admin)).id;
  const d = (await db.doc(`laporanJadwal/${id}`).get()).data();
  assert.deepEqual(d.jam, ['08:00', '17:00']); assert.deepEqual(d.penerima, ['pic@contoh.test', 'admin@contoh.test']); assert.equal(d.aktif, true);
  ok(await panggil('jadwalLaporanSimpan', { ...j, id, aktif: false }, admin));
  assert.equal((await db.doc(`laporanJadwal/${id}`).get()).data().aktif, false);
  for (const buruk of [{ penerima: ['a@b.cc', 'b@b.cc', 'c@b.cc', 'd@b.cc', 'e@b.cc', 'f@b.cc'] }, { penerima: ['bukan-email'] }, { jam: ['25:00'] }, { jam: [] },
    { frekuensi: 'sering' }, { tipe: 'semua' }, { customerId: 'TIDAK_ADA' }, { lampiran: ['exe'] }, { hari: { mode: 'rentang', dari: '2026-12-10', sampai: '2026-12-01' } }]) {
    const r = await panggil('jadwalLaporanSimpan', { ...j, ...buruk }, admin);
    assert.ok(['INVALID_ARGUMENT', 'NOT_FOUND'].includes(r.galat), JSON.stringify(buruk));
  }
  assert.equal((await panggil('jadwalLaporanSimpan', { ...j, id: 'tidakada' }, admin)).galat, 'NOT_FOUND');
  ok(await panggil('jadwalLaporanHapus', { id }, admin));
  assert.equal((await panggil('jadwalLaporanHapus', { id }, admin)).galat, 'NOT_FOUND');
});

// ---------- tautan customer (tanpa login) ----------
let T; // { token, id, ctA, ctB, foto }
test('tautanBuat: token 43 karakter, hanya hash tersimpan, mati di hari ke-7; penerima wajib terdaftar', async () => {
  const a = await daftar('admin');
  const ctA = await masuk(a, 'ABCU1100010'), ctA2 = await masuk(a, 'ABCU1100028'), ctB = await masuk(a, 'ABCU1100036', {}, { customerId: 'CUST_B' }), ctDel = await masuk(a, 'ABCU1100044'), ctBatal = await masuk(a, 'ABCU1100051');
  ok(await panggil('kontainerHapus', { id: ctDel, alasan: 'Dobel dengan catatan lain' }, head)); ok(await panggil('kontainerBatalkan', { id: ctBatal, alasan: 'Salah input nomor' }, head));
  await db.doc(`containers/${ctA}`).update({ lapKrani: { kurang: ['foto'], rusak: false, catatan: 'rahasia internal', buka: true }, catatan: 'catatan internal' });
  const fid = 'foto0001'; await unggah(`containers/${ctA}/photos/${fid}.jpg`, Buffer.alloc(500, 3), 'image/jpeg');
  ok(await panggil('kontainerLampiran', { id: ctA, jenis: 'foto', arah: 'masuk', sisi: 'depan', path: `containers/${ctA}/photos/${fid}.jpg` }, krani));
  assert.equal((await panggil('tautanBuat', { penerimaId: 'c_TIDAK_ADA' }, a)).galat, 'NOT_FOUND');
  assert.equal((await panggil('tautanBuat', { customerId: 'CUST_A', hari: 3 }, a)).galat, 'INVALID_ARGUMENT'); // cara lama (tanpa penerima terdaftar) ditutup
  const h = await tautan('CUST_A', a);
  assert.equal(h.token.length, 43); assert.equal(h.id, sha256(h.token));
  assert.ok(h.kedaluwarsa > Date.now() + 6.9 * 86400_000 && h.kedaluwarsa <= Date.now() + 7 * 86400_000);
  assert.equal((await db.doc(`tautan/${h.token}`).get()).exists, false);
  const s = (await db.doc(`tautan/${h.id}`).get()).data();
  assert.deepEqual(s.customerIds, ['CUST_A']); assert.equal(s.tipe, 'customer'); assert.equal(s.dicabut, false); assert.ok(s.hapusPada); assert.equal(JSON.stringify(s).includes(h.token), false);
  T = { token: h.token, id: h.id, ctA, ctA2, ctB, ctDel, ctBatal, foto: `containers/${ctA}/photos/${fid}.jpg`, admin: a };
});
test('tautanBaca: tanpa login, hanya kontainer customer itu, tanpa HP/sopir/laporan krani/catatan internal/biaya', async () => {
  const r = ok(await panggil('tautanBaca', { token: T.token }));
  assert.equal(r.customer.nama, 'PT Contoh Satu');
  const ids = r.kontainer.map((k) => k.id);
  assert.ok(ids.includes(T.ctA) && ids.includes(T.ctA2));
  for (const x of [T.ctB, T.ctDel, T.ctBatal]) assert.equal(ids.includes(x), false);
  for (const k of r.kontainer) for (const dilarang of ['hp', 'hp2', 'sopir', 'lapKrani', 'catatan', 'viewerIds', 'customerId', 'riwayat', 'ajuanHapus', 'dihapus', 'bonMuat', 'srepo', 'beda', 'dibuatOleh']) assert.equal(dilarang in k, false, dilarang);
  const teks = JSON.stringify(r);
  for (const x of ['rahasia internal', 'catatan internal', 'Sopir Contoh', '08123', '081234567890', 'CUST_', 'demo-depo-isl', 'firestore', 'storage']) assert.equal(teks.includes(x), false, x);
  const a = r.kontainer.find((k) => k.id === T.ctA);
  assert.equal(a.nomor, 'ABCU1100010'); assert.equal(a.nFotoMasuk, 1); assert.equal(a.nopolMasuk, 'B 1234 XYZ');
  // rincian satu kontainer: foto tersedia; kontainer customer lain ditolak
  const d = ok(await panggil('tautanBaca', { token: T.token, id: T.ctA })).rincian;
  assert.equal(d.foto.length, 1); assert.equal(d.foto[0].path, T.foto); assert.equal(d.foto[0].sisi, 'depan'); assert.deepEqual(d.komentar, []);
  assert.equal((await panggil('tautanBaca', { token: T.token, id: T.ctB })).galat, 'NOT_FOUND');
});
test('token salah/asing/kedaluwarsa/dicabut selalu not-found yang sama; tautan baru mematikan yang lama', async () => {
  const galatnya = [];
  for (const token of [undefined, null, 123, '', 'pendek', 'x'.repeat(43), 'x'.repeat(44), '../' + 'x'.repeat(40), T.id]) {
    const g = await panggil('tautanBaca', { token }); assert.equal(g.galat, 'NOT_FOUND'); galatnya.push(g.pesan);
  }
  const lain = await panggil('tautanBaca', {}); assert.equal(lain.galat, 'NOT_FOUND');
  const h = await tautan('CUST_B', T.admin);
  await db.doc(`tautan/${h.id}`).update({ kedaluwarsa: Timestamp.fromMillis(Date.now() - 1000) });
  const kedaluwarsa = await panggil('tautanBaca', { token: h.token }); assert.equal(kedaluwarsa.galat, 'NOT_FOUND');
  const k2 = await tautan('CUST_B', T.admin), k3 = await tautan('CUST_B', T.admin);
  assert.equal((await panggil('tautanBaca', { token: k2.token })).galat, 'NOT_FOUND'); // diganti k3
  assert.equal(ok(await panggil('tautanBaca', { token: k3.token })).kontainer.length, 1);
  assert.equal((await panggil('tautanCabut', { id: k3.id }, krani)).galat, 'PERMISSION_DENIED');
  assert.equal((await panggil('tautanCabut', { id: 'bukan-hash' }, T.admin)).galat, 'INVALID_ARGUMENT');
  ok(await panggil('tautanCabut', { id: k3.id }, T.admin));
  const dicabut = await panggil('tautanBaca', { token: k3.token }); assert.equal(dicabut.galat, 'NOT_FOUND');
  for (const p of [kedaluwarsa.pesan, dicabut.pesan, ...galatnya, lain.pesan]) assert.equal(p, galatnya[0]); // pesan generik seragam
  assert.equal((await panggil('tautanCabut', { id: sha256('tidak-ada-sama-sekali') }, T.admin)).galat, 'NOT_FOUND');
});
test('tautanFoto: URL unduh berumur singkat untuk berkas terdaftar milik customer itu saja', async () => {
  const r = ok(await panggil('tautanFoto', { token: T.token, id: T.ctA, path: T.foto }));
  assert.match(r.url, /^https?:\/\//); assert.equal(r.nama, 'ABCU1100010_masuk_depan_1.jpg'); assert.ok(r.kedaluwarsa <= Date.now() + 5 * 60_000 + 1000);
  await unggah(`containers/${T.ctA}/photos/takterdaftar.jpg`, Buffer.alloc(10), 'image/jpeg');
  for (const p of [`containers/${T.ctA}/photos/takterdaftar.jpg`, `containers/${T.ctA}/photos/foto0001.png`, 'containers/lain/photos/foto0001.jpg', '../foto', 5, undefined]) {
    assert.equal((await panggil('tautanFoto', { token: T.token, id: T.ctA, path: p })).galat, 'NOT_FOUND', String(p));
  }
  assert.equal((await panggil('tautanFoto', { token: T.token, id: T.ctB, path: `containers/${T.ctB}/photos/foto0001.jpg` })).galat, 'NOT_FOUND'); // milik customer lain
  assert.equal((await panggil('tautanFoto', { token: 'x'.repeat(43), id: T.ctA, path: T.foto })).galat, 'NOT_FOUND');
});
test('tautanKomentar: tersimpan, validasi panjang, kontainer lain ditolak; komentarSelesai oleh admin', async () => {
  const ok1 = ok(await panggil('tautanKomentar', { token: T.token, id: T.ctA, nama: 'Budi Contoh', kontak: 'budi@contoh.test', teks: 'Mohon dicek seal kontainer ini.' }));
  assert.ok(ok1);
  const km = (await db.collection(`containers/${T.ctA}/komentar`).get()).docs;
  assert.equal(km.length, 1); assert.equal(km[0].data().selesai, false); assert.equal(km[0].data().nama, 'Budi Contoh'); assert.ok(km[0].data().waktu);
  assert.ok((await riwayat(T.ctA)).some((x) => x.jenis === 'komentar'));
  assert.equal((await baca(T.ctA)).nKomentarBuka, 1);
  const lihat = ok(await panggil('tautanBaca', { token: T.token, id: T.ctA })).rincian.komentar;
  assert.equal(lihat.length, 1); assert.equal('kontak' in lihat[0], false);
  const dasar = { token: T.token, id: T.ctA, nama: 'Budi Contoh', kontak: 'budi@contoh.test', teks: 'Halo' };
  for (const buruk of [{ nama: '' }, { teks: '' }, { teks: 'x'.repeat(1001) }, { kontak: '' }, { nama: 5 }]) assert.equal((await panggil('tautanKomentar', { ...dasar, ...buruk })).galat, 'INVALID_ARGUMENT', JSON.stringify(buruk).slice(0, 40));
  assert.equal((await panggil('tautanKomentar', { ...dasar, id: T.ctB })).galat, 'NOT_FOUND');
  assert.equal((await panggil('tautanKomentar', { ...dasar, token: 'y'.repeat(43) })).galat, 'NOT_FOUND');
  assert.equal((await panggil('komentarSelesai', { id: T.ctA, komentarId: km[0].id }, krani)).galat, 'PERMISSION_DENIED');
  ok(await panggil('komentarSelesai', { id: T.ctA, komentarId: km[0].id }, T.admin));
  const s = (await km[0].ref.get()).data(); assert.equal(s.selesai, true); assert.equal(s.selesaiOleh, T.admin.uid);
  assert.equal((await baca(T.ctA)).nKomentarBuka, 0);
  ok(await panggil('komentarSelesai', { id: T.ctA, komentarId: km[0].id }, T.admin)); // ulang tidak menurunkan lagi
  assert.equal((await baca(T.ctA)).nKomentarBuka, 0);
  assert.equal((await panggil('komentarSelesai', { id: T.ctA, komentarId: 'tidakada' }, T.admin)).galat, 'NOT_FOUND');
});
test('tautanKomentar dibatasi laju per alamat', async () => {
  let kena = null;
  for (let i = 0; i < 14 && !kena; i++) {
    const r = await panggil('tautanKomentar', { token: T.token, id: T.ctA2, nama: 'Penguji Contoh', kontak: 'uji@contoh.test', teks: `Komentar uji ${i}` });
    if (r.galat === 'RESOURCE_EXHAUSTED') kena = i; else assert.equal(r.hasil && r.hasil.ok, true, `${r.galat} ${r.pesan}`);
  }
  assert.ok(kena !== null && kena <= 10, `batas laju tidak aktif: ${kena}`);
});

// ---------- tambahan kontrak klien (22 Des 2026) ----------
test('catat masuk dengan customerNama: dipakai ulang tanpa beda huruf, atau dibuat baru; hasil berurutan; alias nopol', async () => {
  const a = await daftar('admin');
  const dasar = { consignee: 'PT Contoh Penerima', ukuran: 20, isi: 'FCL', arah: 'imp', seal: 'SL1' };
  const h = ok(await panggil('kontainerCatatMasuk', { bersama: { ...dasar, customerNama: 'pt contoh satu', nopol: 'B 7777 ZZ' }, items: [{ nomor: 'ABCU1200012' }, { nomor: 'ABCU1200020' }] }, a));
  assert.equal((await baca(h.ids[0])).customerId, 'CUST_A'); assert.equal((await baca(h.ids[1])).nomor, 'ABCU1200020'); assert.equal((await baca(h.ids[0])).nopolMasuk, 'B 7777 ZZ');
  const h2 = ok(await panggil('kontainerCatatMasuk', { bersama: { ...dasar, customerNama: 'PT Contoh Baru Sekali' }, items: [{ nomor: 'ABCU1200038' }] }, a));
  const baru = await baca(h2.ids[0]);
  const c = (await db.doc(`customers/${baru.customerId}`).get()).data();
  assert.equal(c.nama, 'PT Contoh Baru Sekali'); assert.equal(c.jenis, 'forwarder'); assert.equal(c.dibuatOleh, a.uid); assert.deepEqual(baru.viewerIds, [baru.customerId]);
  const h3 = ok(await panggil('kontainerCatatMasuk', { bersama: { ...dasar, customerNama: 'PT CONTOH BARU SEKALI' }, items: [{ nomor: 'ABCU1200046' }] }, a));
  assert.equal((await baca(h3.ids[0])).customerId, baru.customerId); // tidak menggandakan customer
  assert.equal((await panggil('kontainerCatatMasuk', { bersama: dasar, items: [{ nomor: 'ABCU1200053' }] }, a)).galat, 'INVALID_ARGUMENT'); // tanpa customer
  // seal boleh kosong (keputusan pemilik 22 Des 2026), juga untuk status masuk
  const k0 = ok(await panggil('kontainerCatatMasuk', { bersama: { ...dasar, seal: '', customerId: 'CUST_A' }, items: [{ nomor: 'ABCU1200079' }] }, a)).ids[0];
  assert.equal((await baca(k0)).status, 'in');
  // rencana boleh tanpa seal; kc 0-3 lewat ubah dengan riwayat 'kc'
  const p = ok(await panggil('kontainerCatatMasuk', { bersama: { ...dasar, seal: '', customerId: 'CUST_A', status: 'plan' }, items: [{ nomor: 'ABCU1200061' }] }, a)).ids[0];
  assert.equal((await baca(p)).status, 'plan');
  const id = h.ids[0];
  assert.equal((await baca(id)).kc, 0);
  assert.equal((await panggil('kontainerUbah', { id, patch: { kc: 4 } }, a)).galat, 'INVALID_ARGUMENT');
  ok(await panggil('kontainerUbah', { id, patch: { kc: 3 } }, a));
  assert.equal((await baca(id)).kc, 3); assert.ok((await riwayat(id)).some((x) => x.jenis === 'kc'));
});
test('konfirmasi tiba dengan temuan; keluar dengan tujuan dan petugas; cabut tautan dengan token', async () => {
  const a = await daftar('admin');
  const id = ok(await panggil('kontainerCatatMasuk', { bersama: { ...BERSAMA, status: 'plan', seal: '', catatan: 'Titipan' }, items: [{ nomor: 'ABCU1300013' }] }, a)).ids[0];
  assert.equal((await panggil('kontainerKonfirmasiTiba', { id, temuan: 'x'.repeat(301) }, krani)).galat, 'INVALID_ARGUMENT');
  ok(await panggil('kontainerKonfirmasiTiba', { id, temuan: 'Penyok kecil di kiri' }, krani));
  assert.equal((await baca(id)).catatan, 'Titipan | Penyok kecil di kiri');
  ok(await panggil('kontainerKeluar', { ids: [id], nopolKeluar: 'B 5 ABC', tujuan: 'Pelabuhan Contoh', petugas: 'Petugas Contoh' }, a));
  const d = await baca(id); assert.equal(d.tujuan, 'Pelabuhan Contoh'); assert.equal(d.petugas, 'Petugas Contoh');
  ok(await panggil('kontainerBatalKeluar', { id, alasan: 'Salah kontainer' }, a)); assert.equal((await baca(id)).tujuan, '');
  const t = await tautan('CUST_A', a);
  ok(await panggil('tautanCabut', { token: t.token }, a));
  assert.equal((await db.doc(`tautan/${t.id}`).get()).data().dicabut, true);
  assert.equal((await panggil('tautanBaca', { token: t.token })).galat, 'NOT_FOUND');
});

test('batal keluar ditolak bila nomor yang sama sudah masuk lagi', async () => {
  const a = await daftar('admin'), lama = await masuk(a, 'ABCU7770012');
  ok(await panggil('kontainerKeluar', { ids: [lama], nopolKeluar: 'B 1 ABC' }, a));
  const baru = await masuk(a, 'ABCU7770012');
  assert.equal((await panggil('kontainerBatalKeluar', { id: lama, alasan: 'Salah kontainer' }, a)).galat, 'ALREADY_EXISTS');
  assert.equal((await baca(lama)).status, 'out'); assert.equal((await baca(baru)).status, 'in');
});

// ---------- penerimaan krani (docs/kesepakatan/penerimaan-krani.md) ----------
const SISI_WAJIB = ['depan', 'belakang', 'kiri', 'kanan', 'trukDepan', 'trukSamping'];
const FISIK = { seal: 'SLK001', lapangan: 'HLC', nopol: 'B 9 KRN', sopir: 'Sopir Krani', hp: '081200000009' };
async function foto(id, sisi, u) {
  const nama = `krani${sisi.toLowerCase()}${id.slice(0, 4)}`.replace(/[^a-z0-9]/gi, 'x'), path = `containers/${id}/photos/${nama}.jpg`;
  await unggah(path, Buffer.from(nama), 'image/jpeg');
  return ok(await panggil('kontainerLampiran', { id, jenis: 'foto', arah: 'masuk', sisi, path }, u)).id;
}

test('penerimaan krani: catat baru, foto wajib, temuan, IR; tanpa customer tidak bisa keluar; Admin melengkapi', async () => {
  const k = await daftar('krani'), a = await daftar('admin');
  for (const u of [cust, undefined, await daftar('krani', false)]) assert.ok((await panggil('kontainerPeriksaSimpan', { ...FISIK, nomor: 'KRNU1000000' }, u)).galat);
  for (const buruk of [{ seal: '' }, { lapangan: 'Lain' }, { nomor: 'ABC' }]) assert.equal((await panggil('kontainerPeriksaSimpan', { ...FISIK, nomor: 'KRNU1000000', ...buruk }, k)).galat, 'INVALID_ARGUMENT');
  const { id } = ok(await panggil('kontainerPeriksaSimpan', { ...FISIK, nomor: 'KRNU1000000' }, k));
  let d = await baca(id);
  assert.equal(d.status, 'plan'); assert.equal(d.perluDilengkapi, true); assert.deepEqual(d.viewerIds, []); assert.equal(d.customerId, '');
  assert.equal(JSON.stringify(d).includes('081200000009'), false);
  assert.equal(ok(await panggil('kontainerPeriksaSimpan', { ...FISIK, nomor: 'KRNU1000000' }, k)).id, id); // ulang: tidak ganda
  assert.equal((await panggil('kontainerPeriksaSimpan', { ...FISIK, nomor: 'KRNU1000001' }, k)).galat, 'INVALID_ARGUMENT'); // digit pemeriksa salah
  for (const s of SISI_WAJIB.slice(0, 5)) await foto(id, s, k);
  assert.equal((await panggil('kontainerPeriksaKunci', { id }, k)).galat, 'FAILED_PRECONDITION');
  await foto(id, 'trukSamping', k);
  const rusak = await foto(id, 'tambahan', k);
  assert.equal((await panggil('kontainerPeriksaKunci', { id, temuan: [{ kode: 'D', sisi: 'kiri', foto: [] }] }, k)).galat, 'INVALID_ARGUMENT');
  assert.equal((await panggil('kontainerPeriksaKunci', { id, temuan: [{ kode: 'D', sisi: 'kiri', foto: ['tidakada'] }] }, k)).galat, 'FAILED_PRECONDITION');
  const r = ok(await panggil('kontainerPeriksaKunci', { id, temuan: [{ kode: 'D', sisi: 'kiri', ket: 'penyok', foto: [rusak] }] }, k));
  assert.match(r.nomor, /^IR-\d{4}-\d{4}$/);
  d = await baca(id);
  assert.equal(d.status, 'in'); assert.equal(d.ir.nomor, r.nomor); assert.equal(d.dmg, true); assert.equal(d.temuan[0].kode, 'D'); assert.ok(d.masukAt instanceof Timestamp);
  assert.equal((await panggil('kontainerPeriksaKunci', { id }, k)).galat, 'ALREADY_EXISTS');
  assert.equal((await panggil('kontainerPeriksaSimpan', { ...FISIK, nomor: 'KRNU1000000' }, k)).galat, 'ALREADY_EXISTS');
  assert.equal((await panggil('kontainerKeluar', { ids: [id], nopolKeluar: 'B 1 ABC' }, a)).galat, 'FAILED_PRECONDITION');
  ok(await panggil('kontainerUbah', { id, patch: { customerNama: 'PT Contoh Satu', ukuran: 20, isi: 'FCL', arah: 'imp' } }, a));
  d = await baca(id);
  assert.equal(d.perluDilengkapi, false); assert.deepEqual(d.viewerIds, ['CUST_A']);
  ok(await panggil('kontainerKeluar', { ids: [id], nopolKeluar: 'B 1 ABC' }, a));
});

test('penerimaan krani atas catatan Admin: beda disimpan, seal ikut Admin, nopol ikut Krani', async () => {
  const k = await daftar('krani'), a = await daftar('admin');
  const id = await masuk(a, 'KRNU2000005', {}, { status: 'plan' });
  assert.equal(ok(await panggil('kontainerPeriksaSimpan', { ...FISIK, nomor: 'KRNU2000005' }, k)).id, id);
  const d = await baca(id);
  assert.equal(d.seal, 'SL0001'); assert.equal(d.nopolMasuk, 'B 9 KRN'); assert.equal(d.periksa.seal, 'SLK001');
  assert.match(d.beda.catatan, /Seal: admin SL0001, krani SLK001/);
  assert.equal(JSON.stringify(d).includes('081200000009'), false);
  const kontak = (await db.doc(`containers/${id}/pribadi/kontak`).get()).data();
  assert.equal(kontak.hp, '081200000009'); assert.equal(kontak.hpAdmin, '081234567890');
  ok(await panggil('kontainerPeriksaSimpan', { ...FISIK, nopol: 'B 10 KRN', nomor: 'KRNU2000005' }, k)); // simpan ulang: nilai Admin tetap tercatat
  const d2 = await baca(id);
  assert.match(d2.beda.catatan, /Nopol[^;]*admin B1234XYZ|Nopol[^;]*admin B 1234 XYZ/i); assert.match(d2.beda.catatan, /Seal: admin SL0001/);
  assert.equal((await db.doc(`containers/${id}/pribadi/kontak`).get()).data().hpAdmin, '081234567890');
  assert.equal((await panggil('kontainerPeriksaSimpan', { ...FISIK, id, nomor: 'ABCU1000031' }, k)).galat, 'FAILED_PRECONDITION');
});

test('penerimaan krani simpan ulang: telepon Admin tetap, beda hilang bila dibetulkan, koreksi sesudah Admin melengkapi tidak palsu', async () => {
  const k = await daftar('krani'), a = await daftar('admin'), simpan = async (tambah) => ok(await panggil('kontainerPeriksaSimpan', { ...FISIK, ...tambah }, k)).id;
  const kontak = async (id) => (await db.doc(`containers/${id}/pribadi/kontak`).get()).data();
  const id = await masuk(a, 'KRNU3000000', {}, { status: 'plan' });
  const sama = { nomor: 'KRNU3000000', seal: 'SL0001', nopol: 'B 1234 XYZ', sopir: 'Sopir Contoh' };
  await simpan({ ...sama, hp: '' });
  assert.equal((await baca(id)).beda, null);
  await simpan({ ...sama, seal: 'SLSALAH' });
  assert.match((await baca(id)).beda.catatan, /Seal/); assert.match((await baca(id)).beda.catatan, /Telepon/);
  assert.equal((await kontak(id)).hpAdmin, '081234567890');
  await simpan({ ...sama, hp: '081234567890' });
  assert.equal((await baca(id)).beda, null);
  const baru = await simpan({ nomor: 'KRNU4000004' });
  ok(await panggil('kontainerUbah', { id: baru, patch: { customerNama: 'PT Contoh Satu', ukuran: 20, isi: 'FCL', arah: 'imp' } }, a));
  await simpan({ nomor: 'KRNU4000004', seal: 'SLK002', nopol: 'B 11 KRN' });
  const d = await baca(baru);
  assert.equal(d.beda, null); assert.equal(d.seal, 'SLK002'); assert.equal(d.nopolMasuk.replace(/ /g, ''), 'B11KRN');
  ok(await panggil('kontainerUbah', { id: baru, patch: { seal: 'SLADMIN' } }, a));
  await simpan({ nomor: 'KRNU4000004', seal: 'SLK003', nopol: 'B 11 KRN' });
  assert.equal((await baca(baru)).seal, 'SLADMIN'); assert.match((await baca(baru)).beda.catatan, /admin SLADMIN, krani SLK003/);
});

test('foto masuk: Admin maks 4 sebelum IR; foto pemeriksaan Krani tidak terkena, temuan di luar batas 10', async () => {
  const a = await daftar('admin'), k = await daftar('krani'), id = await masuk(a, 'KRNU5000009', {}, { status: 'plan' });
  const kirim = async (nama, u, tambah = {}) => { const path = `containers/${id}/photos/${nama}.jpg`; await unggah(path, Buffer.from(nama), 'image/jpeg'); return panggil('kontainerLampiran', { id, jenis: 'foto', arah: 'masuk', sisi: 'tambahan', path, ...tambah }, u); };
  for (let i = 1; i <= 4; i++) ok(await kirim(`fotoadmin${i}`, a));
  assert.equal((await kirim('fotoadmin5', a)).galat, 'FAILED_PRECONDITION');
  assert.equal((await kirim('fotoadmin6', a, { periksa: true })).galat, 'FAILED_PRECONDITION'); // belum ada pemeriksaan
  ok(await panggil('kontainerPeriksaSimpan', { ...FISIK, nomor: 'KRNU5000009' }, k));
  for (let i = 1; i <= 6; i++) ok(await kirim(`fotokrani${i}`, k, { periksa: true }));
  assert.equal((await kirim('fotokrani7', k, { periksa: true })).galat, 'FAILED_PRECONDITION'); // 10 foto biasa penuh
  ok(await kirim('fototemuan1', k, { periksa: true, temuan: true }));
  const d = await baca(id);
  assert.equal(d.nFotoMasuk, 11); assert.equal(d.nFotoTemuan, 1);
});
