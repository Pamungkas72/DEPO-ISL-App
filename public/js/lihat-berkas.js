// Berkas satu kontainer untuk halaman tautan customer: daftar (rincian), tautan unduh bertoken (5 menit), dan gambar pratinjau yang ditarik jadi blob lokal.
// Foto dan dokumen tidak pernah publik: semua lewat tautan bertanda tangan dari server; blob hanya hidup di halaman ini.
import { S, hook } from "./lihat-keadaan.js";
import { bacaRincian, tautanBanyak, tautanUnduh } from "./lihat-api.js";
import { urlMasihBerlaku, SISA_MINIMAL_URL } from "./lihat-logika.js";
import { picuUnduh } from "./lihat-dom.js";

const KONKUREN = 4;
const KELOMPOK_ZIP = 5; // kontainer per permintaan tautan ZIP: URL dibuat tepat sebelum ditarik, kuota per tautan tetap hemat

export function rincianDari(id) {
  let r = S.rin.get(id);
  if (!r) { r = { status: "memuat", foto: [], dokumen: [], url: new Map(), blob: new Map(), tarik: new Map() }; S.rin.set(id, r); muatRincian(id, r); }
  return r;
}
// Hanya daftar berkas; tautan tiap berkas diminta saat gambarnya ditarik (tautanFotoBanyak khusus ZIP).
async function muatRincian(id, r) {
  try { const rin = await bacaRincian(S.token, id); r.foto = rin.foto; r.dokumen = rin.dokumen; r.status = "siap"; }
  catch (e) { r.status = "gagal"; r.galat = e; }
  hook.gambarOverlay();
}
// URL pratinjau satu berkas: dipakai ulang selama sisa berlaku >= 60 detik, selain itu (atau bila dipaksa) minta yang baru.
export async function urlBerkas(id, path, paksa = false) {
  const r = rincianDari(id), x = r.url.get(path);
  if (!paksa && urlMasihBerlaku(x)) return x.url;
  const baru = await tautanUnduh(S.token, id, path);
  r.url.set(path, baru);
  return baru.url;
}
// Gambar pratinjau: true bila blob siap, false bila gagal (mis. CORS bucket belum diatur); null selagi memuat.
export function gambarSiap(id, path) {
  const r = S.rin.get(id);
  return r && r.blob.has(path) ? r.blob.get(path) : null;
}
// Tarikan pratinjau dibatasi 4 sekaligus agar tidak menghabiskan batas laju tautan.
let aktif = 0; const antre = [];
const giliran = () => new Promise((ok) => { if (aktif < KONKUREN) { aktif++; ok(); } else antre.push(ok); });
const lepasGiliran = () => { const n = antre.shift(); if (n) n(); else aktif--; };
async function ambilBlob(id, path) {
  for (let coba = 0; coba < 2; coba++) { // gagal sekali: ulangi dengan tautan segar
    try {
      const res = await fetch(await urlBerkas(id, path, coba > 0), { credentials: "omit", referrerPolicy: "no-referrer" });
      if (!res.ok) throw new Error("http");
      return URL.createObjectURL(await res.blob());
    } catch (e) { /* coba lagi */ }
  }
  return false;
}
export function tarikGambar(id, path) {
  const r = rincianDari(id);
  if (r.status !== "siap" || r.blob.has(path) || r.tarik.has(path)) return;
  const janji = (async () => {
    await giliran();
    let u; try { u = await ambilBlob(id, path); } finally { lepasGiliran(); }
    if (r.tarik.get(path) !== janji) { if (u) URL.revokeObjectURL(u); return; } // detail sudah ditutup (lepasBlob)
    r.blob.set(path, u);
    hook.gambarGambar(id, path);
    if (!u) hook.gambarOverlay(); // munculkan baris/tombol "Coba lagi"
  })();
  r.tarik.set(path, janji);
}
// Tombol "Coba lagi": hapus catatan gagal (satu path, atau semua) supaya digambar ulang dan ditarik lagi.
export function ulangGambar(id, path) {
  const r = S.rin.get(id);
  if (!r) return;
  for (const [p, v] of [...r.blob]) if (v === false && (!path || p === path)) { r.blob.delete(p); r.tarik.delete(p); }
}
export const adaGambarGagal = (id) => { const r = S.rin.get(id); return !!r && [...r.blob.values()].includes(false); };
export function lepasBlob(id) {
  const r = S.rin.get(id);
  if (!r) return;
  for (const u of r.blob.values()) if (u) URL.revokeObjectURL(u);
  r.blob.clear(); r.tarik.clear(); r.url.clear();
}
// Unduhan satu berkas: selalu minta tautan baru agar tidak kedaluwarsa.
export async function unduhSatu(id, path) {
  picuUnduh((await tautanUnduh(S.token, id, path)).url);
}
// Penyedia tautan ZIP: tautan dibuat per kelompok kontainer tepat sebelum berkasnya ditarik, dan diminta ulang bila hampir/sudah kedaluwarsa.
export function penyediaUrl(ids) {
  const grup = new Map(), info = { terpotong: false };
  for (let i = 0; i < ids.length; i += KELOMPOK_ZIP) { const g = { ids: ids.slice(i, i + KELOMPOK_ZIP), peta: null, exp: 0, versi: 0, janji: null }; g.ids.forEach((x) => grup.set(x, g)); }
  const muat = async (g) => {
    if (!g.janji) g.janji = tautanBanyak(S.token, g.ids).then((r) => { g.peta = r.peta; g.exp = r.kedaluwarsa; g.versi++; if (r.terpotong) info.terpotong = true; }).finally(() => { g.janji = null; });
    await g.janji;
  };
  // x: {id, path}; paksa = tarikan sebelumnya gagal (diminta ulang hanya bila tautan itu belum diganti pekerja lain).
  async function ambilUrl(x, paksa = false) {
    const g = grup.get(x.id);
    if (!g) return "";
    if (!g.peta || g.exp - Date.now() < SISA_MINIMAL_URL || (paksa && g.versi === x.versiUrl)) await muat(g);
    x.versiUrl = g.versi;
    const b = g.peta.get(x.path);
    return b ? b.url : "";
  }
  return { info, ambilUrl };
}
// Tarik banyak berkas jadi bytes dengan konkurensi terbatas. Satu gagal (setelah diulang dengan tautan segar) = seluruhnya gagal, agar ZIP tidak diam-diam bolong;
// berkas yang tidak diberi tautan oleh server tidak ikut dan dihitung di `hilang` (pemanggil wajib memberi tahu pengguna).
export async function tarikBytes(daftar, { maksByte = 300 * 1048576, progres, ambilUrl } = {}) {
  const hasil = new Array(daftar.length).fill(null); let i = 0, selesai = 0, total = 0, hilang = 0;
  async function ambil(x) {
    for (let coba = 0; coba < 2; coba++) {
      const u = ambilUrl ? await ambilUrl(x, coba > 0) : x.url;
      if (!u) { if (coba) break; return null; }
      try { const res = await fetch(u, { credentials: "omit", referrerPolicy: "no-referrer" }); if (res.ok) return new Uint8Array(await res.arrayBuffer()); } catch (e) { /* ulangi sekali */ }
    }
    throw new Error("http");
  }
  async function kerja() {
    for (;;) {
      const j = i++; if (j >= daftar.length) return;
      const b = await ambil(daftar[j]);
      if (b) { total += b.length; if (total > maksByte) throw Object.assign(new Error("terlalu_besar"), { kode: "terlalu_besar" }); hasil[j] = b; } else hilang++;
      selesai++; if (progres) progres(selesai, daftar.length);
    }
  }
  await Promise.all(Array.from({ length: Math.min(KONKUREN, daftar.length) }, kerja));
  return { hasil, hilang };
}
