import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { initializeTestEnvironment, assertFails, assertSucceeds } from '@firebase/rules-unit-testing';
import { doc, getDoc, setDoc, updateDoc, serverTimestamp, collection, getDocs, query, where } from 'firebase/firestore';

let env;
before(async () => {
  env = await initializeTestEnvironment({
    projectId: 'demo-depo-isl',
    firestore: { rules: readFileSync('firestore.rules', 'utf8'), host: '127.0.0.1', port: 8080 },
  });
  await env.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore();
    const u = (id, role, entitasId = null, aktif = true) => setDoc(doc(db, 'users', id), { role, entitasId, aktif });
    await u('krani1', 'krani'); await u('admin1', 'admin'); await u('head1', 'head');
    await u('fwdA', 'customer', 'FWD_A'); await u('fwdB', 'customer', 'FWD_B'); await u('imp1', 'customer', 'IMP_1');
    await u('nonaktif', 'krani', null, false);
    // kontainer: pemilik IMP_1, dibawa FWD_A, penanggung FWD_A
    await setDoc(doc(db, 'containers', 'ct_1'), { pemilikId: 'IMP_1', pembawaId: 'FWD_A', penanggungId: 'FWD_A', viewerIds: ['IMP_1', 'FWD_A'], fisik: {} });
    await setDoc(doc(db, 'containers', 'ct_2'), { pemilikId: 'IMP_1', pembawaId: 'FWD_B', penanggungId: 'FWD_B', viewerIds: ['IMP_1', 'FWD_B'], fisik: {} });
    await setDoc(doc(db, 'estimasiTagihan', 'et_1'), { containerId: 'ct_1', penanggungId: 'FWD_A', pemilikId: 'IMP_1', total: 1 });
    await setDoc(doc(db, 'customers', 'FWD_A', 'kontrak', 'k1'), { top: 30 });
  });
});
after(async () => { await env.cleanup(); });
const db = (uid) => env.authenticatedContext(uid).firestore();

