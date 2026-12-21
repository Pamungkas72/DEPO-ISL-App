# Aturan unggah foto dan dokumen

Disalin dari aturan ISL Hub (foto dikecilkan otomatis agar penyimpanan tidak membengkak), lalu disesuaikan untuk DEPO ISL sesuai keputusan pemilik (15 Des 2026): **foto kontainer menjadi alat bukti, jadi harus tetap tajam saat di-zoom walau ukurannya ≤ 1 MB.**

> Angka di bawah adalah rancangan. **Belum diuji pada foto kontainer nyata** (foto lama tidak ada di repo). Lihat §5 untuk cara menguji sebelum dikunci.

## 1. Prinsip
1. **Foto dikecilkan di klien sebelum diunggah.** Foto kamera HP mentah (3–10 MB) tidak boleh masuk Storage.
2. **Batas dipaksa lagi di server** (Storage Rules dan Firestore Rules). Klien yang melanggar ditolak.
3. **Satu fungsi unggah bersama** untuk semua halaman.
4. **Tidak pernah menimpa.** Nama file dibuat sistem, bukan nama dari pengguna. Sistem lama memakai nama asli file di folder per nomor kontainer sehingga foto kunjungan berbeda saling menimpa.
5. **Kualitas untuk bukti lebih penting daripada ukuran sekecil mungkin.** Yang dikorbankan lebih dulu adalah kualitas kompresi yang halus, bukan jumlah piksel.

## 2. Jumlah foto per kontainer

| | Aturan |
|---|---|
| Standar | **6 foto**: 4 sisi kontainer (depan, belakang, kiri, kanan) + atas + bawah (aplikasi dan `CLAUDE.md`; lihat catatan). Truk depan (nopol) dan truk samping menjadi foto tambahan opsional. *Versi 17 Des 2026 menulis truk depan + truk samping sebagai standar; menunggu konfirmasi pemilik (`pertanyaan-terbuka-kontainer.md` no. 1).* Alasan versi lama: atas/bawah sulit diambil dengan kamera HP (keputusan Ega, 17 Des 2026). |
| Maksimum | **10 foto** per arah (masuk dan keluar masing-masing): 6 standar + 4 tambahan (mis. kerusakan, seal, plat, detail) |
| Kurang dari 6 | Boleh disimpan, tetapi UI menampilkan daftar sisi yang belum ada dan meminta alasan singkat (usulan: tersimpan di dokumen sebagai `alasanFotoKurang`) |
| Lebih dari 10 | Ditolak di UI **dan** di server |
| Penegakan server | `photos.in.size() <= 10` dan `photos.out.size() <= 10` di Firestore Rules; Storage Rules membatasi ukuran dan tipe per file (Storage Rules tidak bisa menghitung jumlah berkas, jadi hitungannya dijaga di dokumen) |

Tiap foto diberi label sisi (`depan`, `belakang`, `kiri`, `kanan`, `trukDepan`, `trukSamping`, `tambahan`) di dokumen.

## 3. Cara memperkecil ukuran tanpa merusak detail

Target: **≤ 1 MB per foto**, tetap bisa di-zoom untuk membaca nomor kontainer, seal, plat, dan melihat penyok/goresan. Sistem lama memakai JPEG kualitas 40 pada resolusi asli, dan itu yang membuat hasilnya mudah pecah; di sini urutannya dibalik.

1. **Baca orientasi EXIF** (`createImageBitmap(file, { imageOrientation: "from-image" })`) lalu gambar ke canvas, supaya foto tidak miring setelah metadata dibuang.
2. **Jangan olah ulang bila tidak perlu:** foto yang sudah ≤ 1 MB dan sisi terpanjangnya ≤ 2560 px diunggah apa adanya (tanpa encode ulang, jadi tidak ada penurunan kualitas berlapis).
3. **Pertahankan piksel dulu.** Sisi terpanjang awal **2560 px** (±3,7–5 MP, cukup untuk zoom 200–300% pada detail). Hanya diperkecil bila foto asli lebih kecil (tidak pernah diperbesar).
4. **Cari kualitas JPEG terbaik yang muat ≤ 0,95 MB** (margin 5% terhadap batas 1 MB): pencarian biner pada kualitas dari **0,90 turun ke 0,65**. Kualitas tidak pernah turun di bawah 0,65 (di bawah itu muncul blok JPEG yang terlihat saat di-zoom).
5. **Jika pada 0,65 masih > 0,95 MB**, baru turunkan resolusi bertahap: 2560 → 2048 → 1600 px, ulangi langkah 4 di tiap tahap. Lantai: 1600 px.
6. **Jika di lantai pun tidak muat**, tolak dengan pesan jelas dan minta ambil ulang (jangan unggah foto jelek diam-diam).
7. **Perkecilan resolusi berkualitas:** `imageSmoothingQuality = "high"`, dan bila faktor skala > 2× lakukan bertahap (halving) untuk menghindari aliasing. Tanpa penajaman buatan.
8. **Format: JPEG.** Paling kompatibel untuk bukti dan unduhan. Dua pilihan lanjutan **hanya setelah diuji (§5)**: encoder MozJPEG (WASM, biasanya 10–20% lebih kecil pada kualitas sama, jadi kualitas bisa naik) atau WebP (±25–30% lebih kecil, tetapi kurang universal untuk berkas bukti). Keputusan oleh pemilik.
9. **Metadata:** hasil canvas tidak membawa EXIF (termasuk GPS), baik untuk privasi. Sebelum dibuang, **waktu pengambilan** (EXIF `DateTimeOriginal`, atau jam perangkat bila tidak ada) disimpan di dokumen sebagai `diambilPada`. Lokasi dicatat di dokumen hanya bila fiturnya disepakati.
10. **Integritas bukti:** hitung **SHA-256** file yang diunggah dan simpan di dokumen foto bersama `diunggahOleh` dan waktu server. Ini menunjukkan bahwa berkas tidak berubah sejak diunggah.

