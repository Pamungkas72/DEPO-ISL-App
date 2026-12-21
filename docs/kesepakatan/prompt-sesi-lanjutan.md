# Prompt siap salin: sesi lanjutan setelah halaman Kontainer v1

Salin seluruh blok di bawah ke sesi baru.

```
Balas dalam Bahasa Indonesia, ringkas. Halaman Kontainer v1 sudah dibangun dan digabung ke aplikasi merger (Beranda + Kontainer). Sesi ini melanjutkan dengan METODE REVISI YANG SAMA seperti sebelumnya.

Baca dulu: CLAUDE.md, docs/kesepakatan/progres-halaman-kontainer.md, docs/kesepakatan/pertanyaan-terbuka-kontainer.md, docs/kesepakatan/halaman-kontainer.md, docs/kesepakatan/model-data-kontainer.md, docs/kesepakatan/laporan-excel-pdf-customer.md, docs/kesepakatan/ir-bon-denah-kontainer.md, docs/kesepakatan/login-satu-portal.md.

Metode (jangan diubah):
1. Untuk halaman/fitur yang BELUM punya prototipe: buat prototipe satu berkas di docs/prototipe/ (data fiktif saja, HP + desktop, variabel tema, kamus ID/EN), simpan sebagai artifak privat. Saya beri komentar di artifak; balas tiap komentar di thread-nya (satu kalimat), revisi, ulangi sampai saya bilang cukup.
2. Setelah prototipe cukup: tulis/perbarui dokumen kesepakatan (ringkasan 5-10 poin, tabel logika, yang tidak termasuk), minta "Sepakat, bangun" lewat pop-up.
3. Bangun lewat skill bangun-fitur dan orkestrasi (Opus kepala; Sonnet pembangun; peninjau Opus sebelum PR). Uji emulator + Playwright HP dan desktop, ID/EN, gelap/terang. Keputusan kecil putuskan sendiri; yang ragu kumpulkan jadi daftar pertanyaan.
4. Jangan membuat PR kecuali saya minta. Akhiri laporan dengan satu baris jumlah temuan keamanan terbuka.

Urutan kerja yang saya inginkan:
A. Jawab daftar di pertanyaan-terbuka-kontainer.md satu per satu (pop-up, jawaban rekomendasi di urutan pertama); simpan jawaban ke dokumen kesepakatan terkait; revisi Kontainer v1 sesuai jawaban.
B. Portal customer tanpa login (tautan bertoken): UI khusus untuk customer menarik data sendiri. Mulai dari prototipe (HP + desktop), lalu sesuaikan public/lihat.html.
C. Halaman lain yang belum punya prototipe (Dokumen, Hapus, Akun, Tarif, layar Krani untuk laporan Krani): buat prototipenya dulu, revisi lewat komentar, baru bangun.
D. Pusat laporan (jadwal Excel/PDF + email) dan Excel E2/PDF P2 lengkap; IR/denah/Bon bongkar/karcis stripping.

Aturan penting: repo PUBLIK, jangan tulis data nyata, nomor kontainer nyata, rahasia, atau isi .env/config. Tiap teks UI baru wajib punya terjemahan English di kamus. Customer hanya melihat datanya sendiri; foto/dokumen tidak pernah publik.
```
