# Pekerjaan terbuka DEPO ISL (daftar induk)

**Satu pintu untuk melanjutkan dari sesi atau akun mana pun.** Diperbarui: **27 Des 2026**. Rincian ada di dokumen yang ditautkan; bila berbeda, dokumen yang lebih baru menang. Repo publik: tanpa data nyata, nama orang, atau rahasia.

## Serah terima 27 Des 2026 (mulai dari sini)
**Selesai:** portal customer tanpa login + Tautan berbagi + layar Krani melapor sudah **digabung ke `main`** ([PR #33](https://github.com/Pamungkas72/DEPO-ISL-App/pull/33)). Aturan, indeks, dan Hosting sudah ter-deploy (hijau). Uji saat digabung: fungsi 81, tampilan 138, aturan 39.

**Belum jalan di produksi:** Cloud Functions **belum** di-deploy. Sampai itu selesai, halaman **Tautan berbagi galat** dan tautan customer baru tidak bisa dibuat. Sisanya, urut:
1. 👤 Buat kunci reCAPTCHA Enterprise dan daftarkan App Check (`docs/keamanan/tugas-pemilik.md`, bagian "App Check halaman tautan").
2. Sesi Claude: isi kunci situs (publik) di `public/js/konfigurasi.js` → `KUNCI_APPCHECK`, PR, gabungkan, tunggu Hosting ter-deploy.
3. 👤 Pastikan indeks Firestore berstatus aktif dan kuota CPU Cloud Run cukup, lalu jalankan workflow **Deploy fungsi** (perlu persetujuan environment `deploy-fungsi`).
4. 👤 Hapus fungsi lama `tautanPerpanjang`; buka satu tautan asli dari HP; uji geser dan tekan lama di HP asli (baru diuji dengan peramban tiruan).

**Bereskan:** [PR #29](https://github.com/Pamungkas72/DEPO-ISL-App/pull/29), [#30](https://github.com/Pamungkas72/DEPO-ISL-App/pull/30), [#31](https://github.com/Pamungkas72/DEPO-ISL-App/pull/31) masih terbuka karena penggabungan squash. Isinya sudah di `main` (#30 digantikan #31): #29 dan #30 ditutup tanpa digabung (27 Des); #31 kini hanya membawa sisa dari #30 (tinggi kartu HP, temuan #23). [PR #32](https://github.com/Pamungkas72/DEPO-ISL-App/pull/32) (alat bantu Claude Code) dan [#16](https://github.com/Pamungkas72/DEPO-ISL-App/pull/16) (absen) di luar pekerjaan ini.

**Berikutnya (urutan pemilik):** halaman Kontainer. Pertanyaan yang masih terbuka: C11 (hapus massal), C2 (IR/bon), C3 (urutan Dokumen, Hapus, Akun, Tarif). Hapus massal sudah diputuskan dan ada prototipenya (`docs/prototipe/portal-customer.html` bagian 3), belum dibangun.

## Titik lanjut (berhenti 28 Des, dilanjutkan besok)
1. **Branch `claude/eager-planck-szv1wv` belum di `main`, belum ada PR:** sesi 24 jam, skrip `cabut-token`, daftar temuan pindah ke repo privat. Uji lulus (aturan 39, fungsi 86, tampilan 146). **Tinjauan `peninjau` terhenti, ulangi sebelum PR.**
2. **Repo privat `DEPO-ISL-Legacy`:** `keamanan-depo/temuan-terbuka.md` baru ada di branch `claude/eager-planck-szv1wv` sana, belum di `main`.
3. **Bug karcis (laporan pemilik):** tombol cetak tidak merespons di HP (jendela dalam aplikasi). Belum dipastikan; pemilik diminta coba ⋮ → Buka di Chrome. Tombol formulir masuk salah label "cetak bon muat", belum dibetulkan.
4. **Review prototipe 1:** empat `beranda-depo-usulan-*.html` sudah dikirim, menunggu putusan. Kelompok berikutnya: Kontainer, portal, Krani, ISL HUB (`docs/prototipe/STATUS.md`).

## Penguatan keamanan (28 Des 2026)
- **PR #38** (pemilik meminta gabung 28 Des; digabung bila CI hijau, Rules dan Hosting ter-deploy otomatis): klien tidak lagi menulis Firestore, Storage diperketat, isi berkas diperiksa dan token unduh dicabut, CSP dipersempit, Action dikunci SHA, aturan untuk agen AI (`docs/keamanan/aturan-keamanan.md`). Uji: aturan 38, fungsi 83, tampilan 146 lulus.
- 👤 Tutorial T1-T7: `docs/keamanan/tugas-pemilik.md`.
- 28 Des (lanjutan): sesi pegawai 24 jam, skrip `cabut-token`, dan pemindahan daftar temuan ke repo privat ada di branch ini, belum di `main`. Skrip dijalankan pemilik sesudah gabung.
- ISL HUB dikerjakan sesi terpisah.
- Temuan terbuka di branch ini: 1 tinggi, 2 sedang, 19 rendah (angka lain di berkas ini masih angka lama).

## Percepatan login (27 Des 2026)
- **Selesai di branch `claude/clever-turing-ezj0sv`, sudah dibuatkan PR (digabung bila CI hijau):** modul login dan aplikasi diunduh serentak (modulepreload); pemeriksaan profil ganda di serah-terima dihapus. Uji tampilan 140 lulus. Belum diukur di produksi.
- ❓ **Pemanasan fungsi dari portal** (gratis, repo ISL HUB): saat chip DEPO aktif, panggil `buatKodeMasuk` dan `tukarKodeMasuk` dengan data kosong agar instans sudah hidup ketika Masuk ditekan.
- ❓ **`minInstances: 1`** untuk dua fungsi itu: paling konsisten, tetapi ada biaya bulanan; deploy fungsi masih tertahan App Check (lihat Serah terima).

## Cara memakai
- **Pemilik:** buka sesi baru di repo ini, lalu tulis "lanjutkan" atau sebut nomor (mis. "kerjakan B2").
- **Sesi Claude:** di awal sesi, jalankan `git fetch origin`, cocokkan daftar ini dengan branch dan PR terbaru, lalu tampilkan ringkasannya ke pemilik. Di akhir sesi, perbarui daftar ini (aturan di `CLAUDE.md`).
- Status: 🔨 sedang dibangun · ✅ disepakati, siap dibangun · ✏️ prototipe/revisi · ❓ menunggu keputusan · 👤 tugas pemilik.

## Peta jalan: urutan yang direkomendasikan
Sesi baru **merekomendasikan pekerjaan pertama yang belum selesai** di tabel ini, beserta alasannya. Tahap 2–4 mengikuti urutan pemilik (22 Des); sisanya usulan dari rancangan awal (`docs/rancangan-peran-dan-dokumen-penerimaan.md`, selanjutnya "Rancangan") dan boleh diubah pemilik.

| Tahap | Tujuan | Pekerjaan | Mengapa di sini |
|---|---|---|---|
| 1 | **Rampungkan yang berjalan** | A1 portal customer, D1 uji akun asli, A3 Beranda, A2 absen (nyala setelah ISL HUB rilis) | Mencegah branch makin jauh dari `main` |
| 2 | **Lapangan dan dokumen** | B6 penerimaan Krani, B1 IR/denah/bon, B2 karcis stripping/stuffing | IR berasal dari pemeriksaan Krani, jadi B6 sebaiknya sebelum atau bersama B1 |
| 3 | **Laporan customer** | B3 Pusat laporan, Excel E2, PDF P2 | Kolom No. IR membutuhkan tahap 2 |
| 4 | **Pengelolaan** | B4 Customer/Tarif, Dokumen, Hapus, Akun; B5 menu akun | Batas hari dan tarif per customer jadi dasar tagihan |
| 5 | **Tagihan** | B15 Estimasi Tagihan, B11 alur Finance ISL HUB | Butuh tarif dari tahap 4 |
| 6 | **Operasional lanjutan** | B7 jadwal shift, B8 peta, B16 master sopir/kegiatan, sisa B9 | Bisa maju lebih dulu bila bahannya siap (denah, ISL HUB) |
| 7 | **Migrasi data lama dan peralihan** | B12, rotasi kredensial lama | Tabel kode forwarder/trucking bisa disiapkan sejak sekarang |

## A. Sedang berjalan (belum digabung ke `main`)
| No | Pekerjaan | Status | Lokasi | Langkah berikut |
|---|---|---|---|---|
| A1 | **Portal customer tanpa login, Tautan berbagi, layar Krani melapor** | 👤 Di `main`; fungsi belum di-deploy | `portal-customer.md` §8-9, `tautan-berbagi.md` | Lihat "Serah terima" di atas |
| A2 | **Absen DEPO** (layar absen, klien API, pengirim jadwal) | 🔨 Kode selesai, sakelar `ABSEN_AKTIF=false` | [PR #16](https://github.com/Pamungkas72/DEPO-ISL-App/pull/16), branch `claude/stoic-albattani-x9gjox`, `progres-absen-depo.md` di branch itu | Konflik dengan `main` di 6 berkas (`firebase.json`, `functions/index.js`, `kamus.js`, 3 dokumen). Selaraskan (lihat catatan A2), uji ulang, tinjau. Menyentuh aturan akses |
| A3 | **Beranda: Top Customer tampil sebanyak yang muat (maks 10)** | 🔨 Selesai di branch, belum ada PR | Branch `claude/clever-hopper-y9nru7` (1 commit) | Konflik dengan `main` (`beranda.js`, `beranda.css`) karena beranda kini memakai data asli: terapkan ulang di atas `main`. Keputusan C1 |

**Catatan A2, hasil penyelarasan sisi ISL HUB (21 Des):**
- `ringkasan.hadir` **sudah termasuk** terlambat dan dinas; donat DEPO harus memakai field `tepat`, `terlambat`, `dinas`, `tidakHadir`.
- Pengirim jadwal: `entri: []` sah (menghapus shift pada rentang itu); `VERSI_LAMA` dibalas dengan kirim ulang memakai versi lebih besar.
- Zona tanpa geometri: cukup jarak dan nama zona dari `DI_LUAR_ZONA`.
- Kontrak terbaru ada di repo ISL HUB, `kontrak-fungsi-absen-depo.md` bagian "Penyelarasan": salin ke sini.
- Di ISL HUB masih terbuka: halaman HRD setengah jadi, tinjauan keamanan, uji alur HTTP penuh. Belum rilis, jadi absen DEPO belum boleh dinyalakan.

**A4. Pelindung biaya tautan publik:** ✅ di `main` lewat PR #33; 👤 App Check sebelum deploy fungsi.

## B. Belum dibangun (urutan keputusan pemilik, 22 Des)
| No | Pekerjaan | Status | Acuan | Langkah berikut |
|---|---|---|---|---|
| B1 | **IR masuk/keluar, denah per tipe, bon muat, karcis bongkar** | ✅ Disepakati 21 Des | `ir-bon-denah-kontainer.md` | Betulkan istilah tertukar (**muat = keluar, bongkar = masuk**), jawab C2, lalu bangun |
| B2 | **Karcis stripping dan stuffing** + daftar/ubah kegiatan | ✏️ Menunggu keputusan pemilik | `kontainer-depo-usulan-karcis-stripping-stuffing.html` | Minta komentar, tulis kesepakatan |
| B3 | **Pusat laporan** (jadwal email Resend), **Excel E2**, **PDF P2** | ✅ Desain dipilih (Pusat laporan desain L); server jadwal belum cocok | `halaman-kontainer.md`, `laporan-excel-pdf-customer.md`, `jawaban-pemilik-kontainer.md` #9–#11 | Setelah B1. Butuh D5 |
| B4 | **Customer/Tarif** (batas hari per customer), **Dokumen**, **Hapus**, **Akun** | ❓ Belum ada prototipe | `halaman-kontainer.md`; untuk akun customer **wajib baca** `aturan-akun-customer-konsignee.md` | Urutan belum dibahas (C3), lalu prototipe |
| B5 | **Menu akun**: profil, ganti kata sandi, notifikasi, pengaturan (termasuk jam istirahat, jam Shift 2, nama panggilan), bantuan | ❓ Belum ada prototipe | `halaman-kontainer.md`, `beranda-depo.md`, `sapaan-beranda.md` | Prototipe |
| B6 | **Penerimaan oleh Krani** (3 langkah) | ✏️ Draf 2b; gaya B3 baru di beranda, belum di langkah 1–3; persetujuan akhir belum ada | `krani-penerimaan.html`, `desain-tampilan-krani.md`, `progres-prototipe-krani.md` | Terapkan B3, minta persetujuan, tulis `penerimaan-krani.md` |
| B7 | **Jadwal shift krani + login perangkat depo** | ✅ Disepakati 17 Des. Penyimpanan dan pengirim jadwal ada di A2; layar penyusun jadwal belum | `jadwal-shift-krani.md`, `jadwal-shift-krani.html` | Setelah A2 |
| B8 | **Peta penumpukan sesuai denah HLC** | ✏️ Menunggu denah final | `serah-terima-denah-depo-hlc.md` | Pemilik menyelesaikan gambar (D6), lalu peta digambar ulang |
| B9 | **Meja admin depo**, tampilan **Kepala Depo**, **gate-out**, **customer** (permintaan keluar, estimasi tagihan) | ❓ Baru rancangan teks; sebagian mungkin sudah terwakili halaman Kontainer | `docs/rancangan-peran-dan-dokumen-penerimaan.md`, `progres-depo-isl.md` §4 | Pilah dulu mana yang masih perlu |
| B10 | **Pemberitahuan kontainer masuk** (H-7 sampai H-1) | ✏️ Draf 1, belum ditinjau | Branch `claude/prototipe-pemberitahuan-masuk`, `docs/prototipe/pemberitahuan-masuk.html` | Putuskan lanjut atau tutup: Rencana masuk (admin) sudah ada di Kontainer |
| B11 | **Finance "keluar → ditagih"** dengan ISL HUB; angka dan grafik invoice di Beranda | ❓ Belum disepakati | `beranda-depo.md` | Sepakati dulu (C4) |
| B12 | **Migrasi data lama** ke Firestore | ❓ Baru pemetaan | `docs/pemetaan-data-legacy-ke-firestore.md` | Tabel kode forwarder/trucking bersama depo, saring ganda |
| B13 | Pelengkap kecil Kontainer: tampilan tersimpan per akun, daftar/cetak berita acara, sesuaikan ekspor Database depo | ✅ | `progres-halaman-kontainer.md`, `laporan-excel-pdf-customer.md` | Ekspor menunggu D4 |
| B14 | Ide: pindai nomor kontainer lewat kamera | ❓ | `desain-tampilan-krani.md` | Perlu kesepakatan sendiri |
| B15 | **Estimasi Tagihan** per kontainer keluar (tarif, TOP, jatuh tempo, tanggapan customer) | ❓ Baru rancangan teks | Rancangan §8 | Setelah tarif per customer (B4); sepakati bersama B11 |
| B16 | **Master sopir, kendaraan, dan vendor trucking** (isi otomatis dari riwayat) + **kegiatan depo lain** (shifting, plugging, behandle) dengan Bon Kegiatan | ❓ Baru rancangan teks | Rancangan §6.3, §6.4 | Prototipe; gabungkan Bon Kegiatan dengan B2 |

**Prototipe lama:** 14 halaman K2 "Senja" (ungu) di branch `claude/happy-lamport-a90fy5` tampaknya digantikan desain Navy Oranye (20 Des). Jangan dilanjutkan tanpa konfirmasi pemilik (C7).

## C. Keputusan yang ditunggu dari pemilik
| No | Pertanyaan | Rekomendasi |
|---|---|---|
| C11 | Hapus massal (**diputuskan 26 Des**: `halaman-kontainer.md`, bagian Hapus massal). Tersisa: ajuan hapus per kontainer oleh Admin Depo tetap ada? Berapa lama bisa dipulihkan? | Tetap ada (diteruskan ke Admin Pusat atau Owner); 30 hari |
| C1 | Top Customer: apakah "Customer lain" ikut dihitung dalam 10 baris? | Tidak ikut |
| C2 | IR/bon: apakah forwarder, B/L, dan seal tampil di bon? Siapa pemberi tabel kode kerusakan standar? Lembar bertanda tangan dipindai atau difoto, dan disimpan berapa lama? | Belum ada |
| C3 | Urutan halaman Dokumen, Hapus, Akun, Tarif | Customer/Tarif dulu, karena batas hari per customer menunggunya |
| C4 | Finance: invoice per kontainer atau gabungan? Perlu notifikasi? Finance membuka beranda depo? | Belum ada |
| C5 | Metadata EXIF foto (lokasi, perangkat): dibuang atau disimpan sebagai bukti? | Buang dari berkas, simpan waktu potret (`docs/aturan-upload-berkas.md`) |
| C6 | Denah HLC: gerbang samping dipertahankan? Ukuran isotank kosong benar? Luas lahan di kop? Area manuver digambar? | Belum ada |
| C7 | Desain K2 "Senja" resmi ditinggalkan? | Ya |
| C8 | Asumsi portal customer (`portal-customer.md` §6): Admin **atau** Kepala Depo cukup satu yang menyetujui data lama; aturan 3 bulan memakai tanggal keluar | Pertahankan |
| C9 | Arti kolom Excel lama: STATUS REVO, STS, PARTY, DEPO | Periksa dulu tafsiran di `laporan-excel-pdf-customer.md`, lalu konfirmasi |
| C10 | Rancangan §12: #36, #38, #39, #40, #43, #45, #46 | Tertulis di `docs/rancangan-peran-dan-dokumen-penerimaan.md` |

## D. Tugas yang hanya bisa dilakukan pemilik
| No | Tugas | Untuk |
|---|---|---|
| D1 | **Uji dengan akun asli:** login lewat portal, catat masuk satu kontainer dengan foto lalu buka fotonya, buat tautan customer dan unduh satu foto. Bila hanya unduhan yang gagal: izin Token Creator belum ada | Memastikan versi 22 Des berfungsi |
| D2 | Atur kata sandi Admin Pusat dan Kepala Depo (belum tercatat selesai) | Uji peran lain |
| D3 | Akun layanan pengirim jadwal + `DEPO_SA_EMAIL`; konfigurasi web messaging dan kunci VAPID ISL HUB | A2 |
| D4 | Berkas Excel database depo terbaru: lampirkan di chat atau simpan di repo privat legacy, **jangan di repo ini** | B13 |
| D5 | Akun Resend + verifikasi domain ISL; domain pendek untuk tautan customer | B3, tautan customer |
| D6 | Selesaikan gambar denah di alat Pemeta, lalu tekan **Salin JSON**. Gambar tersimpan di peramban yang dipakai menggambar, tidak ikut pindah akun | B8 |
| D7 | Tugas keamanan lain | `docs/keamanan/tugas-pemilik.md` |

## E. Prototipe dan akses dari akun lain
- **Artefak claude.ai bersifat privat per akun.** Dari akun lain, buka berkas HTML di repo (`docs/prototipe/`, daftar di `docs/prototipe/README.md`), atau bagikan artefaknya dari akun asal lewat tombol Share. Untuk komentar baru, minta sesi menerbitkan ulang berkas HTML sebagai artefak di akun itu.
- **Hanya ada sebagai artefak:** kanvas [desain tampilan putaran 1–3](https://claude.ai/artifact/6PqpEW7knh5Mc4qiy8xeeY) (acuan 2C palet C) dan alat [Pemeta Layout Depo HLC](https://claude.ai/artifact/UcHVCiV5shnanNvjW1MARw). Latar Pemeta memuat nama perusahaan lain, jadi tidak boleh masuk repo ini. Bagikan keduanya dari akun asal.
- **Komentar revisi:** 10 artefak utama diperiksa 22 Des, semua utas sudah dibalas. Yang masih menunggu jawaban pemilik: C1.
- **Pekerjaan yang belum di-push hilang bersama sesinya.** Hanya yang sudah di-push bisa dilanjutkan dari akun lain.

## F. Sudah tayang (jangan dibangun ulang)
Login satu portal, Beranda, dan halaman Kontainer v1 tayang di https://depo-isl-1.web.app (PR #27, 22 Des); menurut sesi deploy, 27 fungsi menjawab, tetapi alur dengan akun asli belum diuji (D1). Rincian: `progres-halaman-kontainer.md`, `progres-depo-isl.md`.

Temuan keamanan terbuka di `main` (27 Des): 1 tinggi, 2 sedang, 15 rendah (`docs/keamanan/temuan-terbuka.md`).
