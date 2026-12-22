# Temuan keamanan terbuka (urut risiko)

Catat temuan yang belum diperbaiki di sini: tingkat (tinggi/sedang/rendah), lokasi, dampak singkat. **Tanpa data customer, rahasia, atau contoh baris asli.**

| # | Tingkat | Temuan | Status |
|---|---|---|---|
| 1 | Tinggi | Kredensial database dan kunci penandatangan token sistem lama tersimpan di kode repo privat legacy. Rotasi setelah migrasi (lihat `SECURITY.md`). | Terbuka |
| 2 | Sedang | Hash password sistem lama SHA-512 tanpa salt. Tidak dimigrasikan; akun baru lewat Firebase Auth. | Terbuka sampai migrasi akun selesai |
| 3 | Rendah | Login serah-terima dapat dimanfaatkan penyerang yang punya akun aktif (kode untuk akunnya sendiri dikirim sebagai tautan ke korban, berlaku 60 detik). Mitigasi: email akun ditampilkan setelah masuk. Perbaikan penuh: ikat kode ke status acak dari tab asal (perlu rancangan lintas origin) atau App Check. | Terbuka |
| 4 | Rendah | App Check belum aktif untuk fungsi publik (`mintaAkun`, `tukarKodeMasuk`); batas laju per alamat dan global sudah ada. | Terbuka |
| 5 | Rendah | TTL Firestore untuk `kodeMasuk` dan `batasLaju`. | Selesai 18 Des 2026 (TTL aktif) |
| 6 | Sedang | `containers` dapat dibaca customer langsung lewat Firestore (viewerIds); field `sopir`, `lapKrani`, `catatan`, `ajuanHapus.alasan`, `beda.catatan`, `petugas`, `tujuan`, `dibuatOleh` ikut terbaca (dan subkoleksi `photos/docs` memuat `oleh`/`olehNama`) (aturan tidak bisa menyaring field). Jalur customer yang disepakati memakai `tautanBaca` (disaring). Sebelum halaman customer berlogin dibuat: pindahkan field internal ke subdokumen staf, atau tutup baca langsung customer. | Terbuka |
| 7 | Rendah | `tautanFoto` memakai URL bertanda tangan; butuh izin IAM Token Creator bagi akun layanan fungsi (lihat `tugas-pemilik.md`). | Terbuka sampai izin diberikan |
| 8 | Rendah | Tautan berbagi customer memakai domain Hosting penuh (`/lihat#token` 43 karakter), belum domain pendek; URL unduh bertanda tangan memuat nama bucket (berlaku 5 menit). CLAUDE.md meminta tautan pendek tanpa nama project. | Terbuka sampai domain kustom pendek (`tugas-pemilik.md`) |
| 9 | Rendah | Foto JPEG di bawah batas ukuran diunggah apa adanya, sehingga metadata EXIF (GPS, perangkat) ikut tersimpan dan bisa diunduh customer. Keputusan pemilik: dibuang atau dipertahankan sebagai bukti. | Terbuka (menunggu keputusan) |
| 10 | Rendah | Batas 100 komentar per kontainer di `tautanKomentar` diperiksa di luar transaksi; panggilan serentak dapat melampauinya sedikit. | Terbuka |
| 11 | Sedang | `permintaanData` memuat nama, kontak, dan alasan pemohon (customer tanpa akun); `hapusPada` 90 hari, butuh TTL Firestore aktif (lihat `tugas-pemilik.md`). Klien admin wajib meng-escape isian ini. | Terbuka sampai TTL aktif |
| 12 | Sedang | `tautanBaca` mengambil maks 1000 kontainer per customer sebelum disaring jendela 3 bulan; customer dengan > 1000 kontainer sepanjang masa dapat kehilangan kontainer di depo. Perbaikan: dua kueri (status di depo; `tglKeluar` ≥ awal) + indeks komposit `customerId + tglKeluar` (butuh deploy indeks). | Terbuka |
| 13 | Rendah | `tautanFotoBanyak` menandatangani hingga 500 URL per panggilan lewat IAM; pantau waktu dan kuota. Batas laju per IP memakai alamat paling kanan `X-Forwarded-For`: customer di satu NAT berbagi batas (mitigasi: batas per token). | Terbuka |
