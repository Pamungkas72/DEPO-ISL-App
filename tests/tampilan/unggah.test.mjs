import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  sniffTipe, ukuranTahap, langkahSkala, pilihEncode, waktuExif, validasiDokumen, sha256,
  unggahFoto, unggahDokumen, bacaBerkas, TARGET_FOTO, BATAS_DOKUMEN,
} from '../../public/js/unggah.js';

const bytes = (...a) => new Uint8Array(a);
const teks = (s) => [...s].map((c) => c.charCodeAt(0));

test('sniffTipe: mengenali jpeg/png/pdf/webp/heic dan menolak lainnya', () => {
  assert.equal(sniffTipe(bytes(0xff, 0xd8, 0xff, 0xe0)), 'jpeg');
  assert.equal(sniffTipe(bytes(0x89, ...teks('PNG'))), 'png');
  assert.equal(sniffTipe(bytes(...teks('%PDF-1.7'))), 'pdf');
  assert.equal(sniffTipe(bytes(...teks('RIFF'), 0, 0, 0, 0, ...teks('WEBP'))), 'webp');
  assert.equal(sniffTipe(bytes(0, 0, 0, 24, ...teks('ftypheic'))), 'heic');
  assert.equal(sniffTipe(bytes(...teks('GIF89a'))), null);
  assert.equal(sniffTipe(bytes(...teks('<html>'))), null);
});

test('ukuranTahap: tidak pernah memperbesar, rasio terjaga', () => {
  assert.deepEqual(ukuranTahap(4000, 3000, 2560), { lebar: 2560, tinggi: 1920 });
  assert.deepEqual(ukuranTahap(1200, 800, 2560), { lebar: 1200, tinggi: 800 });
});

test('langkahSkala: tiap langkah paling banyak 2x dan berakhir di target', () => {
  const l = langkahSkala(8000, 6000, 1600, 1200);
  assert.deepEqual(l.at(-1), { lebar: 1600, tinggi: 1200 });
  let p = { lebar: 8000, tinggi: 6000 };
  for (const s of l) { assert.ok(p.lebar / s.lebar <= 2.0001); p = s; }
  assert.deepEqual(langkahSkala(100, 100, 100, 100), [{ lebar: 100, tinggi: 100 }]);
});

// Encoder palsu: ukuran ~ piksel * kualitas * k
const enkodePalsu = (k, catatan = []) => async (l, t, q) => { catatan.push([l, t, q]); return { size: Math.round(l * t * q * k) }; };

test('pilihEncode: muat di kualitas 0.90 -> langsung dipakai, satu kali enkode', async () => {
  const c = [];
  const h = await pilihEncode({ lebar: 4000, tinggi: 3000, enkode: enkodePalsu(0.1, c) });
  assert.equal(h.kualitas, 0.9);
  assert.equal(h.lebar, 2560);
  assert.equal(c.length, 1);
});

test('pilihEncode: kualitas dicari biner, tertinggi yang muat, tak di bawah 0.65', async () => {
  const k = TARGET_FOTO / (2560 * 1920 * 0.78); // pas di q=0.78
  const h = await pilihEncode({ lebar: 4000, tinggi: 3000, enkode: enkodePalsu(k) });
  assert.equal(h.lebar, 2560);
  assert.ok(h.kualitas >= 0.65 && h.kualitas <= 0.9);
  assert.ok(h.blob.size <= TARGET_FOTO);
  assert.ok(0.78 - h.kualitas < 0.02, `kualitas ${h.kualitas} terlalu jauh dari 0.78`);
});

test('pilihEncode: turun resolusi 2560 -> 2048 -> 1600 hanya bila 0.65 kebesaran', async () => {
  const c = [];
  // 2560x1920 pada q0.65 kebesaran; 2048x1536 muat
  const k = TARGET_FOTO / (2048 * 1536 * 0.7);
  const h = await pilihEncode({ lebar: 4000, tinggi: 3000, enkode: enkodePalsu(k, c) });
  assert.equal(h.lebar, 2048);
  assert.ok(c.some(([l]) => l === 2560) && c.every(([, , q]) => q >= 0.65));
});

test('pilihEncode: di lantai 1600 pun tak muat -> null; foto kecil tidak diperbesar', async () => {
  assert.equal(await pilihEncode({ lebar: 4000, tinggi: 3000, enkode: enkodePalsu(10) }), null);
  const c = [];
  await pilihEncode({ lebar: 1200, tinggi: 800, enkode: enkodePalsu(10, c) });
  assert.ok(c.every(([l]) => l <= 1200));
});

