import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { KAMUS_LIHAT as K } from '../../public/js/kamus-lihat.js';
import * as L from '../../public/js/lihat-logika.js';
import { KOLOM, kolomPreset, susunExcel, susunPdf, periodeExcel, nomorDokumen } from '../../public/js/lihat-laporan.js';
import { dataMentah } from './lihat-tiruan.mjs';
import { readdirSync } from 'node:fs';

const HTML = readFileSync('public/lihat.html', 'utf8');
const JS = readFileSync('public/js/lihat.js', 'utf8');
const TOKEN = 'Ab1_-'.repeat(8) + 'xyz'; // 43 karakter, fiktif

const KATA_ID = /\b(dan|yang|untuk|dengan|belum|sudah|akun|masuk|keluar|kata sandi|lupa|kirim|nama|perusahaan|tidak|silakan|hubungi|periksa|coba|lagi|admin akan|halaman|sedang|disiapkan|pintu|satu|seluruh|operasi|Anda|terkirim|permintaan|kembali|tautan|kontainer|hari|berlaku|tanggal|halo|terima kasih|harus|atau|pada|dari|ini|semua|dokumen|foto|unduh|cari|jangan|bagikan|ada|salah|mintalah|kosong|isi|tipe|ukuran|lama|tampilkan|batal|tutup|memuat|daftar|berkas)\b/i;
const TETAP = new Set(['lihat.f.pemilik', 'lihat.kol.tipe']); // istilah/kata yang sama di dua bahasa

