// Satu-satunya jalur unggah foto/dokumen (docs/aturan-upload-berkas.md §3-4). Galat: Error dengan .kode; teks UI diurus pemanggil lewat kamus.
const SDK_STORAGE = "https://www.gstatic.com/firebasejs/11.10.0/firebase-storage.js";
export const BATAS_FOTO = 1024 * 1024;
export const TARGET_FOTO = Math.floor(BATAS_FOTO * 0.95); // margin 5% terhadap batas Rules
export const TAHAP_FOTO = [2560, 2048, 1600]; // sisi terpanjang; lantai 1600
export const BATAS_DOKUMEN = 4 * 1024 * 1024;
const TAHAP_DOKUMEN = [4096, 3072, 2560, 2048];
const WAKTU_UNGGAH_MS = 90000;
const Q_ATAS = 0.9, Q_BAWAH = 0.65;

const galat = (kode, asal) => Object.assign(new Error(kode), { kode, asal });
const muatSdk = () => import(SDK_STORAGE);
const aman = (id) => /^[A-Za-z0-9_-]{1,64}$/.test(id);

// --- logika murni ---

/** Deteksi tipe dari byte awal (bukan dari nama/MIME yang bisa dipalsukan): 'jpeg'|'png'|'webp'|'heic'|'pdf'|null. */
export function sniffTipe(b) {
  const u = b instanceof Uint8Array ? b : new Uint8Array(b);
  const s = (a, z) => String.fromCharCode(...u.subarray(a, z));
  if (u[0] === 0xff && u[1] === 0xd8 && u[2] === 0xff) return "jpeg";
  if (u[0] === 0x89 && s(1, 4) === "PNG") return "png";
  if (s(0, 5) === "%PDF-") return "pdf";
  if (s(0, 4) === "RIFF" && s(8, 12) === "WEBP") return "webp";
  if (s(4, 8) === "ftyp" && ["heic", "heix", "hevc", "heim", "heis", "mif1", "msf1"].includes(s(8, 12))) return "heic";
  return null;
}

/** Ukuran akhir untuk sisi terpanjang `sisi` (tidak pernah memperbesar). */
export function ukuranTahap(lebar, tinggi, sisi) {
  const k = Math.min(1, sisi / Math.max(lebar, tinggi));
  return { lebar: Math.max(1, Math.round(lebar * k)), tinggi: Math.max(1, Math.round(tinggi * k)) };
}

/** Daftar ukuran antara agar tiap langkah paling banyak 2x pengecilan (hindari aliasing). */
export function langkahSkala(l0, t0, l1, t1) {
  const hasil = [];
  let l = l0, t = t0;
  while (l / l1 > 2 || t / t1 > 2) {
    l = Math.max(l1, Math.round(l / 2)); t = Math.max(t1, Math.round(t / 2));
    hasil.push({ lebar: l, tinggi: t });
  }
  if (l !== l1 || t !== t1 || !hasil.length) hasil.push({ lebar: l1, tinggi: t1 });
  return hasil;
}

/**
 * Pilih hasil terbaik: kualitas tertinggi (0.90 turun ke 0.65) yang ≤ target; bila 0.65 pun kebesaran,
 * turun ke tahap resolusi berikutnya. enkode(lebar,tinggi,q) → Promise<{size}>. null bila lantai tak muat.
 */
export async function pilihEncode({ lebar, tinggi, enkode, tahap = TAHAP_FOTO, target = TARGET_FOTO, qAtas = Q_ATAS, qBawah = Q_BAWAH }) {
  const sisi = Math.max(lebar, tinggi);
  for (const s of [...new Set(tahap.map((x) => Math.min(x, sisi)))]) {
    const u = ukuranTahap(lebar, tinggi, s);
    const atas = await enkode(u.lebar, u.tinggi, qAtas);
    if (atas.size <= target) return { blob: atas, ...u, kualitas: qAtas };
    let terbaik = await enkode(u.lebar, u.tinggi, qBawah);
    if (terbaik.size > target) continue;
    let lo = qBawah, hi = qAtas, kualitas = qBawah;
    while (hi - lo > 0.01) {
      const mid = (lo + hi) / 2, b = await enkode(u.lebar, u.tinggi, mid);
      if (b.size <= target) { lo = mid; terbaik = b; kualitas = mid; } else hi = mid;
    }
    return { blob: terbaik, ...u, kualitas };
  }
  return null;
}

