# Prompt untuk sesi di repo ISL HUB: absen dan Tim DEPO

Tempel blok di bawah ke sesi Claude Code di repo `Pamungkas72/ISL-HUB-App`. Tanpa data nyata di berkas ini.

```text
Siapkan sisi ISL HUB untuk absen dan sidik jari DEPO ISL. Balas dalam Bahasa Indonesia. Ikuti alur "sepakati dulu": tampilkan ringkasan, gambar HP+desktop, tabel logika, minta persetujuan lewat pop-up sebelum menulis kode.

BACA DULU (repo DEPO publik, cabang utama):
  gh api "repos/Pamungkas72/DEPO-ISL-App/contents/docs/kesepakatan/login-sidik-jari-absen-depo.md" --jq .content | base64 -d
  gh api "repos/Pamungkas72/DEPO-ISL-App/contents/docs/kesepakatan/login-satu-portal.md" --jq .content | base64 -d
  gh api "repos/Pamungkas72/DEPO-ISL-App/contents/docs/kesepakatan/jadwal-shift-krani.md" --jq .content | base64 -d
Jika gh ditolak, minta saya menambahkan repo itu lewat add_repo. Salin login-satu-portal.md terbaru dan login-sidik-jari-absen-depo.md ke docs/kesepakatan/ repo ini.

PEKERJAAN SISI ISL HUB
1. Daily Job: tambah kelompok "Tim DEPO" (hanya baca) berisi hasil kerja tim depo dan absensinya. Peran lain hanya melihat; tidak ada penulisan.
2. Absensi: HRD (dan master) mengelola zona dan aturan absen untuk tim DEPO (jadwal shift krani tetap disusun Kepala Depo/Owner di DEPO; IP+PIN dan penyusun jadwal belum diputuskan, lihat 'Belum diputuskan' di kesepakatan); Kepala Depo hanya baca, kecuali menukar shift anggota timnya sendiri (izin ada pada Kepala Depo, bukan HRD). Data absen tim DEPO harus tampil REAL TIME di ISL HUB dan untuk akun HRD diperlakukan sama dengan karyawan ISL HUB (kolom, periode, laporan, persetujuan dinas luar), tim DEPO sebagai kelompok.
3. Data absen tim DEPO disimpan LANGSUNG di ISL HUB (revisi 20 Des). DEPO hanya layar absen yang memanggil fungsi ISL HUB dengan ID token akun DEPO (project depo-isl-1): verifikasi lewat kunci publik, tautkan pegawai ke uid DEPO di data pegawai (HRD yang menautkan), tolak akun belum ditautkan/nonaktif. Rancang fungsi: absen (selfie, GPS, zona, jam server), riwayat saya, absensi tim untuk Kepala Depo (hanya timnya, hanya baca), serta penerima jadwal shift satu arah dari DEPO (Kepala Depo/Owner tetap penyusun jadwal). CORS ketat, batas laju. Tulis kontraknya di docs/kesepakatan, jangan membangun sebelum disepakati kedua sisi.
4. Pastikan desain tombol sidik jari (#btn-bio) dan "Absen hari ini" (#btn-absen) tetap persis sama; bila diubah, kabari lebih dulu agar DEPO ikut berubah.
5. Aturan ISL HUB berlaku: ID/EN, HP dan desktop, tema, uji, tinjauan keamanan. PR hanya bila saya minta.

LAPOR: kontrak fungsi baca/sinkron yang diusulkan dan pertanyaan terbuka, agar sisi DEPO menyesuaikan.
```
