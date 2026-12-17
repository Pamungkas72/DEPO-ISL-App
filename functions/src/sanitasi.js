// Pemeriksa isi berkas unggahan (murni, tanpa dependensi, mudah diuji).
// Storage Rules hanya melihat metadata yang dikirim klien (contentType bisa dipalsukan);
// fungsi di sini memeriksa ISI berkas yang sebenarnya. Docs: docs/aturan-upload-berkas.md §7.
import { inflateRawSync } from 'node:zlib';

export const MAKS_FOTO = 1024 * 1024;
export const MAKS_DOKUMEN = 4 * 1024 * 1024;
export const MAKS_PIKSEL = 25e6; // cegah decompression bomb
const UUID = '[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}';
export const POLA_PATH = new RegExp(`^containers/([A-Za-z0-9_-]+)/(photos/${UUID}\\.jpg|docs/${UUID}\\.(pdf|xlsx|csv))$`);

const tolak = (alasan) => ({ ok: false, alasan });

// ---------- JPEG: dibangun ulang tanpa kehilangan kualitas ----------
// Hanya segmen struktural yang disalin; komentar, APPn (kecuali JFIF/Adobe/ICC/orientasi EXIF)
// dan byte sesudah EOI dibuang. Data gambar (entropi) tidak diubah; muatan yang disamarkan di dalamnya tetap inert sebagai image/jpeg.
const SOF = new Set([0xc0, 0xc1, 0xc2, 0xc3, 0xc5, 0xc6, 0xc7, 0xc9, 0xca, 0xcb, 0xcd, 0xce, 0xcf]);
const SIMPAN = new Set([0xc4, 0xcc, 0xdb, 0xdd, ...SOF]);

function orientasiExif(seg) { // seg = isi APP1 setelah 'Exif\0\0'
  if (seg.length < 8) return 1;
  const le = seg.toString('latin1', 0, 2) === 'II';
  if (!le && seg.toString('latin1', 0, 2) !== 'MM') return 1;
  const u16 = (o) => (le ? seg.readUInt16LE(o) : seg.readUInt16BE(o));
  const u32 = (o) => (le ? seg.readUInt32LE(o) : seg.readUInt32BE(o));
  if (u16(2) !== 42) return 1;
  const ifd = u32(4);
  if (ifd + 2 > seg.length) return 1;
  const n = u16(ifd);
  for (let i = 0; i < n && ifd + 2 + i * 12 + 12 <= seg.length; i++) {
    const o = ifd + 2 + i * 12;
    if (u16(o) === 0x0112) { const v = u16(o + 8); return v >= 1 && v <= 8 ? v : 1; }
  }
  return 1;
}
const exifMinimal = (ori) => {
  const b = Buffer.alloc(2 + 2 + 6 + 8 + 2 + 12 + 4);
  b.writeUInt16BE(0xffe1, 0); b.writeUInt16BE(b.length - 2, 2); b.write('Exif\0\0', 4, 'latin1');
  let o = 10; b.write('MM', o, 'latin1'); b.writeUInt16BE(42, o + 2); b.writeUInt32BE(8, o + 4);
  o += 8; b.writeUInt16BE(1, o); b.writeUInt16BE(0x0112, o + 2); b.writeUInt16BE(3, o + 4); b.writeUInt32BE(1, o + 6); b.writeUInt16BE(ori, o + 10);
  return b;
};

