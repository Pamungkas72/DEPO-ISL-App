# Serah terima sesi: posisi proyek DEPO ISL (18 Des 2026)

> **Status terkini: `PEKERJAAN-TERBUKA.md`.** Isi di bawah adalah posisi 18 Des 2026.

Untuk sesi berikutnya (repo `Pamungkas72/DEPO-ISL-App`). Baca berkas ini, `CLAUDE.md`, lalu `docs/prototipe/README.md`. Tanpa data nyata, nama orang, atau rahasia di berkas ini.

## 1. Sudah selesai dan tayang
| Bagian | Keadaan |
|---|---|
| Aturan akses (Firestore, Storage) + 28 uji | Tayang di `depo-isl-1` lewat Actions; hierarki peran owner > admin_pusat > head > admin > krani, customer terpisah; tidak ada hapus dari klien |
| Deploy tanpa kunci (WIF) | Aturan, indeks, storage, hosting, fungsi; persetujuan pemilik lewat environment `deploy`, `produksi`, `deploy-fungsi` |
| Data produksi awal | `damageCodes` (11) dan 3 akun awal (owner, admin_pusat, head). Kata sandi: owner sudah; **Admin Pusat dan Kepala Depo belum diatur** (tugas pemilik) |
| Login DEPO ISL | https://depo-isl-1.web.app: login, lupa sandi, minta akun, ID/EN, terang/gelap, shell `app.html` (salam, peran, email, keluar) |
| Fungsi (asia-southeast2) | `buatKodeMasuk`, `tukarKodeMasuk`, `mintaAkun`; kebijakan pembersihan gambar dan TTL `kodeMasuk`/`batasLaju` aktif |
| Kartu login | Identik dengan ISL HUB (teks, label, ukuran terukur sama di HP dan desktop) |
| PR | #1 sampai #11 semuanya digabung; tidak ada PR terbuka |