// JPEG minimal berisi APP1 Exif dengan DateTimeOriginal (little-endian)
function jpegExif(dt) {
  const t = [];
  const u16 = (n) => [n & 255, n >> 8], u32 = (n) => [n & 255, (n >> 8) & 255, (n >> 16) & 255, n >>> 24];
  const ifd0 = [...u16(1), ...u16(0x8769), ...u16(4), ...u32(1), ...u32(26), ...u32(0)]; // offset 8 + 2+12+4 = 26
  const exif = [...u16(1), ...u16(0x9003), ...u16(2), ...u32(20), ...u32(26 + 18), ...u32(0)];
  const tiff = [0x49, 0x49, 42, 0, ...u32(8), ...ifd0, ...exif, ...teks(dt), 0];
  const app1 = [...teks('Exif'), 0, 0, ...tiff];
  const len = app1.length + 2;
  return bytes(0xff, 0xd8, 0xff, 0xe1, len >> 8, len & 255, ...app1, 0xff, 0xda, 0, 2);
}
test('waktuExif: membaca DateTimeOriginal; tanpa EXIF -> null', () => {
  assert.equal(waktuExif(jpegExif('2026:12:20 10:30:05')), new Date(2026, 11, 20, 10, 30, 5).toISOString());
  assert.equal(waktuExif(jpegExif('0000:00:00 00:00:00')), null);
  assert.equal(waktuExif(bytes(0xff, 0xd8, 0xff, 0xda, 0, 2)), null);
  assert.equal(waktuExif(bytes(1, 2, 3)), null);
});

test('validasiDokumen: hanya pdf/jpeg/png; pdf > 4 MB ditolak', () => {
  assert.equal(validasiDokumen('pdf', 1000), null);
  assert.equal(validasiDokumen('png', 1000), null);
  assert.equal(validasiDokumen('webp', 1000), 'dokumen_tipe');
  assert.equal(validasiDokumen(null, 1000), 'dokumen_tipe');
  assert.equal(validasiDokumen('pdf', BATAS_DOKUMEN + 1), 'dokumen_besar');
});

