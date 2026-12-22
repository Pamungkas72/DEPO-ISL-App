# Temuan keamanan terbuka (urut risiko)

Catat temuan yang belum diperbaiki di sini: tingkat (tinggi/sedang/rendah), lokasi, dampak singkat. **Tanpa data customer, rahasia, atau contoh baris asli.**

| # | Tingkat | Temuan | Status |
|---|---|---|---|
| 1 | Tinggi | Kredensial database dan kunci penandatangan token sistem lama tersimpan di kode repo privat legacy. Rotasi setelah migrasi (lihat `SECURITY.md`). | Terbuka |
| 2 | Sedang | Hash password sistem lama SHA-512 tanpa salt. Tidak dimigrasikan; akun baru lewat Firebase Auth. | Terbuka sampai migrasi akun selesai |
| 3 | Rendah | Login serah-terima dapat dimanfaatkan penyerang yang punya akun aktif (kode untuk akunnya sendiri dikirim sebagai tautan ke korban, berlaku 60 detik). Mitigasi: email akun ditampilkan setelah masuk. Perbaikan penuh: ikat kode ke status acak dari tab asal (perlu rancangan lintas origin) atau App Check. | Terbuka |
| 4 | Rendah | App Check belum aktif untuk fungsi publik (`mintaAkun`, `tukarKodeMasuk`); batas laju per alamat dan global sudah ada. | Terbuka |
| 5 | Rendah | TTL Firestore untuk `kodeMasuk` dan `batasLaju`. | Selesai 18 Des 2026 (TTL aktif) |
| 6 | Rendah | Dependensi dev (`tar` lewat `firebase-tools`, `glob`/`minimatch`, `@opentelemetry/core`) masih ditandai `npm audit`. Hanya alat uji/deploy di CI, tidak ikut ke produksi (`npm audit --omit=dev` dan `functions`: 0 temuan). Pembaruan 21 Des 2026: `firebase-tools` 15, `firebase` 13, `@firebase/rules-unit-testing` 6 (kritis dan tinggi turun dari 4 jadi 1; uji aturan 28/28 dan uji fungsi 7/7 lulus). `firebase-tools` 16 butuh Java 25 (CI memakai 21), jadi belum dinaikkan. Catatan: `firebase` 13 dan `rules-unit-testing` 6 menyatakan Node >=24 sedangkan CI memakai Node 22 (hanya peringatan, uji lulus; hanya untuk uji aturan, bukan produksi); naikkan CI ke Node 24 pada kesempatan berikut. | Terbuka (menunggu rilis perbaikan upstream) |
| 7 | Sedang | `containers` dapat dibaca customer langsung lewat Firestore (viewerIds); field `sopir`, `lapKrani`, `catatan`, `ajuanHapus.alasan`, `beda.catatan`, `petugas`, `tujuan`, `dibuatOleh` ikut terbaca (dan subkoleksi `photos/docs` memuat `oleh`/`olehNama`) (aturan tidak bisa menyaring field). Jalur customer yang disepakati memakai `tautanBaca` (disaring). Sebelum halaman customer berlogin dibuat: pindahkan field internal ke subdokumen staf, atau tutup baca langsung customer. | Terbuka |
| 8 | Rendah | `tautanFoto` memakai URL bertanda tangan; butuh izin IAM Token Creator bagi akun layanan fungsi (lihat `tugas-pemilik.md`). | Terbuka sampai izin diberikan |
| 9 | Rendah | Tautan berbagi customer memakai domain Hosting penuh (`/lihat#token` 43 karakter), belum domain pendek; URL unduh bertanda tangan memuat nama bucket (berlaku 5 menit). CLAUDE.md meminta tautan pendek tanpa nama project. | Terbuka sampai domain kustom pendek (`tugas-pemilik.md`) |
| 10 | Rendah | Foto JPEG di bawah batas ukuran diunggah apa adanya, sehingga metadata EXIF (GPS, perangkat) ikut tersimpan dan bisa diunduh customer. Keputusan pemilik: dibuang atau dipertahankan sebagai bukti. | Terbuka (menunggu keputusan) |
| 11 | Rendah | Batas 100 komentar per kontainer di `tautanKomentar` diperiksa di luar transaksi; panggilan serentak dapat melampauinya sedikit. | Terbuka |
