# Serah terima: tinjauan prototipe krani (PR #4)

> **Diperbarui 18 Des 2026:** PR #4 sudah digabung. Posisi terkini seluruh proyek: `docs/kesepakatan/progres-depo-isl.md`. Isi di bawah adalah riwayat.

Untuk sesi baru yang khusus membahas PR #4. Baca berkas ini, `CLAUDE.md`, dan `docs/prototipe/README.md` lebih dulu. Tanpa data nyata di berkas ini.

## Tujuan sesi
Ega meninjau prototipe penerimaan oleh krani (HP dan desktop), memberi komentar, lalu prototipe direvisi sampai Ega menyatakan sepakat. Sesudah itu baru boleh membangun fitur sungguhan (aturan "Sepakati dulu, baru bangun" di `CLAUDE.md`) dan menulis `docs/kesepakatan/penerimaan-krani.md`.

## Posisi sekarang
| Hal | Keadaan |
|---|---|
| PR #4 (`claude/prototipe-krani`) | Terbuka, belum digabung, menunggu komentar Ega |
| Prototipe | `docs/prototipe/krani-penerimaan.html`: 4 langkah (data fisik, foto, kondisi, tinjau dan kunci), HP dan desktop, ID/EN, terang/gelap, tur pengenalan; data fiktif (contoh `DEMU1234560`) |
| Tangkapan layar | `docs/prototipe/tangkapan/` (9 gambar) |
| Komentar Ega | Belum ada di PR (0 komentar saat berkas ini ditulis) |
| Artefak pratinjau (pribadi) | https://claude.ai/artifact/1K1Kkkq35UitdR7GebkkV6, hanya pemilik; komentar di sana membangunkan sesi |

## Pertanyaan yang menunggu jawaban Ega
1. Apakah urutan 4 langkah dan isiannya sesuai kerja krani di lapangan?
2. Adakah isian lain yang krani perlu isi (mis. nomor seal, lokasi penumpukan)?
3. Apakah foto harus langsung dari kamera HP (bukan galeri)?
4. Apakah tur pengenalan sudah cukup?

## Keputusan yang berlaku untuk prototipe
- Desain baru penuh, dengan tur singkat saat pertama dipakai; visual mengikuti tema ISL HUB (navy, aksen oranye, Inter).
- Foto: ≤ 1 MB per foto, tetap tajam saat di-zoom; 6 foto standar (4 sisi + atas + bawah), maksimum 10 per arah; foto tidak dapat ditimpa.
- Krani tidak melihat angka biaya dan tidak melihat dokumen impor (hak Admin Depo ke atas).
- Alur dokumen: krani mengunci checklist; Admin Depo mencetak checklist dan karcis; sopir menandatangani dua dokumen di meja admin (checklist dulu, lalu karcis). Karcis tidak terbit sebelum checklist bertanda tangan (kecuali darurat oleh Kepala Depo).
- Nomor kontainer divalidasi digit pemeriksa ISO 6346. Pembawa (forwarder) dan pemilik dipilih dari daftar; bila belum ada, ketik nama dan admin menautkan.
- Semua UI wajib ID dan English; HP dan desktop; tema gelap dan terang; tombol berawalan kata kerja; label selalu terlihat; sasaran sentuh ≥ 44 px.

## Peran (terbaru, berlaku sejak PR #5)
Pemilik (`owner`) > Admin Pusat (`admin_pusat`) > Kepala Depo (`head`) > Admin Depo (`admin`) > Krani (`krani`); customer terpisah. Tidak ada yang menghapus langsung; penghapusan lewat ajuan yang disetujui Pemilik. Wajib absen hanya Kepala Depo, Admin Depo, Krani. Rincian: `docs/rancangan-peran-dan-dokumen-penerimaan.md` §2.

## Cara kerja sesi ini
1. Baca komentar PR #4 (`gh api repos/Pamungkas72/DEPO-ISL-App/pulls/4/comments` dan `issues/4/comments`).
2. Bila komentar bisa ditafsirkan berbeda, tanyakan lewat pop-up (jawaban rekomendasi di urutan pertama). Jangan mengubah berulang karena beda persepsi.
3. Revisi `docs/prototipe/krani-penerimaan.html` di branch `claude/prototipe-krani`; perbarui tangkapan layar HP dan desktop; periksa terang/gelap dan ID/EN.
4. Jangan menambah data contoh baru bila sudah ada; jangan memasukkan data nyata (nama, nomor kontainer, tarif).
5. Setelah Ega sepakat: tabel logika "jika … maka …", persetujuan eksplisit lewat pop-up, lalu `docs/kesepakatan/penerimaan-krani.md`.
6. Jangan menggabung PR tanpa perintah Ega. Kerja hanya di branch `claude/...`.

## Hal lain yang sedang berjalan (bukan bagian sesi ini)
- PR #5 (hierarki peran, aturan akses) sudah digabung; deploy aturan akan otomatis setelah PR #6 digabung dan secret `FIREBASE_SERVICE_ACCOUNT` diisi (langkah di `docs/keamanan/tugas-pemilik.md`).
- PR #6 (deploy otomatis aturan) terbuka, menunggu persetujuan Ega.
- Belum dibuat: Cloud Functions (penautan viewerIds/penanggung, persetujuan hapus, lonceng dan email Pemilik), prototipe meja admin (checklist dan karcis), gate-out, absensi dan portal login.
- Pertanyaan terbuka di rancangan: #36, #38, #39, #40, #43, #45, #46 (`docs/rancangan-peran-dan-dokumen-penerimaan.md` §12).