test('importir pemilik membaca kontainer miliknya (semua pembawa)', async () => {
  await assertSucceeds(getDoc(doc(db('imp1'), 'containers', 'ct_1')));
  await assertSucceeds(getDoc(doc(db('imp1'), 'containers', 'ct_2')));
});
test('importir TIDAK membaca estimasi tagihan yang ditanggung forwarder', async () => {
  await assertFails(getDoc(doc(db('imp1'), 'estimasiTagihan', 'et_1')));
});
test('forwarder penanggung membaca estimasi miliknya', async () => {
  await assertSucceeds(getDoc(doc(db('fwdA'), 'estimasiTagihan', 'et_1')));
});
test('forwarder B tidak melihat kontainer yang dibawa forwarder A', async () => {
  await assertFails(getDoc(doc(db('fwdB'), 'containers', 'ct_1')));
  await assertSucceeds(getDoc(doc(db('fwdB'), 'containers', 'ct_2')));
});
test('forwarder B tidak membaca estimasi forwarder A', async () => {
  await assertFails(getDoc(doc(db('fwdB'), 'estimasiTagihan', 'et_1')));
});
test('kueri daftar kontainer customer hanya lewat viewerIds', async () => {
  const q = query(collection(db('fwdA'), 'containers'), where('viewerIds', 'array-contains', 'FWD_A'));
  await assertSucceeds(getDocs(q));
  await assertFails(getDocs(collection(db('fwdA'), 'containers')));
});
test('krani tidak membaca estimasi tagihan', async () => {
  await assertFails(getDoc(doc(db('krani1'), 'estimasiTagihan', 'et_1')));
});
test('admin dan head membaca estimasi; customer tidak menulis estimasi', async () => {
  await assertSucceeds(getDoc(doc(db('admin1'), 'estimasiTagihan', 'et_1')));
  await assertFails(setDoc(doc(db('fwdA'), 'estimasiTagihan', 'x'), { penanggungId: 'FWD_A' }));
});
test('kontrak (tarif/TOP) tidak terbaca forwarder, importir, atau krani', async () => {
  for (const u of ['fwdA', 'imp1', 'krani1']) await assertFails(getDoc(doc(db(u), 'customers', 'FWD_A', 'kontrak', 'k1')));
  await assertSucceeds(getDoc(doc(db('admin1'), 'customers', 'FWD_A', 'kontrak', 'k1')));
});
// Diubah 22 Des 2026: kontainer kini hanya ditulis Cloud Function (kontrak model-data-kontainer §5); uji lama yang mengizinkan krani menulis dari klien diganti.
test('krani dan admin tidak dapat membuat kontainer dari klien (hanya fungsi)', async () => {
  const ok = { fisik: { stempel: { oleh: 'krani1', waktu: serverTimestamp() } } };
  await assertFails(setDoc(doc(db('krani1'), 'containers', 'ct_baru'), ok));
  await assertFails(setDoc(doc(db('admin1'), 'containers', 'ct_baru'), { nomor: 'ABCU1000031', status: 'in' }));
  await assertFails(setDoc(doc(db('krani1'), 'containers', 'ct_baru2'), { ...ok, viewerIds: ['FWD_A'] }));
});
test('tidak ada peran yang mengubah viewerIds/penanggungId/status kontainer dari klien', async () => {
  for (const u of ['krani1', 'admin1', 'head1']) {
    await assertFails(updateDoc(doc(db(u), 'containers', 'ct_1'), { viewerIds: ['FWD_B'] }));
    await assertFails(updateDoc(doc(db(u), 'containers', 'ct_1'), { penanggungId: 'FWD_B' }));
    await assertFails(updateDoc(doc(db(u), 'containers', 'ct_1'), { status: 'out' }));
  }
});
test('akun nonaktif dan tanpa login ditolak', async () => {
  await assertFails(getDoc(doc(db('nonaktif'), 'containers', 'ct_1')));
  await assertFails(getDoc(doc(env.unauthenticatedContext().firestore(), 'containers', 'ct_1')));
});
test('kontainer tidak dapat dihapus siapa pun', async () => {
  const { deleteDoc } = await import('firebase/firestore');
  await assertFails(deleteDoc(doc(db('head1'), 'containers', 'ct_1')));
});
test('kontainer terkunci/damages pun tidak dapat ditulis klien, termasuk Head', async () => {
  await assertFails(updateDoc(doc(db('krani1'), 'containers', 'ct_1'), { damages: [] }));
  await assertFails(updateDoc(doc(db('head1'), 'containers', 'ct_1'), { damages: [1] }));
});
test('tingkat: owner dan admin_pusat melihat semua; kontrak hanya ditulis admin_pusat/owner', async () => {
  await env.withSecurityRulesDisabled(async (ctx) => {
    const d = ctx.firestore();
    await setDoc(doc(d, 'users', 'owner1'), { role: 'owner', entitasId: null, aktif: true });
    await setDoc(doc(d, 'users', 'app1'), { role: 'admin_pusat', entitasId: null, aktif: true });
    await setDoc(doc(d, 'customers', 'FWD_A', 'pic', 'p1'), { nama: 'x' });
  });
  for (const u of ['owner1', 'app1', 'head1', 'admin1']) await assertSucceeds(getDoc(doc(db(u), 'estimasiTagihan', 'et_1')));
  await assertSucceeds(getDoc(doc(db('owner1'), 'customers', 'FWD_A', 'pic', 'p1')));
  await assertFails(getDoc(doc(db('krani1'), 'customers', 'FWD_A', 'pic', 'p1')));
  await assertSucceeds(setDoc(doc(db('app1'), 'customers', 'FWD_A', 'kontrak', 'k2'), { top: 14 }));
  await assertSucceeds(setDoc(doc(db('owner1'), 'customers', 'FWD_A', 'kontrak', 'k3'), { top: 14 }));
  await assertFails(setDoc(doc(db('head1'), 'customers', 'FWD_A', 'kontrak', 'k4'), { top: 14 }));
  await assertFails(setDoc(doc(db('admin1'), 'customers', 'FWD_A', 'kontrak', 'k5'), { top: 14 }));
});
test('klien tidak pernah menghapus: bahkan owner (hapus hanya lewat fungsi setelah disetujui)', async () => {
  const { deleteDoc } = await import('firebase/firestore');
  await assertFails(deleteDoc(doc(db('owner1'), 'containers', 'ct_1')));
  await assertFails(deleteDoc(doc(db('owner1'), 'customers', 'FWD_A')));
});
test('ajuan hapus: semua staf boleh mengajukan, customer tidak', async () => {
  const aju = (uid) => ({ target: 'customers/FWD_A', jenis: 'customer', alasan: 'Salah input nomor kontainer', pengaju: uid, status: 'menunggu', waktu: serverTimestamp() });
  for (const u of ['krani1', 'admin1', 'head1', 'app1']) await assertSucceeds(setDoc(doc(db(u), 'ajuanHapus', 'a_' + u), aju(u)));
  await assertFails(setDoc(doc(db('fwdA'), 'ajuanHapus', 'a_c'), aju('fwdA')));
  await assertFails(setDoc(doc(db('krani1'), 'ajuanHapus', 'a_x'), { ...aju('krani1'), status: 'disetujui' }));
  await assertFails(setDoc(doc(db('krani1'), 'ajuanHapus', 'a_y'), { ...aju('admin1') }));
  await assertFails(setDoc(doc(db('krani1'), 'ajuanHapus', 'a_z'), { ...aju('krani1'), alasan: 'salah' }));
});
test('ajuan hapus kontainer tidak lewat koleksi ini (lewat fungsi kontainerAjuHapus)', async () => {
  await assertFails(setDoc(doc(db('admin1'), 'ajuanHapus', 'a_ct'), { target: 'containers/ct_1', jenis: 'kontainer', alasan: 'Salah input nomor kontainer', pengaju: 'admin1', status: 'menunggu', waktu: serverTimestamp() }));
});
// Diubah 22 Des 2026 (keputusan pemilik): Kepala Depo ke atas memutuskan ajuan hapus, bukan hanya owner.
test('ajuan hapus: head, admin_pusat, owner memutuskan; admin dan krani tidak', async () => {
  const ref = (u) => doc(db(u), 'ajuanHapus', 'a_krani1');
  const putus = (u, status = 'disetujui', oleh = u) => updateDoc(ref(u), { status, diputuskanOleh: oleh, diputuskanPada: serverTimestamp() });
  await assertFails(putus('admin1')); await assertFails(putus('krani1'));
  await assertFails(putus('head1', 'disetujui', 'owner1'));
  await assertFails(updateDoc(ref('head1'), { status: 'disetujui', diputuskanOleh: 'head1', alasan: 'ubah', diputuskanPada: serverTimestamp() }));
  await assertSucceeds(putus('head1'));
  await assertFails(putus('owner1', 'ditolak'));
  await env.withSecurityRulesDisabled(async (ctx) => { await updateDoc(doc(ctx.firestore(), 'ajuanHapus', 'a_admin1'), { status: 'menunggu' }); });
  await assertSucceeds(updateDoc(doc(db('app1'), 'ajuanHapus', 'a_admin1'), { status: 'ditolak', diputuskanOleh: 'app1', diputuskanPada: serverTimestamp() }));
  await assertSucceeds(updateDoc(doc(db('owner1'), 'ajuanHapus', 'a_head1'), { status: 'disetujui', diputuskanOleh: 'owner1', diputuskanPada: serverTimestamp() }));
});
test('ajuan hapus: krani hanya membaca ajuannya sendiri; head ke atas membaca semua', async () => {
  await assertSucceeds(getDoc(doc(db('krani1'), 'ajuanHapus', 'a_krani1')));
  await assertFails(getDoc(doc(db('krani1'), 'ajuanHapus', 'a_admin1')));
  await assertSucceeds(getDoc(doc(db('head1'), 'ajuanHapus', 'a_admin1')));
  await assertSucceeds(getDoc(doc(db('owner1'), 'ajuanHapus', 'a_admin1')));
});
test('lonceng: hanya pemilik akun membaca dan menandai dibaca', async () => {
  await env.withSecurityRulesDisabled(async (ctx) => { await setDoc(doc(ctx.firestore(), 'notifikasi', 'owner1', 'pesan', 'n1'), { teks: 'x', dibaca: false }); });
  await assertSucceeds(getDoc(doc(db('owner1'), 'notifikasi', 'owner1', 'pesan', 'n1')));
  await assertFails(getDoc(doc(db('app1'), 'notifikasi', 'owner1', 'pesan', 'n1')));
  await assertSucceeds(updateDoc(doc(db('owner1'), 'notifikasi', 'owner1', 'pesan', 'n1'), { dibaca: true }));
  await assertFails(updateDoc(doc(db('owner1'), 'notifikasi', 'owner1', 'pesan', 'n1'), { teks: 'ubah' }));
});
test('permintaan akun: hanya head ke atas membaca; tidak ada yang menulis dari klien; kodeMasuk tertutup', async () => {
  await env.withSecurityRulesDisabled(async (ctx) => { await setDoc(doc(ctx.firestore(), 'permintaanAkun', 'p1'), { status: 'menunggu', nama: 'Contoh' }); });
  for (const u of ['head1', 'app1', 'owner1']) await assertSucceeds(getDoc(doc(db(u), 'permintaanAkun', 'p1')));
  for (const u of ['admin1', 'krani1', 'fwdA']) await assertFails(getDoc(doc(db(u), 'permintaanAkun', 'p1')));
  await assertFails(setDoc(doc(db('owner1'), 'permintaanAkun', 'p2'), { status: 'disetujui' }));
  await assertFails(setDoc(doc(env.unauthenticatedContext().firestore(), 'permintaanAkun', 'p3'), { status: 'menunggu' }));
  await assertFails(getDoc(doc(db('owner1'), 'kodeMasuk', 'x')));
  await assertFails(setDoc(doc(db('owner1'), 'kodeMasuk', 'x'), { uid: 'owner1' }));
});
test('akun nonaktif tidak membaca profilnya sendiri (login menolak)', async () => {
  await assertFails(getDoc(doc(db('nonaktif'), 'users', 'nonaktif')));
  await assertSucceeds(getDoc(doc(db('krani1'), 'users', 'krani1')));
});
