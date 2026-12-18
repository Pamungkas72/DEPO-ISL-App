# Progres prototipe K2 "Senja" (Head dan Admin Depo)

Lihat juga: `docs/kesepakatan/serah-terima-sesi.md` (status terbaru dan prompt lanjut).

Keputusan pemilik: arah desain **K2 Senja**; prototipe per halaman (satu pasang artboard desktop+HP), revisi satu halaman per sesi dimulai dari **Dasbor**; setelah tiap halaman selesai direvisi dibuat dokumen kesepakatan serah terima `docs/kesepakatan/<halaman>.md`.

## Selesai (ditulis, belum diperiksa tampilannya)
P01 Dasbor, P02 Masuk, P03 Keluar, P04 Stok, P05 Bon, P06 Tagihan, P07 Tarif, P08 Customer, P09 Sopir, P10 Absensi, P11 Hapus, P12 Pengguna, P14 Detail (desktop + HP) di `prototipe/kanvas/project/`. Sintaks tag sudah seimbang.

## Belum
- P13 sudah ada (lihat serah-terima-sesi.md untuk status terbaru).
- `canvas.json` belum memuat artboard P01–P14; artefak kanvas belum diperbarui; belum diperiksa tampilannya.
- Tautan P14 dari daftar belum membawa parameter kontainer (halaman detail memakai satu contoh).
- Header HP masih header K2 (bukan ringkas).

## Langkah berikut
1. Tulis P13; susun canvas.json (tiap halaman satu pasang artboard); perbarui artefak `3f1a682e-ff46-4c04-ad08-b221515b5b8b`; periksa tampilan; perbaiki.
2. Pemilik merevisi Dasbor → buat `docs/kesepakatan/dasbor.md` → halaman berikutnya.
3. Kode produksi belum boleh dimulai sebelum persetujuan eksplisit.
