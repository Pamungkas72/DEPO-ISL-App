// Pemanggil fungsi server untuk tautan customer: tanpa login (tidak memakai Auth). Bentuk respons dipetakan di lihat-logika.js.
import { httpsCallable } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-functions.js";
import { mulai } from "./firebase.js";
import { petaRespons, petaRincian, urlAman } from "./lihat-logika.js";

const LOKAL = ["localhost", "127.0.0.1"].includes(location.hostname);
async function panggil(nama, isi) {
  const { fungsi } = await mulai();
  return (await httpsCallable(fungsi, nama)(isi)).data;
}

export const bacaTautan = async (token) => petaRespons(await panggil("tautanBaca", { token }));
// Daftar foto dan dokumen satu kontainer (tautanBaca dengan id).
export const bacaRincian = async (token, id) => petaRincian(await panggil("tautanBaca", { token, id }));
export const kirimKomentar = async (token, id, v) => {
  const r = await panggil("tautanKomentar", { token, id, nama: v.nama, kontak: v.kontak, teks: v.teks });
  if (r && r.ok === false) throw new Error("tolak");
};
// Satu berkas per panggilan (path dari rincian); tautan unduh berlaku 5 menit.
export async function tautanUnduh(token, id, path) {
  const r = await panggil("tautanFoto", { token, id, path });
  if (!r || r.ok === false || !urlAman(r.url, LOKAL)) throw new Error("tolak");
  return r.url;
}
