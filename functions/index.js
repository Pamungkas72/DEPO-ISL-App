// Fungsi server DEPO ISL: serah-terima login dari portal, permintaan akun customer, dan halaman Kontainer (kontainer.js).
import { onCall, HttpsError } from "firebase-functions/v2/https";
import { FieldValue, Timestamp } from "firebase-admin/firestore";
import { getAuth } from "firebase-admin/auth";
import { sha256, buatKode, KODE_TTL_MS, kodeBentukSah, validasiPermintaan } from "./logika.js";
import { db, opsi, ipKlien, batasi, aktif } from "./umum.js";

export * from "./kontainer.js";

export const buatKodeMasuk = onCall(opsi, async (req) => {
  if (!req.auth) throw new HttpsError("unauthenticated", "perlu masuk");
  const uid = req.auth.uid;
  if (!(await aktif(uid))) throw new HttpsError("permission-denied", "akun tidak aktif");
  await batasi(`buat:${uid}`, 10, 60_000);
  const kode = buatKode(), now = Date.now();
  await db.collection("kodeMasuk").doc(sha256(kode)).set({ uid, kedaluwarsa: now + KODE_TTL_MS, dipakai: false, hapusPada: Timestamp.fromMillis(now + 3600_000) });
  return { kode };
});

export const tukarKodeMasuk = onCall(opsi, async (req) => {
  const kode = req.data && req.data.kode;
  if (!kodeBentukSah(kode)) throw new HttpsError("invalid-argument", "kode tidak berlaku");
  await batasi(`tukar:${ipKlien(req)}`, 30, 60_000);
  const ref = db.collection("kodeMasuk").doc(sha256(kode));
  const uid = await db.runTransaction(async (tx) => {
    const s = await tx.get(ref);
    if (!s.exists) throw new HttpsError("not-found", "kode tidak berlaku");
    const d = s.data();
    if (d.dipakai || Date.now() > d.kedaluwarsa) throw new HttpsError("not-found", "kode tidak berlaku");
    tx.update(ref, { dipakai: true });
    return d.uid;
  });
  if (!(await aktif(uid))) throw new HttpsError("permission-denied", "akun tidak aktif");
  return { token: await getAuth().createCustomToken(uid) };
});

export const mintaAkun = onCall(opsi, async (req) => {
  const v = validasiPermintaan(req.data);
  if (!v) throw new HttpsError("invalid-argument", "isian tidak valid");
  await batasi(`minta:${ipKlien(req)}`, 5, 3600_000);
  await batasi("minta:global", 200, 3600_000); // batas keseluruhan: banjir permintaan dari banyak alamat
  const ref = db.collection("permintaanAkun").doc(sha256(v.email));
  // Permintaan ganda atau yang sudah diputuskan tidak menimpa apa pun dan dijawab sama (tanpa membocorkan status).
  await db.runTransaction(async (tx) => {
    const s = await tx.get(ref);
    if (s.exists && ["menunggu", "disetujui"].includes(s.data().status)) return;
    tx.set(ref, { ...v, status: "menunggu", waktu: FieldValue.serverTimestamp() });
  });
  return { ok: true };
});