export function sanitasiJpeg(buf) {
  if (!Buffer.isBuffer(buf) || buf.length < 4 || buf.length > MAKS_FOTO) return tolak('ukuran tidak wajar');
  if (buf[0] !== 0xff || buf[1] !== 0xd8 || buf[2] !== 0xff) return tolak('bukan JPEG');
  const out = [Buffer.from([0xff, 0xd8])];
  const iccSeg = [];
  let i = 2, lebar = 0, tinggi = 0, adaSOF = false, adaSOS = false, ori = 1, adobe = null, jfif = null;
  while (i < buf.length) {
    if (buf[i] !== 0xff) return tolak('struktur JPEG rusak');
    while (buf[i] === 0xff && i < buf.length) i++;
    const m = buf[i++];
    if (m === 0xd9) { // EOI: selesai, byte sesudahnya dibuang
      if (!adaSOF || !adaSOS) return tolak('JPEG tidak lengkap');
      if (lebar < 1 || tinggi < 1 || lebar * tinggi > MAKS_PIKSEL) return tolak('dimensi tidak wajar');
      const kepala = [out[0], ...(jfif ? [jfif] : []), ...(ori > 1 ? [exifMinimal(ori)] : []), ...iccSeg, ...(adobe ? [adobe] : [])];
      const bersih = Buffer.concat([...kepala, ...out.slice(1), Buffer.from([0xff, 0xd9])]);
      return { ok: true, bersih, lebar, tinggi, orientasi: ori, dibuang: buf.length - bersih.length };
    }
    if (m === 0x00 || m === 0x01 || (m >= 0xd0 && m <= 0xd8)) continue;
    if (i + 2 > buf.length) return tolak('JPEG terpotong');
    const len = buf.readUInt16BE(i);
    if (len < 2 || i + len > buf.length) return tolak('JPEG terpotong');
    const isi = buf.subarray(i + 2, i + len), seg = buf.subarray(i - 2, i + len);
    if (SOF.has(m)) {
      if (adaSOF || isi.length < 6) return tolak('SOF ganda atau rusak');
      adaSOF = true; tinggi = isi.readUInt16BE(1); lebar = isi.readUInt16BE(3); out.push(seg);
    } else if (m === 0xda) { // SOS + data entropi sampai penanda berikutnya
      if (!adaSOF) return tolak('SOS sebelum SOF');
      adaSOS = true; out.push(seg);
      let j = i + len;
      while (j < buf.length - 1 && !(buf[j] === 0xff && buf[j + 1] !== 0x00 && !(buf[j + 1] >= 0xd0 && buf[j + 1] <= 0xd7))) j++;
      if (j >= buf.length - 1) return tolak('JPEG terpotong');
      out.push(buf.subarray(i + len, j)); i = j; continue;
    } else if (SIMPAN.has(m)) out.push(seg);
    else if (m === 0xe0 && isi.toString('latin1', 0, 5) === 'JFIF\0' && isi.length === 14) jfif = seg;
    else if (m === 0xe2 && isi.toString('latin1', 0, 12) === 'ICC_PROFILE\0' && isi.length > 14 && isi[13] <= 8) iccSeg.push(seg); // profil warna (foto HP berprofil P3)
    else if (m === 0xee && isi.toString('latin1', 0, 5) === 'Adobe' && isi.length === 12) adobe = seg;
    else if (m === 0xe1 && isi.toString('latin1', 0, 6) === 'Exif\0\0') ori = orientasiExif(isi.subarray(6));
    // segmen lain (komentar, APPn) sengaja dibuang
    i += len;
  }
  return tolak('JPEG tanpa penutup EOI');
}

