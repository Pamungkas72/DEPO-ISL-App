// Pengirim jadwal: membaca jadwalShift/{tanggal}, menyusun entri, memberi versi naik, dan mengirim ke ISL HUB (satu arah).
import { susunEntri, pecahBagian, hashIsi, badan } from "./jadwal.js";

export async function kirimJadwal({ db, kirim, depoId, dari, tulisLog = () => {} }) {
  const snap = await db.collection("jadwalShift").where("__name__", ">=", dari).get();
  const docs = snap.docs.map((d) => ({ id: d.id, shifts: d.data().shifts }));
  const bagian = pecahBagian(susunEntri(docs), docs.map((d) => d.id));
  if (!bagian.length) return { dikirim: 0 };
  const hash = hashIsi(depoId, bagian), ref = db.doc("jadwalHub/status");
  // Isi sama dengan kiriman terakhir: pakai versi yang sama (idempoten); isi berubah: versi naik sebanyak jumlah bagian.
  const { awal, selesai } = await db.runTransaction(async (tx) => {
    const s = (await tx.get(ref)).data() || { versi: 0 };
    if (s.hash === hash) return { awal: s.versiAwal, selesai: s.terkirim === true };
    const awal = (s.versi || 0) + 1;
    tx.set(ref, { versi: awal + bagian.length - 1, versiAwal: awal, hash, terkirim: false, bagian: bagian.length });
    return { awal, selesai: false };
  });
  if (selesai) return { dikirim: 0, sama: true };
  for (let i = 0; i < bagian.length; i++) {
    try { await kirim(badan(depoId, awal + i, bagian[i])); }
    catch (e) {
      const stored = e && e.kode === "VERSI_LAMA" && e.rinci && Number.isInteger(e.rinci.versi) ? e.rinci.versi : null;
      if (stored !== null) await ref.set({ versi: Math.max(stored, awal + bagian.length - 1), hash: null, terkirim: false }, { merge: true }); // versi berikutnya melewati yang tersimpan di ISL HUB
      tulisLog("jadwal gagal", e && e.kode);
      throw e;
    }
  }
  await ref.set({ terkirim: true, terkirimPada: Date.now() }, { merge: true });
  return { dikirim: bagian.length, versiAwal: awal };
}
