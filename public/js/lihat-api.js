// Pemanggil fungsi server untuk tautan customer: tanpa login (tidak memakai Auth). Bentuk respons dipetakan di lihat-logika.js.
import { httpsCallable } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-functions.js";
import { mulai } from "./firebase.js";
import { petaRespons, petaRincian, petaBerkasBanyak, petaUnduh, bersihKomentar, bersihPermintaan, penandaSah, buatPenanda } from "./lihat-logika.js";

const LOKAL = ["localhost", "127.0.0.1"].includes(location.hostname);
// Tautan hanya untuk 2 perangkat: perangkat ini dikenali dari penanda di peramban. Tanpa penyimpanan (mode privat) penanda hidup selama halaman terbuka.
const KP = "depo-perangkat";
let penanda = "";
function perangkat() {
  try { penanda = penanda || localStorage.getItem(KP) || ""; } catch (e) { /* abaikan */ }
  if (!penandaSah(penanda)) { penanda = buatPenanda(); try { localStorage.setItem(KP, penanda); } catch (e) { /* abaikan */ } }
  return penanda;
}
async function panggil(nama, isi) {
  const { fungsi } = await mulai();
  return (await httpsCallable(fungsi, nama)({ ...isi, perangkat: perangkat() })).data;
}
export const mintaKode = (token, ke) => panggil("tautanKodeMinta", { token, ke });
export const cekKode = (token, kode) => panggil("tautanKodeCek", { token, kode });

export const bacaTautan = async (token) => petaRespons(await panggil("tautanBaca", { token }));
// Daftar foto dan dokumen satu kontainer (tautanBaca dengan id).
export const bacaRincian = async (token, id) => petaRincian(await panggil("tautanBaca", { token, id }));
export const kirimKomentar = async (token, id, v) => {
  const b = bersihKomentar(v), r = await panggil("tautanKomentar", { token, id, nama: b.nama, kontak: b.kontak, teks: b.teks });
  if (r && r.ok === false) throw new Error("tolak");
};
// Permintaan data lebih lama dari 3 bulan; maks satu yang menunggu per tautan (server menolak yang kedua).
export const mintaData = async (token, v) => {
  const r = await panggil("tautanDataMinta", { token, ...bersihPermintaan(v) });
  if (r && r.ok === false) throw new Error("tolak");
};
// Satu berkas per panggilan (path dari rincian): {url, kedaluwarsa}; tautan unduh berlaku 5 menit.
export async function tautanUnduh(token, id, path) {
  return petaUnduh(await panggil("tautanFoto", { token, id, path }), LOKAL);
}
// Banyak kontainer sekaligus (maks 20), khusus ZIP/Unduh semua (kuota per tautan terbatas): {peta path -> {url, nama}, kedaluwarsa, terpotong}.
export async function tautanBanyak(token, ids) {
  return petaBerkasBanyak(await panggil("tautanFotoBanyak", { token, ids }), LOKAL);
}
