# Keamanan

## Melaporkan kerentanan
Jangan membuka issue publik untuk celah keamanan. Kirim lewat **Security > Report a vulnerability** di halaman repositori ini, atau hubungi pemilik proyek langsung. Sertakan langkah menirukan, dampak, dan versi.

## Yang perlu diketahui
- DEPO ISL adalah sistem PT Indo Sukses Logistik yang dipakai **pegawai dan customer**. Data bisnis dan data customer ada di Firebase (Firestore dan Storage), **bukan di repositori ini**.
- Repositori ini **publik**. Tidak boleh ada di sini: data customer, nomor kontainer/dokumen nyata, password atau hash, token, isi `.env`, kunci akun layanan, atau contoh baris dari database lama.
- Aturan untuk setiap perubahan (orang atau agen AI): `docs/keamanan/aturan-keamanan.md`.
- Akses data diatur oleh Firestore Rules dan Storage Rules (peran pegawai; customer hanya data miliknya). Kunci API web Firebase memang publik dan bukan rahasia.
- Rahasia CI hanya ada di GitHub Secrets, tidak di berkas, issue, atau PR.
- Kontribusi dari luar hanya lewat pull request yang ditinjau pemilik. Pemeriksaan CI untuk PR dari fork berjalan tanpa akses rahasia.

## Pengaturan repositori yang disarankan (dilakukan pemilik akun GitHub)
- Secret scanning dan push protection aktif; Dependabot alerts aktif.
- Lindungi `main`: wajib PR dan CI hijau.
- Actions > Fork pull request workflows: wajib persetujuan untuk kontributor luar; izin workflow default hanya baca.
- Tiap GitHub Action dikunci ke SHA commit penuh (bukan `@v4`), dengan komentar versi.
- Aktifkan verifikasi 2 langkah di akun GitHub dan Google pemilik.

## Pengaturan Firebase / Google Cloud
- Batasi kunci API web ke domain aplikasi; periksa Authorized domains; nyalakan App Check bila memungkinkan.
- Pendaftaran akun customer tidak terbuka bebas: akun dibuat lewat undangan/persetujuan.
- Pasang budget dan alert penagihan (lihat rencana biaya di `docs/pemetaan-data-legacy-ke-firestore.md`).

## Rotasi kredensial sistem lama
Sistem lama menyimpan kredensial database dan kunci penandatangan token di kode privatnya. Setelah migrasi, rotasi semuanya dan jangan menyalinnya ke sini.
