# Temuan keamanan terbuka (urut risiko)

Catat temuan yang belum diperbaiki di sini: tingkat (tinggi/sedang/rendah), lokasi, dampak singkat. **Tanpa data customer, rahasia, atau contoh baris asli.**

| # | Tingkat | Temuan | Status |
|---|---|---|---|
| 1 | Tinggi | Kredensial database dan kunci penandatangan token sistem lama tersimpan di kode repo privat legacy. Rotasi setelah migrasi (lihat `SECURITY.md`). | Terbuka |
| 2 | Sedang | Hash password sistem lama SHA-512 tanpa salt. Tidak dimigrasikan; akun baru lewat Firebase Auth. | Terbuka sampai migrasi akun selesai |
| 3 | Sedang | Fungsi `verifikasiBerkas` belum dideploy (butuh paket Blaze). Selama belum aktif, berkas baru tidak bisa dibaca siapa pun, sehingga fitur foto belum bisa dipakai; tidak ada celah terbuka, hanya fitur tertahan. | Menunggu deploy (tugas pemilik) |
| 4 | Sedang | Pemeriksaan PDF/XLSX heuristik, tanpa pemindai antivirus. Dokumen berbahaya yang lolos hanya bisa diunggah Admin Depo ke atas dan hanya diunduh. | Terbuka: pertimbangkan pemindaian malware Cloud Storage |
| 5 | Rendah | Klien belum ada: lapis 1 (gambar dibaca dan di-encode ulang lewat canvas) baru tertulis di `docs/aturan-upload-berkas.md` §3 dan §7. | Dibuat bersama halaman unggah pertama |
