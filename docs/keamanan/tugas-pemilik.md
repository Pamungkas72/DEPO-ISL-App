# Tugas keamanan yang hanya bisa dilakukan pemilik

Tanpa nilai rahasia di berkas ini; hanya daftar langkah.

- [ ] Aktifkan secret scanning, push protection, dan Dependabot alerts di repo ini.
- [ ] Lindungi branch `main` (wajib PR dan CI hijau).
- [ ] Verifikasi 2 langkah di akun GitHub dan Google pemilik.
- [ ] Batasi kunci API web Firebase ke domain aplikasi; periksa Authorized domains; App Check.
- [ ] Pasang budget dan alert penagihan Blaze.
- [ ] Rotasi kredensial database lama dan kunci token lama setelah migrasi.
- [ ] **Actions ke Firebase tanpa kunci rahasia (WIF):** ikuti `docs/panduan/github-actions-firebase.md` (Cloud Shell sekali, environment `deploy` dan `produksi` dengan Required reviewers, tiga variabel, secret `AKUN_AWAL`, perlindungan branch `main`).

## Absen DEPO (20 Des 2026)
- [ ] Buat akun layanan khusus pengirim jadwal di `depo-isl-1` (hak minimal: hanya mengenakan identitas fungsi `jadwalBerubah`/`jadwalUlang`), jadikan akun layanan runtime fungsi itu, lalu sampaikan emailnya ke sesi ISL HUB untuk parameter `DEPO_SA_EMAIL`. Tanpa ini jadwal tidak terkirim dan `TIDAK_TERJADWAL` muncul di ISL HUB.
- [ ] Nyalakan `ABSEN_AKTIF` di `public/js/konfigurasi.js` (lewat PR) hanya setelah fungsi absen ISL HUB dirilis dan HRD menautkan akun depo.
- [ ] Konfirmasi ke ISL HUB: `depoId` = `depo-hlc`, origin produksi `https://depo-isl-1.web.app`, pemetaan peran (`owner`, `admin_pusat`, `head` = Kepala Depo, `admin` = Admin Depo, `krani`).
- [ ] Push pengingat (belum dibangun): berikan konfigurasi web messaging proyek ISL HUB (`messagingSenderId`, `appId`) dan kunci VAPID web push; tambahkan origin `https://depo-isl-1.web.app` ke pembatasan referrer kunci API web ISL HUB; di iPhone web push hanya jalan bila aplikasi dipasang ke layar utama.
- [ ] Sebelum deploy fungsi jadwal: aktifkan API Cloud Scheduler dan Eventarc di `depo-isl-1` (pemicu Firestore `jadwalBerubah` dan jadwal 15 menit `jadwalUlang` butuh keduanya) dan sesuaikan peran workflow deploy bila perlu.
- [ ] Setelah deploy hosting: periksa dengan `curl -I` bahwa `/absen` memuat `Permissions-Policy: camera=(self), ... geolocation=(self)` dan halaman lain tetap `camera=(), geolocation=()` (urutan aturan header Firebase).