test('sha256: nilai uji baku', async () => {
  assert.equal(await sha256(new Blob(['abc'])), 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
});

// SDK Storage palsu
function sdkPalsu({ macet = false } = {}) {
  const log = { unggah: [], batal: 0 };
  return {
    log,
    ref: (_s, path) => ({ path }),
    getBlob: async (r) => new Blob([r.path]),
    uploadBytesResumable: (r, blob, meta) => {
      log.unggah.push({ path: r.path, ukuran: blob.size, meta });
      let sukses;
      return {
        cancel: () => { log.batal++; },
        on: (_e, prog, gagal, selesai) => {
          if (macet) return;
          prog({ bytesTransferred: 5, totalBytes: 10 }); sukses = selesai; setTimeout(() => sukses());
        },
      };
    },
  };
}
const uuidTetap = () => '11111111-2222-3333-4444-555555555555';

test('unggahFoto: path UUID .jpg, contentType jpeg, hash dan progres', async () => {
  const sdk = sdkPalsu(), prog = [];
  const hasil = await unggahFoto({}, 'kont_01', new File(['x'], 'IMG_1.jpg'), { arah: 'masuk', sisi: 'depan' }, (p) => prog.push(p), {
    sdk, uuid: uuidTetap, kecilkan: async () => ({ blob: new Blob(['abc']), lebar: 10, tinggi: 10, diambilPada: '2026-12-20T03:30:05.000Z' }),
  });
  assert.equal(hasil.path, 'containers/kont_01/photos/11111111-2222-3333-4444-555555555555.jpg');
  assert.equal(hasil.sha256, 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
  assert.equal(hasil.ukuran, 3);
  assert.equal(hasil.nama, 'IMG_1.jpg');
  assert.equal(sdk.log.unggah[0].meta.contentType, 'image/jpeg');
  assert.deepEqual(prog, [0.5]);
});

test('unggahFoto: id tidak sah (path traversal) ditolak; tipe tak didukung dilempar', async () => {
  await assert.rejects(unggahFoto({}, '../x', new File(['x'], 'a.jpg'), {}, null, { sdk: sdkPalsu() }), { kode: 'id_tidak_sah' });
  await assert.rejects(unggahFoto({}, 'k1', new File(['GIF89a'], 'a.gif'), {}, null, { sdk: sdkPalsu() }), { kode: 'tipe_tidak_didukung' });
});

test('unggahFoto: lewat 90 detik -> unggah_waktu_habis dan tugas dibatalkan', async () => {
  const sdk = sdkPalsu({ macet: true });
  await assert.rejects(unggahFoto({}, 'k1', new File(['x'], 'a.jpg'), {}, null, {
    sdk, waktuHabis: 10, kecilkan: async () => ({ blob: new Blob(['a']), diambilPada: 'x' }),
  }), { kode: 'unggah_waktu_habis' });
  assert.equal(sdk.log.batal, 1);
});

test('unggahDokumen: PDF kecil diunggah apa adanya; tipe dan ukuran dijaga', async () => {
  const sdk = sdkPalsu();
  const pdf = new File(['%PDF-1.4 contoh'], 'bl.pdf', { type: 'application/pdf' });
  const h = await unggahDokumen({}, 'k1', pdf, null, { sdk, uuid: uuidTetap });
  assert.equal(h.path, 'containers/k1/docs/11111111-2222-3333-4444-555555555555.pdf');
  assert.equal(h.tipe, 'application/pdf');
  assert.equal(h.nama, 'bl.pdf');
  assert.equal(sdk.log.unggah[0].meta.contentType, 'application/pdf');
  // nama .pdf tapi isi bukan PDF
  await assert.rejects(unggahDokumen({}, 'k1', new File(['MZ..'], 'x.pdf', { type: 'application/pdf' }), null, { sdk }), { kode: 'dokumen_tipe' });
  await assert.rejects(unggahDokumen({}, 'k1', new File([new Uint8Array([37, 80, 68, 70, 45]), new Uint8Array(BATAS_DOKUMEN)], 'b.pdf'), null, { sdk }), { kode: 'dokumen_besar' });
});

test('unggahDokumen: gambar > 4 MB dikecilkan ke JPEG; gagal -> dokumen_besar', async () => {
  const sdk = sdkPalsu();
  const png = new File([new Uint8Array([0x89, 0x50, 0x4e, 0x47]), new Uint8Array(BATAS_DOKUMEN)], 'scan.png');
  const h = await unggahDokumen({}, 'k1', png, null, { sdk, uuid: uuidTetap, kecilkanGambar: async () => ({ blob: new Blob(['kecil']) }) });
  assert.ok(h.path.endsWith('.jpg'));
  assert.equal(h.tipe, 'image/jpeg');
  assert.equal(h.ukuran, 5);
  await assert.rejects(unggahDokumen({}, 'k1', png, null, { sdk, kecilkanGambar: async () => { throw Object.assign(new Error(), { kode: 'foto_terlalu_besar' }); } }), { kode: 'dokumen_besar' });
});

test('bacaBerkas: memakai getBlob, bukan URL publik', async () => {
  const b = await bacaBerkas({}, 'containers/k1/docs/a.pdf', { sdk: sdkPalsu() });
  assert.equal(await b.text(), 'containers/k1/docs/a.pdf');
});

test('unggah.js: tanpa teks UI Indonesia, tanpa getDownloadURL', () => {
  const src = readFileSync('public/js/unggah.js', 'utf8');
  assert.doesNotMatch(src, /getDownloadURL/);
  assert.doesNotMatch(src, /\b(gagal mengunggah|silakan|tidak dapat)\b/i);
});

test('firebase.json: CSP izinkan Storage tanpa unsafe-inline di script; Referrer-Policy strict-origin untuk /lihat', () => {
  const fb = JSON.parse(readFileSync('firebase.json', 'utf8'));
  const csp = fb.hosting.headers[0].headers.find((h) => h.key === 'Content-Security-Policy').value;
  const dir = (n) => csp.split(';').map((s) => s.trim()).find((s) => s.startsWith(n + ' '));
  assert.match(dir('img-src'), /https:\/\/firebasestorage\.googleapis\.com/);
  assert.match(dir('connect-src'), /https:\/\/firebasestorage\.googleapis\.com/);
  assert.match(dir('connect-src'), /https:\/\/storage\.googleapis\.com/);
  assert.doesNotMatch(dir('script-src'), /unsafe-inline|unsafe-eval/);
  const idx = fb.hosting.headers.findIndex((h) => /lihat/.test(h.source));
  assert.ok(idx > 0, 'aturan /lihat harus sesudah aturan ** agar menang');
  const h = fb.hosting.headers[idx];
  assert.match(h.source, /^\/lihat\{,\.html\}$/);
  assert.equal(h.headers.find((x) => x.key === 'Referrer-Policy').value, 'strict-origin'); // bukan no-referrer: kunci API App Check yang dibatasi per domain butuh Referer; token ada di #fragment
});
