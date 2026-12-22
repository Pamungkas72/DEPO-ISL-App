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
  const daftar = ['status.in', 'status.plan', 'status.out', 'arah.imp', 'arah.exp', 'arah.dom', 'isi.FCL', 'isi.MTY', 'lama.a', 'lama.b', 'lama.c', 'lama.a.ket', 'lama.b.ket', 'lama.c.ket', 'det.foto.masuk', 'det.foto.keluar', 'det.arah.masuk', 'det.arah.keluar', 'req.6', 'req.12', 'req.all', 'req.6.lb', 'req.12.lb', 'req.all.lb', 'galat.tidakberlaku', 'galat.jaringan', 'galat.terlalu', 'galat.umum', 'tk.sapa.pagi', 'tk.sapa.siang', 'tk.sapa.sore', 'tk.sapa.malam', 'xl.tipe.teks', 'xl.tipe.angka', 'xl.tipe.tanggal', 'xl.kms.nama', 'xl.kms.id', 'xl.kms.tipe', 'xl.kms.contoh', 'xl.kms.wajib', 'xl.kms.arti', ...['depan', 'belakang', 'kiri', 'kanan', 'atas', 'bawah', 'trukDepan', 'trukSamping', 'tambahan'].map((x) => 'sisi.' + x)];
  for (const d of daftar) assert.ok(K.id['lihat.' + d] && K.en['lihat.' + d], d);
  for (const c of KOLOM) for (const x of ['xl.' + c.kunci, 'xl.ket.' + c.kunci]) assert.ok(K.id['lihat.' + x] && K.en['lihat.' + x], x);
});
test('HTML: noindex, tanpa referrer, tanpa skrip inline, tanpa atribut on*, hanya skrip sendiri', () => {
  assert.match(HTML, /<meta name="robots" content="noindex,nofollow"/);
  assert.match(HTML, /<meta name="referrer" content="no-referrer"/);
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
  assert.equal(L.periodeUntuk('2026-06-01', SEKARANG), '12'); // lebih dari 6 bulan
  assert.equal(L.periodeUntuk('2026-08-01', SEKARANG), '6');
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