### Tampil dan unduh
- **Layar zoom dan unduhan memakai berkas utuh yang tersimpan**, bukan thumbnail dan tidak dikompres lagi. Unduh memberi nama `<nomorKontainer>_<arah>_<sisi>_<n>.jpg` (lewat `Content-Disposition`; path di Storage tetap UUID).
- Daftar/galeri boleh memakai thumbnail kecil terpisah (±400 px, dibuat saat unggah, disimpan di path lain) agar cepat; thumbnail tidak pernah menggantikan berkas utuh.
- Unduh semua foto satu kontainer (zip) dibuat di sisi server dari berkas utuh.

## 4. Dokumen (PDF, scan, Excel) dan Storage Rules

- PDF/scan: maksimal **4 MB** per file. Scan besar dirender ulang/dikecilkan sebelum unggah. Jenis yang diizinkan: gambar, PDF, Word, Excel/CSV. Selain itu ditolak.
- Path memakai UUID; nama asli disimpan di dokumen Firestore.
- Storage Rules: `fileBolehDiunggah(maks)` memeriksa `request.resource.size` dan `contentType`. Foto kontainer `maks = 1 MB`; dokumen `maks = 4 MB`.
- Foto dan bukti hanya `create` pada path baru (tidak ada `update`); hapus hanya peran tertentu.
- Baca: pegawai sesuai peran; **customer hanya berkas kontainer miliknya** (`customerId` cocok). Tidak ada baca publik.
- Batas waktu unggah **90 detik**; bila lewat, galat jelas bahwa file **belum tersimpan**. Jangan menandai "ada foto" sebelum unggah sukses. Progres dan tombol Coba lagi tersedia.
- Metadata objek: `oleh`, id kunjungan; **tanpa nama customer**.

### Path
Foto baru: `containers/<containerDocId>/in|out/<uuid>.jpg`. Dokumen: `containers/<containerDocId>/docs/<uuid>.<ext>`. File dari sistem lama: `legacy-images/`, `legacy-docs/`, `legacy-invoices/` (diunggah apa adanya, tidak diproses ulang karena sudah terkompres di sistem lama). Lihat `docs/pemetaan-data-legacy-ke-firestore.md` §5 dan §9.

## 5. Cara menguji sebelum angka dikunci

Dengan 30 foto kontainer **nyata** (siang, malam/gelap, hujan, kotor, plat dan seal dekat, foto sudah besar dan sudah kecil), jalankan fungsi kecilkan dan catat tiap foto:

| Cek | Lulus bila |
|---|---|
| Ukuran hasil | ≤ 1 MB |
| Resolusi hasil | sebanyak mungkin ≥ 2048 px; catat berapa foto jatuh ke 1600 px |
| Kemiripan dengan asli | SSIM ≥ 0,95 pada ukuran hasil (alat otomatis) |
| Uji zoom 200% oleh manusia | nomor kontainer, nomor seal, plat, dan penyok/goresan terbaca sama jelas dengan aslinya; tidak ada blok/halo terlihat |
| Waktu proses di HP kelas menengah | ≤ 3 detik per foto |

Bila banyak foto jatuh ke lantai 1600 px atau gagal uji zoom, pertimbangkan MozJPEG/WebP (§3.8), atau mengusulkan batas 1,5–2 MB untuk foto bertanda "rusak". **Itu keputusan pemilik; tidak dilakukan tanpa persetujuan.**

## 6. Catatan implementasi
- Acuan kode di ISL Hub: `perkecilGambar` (`public/js/gambar.js`) dan `kompresFoto` (`absensi-kamera.js`). ISL Hub memakai 1280 px / kualitas 0,75 dan tidak cocok untuk bukti; DEPO ISL memakai prosedur §3. Kode belum disalin karena DEPO ISL belum punya basis kode aplikasi.
- Uji otomatis: foto 8 MB menjadi ≤ 1 MB; foto kecil tidak dikodekan ulang; GIF/non-gambar tidak diubah; foto ke-11 ditolak; unggah > 1 MB ditolak Rules; orientasi EXIF benar.
