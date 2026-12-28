# Tugas keamanan yang hanya bisa dilakukan pemilik

Tanpa nilai rahasia di berkas ini; hanya daftar langkah.

- [x] Secret scanning dan push protection aktif (diperiksa 28 Des 2026).
- [ ] Dependabot, aturan `main`, dan setelan Actions: tutorial T5-T6 di bawah.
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

## Tutorial langkah demi langkah (28 Des 2026)
Urut dari yang paling penting. Nama menu bisa sedikit berbeda. Sesudah T1-T3, **coba login dari portal dan buka satu kontainer**; bila gagal, batalkan setelan terakhir.

### T1. Tutup pendaftaran akun dari luar (5 menit)
1. https://console.firebase.google.com → project `depo-isl-1` → **Authentication** → **Settings**.
2. **User actions**: hilangkan centang **Enable create (sign-up)** dan **Enable delete**; centang **Email enumeration protection** → Save.
3. Akun pegawai tetap bisa dibuat lewat skrip atau Console. Bila muncul tombol "Upgrade to Identity Platform", baca biayanya dulu.

### T2. Password dan 2 langkah
1. **Authentication → Settings → Password policy**: minimal 12 karakter, mode **Require**. Jangan centang "force upgrade on sign-in" sebelum pegawai diberi tahu.
2. Akun Google pemilik: https://myaccount.google.com/security → **Verifikasi 2 langkah** (pakai aplikasi autentikator atau passkey).
3. Akun GitHub: https://github.com/settings/security → **Two-factor authentication**.

### T3. Batasi API key web
1. https://console.cloud.google.com/apis/credentials (pilih `depo-isl-1`) → **Browser key (auto created by Firebase)**.
2. **Application restrictions → Websites**: `https://depo-isl-1.web.app/*`, `https://depo-isl-1.firebaseapp.com/*`, dan alamat portal ISL HUB (lihat `ASAL_PORTAL` di `functions/konfigurasi.js`) diikuti `/*`.
3. **API restrictions → Restrict key**: Identity Toolkit API, Token Service API, Cloud Firestore API, Cloud Storage for Firebase API, Firebase Installations API, Firebase App Check API → Save. Tunggu 5 menit, lalu coba login, buka daftar kontainer, dan unggah satu foto.
4. **Authentication → Settings → Authorized domains**: sisakan domain aplikasi dan portal; hapus `localhost`.

### T4. Alarm biaya dan cadangan data
1. https://console.cloud.google.com/billing → **Budgets & alerts → Create budget** → project `depo-isl-1`, angka bulanan, ambang 50%, 90%, 100% (email). Alarm hanya memberi tahu, tidak menghentikan.
2. https://console.cloud.google.com/firestore → database → **Disaster recovery**: aktifkan **Point-in-time recovery** dan jadwal **backup harian** (simpan 14 hari). Ada biaya penyimpanan.

### T5. GitHub: repo `DEPO-ISL-App` → Settings
1. **Advanced Security**: aktifkan **Dependabot alerts**, **Dependabot security updates**, dan **Private vulnerability reporting**.
2. **Actions → General**: centang **Require actions to be pinned to a full-length commit SHA** (sesudah perubahan ini ada di `main`); **Fork pull request workflows** → *Require approval for all external contributors*; **Workflow permissions** → *Read repository contents*.
3. **Collaborators**: hapus yang tidak dikenal. Periksa juga **Deploy keys** dan **Webhooks**.

### T6. GitHub: lindungi `main` dan environment
1. **Branches / Rules** untuk `main`: wajib pull request, wajib status check **rules**, blokir force push dan penghapusan. Jangan wajibkan "review code owner" bila Anda satu-satunya pemilik: PR Anda sendiri akan macet.
2. **Environments** `deploy-fungsi` dan `produksi`: **Required reviewers** = Anda; **Deployment branches** = hanya `main`. Lakukan batas branch juga untuk `deploy` dan `produksi-master`.

### T7. Sesudah perubahan keamanan ini digabung
- Rules dan Hosting ter-deploy otomatis; fungsi belum. Ikuti bagian App Check di atas, lalu jalankan **Deploy fungsi**.
- **Segera coba unggah satu foto dan satu dokumen.** Bila pendaftarannya gagal, akun layanan fungsi kurang izin `storage.objects.update`: beri peran *Storage Object Admin* pada bucket itu (Cloud Console → Cloud Storage → bucket → Permissions).
- Cek pencabutan token (tidak bisa diuji di emulator): https://console.cloud.google.com/storage → bucket → `containers/…/photos/` → klik berkas uji → **Metadata** tidak boleh memuat `firebaseStorageDownloadTokens`.

### Keputusan yang ditunggu
- [x] Batas sesi pegawai 24 jam: disetujui dan dibangun 28 Des (`docs/kesepakatan/sesi-24-jam.md`).
- [ ] **Cabut token unduh berkas lama** (sesudah digabung): GitHub → Actions → **Skrip data produksi** → Run workflow → `cabut-token`, centang *terapkan* kosong (uji) → lihat jumlah di anotasi → jalankan lagi dengan *terapkan*. Bila gagal izin, beri akun layanan skrip (`GCP_SA_DATA`) peran *Storage Object Admin* pada bucket.
- [x] Daftar temuan dipindah ke repo privat `DEPO-ISL-Legacy` (folder `keamanan-depo/`) pada 28 Des.

