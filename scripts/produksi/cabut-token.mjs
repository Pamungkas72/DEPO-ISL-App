// Sekali jalan: tautan unduh lama ke foto dan dokumen berhenti berlaku. Aplikasi tidak memakainya (baca lewat akun atau URL 5 menit).
import { getStorage } from 'firebase-admin/storage';
import { terapkan, log, audit } from './_umum.mjs';
import { cabutSemua } from './_token.mjs';

const hasil = await cabutSemua(getStorage().bucket('depo-isl-1.firebasestorage.app'), terapkan);
log(`berkas diperiksa ${hasil.diperiksa}, bertoken ${hasil.bertoken}, dicabut ${hasil.dicabut}, gagal ${hasil.gagal}`);
await audit('cabut-token', hasil);
if (hasil.gagal) process.exitCode = 1;