/** Waktu foto diambil dari EXIF DateTimeOriginal (JPEG) → ISO string, atau null. */
export function waktuExif(b) {
  const u = b instanceof Uint8Array ? b : new Uint8Array(b);
  const v = new DataView(u.buffer, u.byteOffset, u.byteLength);
  try {
    if (v.getUint16(0) !== 0xffd8) return null;
    for (let p = 2; p + 4 <= v.byteLength && v.getUint8(p) === 0xff; p += 2 + v.getUint16(p + 2)) {
      const m = v.getUint8(p + 1);
      if (m === 0xda) return null;
      if (m === 0xe1 && v.getUint32(p + 4) === 0x45786966) return bacaTiff(v, p + 10);
    }
  } catch { /* data terpotong */ }
  return null;
}
function bacaTiff(v, t) {
  const le = v.getUint16(t) === 0x4949;
  const u16 = (o) => v.getUint16(o, le), u32 = (o) => v.getUint32(o, le);
  const cari = (ifd, tag) => {
    for (let i = 0, n = u16(ifd); i < n; i++) if (u16(ifd + 2 + 12 * i) === tag) return ifd + 2 + 12 * i;
    return -1;
  };
  const e1 = cari(t + u32(t + 4), 0x8769);
  if (e1 < 0) return null;
  const e2 = cari(t + u32(e1 + 8), 0x9003);
  if (e2 < 0) return null;
  const o = t + u32(e2 + 8);
  const teks = String.fromCharCode(...new Uint8Array(v.buffer, v.byteOffset + o, 19));
  const m = /^(\d{4}):(\d\d):(\d\d) (\d\d):(\d\d):(\d\d)$/.exec(teks);
  if (!m) return null;
  const d = new Date(+m[1], +m[2] - 1, +m[3], +m[4], +m[5], +m[6]);
  return isNaN(d) || d.getFullYear() < 1990 ? null : d.toISOString();
}

/** Validasi dokumen: tipe dari sniff ('pdf'|'jpeg'|'png'), ukuran byte. → null bila lolos, atau kode galat. */
export function validasiDokumen(tipe, ukuran) {
  if (!["pdf", "jpeg", "png"].includes(tipe)) return "dokumen_tipe";
  return tipe === "pdf" && ukuran > BATAS_DOKUMEN ? "dokumen_besar" : null;
}

export async function sha256(blob) {
  const h = new Uint8Array(await crypto.subtle.digest("SHA-256", await blob.arrayBuffer()));
  return [...h].map((x) => x.toString(16).padStart(2, "0")).join("");
}

// --- pengecilan gambar (butuh DOM/canvas) ---

const bikinKanvas = (l, t) => typeof OffscreenCanvas !== "undefined" ? new OffscreenCanvas(l, t) : Object.assign(document.createElement("canvas"), { width: l, height: t });
const keBlob = (c, q) => c.convertToBlob ? c.convertToBlob({ type: "image/jpeg", quality: q }) : new Promise((r) => c.toBlob(r, "image/jpeg", q));

/** Kecilkan gambar jadi JPEG ≤ target. Kembali {blob, lebar, tinggi, diambilPada}; galat: tipe_tidak_didukung | foto_terlalu_besar. */
export async function kecilkanGambar(file, { batas = BATAS_FOTO, target = TARGET_FOTO, tahap = TAHAP_FOTO, lewati = true } = {}) {
  const head = new Uint8Array(await file.slice(0, 131072).arrayBuffer());
  const tipe = sniffTipe(head);
  if (!["jpeg", "png", "webp", "heic"].includes(tipe)) throw galat("tipe_tidak_didukung");
  let bmp;
  try { bmp = await createImageBitmap(file, { imageOrientation: "from-image" }); } catch (e) { throw galat("tipe_tidak_didukung", e); }
  try {
    const diambilPada = (tipe === "jpeg" && waktuExif(head)) || new Date().toISOString();
    const { width: l0, height: t0 } = bmp;
    // sudah cukup kecil: unggah apa adanya, tanpa encode ulang
    if (lewati && tipe === "jpeg" && file.size < batas && Math.max(l0, t0) <= tahap[0]) return { blob: file, lebar: l0, tinggi: t0, diambilPada };
    const cache = new Map();
    const siapkan = (l, t) => {
      const kunci = l + "x" + t;
      if (cache.has(kunci)) return cache.get(kunci);
      let sumber = bmp;
      for (const s of langkahSkala(l0, t0, l, t)) {
        const c = bikinKanvas(s.lebar, s.tinggi), x = c.getContext("2d");
        x.fillStyle = "#fff"; x.fillRect(0, 0, s.lebar, s.tinggi); // JPEG tanpa alpha
        x.imageSmoothingQuality = "high"; x.drawImage(sumber, 0, 0, s.lebar, s.tinggi);
        sumber = c;
      }
      cache.set(kunci, sumber);
      return sumber;
    };
    const hasil = await pilihEncode({ lebar: l0, tinggi: t0, tahap, target, enkode: (l, t, q) => keBlob(siapkan(l, t), q) });
    if (!hasil) throw galat("foto_terlalu_besar");
    return { blob: hasil.blob, lebar: hasil.lebar, tinggi: hasil.tinggi, diambilPada };
  } finally { bmp.close?.(); }
}
export const kecilkanFoto = (file) => kecilkanGambar(file);

