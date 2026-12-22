# Progres: Halaman Kontainer (dibangun 22 Des 2026)

Acuan: `halaman-kontainer.md`, `model-data-kontainer.md`, `laporan-excel-pdf-customer.md`, `ir-bon-denah-kontainer.md`. Status: **versi 1 dibangun dan digabung ke aplikasi merger** (Beranda + Kontainer dalam satu cangkang). Menunggu jawaban pemilik atas `pertanyaan-terbuka-kontainer.md` untuk revisi.

## Sudah dibangun dan diuji (emulator, HP dan desktop, ID/EN, gelap/terang)
| Area | Isi |
|---|---|
| Cangkang | Rel menu, header, dok HP, menu akun, jam + shift dipakai bersama Beranda; Beranda halaman `cont` menampilkan Kontainer |
| Daftar | Pencarian, filter, tampilan tersimpan di server belum; kartu/baris, halaman 50 baris, impor lewat 14 hari ditandai |
| Data | Firestore baca-saja (`containers`), customer lewat `viewerIds`; semua perubahan lewat callable |
| Aksi | Catat masuk (satu/banyak, rencana masuk, customer baru dibuat server), Konfirmasi tiba (+temuan), Catat keluar (+bon muat, maks 2/bon), Batal keluar, Batalkan (Kepala Depo+), Lengkapi data, Berita acara, Jadwal stripping/stuffing, Verifikasi beda data, Tindak komentar, Tindak laporan Krani, Ajuan hapus (Admin) / Hapus (Kepala Depo+) / putuskan ajuan |
| Foto dan dokumen | Satu fungsi unggah (`unggah.js`): foto dikecilkan ≤1 MB, 6 sisi standar (depan, belakang, kiri, kanan, atas, bawah) + tambahan, maks 10 per arah; dokumen PDF/JPG/PNG ≤4 MB; pendaftaran lewat `kontainerLampiran` |
| Detail | Tab Data/Foto/Dokumen/Riwayat dari Firestore (kontak sopir dari subdokumen khusus Admin+); penampil foto dan dokumen membaca Storage lewat SDK (tanpa URL publik) |
| Cetak | Bon muat A5 (bingkai U, ISL, TTD), karcis bongkar 3 rangkap A5, laporan A4 per pemilik (hanya kontainer di depo, periode kontainer tertua sampai hari ini) lewat jendela cetak peramban |
| Unduh | Excel 2 lembar (Di depo / Keluar, dikelompokkan per pemilik, baris kuning = impor lewat batas), ZIP foto/dokumen (tanpa server) |
| Customer | Tombol Kirim ke customer membuat tautan bertoken (`/lihat#token`, ≤7 hari) lewat WhatsApp, email (mailto) atau salin; halaman `lihat.html` tanpa login (daftar, unduh foto/dokumen/Excel, komentar) |
| Server | Rules Firestore/Storage + 21 fungsi callable; uji: rules 44, fungsi 41, tampilan 56 |

## Belum dibangun (dicatat jujur)
1. **Pusat laporan** (jadwal Excel/PDF otomatis ke email): halaman menampilkan keterangan "belum aktif". Server sudah punya `jadwalLaporanSimpan/Hapus`, tetapi bentuknya belum cocok dengan prototipe (kolom, lampiran, riwayat kirim) dan belum ada pengirim email (Resend).
2. **Excel E2 lengkap** (ringkasan, grafik volume, periode otomatis 1 Jan s.d. hari ini, kolom No. IR) dan **PDF P2** dengan kop/ringkasan: baru versi sederhana dari daftar terfilter.
3. **IR masuk/keluar, denah per tipe, Bon bongkar, karcis stripping/stuffing** (lihat `ir-bon-denah-kontainer.md`): belum.
4. **Formulir Laporan Krani** (server siap: `kontainerLaporanKrani`) dan layar Krani (HP): belum; Krani memakai halaman yang sama dengan akses terbatas.
5. Daftar/ubah **kegiatan** (stripping/stuffing) dan cetak **berita acara**: baru dibuat, belum ada daftarnya.
6. Halaman akun, Dokumen, Hapus, Tarif: menampilkan "belum tersedia".
7. **Portal customer khusus** (UI lebih lengkap dari `lihat.html`: ZIP semua foto, pratinjau foto, isu kondisi + No. IR, batas hari per customer): sesi berikutnya.
8. PDF gabungan semua dokumen (butuh server): sementara ZIP. Email otomatis dari alamat ISL: sementara `mailto:`.
9. Tampilan tersimpan per akun (aturan Firestore sudah ada, antarmuka belum disambung).
10. Uji E2E Playwright berada di luar repo (skrip lokal sesi); belum ada uji klien otomatis selain `tests/tampilan/kontainer.test.mjs` (kunci kamus, tanpa handler inline, tanpa tulis Firestore dari klien).

## Audit terhadap prototipe (22 Des 2026)
Diperbaiki: pencarian nomor tanpa spasi, customer, dan nopol keluar; saran consignee mengikuti customer; lembar Tampilan HP lengkap (rencana, repo, komentar, ajuan); seal boleh kosong saat Lengkapi data; tombol yang pasti ditolak server dinonaktifkan dan pembatalan rencana masuk dibuka; slot dan label foto mengikuti sisi sebenarnya; nama dan peran asli di menu akun; shift sama dengan Beranda; pembaruan data tidak lagi menutup dialog atau mengembalikan gulir; jarak dialog, ketebalan tombol, dan tombol nonaktif seperti prototipe. Penghubung Beranda: `beranda-depo.md`.

## Keputusan kecil yang saya ambil (boleh dikoreksi)
- Cangkang gabungan memakai gaya header Kontainer (menu akun, tombol tema, jam + shift); hitungan/pencarian Beranda di header dihapus; item menu "Keluar" digabung ke menu akun; pemilih depo dihapus (satu depo HLC).
- `admin_pusat` disamakan dengan Owner (peringkat 4). Keputusan ajuan hapus: **Kepala Depo ke atas** (aturan lama "hanya Owner" diganti sesuai kesepakatan terbaru).
- Foto/dokumen saat Catat masuk dan Keluar hanya bila **satu kontainer**; banyak kontainer: tambahkan dari detail.
- Seal kosong pada Catat masuk disimpan "–" (server mewajibkan isi untuk status di depo).
- Kolom "Dipotret oleh" dihapus: server mencatat peran pengunggah.
- HP sopir disimpan di `containers/{id}/pribadi/kontak` (Admin ke atas).
- Bon muat diterbitkan saat **keluar** (sesuai fungsi `kontainerKeluar` dan prototipe); dokumen `ir-bon-denah-kontainer.md` menulis "bon muat saat masuk": lihat pertanyaan.
- Standar foto mengikuti CLAUDE.md dan prototipe (4 sisi + atas + bawah). `aturan-upload-berkas.md` §2 menulis truk depan/samping: server menerima keduanya; lihat pertanyaan.

## Cara mengecek
`npm run uji:rules`, `npm run uji:fungsi`, `npm run uji:tampilan`. Jalankan manual: `firebase emulators:start --only firestore,auth,functions,storage` lalu buka `public/app.html` lewat server statis; atau tinjau setelah deploy ke hosting.