test('kamus lihat: kunci id dan en sepadan, berawalan lihat., placeholder sama', () => {
  assert.deepEqual(Object.keys(K.id).sort(), Object.keys(K.en).sort());
  for (const k of Object.keys(K.id)) {
    assert.ok(k.startsWith('lihat.'), k);
    assert.deepEqual((K.id[k].match(/\{\w+\}/g) || []).sort(), (K.en[k].match(/\{\w+\}/g) || []).sort(), k);
    assert.ok(K.id[k].trim() && K.en[k].trim(), k);
  }
});
test('kamus lihat: teks English tanpa kata Indonesia', () => {
  for (const [k, v] of Object.entries(K.en)) { if (TETAP.has(k)) continue; assert.doesNotMatch(v.replace(/\{\w+\}/g, ''), KATA_ID, `en["${k}"] = "${v}"`); }
});
test('kamus lihat: tidak menyebut nama project, Firestore, atau Storage', () => {
  for (const v of [...Object.values(K.id), ...Object.values(K.en)]) assert.doesNotMatch(v, /firebase|firestore|storage|cloud/i, v);
});
const SUMBER = readdirSync('public/js').filter((f) => /^lihat.*\.js$/.test(f) || ['ekspor.js', 'cetak.js'].includes(f)).map((f) => readFileSync('public/js/' + f, 'utf8')).join('\n');
test('lihat.html dan semua lihat*.js hanya memakai kunci kamus yang ada', () => {
  for (const m of HTML.matchAll(/data-i18n(?:-ph|-aria)?="([^"]+)"/g)) assert.ok(K.id[m[1]], 'html: ' + m[1]);
  for (const m of SUMBER.matchAll(/["'](lihat\.[a-zA-Z0-9.]+)["']/g)) {
    if (m[1].endsWith('.')) continue; // awalan kunci dinamis
    assert.ok(K.id[m[1]], 'js: ' + m[1]);
  }
});
test('kunci dinamis kamus lengkap (status, arah, isi, sisi, lama, req, kolom Excel, galat, sapaan)', () => {
  const daftar = ['status.in', 'status.plan', 'status.out', 'arah.imp', 'arah.exp', 'arah.dom', 'isi.FCL', 'isi.MTY', 'lama.a', 'lama.b', 'lama.c', 'lama.a.ket', 'lama.b.ket', 'lama.c.ket', 'det.foto.masuk', 'det.foto.keluar', 'det.arah.masuk', 'det.arah.keluar', 'req.batas', 'req.err.tgl', 'note.buka', 'geser.zip', 'geser.foto', 'geser.kor', 'f.importir.cari', 'f.importir.semua', 'f.importir.kosong', 'galat.tidakberlaku', 'galat.jaringan', 'galat.terlalu', 'galat.umum', 'tk.sapa.pagi', 'tk.sapa.siang', 'tk.sapa.sore', 'tk.sapa.malam', 'xl.tipe.teks', 'xl.tipe.angka', 'xl.tipe.tanggal', 'xl.kms.nama', 'xl.kms.id', 'xl.kms.tipe', 'xl.kms.contoh', 'xl.kms.wajib', 'xl.kms.arti', ...['depan', 'belakang', 'kiri', 'kanan', 'atas', 'bawah', 'trukDepan', 'trukSamping', 'tambahan'].map((x) => 'sisi.' + x)];
  for (const d of daftar) assert.ok(K.id['lihat.' + d] && K.en['lihat.' + d], d);
  for (const c of KOLOM) for (const x of ['xl.' + c.kunci, 'xl.ket.' + c.kunci]) assert.ok(K.id['lihat.' + x] && K.en['lihat.' + x], x);
});
test('HTML: noindex, referrer hanya asal, tanpa skrip inline, tanpa atribut on*, hanya skrip sendiri', () => {
  assert.match(HTML, /<meta name="robots" content="noindex,nofollow"/);
  assert.match(HTML, /<meta name="referrer" content="strict-origin"/);
  assert.doesNotMatch(HTML, /\son[a-z]+\s*=/i);
  assert.doesNotMatch(HTML, /<script(?![^>]*\bsrc=)[^>]*>/i);
  for (const m of HTML.matchAll(/<script[^>]*\bsrc="([^"]+)"/g)) assert.doesNotMatch(m[1], /^(https?:)?\/\//, m[1]);
  assert.doesNotMatch(HTML, /\sstyle=/i);
});
test('token dibuang dari URL segera setelah dibaca, sebelum panggilan jaringan apa pun', () => {
  const r = JS.indexOf('history.replaceState(null, "", location.pathname)');
  assert.ok(r > 0);
  assert.ok(r < JS.indexOf('muat();'));
  assert.ok(r < JS.indexOf('bacaTautan('));
  assert.doesNotMatch(JS, /location\.(search|href)/); // token tidak pernah ditulis kembali ke URL
});

test('ambilToken: hanya token berbentuk sah', () => {
  assert.equal(L.ambilToken('#' + TOKEN), TOKEN);
  assert.equal(L.ambilToken(TOKEN), TOKEN);
  for (const x of ['', '#', '#pendek', '#' + TOKEN + '!', '#<script>' + TOKEN, '#a b' + TOKEN, '#' + 'a'.repeat(65), null, undefined]) assert.equal(L.ambilToken(x), '', String(x));
});
test('petaKontainer: hanya kolom aman; HP, sopir, biaya, forwarder tidak ikut walau dikirim', () => {
  const k = L.petaKontainer({ id: 'x1', nomor: 'ABCU1000031', ukuran: 20, tipe: 'DRY', isi: 'FCL', arah: 'imp', status: 'in', tglMasuk: '2026-12-01', tglKeluar: null, nFotoMasuk: 6, nFotoKeluar: 2, nDokumen: 1, hp: '0800', sopir: 'Budi', biaya: 99, lapKrani: 'x', forwarder: 'PT Contoh FW', namaSopir: 'Budi' }, new Date('2026-12-21T05:00:00Z'));
  const kunci = Object.keys(k);
  for (const x of ['hp', 'sopir', 'biaya', 'lapKrani', 'forwarder', 'namaSopir']) assert.ok(!kunci.includes(x), x);
  for (const x of ['id', 'nomor', 'ukuran', 'tipe', 'isi', 'arah', 'status', 'kelompok', 'hari', 'masuk', 'keluar', 'nFoto', 'nDokumen', 'pemilik', 'barang', 'seal', 'bl']) assert.ok(kunci.includes(x), x);
  assert.equal(k.nFoto, 8);
  assert.equal(k.hari, 21); // 1 s.d. 21 Des, hari masuk dihitung 1
  assert.equal(k.kelompok, 'depo');
  assert.equal(k.masuk, '2026-12-01');
});
test('kelompok status: plan/in = di depo, out/inv = sudah keluar, batal disaring', () => {
  const r = L.petaRespons({ ok: true, customer: { nama: 'PT Contoh' }, kedaluwarsa: 1, kontainer: ['plan', 'in', 'out', 'inv', 'batal'].map((s, i) => ({ id: 'a' + i, nomor: 'ABCU100003' + i, status: s })) });
  assert.deepEqual(r.kontainer.map((k) => k.kelompok), ['depo', 'depo', 'keluar', 'keluar']);
  assert.equal(L.statusTampil('inv'), 'out');
  assert.equal(r.batasHari, 14);
  assert.equal(L.petaRespons({ ok: true, customer: { nama: 'X' }, batasHari: 21, kontainer: [] }).batasHari, 21);
  assert.throws(() => L.petaRespons({ ok: false }));
});
test('lewatBatas: hanya impor yang masih di depo dan melewati batas', () => {
  const b = { arah: 'imp', status: 'in', hari: 15 };
  assert.ok(L.lewatBatas(b, 14));
  assert.ok(!L.lewatBatas({ ...b, hari: 14 }, 14));
  assert.ok(!L.lewatBatas({ ...b, arah: 'exp' }, 14));
  assert.ok(!L.lewatBatas({ ...b, status: 'out' }, 14));
  assert.ok(L.lewatBatas({ ...b, hari: 15 }, 10) && !L.lewatBatas({ ...b, hari: 15 }, 21));
});
test('tanggal: bentuk ISO, milidetik, dan {seconds}; lama dan sisa hari', () => {
  assert.equal(L.tglIso('2026-12-05'), '2026-12-05');
  assert.equal(L.tglIso(Date.UTC(2026, 11, 5, 3)), '2026-12-05');
  assert.equal(L.tglIso({ seconds: Date.UTC(2026, 11, 5, 3) / 1000 }), '2026-12-05');
  assert.equal(L.tglIso(null), '');
  assert.equal(L.lamaHari('2026-12-01', '2026-12-01'), 1);
  assert.equal(L.lamaHari('2026-12-01', '2026-12-10'), 10);
  assert.equal(L.sisaHari(Date.parse('2026-12-28T00:00:00Z'), new Date('2026-12-21T00:00:00Z')), 7);
  assert.equal(L.sisaHari(1, new Date()), 0);
});
test('jenisGalat: not-found dan sejenisnya satu pesan generik', () => {
  for (const c of ['functions/not-found', 'not-found', 'functions/invalid-argument', 'functions/permission-denied']) assert.equal(L.jenisGalat({ code: c }), 'tidakberlaku');
  assert.equal(L.jenisGalat({ code: 'functions/resource-exhausted' }), 'terlalu');
  assert.equal(L.jenisGalat({ code: 'functions/unavailable' }), 'jaringan');
  assert.equal(L.jenisGalat({ code: 'functions/internal' }), 'umum');
  assert.equal(L.jenisGalat(null), 'umum');
});
test('validasiKomentar dan bersihKomentar', () => {
  assert.deepEqual(L.validasiKomentar({ nama: 'A', kontak: 'abc', teks: 'x' }), { nama: 'lihat.kom.err.nama', kontak: 'lihat.kom.err.kontak', teks: 'lihat.kom.err.teks' });
  assert.deepEqual(L.validasiKomentar({ nama: 'Budi Contoh', kontak: '+62 812-0000-0000', teks: 'Seal salah' }), {});
  const b = L.bersihKomentar({ nama: ' Budi ', kontak: ' 081200000000 ', teks: ' ' + 'a'.repeat(600) });
  assert.equal(b.nama, 'Budi'); assert.equal(b.teks.length, 500);
});
test('urlAman: https saja; http hanya untuk emulator lokal', () => {
  assert.ok(L.urlAman('https://contoh.example/x?y=1'));
  assert.ok(!L.urlAman('http://contoh.example/x'));
  assert.ok(L.urlAman('http://127.0.0.1:9199/x', true));
  assert.ok(!L.urlAman('javascript:alert(1)') && !L.urlAman('data:text/html,x') && !L.urlAman('') && !L.urlAman(null));
});
test('petaRincian: foto urut masuk dulu lalu sisi; dokumen; tanpa rincian = not-found', () => {
  const r = L.petaRincian({ rincian: { foto: [{ path: 'c/3', arah: 'keluar', sisi: 'depan', urut: 1 }, { path: 'c/2', arah: 'masuk', sisi: 'kiri', urut: 1 }, { path: 'c/1', arah: 'masuk', sisi: 'depan', urut: 1 }, { path: '' }], dokumen: [{ path: 'c/d', judul: 'Surat Contoh' }] } });
  assert.deepEqual(r.foto.map((f) => f.path), ['c/1', 'c/2', 'c/3']);
  assert.equal(r.dokumen[0].judul, 'Surat Contoh');
  assert.throws(() => L.petaRincian({ ok: true }), (e) => L.jenisGalat(e) === 'tidakberlaku');
});
test('cocokCari: abaikan spasi dan huruf besar', () => {
  assert.ok(L.cocokCari({ nomor: 'ABCU1000031' }, 'abcu 1000'));
  assert.ok(L.cocokCari({ nomor: 'ABCU1000031' }, ''));
  assert.ok(!L.cocokCari({ nomor: 'ABCU1000031' }, 'zzz'));
});

// ---- filter, grafik, kartu angka, jendela 3 bulan ----
const SEKARANG = new Date('2026-12-22T03:00:00Z');
const MENTAH = dataMentah(SEKARANG);
const R = L.petaRespons(MENTAH, SEKARANG);
test('data tiruan: 72 kontainer fiktif, yang keluar sebelum batasMulai dipotong seperti server', () => {
  assert.ok(R.kontainer.length > 40 && R.kontainer.length < 72);
  assert.ok(R.kontainer.every((k) => k.kelompok === 'depo' || k.keluar >= R.batasMulai));
  assert.match(R.kontainer[0].nomor, /^ABCU\d{7}$/);
  assert.equal(R.batasMulai, L.batasMulaiBawaan(SEKARANG) <= R.batasMulai ? R.batasMulai : '');
});
test('saring: status, arah, ukuran, lama di depo, tanggal masuk, dan cari umum bekerja bersama', () => {
  const n = R.kontainer.length, f = L.filterKosong();
  assert.equal(L.saring(R.kontainer, f, 14).length, n);
  const depo = L.saring(R.kontainer, { ...f, st: 'depo' }, 14);
  assert.ok(depo.length > 0 && depo.every((k) => k.kelompok === 'depo'));
  const imp20 = L.saring(R.kontainer, { ...f, ar: 'imp', uk: '20' }, 14);
  assert.ok(imp20.every((k) => k.arah === 'imp' && k.ukuran === 20));
  const lewat = L.saring(R.kontainer, { ...f, lm: 'c' }, 14);
  assert.ok(lewat.length > 0 && lewat.every((k) => k.kelompok === 'depo' && k.hari > 14));
  const tgl = L.saring(R.kontainer, { ...f, d1: '2026-12-15', d2: '2026-12-20' }, 14);
  assert.ok(tgl.length > 0 && tgl.every((k) => k.masuk >= '2026-12-15' && k.masuk <= '2026-12-20'));
  const cari = L.saring(R.kontainer, { ...f, q: R.kontainer[0].doNo.toLowerCase() }, 14);
  assert.ok(cari.length >= 1 && cari.some((k) => k.id === R.kontainer[0].id));
  assert.equal(L.saring(R.kontainer, { ...f, q: 'tidak-ada-xyz' }, 14).length, 0);
});
test('rentang 3 bulan: tanggal sebelum batasMulai memicu dialog; chip cepat tidak melewati batas', () => {
  assert.ok(L.terlaluAwal('2026-06-01', R.batasMulai));
  assert.ok(!L.terlaluAwal(R.batasMulai, R.batasMulai) && !L.terlaluAwal('', R.batasMulai));
  assert.equal(L.awalSetahun(SEKARANG), '2025-12-22');
  const rt = { dari: '2026-01-01', sampai: '2026-02-01' };
  assert.equal(L.terlaluAwal('2026-03-01', '2026-01-01', rt, SEKARANG), true); // celah
  assert.equal(L.terlaluAwal('2026-01-15', '2026-01-01', rt, SEKARANG), false);
  assert.deepEqual(L.rentangAwalMinta('2026-07-01', '', SEKARANG), { dari: '2026-07-01', sampai: '2026-09-22' });
  assert.deepEqual(L.rentangAwalMinta('2020-01-01', '2026-03-01', SEKARANG), { dari: '2025-12-22', sampai: '2026-03-01' });
  assert.equal(L.rentangSah('2025-12-22', '2026-12-22', SEKARANG), true);
  for (const [a, b] of [['2025-12-21', '2026-01-01'], ['2026-02-01', '2026-01-01'], ['2026-01-01', '2026-12-23'], ['', '2026-01-01']]) assert.equal(L.rentangSah(a, b, SEKARANG), false, a + b);
  const c = L.tanggalCepat('90', R.batasMulai, SEKARANG);
  assert.ok(!L.terlaluAwal(c.d1, R.batasMulai));
});
test('grafik: hari 14 bin, minggu 8, bulan; In dan Out terhitung dan bar bisa dipakai menyaring', () => {
  for (const g of ['hari', 'minggu', 'bulan']) {
    const gr = L.hitungGrafik(R.kontainer, g, { batasMulai: R.batasMulai, sekarang: SEKARANG });
    assert.equal(gr.length, L.jumlahBin(g, R.batasMulai, SEKARANG), g);
    assert.ok(gr.every((b) => b.masuk >= 0 && b.keluar >= 0));
  }
  const gr = L.hitungGrafik(R.kontainer, 'hari', { batasMulai: R.batasMulai, sekarang: SEKARANG });
  const b = gr[gr.length - 1];
  const dalam = R.kontainer.filter((k) => L.dalamBin(k.masuk, b.bin)).length;
  assert.equal(dalam, b.masuk);
  const f = L.saring(R.kontainer, { ...L.filterKosong(), per: { g: 'hari', j: gr.length - 1, w: 'm', bin: b.bin } }, 14);
  assert.equal(f.length, dalam);
});
test('kartu angka: di depo, keluar 30 hari, lewat batas (impor), rata-rata lama di depo', () => {
  const kp = L.hitungKpi(R.kontainer, 14, SEKARANG);
  const depo = R.kontainer.filter((k) => k.kelompok === 'depo');
  assert.equal(kp.depo, depo.length);
  assert.equal(kp.lewat, depo.filter((k) => L.lewatBatas(k, 14)).length);
  assert.ok(kp.keluar30 >= 0);
  assert.ok(Math.abs(kp.rata - depo.reduce((a, k) => a + k.hari, 0) / depo.length) < 0.06);
});
test('ZIP: maksimal 20 kontainer; folder per kontainer berurut nomor; nama berkas aman', () => {
  assert.ok(L.bolehZip(1) && L.bolehZip(20) && !L.bolehZip(0) && !L.bolehZip(21));
  const n = L.namaBerkasZip(0, { nomor: 'ABCU1000031' }, 'foto-masuk', 0, { sisi: 'trukDepan', path: 'a/b/x.JPG' });
  assert.equal(n, '01_ABCU1000031/foto-masuk/01-trukdepan.jpg');
  const d = L.namaBerkasZip(1, { nomor: 'ABCU1000039' }, 'dokumen', 1, { judul: '../Bon Muat/<x>', path: 'p/q.pdf' });
  assert.match(d, /^02_ABCU1000039\/dokumen\/02-[a-z0-9-]+\.pdf$/);
  assert.doesNotMatch(d, /\.\.|<|>/);
});
test('Excel: lembar, preset kolom Ringkas < Standar < Lengkap, baris kuning untuk impor lewat batas', () => {
  const t = (k, v = {}) => k + JSON.stringify(v), fmt = (x) => x;
  const r = (preset) => susunExcel({ kontainer: R.kontainer, batas: 14, batasMulai: R.batasMulai, preset, customer: 'PT Contoh Satu', t, fmt, bhs: 'id', sekarang: SEKARANG });
  const [a, b, c] = ['ringkas', 'standar', 'lengkap'].map((p) => kolomPreset(p).length);
  assert.ok(a < b && b < c, `${a} ${b} ${c}`);
  const x = r('standar');
  assert.equal(x.argumen.lembar.length, 3);
  assert.equal(x.jumlah.depo + x.jumlah.keluar, R.kontainer.length);
  const kunci = kolomPreset('ringkas').map((k) => k.kunci);
  for (const id of ['nomor', 'status', 'masuk', 'pemilik']) assert.ok(kunci.includes(id), id);
  const depoLembar = x.argumen.lembar[0];
  assert.ok(JSON.stringify(depoLembar).includes('lihat.xl.'));
});
test('PDF: hanya kontainer di depo, dikelompokkan per consignee dengan subtotal; nomor sementara', () => {
  const t = (k, v = {}) => k + JSON.stringify(v), fmt = (x) => x;
  const d = susunPdf({ kontainer: R.kontainer, batas: 14, customer: 'PT Contoh Satu', t, fmt, sekarang: SEKARANG });
  const jumlah = d.grup.reduce((a, g) => a + g.baris.length, 0);
  assert.equal(jumlah, R.kontainer.filter((k) => k.kelompok === 'depo').length);
  const nama = d.grup.map((g) => g.nama);
  assert.deepEqual(nama, [...nama].sort((x, y) => x.localeCompare(y)));
  assert.match(nomorDokumen(SEKARANG), /^\d{4}-\d{4}\/DPO\/[IVX]+\/2026$/);
  assert.ok(periodeExcel(R.kontainer.filter((k) => k.kelompok === 'depo'), R.batasMulai, SEKARANG));
});
test('periode Excel: disetujui = awal jendela; selain itu max(awal jendela, min(1 Jan, masuk terlama di depo)); akhir hari ini', () => {
  const dp = (...m) => m.map((masuk) => ({ masuk }));
  assert.deepEqual(periodeExcel(dp('2025-11-01'), '2025-06-01', SEKARANG, true), { awal: '2025-06-01', akhir: '2026-12-22', mundur: false, disetujui: true });
  assert.equal(periodeExcel(dp('2025-11-01', '2026-02-02'), '2025-06-01', SEKARANG).awal, '2025-11-01'); // mundur ke yang terlama di depo
  assert.equal(periodeExcel(dp('2025-11-01'), '2025-06-01', SEKARANG).mundur, true);
  assert.equal(periodeExcel(dp('2025-03-01'), '2025-06-01', SEKARANG).awal, '2025-06-01'); // tidak mundur melewati awal jendela
  assert.equal(periodeExcel([], '2025-06-01', SEKARANG).awal, '2026-01-01'); // tanpa kontainer di depo: 1 Januari
  assert.equal(periodeExcel(dp('2026-11-14'), '2026-09-22', SEKARANG).awal, '2026-09-22'); // jendela 3 bulan lebih baru dari 1 Januari
  assert.equal(periodeExcel(dp('2026-11-14'), '2026-09-22', SEKARANG).mundur, false);
});
test('Excel: sheet Sudah keluar hanya yang keluar dalam periode, Di depo semuanya; disetujui memperluas periode ke awal jendela', () => {
  const t = (k, v = {}) => k + JSON.stringify(v), fmt = (x) => x, depoTua = { id: 'd', nomor: 'ABCU9999990', kelompok: 'depo', status: 'in', masuk: '2025-11-01', hari: 416, arah: 'imp', pemilik: 'PT Contoh', kondisi: false };
  const keluar = (id, tgl) => ({ id, nomor: 'ABCU88888' + id, kelompok: 'keluar', status: 'out', masuk: '2025-07-01', keluar: tgl, hari: 10, arah: 'exp', pemilik: 'PT Contoh' });
  const kontainer = [depoTua, keluar('1', '2025-08-15'), keluar('2', '2025-12-20'), keluar('3', '2026-03-01')];
  const r = (disetujui, batasMulai) => susunExcel({ kontainer, batas: 14, batasMulai, disetujui, preset: 'standar', customer: 'PT Contoh', t, fmt, bhs: 'id', sekarang: SEKARANG });
  let x = r(false, '2025-06-01'); // awal mundur ke 1 Nov 2025 (masuk terlama di depo): yang keluar Agustus 2025 tidak ikut
  assert.equal(x.periode.awal, '2025-11-01'); assert.equal(x.jumlah.depo, 1); assert.equal(x.jumlah.keluar, 2);
  assert.equal(x.argumen.lembar[0].baris.length, 1); assert.equal(x.argumen.lembar[1].baris.length, 2);
  x = r(true, '2025-06-01'); // disetujui: awal = batasMulai, semuanya masuk
  assert.equal(x.periode.awal, '2025-06-01'); assert.equal(x.jumlah.keluar, 3);
  assert.match(JSON.stringify(x.argumen.ringkasan.baris[1]), /lihat\.xl\.rs\.disetujui/);
});
test('batasHari dari server dipakai konsisten: KPI, panel lama inap, baris kuning Excel, tanda PDF', () => {
  const t = (k, v = {}) => k + JSON.stringify(v), fmt = (x) => x;
  const hitung = (b) => {
    const r = L.petaRespons(dataMentah(SEKARANG, { batasHari: b }), SEKARANG), n = L.hitungKpi(r.kontainer, r.batasHari, SEKARANG).lewat;
    const kuning = susunExcel({ kontainer: r.kontainer, batas: r.batasHari, batasMulai: r.batasMulai, preset: 'standar', customer: 'X', t, fmt, bhs: 'id', sekarang: SEKARANG }).argumen.lembar[0].baris.filter((x) => x._lewat).length;
    const pdf = susunPdf({ kontainer: r.kontainer, batas: r.batasHari, customer: 'X', t, fmt, sekarang: SEKARANG }).grup.flatMap((g) => g.baris).filter((x) => x._lewat).length;
    const lama = L.ringkasLama(r.kontainer, r.batasHari).find((x) => x[0] === 'c')[1];
    assert.equal(r.batasHari, b); assert.deepEqual([kuning, pdf], [n, n], 'batas ' + b);
    assert.equal(lama, r.kontainer.filter((k) => k.kelompok === 'depo' && k.hari > b).length); // panel lama inap: semua arah di depo, batas sama
    return n;
  };
  assert.ok(hitung(14) > hitung(21)); // batas lain per customer mengubah hasil
  assert.equal(L.petaRespons({ ok: true, customer: { nama: 'X', batasHari: 30 }, kontainer: [] }).batasHari, 30);
  assert.equal(L.petaRespons({ ok: true, customer: { nama: 'X' }, batasHari: 0, kontainer: [] }).batasHari, 14); // nilai tak sah jatuh ke bawaan
});
test('tautan unduh: kedaluwarsa dari server; diminta ulang bila sisa < 60 detik; selain https ditolak', () => {
  const sk = 1_000_000;
  const u = L.petaUnduh({ ok: true, url: 'https://contoh.example/x', kedaluwarsa: sk + 300000 }, false, sk);
  assert.equal(u.kedaluwarsa, sk + 300000);
  assert.ok(L.urlMasihBerlaku(u, sk + 200000) && !L.urlMasihBerlaku(u, sk + 245000) && !L.urlMasihBerlaku(u, sk + 400000) && !L.urlMasihBerlaku(undefined));
  assert.equal(L.petaUnduh({ ok: true, url: 'https://contoh.example/x' }, false, sk).kedaluwarsa, sk + 240000); // server lama tanpa field
  assert.throws(() => L.petaUnduh({ ok: true, url: 'http://contoh.example/x' }), (e) => L.jenisGalat(e) === 'tidakberlaku');
  const b = L.petaBerkasBanyak({ ok: true, berkas: [{ id: 'a', path: 'p/1', url: 'https://contoh.example/1' }, { id: 'a', path: 'p/2', url: 'javascript:1' }], kedaluwarsa: sk + 1, terpotong: true }, false, sk);
  assert.deepEqual([...b.peta.keys()], ['p/1']); assert.equal(b.kedaluwarsa, sk + 1); assert.equal(b.terpotong, true);
  assert.equal(L.petaBerkasBanyak({ ok: true, berkas: [] }, false, sk).terpotong, false);
});
test('sumber: tanpa innerHTML/insertAdjacentHTML di komponen halaman tautan, tanpa on*= dan tanpa warna tetap di CSS komponen', () => {
  for (const f of readdirSync('public/js').filter((x) => /^lihat.*\.js$/.test(x))) {
    const s = readFileSync('public/js/' + f, 'utf8');
    assert.doesNotMatch(s, /\.(innerHTML|outerHTML)\s*=|insertAdjacentHTML|document\.write|eval\(/, f);
    assert.doesNotMatch(s, /\bon[a-z]+\s*=\s*["'`]/i, f);
  }
});
test('lihat.css: warna komponen hanya lewat variabel tema (hex/rgb hanya di blok tema, mask, dan cetak)', () => {
  const css = readFileSync('public/css/lihat.css', 'utf8').split('\n');
  const cetak = css.findIndex((l) => l.startsWith('@media print'));
  css.slice(0, cetak).forEach((l, i) => {
    if (/^(body\.lihat\{|:root\[data-theme=|@media\(prefers-color-scheme)/.test(l)) return;
    assert.doesNotMatch(l.replace(/mask-image:[^;}]*/g, ''), /#[0-9a-fA-F]{3,8}\b|rgba?\(/, `lihat.css baris ${i + 1}`);
  });
});

test('alasan galat server, penanda perangkat, filter importir', () => {
  const g = (alasan) => L.jenisGalat({ code: 'functions/permission-denied', details: { alasan } });
  for (const a of ['batas-perangkat', 'perlu-kode', 'kode-salah', 'kode-habis', 'email-belum-aktif', 'kirim-gagal']) assert.equal(g(a), a);
  const p = L.buatPenanda(); assert.equal(p.length, 43); assert.ok(L.penandaSah(p)); assert.notEqual(p, L.buatPenanda()); assert.equal(L.penandaSah('pendek'), false);
  const d = [{ pemilik: 'PT Beta', kelompok: 'depo' }, { pemilik: 'PT Alfa', kelompok: 'depo' }, { pemilik: '', kelompok: 'depo' }, { pemilik: 'PT Beta', kelompok: 'depo' }];
  assert.deepEqual(L.daftarImportir(d), ['PT Alfa', 'PT Beta']);
  assert.equal(L.saring(d, { ...L.filterKosong(), im: 'PT Beta' }, 14).length, 2);
});

// ---- pelindung biaya (docs/kesepakatan/pelindung-biaya-tautan.md) ----
test('galat saklar dan App Check punya pesan sendiri, bukan "tautan tidak berlaku"', () => {
  assert.equal(L.jenisGalat({ code: 'functions/unavailable', details: { alasan: 'saklar' } }), 'saklar');
  assert.equal(L.jenisGalat({ code: 'functions/unauthenticated' }), 'verifikasi');
  for (const k of ['lihat.galat.saklar', 'lihat.galat.verifikasi']) assert.ok(K.id[k] && K.en[k], k);
});
test('App Check: dipasang di halaman tautan, CSP /lihat mengizinkan reCAPTCHA tanpa melonggarkan halaman lain', () => {
  const api = readFileSync('public/js/lihat-api.js', 'utf8');
  assert.match(api, /initializeAppCheck\(app, /);
  assert.match(api, /ReCaptchaEnterpriseProvider\(KUNCI_APPCHECK\)/);
  const fb = JSON.parse(readFileSync('firebase.json', 'utf8')).hosting.headers;
  const csp = (h, n) => h.headers.find((x) => x.key === 'Content-Security-Policy').value.split(';').map((s) => s.trim()).find((s) => s.startsWith(n + ' '));
  const lihat = fb.find((h) => h.source === '/lihat{,.html}');
  assert.match(csp(lihat, 'script-src'), /https:\/\/www\.google\.com\/recaptcha\//);
  assert.match(csp(lihat, 'frame-src'), /recaptcha/);
  assert.match(csp(lihat, 'connect-src'), /content-firebaseappcheck\.googleapis\.com/);
  assert.doesNotMatch(csp(lihat, 'script-src'), /unsafe-inline|unsafe-eval/);
  assert.doesNotMatch(csp(fb[0], 'script-src'), /recaptcha/);
});
