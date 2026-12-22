// Aturan akses halaman Kontainer (kontrak: docs/kesepakatan/model-data-kontainer.md §5). Data fiktif.
import { test, before, after } from 'node:test';
import { readFileSync } from 'node:fs';
import { initializeTestEnvironment, assertFails, assertSucceeds } from '@firebase/rules-unit-testing';
import { doc, getDoc, setDoc, updateDoc, deleteDoc, collection, getDocs, query, where, serverTimestamp } from 'firebase/firestore';
import { ref, uploadBytes, getBytes, deleteObject } from 'firebase/storage';

let env;
const P = 'demo-depo-isl';
before(async () => {
  env = await initializeTestEnvironment({
    projectId: P,
    firestore: { rules: readFileSync('firestore.rules', 'utf8'), host: '127.0.0.1', port: 8080 },
    storage: { rules: readFileSync('storage.rules', 'utf8'), host: '127.0.0.1', port: 9199 },
  });
  await env.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore();
    const u = (id, role, entitasId = null, aktif = true) => setDoc(doc(db, 'users', id), { role, entitasId, aktif });
    await u('krani1', 'krani'); await u('admin1', 'admin'); await u('head1', 'head'); await u('owner1', 'owner');
    await u('fwdA', 'customer', 'FWD_A'); await u('fwdB', 'customer', 'FWD_B');
    await u('nonaktif', 'admin', null, false); await u('menunggu', 'krani', null, false);
    await u('custNonaktif', 'customer', 'FWD_A', false);
    await setDoc(doc(db, 'containers', 'ct_1'), { nomor: 'ABCU1000031', status: 'in', customerId: 'FWD_A', viewerIds: ['FWD_A'], nFotoMasuk: 1 });
    await setDoc(doc(db, 'containers', 'ct_2'), { nomor: 'ABCU1000049', status: 'in', customerId: 'FWD_B', viewerIds: ['FWD_B'] });
    for (const s of ['riwayat', 'photos', 'docs', 'komentar', 'pribadi']) await setDoc(doc(db, 'containers', 'ct_1', s, 'x1'), { a: 1 });
    await setDoc(doc(db, 'kegiatan', 'k1'), { containerId: 'ct_1', status: 'queue' });
    await setDoc(doc(db, 'beritaAcara', 'b1'), { containerId: 'ct_1', status: 'draft' });
    await setDoc(doc(db, 'laporanJadwal', 'j1'), { tipe: 'customer', customerId: 'FWD_A' });
    await setDoc(doc(db, 'tautan', 'h1'), { customerId: 'FWD_A', dicabut: false });
    await setDoc(doc(db, 'permintaanData', 'pd1'), { tautanId: 'h1', customerId: 'FWD_A', periode: '6', nama: 'Budi Contoh', kontak: 'budi@contoh.test', status: 'menunggu' });
  });
});
after(async () => { await env.cleanup(); });
const db = (uid) => env.authenticatedContext(uid).firestore();
const st = (uid) => env.authenticatedContext(uid).storage();
const ct = (u, ...p) => doc(db(u), 'containers', 'ct_1', ...p);

