// Memverifikasi isi setiap berkas yang baru masuk ke Storage. Berkas yang belum diverifikasi tidak bisa dibaca
// siapa pun (Storage Rules mensyaratkan metadata terverifikasi='ya', yang hanya bisa diisi fungsi ini).
import { createHash } from 'node:crypto';
import { onObjectFinalized } from 'firebase-functions/v2/storage';
import { logger } from 'firebase-functions';
import { initializeApp } from 'firebase-admin/app';
import { getStorage } from 'firebase-admin/storage';
import { getFirestore, FieldValue } from 'firebase-admin/firestore';
import sharp from 'sharp';
import { POLA_PATH, PEMERIKSA, TIPE, MAKS_PIKSEL } from './sanitasi.js';

initializeApp();

// Samakan region dengan lokasi bucket Storage (tugas pemilik).
export const verifikasiBerkas = onObjectFinalized({ region: 'asia-southeast2', memory: '1GiB', timeoutSeconds: 120 }, async (event) => {
  const { name, bucket: namaBucket, metadata = {}, size } = event.data;
  const berkas = getStorage().bucket(namaBucket).file(name);
  if (metadata.terverifikasi === 'ya') return; // hasil tulis ulang kita sendiri

  const tolakDanHapus = async (alasan, containerId = null) => {
    await berkas.delete({ ignoreNotFound: true });
    logger.warn('unggahan ditolak', { path: name, alasan });
    if (containerId) await getFirestore().collection('containers').doc(containerId).collection('uploadDitolak')
      .add({ path: name, alasan, ukuran: Number(size) || null, oleh: metadata.oleh ?? null, waktu: FieldValue.serverTimestamp() });
  };

  const m = POLA_PATH.exec(name);
  if (!m) return; // jalur lain (migrasi legacy, konsol, dokumen server) bukan urusan fungsi ini; klien tak bisa menulis ke sana (Rules)
  const [, containerId, , ext] = m;
  const jenis = ext ?? 'jpg';

  try {
    const [isi] = await berkas.download();
    const hasil = PEMERIKSA[jenis](isi);
    if (!hasil.ok) return await tolakDanHapus(hasil.alasan.slice(0, 200), containerId);
    if (jenis === 'jpg') { // dekode penuh: memastikan data gambar benar-benar valid
      try { await sharp(hasil.bersih, { limitInputPixels: MAKS_PIKSEL, failOn: 'error' }).stats(); }
      catch { return await tolakDanHapus('gambar tidak dapat didekode', containerId); }
    }
    await simpanBersih(hasil);
  } catch (e) { // galat apa pun (memori, jaringan, berkas aneh): jangan biarkan berkas yatim tak terverifikasi
    logger.error('verifikasi gagal', { path: name, galat: String(e?.message ?? e).slice(0, 200) });
    await tolakDanHapus('galat pemeriksaan', containerId).catch(() => {});
  }

  async function simpanBersih(hasil) {
    await berkas.save(hasil.bersih, {
    resumable: false,
    metadata: {
      contentType: TIPE[jenis],
      cacheControl: 'private, max-age=0, no-transform',
      contentDisposition: jenis === 'jpg' ? 'inline' : 'attachment', // dokumen hanya diunduh, tidak dirender
      metadata: { oleh: metadata.oleh ?? '', terverifikasi: 'ya', sha256: createHash('sha256').update(hasil.bersih).digest('hex') },
    },
    });
  }
});
