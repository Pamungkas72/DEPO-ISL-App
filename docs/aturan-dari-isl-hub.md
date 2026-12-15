# Aturan dari ISL Hub → DEPO ISL

Sumber: repo `Pamungkas72/ISL-HUB-App` (publik), dibaca pada 15 Des 2026. ISL Hub adalah alat **internal**; DEPO ISL dipakai **customer** dan punya migrasi dari sistem lama, jadi aturan disalin selektif.

## Disalin dan disesuaikan

| Aturan ISL Hub | Di DEPO ISL | Penyesuaian |
|---|---|---|
| `CLAUDE.md`: bahasa respon Indonesia | `CLAUDE.md` | Sama |
| Efisiensi token (data tiruan, kode ringkas, mulai dari satu sampel) | `CLAUDE.md` | Sama; tambah larangan memakai data database lama asli |
| Upload foto dikecilkan otomatis (`gambar.js`, `kompresFoto`, batas Storage Rules) | `docs/aturan-upload-berkas.md` | Foto ≤ 1 MB (sama dengan sistem lama), sisi 1600 px, path tidak menimpa, hak akses customer |
| Konsistensi tampilan HP + desktop, variabel tema, kartu/KPI seragam | `CLAUDE.md` | Tema gelap/terang "bila ada" |
| Sepakati dulu, baru bangun (5 tahap) | `CLAUDE.md` | Ditambah beda hak akses pegawai vs customer; dokumen di `docs/kesepakatan/` |
| Bertanya bila ragu (pop-up, rekomendasi di urutan pertama) | `CLAUDE.md` | Sama |
| Tautan berbagi pendek dan tersamar | `CLAUDE.md` (Hak akses) | Ditambah token + kedaluwarsa, karena menyangkut customer |
| Review keamanan 4 lapis, temuan terbuka, tugas pemilik | `CLAUDE.md`, `docs/keamanan/` | Tugas pemilik tidak dirinci di laporan hanya bila pemilik memilih begitu (di ISL Hub ya); ditambah uji "customer lain" |
| Desain PDF seragam: A4, kop formal vs operasional, TTD 100% + cap 30% | `CLAUDE.md` | Dipersingkat; kop/bingkai ISL Hub **tidak** disalin (belum ada modulnya); tidak ada entitas LPCL (lihat pertanyaan) |
| Gaya respon, simpan titik lanjut, sub-agent bertingkat | `CLAUDE.md`, `.claude/agents/*` | Tidak mengunci versi model; peran sama (`pencari`, `penulis-tes`, `peninjau`) dengan larangan mengutip data nyata |
| `SECURITY.md`, `KEAMANAN-REPO-PUBLIK.md` | `SECURITY.md` | Digabung. Aplikasi kini dipakai customer; ditambah rotasi kredensial legacy. **Tanpa email pemilik** |

## Diubah dengan sengaja (beda dari ISL Hub)

| ISL Hub | DEPO ISL | Alasan |
|---|---|---|
| PR dibuat otomatis tanpa bertanya | PR hanya bila diminta | Aturan sesi dan repo publik |
| Merge otomatis setelah CI hijau | **Tidak otomatis**; pemilik meninjau | Perubahan langsung terlihat customer |
| Peran: master, admin, sales, dst. | Peran pegawai + customer (`customerId`) | Domain depo |
| Semua pengguna internal | Akun customer lewat undangan | Privasi data customer |

## Tidak disalin

| Item ISL Hub | Alasan |
|---|---|
| `.claude/settings.json` (kunci model Opus/Sonnet/Haiku 5.5) | Pilihan model sesi adalah keputusan pemilik, bukan aturan repo |
| `.claude/skills/revisi-uji` | Bergantung pada workflow dan akun uji produksi ISL Hub |
| `.github/workflows/*`, `tests/`, `functions/`, `firestore.rules`, `storage.rules` | Kode dan konfigurasi ISL Hub. Belum ada padanan di DEPO ISL; dibuat saat aplikasi dibangun |
| Aturan yang menunjuk berkas ISL Hub: `galat-otomatis.js`, `animasi-progres.js`, `ke-atas.js`, `sentry.js`, `i18n.js`, `tautan-pendek.js`, `app-core.js` | Berkasnya belum ada di DEPO ISL. Prinsipnya layak diadopsi saat UI dibangun (lihat bawah) |
| Daily Job, Finance, Legal, Tracking, GPS, Quotation, MOM, Absensi (`RENCANA-*.md`, `ATURAN-TABEL-QUOTATION.md`, `docs/kesepakatan/*`) | Domain ISL Hub |
| `DEPLOY-*.md`, `PANDUAN-PINDAH-REPO.md`, `UJI-PUSH-OTOMATIS.md`, `CATATAN-TAMPILAN.md` | Spesifik deploy dan riwayat ISL Hub |
| Email pemilik/master dan nama project Firebase/Sentry | Identitas, tidak perlu di repo publik |

## Prinsip yang layak diadopsi saat UI dibangun (belum jadi aturan)

- Pesan galat/banner hilang otomatis (10/15/30 detik) lewat satu modul pusat.
- Satu tombol "Ke atas" global; scroll berakhir tepat di baris terakhir.
- Animasi indikator persen/KPI dari 0 lewat satu skrip.
- Muat data andal: coba ulang otomatis 1×, galat yang membedakan "izin" dari "koneksi", tombol Coba lagi, long-polling otomatis Firestore.
- Pemantauan galat (Sentry atau setara).
- Bahasa tampilan ID/EN dengan kamus.

Putuskan satu per satu bersama pemilik saat halaman pertama dibangun; jangan menulis aturan bila modulnya belum ada.

## Pertanyaan terbuka untuk pemilik

1. Apakah DEPO ISL perlu bahasa tampilan **English** (customer asing) atau cukup Indonesia?
2. Dokumen DEPO terbit atas nama **ISL saja**, atau juga PT Liani Prima Cahaya Logistik (LPCL) seperti di ISL Hub?
3. Apakah angka foto di `docs/aturan-upload-berkas.md` (1600 px, ≤ 1 MB, maks 20 foto) sudah sesuai?
4. Merge PR tetap manual oleh pemilik, atau ingin otomatis seperti ISL Hub setelah CI ada?
5. Apakah modul kop/bingkai PDF ISL Hub boleh dipakai ulang di DEPO ISL (bagaimana berbagi kodenya)?
