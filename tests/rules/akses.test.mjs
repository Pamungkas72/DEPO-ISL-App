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
test('pemilik: melihat semua, tidak menulis, tidak membaca PIC', async () => {
  await env.withSecurityRulesDisabled(async (ctx) => {
    await setDoc(doc(ctx.firestore(), 'users', 'pemilik1'), { role: 'pemilik', entitasId: null, aktif: true });
    await setDoc(doc(ctx.firestore(), 'customers', 'FWD_A', 'pic', 'p1'), { nama: 'x' });
  });
  const d = db('pemilik1');
  await assertSucceeds(getDoc(doc(d, 'containers', 'ct_1')));
  await assertSucceeds(getDoc(doc(d, 'estimasiTagihan', 'et_1')));
  await assertSucceeds(getDoc(doc(d, 'customers', 'FWD_A', 'kontrak', 'k1')));
  await assertFails(getDoc(doc(d, 'customers', 'FWD_A', 'pic', 'p1')));
  await assertFails(updateDoc(doc(d, 'containers', 'ct_1'), { damages: [] }));
  await assertFails(setDoc(doc(d, 'containers', 'ct_baru9'), { fisik: { stempel: { oleh: 'pemilik1', waktu: serverTimestamp() } } }));
  await assertFails(setDoc(doc(d, 'estimasiTagihan', 'xx'), { penanggungId: 'FWD_A' }));
});
