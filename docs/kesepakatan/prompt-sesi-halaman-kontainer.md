# Prompt siap salin: sesi Halaman Kontainer

Salin seluruh blok di bawah ke sesi baru.

```
Kita fokus HANYA pada halaman Kontainer (pegawai) DEPO ISL. Balas dalam Bahasa Indonesia, ringkas.

Baca dulu: CLAUDE.md, docs/kesepakatan/halaman-kontainer.md (acuan), docs/prototipe/kontainer-depo.html (prototipe sekarang), docs/kesepakatan/beranda-depo.md, docs/pemetaan-data-legacy-ke-firestore.md (§3.1 dan §4.2: struktur saja), docs/aturan-upload-berkas.md. Branch kerja: claude/... (jangan buat PR kecuali saya minta).

Tugas:
1. Revisi prototipe docs/prototipe/kontainer-depo.html sesuai komentar saya. Satu berkas, data fiktif saja (ABCU 100003 1, PT Contoh), jangan data nyata.
2. Aturan tampilan: HP dan desktop, warna lewat variabel tema (gelap/terang), kamus ID/EN untuk setiap teks baru (mode English tidak boleh ada teks Indonesia), status selalu ikon + teks, kartu satu daftar sama tinggi, teks ramah.
3. Tata letak mengikuti beranda (grid 12 kolom, jarak 20 px, kartu berbingkai, rel menu kiri di desktop, dok bawah di HP).
4. Setiap perubahan yang menyangkut aturan (siapa boleh, kapan muncul, batas) catat di docs/kesepakatan/halaman-kontainer.md, bagian tabel logika. Bila perlu menyimpang dari kesepakatan, berhenti dan tanya lewat pop-up (jawaban rekomendasi di urutan pertama).
5. Setelah revisi: jalankan uji sendiri dengan Playwright (tanpa galat JS, tanpa teks Indonesia tersisa di mode English, tangkapan HP dan desktop), commit, push, lalu perbarui artifak prototipe. Balas komentar artifak di thread-nya, satu kalimat di sesi.
6. Pertanyaan terbuka di bagian 5 halaman-kontainer.md: tanyakan ke saya satu per satu lewat pop-up sebelum menyimpulkan.
7. Jangan membangun kode aplikasi sungguhan sebelum saya menjawab "Sepakat, bangun" di pop-up. Setelah itu bangun lewat skill bangun-fitur.
8. Akhiri laporan dengan satu baris jumlah temuan keamanan terbuka (docs/keamanan/temuan-terbuka.md).

Catatan: prototipe Beranda dan Kontainer nanti digabung menjadi satu prototipe (begitu juga halaman lain); jaga agar CSS, kamus ID/EN, dan data tiruan mudah dipindah.
```
