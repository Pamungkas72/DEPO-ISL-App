// Mengisi master kode kerusakan (damageCodes). Idempoten: ID dokumen = kode.
import { db, terapkan, log, audit } from './_umum.mjs';

const KODE = [
  ['B', 'Bent', 'Bengkok'], ['M', 'Missing', 'Hilang'], ['Br', 'Broken', 'Pecah'],
  ['S', 'Scraped', 'Tergores'], ['H', 'Hole', 'Berlobang'], ['T', 'Torn', 'Robek'],
  ['C', 'Cut', 'Terpotong'], ['L', 'Leaking', 'Bocor'], ['D', 'Dented', 'Penyok'],
  ['F', 'Flat', 'Ringsek'], ['O', 'Bruised', 'Menggelembung'],
];

let dibuat = 0, sama = 0;
for (const [kode, en, id] of KODE) {
  const ref = db.collection('damageCodes').doc(kode);
  const ada = (await ref.get()).exists;
  if (ada) { sama++; continue; }
  if (terapkan) await ref.set({ kode, nama: { en, id } });
  dibuat++;
}
log(`damageCodes: ${dibuat} dibuat, ${sama} sudah ada`);
await audit('seed-master', { dibuat, sama });