// ---------- Firestore ----------
test('tanpa login, akun menunggu, dan akun nonaktif ditolak di semua koleksi kontainer', async () => {
  const anon = env.unauthenticatedContext().firestore();
  for (const d of [() => doc(anon, 'containers', 'ct_1'), () => doc(db('nonaktif'), 'containers', 'ct_1'), () => doc(db('menunggu'), 'containers', 'ct_1'),
    () => ct('nonaktif', 'riwayat', 'x1'), () => ct('menunggu', 'photos', 'x1'), () => ct('nonaktif', 'docs', 'x1'),
    () => doc(db('menunggu'), 'kegiatan', 'k1'), () => doc(db('nonaktif'), 'beritaAcara', 'b1'), () => doc(db('custNonaktif'), 'containers', 'ct_1')]) {
    await assertFails(getDoc(d()));
  }
});
test('staf membaca kontainer, riwayat, foto, dokumen, komentar, kegiatan', async () => {
  for (const u of ['krani1', 'admin1', 'head1', 'owner1']) {
    await assertSucceeds(getDoc(doc(db(u), 'containers', 'ct_1')));
    for (const s of ['riwayat', 'photos', 'docs']) await assertSucceeds(getDoc(ct(u, s, 'x1')));
    await assertSucceeds(getDoc(doc(db(u), 'kegiatan', 'k1')));
  }
});
test('komentar customer (memuat kontak PIC): krani tidak membaca, admin ke atas ya', async () => {
  await assertFails(getDoc(ct('krani1', 'komentar', 'x1')));
  for (const u of ['admin1', 'head1', 'owner1']) await assertSucceeds(getDoc(ct(u, 'komentar', 'x1')));
});
test('nomor HP (pribadi), berita acara, dan jadwal laporan: krani tidak membaca, admin ke atas ya', async () => {
  await assertFails(getDoc(ct('krani1', 'pribadi', 'x1')));
  await assertFails(getDoc(doc(db('krani1'), 'beritaAcara', 'b1')));
  await assertFails(getDoc(doc(db('krani1'), 'laporanJadwal', 'j1')));
  for (const u of ['admin1', 'head1', 'owner1']) {
    await assertSucceeds(getDoc(ct(u, 'pribadi', 'x1')));
    await assertSucceeds(getDoc(doc(db(u), 'beritaAcara', 'b1')));
    await assertSucceeds(getDoc(doc(db(u), 'laporanJadwal', 'j1')));
  }
});
test('tidak ada peran yang menulis kontainer dan subkoleksinya dari klien (krani, admin, head, owner)', async () => {
  for (const u of ['krani1', 'admin1', 'head1', 'owner1']) {
    await assertFails(setDoc(doc(db(u), 'containers', 'baru'), { nomor: 'ABCU1000056', status: 'in', viewerIds: [] }));
    await assertFails(updateDoc(ct(u), { status: 'out' }));
    await assertFails(updateDoc(ct(u), { viewerIds: ['FWD_B'] }));
    await assertFails(updateDoc(ct(u), { nFotoMasuk: 99 }));
    await assertFails(deleteDoc(ct(u)));
    for (const s of ['riwayat', 'photos', 'docs', 'komentar', 'pribadi']) {
      await assertFails(setDoc(ct(u, s, 'baru'), { a: 1 }));
      await assertFails(updateDoc(ct(u, s, 'x1'), { a: 2 }));
      await assertFails(deleteDoc(ct(u, s, 'x1')));
    }
    await assertFails(setDoc(doc(db(u), 'kegiatan', 'baru'), { containerId: 'ct_1' }));
    await assertFails(updateDoc(doc(db(u), 'kegiatan', 'k1'), { status: 'done' }));
    await assertFails(setDoc(doc(db(u), 'beritaAcara', 'baru'), { containerId: 'ct_1' }));
    await assertFails(setDoc(doc(db(u), 'laporanJadwal', 'baru'), { tipe: 'customer' }));
  }
});
test('customer membaca hanya miliknya (viewerIds), foto dan dokumen miliknya; tidak riwayat/komentar/HP/kegiatan', async () => {
  await assertSucceeds(getDoc(doc(db('fwdA'), 'containers', 'ct_1')));
  await assertSucceeds(getDoc(ct('fwdA', 'photos', 'x1')));
  await assertSucceeds(getDoc(ct('fwdA', 'docs', 'x1')));
  for (const s of ['riwayat', 'komentar', 'pribadi']) await assertFails(getDoc(ct('fwdA', s, 'x1')));
  await assertFails(getDoc(doc(db('fwdA'), 'kegiatan', 'k1')));
  await assertFails(getDoc(doc(db('fwdA'), 'beritaAcara', 'b1')));
});
test('customer lain tidak membaca kontainer, foto, dokumen; kueri hanya dengan viewerIds', async () => {
  await assertFails(getDoc(doc(db('fwdB'), 'containers', 'ct_1')));
  await assertFails(getDoc(ct('fwdB', 'photos', 'x1')));
  await assertFails(getDoc(ct('fwdB', 'docs', 'x1')));
  await assertSucceeds(getDocs(query(collection(db('fwdA'), 'containers'), where('viewerIds', 'array-contains', 'FWD_A'))));
  await assertFails(getDocs(collection(db('fwdA'), 'containers')));
  await assertFails(getDocs(query(collection(db('fwdA'), 'containers'), where('viewerIds', 'array-contains', 'FWD_B'))));
});
test('customer tidak menulis apa pun di kontainer', async () => {
  await assertFails(updateDoc(doc(db('fwdA'), 'containers', 'ct_1'), { viewerIds: ['FWD_A', 'FWD_B'] }));
  await assertFails(updateDoc(doc(db('fwdA'), 'containers', 'ct_1'), { status: 'out' }));
  await assertFails(setDoc(ct('fwdA', 'komentar', 'baru'), { teks: 'x' }));
});
test('tautan tertutup total, termasuk untuk owner', async () => {
  for (const u of ['owner1', 'head1', 'admin1', 'fwdA']) {
    await assertFails(getDoc(doc(db(u), 'tautan', 'h1')));
    await assertFails(setDoc(doc(db(u), 'tautan', 'baru'), { customerId: 'FWD_A' }));
    await assertFails(updateDoc(doc(db(u), 'tautan', 'h1'), { dicabut: true }));
  }
  await assertFails(getDocs(collection(db('owner1'), 'tautan')));
});
test('permintaanData tertutup total: tanpa login, customer (pemilik tautan), staf, dan owner tidak membaca atau menulis', async () => {
  const anon = env.unauthenticatedContext().firestore();
  for (const d of [anon, db('fwdA'), db('fwdB'), db('custNonaktif'), db('menunggu'), db('nonaktif'), db('krani1'), db('admin1'), db('head1'), db('owner1')]) {
    await assertFails(getDoc(doc(d, 'permintaanData', 'pd1')));
    await assertFails(getDocs(collection(d, 'permintaanData')));
    await assertFails(setDoc(doc(d, 'permintaanData', 'baru'), { tautanId: 'h1', status: 'menunggu' }));
    await assertFails(updateDoc(doc(d, 'permintaanData', 'pd1'), { status: 'disetujui' }));
    await assertFails(deleteDoc(doc(d, 'permintaanData', 'pd1')));
  }
});
test('tampilan tersimpan: hanya pemilik akun aktif; nama wajib dan <= 60', async () => {
  const t = (u, id = 'i1') => doc(db(u), 'tampilanTersimpan', 'krani1', 'item', id);
  await assertSucceeds(setDoc(t('krani1'), { nama: 'Di depo > 14 hari', isi: { status: 'in' } }));
  await assertSucceeds(getDoc(t('krani1')));
  await assertSucceeds(updateDoc(t('krani1'), { nama: 'Ganti nama' }));
  await assertFails(getDoc(t('admin1'))); await assertFails(setDoc(t('admin1', 'i2'), { nama: 'x' }));
  await assertFails(getDoc(doc(env.unauthenticatedContext().firestore(), 'tampilanTersimpan', 'krani1', 'item', 'i1')));
  await assertFails(setDoc(t('krani1', 'i3'), { isi: {} }));
  await assertFails(setDoc(t('krani1', 'i6'), { nama: 'x', lain: 'bebas' })); // hanya nama, isi, diubah
  await assertFails(setDoc(t('krani1', 'i4'), { nama: 'x'.repeat(61) }));
  await assertFails(setDoc(t('krani1', 'i5'), { nama: '' }));
  await assertSucceeds(setDoc(doc(db('fwdA'), 'tampilanTersimpan', 'fwdA', 'item', 'c1'), { nama: 'Milik customer' }));
  await assertFails(setDoc(doc(db('nonaktif'), 'tampilanTersimpan', 'nonaktif', 'item', 'z'), { nama: 'x' }));
  await assertSucceeds(deleteDoc(t('krani1')));
});

