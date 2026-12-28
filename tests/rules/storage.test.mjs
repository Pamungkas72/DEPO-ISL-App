import { test, before, after } from 'node:test';
import { readFileSync } from 'node:fs';
import { initializeTestEnvironment, assertFails, assertSucceeds } from '@firebase/rules-unit-testing';
import { doc, setDoc } from 'firebase/firestore';
import { ref, uploadBytes, getBytes } from 'firebase/storage';

let env;
const jpg = (n) => new Uint8Array(n);
before(async () => {
  env = await initializeTestEnvironment({
    projectId: 'demo-depo-isl',
    firestore: { rules: readFileSync('firestore.rules', 'utf8'), host: '127.0.0.1', port: 8080 },
    storage: { rules: readFileSync('storage.rules', 'utf8'), host: '127.0.0.1', port: 9199 },
  });
  await env.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore();
    await setDoc(doc(db, 'users', 'krani1'), { role: 'krani', aktif: true });
    await setDoc(doc(db, 'users', 'pemilik1'), { role: 'owner', aktif: true });
    await setDoc(doc(db, 'users', 'fwdA'), { role: 'customer', entitasId: 'FWD_A', aktif: true });
    await setDoc(doc(db, 'users', 'fwdB'), { role: 'customer', entitasId: 'FWD_B', aktif: true });
    await setDoc(doc(db, 'containers', 'ct_1'), { viewerIds: ['IMP_1', 'FWD_A'] });
  });
});
after(async () => { await env.cleanup(); });
const st = (uid) => env.authenticatedContext(uid, { auth_time: Math.floor(Date.now() / 1000) }).storage();
const meta = { contentType: 'image/jpeg' };

test('krani mengunggah foto < 1 MB JPEG', async () => {
  await assertSucceeds(uploadBytes(ref(st('krani1'), 'containers/ct_1/photos/foto-uji-a.jpg'), jpg(900 * 1024), meta));
});
test('foto >= 1 MB ditolak', async () => {
  await assertFails(uploadBytes(ref(st('krani1'), 'containers/ct_1/photos/foto-uji-b.jpg'), jpg(1024 * 1024 + 1), meta));
});
test('tipe selain JPEG/WebP ditolak', async () => {
  await assertFails(uploadBytes(ref(st('krani1'), 'containers/ct_1/photos/foto-uji-c.png'), jpg(1000), { contentType: 'image/png' }));
});
test('customer tidak mengunggah dan tidak membaca, sekalipun ada di viewerIds', async () => {
  await assertFails(uploadBytes(ref(st('fwdA'), 'containers/ct_1/photos/foto-uji-d.jpg'), jpg(1000), meta));
  await assertFails(getBytes(ref(st('fwdA'), 'containers/ct_1/photos/foto-uji-a.jpg')));
  await assertFails(getBytes(ref(st('fwdB'), 'containers/ct_1/photos/foto-uji-a.jpg')));
});
test('foto tidak dapat ditimpa', async () => {
  await assertFails(uploadBytes(ref(st('krani1'), 'containers/ct_1/photos/foto-uji-a.jpg'), jpg(1000), meta));
});
test('owner membaca foto; semua orang tidak dapat menghapus foto', async () => {
  await assertSucceeds(getBytes(ref(st('pemilik1'), 'containers/ct_1/photos/foto-uji-a.jpg')));
  const { deleteObject } = await import('firebase/storage');
  await assertFails(deleteObject(ref(st('pemilik1'), 'containers/ct_1/photos/foto-uji-a.jpg')));
});
test('sesi lebih dari 24 jam ditolak di Storage dan Firestore; sesi 23 jam masih boleh', async () => {
  const umur = (jam) => env.authenticatedContext('pemilik1', { auth_time: Math.floor(Date.now() / 1000) - jam * 3600 });
  await assertSucceeds(getBytes(ref(umur(23).storage(), 'containers/ct_1/photos/foto-uji-a.jpg')));
  await assertFails(getBytes(ref(umur(25).storage(), 'containers/ct_1/photos/foto-uji-a.jpg')));
  const { doc, getDoc } = await import('firebase/firestore');
  await assertSucceeds(getDoc(doc(umur(23).firestore(), 'users', 'pemilik1')));
  await assertFails(getDoc(doc(umur(25).firestore(), 'users', 'pemilik1')));
});
