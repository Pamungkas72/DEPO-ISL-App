# Tugas keamanan yang hanya bisa dilakukan pemilik

Tanpa nilai rahasia di berkas ini; hanya daftar langkah.

- [ ] Aktifkan secret scanning, push protection, dan Dependabot alerts di repo ini.
- [ ] Lindungi branch `main` (wajib PR dan CI hijau).
- [ ] Verifikasi 2 langkah di akun GitHub dan Google pemilik.
- [ ] Batasi kunci API web Firebase ke domain aplikasi; periksa Authorized domains; App Check.
- [ ] Pasang budget dan alert penagihan Blaze.
- [ ] Rotasi kredensial database lama dan kunci token lama setelah migrasi.
- [ ] Deploy fungsi `verifikasiBerkas` (`firebase deploy --only functions`); butuh paket Blaze. Pastikan region fungsi di `functions/src/index.js` sama dengan lokasi bucket Storage.
- [ ] Pertimbangkan pemindaian malware untuk bucket Storage (mis. ekstensi/solusi Cloud Storage malware scanning) sebagai lapis tambahan untuk PDF dan Excel.
