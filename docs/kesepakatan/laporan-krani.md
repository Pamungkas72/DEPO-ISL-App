# Kesepakatan: layar HP Krani untuk melapor + tindak lanjut Admin

Status: **disetujui pemilik, 22 Des 2026** ("bangun semuanya"). Prototipe: `docs/prototipe/krani-laporan.html`. Server **sudah ada**: `kontainerLaporanKrani`, `kontainerLaporanKraniSelesai` (lihat `functions/kontainer.js`, uji di `tests/fungsi/kontainer.test.mjs`). Yang dibangun sekarang: layar Krani di aplikasi.

## 1. Ringkasan
1. Krani (HP) melihat daftar kontainer **yang masih di depo**, memilih satu, menekan **Laporkan**.
2. Pilihan laporan (minimal satu): **Foto kurang**, **Dokumen kurang**, **Seal belum ada/berbeda**, **Ada kerusakan**. Bila rusak, catatan wajib (maks 300 karakter sesuai server; prototipe menulis 500, server menang).
3. Tab **Laporan saya**: status tiap laporan (Menunggu / Ditindak oleh \<nama\>).
4. Admin (desktop) sudah melihat penanda "🚩 Laporan Krani" dan tombol Tandai ditindak di halaman Kontainer; tidak diubah kecuali perlu.
5. **Tidak termasuk:** foto kerusakan dari layar ini (Krani memakai layar Penerimaan yang ada), notifikasi push (Beranda sudah menghitung peringatan).

## 2. Tabel logika
| Jika | Maka |
|---|---|
| Krani membuka layar | Hanya kontainer di depo; tanpa biaya, tanpa HP sopir, tanpa data customer lain |
| Kirim tanpa pilihan | Ditolak di klien dan server ("laporan kosong") |
| Rusak dicentang tanpa catatan | Ditolak di klien |
| Laporan baru untuk kontainer yang sudah punya laporan terbuka | Menggantikan laporan terbuka |
| Kontainer sudah keluar | Tidak bisa dilaporkan (server menolak) |
| Admin menandai ditindak | Penanda hilang di Admin; Krani melihat "Ditindak oleh \<nama\>" di Laporan saya; riwayat mencatat keduanya |

## 3. Pertanyaan prototipe yang dijawab sendiri
Empat pilihan cukup; foto kerusakan lewat layar Penerimaan; tanpa notifikasi baru (hitungan di Beranda).

## 4. Uji
Tampilan HP dan desktop, tema, ID/EN, peran (Admin juga boleh melapor; peran di bawah Krani tidak ada).
