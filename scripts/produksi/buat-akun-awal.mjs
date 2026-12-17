// Membuat akun staf awal (Auth + users/{uid}). Daftar akun dibaca dari secret AKUN_AWAL
// (JSON: [{ "email", "nama", "role" }]) supaya email tidak masuk repo atau input workflow.
// Kata sandi acak dibuang; pengguna memakai "Atur ulang kata sandi" (konsol Firebase > Authentication).
import { randomBytes } from 'node:crypto';
import { auth, db, terapkan, log, audit } from './_umum.mjs';

const PERAN = ['owner', 'admin_pusat', 'head', 'admin', 'krani'];
const akun = JSON.parse(process.env.AKUN_AWAL || '[]');
if (!akun.length) { console.error('Secret AKUN_AWAL kosong.'); process.exit(1); }

let dibuat = 0, sama = 0;
for (const a of akun) {
  if (!PERAN.includes(a.role)) { console.error(`Peran tidak dikenal: ${a.role}`); process.exit(1); }
  let user;
  try { user = await auth.getUserByEmail(a.email); sama++; }
  catch (e) {
    if (e.code !== 'auth/user-not-found') throw e;
    if (terapkan) user = await auth.createUser({ email: a.email, password: randomBytes(24).toString('base64url'), displayName: a.nama });
    dibuat++;
  }
  if (terapkan && user) {
    await db.collection('users').doc(user.uid).set(
      { role: a.role, nama: a.nama, aktif: true, entitasId: null, bahasa: 'id' }, { merge: true });
  }
}
log(`akun: ${dibuat} dibuat, ${sama} sudah ada (peran: ${akun.map(a => a.role).join(', ')})`);
await audit('buat-akun-awal', { dibuat, sama });
