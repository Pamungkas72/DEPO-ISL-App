import { test } from 'node:test';
import assert from 'node:assert/strict';
import { crc32 as crcNode } from 'node:zlib';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { buatZip, crc32 } from '../../public/js/zip.js';
import { buatXlsx, buatCsv, serialTanggal } from '../../public/js/ekspor.js';

const enc = new TextEncoder(), dec = new TextDecoder();

// Baca ZIP store secara mandiri (tanpa memakai kode yang diuji).
function bacaZip(u) {
  const v = new DataView(u.buffer, u.byteOffset, u.byteLength);
  const eocd = u.length - 22;
  assert.equal(v.getUint32(eocd, true), 0x06054b50);
  const n = v.getUint16(eocd + 10, true);
  let p = v.getUint32(eocd + 16, true);
  const entri = [];
  for (let i = 0; i < n; i++) {
    assert.equal(v.getUint32(p, true), 0x02014b50);
    const bendera = v.getUint16(p + 8, true), metode = v.getUint16(p + 10, true), crc = v.getUint32(p + 16, true);
    const uk = v.getUint32(p + 20, true), panjangNama = v.getUint16(p + 28, true), lokal = v.getUint32(p + 42, true);
    const nama = dec.decode(u.subarray(p + 46, p + 46 + panjangNama));
    assert.equal(v.getUint32(lokal, true), 0x04034b50);
    const pn = v.getUint16(lokal + 26, true), pe = v.getUint16(lokal + 28, true);
    const data = u.subarray(lokal + 30 + pn + pe, lokal + 30 + pn + pe + uk);
    entri.push({ nama, bendera, metode, crc, data, tgl: v.getUint16(p + 14, true), jam: v.getUint16(p + 12, true) });
    p += 46 + panjangNama;
  }
  return entri;
}
const isi = (entri, nama) => dec.decode(entri.find((e) => e.nama === nama).data);

test('crc32: nilai baku dan sama dengan node:zlib', () => {
  assert.equal(crc32(enc.encode('123456789')), 0xcbf43926);
  const x = new Uint8Array(5000).map((_, i) => (i * 31) & 255);
  assert.equal(crc32(x), crcNode(x));
  assert.equal(crc32(new Uint8Array(0)), 0);
});

test('buatZip: signature, CRC, daftar entri, nama UTF-8 dan tanggal DOS', () => {
  const w = new Date(2026, 11, 21, 14, 30, 10);
  const z = buatZip([
    { nama: 'a.txt', data: enc.encode('halo') },
    { nama: 'folder/Laporan é 日本.csv', data: enc.encode('x,y\n1,2') },
    { nama: 'kosong.bin', data: new Uint8Array(0) },
  ], { waktu: w });
  const e = bacaZip(z);
  assert.deepEqual(e.map((x) => x.nama), ['a.txt', 'folder/Laporan é 日本.csv', 'kosong.bin']);
  for (const x of e) {
    assert.equal(x.metode, 0);
    assert.equal(x.bendera & 0x0800, 0x0800);
    assert.equal(x.crc, crcNode(x.data));
    assert.equal(x.tgl, ((2026 - 1980) << 9) | (12 << 5) | 21);
    assert.equal(x.jam, (14 << 11) | (30 << 5) | 5);
  }
  assert.equal(dec.decode(e[0].data), 'halo');
});

