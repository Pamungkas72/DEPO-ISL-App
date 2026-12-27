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
- [ ] Sesudah PR tautan berbagi digabung (Rules, indeks, dan Hosting ter-deploy otomatis): selesaikan bagian App Check di bawah, **lalu** jalankan "Deploy fungsi". Sampai itu selesai, halaman Tautan berbagi galat dan tautan baru belum bisa dibuat. Hapus fungsi lama `tautanPerpanjang` (`firebase functions:delete`). Tautan lama otomatis tidak berlaku.
- [ ] Nonaktifkan/hapus akun lama berperan customer di Authentication (bila ada).
- [ ] TTL Firestore field `hapusPada` untuk `aksesTautan` dan subkoleksi `kode`.
- [ ] Ubah portal ISL HUB: hapus "Daftar akun" pada chip DEPO (`login-satu-portal.md` baris 5).
- [ ] Sebelum deploy fungsi: periksa kuota CPU Cloud Run (38 fungsi x 0,5 = 19 CPU).
- [ ] Deploy indeks komposit `containers`: `customerId` + `tglKeluar` (setelah perbaikan `temuan-terbuka.md` #13).

## App Check halaman tautan (WAJIB sebelum deploy fungsi)
Tanpa langkah ini, deploy fungsi berhenti sendiri; bila dipaksa, semua tautan customer ditolak.
- [ ] Google Cloud Console (project `depo-isl-1`) → **reCAPTCHA** → aktifkan reCAPTCHA Enterprise API → buat kunci jenis **Website** berbasis skor (tanpa kotak centang), domain `depo-isl-1.web.app` dan `depo-isl-1.firebaseapp.com` (tambah domain pendek bila sudah ada). Jangan daftarkan `localhost`.
- [ ] Firebase Console → **App Check** → tab Apps → aplikasi web → **reCAPTCHA Enterprise** → tempel kunci tadi → TTL 1 jam → Save.
- [ ] Bila kunci API web dibatasi: izinkan juga **Firebase App Check API**, dan domain `depo-isl-1.web.app` di pembatasan HTTP referrer.
- [ ] **Jangan tekan "Enforce"** untuk Firestore, Storage, atau Authentication: aplikasi internal dan portal belum mengirim token App Check dan akan terkunci.
- [ ] Isi kunci situs itu (publik, bukan rahasia) di `public/js/konfigurasi.js` → `KUNCI_APPCHECK`, gabungkan ke `main`, tunggu Hosting ter-deploy, **baru** jalankan "Deploy fungsi".
- [ ] Buka satu tautan asli dari HP untuk memastikan lolos. Pantau Firebase Console → App Check → metrik Cloud Functions.
- [ ] Pasang budget alert (lihat di atas) dan periksa kuota harga reCAPTCHA.
- [ ] TTL Firestore field `hapusPada` untuk collection group `ringkasan`.
- [ ] Opsional: atur ambang saklar di Firestore `sistem/tautanPublik` field `ambang` (bawaan 5000).
