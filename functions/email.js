// Lapisan pengirim email yang bisa diganti. Penyedia produksi BELUM dipilih (rancangan §12 #38): tambahkan satu adaptor di PENYEDIA,
// simpan kuncinya lewat Secret Manager, lalu setel EMAIL_PENYEDIA. Pesan: { kepada, subjek, teks, lampiran?: [{ nama, tipe, isi: Uint8Array }] }
import { db, sekarang } from "./umum.js";

const emulator = () => process.env.FUNCTIONS_EMULATOR === "true";
const PENYEDIA = {
  // Tiruan (hanya emulator): menyimpan pesan di koleksi emailTiruan agar bisa diperiksa uji. Alamat berawalan "gagal" meniru kegagalan kirim.
  tiruan: async ({ kepada, subjek, teks, lampiran = [] }) => {
    if (kepada.startsWith("gagal")) throw new Error("kirim gagal (tiruan)");
    await db.collection("emailTiruan").add({ kepada, subjek, teks, lampiran: lampiran.map((l) => ({ nama: l.nama, tipe: l.tipe, isi: Buffer.from(l.isi).toString("base64") })), waktu: sekarang() });
  },
};
const pilihan = () => process.env.EMAIL_PENYEDIA || (emulator() ? "tiruan" : "");
// Tiruan tidak pernah dipakai di produksi: kode verifikasi akan tersimpan sebagai teks di database.
export const emailSiap = () => Object.hasOwn(PENYEDIA, pilihan()) && (pilihan() !== "tiruan" || emulator());
export async function kirimEmail(pesan) {
  if (!emailSiap()) throw new Error("penyedia email belum dipilih");
  // Nama customer ikut ke subjek: baris baru tidak boleh menyisipkan header.
  const satuBaris = (s) => String(s).replace(/[\u0000-\u001f\u007f]+/g, " ");
  await PENYEDIA[pilihan()]({ ...pesan, kepada: satuBaris(pesan.kepada), subjek: satuBaris(pesan.subjek) });
}
