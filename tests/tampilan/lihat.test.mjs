import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { KAMUS_LIHAT as K } from '../../public/js/kamus-lihat.js';
import * as L from '../../public/js/lihat-logika.js';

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
test('lihat.html dan lihat.js hanya memakai kunci kamus yang ada', () => {
  for (const m of HTML.matchAll(/data-i18n(?:-ph|-aria)?="([^"]+)"/g)) assert.ok(K.id[m[1]], 'html: ' + m[1]);
  for (const m of (JS + readFileSync('public/js/lihat-logika.js', 'utf8')).matchAll(/["'](lihat\.[a-zA-Z.]+)["']/g)) {
    if (m[1].endsWith('.')) continue; // awalan kunci dinamis
    assert.ok(K.id[m[1]], 'js: ' + m[1]);
  }
  for (const a of ['lihat.status.in', 'lihat.status.plan', 'lihat.status.out', 'lihat.galat.tidakberlaku', 'lihat.galat.jaringan', 'lihat.galat.terlalu', 'lihat.galat.umum', 'lihat.kosong.depo', 'lihat.kosong.keluar', 'lihat.arahfoto.masuk', 'lihat.arahfoto.keluar', 'lihat.isi.FCL', 'lihat.isi.MTY', 'lihat.arah.imp', 'lihat.arah.exp', 'lihat.arah.dom']) assert.ok(K.id[a], a);
  for (const s of ['depan', 'belakang', 'kiri', 'kanan', 'atas', 'bawah', 'trukDepan', 'trukSamping', 'tambahan']) assert.ok(K.id['lihat.sisi.' + s], s);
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
test('petaKontainer: hanya kolom aman; HP, sopir, biaya tidak ikut walau dikirim', () => {
  const k = L.petaKontainer({ id: 'x1', nomor: 'ABCU1000031', ukuran: 20, tipe: 'DRY', isi: 'FCL', arah: 'imp', status: 'in', tglMasuk: '2026-12-01', tglKeluar: null, nFotoMasuk: 6, nFotoKeluar: 2, nDokumen: 1, hp: '0800', sopir: 'Budi', biaya: 99, lapKrani: 'x' }, new Date('2026-12-21T05:00:00Z'));
  assert.deepEqual(Object.keys(k).sort(), ['arah', 'bl', 'hari', 'id', 'isi', 'kelompok', 'nDokumen', 'nFoto', 'nomor', 'pemilik', 'seal', 'status', 'tglKeluar', 'tglMasuk', 'tipe', 'ukuran'].sort());
  assert.equal(k.nFoto, 8);
  assert.equal(k.hari, 21); // 1 s.d. 21 Des, hari masuk dihitung 1
  assert.equal(k.kelompok, 'depo');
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
