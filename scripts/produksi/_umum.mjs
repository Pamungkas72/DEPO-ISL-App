// Dasar skrip produksi: mode uji (default) vs --terapkan, log tanpa data, jejak audit.
import { initializeApp, applicationDefault } from 'firebase-admin/app';
import { getFirestore, FieldValue } from 'firebase-admin/firestore';
import { getAuth } from 'firebase-admin/auth';

export const terapkan = process.argv.includes('--terapkan');
export const PROJECT_ID = process.env.GCLOUD_PROJECT || 'depo-isl-1';

initializeApp({ credential: applicationDefault(), projectId: PROJECT_ID });
export const db = getFirestore();
export const auth = getAuth();

// Log hanya jumlah dan status: log Actions di repo publik terlihat semua orang.
export const log = (...a) => console.log(terapkan ? '[TERAPKAN]' : '[UJI]', ...a);

export async function audit(skrip, ringkasan) {
  if (!terapkan) return;
  await db.collection('auditProduksi').add({
    skrip,
    ringkasan, // hanya angka/status
    pemicu: process.env.GITHUB_ACTOR || 'lokal',
    eksekusi: process.env.GITHUB_SERVER_URL && process.env.GITHUB_RUN_ID
      ? `${process.env.GITHUB_SERVER_URL}/${process.env.GITHUB_REPOSITORY}/actions/runs/${process.env.GITHUB_RUN_ID}` : null,
    waktu: FieldValue.serverTimestamp(),
  });
}