// ---------- Storage ----------
const bytes = (n) => new Uint8Array(n);
const MB = 1024 * 1024;
test('dokumen: PDF/JPEG/PNG sampai 4 MB oleh staf aktif; di atasnya dan tipe lain ditolak', async () => {
  const d = (u, f, n, tipe) => uploadBytes(ref(st(u), `containers/ct_1/docs/${f}`), bytes(n), { contentType: tipe });
  await assertSucceeds(d('krani1', 'a.pdf', 3 * MB, 'application/pdf'));
  await assertSucceeds(d('admin1', 'b.png', 1000, 'image/png'));
  await assertSucceeds(d('krani1', 'c.jpg', 4 * MB, 'image/jpeg'));
  await assertFails(d('krani1', 'd.pdf', 4 * MB + 1, 'application/pdf'));
  await assertFails(d('krani1', 'e.gif', 1000, 'image/gif'));
  await assertFails(d('krani1', 'f.html', 1000, 'text/html'));
  await assertFails(d('krani1', 'g.xlsx', 1000, 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'));
});
test('dokumen: tidak dapat ditimpa atau dihapus', async () => {
  await assertFails(uploadBytes(ref(st('admin1'), 'containers/ct_1/docs/a.pdf'), bytes(1000), { contentType: 'application/pdf' }));
  await assertFails(deleteObject(ref(st('owner1'), 'containers/ct_1/docs/a.pdf')));
});
test('dokumen dan foto: customer tidak mengunggah; akun nonaktif/menunggu dan tanpa login ditolak', async () => {
  const pdf = { contentType: 'application/pdf' }, jpg = { contentType: 'image/jpeg' };
  await assertFails(uploadBytes(ref(st('fwdA'), 'containers/ct_1/docs/h.pdf'), bytes(10), pdf));
  await assertFails(uploadBytes(ref(st('fwdA'), 'containers/ct_1/photos/h.jpg'), bytes(10), jpg));
  for (const u of ['nonaktif', 'menunggu']) {
    await assertFails(uploadBytes(ref(st(u), 'containers/ct_1/docs/i.pdf'), bytes(10), pdf));
    await assertFails(uploadBytes(ref(st(u), 'containers/ct_1/photos/i.jpg'), bytes(10), jpg));
  }
  await assertFails(uploadBytes(ref(env.unauthenticatedContext().storage(), 'containers/ct_1/docs/j.pdf'), bytes(10), pdf));
});
test('foto: JPEG/WebP kurang dari 1 MB saja; PNG dan >= 1 MB ditolak', async () => {
  const f = (n, tipe, nama) => uploadBytes(ref(st('krani1'), `containers/ct_1/photos/${nama}`), bytes(n), { contentType: tipe });
  await assertSucceeds(f(MB - 1, 'image/jpeg', 'p1.jpg'));
  await assertSucceeds(f(500 * 1024, 'image/webp', 'p2.webp'));
  await assertFails(f(MB, 'image/jpeg', 'p3.jpg'));
  await assertFails(f(1000, 'image/png', 'p4.png'));
  await assertFails(f(1000, 'application/pdf', 'p5.pdf'));
});
test('baca berkas: staf, dan customer pemilik saja (aktif); customer lain dan nonaktif ditolak', async () => {
  for (const p of ['docs/a.pdf', 'photos/p1.jpg']) {
    for (const u of ['krani1', 'admin1', 'owner1', 'fwdA']) await assertSucceeds(getBytes(ref(st(u), `containers/ct_1/${p}`)));
    for (const u of ['fwdB', 'custNonaktif', 'nonaktif', 'menunggu']) await assertFails(getBytes(ref(st(u), `containers/ct_1/${p}`)));
    await assertFails(getBytes(ref(env.unauthenticatedContext().storage(), `containers/ct_1/${p}`)));
  }
});
test('path di luar containers/{id}/photos|docs ditutup', async () => {
  await assertFails(uploadBytes(ref(st('owner1'), 'containers/ct_1/lain/x.pdf'), bytes(10), { contentType: 'application/pdf' }));
  await assertFails(uploadBytes(ref(st('owner1'), 'bebas/x.pdf'), bytes(10), { contentType: 'application/pdf' }));
});
