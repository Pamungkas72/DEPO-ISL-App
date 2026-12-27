# Kesepakatan: Bon muat, Bon bongkar, IR masuk/keluar, denah per tipe kontainer

Status: **disepakati pemilik (Ega), 21 Des 2026**. Belum dibangun; acuan untuk tahap pembangunan. Prototipe: `docs/prototipe/kontainer-depo-usulan-bon-ir-alur.html` (dan `...-bon-ir-a5.html`).

## 1. Dokumen
> **Koreksi 22 Des 2026 (pemilik):** *muat* = karcis untuk kontainer **keluar** dari depo; *bongkar* = karcis **penerimaan** (masuk). Penempatan "bon muat saat masuk" dan "bon bongkar saat keluar" di bawah tertukar dan akan diselaraskan di sesi IR.

- Semua **A5 landscape**, operasional (tanpa kop penuh), **bingkai U**: pita biru dengan segmen oranye di atas dan bawah, logo ISL di kiri atas, palet logo (biru, oranye, navy). Kaki "PT Indo Sukses Logistik · judul No. · Hal x/n". Kotak TTD: TTD 100% di bawah, cap 30% di atas, di tengah kotak.
- **Bon muat** (saat masuk): nomor kontainer, ukuran/tipe, forwarder, tanggal, jam masuk, lokasi, trucking, nopol, nama dan HP sopir, catatan. **Tanpa nama shipper/consignee.** TTD: ISL, driver, operator alat.
- **IR masuk** (pemeriksaan fisik): denah sesuai tipe, foto kecil, legenda kode kerusakan, checklist, temuan. TTD: Krani, driver, Admin/Kepala Depo.
- **IR keluar** (terbit ulang, nomor turunan `IR-…/K`): pernyataan "sama dengan IR masuk, tidak ada perbedaan" atau rujukan Berita Acara. TTD: **Krani, driver, Admin Depo atau Security**.
- **Bon bongkar** (saat kontainer keluar/diambil): data kontainer dan pengangkut, dasar penerbitan = IR keluar hasil "Sama". TTD: ISL, driver, operator alat. Karcis bongkar 3 rangkap saat masuk tetap terpisah.
- Dokumen mengikuti bahasa yang dipilih saat cetak (ID/EN).

## 2. Denah dan foto
- **Tipe awal (4):** Dry (termasuk High Cube), Reefer, ISO Tank, Flat Rack. **Tipe lain bisa diketik manual** di form catat masuk (denah generik 6 sisi dipakai bila tidak ada templat).
- Tipe di form catat masuk menentukan templat denah dan daftar komponen. Open top dan open side ditambahkan kemudian lewat master tipe.
- Tiap temuan punya **nomor (D1, D2…)**, kode kerusakan, sisi/komponen, dan **minimal 1 foto temuan (wajib)**; tanpa foto tidak bisa disimpan.
- **IR masuk dengan kerusakan:** kotak foto kecil berisi foto temuan bernomor sama dengan denah. **Tanpa kerusakan:** 6 sisi standar. Foto 6 sisi tetap tersimpan digital.
- Denah juga **dicoret tangan** saat cetak (lingkari/coret) sebelum TTD; lembar bertanda tangan dipindai/difoto dan dilampirkan ke IR, dan ke Berita Acara bila ada kerusakan.
- **Foto saat keluar** (koreksi pemilik 27 Des 2026): selalu 2 foto (pintu dengan nomor kontainer dan seal; truk dengan nopol), juga bila hasilnya "Sama"; foto perbedaan tetap wajib di luar itu (tidak 6 sisi). Rincian: `cetak-ir.md`.

## 3. Kode kerusakan
- Aplikasi Krani menampilkan **7 kode utama**: Bengkok (B), Hilang (M), Pecah (Br), Tergores (S), Berlubang (H), Terpotong (C), Penyok (D). Kode lain (Robek T, Bocor L, Ringsek F, Menggelembung O) **tetap tersedia** sebagai opsi tambahan.
- **Di IR dicetak semua** kode di legenda.
- Master `damageCodes` punya **dua kolom**: kode lama dan **kode standar** (CEDEX/IICL, ISO 9897). Kolom standar diisi setelah diverifikasi ke tabel resmi; belum semua pasti (lihat prototipe bagian 5).

## 4. Alur dan penguncian
| Jika | Maka | Siapa |
|---|---|---|
| Tipe dipilih di form catat masuk | Denah, komponen, checklist mengikuti tipe | Sistem |
| Krani menandai temuan | Nomor, kode, sisi, foto temuan wajib | Krani |
| Kontainer akan keluar | IR keluar wajib; hasil "Sama" atau "Ada perbedaan" | Krani |
| Hasil "Sama" | Admin Depo boleh menerbitkan bon bongkar dan IR keluar | Admin Depo |
| Hasil "Ada perbedaan" | Berita Acara wajib; **bon bongkar terkunci** sampai Kepala Depo menangani (setujui lepas dengan catatan, atau atur tagihan/klaim) | Krani, Kepala Depo |
| Kerusakan sudah ada di IR masuk dan tidak berubah | Bukan perbedaan | Sistem |
| Customer membuka IR | Hanya kontainer miliknya; tanpa nama shipper/consignee pada dokumen cetak | Aturan akses |

**Perbedaan** = kerusakan baru, kerusakan memburuk, seal berbeda, atau kehilangan komponen.

## 5. Untuk aplikasi nyata (catatan teknis)
- Status keluar hanya bisa menjadi "out" bila hasil IR keluar "Sama" atau persetujuan Kepala Depo tercatat; ditegakkan di Firestore Rules/Cloud Function, bukan hanya tampilan.
- IR dikunci setelah TTD; koreksi hanya revisi bernomor. Uji aturan: Krani tidak bisa menerbitkan bon bongkar, Admin tidak bisa melewati kunci, customer lain tidak bisa membaca.
- Unggah foto lewat fungsi bersama (≤ 1 MB per foto, tajam saat di-zoom).

## 6. Belum diputuskan
- Apakah **forwarder** boleh tampil di bon muat/bongkar, dan apakah **B/L** atau **seal** tetap perlu ada (bon muat sekarang tanpa B/L dan seal).
- Siapa yang memberi **tabel kode standar resmi** (pelayaran, lessor, atau depo lain).
- Format lampiran lembar bertanda tangan (pindai atau foto) dan masa simpannya.
- Karcis bongkar 3 rangkap versus bon muat: hubungan cetaknya saat masuk.