// ---------- PDF ----------
// Heuristik: PDF dengan skrip/aksi aktif ditolak. Tidak menjamin bersih (objek terkompresi tak terbaca);
// pertahanan utamanya tetap: hanya diunduh (attachment), tidak dirender di domain aplikasi.
const PDF_AKTIF = ['/javascript', '/js', '/launch', '/embeddedfile', '/richmedia', '/xfa', '/submitform', '/importdata'];
export function cekPdf(buf) {
  if (buf.length < 16 || buf.length > MAKS_DOKUMEN) return tolak('ukuran tidak wajar');
  if (buf.toString('latin1', 0, 5) !== '%PDF-') return tolak('bukan PDF');
  if (!buf.toString('latin1', Math.max(0, buf.length - 1024)).includes('%%EOF')) return tolak('PDF terpotong');
  const teks = buf.toString('latin1').replace(/#([0-9a-fA-F]{2})/g, (_, h) => String.fromCharCode(parseInt(h, 16))).toLowerCase();
  const a = PDF_AKTIF.find((k) => new RegExp(`${k.replace('/', '\\/')}(?![a-z0-9])`).test(teks));
  return a ? tolak(`PDF memuat unsur aktif (${a})`) : { ok: true, bersih: buf };
}

// ---------- XLSX (ZIP) ----------
const DILARANG = /(^|\/)vbaProject\.bin$|^xl\/(embeddings|externalLinks|activeX)\/|\.(exe|dll|js|vbs|bat|cmd|ps1|jar|html?|svg|lnk|scr)$/i;
export function cekXlsx(buf) {
  if (buf.length < 100 || buf.length > MAKS_DOKUMEN) return tolak('ukuran tidak wajar');
  if (buf.readUInt32LE(0) !== 0x04034b50) return tolak('bukan XLSX');
  let e = -1;
  for (let i = buf.length - 22; i >= Math.max(0, buf.length - 22 - 65535); i--) if (buf.readUInt32LE(i) === 0x06054b50) { e = i; break; }
  if (e < 0) return tolak('ZIP rusak');
  const jml = buf.readUInt16LE(e + 10), pusat = buf.readUInt32LE(e + 16);
  if (jml === 0 || jml > 2000 || pusat === 0xffffffff) return tolak('ZIP tidak wajar');
  const nama = new Map(); let total = 0, o = pusat;
  for (let n = 0; n < jml; n++) {
    if (o + 46 > buf.length || buf.readUInt32LE(o) !== 0x02014b50) return tolak('ZIP rusak');
    const flag = buf.readUInt16LE(o + 8), metode = buf.readUInt16LE(o + 10), kmp = buf.readUInt32LE(o + 20), asli = buf.readUInt32LE(o + 24);
    const ln = buf.readUInt16LE(o + 28), lx = buf.readUInt16LE(o + 30), lc = buf.readUInt16LE(o + 32), lok = buf.readUInt32LE(o + 42);
    const nm = buf.toString('utf8', o + 46, o + 46 + ln);
    if (flag & 1) return tolak('ZIP terenkripsi');
    if (nama.has(nm)) return tolak('nama entri ganda');
    if (nm.includes('..') || nm.startsWith('/') || nm.includes('\\')) return tolak('nama entri berbahaya');
    if (DILARANG.test(nm)) return tolak(`entri terlarang (${nm.slice(0, 80).replace(/[^\x20-\x7e]/g, '?')})`);
    total += asli; if (total > 100 * 1024 * 1024) return tolak('ukuran terurai terlalu besar');
    if (asli > 1024 * 1024 && asli / Math.max(1, kmp) > 100) return tolak('rasio kompresi mencurigakan');
    nama.set(nm, { metode, kmp, lok }); o += 46 + ln + lx + lc;
  }
  if (!nama.has('[Content_Types].xml') || !nama.has('xl/workbook.xml')) return tolak('bukan buku kerja Excel');
  const ct = nama.get('[Content_Types].xml');
  if (ct.lok + 30 > buf.length || buf.readUInt32LE(ct.lok) !== 0x04034b50) return tolak('ZIP rusak');
  const ds = ct.lok + 30 + buf.readUInt16LE(ct.lok + 26) + buf.readUInt16LE(ct.lok + 28);
  if (ds + ct.kmp > buf.length) return tolak('ZIP rusak');
  const data = buf.subarray(ds, ds + ct.kmp);
  let xml;
  try { xml = (ct.metode === 8 ? inflateRawSync(data, { maxOutputLength: 1024 * 1024 }) : data).toString('utf8'); } catch { return tolak('ZIP rusak'); }
  if (/macroEnabled|vbaProject/i.test(xml) || !xml.includes('spreadsheetml.sheet.main+xml')) return tolak('bukan XLSX tanpa makro');
  return { ok: true, bersih: buf };
}

// ---------- CSV ----------
export function cekCsv(buf) {
  if (buf.length < 1 || buf.length > MAKS_DOKUMEN) return tolak('ukuran tidak wajar');
  if (buf.includes(0)) return tolak('bukan teks');
  try { new TextDecoder('utf-8', { fatal: true }).decode(buf); } catch { return tolak('bukan UTF-8'); }
  return { ok: true, bersih: buf };
}

export const PEMERIKSA = { jpg: sanitasiJpeg, pdf: cekPdf, xlsx: cekXlsx, csv: cekCsv };
export const TIPE = { jpg: 'image/jpeg', pdf: 'application/pdf', csv: 'text/csv', xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' };
