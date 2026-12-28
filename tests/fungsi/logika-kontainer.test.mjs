import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sha256 } from '../../functions/logika.js';
import * as L from '../../functions/logika-kontainer.js';

const gagal = (f, pola) => assert.throws(f, (e) => e instanceof L.GalatInput && (!pola || pola.test(e.message)));
const dasar = { customerId: 'CUST_A', consignee: 'PT Contoh', ukuran: 20, isi: 'FCL', arah: 'imp', seal: 'S1' };

test('nomor kontainer: 4 huruf + 7 angka, spasi/strip dibuang, huruf besar', () => {
  assert.equal(L.normalisasiNomor('abcu 100003 1'), 'ABCU1000031');
  assert.equal(L.normalisasiNomor('ABCU-1000031'), 'ABCU1000031');
  for (const x of ['ABC1000031', 'ABCU100003', 'ABCU10000311', '1234ABCDEFG', '', null, undefined, 5]) assert.equal(L.normalisasiNomor(x), null);
});
test('tanggal dan jam: Asia/Jakarta UTC+7; lama tinggal = selisih + 1', () => {
  assert.deepEqual(L.wib(new Date('2026-12-21T18:30:00Z')), { tgl: '2026-12-22', jam: '01:30', yymm: '2612' });
  assert.equal(L.stempelWib('2026-12-22', '01:30').toISOString(), '2026-12-21T18:30:00.000Z');
  assert.equal(L.stempelWib('2026-13-01', '01:30'), null);
  assert.equal(L.tglSah('2026-02-30'), false); assert.equal(L.tglSah('2026-02-28'), true); assert.equal(L.jamSah('24:00'), false); assert.equal(L.jamSah('23:59'), true);
  assert.equal(L.lamaTinggal('2026-12-01', '2026-12-01'), 1); assert.equal(L.lamaTinggal('2026-12-01', '2026-12-15'), 15);
});
test('teks: dipotong spasi, panjang dibatasi, karakter kontrol ditolak', () => {
  assert.equal(L.bersih('  a  ', { maks: 5 }), 'a');
  gagal(() => L.bersih('x'.repeat(6), { maks: 5 })); gagal(() => L.bersih('', { min: 1, maks: 5 })); gagal(() => L.bersih(5, { maks: 5 })); gagal(() => L.bersih('a\u0000b', { maks: 5 }));
  assert.equal(L.bersih(null, { maks: 5 }), '');
});
test('catat masuk: bersama + item digabung, bawaan terisi, HP dipisah dari dokumen utama', () => {
  const sekarang = new Date('2026-12-22T03:00:00Z');
  const v = L.validasiMasuk({ bersama: { ...dasar, hp: '+62 812-3456-7890', sopir: 'Sopir Contoh', nopol: 'b 1 abc' }, items: [{ nomor: 'abcu1000031' }, { nomor: 'ABCU1000049', ukuran: 40, tipe: 'hq' }] }, sekarang);
  assert.equal(v.status, 'in'); assert.equal(v.items.length, 2);
  const [a, b] = v.items;
  assert.equal(a.doc.nomor, 'ABCU1000031'); assert.equal(a.doc.tipe, 'DRY'); assert.equal(b.doc.tipe, 'HQ'); assert.equal(b.doc.ukuran, 40);
  assert.equal(a.doc.nopolMasuk, 'B 1 ABC'); assert.equal(a.doc.tglMasuk, '2026-12-22'); assert.equal(a.doc.jamMasuk, '10:00');
  assert.equal('hp' in a.doc, false); assert.equal(a.pribadi.hp, '081234567890'); assert.deepEqual(a.pribadi, b.pribadi);
  assert.equal(a.doc.kc, 0); assert.equal(a.doc.nopolKeluar, ''); assert.equal(a.doc.dg, false);
});
test('catat masuk: rencana dan masuk boleh tanpa seal, jam kosong; customerNama atau customerId', () => {
  const r = L.validasiMasuk({ bersama: { ...dasar, seal: '', status: 'plan' }, items: [{ nomor: 'ABCU1000031' }] });
  assert.equal(r.status, 'plan'); assert.equal(r.items[0].doc.jamMasuk, '');
  assert.equal(L.validasiMasuk({ bersama: { ...dasar, seal: '' }, items: [{ nomor: 'ABCU1000031' }] }).items[0].doc.seal, '');
  const { customerId, ...tanpa } = dasar;
  assert.equal(L.validasiMasuk({ bersama: { ...tanpa, customerNama: 'PT Contoh' }, items: [{ nomor: 'ABCU1000031' }] }).items[0].customerNama, 'PT Contoh');
  gagal(() => L.validasiMasuk({ bersama: tanpa, items: [{ nomor: 'ABCU1000031' }] }), /customer/);
  assert.equal(L.validasiMasuk({ bersama: { ...dasar, customerNama: 'Abaikan' }, items: [{ nomor: 'ABCU1000031' }] }).items[0].customerNama, null);
});
test('catat masuk: penolakan (nomor dobel, batas 30, status, tipe data, tanggal depan, kc)', () => {
  const m = (b, items) => () => L.validasiMasuk({ bersama: { ...dasar, ...b }, items });
  gagal(m({}, [{ nomor: 'ABCU1000031' }, { nomor: 'abcu1000031' }]), /dobel/);
  gagal(m({}, Array.from({ length: 31 }, (_, i) => ({ nomor: `TEST${1000000 + i}` }))), /1-30/);
  gagal(m({}, [])); gagal(m({ status: 'out' }, [{ nomor: 'ABCU1000031' }])); gagal(m({ dg: 'ya' }, [{ nomor: 'ABCU1000031' }]));
  gagal(m({ tglMasuk: '2999-01-01' }, [{ nomor: 'ABCU1000031' }]), /masa depan/); gagal(m({ isi: 'XXX' }, [{ nomor: 'ABCU1000031' }])); gagal(m({ arah: 'x' }, [{ nomor: 'ABCU1000031' }]));
  gagal(m({}, [{ nomor: 'ABCU100003' }])); gagal(m({}, [{}])); gagal(() => L.validasiMasuk(null)); gagal(() => L.validasiMasuk({ bersama: [], items: [{}] }));
  assert.equal(L.validasiMasuk({ bersama: { ...dasar, kc: 3 }, items: [{ nomor: 'ABCU1000031' }] }).items[0].doc.kc, 0); // kc tidak bisa diisi saat masuk
});
test('ubah: hanya daftar putih; status, viewerIds, hitungan diabaikan; diff dan konsistensi tanggal', () => {
  gagal(() => L.validasiUbah({ patch: { status: 'out', viewerIds: ['X'], nFotoMasuk: 3 } }), /tidak ada/);
  gagal(() => L.validasiUbah({ patch: [] })); gagal(() => L.validasiUbah({})); gagal(() => L.validasiUbah({ patch: { kc: 9 } })); gagal(() => L.validasiUbah({ patch: { beda: null } }));
  const v = L.validasiUbah({ patch: { lokasi: ' A-01 ', hp: '08123456789', status: 'out', beda: { catatan: 'Seal beda' } } });
  assert.deepEqual(v.patch, { lokasi: 'A-01', hp: '08123456789' }); assert.equal(v.beda, 'Seal beda');
  const lama = { status: 'in', tglMasuk: '2026-12-01', jamMasuk: '08:00', lokasi: 'B', consignee: 'X' };
  const { baru, diff } = L.terapkanUbah(lama, { lokasi: 'A-01', consignee: 'X', hp: '08123456789' });
  assert.deepEqual(baru, { lokasi: 'A-01' }); assert.deepEqual(diff.lokasi, { dari: 'B', ke: 'A-01' }); assert.deepEqual(diff.hp, { diubah: true }); assert.equal('consignee' in diff, false);
  const t = L.terapkanUbah(lama, { tglMasuk: '2026-12-02', jamMasuk: '09:30' });
  assert.equal(t.baru.masukAt.toISOString(), '2026-12-02T02:30:00.000Z');
  gagal(() => L.terapkanUbah(lama, { tglKeluar: '2026-12-05' }), /sudah keluar/);
  gagal(() => L.terapkanUbah({ ...lama, status: 'out', tglKeluar: '2026-12-05' }, { tglKeluar: '2026-11-30' }), /sebelum/);
  gagal(() => L.terapkanUbah(lama, { tglMasuk: '' }), /wajib/);
});
test('keluar: ids unik 1-30, nopol wajib, tanggal tidak di masa depan, bon maks 2 kontainer', () => {
  const s = new Date('2026-12-22T03:00:00Z');
  const v = L.validasiKeluar({ ids: ['a1', 'b2', 'c3'], nopolKeluar: 'b 9999 zz', tujuan: ' Pelabuhan Contoh ', petugas: 'P' }, s);
  assert.equal(v.nopolKeluar, 'B 9999 ZZ'); assert.equal(v.tglKeluar, '2026-12-22'); assert.equal(v.jamKeluar, '10:00'); assert.equal(v.tujuan, 'Pelabuhan Contoh'); assert.equal(v.keluarAt, s);
  assert.equal(L.validasiKeluar({ ids: ['a1'], nopolKeluar: 'B 1 A', tglKeluar: '2026-12-20' }, s).jamKeluar, '00:00');
  gagal(() => L.validasiKeluar({ ids: ['a1', 'a1'], nopolKeluar: 'B 1 A' }, s)); gagal(() => L.validasiKeluar({ ids: [], nopolKeluar: 'B 1 A' }, s));
  gagal(() => L.validasiKeluar({ ids: ['a1'], nopolKeluar: '' }, s)); gagal(() => L.validasiKeluar({ ids: ['a1'], nopolKeluar: '<script>' }, s));
  gagal(() => L.validasiKeluar({ ids: ['a1'], nopolKeluar: 'B 1 A', tglKeluar: '2026-12-30' }, s)); gagal(() => L.validasiKeluar({ ids: ['a/b'], nopolKeluar: 'B 1 A' }, s));
  assert.deepEqual(L.kelompokBon([1, 2, 3, 4, 5]), [[1, 2], [3, 4], [5]]); assert.equal(L.formatBon('2612', 7), 'BM-2612-0007');
});
test('lampiran: path harus di kontainer itu, ekstensi sesuai jenis; foto: arah/sisi; dokumen: judul', () => {
  const foto = { jenis: 'foto', arah: 'masuk', sisi: 'depan', path: 'containers/ct1/photos/abcdefgh12.jpg', diambilPada: '2026-12-20T03:00:00Z' };
  const v = L.validasiLampiran(foto, 'ct1'); assert.equal(v.sisi, 'depan'); assert.ok(v.diambilPada instanceof Date); assert.equal(v.sha256, null);
  for (const s of L.SISI) L.validasiLampiran({ ...foto, sisi: s }, 'ct1');
  gagal(() => L.validasiLampiran(foto, 'ct2')); gagal(() => L.validasiLampiran({ ...foto, path: 'containers/ct1/photos/../docs/abcdefgh12.jpg' }, 'ct1'));
  gagal(() => L.validasiLampiran({ ...foto, path: 'containers/ct1/photos/abcdefgh12.pdf' }, 'ct1')); gagal(() => L.validasiLampiran({ ...foto, sisi: 'langit' }, 'ct1'));
  gagal(() => L.validasiLampiran({ ...foto, arah: 'x' }, 'ct1')); gagal(() => L.validasiLampiran({ ...foto, sha256: 'xyz' }, 'ct1')); gagal(() => L.validasiLampiran({ ...foto, diambilPada: '1990-01-01' }, 'ct1'));
  gagal(() => L.validasiLampiran({ ...foto, diambilPada: '2999-01-01T00:00:00Z' }, 'ct1')); gagal(() => L.validasiLampiran({ ...foto, jenis: 'video' }, 'ct1'));
  const dok = { jenis: 'dokumen', path: 'containers/ct1/docs/abcdefgh12.pdf', judul: 'Surat jalan' };
  assert.equal(L.validasiLampiran(dok, 'ct1').judul, 'Surat jalan'); assert.equal(L.validasiLampiran(dok, 'ct1').nama, 'abcdefgh12.pdf');
  gagal(() => L.validasiLampiran({ ...dok, judul: '' }, 'ct1')); gagal(() => L.validasiLampiran({ ...dok, judul: 'x'.repeat(81) }, 'ct1')); gagal(() => L.validasiLampiran({ ...dok, path: 'containers/ct1/docs/abcdefgh12.exe' }, 'ct1'));
  assert.equal(L.idLampiran('p', sha256).length, 32); assert.equal(L.idLampiran('p', sha256), L.idLampiran('p', sha256));
});
test('metadata berkas: foto < 1 MB JPEG/WebP; dokumen <= 4 MB PDF/JPEG/PNG', () => {
  assert.equal(L.cekBerkas('foto', { size: 1000, contentType: 'image/jpeg' }), null);
  assert.equal(L.cekBerkas('foto', { size: 1000, contentType: 'image/webp' }), null);
  assert.ok(L.cekBerkas('foto', { size: 1024 * 1024, contentType: 'image/jpeg' })); assert.ok(L.cekBerkas('foto', { size: 1000, contentType: 'image/png' })); assert.ok(L.cekBerkas('foto', { size: 0, contentType: 'image/jpeg' }));
  assert.equal(L.cekBerkas('dokumen', { size: 4 * 1024 * 1024, contentType: 'application/pdf' }), null);
  assert.ok(L.cekBerkas('dokumen', { size: 4 * 1024 * 1024 + 1, contentType: 'application/pdf' })); assert.ok(L.cekBerkas('dokumen', { size: 10, contentType: 'text/html' })); assert.ok(L.cekBerkas('dokumen', {}));
});
test('laporan krani, kegiatan, berita acara', () => {
  assert.deepEqual(L.validasiLaporanKrani({ kurang: ['foto', 'foto'], rusak: true, catatan: ' Penyok ' }), { kurang: ['foto'], rusak: true, catatan: 'Penyok' });
  gagal(() => L.validasiLaporanKrani({ kurang: [], rusak: false })); gagal(() => L.validasiLaporanKrani({ kurang: ['bensin'] })); gagal(() => L.validasiLaporanKrani({ kurang: ['foto'], rusak: 'ya' })); gagal(() => L.validasiLaporanKrani(null));
  assert.deepEqual(L.validasiKegiatan({ jenis: 'strip', tanggal: '2026-12-22' }, true), { jenis: 'strip', cara: '', tanggal: '2026-12-22', catatan: '' });
  assert.equal(L.validasiKegiatan({ jenis: 'stuff', cara: 'c2c', tanggal: '2026-12-22' }, true).cara, 'c2c');
  gagal(() => L.validasiKegiatan({ jenis: 'strip', cara: 'x', tanggal: '2026-12-22' }, true)); gagal(() => L.validasiKegiatan({ jenis: 'bongkar', tanggal: '2026-12-22' }, true)); gagal(() => L.validasiKegiatan({ jenis: 'strip', tanggal: 'kemarin' }, true));
  assert.deepEqual(L.validasiKegiatan({ status: 'run' }, false), { status: 'run' }); gagal(() => L.validasiKegiatan({ status: 'batal' }, false));
  assert.deepEqual(L.validasiBeritaAcara({ jenis: 'DT', ket: 'Penyok' }), { jenis: 'DT', ket: 'Penyok' });
  gagal(() => L.validasiBeritaAcara({ jenis: 'TERLALUPANJANG', ket: 'Penyok' })); gagal(() => L.validasiBeritaAcara({ jenis: 'DT', ket: 'x'.repeat(301) })); gagal(() => L.validasiBeritaAcara({ jenis: 'DT', ket: '' }));
});
test('tautan: token 43 karakter acak; komentar dan bentuk publik tanpa data pribadi', () => {
  const a = L.buatToken(), b = L.buatToken();
  assert.equal(a.length, 43); assert.notEqual(a, b); assert.ok(L.tokenSah(a));
  for (const x of ['', 'pendek', 'x'.repeat(44), 'x'.repeat(42) + '!', null, 5, undefined]) assert.equal(L.tokenSah(x), false);
  assert.deepEqual(L.validasiKomentar({ nama: ' Budi ', kontak: 'budi@contoh.test', teks: 'Mohon dicek' }), { nama: 'Budi', kontak: 'budi@contoh.test', teks: 'Mohon dicek' });
  gagal(() => L.validasiKomentar({ nama: 'B', kontak: 'x@y.zz', teks: 'ok ok' })); gagal(() => L.validasiKomentar({ nama: 'Budi', kontak: 'x@y.zz', teks: 'x'.repeat(1001) })); gagal(() => L.validasiKomentar(null));
  const p = L.bentukPublik('id1', { nomor: 'ABCU1000031', hp: '0812', sopir: 'S', lapKrani: { a: 1 }, catatan: 'internal', viewerIds: ['X'], customerId: 'X', status: 'in', srepo: true, bonMuat: {}, beda: {} });
  assert.equal(p.id, 'id1'); assert.equal(p.nomor, 'ABCU1000031'); assert.equal(p.status, 'in');
  for (const k of ['hp', 'sopir', 'lapKrani', 'catatan', 'viewerIds', 'customerId', 'srepo', 'bonMuat', 'beda']) assert.equal(k in p, false, k);
});
test('jadwal laporan: bentuk, batas jam/penerima/masa tautan, normalisasi', () => {
  const j = { tipe: 'customer', customerId: 'C1', frekuensi: 'harian', jam: ['17:00', '08:00', '08:00'], penerima: ['PIC@Contoh.test'] };
  const v = L.validasiJadwal(j);
  assert.deepEqual(v.jam, ['08:00', '17:00']); assert.deepEqual(v.penerima, ['pic@contoh.test']); assert.deepEqual(v.hari, { mode: 'setiap' }); assert.equal(v.masaTautan, 7); assert.equal(L.validasiJadwal({ ...j, masaTautan: 1 }).masaTautan, 7); assert.equal(v.aktif, true); assert.equal(v.syarat, 'selalu');
  assert.equal(L.validasiJadwal({ ...j, tipe: 'kelompok', kelompok: 'Grup Contoh' }).kelompok, 'Grup Contoh');
  for (const b of [{ jam: [] }, { jam: Array(7).fill('08:00').map((x, i) => `0${i}:00`) }, { penerima: Array(6).fill('a@b.cc').map((x, i) => `u${i}@b.cc`) }, { penerima: ['x'] }, { penerima: undefined },
    { frekuensi: 'x' }, { tipe: 'x' }, { hari: { mode: 'tertentu', dow: [7] } }, { hari: { mode: 'rentang', dari: '2026-12-10', sampai: '2026-12-01' } }, { lampiran: ['doc'] }, { syarat: 'x' }]) gagal(() => L.validasiJadwal({ ...j, ...b }), undefined);
});
test('peran: krani < admin < head < admin_pusat = owner; customer tidak punya tingkat', () => {
  assert.ok(L.adaPeran('owner', 'head') && L.adaPeran('head', 'admin') && L.adaPeran('krani', 'krani') && L.adaPeran('admin_pusat', 'head'));
  assert.equal(L.adaPeran('krani', 'admin'), false); assert.equal(L.adaPeran('admin', 'head'), false); assert.equal(L.adaPeran('customer', 'krani'), false); assert.equal(L.adaPeran(undefined, 'krani'), false);
});
test('jendela 3 bulan: mundur bulan kalender (WIB), tanggal dipotong ke akhir bulan, rentang lama maks 1 tahun', () => {
  assert.equal(L.awalJendela(new Date('2026-12-22T03:00:00Z')), '2026-09-22');
  assert.equal(L.awalJendela(new Date('2026-12-22T18:00:00Z')), '2026-09-23'); // 01:00 WIB hari berikutnya
  assert.equal(L.awalJendela(new Date('2026-05-31T03:00:00Z')), '2026-02-28');
  assert.equal(L.awalJendela(new Date('2028-05-31T03:00:00Z')), '2028-02-29');
  assert.equal(L.awalJendela(new Date('2026-02-10T03:00:00Z')), '2025-11-10'); // lintas tahun
  const s = new Date('2026-12-22T03:00:00Z');
  assert.equal(L.awalSetahun(s), '2025-12-22');
  assert.deepEqual(L.gabungRentang(undefined, { dari: '2026-01-01', sampai: '2026-02-01' }), { dari: '2026-01-01', sampai: '2026-02-01' });
  assert.deepEqual(L.gabungRentang({ dari: '2026-01-01', sampai: '2026-02-01' }, { dari: '2025-12-30', sampai: '2026-01-15' }), { dari: '2025-12-30', sampai: '2026-02-01' });
  assert.deepEqual(L.gabungRentang({ dari: '2026-01-01', sampai: '2026-01-31' }, { dari: '2026-02-01', sampai: '2026-02-05' }), { dari: '2026-01-01', sampai: '2026-02-05' }); // bersambung
  assert.deepEqual(L.gabungRentang({ dari: '2026-01-01', sampai: '2026-01-31' }, { dari: '2026-05-01', sampai: '2026-05-05' }), { dari: '2026-05-01', sampai: '2026-05-05' }); // terpisah
});
test('lolosJendela: di depo selalu lolos; keluar/ditagih hanya bila tglKeluar >= awal; lainnya tidak', () => {
  const awal = '2026-09-22';
  assert.equal(L.lolosJendela({ status: 'plan' }, awal), false); // rencana masuk tidak dibagikan assert.equal(L.lolosJendela({ status: 'in', tglMasuk: '2020-01-01' }, awal), true);
  assert.equal(L.lolosJendela({ status: 'out', tglKeluar: '2026-09-22' }, awal), true); assert.equal(L.lolosJendela({ status: 'inv', tglKeluar: '2026-12-01' }, awal), true);
  assert.equal(L.lolosJendela({ status: 'out', tglKeluar: '2026-09-21' }, awal), false); assert.equal(L.lolosJendela({ status: 'inv', tglKeluar: '2025-01-01' }, awal), false);
  assert.equal(L.lolosJendela({ status: 'out', tglKeluar: '' }, awal), false); assert.equal(L.lolosJendela({ status: 'out' }, awal), false); assert.equal(L.lolosJendela({ status: 'batal' }, awal), false);
  const rt = { dari: '2026-01-01', sampai: '2026-02-01' };
  for (const [tgl, y] of [['2025-12-31', false], ['2026-01-01', true], ['2026-02-01', true], ['2026-02-02', false]]) assert.equal(L.lolosJendela({ status: 'out', tglKeluar: tgl }, '2026-09-22', rt), y, tgl);
});
const fk = (nomor, tglMasuk) => ({ id: nomor, data: () => ({ nomor, tglMasuk }) });
test('gabungPortal: urut tanggal masuk terbaru; saat dipotong yang di depo didahulukan; terpotong bila kueri penuh atau melebihi batas', () => {
  const depo = [fk('ABCU0000001', '2025-01-01'), fk('ABCU0000002', '2026-12-01')], keluar = [fk('ABCU0000003', '2026-12-10'), fk('ABCU0000004', '2026-12-05')];
  let g = L.gabungPortal(depo, keluar);
  assert.deepEqual(g.daftar.map((s) => s.id), ['ABCU0000003', 'ABCU0000004', 'ABCU0000002', 'ABCU0000001']); assert.equal(g.terpotong, false);
  g = L.gabungPortal(depo, keluar, { batas: 3 }); // depo lama tetap ada, keluar terbaru ikut tetapi kuota habis dari yang keluar
  assert.deepEqual(g.daftar.map((s) => s.id), ['ABCU0000003', 'ABCU0000002', 'ABCU0000001']); assert.equal(g.terpotong, true);
  g = L.gabungPortal(depo, keluar, { batas: 2 }); assert.deepEqual(g.daftar.map((s) => s.id), ['ABCU0000002', 'ABCU0000001']); // semua yang di depo menang atas yang keluar
  assert.equal(L.gabungPortal(depo, [], { kueriPenuh: true }).terpotong, true); assert.equal(L.gabungPortal([], []).terpotong, false);
  const banyak = Array.from({ length: 501 }, (_, i) => fk(`ABCU${String(i).padStart(7, '0')}`, '2026-01-01'));
  g = L.gabungPortal(banyak.slice(0, 3), banyak.slice(3)); assert.equal(g.daftar.length, 500); assert.equal(g.terpotong, true);
  for (const s of banyak.slice(0, 3)) assert.ok(g.daftar.includes(s));
});
test('batasHariCustomer: bilangan bulat 1-365, selain itu 14', () => {
  for (const [d, h] of [[{ batasHari: 30 }, 30], [{ batasHari: 1 }, 1], [{ batasHari: 365 }, 365], [{}, 14], [null, 14], [{ batasHari: 0 }, 14], [{ batasHari: 366 }, 14], [{ batasHari: 7.5 }, 14], [{ batasHari: '30' }, 14], [{ batasHari: -3 }, 14]]) assert.equal(L.batasHariCustomer(d), h, JSON.stringify(d));
});
test('permintaan data, putus, foto banyak: validasi masukan', () => {
  const sk = new Date('2026-12-22T03:00:00Z');
  const ok = { dari: '2026-01-01', sampai: '2026-02-01', nama: ' Budi Contoh ', kontak: 'budi@contoh.test', alasan: 'Perlu untuk audit' };
  assert.deepEqual(L.validasiDataMinta(ok, sk), { ...ok, nama: 'Budi Contoh' });
  assert.equal(L.validasiDataMinta({ ...ok, dari: '2025-12-22', sampai: '2026-12-22' }, sk).dari, '2025-12-22');
  for (const b of [{ dari: '2025-12-21' }, { sampai: '2026-12-23' }, { dari: '2026-03-01' }, { dari: undefined }, { dari: '2026-02-30' }, { nama: 'B' }, { nama: 'x'.repeat(81) }, { kontak: 'ab' }, { kontak: 'x'.repeat(121) }, { alasan: 'x' }]) assert.throws(() => L.validasiDataMinta({ ...ok, ...b }, sk), undefined, JSON.stringify(b));
  gagal(() => L.validasiDataMinta(null));
  assert.deepEqual(L.validasiPutus({ id: 'pd1', setuju: true }), { id: 'pd1', setuju: true });
  assert.deepEqual(L.validasiPutus({ id: 'pd1', setuju: false, alasan: ' Data belum perlu ' }), { id: 'pd1', setuju: false, alasan: 'Data belum perlu' });
  gagal(() => L.validasiPutus({ id: 'pd1', setuju: false })); gagal(() => L.validasiPutus({ id: 'pd1', setuju: false, alasan: 'x'.repeat(201) })); gagal(() => L.validasiPutus({ id: 'pd1', setuju: 'ya' })); gagal(() => L.validasiPutus({ id: '../x', setuju: true }));
  assert.deepEqual(L.validasiFotoBanyak({ ids: ['a1', 'a1', 'b2'] }), ['a1', 'b2']);
  assert.equal(L.validasiFotoBanyak({ ids: Array.from({ length: 20 }, (_, i) => `c${i}`) }).length, 20);
  gagal(() => L.validasiFotoBanyak({ ids: Array.from({ length: 21 }, (_, i) => `c${i}`) })); gagal(() => L.validasiFotoBanyak({ ids: [] })); gagal(() => L.validasiFotoBanyak({ ids: 'a' })); gagal(() => L.validasiFotoBanyak({ ids: ['a/b'] })); gagal(() => L.validasiFotoBanyak({}));
});
test('penerima report: satu customer atau grup, 1-5 email, 2-20 kode, bahasa; penanda perangkat, samaran email, jenis perangkat', () => {
  const c = { tipe: 'customer', customerId: 'C1', email: ['PIC@Contoh.test', 'pic@contoh.test'], bahasa: 'id' };
  const v = L.validasiPenerima(c);
  assert.deepEqual([v.tipe, v.customerIds, v.email, v.bahasa], ['customer', ['C1'], ['pic@contoh.test'], 'id']);
  const g = { tipe: 'grup', nama: 'Grup Contoh', customerIds: ['C1', 'C2', 'C2'], email: ['a@contoh.test'], bahasa: 'en' };
  assert.deepEqual(L.validasiPenerima(g).customerIds, ['C1', 'C2']);
  for (const b of [{ ...c, email: [] }, { ...c, email: ['x'] }, { ...c, email: Array.from({ length: 6 }, (_, i) => `u${i}@contoh.test`) }, { ...c, customerId: '../x' }, { ...c, tipe: 'semua' },
    { ...g, customerIds: ['C1'] }, { ...g, customerIds: Array.from({ length: 21 }, (_, i) => `C${i}`) }, { ...g, nama: '' }, { ...g, customerIds: undefined }]) gagal(() => L.validasiPenerima(b));
  assert.equal(L.validasiPenerima({ ...c, bahasa: 'fr' }).bahasa, 'id');
  assert.equal(L.perangkatSah('a'.repeat(43)), true);
  for (const x of ['', 'a'.repeat(31), 'a'.repeat(65), 'a'.repeat(31) + '!', null, 5]) assert.equal(L.perangkatSah(x), false);
  assert.equal(L.samarkanEmail('budi@contoh.test').includes('budi@'), false); assert.equal(L.samarkanEmail('budi@contoh.test'), 'b***@c***.test');
  assert.equal(typeof L.jenisPerangkat('Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) Safari/604.1'), 'string'); assert.equal(typeof L.jenisPerangkat(undefined), 'string');
  assert.deepEqual([L.MAKS_HARI_TAUTAN, L.MAKS_PERANGKAT, L.SIMPAN_AKSES_HARI], [7, 2, 30]);
});

