// Berkas satu kontainer untuk halaman tautan customer: daftar (rincian), tautan unduh bertoken (5 menit), dan gambar pratinjau yang ditarik jadi blob lokal.
// Foto dan dokumen tidak pernah publik: semua lewat tautan bertanda tangan dari server; blob hanya hidup di halaman ini.
import { S, hook } from "./lihat-keadaan.js";
import { bacaRincian, tautanBanyak, tautanUnduh } from "./lihat-api.js";
import { urlAman } from "./lihat-logika.js";
import { picuUnduh } from "./lihat-dom.js";

const LOKAL = ["localhost", "127.0.0.1"].includes(location.hostname);
const KONKUREN = 4;

export function rincianDari(id) {
  let r = S.rin.get(id);
  if (!r) { r = { status: "memuat", foto: [], dokumen: [], url: new Map(), blob: new Map(), tarik: new Map() }; S.rin.set(id, r); muatRincian(id, r); }
  return r;
}
async function muatRincian(id, r) {
  try {
    const [rin, url] = await Promise.all([bacaRincian(S.token, id), tautanBanyak(S.token, [id]).catch(() => new Map())]);
    r.foto = rin.foto; r.dokumen = rin.dokumen; r.url = url; r.status = "siap";
  } catch (e) { r.status = "gagal"; r.galat = e; }
  hook.gambarOverlay();
}
// URL unduh segar untuk satu berkas (dipakai tombol Unduh): selalu minta baru agar tidak kedaluwarsa.
export const urlSegar = (id, path) => tautanUnduh(S.token, id, path);
export async function urlBerkas(id, path) {
  const r = rincianDari(id), x = r.url.get(path);
  return x ? x.url : urlSegar(id, path);
}
// Gambar pratinjau: true bila blob siap, false bila gagal (mis. CORS bucket belum diatur); null selagi memuat.
export function gambarSiap(id, path) {
  const r = S.rin.get(id);
  return r && r.blob.has(path) ? r.blob.get(path) : null;
}
export function tarikGambar(id, path) {
  const r = rincianDari(id);
  if (r.status !== "siap" || r.blob.has(path) || r.tarik.has(path)) return;
  r.tarik.set(path, (async () => {
    try {
      const u = await urlBerkas(id, path);
      if (!urlAman(u, LOKAL)) throw new Error("tolak");
      const res = await fetch(u, { credentials: "omit", referrerPolicy: "no-referrer" });
      if (!res.ok) throw new Error("http");
      r.blob.set(path, URL.createObjectURL(await res.blob()));
    } catch (e) { r.blob.set(path, false); }
    hook.gambarGambar(id, path);
  })());
}
export function lepasBlob(id) {
  const r = S.rin.get(id);
  if (!r) return;
  for (const u of r.blob.values()) if (u) URL.revokeObjectURL(u);
  r.blob.clear(); r.tarik.clear();
}
export async function unduhSatu(id, path) {
  picuUnduh(await urlSegar(id, path));
}
// Tarik banyak berkas jadi bytes dengan konkurensi terbatas; satu gagal = seluruhnya gagal (agar ZIP tidak diam-diam bolong).
export async function tarikBytes(daftar, { maksByte = 300 * 1048576, progres } = {}) {
  const hasil = new Array(daftar.length); let i = 0, selesai = 0, total = 0;
  async function kerja() {
    for (;;) {
      const j = i++; if (j >= daftar.length) return;
      const res = await fetch(daftar[j].url, { credentials: "omit", referrerPolicy: "no-referrer" });
      if (!res.ok) throw new Error("http");
      const b = new Uint8Array(await res.arrayBuffer());
      total += b.length; if (total > maksByte) throw Object.assign(new Error("terlalu_besar"), { kode: "terlalu_besar" });
      hasil[j] = b; selesai++; if (progres) progres(selesai, daftar.length);
    }
  }
  await Promise.all(Array.from({ length: Math.min(KONKUREN, daftar.length) }, kerja));
  return hasil;
}