## Prompt untuk membuka sesi baru
> Lanjutkan tinjauan prototipe krani di PR #4 (repo Pamungkas72/DEPO-ISL-App). Baca `docs/kesepakatan/progres-prototipe-krani.md` di branch `claude/prototipe-krani`, lalu `CLAUDE.md`. Cek komentar PR #4, tanyakan lewat pop-up bila ada yang ambigu, dan revisi prototipe sampai saya sepakat.


## Pembaruan sesi 17 Des 2026 (draf 2)
- PR #4 belum punya komentar tertulis; masukan Ega diterima lewat pop-up sesi dan dituangkan ke draf 2 (lihat `docs/prototipe/README.md`, "Perubahan draf 2").
- Selesai: 3 langkah, kerusakan + foto sebagai bahan BA admin, data fisik 5 isian opsional, penggabungan dengan catatan admin loket + peringatan beda, tangkapan layar baru (9 gambar).
- Belum: persetujuan Ega atas draf 2; pertanyaan terbuka di README prototipe; prototipe meja admin (sisi admin saat mencatat lebih dulu); lalu tabel logika dan `docs/kesepakatan/penerimaan-krani.md`.

## Pembaruan sesi 17 Des 2026 (desain B3)
- Selesai: video bukti kerusakan (4 jalur), urutan baru checklist, cek dokumen, karcis, TTD, foto standar diganti truk depan dan truk samping, desain B3 dipilih dan diterapkan ke beranda prototipe. Rincian: `docs/kesepakatan/desain-tampilan-krani.md`.
- Belum: B3 untuk langkah 1 sampai 3, tampilan admin depo dan kepala depo, login, persetujuan draf 2, tabel logika, `docs/kesepakatan/penerimaan-krani.md`.
- Pertanyaan terbuka ke Ega: HP krani Android atau iPhone; masa simpan video 12 bulan; siapa menandatangani dokumen yang mana; karcis ditahan bila dokumen tidak cocok; izin darurat Kepala Depo masih dipakai atau tidak.

## Pembaruan: jadwal shift krani (17 Des 2026)
- Keputusan Ega sudah dicatat di `docs/rancangan-peran-dan-dokumen-penerimaan.md` (bagian paling bawah). Tahap "Sepakati dulu" jadwal shift: ringkasan dan tabel logika sudah diajukan; **belum ada prototipe alur dan belum ada persetujuan "Sepakat, bangun"**, jadi `docs/kesepakatan/jadwal-shift-krani.md` belum dibuat.
- Langkah berikut: prototipe jadwal (kalender 30 hari Kepala Depo, ajukan dan setujui tukar, tampilan krani, daftar tinjauan "bukan jadwal"), lalu persetujuan.

## Pembaruan: verifikasi biometrik + selfie (17 Des 2026)
- `docs/prototipe/jadwal-shift-krani.html`: layar Verifikasi setelah PIN (sidik jari + selfie di area depo). Tangkapan 21. Detail dan keterbatasan: akhir `docs/rancangan-peran-dan-dokumen-penerimaan.md`.
- Menunggu tinjauan Ega, lalu tabel logika dan persetujuan "Sepakat, bangun".

## Persetujuan jadwal shift + absensi (17 Des 2026)
- Ega menyetujui "Sepakat, bangun" untuk `docs/kesepakatan/jadwal-shift-krani.md` (24 aturan).
- Belum dibangun: aplikasi belum ada di repo. Langkah berikut: kerangka app (Firebase Auth/Firestore/Functions), lalu modul jadwal, login PIN+selfie, absensi (cek IP depo di Cloud Function), tes aturan akses.
- Prototipe absensi (tombol Mulai/Selesai shift) belum ditambahkan ke `jadwal-shift-krani.html`.

## Pembaruan 27 Des 2026 (draf 3)
- Keputusan: Krani boleh catat baru; kerusakan = kode + sisi + foto; video menyusul; desain B3 diterapkan ke langkah 1-3.
- Keadaan aplikasi: server baru punya `kontainerKonfirmasiTiba` (rencana masuk → di depo, teks temuan) dan `kontainerLampiran`. Belum ada jalur Krani untuk mencatat baru, data temuan berkode, atau penguncian IR.
- Menunggu: tanggapan atas draf 3 dan tabel logika, lalu persetujuan dan `penerimaan-krani.md`. Kode aplikasi belum diubah.

### Tabel logika (usulan)
| Jika | Maka |
|---|---|
| Kontainer sudah diinput admin (rencana masuk) | Krani memilih dari daftar, memeriksa; setelah dikunci status Di depo, jam masuk dari server |
| Belum diinput admin | Krani mencatat baru; wajib nomor, seal, lapangan; status Di depo; tandai "perlu dilengkapi admin" |
| Catatan baru Krani tanpa customer | Tidak terlihat customer mana pun sampai admin mengisi customer |
| Nomor sudah Di depo atau Rencana | Tidak boleh catat ganda; dibuka catatan yang ada |
| Isian Krani berbeda dari admin | Kedua nilai disimpan; nomor/seal ikut admin, nopol/sopir/telepon/lokasi ikut Krani; Kepala Depo memverifikasi |
| Foto sisi kurang dari 6 | Tombol Kunci nonaktif |
| Ada kerusakan | Minimal 1 temuan: kode + sisi + foto; kontainer bertanda rusak |
| Sudah dikunci | Krani tidak bisa mengubah; koreksi oleh Kepala Depo dengan alasan |
| Krani | Tidak melihat biaya, dokumen impor, atau data customer lain |
