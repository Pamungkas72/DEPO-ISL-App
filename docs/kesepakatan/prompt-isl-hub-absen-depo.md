# Prompt untuk sesi di repo ISL HUB: absen satu arah dengan DEPO

Tempel blok di bawah ke sesi Claude Code di repo `Pamungkas72/ISL-HUB-App`. Tanpa data nyata di berkas ini. Menggantikan versi sebelumnya (data di DEPO, sinkron real time): sudah gugur.

```text
Balas dalam Bahasa Indonesia. Tugas: siapkan sisi ISL HUB untuk absen akun depo, dengan arah yang SAMA dengan repo DEPO ISL supaya aturan kedua proyek tidak bertabrakan. Ikuti alur "sepakati dulu": ringkasan, gambar HP+desktop, tabel logika, minta persetujuan lewat pop-up sebelum menulis kode.

PRINSIP UTAMA (keputusan pemilik): akun depo yang absen, dari layar ISL HUB maupun layar DEPO, datanya SELALU masuk ke ISL HUB. DEPO hanya layar. Aturan (zona, jam server, toleransi, dinas luar, satu catatan per shift) diperiksa hanya di fungsi ISL HUB. HRD satu-satunya pengatur.

BACA DULU (repo DEPO publik, branch claude/stoic-albattani-x9gjox karena belum digabung ke cabang utama; bila gh ditolak minta saya menambahkan repo lewat add_repo):
  gh api "repos/Pamungkas72/DEPO-ISL-App/contents/docs/kesepakatan/kontrak-absen-lintas-proyek.md?ref=claude/stoic-albattani-x9gjox" --jq .content | base64 -d
  gh api "repos/Pamungkas72/DEPO-ISL-App/contents/docs/kesepakatan/login-sidik-jari-absen-depo.md?ref=claude/stoic-albattani-x9gjox" --jq .content | base64 -d
  gh api "repos/Pamungkas72/DEPO-ISL-App/contents/docs/kesepakatan/login-satu-portal.md?ref=claude/stoic-albattani-x9gjox" --jq .content | base64 -d
  gh api "repos/Pamungkas72/DEPO-ISL-App/contents/docs/kesepakatan/jadwal-shift-krani.md?ref=claude/stoic-albattani-x9gjox" --jq .content | base64 -d
Salin kontrak-absen-lintas-proyek.md, login-sidik-jari-absen-depo.md, dan login-satu-portal.md terbaru ke docs/kesepakatan/ repo ini. Kontrak itu adalah acuan bersama; jangan menyimpang diam-diam.

PEKERJAAN ISL HUB
1. Fungsi (nama dan bentuk final kamu yang menetapkan, ikuti tabel di kontrak): absenCatat, absenRiwayatSaya, absenDinasLuarAjukan, absenTimDepo, jadwalDepoTerima. Kode galat dan bentuk respons SAMA untuk layar ISL HUB dan layar DEPO. Absen dari layar ISL HUB sendiri harus melewati fungsi yang sama (jangan dua jalur tulis).
2. Identitas: terima ID token akun DEPO (project depo-isl-1), verifikasi lewat kunci publik (issuer, audience, kedaluwarsa), tanpa rahasia bersama. Tambahkan penautan pegawai ke uid DEPO di data pegawai (HRD yang menautkan; satu orang satu catatan). Tolak akun tak tertaut/nonaktif/peran salah dengan kode galat tetap.
3. Halaman Absensi HRD: tim DEPO sebagai kelompok, diperlakukan sama dengan karyawan ISL HUB (hari ini, riwayat, laporan, persetujuan dinas luar, zona, aturan). Daily Job: kelompok "Tim DEPO" hanya baca.
4. Jadwal shift depo tetap milik DEPO. Terima jadwal satu arah lewat jadwalDepoTerima (bertanda tangan, idempoten, versi naik). Jangan membuat penyusun jadwal depo di ISL HUB.
5. Keamanan: CORS hanya origin ISL HUB dan DEPO, batas laju per akun, validasi tipe/ukuran, selfie <= 1 MB dan tidak pernah publik, foto ke Kepala Depo lewat tautan bertoken pendek, Kepala Depo hanya melihat timnya. Aturan Firestore/Storage baru wajib diuji (akun nonaktif, peran lain, pegawai lain). Tidak ada akses Firestore/Storage langsung lintas proyek.
6. Desain #btn-bio dan #btn-absen di portal tetap persis sama; bila diubah, ubah kontrak dulu lalu kabari DEPO.
7. Aturan ISL HUB berlaku: ID/EN, HP dan desktop, tema, uji, tinjauan keamanan. PR hanya bila saya minta.

JANGAN
- Membaca Firestore/Storage DEPO, atau meminta DEPO menyimpan data absen.
- Mengubah kode galat/bentuk respons tanpa mengubah kontrak di kedua repo pada hari yang sama.
- Membangun sebelum kontrak fungsi disetujui saya.

LAPOR di akhir: (a) kontrak fungsi final (nama, isi, kode galat) dalam bentuk yang bisa saya tempel ke sesi DEPO; (b) pertanyaan terbuka: IP depo + PIN syarat atau opsional, hak tiap peran DEPO, antrean offline; (c) temuan keamanan terbuka per tingkat.
```
