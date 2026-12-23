# Kesepakatan: pelindung biaya tautan berbagi publik

Status: **diminta pemilik, 23 Des 2026**. Melengkapi `tautan-berbagi.md`. Tujuan: bot, penyerang, atau customer tidak bisa menguras anggaran Firebase lewat fungsi tautan publik.

## Tabel logika
| Jika | Maka |
|---|---|
| Panggilan tanpa token App Check (bukan dari halaman DEPO ISL) | Ditolak sebelum kode fungsi jalan; Firestore tidak tersentuh |
| Daftar kontainer dibuka, ringkasan berumur < 15 menit | 2 pembacaan data (tautan + ringkasan), di luar pencatatan |
| Ringkasan lebih lama, atau jendela data berubah (ganti hari, permintaan disetujui) | Disusun ulang sekali; pembukaan serentak memakai yang lama |
| Kontainer diubah atau dihapus | Daftar bisa tertinggal sampai 15 menit; rincian, foto, dan unduhan tetap diperiksa langsung |
| Lebih dari 30 buka daftar per jam per tautan | Ditolak; sesudah penolakan pertama instans menolak dari memori |
| Rincian kontainer / unduh satu berkas | Jatah sendiri: 120 / 300 per jam per tautan |
| Panggilan publik hari ini (WIB) mencapai ambang (awal **3.000**) | Semua fungsi tautan publik berhenti sampai besok; aplikasi internal tetap jalan |
| Kepala Depo ke atas menekan "Buka lagi" | Hitungan hari itu mulai dari nol |
| Perangkat ke-3 ditolak | Tetap maks 2 perangkat; maks **50 catatan** per tautan per hari, semua percobaan dihitung |
| Lebih dari 50 percobaan ditolak dalam sehari | Daftar tautan Admin menampilkan "Banyak percobaan" + jumlah |

## Mengubah ambang tanpa deploy
Firestore Console → koleksi `sistem`, dokumen `tautanPublik`, field angka `ambang` (bilangan bulat > 0). Kosong = bawaan di `functions/konfigurasi.js`. Berlaku dalam ±30 detik.

## Perkiraan di balik angka 3.000
Satu panggilan biasa memakai kira-kira 5 pembacaan dan 3-4 penulisan, jadi 3.000 panggilan sekitar 15 ribu baca dan 12 ribu tulis sehari, masih di bawah jatah gratis Firestore. Naikkan bila pemakaian sah mendekatinya.

## Tidak termasuk
Batas anggaran di tingkat Google Cloud (budget alert: tugas pemilik), penyetelan ambang dari dalam aplikasi, dan App Check untuk aplikasi internal.
