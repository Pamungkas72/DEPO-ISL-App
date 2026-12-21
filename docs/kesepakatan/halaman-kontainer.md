# Kesepakatan: Halaman Kontainer (pegawai)

Status: **DRAF, menunggu "Sepakat, bangun" dari pemilik.** Prototipe: `docs/prototipe/kontainer-depo.html` (data fiktif). Disusun 21 Des 2026.

## 1. Ringkasan pemahaman
1. **Tujuan:** satu tempat untuk mencari, melihat, dan menindaklanjuti semua kontainer depo (di depo, keluar belum ditagih, sudah ditagih).
2. **Pengguna:** pegawai saja (Krani, Admin Depo, Kepala Depo, Owner). **Customer tidak** memakai halaman ini; customer punya halaman sendiri (nanti) dan hanya melihat kontainer miliknya.
3. **Isi halaman:** daftar dengan pencarian dan filter; klik baris membuka detail (Data, Foto, Dokumen, Riwayat); tombol aksi di detail.
4. **Aksi (keputusan pemilik: lengkap):** Terima kontainer, Keluarkan kontainer, Cetak bon muat, Buat berita acara kerusakan, Jadwalkan stripping/stuffing, Lengkapi data, Verifikasi beda data.
5. **Bentuk:** desktop = tabel + panel detail di kanan; HP = kartu satu kolom, detail layar penuh dengan bilah aksi di bawah, filter dalam lembar "Filter".
6. **Sumber data:** satu dokumen `containers` per kunjungan (lihat `docs/pemetaan-data-legacy-ke-firestore.md` §4.2).
7. **Status "ditagih" diisi Finance**, bukan di halaman ini (selaras alur Finance di `beranda-depo.md`, yang masih dibahas).
8. **Tidak termasuk:** layar krani di lapangan (penerimaan berfoto), absensi, invoice/tagihan, tarif, halaman customer, peta penumpukan (halaman sendiri), migrasi data lama.

## 2. Filter dan pencarian
| Jenis | Isi |
|---|---|
| Cari | nomor kontainer, nomor seal, DO, B/L, nomor polisi |
| Status (chip + jumlah) | Semua, Di depo, Keluar belum ditagih, Sudah ditagih (ikon + teks) |
| Pilihan | Customer, ukuran (20/40/45), tipe (DRY/HQ/RF/TNK/FLT), arah (impor/ekspor), isi/kosong (FCL/MTY), trucking |
| Kondisi khusus | Barang berbahaya, Rusak, Lebih dari 14 hari, Belum ditagih |
| Tanggal | pilih "masuk" atau "keluar", rentang Dari-Sampai |
Dari tabel `container` lama ditambahkan: arah (`ct_ei`), isi/kosong (`ct_type_2`), trucking (`ct_trucking`). **Dipertimbangkan, belum dimasukkan:** asal TPS/depo (hanya 5 nilai), importir (teks bebas), jenis barang, nomor aju, jenis stripping.

## 3. Tabel logika
| Jika | Maka |
|---|---|
| Peran Krani | Boleh melihat dan menjadwalkan stripping/stuffing; aksi lain nonaktif dengan keterangan "Hanya Admin Depo ke atas" |
| Peran Admin Depo ke atas | Boleh Terima, Keluarkan, Bon muat, Berita acara, Lengkapi data |
| Peran Kepala Depo ke atas | Boleh Verifikasi beda data (muncul hanya bila krani dan admin mengisi nilai berbeda) |
| Customer | Tidak punya akses halaman ini; aturan Firestore hanya mengembalikan dokumen dengan `customerId` miliknya |
| Terima kontainer | Wajib: nomor (4 huruf + 7 angka) dan seal. Nomor yang sudah **di depo** ditolak. Bon muat dibuat otomatis. Lainnya boleh kosong (dilengkapi admin) |
| Keluarkan kontainer | Hanya bila status "Di depo". Wajib nomor polisi keluar. Status menjadi "Keluar, belum ditagih" dan masuk kartu beranda; lama tinggal = selisih tanggal + 1 |
| Status "Sudah ditagih" | Hanya dapat diubah Finance; tombol tidak ada di halaman ini |
| Jadwalkan stripping/stuffing | Hanya untuk kontainer yang masih di depo; semua pegawai boleh (keputusan 21 Des 2026) |
| Lebih dari 14 hari | Kontainer "Di depo" dengan lama tinggal > 14 hari ditandai ⏱ |
| Daftar kosong | Pesan "Tidak ada kontainer yang cocok" + tombol Atur ulang |
| Foto | Standar 6 (4 sisi, atas, bawah), maks 10 per arah; kecil otomatis ≤ 1 MB (`docs/aturan-upload-berkas.md`); tidak pernah publik |
| Bon muat | Cetak A5 (karcis depo A5, 21 Des 2026) |

## 4. Bahasa dan tampilan
ID/EN penuh (kamus), tema terang/gelap lewat variabel, status selalu ikon + teks, HP dan desktop diperiksa.

## 5. Keputusan pemilik atas pertanyaan terbuka (21 Des 2026)
| # | Pertanyaan | Keputusan |
|---|---|---|
| 1 | Pagination | **50 per halaman**, cari dan filter dijalankan di server (prototipe menampilkan 5 per halaman sebagai contoh) |
| 2 | Krani menerima kontainer di halaman ini | **Tidak.** Krani memakai layar penerimaannya; di sini hanya lihat dan jadwal stripping/stuffing |
| 3 | Ekspor Excel/CSV | **Ya, Admin Depo ke atas**, mengikuti filter yang aktif; krani tidak punya tombolnya |
| 4 | Batal kontainer salah input | Status **"Dibatalkan"** oleh **Kepala Depo ke atas**, hanya untuk kontainer yang masih di depo, alasan wajib, tercatat di riwayat; tidak ada hapus dari klien |

Tabel logika tambahan: Krani melihat keterangan "Menerima kontainer lewat layar penerimaan krani" sebagai ganti tombol Terima. Chip status ke-5: Dibatalkan (ikon + teks). Kontainer dibatalkan tidak dihitung di kartu beranda.

## 6. Status
Prototipe `kontainer-depo.html` sudah memuat keputusan di atas. **Menunggu "Sepakat, bangun"** dari pemilik; belum ada kode aplikasi.
