# Jawaban pemilik atas pertanyaan terbuka halaman Kontainer (22 Des 2026)

Sumber: pop-up sesi 22 Des 2026. Daftar asal: `pertanyaan-terbuka-kontainer.md` (nomor sama).

| # | Pertanyaan | Keputusan | Status |
|---|---|---|---|
| 1 | Foto standar | **4 sisi kontainer + truk depan (nopol terlihat) + truk samping**; atas/bawah tidak dipakai (kembali ke keputusan 17 Des). Maks 10 per arah | Dibangun; `CLAUDE.md` dan `halaman-kontainer.md` diperbarui. Server menerima sisi lama (atas/bawah) agar data lama aman |
| 2 | Bon muat | **Muat = karcis kontainer keluar dari depo; bongkar = karcis penerimaan (masuk)** (penjelasan pemilik). Jadi bon muat terbit saat **keluar**, karcis bongkar saat masuk | Sudah demikian di aplikasi. `ir-bon-denah-kontainer.md` yang menulis "bon muat saat masuk" dan "bon bongkar saat keluar" tertukar; dikoreksi di sesi IR |
| 3 | Seal kosong saat Catat masuk | **Boleh kosong**, dilengkapi nanti | Dibangun (server tidak lagi mewajibkan seal) |
| 4 | Beda data belum diverifikasi | **Ditahan**: kontainer tidak bisa keluar sampai Kepala Depo memverifikasi | Dibangun (tombol nonaktif + server menolak `failed-precondition`) |
| 5 | Pemutus ajuan hapus | **Kepala Depo ke atas** | Sudah sesuai |
| 6 | Laporan Krani | **Layar HP Krani khusus** | Prototipe dulu, sesi berikutnya |
| 7 | Batas 14 hari per customer | Diatur di **halaman Customer/Tarif** nanti; sementara 14 untuk semua | Menunggu halaman itu |
| 8 | Customer baru saat Catat masuk | **Dibuat otomatis** (forwarder) | Sudah sesuai |
| 9 | Penyedia email | **Resend** | Dibangun bersama Pusat laporan; pemilik menyiapkan akun dan domain (`tugas-pemilik.md`) |
| 10 | Masa tautan dan lampiran | **Tautan maks 7 hari, lampiran email maks 10 MB** (lebih dari itu dikirim sebagai tautan unduh) | Tercatat untuk Pusat laporan |
| 11 | Excel E2 dan PDF P2 lengkap | Sesi berikutnya bersama Pusat laporan | Terjadwal |
| 12 | PDF gabungan dokumen | **Tetap ZIP dulu** | Sudah sesuai |
| 13 | Urutan IR/denah/Bon bongkar/karcis stripping | **Sebelum Pusat laporan** | Terjadwal |
| 14 | Arsip PDF hasil cetak | **Tidak dulu**, cukup cetak | Sudah sesuai |
| 15 | Portal customer tanpa login | **Buat prototipe dulu, pemilik komentar untuk revisi konsep.** Isi yang diinginkan: seluruh informasi data kontainer milik customer itu, tautan/pratinjau foto dan dokumen, filter, hingga grafik | Prototipe di sesi berikutnya |
| 16 | Halaman Tautan aktif (daftar/cabut) untuk Admin | **Ya**, dibuat bersama portal customer | Terjadwal |
| 17 | Tugas pemilik (CORS, IAM, TTL, domain pendek, email, EXIF) | Daftar di `docs/keamanan/tugas-pemilik.md` | Menunggu pemilik |
| 18 | Urutan halaman Dokumen, Hapus, Akun, Tarif | Belum dibahas | Sesi berikutnya |

## Urutan sesi berikutnya (hasil jawaban)
1. Prototipe portal customer tanpa login (komentar, revisi) dan layar HP Krani (laporan Krani).
2. IR masuk/keluar, denah per tipe, Bon bongkar/muat, karcis stripping/stuffing (prototipe lalu bangun).
3. Pusat laporan + email Resend + Excel E2 + PDF P2.
4. Halaman Customer/Tarif (batas hari per customer), Dokumen, Hapus, Akun.

## Kemajuan 22 Des 2026 (sesi prototipe)
- Prototipe **portal customer + Tautan aktif**: `docs/prototipe/portal-customer.html` (artefak privat, menunggu komentar Ega). Pertanyaan ada di halaman prototipe.
- Prototipe **layar HP Krani (laporan Krani)**: `docs/prototipe/krani-laporan.html` (artefak privat, menunggu komentar Ega).
- Setelah komentar diselesaikan: tulis `docs/kesepakatan/portal-customer.md` dan `laporan-krani.md`, minta "Sepakat, bangun", lalu bangun (server `tautanDaftar` untuk halaman Tautan aktif belum ada; `tautanCabut` dan `kontainerLaporanKrani` sudah ada).
