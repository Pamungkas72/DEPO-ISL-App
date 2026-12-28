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
const db = (uid) => env.authenticatedContext(uid, { auth_time: Math.floor(Date.now() / 1000) }).firestore();

// Diubah 22 Des 2026 (keputusan pemilik): tidak ada login customer. Akses dari luar hanya lewat tautan berbagi (fungsi server).
test('akun berperan customer yang masih aktif tidak membaca apa pun', async () => {
  for (const u of ['fwdA', 'fwdB', 'imp1']) {
    for (const d of [['containers', 'ct_1'], ['containers', 'ct_2'], ['estimasiTagihan', 'et_1'], ['customers', 'FWD_A'], ['users', u]]) await assertFails(getDoc(doc(db(u), ...d)));
    await assertFails(getDocs(query(collection(db(u), 'containers'), where('viewerIds', 'array-contains', 'FWD_A'))));
    await assertFails(getDocs(collection(db(u), 'containers')));
    await assertFails(setDoc(doc(db(u), 'estimasiTagihan', 'et_1', 'tanggapan', 't'), { oleh: u }));
  }
});
test('krani tidak membaca estimasi tagihan', async () => {
  await assertFails(getDoc(doc(db('krani1'), 'estimasiTagihan', 'et_1')));
});
test('admin dan head membaca estimasi; akun customer tidak menulis estimasi', async () => {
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
test('tingkat: owner dan admin_pusat melihat semua; tidak ada peran yang menulis master dari klien', async () => {
  await env.withSecurityRulesDisabled(async (ctx) => {
    const d = ctx.firestore();
    await setDoc(doc(d, 'users', 'owner1'), { role: 'owner', entitasId: null, aktif: true });
    await setDoc(doc(d, 'users', 'app1'), { role: 'admin_pusat', entitasId: null, aktif: true });
    await setDoc(doc(d, 'customers', 'FWD_A', 'pic', 'p1'), { nama: 'x' });
  });
  for (const u of ['owner1', 'app1', 'head1', 'admin1']) await assertSucceeds(getDoc(doc(db(u), 'estimasiTagihan', 'et_1')));
  await assertSucceeds(getDoc(doc(db('owner1'), 'customers', 'FWD_A', 'pic', 'p1')));
  await assertFails(getDoc(doc(db('krani1'), 'customers', 'FWD_A', 'pic', 'p1')));
  // Diubah 28 Des 2026 (penguatan keamanan): klien tidak menulis apa pun; tulis hanya lewat fungsi server.
  for (const u of ['owner1', 'app1', 'head1', 'admin1']) {
    for (const p of [['customers', 'FWD_A', 'kontrak', 'k2'], ['customers', 'FWD_A', 'pic', 'p2'], ['customers', 'baru'], ['sopir', 's1'], ['truckingVendors', 'v1'], ['kendaraan', 'k1'], ['users', u]]) await assertFails(setDoc(doc(db(u), ...p), { nama: 'x', role: 'owner', aktif: true }));
  }
  await assertSucceeds(getDoc(doc(db('admin1'), 'sopir', 's1')));
  await assertFails(getDoc(doc(db('krani1'), 'sopir', 's1')));
});
test('klien tidak pernah menghapus: bahkan owner (hapus hanya lewat fungsi setelah disetujui)', async () => {
  const { deleteDoc } = await import('firebase/firestore');
  await assertFails(deleteDoc(doc(db('owner1'), 'containers', 'ct_1')));
  await assertFails(deleteDoc(doc(db('owner1'), 'customers', 'FWD_A')));
});
test('ajuan hapus: tidak ada peran yang membuat atau memutuskan dari klien', async () => {
  await env.withSecurityRulesDisabled(async (ctx) => {
    for (const u of ['krani1', 'admin1', 'head1']) await setDoc(doc(ctx.firestore(), 'ajuanHapus', 'a_' + u), { target: 'customers/FWD_A', pengaju: u, status: 'menunggu' });
  });
  for (const u of ['krani1', 'admin1', 'head1', 'app1', 'owner1', 'fwdA']) {
    await assertFails(setDoc(doc(db(u), 'ajuanHapus', 'b_' + u), { target: 'customers/FWD_A', jenis: 'customer', alasan: 'Salah input nomor kontainer', pengaju: u, status: 'menunggu', waktu: serverTimestamp() }));
    await assertFails(updateDoc(doc(db(u), 'ajuanHapus', 'a_krani1'), { status: 'disetujui', diputuskanOleh: u }));
  }
});
test('ajuan hapus: krani hanya membaca ajuannya sendiri; head ke atas membaca semua', async () => {
  await assertSucceeds(getDoc(doc(db('krani1'), 'ajuanHapus', 'a_krani1')));
  await assertFails(getDoc(doc(db('krani1'), 'ajuanHapus', 'a_admin1')));
  await assertSucceeds(getDoc(doc(db('head1'), 'ajuanHapus', 'a_admin1')));
  await assertSucceeds(getDoc(doc(db('owner1'), 'ajuanHapus', 'a_admin1')));
});
test('lonceng: hanya pemilik akun membaca; tulis hanya server', async () => {
  await env.withSecurityRulesDisabled(async (ctx) => { await setDoc(doc(ctx.firestore(), 'notifikasi', 'owner1', 'pesan', 'n1'), { teks: 'x', dibaca: false }); });
  await assertSucceeds(getDoc(doc(db('owner1'), 'notifikasi', 'owner1', 'pesan', 'n1')));
  await assertFails(getDoc(doc(db('app1'), 'notifikasi', 'owner1', 'pesan', 'n1')));
  await assertFails(updateDoc(doc(db('owner1'), 'notifikasi', 'owner1', 'pesan', 'n1'), { dibaca: true }));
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