// Emulator Storage menyimpan token terpisah dan mengabaikan penghapusan, jadi yang diperiksa adalah perintah ke Storage.
test('token unduh permanen dicabut dengan mengosongkan metadata-nya', async () => {
  const perintah = [];
  await L.cabutToken({ setMetadata: async (m) => perintah.push(m) });
  assert.deepEqual(perintah, [{ metadata: { firebaseStorageDownloadTokens: null } }]);
});
test('isi berkas diperiksa dari byte awal, bukan dari contentType', () => {
  const b = (t) => Buffer.from(t, 'latin1');
  for (const t of ['\xff\xd8\xff\xe0', 'RIFF0000WEBP']) assert.equal(L.cekIsi('foto', b(t)), null);
  for (const t of ['\x89PNG\r\n\x1a\n', '%PDF-1.4', '\xff\xd8\xff\xe1']) assert.equal(L.cekIsi('dokumen', b(t)), null);
  for (const t of ['<html><script>', 'MZ\x90\x00', '', '%PDF-1.4']) assert.notEqual(L.cekIsi('foto', b(t)), null);
  assert.notEqual(L.cekIsi('dokumen', b('PK\x03\x04')), null);
});

test('sesi: habis sesudah 24 jam; kode serah-terima hanya untuk login password yang baru', async () => {
  const { sesiHabis, baruMasukPassword } = await import('../../functions/logika.js');
  const kini = 2_000_000_000_000, t = (detikLalu, p = 'password') => ({ auth_time: kini / 1000 - detikLalu, firebase: { sign_in_provider: p } });
  assert.equal(sesiHabis(t(86399), kini), false);
  for (const x of [t(86400), {}, undefined]) assert.equal(sesiHabis(x, kini), true);
  assert.equal(baruMasukPassword(t(5), kini), true);
  for (const x of [t(601), t(5, 'custom'), undefined]) assert.equal(baruMasukPassword(x, kini), false);
});

test('cabut token lama: mode uji tidak menulis, terapkan hanya berkas bertoken, semua halaman', async () => {
  const { cabutSemua } = await import('../../scripts/produksi/_token.mjs');
  const ditulis = [];
  const f = (n, token) => ({ metadata: { metadata: token ? { firebaseStorageDownloadTokens: 'x' } : {} }, setMetadata: async () => ditulis.push(n) });
  const bucket = { getFiles: async (q) => (q.halaman ? [[f('b', true)], null] : [[f('a', true), f('c', false)], { ...q, halaman: 2 }]) };
  assert.deepEqual(await cabutSemua(bucket, false), { diperiksa: 3, bertoken: 2, dicabut: 0, gagal: 0 });
  assert.equal(ditulis.length, 0);
  assert.deepEqual(await cabutSemua(bucket, true), { diperiksa: 3, bertoken: 2, dicabut: 2, gagal: 0 });
  assert.deepEqual(ditulis, ['a', 'b']);
});
