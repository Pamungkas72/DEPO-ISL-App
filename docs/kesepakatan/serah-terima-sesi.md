# Serah terima sesi: prototipe K2 DEPO ISL (diperbarui 18 Des 2026)

Dokumen ini untuk tim yang melanjutkan. Baca ini lebih dulu, jangan mengulang dari awal. Perbarui bagian "Status" tiap kali batas pemakaian akun hampir tercapai (aturan pemilik).

## Prompt siap pakai (tempel di sesi baru)
> Baca `CLAUDE.md`, lalu `docs/kesepakatan/serah-terima-sesi.md` dan `docs/kesepakatan/progres-prototipe-k2.md`. Lanjutkan dari bagian "Langkah berikut". Balas dalam Bahasa Indonesia. Kode produksi belum boleh dimulai.

## Keputusan pemilik (sudah final)
- Arah desain: **K2 "Senja"** (sidebar ungu gelap `#1B1033`, kanvas `#F3EFFB`, aksen violet `#5B3DF5`; huruf Outfit, DM Sans, DM Mono). Konsep A–F, K1, K3 ditolak/ditinggalkan.
- Prototipe 14 halaman, **satu pasang artboard (desktop 1360x860 + HP 390x844) per halaman**; pemilik merevisi **satu halaman per sesi, mulai dari Dasbor**.
- Setelah revisi satu halaman selesai: buat `docs/kesepakatan/<halaman>.md` (ringkasan, alur HP+desktop, tabel "jika…maka…", yang tidak termasuk, keputusan), baru halaman berikutnya.
- Kode produksi (Firebase) menunggu persetujuan eksplisit lewat pop-up ("Sepakat, bangun").
- Repo ISL Hub: cukup dibuatkan prompt (prompt "pintu" login sudah diberikan; absensi/rekap HRD ditunda).

## Status
- Selesai ditulis: P01 Dasbor, P02 Masuk, P03 Keluar, P04 Stok, P05 Bon, P06 Tagihan, P07 Tarif, P08 Customer, P09 Sopir, P10 Absensi, P11 Hapus, P12 Pengguna, P13 Pengaturan, P14 Detail (desktop+HP) di `prototipe/kanvas/project/`. Sudah di-push (branch `claude/happy-lamport-a90fy5`).
- Kanvas claude.ai (artefak `3f1a682e-ff46-4c04-ad08-b221515b5b8b`, versi terakhir `1797557156-aede`) sudah berisi 14 halaman + Ringkasan. `canvas.json` tersusun: halaman ke-n di y = 1360 + n*1000, desktop x=0, HP x=1440.
- **Belum diperiksa tampilannya** (alat pemeriksa gagal start); baru sintaks tag yang dicek.
- Belum ada revisi pemilik; belum ada dokumen kesepakatan per halaman.

## Hal yang diketahui belum sempurna
- P14 Detail belum menerima parameter kontainer (satu contoh tetap).
- Header HP masih header K2, belum ringkas.
- Dasbor tidak berbagi hitungan dengan Masuk/Keluar (angka tetap 42 dan 9).
- Bahasa EN di Pengaturan baru tersimpan; kamus EN belum ada (wajib di produksi).
- Nama 11 kode kerusakan di P13 disusun sub-agent; cocokkan dengan master asli.
- Di K2 lama: garis sparkline menembus teks "2 melewati batas" di ubin KPI Dasbor (cek di P01).
- Kamus kode 5 huruf permintaan keluar di prototipe; aturan asli 6 huruf.

## Cara kerja teknis
- Format artboard: `.dc.html` (`<x-dc>`, `{{ nama }}` tanpa ekspresi, `sc-if`, `sc-for`, `class Component extends DCLogic`). Hitung semua nilai di `renderVals()`.
- Kirim ke kanvas: `publish_files` (mode patch, path di bawah repo, bukan /tmp, `as` = `project/<nama>`), `base_version` = versi terakhir. Setelah itu coba periksa tampilan (skill artifact-emulator).
- Orkestrasi: `penulis-tes` (Sonnet) menulis, `peninjau` (Opus) meninjau; maksimal 4 paralel. Spek bersama sub-agent dulu di `/tmp/depo-canvas/SPEC2.md` (tidak di repo; ringkasannya ada di `progres-prototipe-k2.md`).
- Data hanya tiruan (mis. `DEMU2000007`, "PT Contoh"). Repo publik: jangan masukkan data nyata atau rahasia.

## Langkah berikut
1. Periksa tampilan 28 artboard; perbaiki cacat nyata.
2. Pemilik merevisi **P01 Dasbor** → tulis `docs/kesepakatan/dasbor.md` → ulangi per halaman (P02…P14).
3. Setelah semua disepakati: minta persetujuan eksplisit, baru bangun produksi (Firebase, i18n ID/EN, uji aturan, CSP).
4. Laporan akhir sesi: satu baris jumlah temuan keamanan terbuka per tingkat (saat ini 1 Tinggi, 1 Sedang; lihat `docs/keamanan/temuan-terbuka.md`).
