# Prompt untuk sesi di repo ISL HUB: login satu portal

Tempel isi blok di bawah ke sesi Claude Code di repo `Pamungkas72/ISL-HUB-App`. Tanpa data nyata di berkas ini.

```text
Kerjakan kontrak "login satu portal" di repo ISL HUB. Balas dalam Bahasa Indonesia.

LANGKAH 0 - BACA DULU (wajib, sebelum mengubah apa pun)
Repo DEPO-ISL-App itu publik. Ambil tiga berkas ini dan baca seluruhnya:
  gh api repos/Pamungkas72/DEPO-ISL-App/contents/docs/kesepakatan/login-satu-portal.md --jq .content | base64 -d
  gh api repos/Pamungkas72/DEPO-ISL-App/contents/docs/kesepakatan/serah-terima-isl-hub-chip-depo.md --jq .content | base64 -d
  gh api repos/Pamungkas72/DEPO-ISL-App/contents/tests/tampilan/kontrak-login.test.mjs --jq .content | base64 -d
Bila gh ditolak, minta saya menambahkan repo itu lewat add_repo.
Kontrak itu mengikat repo ini. Jangan menyimpang; bila perlu menyimpang, berhenti dan tanya lewat pop-up.

LANGKAH 1 - SALIN KONTRAK
- Simpan salinan identik kontrak di docs/kesepakatan/login-satu-portal.md.
- Tambahkan di CLAUDE.md repo ini bagian "Kontrak login satu portal (wajib dibaca)": sesi wajib membaca berkas itu sebelum menyentuh login, portal, chip, atau modul baru.
- Salin uji kontrak ke tests/ repo ini; sesuaikan hanya jalur berkas dan kamus. Isian, urutan chip, dan teks tetap harus lulus tanpa mengubah kontrak.

LANGKAH 2 - BANGUN (ikuti alur "sepakati dulu" untuk bagian yang menyentuh perilaku baru; yang sudah tertulis di kontrak tidak perlu disepakati ulang)
1. Hapus tombol/baris "lanjut ke aplikasi DEPO" dan halaman perantara apa pun.
2. Chip ISL HUB dan DEPO ISL menukar form di tempat (tanpa navigasi, tanpa muat ulang, tanpa klik kedua). Urutan chip: ISL HUB, DEPO ISL, Modul 3, Modul 4, Modul 5 (biru, oranye, hijau, merah, kuning). Modul 3-5 tetap "segera hadir".
3. Chip aktif bisa dipilih lewat alamat (#depo, #isl) dan diingat di localStorage.
4. Login DEPO: setelah Masuk, masuk ke Firebase depo (proyek depo-isl-1) lewat aplikasi Firebase kedua, panggil buatKodeMasuk (asia-southeast2), lalu pindah otomatis ke https://<alamat-depo>/serah-terima#k=<kode> (kode di fragmen, bukan query), lalu signOut sesi depo di portal. Tanpa tombol tambahan.
5. Isian form seragam: bidang, label, tombol, tautan, ukuran kartu sama persis dengan DEPO. Tombol sidik jari dicadangkan: jangan ditampilkan sekarang.
6. CSP ISL HUB: izinkan host depo pada script-src dan connect-src seperlunya; tanpa unsafe-inline untuk skrip, tanpa atribut on*.
7. Teks baru wajib punya pasangan English di kamus; uji bahasa tetap lulus.

LANGKAH 3 - PERIKSA
- HP dan desktop, terang dan gelap, ID dan EN. Ukur ukuran dan posisi kartu di tiap chip: harus sama.
- Uji otomatis (termasuk uji kontrak) hijau; jangan mematikan tes.
- Jalankan tinjauan keamanan sebelum PR. Jangan menulis data nyata, kunci, atau rahasia ke repo.
- Buat PR hanya bila saya minta.

LANGKAH 4 - LAPOR
Beri tahu saya: (a) alamat portal ISL HUB final yang dipakai, supaya ASAL_PORTAL di fungsi depo dan ALAMAT_ISL_HUB di repo DEPO cocok, dan (b) bahwa chip DEPO siap diuji, supaya sakelar LOGIN_DI_PORTAL di repo DEPO diubah ke true.
```
