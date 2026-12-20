# Kesepakatan: Jadwal shift krani, login perangkat depo, dan absensi (DISETUJUI Ega, 17 Des 2026)

> Catatan 20 Des 2026: tampilan absen, sidik jari, dan jalur data ke ISL HUB diatur lebih lanjut di `login-sidik-jari-absen-depo.md`. Dua hal masih menunggu keputusan (IP+PIN sebagai syarat; penyusun jadwal); sampai itu, berkas ini yang berlaku.

Prototipe acuan: `docs/prototipe/jadwal-shift-krani.html`. Semua data tiruan.

## Ringkasan
- 2 krani bergantian: Shift 1 09.00–21.00, Shift 2 21.00–09.00.
- Jadwal 30 hari ke depan disusun **Kepala Depo** (pola berulang + ubah per hari dengan alasan wajib).
- Krani bisa saling tukar: **krani mengajukan, Kepala Depo menyetujui**; riwayat tersimpan.
- Login perangkat depo: pilih nama + PIN pribadi 6 angka + sidik jari + selfie di area depo; satu sesi aktif per akun; kunci layar otomatis 5 menit.
- PIN dipakai lagi saat "Kunci checklist" sebagai tanda tangan digital.
- Tidak termasuk: absen/gaji, jadwal Admin Depo, izin darurat Kepala Depo (dicabut; Owner punya akses penuh).

## Tabel logika
| # | Jika | Maka |
|---|------|------|
| 1 | Kepala Depo/Owner membuka Jadwal | Boleh lihat dan ubah 30 hari ke depan. Krani hanya lihat (dan ajukan tukar). |
| 2 | Kepala Depo memakai pola berulang | Slot hari mendatang terisi; hari yang sudah lewat tidak berubah. |
| 3 | Kepala Depo mengubah satu hari | Alasan wajib; perubahan masuk riwayat (siapa, kapan, dari→ke, alasan). |
| 4 | Krani mengajukan tukar | Status "menunggu"; Kepala Depo diberi tahu; jadwal belum berubah. |
| 5 | Kepala Depo setujui | Dua slot bertukar, riwayat tercatat, kedua krani diberi tahu. |
| 6 | Kepala Depo tolak | Jadwal tetap, krani diberi tahu. |
| 7 | Krani login di luar shift terjadwalnya | Boleh lanjut, ditandai "bukan jadwal", Kepala Depo diberi tahu. |
| 8 | Tandai "bukan jadwal" cocok dengan tukar resmi | Kepala Depo pilih "Sesuai tukar resmi" (tanda hilang) atau "Beri alasan". |
| 9 | PIN salah berulang | Dikunci sementara (batas percobaan); Kepala Depo/Owner dapat reset. |
| 10 | Login akun yang sedang aktif di perangkat lain | Sesi lama berakhir; tercatat. |
| 11 | Tanpa aktivitas 5 menit | Layar terkunci; buka lagi dengan PIN. |
| 12 | Selfie belum diambil di shift ini, atau di luar area depo | Tombol Masuk tidak aktif. Selfie diperbarui tiap shift. |
| 13 | Sidik jari | Dipakai sebagai faktor tambahan; di HP depo bersama tidak membuktikan identitas per akun, sehingga PIN + selfie tetap wajib. |
| 14 | Krani mengunci checklist kontainer | Minta PIN; tersimpan sebagai tanda tangan digital + nama krani + waktu + shift. |
| 15 | Customer | Tidak melihat jadwal, selfie, atau log login pegawai. |

## Keputusan Ega (17 Des 2026)
- Area depo: **lokasi dalam radius depo DAN tersambung Wi-Fi depo**.
- Masa simpan selfie: **30 hari**, lalu dihapus otomatis; kebijakan privasi perlu memuatnya.
- Sensor sidik jari gagal (3 kali): **PIN + selfie cukup**, ditandai di log; Kepala Depo melihat tandanya. (Catatan: ini melemahkan lapis sidik jari; pantau jumlah tandanya.)
- Serah terima shift: **ya, sederhana** (catatan singkat + daftar kontainer berjalan, dikonfirmasi PIN kedua krani).
- Baris 13 tabel diubah sesuai keputusan sidik jari gagal; baris 16 ditambah serah terima.

| # | Jika | Maka |
|---|------|------|
| 16 | Krani keluar shift | Menulis catatan serah terima + daftar kontainer berjalan; krani masuk mengonfirmasi dengan PIN; tersimpan dengan waktu dan kedua nama. |
| 17 | Sidik jari gagal 3 kali | Lanjut dengan PIN + selfie; ditandai "tanpa sidik jari" di log dan dilihat Kepala Depo. |

## Revisi: absensi setengah otomatis (Ega, 17 Des 2026)
Menggantikan baris 12 (selfie/area depo). Aplikasi web tidak bisa membaca nama Wi-Fi, jadi "area depo" = **alamat IP publik jaringan depo** (dicek server) + lokasi sebagai pendukung.

| # | Jika | Maka |
|---|------|------|
| 18 | Krani membuka aplikasi di jaringan depo (IP cocok) dan mengetuk "Mulai shift" | Perlu PIN; selfie diambil sekali di awal shift; absen masuk tercatat dengan waktu, shift, perangkat. |
| 19 | Krani mengetuk "Selesai shift" di jaringan depo | Absen pulang tercatat (tanpa selfie). |
| 20 | Krani di luar jaringan depo mencoba absen | Ditolak dengan pesan ramah; bisa meminta absen susulan. |
| 21 | Krani melakukan aksi (kunci checklist, unggah foto) di jaringan depo tanpa absen | Tercatat sebagai bukti hadir pasif; status "hadir, belum absen". |
| 22 | Krani terjadwal belum absen 15 menit setelah shift mulai | Notifikasi ke krani, lalu ke Kepala Depo. |
| 23 | Absen susulan | Krani meminta + alasan; Kepala Depo menyetujui; tercatat. |
| 24 | Shift 2 (21.00–09.00) | Satu catatan = satu shift, bukan satu tanggal. |

Selfie disimpan 30 hari. Deteksi otomatis penuh (aplikasi native Android) ditunda; dipertimbangkan setelah tahap pertama.
