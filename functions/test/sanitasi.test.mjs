import { test } from 'node:test';
import assert from 'node:assert/strict';
import { deflateRawSync } from 'node:zlib';
import sharp from 'sharp';
import { sanitasiJpeg, cekPdf, cekXlsx, cekCsv, POLA_PATH } from '../src/sanitasi.js';

const jpg = (opt = {}) => sharp({ create: { width: 64, height: 48, channels: 3, background: '#336699' } }).jpeg(opt).toBuffer();
const seg = (m, isi) => { const b = Buffer.alloc(4 + isi.length); b[0] = 0xff; b[1] = m; b.writeUInt16BE(isi.length + 2, 2); isi.copy(b, 4); return b; };
const sisip = (b, extra) => Buffer.concat([b.subarray(0, 2), extra, b.subarray(2)]);

test('JPEG asli lolos dan tetap bisa didekode dengan dimensi sama', async () => {
  const r = sanitasiJpeg(await jpg());
  assert.equal(r.ok, true);
  const m = await sharp(r.bersih).metadata();
  assert.deepEqual([m.width, m.height, m.format], [64, 48, 'jpeg']);
  await sharp(r.bersih).raw().toBuffer(); // dekode penuh
});
test('byte tambahan sesudah EOI dan komentar berisi muatan dibuang', async () => {
  const asli = await jpg();
  const kotor = Buffer.concat([sisip(asli, seg(0xfe, Buffer.from('<script>alert(1)</script>'))), Buffer.from('<?php system($_GET[0]); ?>')]);
  const r = sanitasiJpeg(kotor);
  assert.equal(r.ok, true);
  assert.ok(!r.bersih.includes('<script>') && !r.bersih.includes('<?php'));
  assert.ok(r.dibuang > 40);
  await sharp(r.bersih).raw().toBuffer();
});
test('APP1 selain Exif dibuang; orientasi EXIF dipertahankan', async () => {
  const xmp = seg(0xe1, Buffer.from('http://ns.adobe.com/xap/1.0/\0<x:xmpmeta>muatan</x:xmpmeta>'));
  const tiff = Buffer.from('MM\0*\0\0\0\x08\0\x01\x01\x12\0\x03\0\0\0\x01\0\x06\0\0\0\0\0\0', 'latin1');
  const exif = seg(0xe1, Buffer.concat([Buffer.from('Exif\0\0'), tiff]));
  const r = sanitasiJpeg(sisip(await jpg(), Buffer.concat([xmp, exif])));
  assert.equal(r.ok, true); assert.equal(r.orientasi, 6);
  assert.ok(!r.bersih.includes('xmpmeta'));
  assert.equal((await sharp(r.bersih).metadata()).orientation, 6);
});
test('bukan JPEG ditolak: nol semua, HTML, PNG, PDF, JPEG terpotong, tanpa EOI', async () => {
  for (const b of [Buffer.alloc(900), Buffer.from('<html><script>1</script></html>'), await sharp({ create: { width: 8, height: 8, channels: 3, background: '#fff' } }).png().toBuffer(), Buffer.from('%PDF-1.4\n%%EOF'), (await jpg()).subarray(0, 100), Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 2])])
    assert.equal(sanitasiJpeg(b).ok, false);
});
test('dimensi berlebihan (bom dekompresi) ditolak', async () => {
  const b = await jpg();
  const i = b.indexOf(Buffer.from([0xff, 0xc0])) + 5; // tinggi, lebar di SOF0
  b.writeUInt16BE(65535, i); b.writeUInt16BE(65535, i + 2);
  assert.equal(sanitasiJpeg(b).ok, false);
});
test('JPEG > 1 MB ditolak', () => assert.equal(sanitasiJpeg(Buffer.concat([Buffer.from([0xff, 0xd8, 0xff]), Buffer.alloc(1024 * 1024)])).ok, false));

test('PDF biasa lolos; PDF berskrip, bukan PDF, dan terpotong ditolak', () => {
  const pdf = (isi) => Buffer.from(`%PDF-1.4\n1 0 obj\n<< /Type /Catalog ${isi} >>\nendobj\n%%EOF\n`);
  assert.equal(cekPdf(pdf('')).ok, true);
  assert.equal(cekPdf(pdf('/OpenAction << /S /JavaScript /JS (app.alert(1)) >>')).ok, false);
  assert.equal(cekPdf(pdf('/OpenAction << /S /J#61vaScript >>')).ok, false); // nama disamarkan dengan #hex
  assert.equal(cekPdf(pdf('/Names << /EmbeddedFiles 3 0 R >> /Type /EmbeddedFile')).ok, false);
  assert.equal(cekPdf(Buffer.from('MZ\x90\0 bukan pdf bukan pdf')).ok, false);
  assert.equal(cekPdf(Buffer.from('%PDF-1.4\n1 0 obj\n<<>>\nendobj\n')).ok, false);
});