test('buatZip: dapat dibuka python zipfile (testzip)', (t) => {
  const py = spawnSync('python3', ['-I', '-c', 'import zipfile']);
  if (py.status !== 0) return t.skip('python3 tidak ada');
  const dir = mkdtempSync(join(tmpdir(), 'zip-'));
  try {
    writeFileSync(join(dir, 'a.zip'), buatZip([{ nama: 'é.txt', data: enc.encode('isi') }]));
    const r = spawnSync('python3', ['-I', '-c', 'import sys,zipfile;z=zipfile.ZipFile(sys.argv[1]);print(z.testzip(),z.namelist(),z.read("é.txt").decode())', join(dir, 'a.zip')], { encoding: 'utf8' });
    assert.equal(r.status, 0, r.stderr);
    assert.match(r.stdout, /^None \['é\.txt'\] isi/);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('serialTanggal: nomor seri Excel; tanggal tidak sah -> null', () => {
  assert.equal(serialTanggal('1900-03-01'), 61);
  assert.equal(serialTanggal('2026-12-21'), 46377);
  assert.equal(serialTanggal('2026-02-30'), null);
  assert.equal(serialTanggal(''), null);
  assert.equal(serialTanggal(undefined), null);
});

test('buatCsv: BOM, escape, dan cegah formula injection', () => {
  const kolom = [{ kunci: 'a', judul: 'Nomor', tipe: 'teks' }, { kunci: 'b', judul: 'Cat, "x"', tipe: 'teks' }, { kunci: 'n', judul: 'N', tipe: 'angka' }];
  const c = buatCsv(kolom, [
    { a: 'ABCD1234567', b: 'baris1\nbaris2', n: 5 },
    { a: '=1+1', b: '@SUM(A1)', n: -3 },
    { a: '-cmd', b: '+x', n: null },
    { a: 'ada "kutip"', b: 'a;b', n: 0 },
  ]);
  assert.equal(c.charCodeAt(0), 0xfeff);
  const baris = c.slice(1).split('\r\n');
  assert.equal(baris[0], 'Nomor,"Cat, ""x""",N');
  assert.equal(baris[1], 'ABCD1234567,"baris1\nbaris2",5');
  assert.ok(c.includes(`'=1+1,'@SUM(A1),-3`));
  assert.ok(c.includes(`'-cmd,'+x,\r\n`));
  assert.ok(c.includes(`"ada ""kutip""","a;b",0`));
});

const contoh = () => ({
  ringkasan: { nama: 'Ringkasan', baris: [['Total', 4], ['Customer', 'PT Contoh']] },
  lembar: [{
    nama: 'Stok: <A>/B',
    kolom: [
      { kunci: 'nomor', judul: 'Nomor', tipe: 'teks' },
      { kunci: 'cust', judul: 'Customer', tipe: 'teks' },
      { kunci: 'hari', judul: 'Hari', tipe: 'angka' },
      { kunci: 'masuk', judul: 'Masuk', tipe: 'tanggal' },
    ],
    baris: [
      { nomor: 'ABCD1234567', cust: 'PT Contoh & <Co>', hari: 3, masuk: '2026-12-01' },
      { nomor: 'EFGH7654321', cust: 'PT Lain', hari: 20, masuk: '2026-11-20' },
      { nomor: 'IJKL1111111', cust: 'PT Contoh & <Co>', hari: 1, masuk: '' },
      { nomor: '=HYPERLINK("x")', cust: 'PT Lain', hari: 15, masuk: '2026-12-02' },
    ],
    kelompok: 'cust',
    gaya: { barisKuning: (b) => b.hari > 14, selMerah: (b, k) => k === 'hari' && b.hari > 14 },
  }],
});

test('buatXlsx: struktur paket valid dan XML seimbang', () => {
  const e = bacaZip(buatXlsx(contoh()));
  assert.deepEqual(e.map((x) => x.nama), ['[Content_Types].xml', '_rels/.rels', 'xl/workbook.xml', 'xl/_rels/workbook.xml.rels', 'xl/styles.xml', 'xl/worksheets/sheet1.xml', 'xl/worksheets/sheet2.xml']);
  for (const x of e) {
    const s = dec.decode(x.data), tumpuk = [];
    assert.match(s, /^<\?xml /);
    for (const m of s.replace(/<\?[^>]*\?>/g, '').matchAll(/<(\/?)([\w:]+)[^>]*?(\/?)>/g)) {
      if (m[3]) continue;
      if (m[1]) assert.equal(tumpuk.pop(), m[2], `${x.nama}: tag tidak seimbang`); else tumpuk.push(m[2]);
    }
    assert.equal(tumpuk.length, 0, x.nama);
  }
  const wb = isi(e, 'xl/workbook.xml');
  assert.match(wb, /name="Ringkasan"/);
  assert.match(wb, /name="Stok  &lt;A&gt; B"/); // karakter terlarang diganti spasi, sisanya di-escape
  const s2 = isi(e, 'xl/worksheets/sheet2.xml');
  assert.match(s2, /<pane ySplit="1"[^>]*state="frozen"/);
  assert.match(s2, /<autoFilter ref="A1:D5"\/>/);
  assert.ok(!/mergeCell/.test(s2));
  assert.match(s2, /PT Contoh &amp; &lt;Co&gt;/);
  assert.match(s2, /<c r="D2" s="\d+"><v>46357<\/v>/); // tanggal asli bertipe angka+format tanggal
});

test('buatXlsx: dibaca openpyxl (tipe, gaya, bekukan header, filter, pemisah kelompok)', (t) => {
  const py = spawnSync('python3', ['-I', '-c', 'import openpyxl']);
  if (py.status !== 0) return t.skip('openpyxl tidak ada');
  const dir = mkdtempSync(join(tmpdir(), 'xlsx-'));
  const skrip = `
import sys, json, datetime, openpyxl
wb = openpyxl.load_workbook(sys.argv[1])
ws = wb["Stok  <A> B"]
rgb = lambda c: c.fill.fgColor.rgb if c.fill.fill_type == "solid" else None
print(json.dumps({
  "sheets": wb.sheetnames,
  "ringkasan": [[c.value for c in r] for r in wb["Ringkasan"].iter_rows()],
  "header": [c.value for c in ws[1]], "tebal": ws["A1"].font.b, "bebas": rgb(ws["A1"]),
  "freeze": ws.freeze_panes, "filter": ws.auto_filter.ref,
  "baris": [[c.value if not isinstance(c.value, datetime.datetime) else c.value.date().isoformat() for c in r] for r in ws.iter_rows(min_row=2)],
  "fmtTgl": ws["D2"].number_format, "tglTipe": type(ws["D2"].value).__name__,
  "kuning": [rgb(ws["A%d" % i]) for i in range(2, 6)],
  "merah": [rgb(ws["C%d" % i]) for i in range(2, 6)],
  "zebra": [rgb(ws["B%d" % i]) for i in range(2, 6)],
  "garisAtas": [ws["A%d" % i].border.top.style for i in range(2, 6)],
  "lebar": ws.column_dimensions["B"].width,
}))`;
  try {
    // urut kelompok: PT Contoh (2 baris) lalu PT Lain (2 baris) -> garis atas di baris ke-3
    writeFileSync(join(dir, 'a.xlsx'), buatXlsx(contoh()));
    const r = spawnSync('python3', ['-I', '-c', skrip, join(dir, 'a.xlsx')], { encoding: 'utf8' });
    assert.equal(r.status, 0, r.stderr);
    const h = JSON.parse(r.stdout);
    assert.deepEqual(h.sheets, ['Ringkasan', 'Stok  <A> B']);
    assert.deepEqual(h.ringkasan, [['Total', 4], ['Customer', 'PT Contoh']]);
    assert.deepEqual(h.header, ['Nomor', 'Customer', 'Hari', 'Masuk']);
    assert.equal(h.tebal, true);
    assert.equal(h.freeze, 'A2');
    assert.equal(h.filter, 'A1:D5');
    assert.deepEqual(h.baris.map((b) => b[0]), ['ABCD1234567', 'IJKL1111111', 'EFGH7654321', '=HYPERLINK("x")']);
    assert.equal(h.baris[0][3], '2026-12-01');
    assert.equal(h.baris[1][3], null);
    assert.equal(h.tglTipe, 'datetime');
    assert.equal(h.fmtTgl, 'dd/mm/yyyy');
    assert.equal(h.baris[3][0], '=HYPERLINK("x")'); // tetap teks, bukan rumus
    assert.deepEqual(h.kuning, [null, 'FFF3F5F8', 'FFFFF2CC', 'FFFFF2CC']);
    assert.deepEqual(h.merah, [null, 'FFF3F5F8', 'FFFFC7CE', 'FFFFC7CE']);
    assert.deepEqual(h.zebra, [null, 'FFF3F5F8', 'FFFFF2CC', 'FFFFF2CC']);
    assert.deepEqual(h.garisAtas, [null, null, 'medium', null]);
    assert.ok(h.lebar >= 10);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('buatXlsx: tanpa lembar -> galat lembar_kosong', () => {
  assert.throws(() => buatXlsx({ lembar: [] }), { kode: 'lembar_kosong' });
});
