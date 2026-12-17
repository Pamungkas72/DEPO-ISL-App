# Serah terima: chip DEPO ISL di portal ISL HUB (tahap 2)

Untuk sesi di repo `Pamungkas72/ISL-HUB-App`. Baca `docs/kesepakatan/login-portal.md` di repo DEPO-ISL-App lebih dulu. Tanpa data nyata di berkas ini.

## Tujuan
Di portal login ISL HUB (`public/index.html`, `js/login-portal.js`), ganti chip placeholder "Modul 2" dengan chip **DEPO ISL** (aktif); chip Modul 3 sampai 5 tetap "segera hadir" (urutan dan warna sama dengan portal depo). Memilih chip DEPO ISL menampilkan form login depo di panel yang sama; chip ISL HUB tetap seperti sekarang.

## Alur login DEPO dari portal
1. Muat modul `login-depo.js` dari repo DEPO (disalin ke ISL HUB atau diimpor dari alamat aplikasi depo; CSP ISL HUB perlu mengizinkan host depo pada `script-src` dan `connect-src`).
2. Masuk ke Firebase depo (proyek `depo-isl-1`) dengan email dan kata sandi lewat aplikasi Firebase kedua (nama aplikasi `depo`), konfigurasi dari `https://<alamat-depo>/__/firebase/init.json`.
3. Panggil fungsi callable `buatKodeMasuk` (region `asia-southeast2`) memakai sesi itu; hasilnya `{ kode }`.
4. Pindah ke `https://<alamat-depo>/serah-terima#k=<kode>`. Jangan menaruh kode di query string.
5. Keluarkan sesi aplikasi depo di portal (`signOut`) agar tidak tertinggal di origin ISL HUB.

## Syarat
- Daftarkan alamat portal ISL HUB pada parameter `ASAL_PORTAL` fungsi depo (CORS).
- Keadaan galat: akun nonaktif, kode gagal, jaringan. Teks ID dan English di kamus.
- Aturan ISL HUB berlaku (ID/EN, HP dan desktop, tema).