## 2. Kontrak dengan repo ISL HUB (jangan dilanggar)
Kontrak form tunggal: `docs/kesepakatan/login-satu-portal.md` (18 Des 2026), dengan uji otomatis.
Rinci di `docs/kesepakatan/serah-terima-isl-hub-chip-depo.md`. Ringkas:
- Portal ISL HUB adalah **satu-satunya pintu login**; chip menukar form di tempat tanpa muat halaman baru; `#depo` / `#isl` memilih chip; chip terakhir diingat.
- Baris chip: ISL HUB, DEPO ISL, Modul 3, 4, 5. Kartu login tidak boleh berubah di satu sisi saja.
- Sakelar `LOGIN_DI_PORTAL` di `public/js/konfigurasi.js` sudah **true** (18 Des 2026, PR ISL HUB #231 digabung dan login owner dari portal diuji Ega). Konfigurasi web depo ditanam di `pintu-depo.js` ISL HUB; ubah bersama bila proyek depo berubah.
- Alamat ISL HUB sementara sudah dipasang (`ALAMAT_ISL_HUB`, `ASAL_PORTAL`); ganti bila domain final ditetapkan.

## 3. Tugas pemilik yang masih terbuka
1. Atur kata sandi Admin Pusat dan Kepala Depo (Firebase Console, Authentication, Reset password).
2. ~~Uji login owner dari portal~~ selesai (18 Des 2026). Tinggal uji di HP dan desktop untuk peran lain setelah kata sandi diatur.
3. Anggaran dan peringatan penagihan Blaze; rotasi kredensial legacy setelah migrasi (`docs/keamanan/tugas-pemilik.md`).

## 4. Prototipe: apa yang sudah disepakati dan apa yang belum
| Prototipe / dokumen | Status |
|---|---|
| `krani-penerimaan.html` (penerimaan krani) | Digabung (PR #4). Draf 2b dan arah desain B3 **sudah dikomentari**; B3 baru diterapkan ke **beranda**. **Belum:** B3 untuk langkah 1 sampai 3 (galeri foto, bidikan), persetujuan akhir draf 2b |
| `jadwal-shift-krani.html` + `jadwal-shift-krani.md` | **Disepakati** (17 Des 2026); belum dibangun |
| Meja admin depo (checklist, karcis, dua tanda tangan sopir) | **Belum ada prototipe** dan belum dikomentari |
| Tampilan kepala depo (papan, panel detail, verifikasi beda data) | **Belum ada prototipe** |
| Customer (permintaan keluar, estimasi tagihan, kode pengambilan) | **Belum ada prototipe** |
| Absensi DEPO (sidik jari + "Absen hari ini" di login, tim DEPO di ISL HUB) | **Disepakati arahnya** (20 Des 2026): `docs/kesepakatan/login-sidik-jari-absen-depo.md`. **Belum ada prototipe**; langkah berikut: sesi baru membuat prototipe layar absen DEPO (HP + desktop) untuk Owner, Admin Pusat, Admin Depo, Kepala Depo, lalu minta komentar Ega |
| Gate-out (pintu keluar), absensi (QR, GPS, selfie) | Rancangan teks di `docs/rancangan-peran-dan-dokumen-penerimaan.md`; belum ada prototipe |
| Pemindai nomor kontainer lewat kamera ("Tangkap") | Ide; perlu alur "Sepakati dulu" sendiri |

**Aturan keras:** fitur baru tidak dibangun sebelum 5 langkah "Sepakati dulu" (ringkasan, gambar HP+desktop, tabel logika, persetujuan pop-up, `docs/kesepakatan/<fitur>.md`). Prototipe yang belum dikomentari **tidak boleh dibangun** sampai Ega menyepakatinya.

## 5. Urutan kerja yang disarankan
1. Selesaikan prototipe krani (B3 untuk langkah 1 sampai 3), minta komentar Ega, tulis `docs/kesepakatan/penerimaan-krani.md` (tabel logika + persetujuan).
2. Prototipe meja admin depo (pasangan penerimaan krani: pencatat pertama bisa admin atau krani, penggabungan, peringatan beda).
3. Bangun penerimaan krani sungguhan: aturan baca `damageCodes` untuk staf, satu fungsi unggah foto bersama (`docs/aturan-upload-berkas.md`), ISO 6346, uji aturan.
4. Prototipe kepala depo dan customer; lalu fungsi ajuan hapus (lonceng + email pemilik), persetujuan minta akun (butuh penyedia email, pertanyaan #38).
5. Jadwal shift dan login perangkat depo (PIN, sidik jari, selfie) setelah penerimaan berjalan.

## 6. Pertanyaan terbuka
- Rancangan §12: #36, #38, #39, #40, #43, #45, #46 (`docs/rancangan-peran-dan-dokumen-penerimaan.md`).
- Dari desain krani: HP krani Android atau iPhone; masa simpan video 12 bulan; siapa menandatangani dokumen yang mana; karcis ditahan bila dokumen tidak cocok.
- Data pelanggan nyata dan arsip Excel: hanya di repo privat legacy / skrip produksi; tidak pernah di repo ini.

## 7. Cara kerja yang berlaku (ringkas dari `CLAUDE.md`)
- Balas Ega dalam Bahasa Indonesia; tanya lewat pop-up dengan jawaban rekomendasi di urutan pertama; tiap laporan diakhiri satu baris jumlah temuan keamanan terbuka per tingkat (sekarang: 1 tinggi, 1 sedang, 2 rendah; lihat `docs/keamanan/temuan-terbuka.md`).
- Repo ini **publik**: tanpa data customer, nomor kontainer nyata, nama staf, email pemilik, kunci, atau isi `.env`.
- Semua UI ID dan English (kamus + uji otomatis), HP dan desktop, terang dan gelap; foto ≤ 1 MB, 6 standar, maksimum 10 per arah.
- Sandbox sesi tidak punya kredensial Google; deploy hanya lewat Actions. Log Actions diblokir proxy, hasil dibaca dari **anotasi** check-run (`gh api repos/.../check-runs/<id>/annotations`).
- PR yang menyentuh aturan akses atau jalur deploy menunggu persetujuan Ega; PR lain boleh digabung bila CI hijau dan tinjauan `peninjau` bersih. Jangan mematikan tes agar hijau.

## 8. Prompt untuk membuka sesi baru
> Lanjutkan proyek DEPO ISL (repo Pamungkas72/DEPO-ISL-App). Baca `docs/kesepakatan/progres-depo-isl.md`, `CLAUDE.md`, dan `docs/prototipe/README.md`. Mulai dari bagian 5 langkah 1 (prototipe krani B3 langkah 1 sampai 3). Jangan membangun fitur yang prototipenya belum saya komentari.
