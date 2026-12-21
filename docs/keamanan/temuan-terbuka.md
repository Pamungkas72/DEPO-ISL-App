# Temuan keamanan terbuka (urut risiko)

Catat temuan yang belum diperbaiki di sini: tingkat (tinggi/sedang/rendah), lokasi, dampak singkat. **Tanpa data customer, rahasia, atau contoh baris asli.**

| # | Tingkat | Temuan | Status |
|---|---|---|---|
| 1 | Tinggi | Kredensial database dan kunci penandatangan token sistem lama tersimpan di kode repo privat legacy. Rotasi setelah migrasi (lihat `SECURITY.md`). | Terbuka |
| 2 | Sedang | Hash password sistem lama SHA-512 tanpa salt. Tidak dimigrasikan; akun baru lewat Firebase Auth. | Terbuka sampai migrasi akun selesai |
| 3 | Rendah | Login serah-terima dapat dimanfaatkan penyerang yang punya akun aktif (kode untuk akunnya sendiri dikirim sebagai tautan ke korban, berlaku 60 detik). Mitigasi: email akun ditampilkan setelah masuk. Perbaikan penuh: ikat kode ke status acak dari tab asal (perlu rancangan lintas origin) atau App Check. | Terbuka |
| 4 | Rendah | App Check belum aktif untuk fungsi publik (`mintaAkun`, `tukarKodeMasuk`); batas laju per alamat dan global sudah ada. | Terbuka |
| 5 | Rendah | TTL Firestore untuk `kodeMasuk` dan `batasLaju`. | Selesai 18 Des 2026 (TTL aktif) |
| 6 | Sedang | Akun layanan pengirim jadwal ke ISL HUB belum dibuat; sebelum itu jadwal tidak terkirim (kegagalan aman, tidak membuka data). Lihat `tugas-pemilik.md`. | Terbuka |
| 7 | Rendah | Aturan Firestore `jadwalShift` memeriksa bentuk dokumen tetapi tidak nilai isi `shifts`; nilai di luar 1/2/null dibuang oleh fungsi pengirim. Penulis hanya Kepala Depo/Owner. | Diterima |
