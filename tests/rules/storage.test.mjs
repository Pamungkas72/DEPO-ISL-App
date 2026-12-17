import { test, before, after } from 'node:test';
import { readFileSync } from 'node:fs';
import { initializeTestEnvironment, assertFails, assertSucceeds } from '@firebase/rules-unit-testing';
import { doc, setDoc } from 'firebase/firestore';
import { ref, uploadBytes, getBytes, deleteObject } from 'firebase/storage';

let env;
const jpg = (n) => new Uint8Array(n);
const U = (n) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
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
    await setDoc(doc(db, 'users', 'admin1'), { role: 'admin', aktif: true });
    await setDoc(doc(db, 'users', 'nonaktif1'), { role: 'admin', aktif: false });
    await setDoc(doc(db, 'users', 'fwdA'), { role: 'customer', entitasId: 'FWD_A', aktif: true });
    await setDoc(doc(db, 'users', 'fwdB'), { role: 'customer', entitasId: 'FWD_B', aktif: true });
    await setDoc(doc(db, 'containers', 'ct_1'), { viewerIds: ['IMP_1', 'FWD_A'] });
    // berkas yang sudah lolos verifikasi server (metadata hanya bisa diisi lewat jalur admin/server)
    const s = ctx.storage();
    await uploadBytes(ref(s, `containers/ct_1/photos/${U(1)}.jpg`), jpg(900 * 1024), { contentType: 'image/jpeg', customMetadata: { terverifikasi: 'ya' } });
    await uploadBytes(ref(s, `containers/ct_1/photos/${U(2)}.jpg`), jpg(1000), { contentType: 'image/jpeg' }); // belum diverifikasi
    await uploadBytes(ref(s, `containers/ct_1/docs/${U(3)}.pdf`), jpg(1000), { contentType: 'application/pdf', customMetadata: { terverifikasi: 'ya' } });
  });
});
after(async () => { await env.cleanup(); });
const st = (uid) => env.authenticatedContext(uid).storage();
const jpeg = { contentType: 'image/jpeg' };
const pdf = { contentType: 'application/pdf' };
const xlsx = { contentType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' };
const oleh = (uid, meta) => ({ ...meta, customMetadata: { oleh: uid, ...(meta.customMetadata ?? {}) } });
const foto = (uid, nama, data = jpg(900 * 1024), meta = jpeg) => uploadBytes(ref(st(uid), `containers/ct_1/photos/${nama}`), data, oleh(uid, meta));
const dok = (uid, nama, meta, data = jpg(5000)) => uploadBytes(ref(st(uid), `containers/ct_1/docs/${nama}`), data, oleh(uid, meta));

test('krani mengunggah foto JPEG < 1 MB dengan nama uuid.jpg', async () => {
  await assertSucceeds(foto('krani1', `${U(10)}.jpg`));
});
test('foto >= 1 MB atau kosong ditolak', async () => {
  await assertFails(foto('krani1', `${U(12)}.jpg`, jpg(1024 * 1024 + 1)));
  await assertFails(foto('krani1', `${U(13)}.jpg`, jpg(0)));
});
test('foto: selain image/jpeg ditolak (PNG, WebP, HTML, SVG, biner, PDF)', async () => {
  for (const [i, ct] of ['image/png', 'image/webp', 'text/html', 'image/svg+xml', 'application/octet-stream', 'application/pdf'].entries())
    await assertFails(foto('krani1', `${U(20 + i)}.jpg`, jpg(1000), { contentType: ct }));
});
test('foto: nama dan ekstensi harus uuid.jpg (tanpa .html, .php, ganda ekstensi, nama bebas)', async () => {
  for (const n of ['a.jpg', `${U(30)}.html`, `${U(31)}.php`, `${U(32)}.jpg.html`, `${U(33)}.svg`, `${U(34)}.pdf`, `..%2Fx.jpg`])
    await assertFails(foto('krani1', n));
});
test("metadata 'oleh' wajib dan harus uid pengunggah (tidak bisa mengatasnamakan orang lain)", async () => {
  const mentah = (uid, nama, meta) => uploadBytes(ref(st(uid), `containers/ct_1/photos/${nama}`), jpg(1000), meta);
  await assertFails(mentah('krani1', `${U(14)}.jpg`, jpeg)); // tanpa oleh
  await assertFails(mentah('krani1', `${U(15)}.jpg`, { ...jpeg, customMetadata: { oleh: 'admin1' } })); // uid orang lain
  await assertSucceeds(mentah('krani1', `${U(16)}.jpg`, { ...jpeg, customMetadata: { oleh: 'krani1' } }));
});
test('klien tidak bisa memalsukan metadata terverifikasi atau sha256', async () => {
  await assertFails(foto('krani1', `${U(40)}.jpg`, jpg(1000), { ...jpeg, customMetadata: { oleh: 'krani1', terverifikasi: 'ya' } }));
  await assertFails(foto('krani1', `${U(41)}.jpg`, jpg(1000), { ...jpeg, customMetadata: { oleh: 'x', sha256: 'abc' } }));
});
test('berkas belum diverifikasi tidak bisa dibaca siapa pun, termasuk pengunggah dan owner', async () => {
  for (const u of ['krani1', 'pemilik1', 'admin1', 'fwdA']) await assertFails(getBytes(ref(st(u), `containers/ct_1/photos/${U(2)}.jpg`)));
});
test('foto terverifikasi: staf dan customer berhak (viewerIds) membaca; customer lain tidak', async () => {
  await assertSucceeds(getBytes(ref(st('krani1'), `containers/ct_1/photos/${U(1)}.jpg`)));
  await assertSucceeds(getBytes(ref(st('pemilik1'), `containers/ct_1/photos/${U(1)}.jpg`)));
  await assertSucceeds(getBytes(ref(st('fwdA'), `containers/ct_1/photos/${U(1)}.jpg`)));
  await assertFails(getBytes(ref(st('fwdB'), `containers/ct_1/photos/${U(1)}.jpg`)));
});
test('customer dan akun nonaktif tidak mengunggah', async () => {
  await assertFails(foto('fwdA', `${U(50)}.jpg`));
  await assertFails(foto('nonaktif1', `${U(51)}.jpg`));
  await assertFails(uploadBytes(ref(env.unauthenticatedContext().storage(), `containers/ct_1/photos/${U(52)}.jpg`), jpg(1000), jpeg));
});
test('foto tidak dapat ditimpa atau dihapus', async () => {
  await assertFails(foto('krani1', `${U(1)}.jpg`));
  await assertFails(deleteObject(ref(st('pemilik1'), `containers/ct_1/photos/${U(1)}.jpg`)));
});

test('krani TIDAK boleh mengunggah dokumen (hanya gambar)', async () => {
  await assertFails(dok('krani1', `${U(60)}.pdf`, pdf));
  await assertFails(dok('krani1', `${U(61)}.xlsx`, xlsx));
  await assertFails(dok('krani1', `${U(62)}.csv`, { contentType: 'text/csv' }));
});
test('admin depo mengunggah PDF, XLSX, CSV (cocok ekstensi dan tipe, < 4 MB)', async () => {
  await assertSucceeds(dok('admin1', `${U(63)}.pdf`, pdf));
  await assertSucceeds(dok('admin1', `${U(64)}.xlsx`, xlsx));
  await assertSucceeds(dok('admin1', `${U(65)}.csv`, { contentType: 'text/csv' }));
  await assertSucceeds(dok('pemilik1', `${U(66)}.pdf`, pdf));
});
test('dokumen: tipe tak cocok, ekstensi berbahaya, makro, dan > 4 MB ditolak', async () => {
  await assertFails(dok('admin1', `${U(70)}.pdf`, xlsx));
  await assertFails(dok('admin1', `${U(71)}.xlsx`, pdf));
  await assertFails(dok('admin1', `${U(72)}.xlsm`, { contentType: 'application/vnd.ms-excel.sheet.macroEnabled.12' }));
  await assertFails(dok('admin1', `${U(73)}.xls`, { contentType: 'application/vnd.ms-excel' }));
  await assertFails(dok('admin1', `${U(74)}.html`, { contentType: 'text/html' }));
  await assertFails(dok('admin1', `${U(75)}.exe`, { contentType: 'application/x-msdownload' }));
  await assertFails(dok('admin1', 'laporan.pdf', pdf));
  await assertFails(dok('admin1', `${U(76)}.pdf`, pdf, jpg(4 * 1024 * 1024 + 1)));
  await assertFails(dok('admin1', `${U(77)}.pdf`, { ...pdf, customMetadata: { terverifikasi: 'ya' } }));
});
test('dokumen: admin nonaktif dan customer tidak bisa; hanya terverifikasi yang terbaca oleh admin ke atas', async () => {
  await assertFails(dok('nonaktif1', `${U(80)}.pdf`, pdf));
  await assertFails(dok('fwdA', `${U(81)}.pdf`, pdf));
  await assertSucceeds(getBytes(ref(st('admin1'), `containers/ct_1/docs/${U(3)}.pdf`)));
  await assertFails(getBytes(ref(st('krani1'), `containers/ct_1/docs/${U(3)}.pdf`)));
  await assertFails(getBytes(ref(st('fwdA'), `containers/ct_1/docs/${U(3)}.pdf`)));
  await assertFails(getBytes(ref(st('admin1'), `containers/ct_1/docs/${U(63)}.pdf`))); // baru diunggah, belum diverifikasi
});
test('jalur lain di bucket tertutup', async () => {
  await assertFails(uploadBytes(ref(st('pemilik1'), `lain/${U(90)}.jpg`), jpg(1000), jpeg));
  await assertFails(uploadBytes(ref(st('admin1'), `containers/ct_1/${U(91)}.jpg`), jpg(1000), jpeg));
});
