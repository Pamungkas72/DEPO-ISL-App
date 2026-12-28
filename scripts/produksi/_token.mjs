// Mencabut token unduh permanen pada berkas kontainer. Aman diulang; yang dikembalikan hanya angka.
export async function cabutSemua(bucket, terapkan) {
  const hasil = { diperiksa: 0, bertoken: 0, dicabut: 0, gagal: 0 };
  let query = { prefix: 'containers/', autoPaginate: false, maxResults: 500 };
  while (query) {
    const [berkas, lanjut] = await bucket.getFiles(query);
    for (const f of berkas) {
      hasil.diperiksa++;
      if (!f.metadata?.metadata?.firebaseStorageDownloadTokens) continue;
      hasil.bertoken++;
      if (!terapkan) continue;
      try { await f.setMetadata({ metadata: { firebaseStorageDownloadTokens: null } }); hasil.dicabut++; } catch { hasil.gagal++; }
    }
    query = lanjut;
  }
  return hasil;
}
