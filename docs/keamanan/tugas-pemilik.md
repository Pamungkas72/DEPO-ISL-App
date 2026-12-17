# Tugas keamanan yang hanya bisa dilakukan pemilik

Tanpa nilai rahasia di berkas ini; hanya daftar langkah.

- [ ] Aktifkan secret scanning, push protection, dan Dependabot alerts di repo ini.
- [ ] Lindungi branch `main` (wajib PR dan CI hijau).
- [ ] Verifikasi 2 langkah di akun GitHub dan Google pemilik.
- [ ] Batasi kunci API web Firebase ke domain aplikasi; periksa Authorized domains; App Check.
- [ ] Pasang budget dan alert penagihan Blaze.
- [ ] Rotasi kredensial database lama dan kunci token lama setelah migrasi.
- [ ] **Deploy otomatis aturan:** buat akun layanan khusus deploy lalu simpan sebagai secret `FIREBASE_SERVICE_ACCOUNT`.
  1. Google Cloud Console, proyek `depo-isl-1`, IAM & Admin, Service Accounts, Create: nama `github-deploy-aturan`.
  2. Beri peran: **Firebase Rules Admin** dan **Cloud Datastore Index Admin** (jangan Owner/Editor).
  3. Keys, Add key, JSON. Berkas terunduh.
  4. GitHub repo, Settings, Secrets and variables, Actions, New repository secret: nama `FIREBASE_SERVICE_ACCOUNT`, isi seluruh JSON.
  5. Hapus berkas JSON dari komputer. Jangan dikirim lewat chat atau dimasukkan ke repo.
  6. Actions, Deploy Firebase, Run workflow (pada `main`) untuk uji pertama.
