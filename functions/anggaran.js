// Pelindung biaya fungsi tautan publik: saklar darurat harian dan ringkasan daftar. Kesepakatan: docs/kesepakatan/pelindung-biaya-tautan.md.
import { HttpsError } from "firebase-functions/v2/https";
import { gzipSync, gunzipSync } from "node:zlib";
import { db, sekarang, FieldValue } from "./umum.js";
import { wib } from "./logika-kontainer.js";
import { AMBANG_HARIAN, RINGKASAN_MENIT } from "./konfigurasi.js";

// ---------- saklar darurat ----------
// Ambang diubah tanpa deploy: field `ambang` di dokumen ini. Hitungan per hari WIB di subkoleksi `harian`.
const atur = () => db.doc("sistem/tautanPublik");
const harian = (tgl) => db.doc(`sistem/tautanPublik/harian/${tgl}`);
// Keadaan dibaca ulang paling sering sekali per 30 detik per instans (di emulator selalu, agar bisa diuji).
const SEGAR_MS = process.env.FUNCTIONS_EMULATOR === "true" ? 0 : 30_000;
let simpan = null;
const jeda = () => new HttpsError("unavailable", "halaman tautan dihentikan sementara", { alasan: "saklar" });

export async function keadaanSaklar() {
  const tgl = wib().tgl;
  const [a, h] = await db.getAll(atur(), harian(tgl));
  const amb = a.exists ? a.data().ambang : null, d = h.exists ? h.data() : {};
  return { tgl, n: d.n || 0, mati: d.mati === true, ambang: Number.isInteger(amb) && amb > 0 ? amb : AMBANG_HARIAN };
}
const tulisHarian = (tgl, isi) => harian(tgl).set(isi, { merge: true }).catch((e) => console.error("saklar", e.message));
const muat = async () => { simpan = { ...(await keadaanSaklar()), baca: Date.now() }; };
// Tolak bila saklar mati. Tidak menghitung apa pun: panggilan yang ditolak tidak boleh menulis atau menambah hitungan.
export async function cekSaklar() {
  if (!simpan || simpan.tgl !== wib().tgl || Date.now() - simpan.baca >= SEGAR_MS) await muat();
  if (!simpan.mati && simpan.n >= simpan.ambang) {
    await muat(); // Head mungkin baru membukanya lewat instans lain: baca ulang sebelum mematikan.
    if (!simpan.mati && simpan.n >= simpan.ambang) {
      simpan.mati = true;
      console.error(`SAKLAR tautan publik mati: ${simpan.n} satuan, ambang ${simpan.ambang}`);
      await tulisHarian(simpan.tgl, { mati: true, matiAt: sekarang() });
    }
  }
  if (simpan.mati) throw jeda();
}
// Satu satuan kira-kira 5 pembacaan: tiap panggilan 1, ditambah menurut banyaknya dokumen yang dibaca.
export async function pakai(satuan) {
  if (satuan <= 0) return;
  if (!simpan) await muat();
  simpan.n += satuan;
  await tulisHarian(simpan.tgl, { n: FieldValue.increment(satuan) });
}
export const satuanBaca = (dokumen) => Math.ceil(dokumen / 5);
// Dibuka Head: hitungan hari ini diulang dari nol, jadi saklar mati lagi bila ambang terlampaui sekali lagi.
export async function bukaSaklar(p) {
  await harian(wib().tgl).set({ n: 0, mati: false, dibukaOleh: p.uid, dibukaOlehNama: p.nama, dibukaAt: sekarang() }, { merge: true });
  simpan = null;
}

// ---------- ringkasan daftar kontainer per tautan ----------
const SEGAR_RINGKASAN_MS = RINGKASAN_MENIT * 60_000, KLAIM_MS = 60_000, MAKS_BYTE = 1_000_000;
const buka = (x) => JSON.parse(gunzipSync(x.isi).toString("utf8"));
// Satu pembacaan bila ringkasan masih segar. `susun` (mahal) hanya dijalankan bila basi atau awal jendela berubah.
export async function ringkasan(t, awal, susun) {
  const ref = db.doc(`tautan/${t.kunci}/ringkasan/daftar`);
  const segar = (x) => x && x.isi && x.awal === awal && Date.now() - x.dibuat < SEGAR_RINGKASAN_MS;
  const s = await ref.get();
  if (segar(s.data())) return buka(s.data());
  // Pembukaan serentak: cukup satu yang menyusun ulang, yang lain memakai ringkasan lama.
  const lama = await db.runTransaction(async (tx) => {
    const x = (await tx.get(ref)).data();
    if (segar(x) || (x && x.isi && x.awal === awal && Date.now() - (x.klaim || 0) < KLAIM_MS)) return x;
    tx.set(ref, { klaim: Date.now() }, { merge: true });
    return null;
  });
  if (lama) return buka(lama);
  const hasil = await susun(), isi = gzipSync(JSON.stringify(hasil));
  if (isi.length < MAKS_BYTE) await ref.set({ awal, dibuat: Date.now(), isi, hapusPada: t.hapusPada });
  return hasil;
}
