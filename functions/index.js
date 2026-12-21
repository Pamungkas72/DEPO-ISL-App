// Fungsi server DEPO ISL: serah-terima login dari portal dan permintaan akun customer.
import { onCall, HttpsError } from "firebase-functions/v2/https";
import { setGlobalOptions } from "firebase-functions/v2";
import { initializeApp } from "firebase-admin/app";
import { getFirestore, FieldValue, Timestamp } from "firebase-admin/firestore";
import { getAuth } from "firebase-admin/auth";
import { onDocumentWritten } from "firebase-functions/v2/firestore";
import { onSchedule } from "firebase-functions/v2/scheduler";
import { GoogleAuth } from "google-auth-library";
import { kirimJadwal } from "./jadwal-hub.js";
import { sha256, buatKode, KODE_TTL_MS, kodeBentukSah, validasiPermintaan } from "./logika.js";

initializeApp();
setGlobalOptions({ region: "asia-southeast2", maxInstances: 10 });
const db = getFirestore();

// Alamat yang boleh memanggil fungsi dari peramban: aplikasi depo dan portal ISL HUB (functions/konfigurasi.js).
import { ASAL_PORTAL, DEPO_ID, ALAMAT_JADWAL_HUB } from "./konfigurasi.js";
const LOKAL = process.env.FUNCTIONS_EMULATOR === "true" ? ["http://localhost:5000", "http://127.0.0.1:5000"] : [];
const asal = () => ["https://depo-isl-1.web.app", "https://depo-isl-1.firebaseapp.com", ...LOKAL, ...ASAL_PORTAL];
// Alamat klien: elemen paling kanan X-Forwarded-For (ditambahkan Google Front End); elemen kiri bisa dipalsukan klien.
const ipKlien = (req) => { const x = String(req.rawRequest.headers["x-forwarded-for"] || "").split(",").map((v) => v.trim()).filter(Boolean); return x.length ? x[x.length - 1] : (req.rawRequest.ip || "?"); };
const opsi = { cors: asal() };

// Batas laju sederhana: maksimal `maks` panggilan per `jendelaMs` untuk satu kunci.
async function batasi(kunci, maks, jendelaMs) {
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
const aktif = async (uid) => { const s = await db.doc(`users/${uid}`).get(); return s.exists && s.data().aktif === true; };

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

// ---- Jadwal shift -> ISL HUB (satu arah; ISL HUB tidak punya penyusun jadwal depo) ----
const hariIniWib = () => new Date(Date.now() + 7 * 3600_000).toISOString().slice(0, 10);
async function kirimOidc(badan) {
  const klien = await new GoogleAuth().getIdTokenClient(ALAMAT_JADWAL_HUB); // audience = alamat fungsi; akun layanan fungsi ini
  const r = await klien.request({ url: ALAMAT_JADWAL_HUB, method: "POST", data: badan, timeout: 20_000, validateStatus: () => true });
  if (!r.data || r.data.ok !== true) { const e = new Error("jadwal ditolak"); e.kode = r.data && r.data.kode; e.rinci = r.data && r.data.rinci; throw e; }
  return r.data.data;
}
// Emulator tidak punya OIDC: kirim hanya bila alamat tiruan diberikan lewat JADWAL_HUB_TIRUAN.
const kirimJadwalKeHub = () => process.env.FUNCTIONS_EMULATOR === "true" && !process.env.JADWAL_HUB_TIRUAN
  ? Promise.resolve({ dikirim: 0 })
  : kirimJadwal({ db, kirim: kirimOidc, depoId: DEPO_ID, dari: hariIniWib(), tulisLog: (m, k) => console.warn(m, k || "") });
export const jadwalBerubah = onDocumentWritten("jadwalShift/{tanggal}", async () => { await kirimJadwalKeHub(); });
export const jadwalUlang = onSchedule("every 15 minutes", async () => { // coba lagi kiriman yang belum terkirim
  const s = (await db.doc("jadwalHub/status").get()).data();
  if (s && s.terkirim === false) await kirimJadwalKeHub();
});
