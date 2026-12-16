---
name: bangun-fitur
description: Membangun satu fitur DEPO ISL dengan alur orkestrasi (baca rancangan, sepakati, intai, bangun, uji, tinjau, PR). Pakai saat pemilik meminta fitur baru atau perubahan, bukan untuk edit kecil.
---

# Membangun fitur DEPO ISL

Ikuti `CLAUDE.md` dan `docs/orkestrasi-pembangunan.md`.

1. **Baca** rancangan dan pertanyaan terbuka yang terkait. Catat yang belum diputuskan.
2. **Tanya pemilik** lewat pop-up untuk keputusan yang belum ada. Jangan membangun di atas tebakan.
3. **Pecah tugas**: pengintai (Haiku) memetakan; pembangun (Sonnet) per kelompok berkas; maksimal 4 paralel.
4. **Bangun dan uji fokus**: ID dan English, HP dan desktop, terang dan gelap, tanpa angka biaya untuk non-penanggung, stempel diisi server.
5. **QA dan pemeriksa aturan** (Haiku) menjalankan uji luas dan checklist.
6. **Peninjau** (`peninjau`) meninjau diff dan keamanan; perbaiki temuan pasti.
7. **PR**: merge otomatis setelah CI hijau dan peninjau bersih; PR aturan akses menunggu pemilik.
8. **Laporkan** singkat: apa yang berubah dan cara mengeceknya. Bila batas pemakaian dekat, tulis `docs/progres-<fitur>.md`.

Larangan: rahasia, data nyata, mematikan tes agar CI hijau, mengganti versi model tanpa persetujuan.
