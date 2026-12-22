// Bagian bersama semua fungsi: inisialisasi Admin SDK, CORS, alamat klien, batas laju.
// Harus dievaluasi lebih dulu daripada modul fungsi (setGlobalOptions berlaku untuk fungsi yang didefinisikan sesudahnya).
import { HttpsError, onCall } from "firebase-functions/v2/https";
import { getStorage } from "firebase-admin/storage";
import { setGlobalOptions } from "firebase-functions/v2";
import { initializeApp } from "firebase-admin/app";
import { getFirestore, FieldValue, Timestamp } from "firebase-admin/firestore";
import { sha256 } from "./logika.js";
import { GalatInput, RANK } from "./logika-kontainer.js";
import { ASAL_PORTAL } from "./konfigurasi.js";

initializeApp();
// Kuota CPU Cloud Run dihitung dari semua instans yang sedang hidup di satu wilayah: 27 fungsi x 1 CPU melampauinya (deploy gagal, panggilan dijawab 503).
// Setengah CPU: satu instans untuk tiap fungsi (37) muat bersamaan (18,5 CPU) dengan sisa untuk yang ramai; CPU di bawah 1 mewajibkan satu permintaan per instans.
setGlobalOptions({ region: "asia-southeast2", cpu: 0.5, concurrency: 1, maxInstances: 5 });
export const db = getFirestore();
export { FieldValue, Timestamp };

// Alamat yang boleh memanggil fungsi dari peramban: aplikasi depo dan portal ISL HUB (functions/konfigurasi.js).
const LOKAL = process.env.FUNCTIONS_EMULATOR === "true" ? ["http://localhost:5000", "http://127.0.0.1:5000"] : [];
const asal = () => ["https://depo-isl-1.web.app", "https://depo-isl-1.firebaseapp.com", ...LOKAL, ...ASAL_PORTAL];
// Alamat klien: elemen paling kanan X-Forwarded-For (ditambahkan Google Front End); elemen kiri bisa dipalsukan klien.
export const ipKlien = (req) => { const x = String(req.rawRequest.headers["x-forwarded-for"] || "").split(",").map((v) => v.trim()).filter(Boolean); return x.length ? x[x.length - 1] : (req.rawRequest.ip || "?"); };
export const opsi = { cors: asal() };

// Batas laju sederhana: maksimal `maks` panggilan per `jendelaMs` untuk satu kunci.
export async function batasi(kunci, maks, jendelaMs) {
  const ref = db.collection("batasLaju").doc(sha256(kunci));
  await db.runTransaction(async (tx) => {
    const s = await tx.get(ref), now = Date.now();
    const d = s.exists ? s.data() : null;
    if (d && now - d.mulai < jendelaMs) {
      if (d.n >= maks) throw new HttpsError("resource-exhausted", "terlalu banyak");
      tx.update(ref, { n: d.n + 1 });
    } else tx.set(ref, { n: 1, mulai: now, hapusPada: Timestamp.fromMillis(now + jendelaMs * 2) });
  });
}
// Customer tidak punya login (keputusan pemilik 22 Des 2026): akun berperan customer dianggap tidak aktif.
export const aktif = async (uid) => { const s = await db.doc(`users/${uid}`).get(); return s.exists && s.data().aktif === true && s.data().role !== "customer"; };

export const sekarang = () => FieldValue.serverTimestamp();
export const galat = (e) => (e instanceof GalatInput ? new HttpsError("invalid-argument", e.message) : e);
export const tidakAda = () => new HttpsError("not-found", "tidak ditemukan");
export function bucket() {
  const proj = process.env.GCLOUD_PROJECT || "demo-depo-isl";
  try { return getStorage().bucket(); } catch { return getStorage().bucket(`${proj}.appspot.com`); }
}
// Pegawai: sesi, akun aktif, peran minimal, batas laju per akun per fungsi.
async function pegawai(req, min, kunci, maks) {
  if (!req.auth) throw new HttpsError("unauthenticated", "perlu masuk");
  const uid = req.auth.uid, s = await db.doc(`users/${uid}`).get(), u = s.exists ? s.data() : null;
  if (!u || u.aktif !== true || (RANK[u.role] || 0) < RANK[min]) throw new HttpsError("permission-denied", "tidak diizinkan");
  await batasi(`k:${kunci}:${uid}`, maks, 60_000);
  return { uid, peran: u.role, nama: String(u.nama || "").slice(0, 80) };
}
export const fn = (min, kunci, maks, isi) => onCall(opsi, async (req) => {
  const p = await pegawai(req, min, kunci, maks);
  try { return await isi(req.data || {}, p); } catch (e) { throw galat(e); }
});
