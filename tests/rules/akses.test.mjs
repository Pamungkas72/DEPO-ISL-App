import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { initializeTestEnvironment, assertFails, assertSucceeds } from '@firebase/rules-unit-testing';
import { doc, getDoc, setDoc, updateDoc, deleteDoc, serverTimestamp, collection, getDocs, query, where } from 'firebase/firestore';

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
test('krani membuat catatan dengan stempel server; tidak boleh menulis viewerIds/penanggungId', async () => {
  const ok = { fisik: { stempel: { oleh: 'krani1', waktu: serverTimestamp() } } };
  await assertSucceeds(setDoc(doc(db('krani1'), 'containers', 'ct_baru'), ok));
  await assertFails(setDoc(doc(db('krani1'), 'containers', 'ct_baru2'), { ...ok, viewerIds: ['FWD_A'] }));
  await assertFails(setDoc(doc(db('krani1'), 'containers', 'ct_baru3'), { ...ok, penanggungId: 'FWD_A' }));
  await assertFails(setDoc(doc(db('krani1'), 'containers', 'ct_baru4'), { fisik: { stempel: { oleh: 'admin1', waktu: serverTimestamp() } } }));
});
test('krani tidak mengubah viewerIds/penanggung kontainer yang ada', async () => {
  await assertFails(updateDoc(doc(db('krani1'), 'containers', 'ct_1'), { viewerIds: ['FWD_B'] }));
  await assertFails(updateDoc(doc(db('krani1'), 'containers', 'ct_1'), { penanggungId: 'FWD_B' }));
});
test('akun nonaktif dan tanpa login ditolak', async () => {
  await assertFails(getDoc(doc(db('nonaktif'), 'containers', 'ct_1')));
  await assertFails(getDoc(doc(env.unauthenticatedContext().firestore(), 'containers', 'ct_1')));
});
test('kontainer tidak dapat dihapus siapa pun', async () => {
  const { deleteDoc } = await import('firebase/firestore');
  await assertFails(deleteDoc(doc(db('head1'), 'containers', 'ct_1')));
});
test('krani boleh mengubah field fisik/damages; terkunci hanya Head', async () => {
  await assertSucceeds(updateDoc(doc(db('krani1'), 'containers', 'ct_1'), { damages: [] }));
  await env.withSecurityRulesDisabled(async (ctx) => { await updateDoc(doc(ctx.firestore(), 'containers', 'ct_1'), { dikunci: true }); });
  await assertFails(updateDoc(doc(db('krani1'), 'containers', 'ct_1'), { damages: [1] }));
  await assertSucceeds(updateDoc(doc(db('head1'), 'containers', 'ct_1'), { damages: [1] }));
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
  const aju = (uid) => ({ target: 'containers/ct_1', jenis: 'kontainer', alasan: 'Salah input nomor kontainer', pengaju: uid, status: 'menunggu', waktu: serverTimestamp() });
  for (const u of ['krani1', 'admin1', 'head1', 'app1']) await assertSucceeds(setDoc(doc(db(u), 'ajuanHapus', 'a_' + u), aju(u)));
  await assertFails(setDoc(doc(db('fwdA'), 'ajuanHapus', 'a_c'), aju('fwdA')));
  await assertFails(setDoc(doc(db('krani1'), 'ajuanHapus', 'a_x'), { ...aju('krani1'), status: 'disetujui' }));
  await assertFails(setDoc(doc(db('krani1'), 'ajuanHapus', 'a_y'), { ...aju('admin1') }));
  await assertFails(setDoc(doc(db('krani1'), 'ajuanHapus', 'a_z'), { ...aju('krani1'), alasan: 'salah' }));
});
test('ajuan hapus: hanya owner memutuskan; admin_pusat dan head tidak', async () => {
  const ref = (u) => doc(db(u), 'ajuanHapus', 'a_krani1');
  await assertFails(updateDoc(ref('app1'), { status: 'disetujui', diputuskanOleh: 'app1', diputuskanPada: serverTimestamp() }));
  await assertFails(updateDoc(ref('head1'), { status: 'disetujui', diputuskanOleh: 'head1', diputuskanPada: serverTimestamp() }));
  await assertFails(updateDoc(ref('owner1'), { status: 'disetujui', diputuskanOleh: 'app1', diputuskanPada: serverTimestamp() }));
  await assertFails(updateDoc(ref('owner1'), { status: 'disetujui', diputuskanOleh: 'owner1', alasan: 'ubah', diputuskanPada: serverTimestamp() }));
  await assertSucceeds(updateDoc(ref('owner1'), { status: 'disetujui', diputuskanOleh: 'owner1', diputuskanPada: serverTimestamp() }));
  await assertFails(updateDoc(ref('owner1'), { status: 'ditolak', diputuskanOleh: 'owner1', diputuskanPada: serverTimestamp() }));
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

test('jadwal shift: staf membaca; hanya Kepala Depo/Owner menulis; customer dan nonaktif ditolak', async () => {
  await env.withSecurityRulesDisabled(async (ctx) => {
    const d = ctx.firestore();
    await setDoc(doc(d, 'users', 'owner1'), { role: 'owner', entitasId: null, aktif: true });
    await setDoc(doc(d, 'jadwalShift', '2026-12-21'), { shifts: { krani1: 1 }, diubahOleh: 'head1', diubahPada: new Date() });
  });
  const tulis = (uid, id = '2026-12-22', extra = {}) => setDoc(doc(db(uid), 'jadwalShift', id), { shifts: { krani1: 2 }, diubahOleh: uid, diubahPada: serverTimestamp(), ...extra });
  await assertSucceeds(getDoc(doc(db('krani1'), 'jadwalShift', '2026-12-21')));
  await assertSucceeds(tulis('head1')); await assertSucceeds(tulis('owner1', '2026-12-23'));
  for (const uid of ['krani1', 'admin1', 'nonaktif']) await assertFails(tulis(uid));
  await assertFails(getDoc(doc(db('fwdA'), 'jadwalShift', '2026-12-21')));
  await assertFails(tulis('fwdA'));
  await assertFails(tulis('head1', 'bukan-tanggal'));            // id harus tanggal
  await assertFails(tulis('head1', '2026-12-24', { diubahOleh: 'krani1' })); // stempel milik penulis
  await assertFails(tulis('head1', '2026-12-24', { sisip: 1 }));  // field asing
  await assertFails(deleteDoc(doc(db('head1'), 'jadwalShift', '2026-12-21')));
});
test('status kirim jadwal ke ISL HUB tertutup untuk semua klien', async () => {
  for (const uid of ['owner1', 'head1', 'krani1']) { await assertFails(getDoc(doc(db(uid), 'jadwalHub', 'status'))); await assertFails(setDoc(doc(db(uid), 'jadwalHub', 'status'), { terkirim: true })); }
});
