# Pertanyaan terbuka halaman Kontainer (untuk dijawab pemilik setelah mencoba aplikasi)

**SUDAH DIJAWAB 22 Des 2026: lihat `jawaban-pemilik-kontainer.md`** (no. 18 belum dibahas). Dibuat 22 Des 2026. Jawaban disalin ke `halaman-kontainer.md` / dokumen terkait, lalu dibangun di revisi berikutnya. Jawaban rekomendasi saya ditulis lebih dulu.

## A. Aturan dan alur
1. **Foto standar**: `CLAUDE.md` (4 sisi + atas + bawah) berbeda dengan `aturan-upload-berkas.md` §2 (4 sisi + truk depan + truk samping). Rekomendasi: pakai **atas+bawah** (kontainer sebagai alat bukti) dan truk depan/samping sebagai foto tambahan opsional. Mana yang dipakai?
2. **Bon muat** saat masuk atau saat keluar? Aplikasi menerbitkan saat **keluar** (nomor `BM-yymm-nnnn`, maks 2 kontainer per bon). `ir-bon-denah-kontainer.md` menulis "bon muat saat masuk". Rekomendasi: bon muat saat keluar; saat masuk hanya karcis bongkar.
3. **Seal kosong** saat Catat masuk: sekarang disimpan "–". Wajibkan seal (sesuai server), atau boleh kosong dan dilengkapi nanti?
4. **Verifikasi beda data**: apakah kontainer dengan beda data yang belum diverifikasi **tidak boleh keluar**? (sekarang boleh)
5. **Hapus**: konfirmasi bahwa Kepala Depo ke atas yang memutus ajuan hapus (mengganti "hanya Owner").
6. **Laporan Krani**: siapa membuatnya dan dari layar mana (HP Krani)? Perlu prototipe layar Krani.
7. **Batas 14 hari per customer**: di mana mengaturnya (halaman Customer/Tarif)? Sekarang tetap 14 untuk semua.
8. **Customer baru** yang diketik saat Catat masuk dibuat otomatis (jenis forwarder). Boleh, atau harus dibuat dulu oleh Admin Pusat?

## B. Laporan, cetak, kirim
9. **Pusat laporan**: sepakati bentuk jadwal yang disimpan server (kolom Excel, lampiran, penerima, riwayat kirim) dan penyedia email (Resend atau lain), alamat pengirim ISL, tanda tangan email.
10. **Batas ukuran lampiran email** dan masa berlaku tautan (maks 7 hari sekarang).
11. **Excel E2 lengkap** (ringkasan, grafik volume, periode otomatis, kolom No. IR) dan **PDF P2**: dibangun di sesi mana?
12. **PDF gabungan semua dokumen**: butuh fungsi server (batas ukuran). Sementara ZIP. Lanjut?
13. **IR masuk/keluar, denah, Bon bongkar, karcis stripping/stuffing**: urutan pembangunan dan kapan prototipe IR dikunci.
14. Cetak memakai **dialog cetak peramban** (A5/A4). Perlu PDF terunggah otomatis ke lampiran kontainer (arsip) setelah dicetak?

## C. Customer
15. **Portal customer tanpa login** (tautan bertoken): UI khusus, ZIP semua foto dan dokumen, pratinjau foto, tampil **isu kondisi + No. IR**? Masa berlaku dan jumlah tautan aktif per customer.
16. Tautan bisa dicabut dan didaftar: perlu halaman "Tautan aktif" untuk Admin?

## D. Teknis/pemilik
17. Tugas pemilik: CORS bucket Storage (agar penampil foto/ZIP jalan di domain produksi), izin Token Creator untuk `tautanFoto`, TTL `tautan`, App Check, akun email pengirim. Lihat `docs/keamanan/tugas-pemilik.md`.
18. Halaman lain di rel menu (Dokumen, Hapus, Akun, Tarif): urutan prototipe dan pembangunan.
