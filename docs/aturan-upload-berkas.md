# Aturan unggah foto dan dokumen

Disalin dari aturan ISL Hub (otomatis kecilkan foto agar penyimpanan tidak membengkak) dan disesuaikan untuk DEPO ISL. **Angka bertanda (usulan) menunggu konfirmasi pemilik.**

## Prinsip
1. **Foto selalu dikecilkan di klien sebelum diunggah.** Foto kamera HP mentah (3–10 MB) tidak boleh masuk Storage.
2. **Batas ukuran dipaksa lagi di Storage Rules.** Klien yang memotong batas ditolak server.
3. **Satu fungsi unggah bersama** untuk semua halaman (kecilkan, validasi, unggah, batas waktu). Jangan membuat jalur unggah sendiri.
4. **Tidak pernah menimpa.** Nama file dibuat sistem (UUID/waktu), bukan nama dari pengguna. Sistem lama memakai nama asli file di folder per nomor kontainer sehingga foto kunjungan berbeda saling menimpa (lihat dokumen pemetaan).

## Aturan foto
| Hal | Aturan | Asal |
|---|---|---|
| Format keluaran | JPEG (latar putih untuk gambar transparan). GIF dan non-gambar dikembalikan apa adanya | ISL Hub `gambar.js` |
| Sisi terpanjang | **1600 px** (usulan; ISL Hub 1280, driver 1600). Foto kontainer perlu terbaca (nomor, seal, kerusakan) | ISL Hub, disesuaikan |
| Kualitas awal | **0,75** | ISL Hub |
| Batas akhir | **≤ 1 MB per foto** (sama dengan sistem lama). Bila masih lebih, turunkan bertahap: 1600/0,75 → 1280/0,70 → 1024/0,60 → 800/0,50 | ISL Hub `kompresFoto`, sistem lama (≤ 1 MB) |
| Orientasi | Hormati EXIF (`createImageBitmap(file, { imageOrientation: "from-image" })`) sebelum membuang metadata | ISL Hub `driver-publik.js` |
| Metadata | Hasil canvas **tidak membawa EXIF/GPS**; lokasi dicatat sendiri di dokumen bila perlu | baru |
| Jika hasil tidak lebih kecil dari asli | Pakai file asli | ISL Hub |
| Jika tetap > batas | Tolak dengan pesan jelas ("Foto terlalu besar. Coba foto lain."), jangan unggah | ISL Hub |
| Jumlah per kunjungan | Maksimal **20 foto** per arah (masuk/keluar) (usulan) | baru |

## Aturan dokumen (PDF, scan, Excel)
- PDF/gambar scan: maksimal **4 MB** per file (usulan; ISL Hub 4 MB, nota 5 MB). Scan besar dikecilkan atau PDF dirender ulang sebelum unggah.
- Jenis yang diizinkan: gambar, PDF, Word, Excel/CSV bila perlu. Selain itu ditolak.
- Dokumen tidak pernah diunggah dengan nama aslinya sebagai path; nama asli disimpan di metadata/dokumen Firestore.

## Storage Rules (wajib)
- Fungsi `fileBolehDiunggah(maks)`: periksa `request.resource.size` dan `contentType` (gambar, PDF, dll.).
- Foto kontainer: `maks = 1 MB`; dokumen: `maks = 4 MB`.
- `create` saja pada path baru (tanpa `update`) untuk foto dan bukti: tidak bisa ditimpa. Hapus hanya peran tertentu.
- Baca: pegawai sesuai peran; **customer hanya berkas kontainer miliknya** (`customerId` cocok). Tidak ada baca publik.

## Perilaku unggah
- Batas waktu **90 detik**; bila lewat, tampilkan galat jelas bahwa file **belum tersimpan** (jangan diam-diam).
- Tampilkan progres dan tombol coba lagi; jangan menandai kunjungan "ada foto" sebelum unggah sukses.
- Metadata objek memuat siapa yang mengunggah (`oleh`) dan id kunjungan; **tanpa nama customer**.

## Path (rujukan)
Foto baru: `containers/<containerDocId>/in|out/<uuid>.jpg`. Dokumen: `containers/<containerDocId>/docs/<uuid>.<ext>`. File dari sistem lama: `legacy-images/`, `legacy-docs/`, `legacy-invoices/` (tidak dikecilkan ulang; diunggah apa adanya). Lihat `docs/pemetaan-data-legacy-ke-firestore.md` §5 dan §9.

## Catatan implementasi
- Fungsi kecilkan foto ISL Hub (`perkecilGambar` di `public/js/gambar.js`, `kompresFoto` di `absensi-kamera.js`) bisa menjadi acuan; **kode belum disalin** karena DEPO ISL belum punya basis kode aplikasi. Salin saat modul unggah dibangun, dengan angka di atas.
- Uji: foto 8 MB menjadi ≤ 1 MB; GIF tidak diubah; unggah dengan ukuran > batas ditolak oleh Rules.
