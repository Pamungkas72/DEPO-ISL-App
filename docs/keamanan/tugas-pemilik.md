# Tugas keamanan yang hanya bisa dilakukan pemilik

Tanpa nilai rahasia di berkas ini; hanya daftar langkah.

- [ ] Aktifkan secret scanning, push protection, dan Dependabot alerts di repo ini.
- [ ] Lindungi branch `main` (wajib PR dan CI hijau).
- [ ] Verifikasi 2 langkah di akun GitHub dan Google pemilik.
- [ ] Batasi kunci API web Firebase ke domain aplikasi; periksa Authorized domains; App Check.
- [ ] Pasang budget dan alert penagihan Blaze.
- [ ] Rotasi kredensial database lama dan kunci token lama setelah migrasi.
- [ ] **Actions ke Firebase tanpa kunci rahasia (WIF):** ikuti `docs/panduan/github-actions-firebase.md` (Cloud Shell sekali, environment `deploy` dan `produksi` dengan Required reviewers, tiga variabel, secret `AKUN_AWAL`, perlindungan branch `main`).
- [ ] Beri akun layanan Cloud Functions peran **Service Account Token Creator** pada dirinya sendiri (agar `tautanFoto` dapat menandatangani URL unduh 5 menit), lalu uji satu tautan foto.
- [ ] Tambahkan TTL Firestore untuk koleksi `tautan` (field `hapusPada`).
- [x] Atur **CORS bucket Storage** untuk domain Hosting (header terverifikasi aktif 22 Des 2026).
- [ ] Uji satu foto dan satu unduhan ZIP di produksi dengan akun asli.
- [ ] Putuskan penyedia email pengirim (mis. Resend), verifikasi domain ISL, simpan kuncinya lewat Secret Manager (bukan di repo) sebelum jadwal laporan email diaktifkan.
- [ ] Sediakan **domain pendek** (mis. subdomain ISL) untuk tautan berbagi customer dan arahkan ke Hosting; setelah itu fungsi pembentuk tautan memakainya (`temuan-terbuka.md` #9).
- [ ] Putuskan: metadata EXIF foto dibuang atau dipertahankan sebagai bukti (`temuan-terbuka.md` #10).
- [ ] Tambahkan TTL Firestore untuk koleksi `permintaanData` (field `hapusPada`; memuat nama dan kontak pemohon, `temuan-terbuka.md` #12).
- [ ] Sesudah PR tautan berbagi digabung: deploy Rules, indeks, fungsi, lalu Hosting. Hapus fungsi lama `tautanPerpanjang` (`firebase functions:delete`). Tautan lama otomatis tidak berlaku.
- [ ] Nonaktifkan/hapus akun lama berperan customer di Authentication (bila ada).
- [ ] TTL Firestore field `hapusPada` untuk `aksesTautan` dan subkoleksi `kode`.
- [ ] Ubah portal ISL HUB: hapus "Daftar akun" pada chip DEPO (`login-satu-portal.md` baris 5).
- [ ] Sebelum deploy fungsi: periksa kuota CPU Cloud Run (37 fungsi x 0,5 = 18,5 CPU).
- [ ] Deploy indeks komposit `containers`: `customerId` + `tglKeluar` (setelah perbaikan `temuan-terbuka.md` #13).
