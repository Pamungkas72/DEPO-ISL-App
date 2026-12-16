# Orkestrasi pembangunan DEPO ISL

Diadaptasi dari aturan pemilik di repo ISL HUB (orkestrator Opus, sub-agent Haiku/Sonnet). Tujuan: pekerjaan efisien, tertata, tidak ada yang terlewat. Tidak ada rahasia di berkas ini (repo publik).

## 1. Susunan tim per fitur besar

| Peran | Model | Jumlah | Tugas |
|---|---|---|---|
| Orkestrator | Opus (sesi) | 1 | memecah tugas, merancang, bertanya ke pemilik lewat pop-up, meninjau akhir, commit dan PR |
| Pengintai | Haiku (Explore / `pencari`) | 1–2 | memetakan dokumen rancangan dan kode sebelum membangun |
| Pembangun | Sonnet (`penulis-tes`) | 2–4 paralel | menulis kode dan uji; **satu pembangun = satu kelompok berkas** (atau worktree) agar tidak bentrok |
| QA | Haiku | 1–2 | menjalankan uji luas (i18n, tema, HP dan desktop, aturan akses) dan merangkum kegagalan |
| Pemeriksa aturan | Haiku (Explore) | 1 | mencocokkan hasil dengan checklist `CLAUDE.md` sebelum PR |
| Peninjau | Opus (`peninjau`) | 1 per PR besar | tinjau kode dan **keamanan** (read-only), terutama Rules, akses customer/forwarder, dan angka biaya |

Paling banyak **4 pembangun aktif** sekaligus (batas pemakaian). Bila sub-agent berhenti karena batas, lanjutkan dengan SendMessage setelah pulih, jangan mulai ulang.

## 2. Aturan pemilihan model
- **Haiku sebanyak mungkin**: pencarian, pemetaan, uji luas, pengecekan checklist.
- **Sonnet**: menulis dan menguji kode.
- **Opus**: rancangan, keputusan desain, pertanyaan ke pemilik, tinjauan akhir, penggabungan.
- **Naik kelas hanya bila terbukti perlu**: Haiku → Sonnet → Opus bila hasil keliru, uji tidak tuntas, atau tugas butuh penalaran. Mulai dari model termurah yang cukup.
- Versi model dikunci di `.claude/settings.json` (5.5). Bila ada versi baru, **jangan ganti otomatis**: bandingkan harga per token, kecepatan, dan kemampuan, lalu usulkan ke pemilik lewat pop-up.
- Sub-agent mulai tanpa konteks: beri prompt lengkap dan ringkas (tujuan, berkas yang dibaca, batasan, bentuk hasil). Edit kecil dan pertanyaan singkat dikerjakan langsung.

## 3. Alur satu fitur
1. **Baca** rancangan terkait (`docs/pemetaan-data-legacy-ke-firestore.md`, `docs/rancangan-peran-dan-dokumen-penerimaan.md` bila sudah digabung) dan pertanyaan terbuka yang menyentuh fitur.
2. **Sepakati dulu** hal yang belum diputuskan: tanyakan lewat pop-up, jangan menebak.
3. **Pengintai** memetakan berkas dan pola yang ada.
4. **Pembangun** menulis kode + uji fokus fiturnya; pesan commit Indonesia.
5. **QA** menjalankan uji luas; **pemeriksa aturan** mencocokkan checklist.
6. **Peninjau** meninjau diff (termasuk keamanan). Temuan pasti diperbaiki.
7. PR sesuai aturan `CLAUDE.md` (merge otomatis setelah CI hijau dan peninjau bersih; PR yang mengubah aturan akses dilindungi).
8. Catat progres bila batas pemakaian dekat: `docs/progres-<fitur>.md` (selesai, belum, langkah berikut, keputusan baru).

## 4. Pedoman wajib bagi pembangun
- Baca `CLAUDE.md` dan `docs/aturan-upload-berkas.md`.
- Aturan tampilan: HP dan desktop, tema terang/gelap, **ID dan English** untuk semua teks, tanpa padding bawah besar, nama bukan email.
- **Tanpa angka biaya** untuk akun yang bukan penanggung tagihan (portal, email rekap, halaman QR, dokumen).
- Akses customer/forwarder lewat `viewerIds`; stempel (`oleh`, `waktu`, `shift`) diisi server dan tidak dapat diubah.
- Tidak ada rahasia, data customer, atau nomor kontainer asli di repo; data contoh jelas fiktif.
- Tulis per jalur field (`"checklist.hasil"`), jangan menimpa seluruh dokumen dari salinan lama.
- Tiap pembangun hanya menyentuh kelompok berkasnya; commit di worktree masing-masing, orkestrator yang mendorong dan membuat PR.

## 5. Tahap pembangunan yang diusulkan
| Tahap | Isi | Catatan |
|---|---|---|
| 0 Fondasi | proyek Firebase (Blaze, anggaran), Auth, Rules awal, CI (uji Rules emulator), aturan foto | sebelum tahap lain; PR akses dilindungi |
| 1 Master dan migrasi | customers, forwarder, trucking/sopir, tarif, tabel pemetaan kode; migrasi data lama | berurutan sesuai dokumen pemetaan |
| 2 Penerimaan | krani, foto, checklist, dua TTD, karcis | inti operasi harian |
| 3 Gate-out | permintaan keluar, kode dan QR, foto gerbang | satu pintu lewat penanggung tagihan |
| 4 Estimasi Tagihan | kontrak, TOP, jatuh tempo, tanggapan | tanpa angka untuk non-penanggung |
| 5 Portal dan notifikasi | portal customer/forwarder, email rekap 09.00 dan 21.00 | |
| 6 Absensi | pintu Absen, QR berganti di komputer depo, GPS, rekap ke HRD ISL HUB | integrasi dirancang bersama ISL HUB |
| 7 Arsip Excel | koleksi arsip hanya baca 2022–2026, pencarian dan tracing | skrip pemuatan di repo privat |
| 8 Bon Kegiatan | stripping, stuffing, shifting, tiga TTD; kegiatan masuk estimasi | bergantung jawaban pertanyaan terbuka |

## 6. Rapi sesi
- Setelah suatu pekerjaan selesai (PR digabung, tidak ada pertanyaan terbuka), **arsipkan** sesi lain yang sudah selesai agar tidak dibaca ulang; catat dulu keputusan yang tertunda.
- Jangan menyalin rahasia, `.env`, atau data nyata dari repo privat ke repo ini.
