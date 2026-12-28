// Fungsi server DEPO ISL: serah-terima login dari portal, halaman Kontainer (kontainer.js), dan tautan berbagi customer (tautan.js).
import { onCall, HttpsError } from "firebase-functions/v2/https";
import { Timestamp } from "firebase-admin/firestore";
import { getAuth } from "firebase-admin/auth";
import { sha256, buatKode, KODE_TTL_MS, kodeBentukSah, baruMasukPassword } from "./logika.js";
import { db, opsi, ipKlien, batasi, aktif } from "./umum.js";

export * from "./kontainer.js";
export * from "./tautan.js";

export const buatKodeMasuk = onCall(opsi, async (req) => {
  if (!req.auth) throw new HttpsError("unauthenticated", "perlu masuk");
  if (!baruMasukPassword(req.auth.token)) throw new HttpsError("unauthenticated", "masuk ulang");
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

// Permintaan akun customer dimatikan (tidak ada login customer, 22 Des 2026). Fungsi dipertahankan agar versi lama yang sudah ter-deploy tertimpa.
export const mintaAkun = onCall(opsi, async () => { throw new HttpsError("failed-precondition", "pendaftaran akun customer ditutup"); });