// ZIP minimal tanpa pustaka
function zip(files) {
  const lokal = [], pusat = []; let off = 0;
  for (const [nama, isi] of Object.entries(files)) {
    const nm = Buffer.from(nama), d = Buffer.from(isi), k = deflateRawSync(d);
    const h = Buffer.alloc(30); h.writeUInt32LE(0x04034b50, 0); h.writeUInt16LE(20, 4); h.writeUInt16LE(8, 8); h.writeUInt32LE(k.length, 18); h.writeUInt32LE(d.length, 22); h.writeUInt16LE(nm.length, 26);
    const c = Buffer.alloc(46); c.writeUInt32LE(0x02014b50, 0); c.writeUInt16LE(20, 4); c.writeUInt16LE(20, 6); c.writeUInt16LE(8, 10); c.writeUInt32LE(k.length, 20); c.writeUInt32LE(d.length, 24); c.writeUInt16LE(nm.length, 28); c.writeUInt32LE(off, 42);
    lokal.push(h, nm, k); pusat.push(c, nm); off += 30 + nm.length + k.length;
  }
  const p = Buffer.concat(pusat), e = Buffer.alloc(22);
  e.writeUInt32LE(0x06054b50, 0); e.writeUInt16LE(Object.keys(files).length, 8); e.writeUInt16LE(Object.keys(files).length, 10); e.writeUInt32LE(p.length, 12); e.writeUInt32LE(off, 16);
  return Buffer.concat([...lokal, p, e]);
}
const CT = '<Types><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/></Types>';
const CT_MAKRO = '<Types><Override PartName="/xl/workbook.xml" ContentType="application/vnd.ms-excel.sheet.macroEnabled.main+xml"/></Types>';
const dasar = { '[Content_Types].xml': CT, 'xl/workbook.xml': '<workbook/>', 'xl/worksheets/sheet1.xml': '<worksheet/>'.repeat(20) };

test('XLSX biasa lolos', () => assert.equal(cekXlsx(zip(dasar)).ok, true));
test('XLSX ber-makro, ber-embed, jalur zip-slip, atau ZIP biasa ditolak', () => {
  assert.equal(cekXlsx(zip({ ...dasar, 'xl/vbaProject.bin': 'x'.repeat(50) })).ok, false);
  assert.equal(cekXlsx(zip({ ...dasar, '[Content_Types].xml': CT_MAKRO })).ok, false);
  assert.equal(cekXlsx(zip({ ...dasar, 'xl/embeddings/oleObject1.bin': 'x'.repeat(50) })).ok, false);
  assert.equal(cekXlsx(zip({ ...dasar, '../../evil.txt': 'x'.repeat(50) })).ok, false);
  assert.equal(cekXlsx(zip({ ...dasar, 'xl/x.html': '<script>1</script>' })).ok, false);
  assert.equal(cekXlsx(zip({ 'a.txt': 'x'.repeat(200) })).ok, false);
  assert.equal(cekXlsx(Buffer.from('bukan zip bukan zip bukan zip '.repeat(10))).ok, false);
});
test('CSV teks UTF-8 lolos; biner atau NUL ditolak', () => {
  assert.equal(cekCsv(Buffer.from('a,b\n1,2\n')).ok, true);
  assert.equal(cekCsv(Buffer.from([0x4d, 0x5a, 0x90, 0x00, 0x03])).ok, false);
  assert.equal(cekCsv(Buffer.from([0xff, 0xfe, 0xfd])).ok, false);
});
test('pola path hanya menerima UUID + ekstensi yang diizinkan', () => {
  const u = '123e4567-e89b-42d3-a456-426614174000';
  for (const p of [`containers/ct_1/photos/${u}.jpg`, `containers/ct_1/docs/${u}.pdf`, `containers/ct_1/docs/${u}.xlsx`, `containers/ct_1/docs/${u}.csv`]) assert.ok(POLA_PATH.test(p), p);
  for (const p of [`containers/ct_1/photos/${u}.html`, `containers/ct_1/photos/${u}.jpg.php`, `containers/ct_1/photos/a.jpg`, `containers/ct_1/docs/${u}.xlsm`, `containers/ct_1/docs/${u}.xls`, `containers/../x/photos/${u}.jpg`, `containers/ct_1/photos/${u}.pdf`]) assert.ok(!POLA_PATH.test(p), p);
});
test('ZIP: offset header lokal di luar batas tidak melempar galat; nama entri ganda ditolak', () => {
  const b = zip(dasar), e = b.length - 22, pusat = b.readUInt32LE(e + 16);
  const rusak = Buffer.from(b); // entri pertama di central directory menunjuk ke 2 byte terakhir berkas
  rusak.writeUInt32LE(rusak.length - 2, pusat + 42);
  assert.doesNotThrow(() => cekXlsx(rusak));
  assert.equal(cekXlsx(rusak).ok, false);
  // dua entri bernama sama (nama dibuat sama panjang lalu ditimpa di central directory)
  const zz = zip({ 'aaa.xml': '<a/>'.repeat(30), 'bbb.xml': '<b/>'.repeat(30) });
  const i = zz.lastIndexOf(Buffer.from('bbb.xml')); zz.write('aaa.xml', i); // central directory
  assert.equal(cekXlsx(zz).ok, false);
});
test('profil warna ICC dipertahankan', async () => {
  const icc = seg(0xe2, Buffer.concat([Buffer.from('ICC_PROFILE\0'), Buffer.from([1, 1]), Buffer.alloc(40)]));
  const r = sanitasiJpeg(sisip(await jpg(), icc));
  assert.equal(r.ok, true); assert.ok(r.bersih.includes('ICC_PROFILE'));
});
