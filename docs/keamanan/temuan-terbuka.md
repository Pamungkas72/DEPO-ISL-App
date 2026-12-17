# Temuan keamanan terbuka (urut risiko)

Catat temuan yang belum diperbaiki di sini: tingkat (tinggi/sedang/rendah), lokasi, dampak singkat. **Tanpa data customer, rahasia, atau contoh baris asli.**

| # | Tingkat | Temuan | Status |
|---|---|---|---|
| 1 | Tinggi | Kredensial database dan kunci penandatangan token sistem lama tersimpan di kode repo privat legacy. Rotasi setelah migrasi (lihat `SECURITY.md`). | Terbuka |
| 2 | Sedang | Hash password sistem lama SHA-512 tanpa salt. Tidak dimigrasikan; akun baru lewat Firebase Auth. | Terbuka sampai migrasi akun selesai |
| 3 | Sedang | Fungsi `verifikasiBerkas` belum dideploy (butuh paket Blaze). Selama belum aktif, berkas baru tidak bisa dibaca lewat aplikasi, sehingga fitur foto belum bisa dipakai; tidak ada celah terbuka, hanya fitur tertahan. | Menunggu deploy (tugas pemilik) |
| 4 | Sedang | Pemeriksaan PDF/XLSX heuristik, tanpa pemindai antivirus. Dokumen berbahaya yang lolos hanya bisa diunggah Admin Depo ke atas dan hanya diunduh. | Terbuka: pertimbangkan pemindaian malware Cloud Storage |
| 5 | Rendah | Klien belum ada: lapis 1 (gambar dibaca dan di-encode ulang lewat canvas) baru tertulis di `docs/aturan-upload-berkas.md` §3 dan §7. | Dibuat bersama halaman unggah pertama |
| 6 | Rendah | `containers/<id>/uploadDitolak` belum punya aturan baca di Firestore, sehingga admin depo belum bisa melihat unggahan yang ditolak (aman: default tolak). Alasan memuat nama entri dari pengunggah: UI wajib escape HTML. | Dibuat bersama UI notifikasi |
| 7 | Rendah | Cek ZIP memakai ukuran dari central directory yang dikarang pengunggah (bukan perlindungan zip-bomb bagi pengunduh); DDE/`xl/connections.xml` tidak diperiksa. Hanya Admin Depo ke atas yang bisa mengunggah dokumen. | Terbuka: pemindai malware (butir 4) |