// --- unggah ke Storage ---

async function kirim(storage, path, blob, contentType, onProgres, dep) {
  const sdk = dep.sdk || await muatSdk();
  const task = sdk.uploadBytesResumable(sdk.ref(storage, path), blob, { contentType });
  return new Promise((ok, gagal) => {
    const timer = setTimeout(() => { task.cancel(); gagal(galat("unggah_waktu_habis")); }, dep.waktuHabis ?? WAKTU_UNGGAH_MS);
    task.on("state_changed",
      (s) => onProgres?.(s.totalBytes ? s.bytesTransferred / s.totalBytes : 0),
      (e) => { clearTimeout(timer); gagal(galat("unggah_gagal", e)); },
      () => { clearTimeout(timer); ok(); });
  });
}
const uuid = (dep) => (dep.uuid || (() => crypto.randomUUID()))();

/** Foto kontainer → containers/{id}/photos/{uuid}.jpg. Galat: tipe_tidak_didukung | foto_terlalu_besar | unggah_waktu_habis | unggah_gagal | id_tidak_sah. dep: untuk uji. */
export async function unggahFoto(storage, idKontainer, file, { arah, sisi } = {}, onProgres, dep = {}) {
  if (!aman(idKontainer)) throw galat("id_tidak_sah");
  const k = await (dep.kecilkan || kecilkanFoto)(file);
  const path = `containers/${idKontainer}/photos/${uuid(dep)}.jpg`;
  const hash = await sha256(k.blob);
  await kirim(storage, path, k.blob, "image/jpeg", onProgres, dep);
  return { path, sha256: hash, ukuran: k.blob.size, diambilPada: k.diambilPada, nama: file.name || "", arah, sisi };
}

/** Dokumen PDF/JPEG/PNG ≤ 4 MB → containers/{id}/docs/{uuid}.{pdf|jpg|png}. Galat: dokumen_tipe | dokumen_besar | unggah_waktu_habis | unggah_gagal | id_tidak_sah. */
export async function unggahDokumen(storage, idKontainer, file, onProgres, dep = {}) {
  if (!aman(idKontainer)) throw galat("id_tidak_sah");
  const tipe = sniffTipe(new Uint8Array(await file.slice(0, 16).arrayBuffer()));
  const kode = validasiDokumen(tipe, file.size);
  if (kode) throw galat(kode);
  let blob = file, ext = { pdf: "pdf", jpeg: "jpg", png: "png" }[tipe], mime = { pdf: "application/pdf", jpeg: "image/jpeg", png: "image/png" }[tipe];
  if (file.size > BATAS_DOKUMEN) { // gambar besar: kecilkan jadi JPEG
    try { blob = (await (dep.kecilkanGambar || kecilkanGambar)(file, { batas: BATAS_DOKUMEN, target: Math.floor(BATAS_DOKUMEN * 0.95), tahap: TAHAP_DOKUMEN, lewati: false })).blob; } catch (e) { throw galat("dokumen_besar", e); }
    ext = "jpg"; mime = "image/jpeg";
  }
  const path = `containers/${idKontainer}/docs/${uuid(dep)}.${ext}`;
  const hash = await sha256(blob);
  await kirim(storage, path, blob, mime, onProgres, dep);
  return { path, sha256: hash, ukuran: blob.size, tipe: mime, nama: file.name || "" };
}

// --- baca (tanpa URL publik) ---

/** Ambil berkas lewat SDK (butuh sesi + Rules) sebagai Blob. */
export async function bacaBerkas(storage, path, dep = {}) {
  const sdk = dep.sdk || await muatSdk();
  return sdk.getBlob(sdk.ref(storage, path));
}
/** objectURL untuk <img>/unduh; pemanggil wajib URL.revokeObjectURL(url) setelah selesai. */
export const urlSementara = (blob) => URL.createObjectURL(blob);
