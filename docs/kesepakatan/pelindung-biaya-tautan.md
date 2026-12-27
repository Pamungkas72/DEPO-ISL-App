# Kesepakatan: pelindung biaya tautan berbagi publik

Status: **diminta pemilik, 23 Des 2026**. Melengkapi `tautan-berbagi.md`. Tujuan: bot, penyerang, atau customer tidak bisa menguras anggaran Firebase lewat fungsi tautan publik.

## Tabel logika
| Jika | Maka |
|---|---|
| Panggilan tanpa token App Check (bukan dari halaman DEPO ISL) | Ditolak sebelum kode fungsi jalan; Firestore tidak tersentuh |
| Daftar kontainer dibuka, ringkasan berumur < 15 menit | 2 pembacaan data (tautan + ringkasan), di luar pencatatan |
| Ringkasan lebih lama, atau jendela data berubah (ganti hari, permintaan disetujui) | Disusun ulang; pembukaan serentak memakai yang lama bila jendelanya masih sama, selain itu ikut menyusun |
| Kontainer diubah atau dihapus | Daftar bisa tertinggal sampai 15 menit; rincian, foto, dan unduhan tetap diperiksa langsung |
| Lebih dari 30 buka daftar per jam per tautan | Ditolak; sesudah penolakan pertama instans menolak dari memori |
| Rincian kontainer / unduh satu berkas | Jatah sendiri: 120 / 300 per jam per tautan |
| Pemakaian hari ini (WIB) mencapai ambang (awal **5.000 satuan**) | Semua fungsi tautan publik berhenti sampai besok; aplikasi internal tetap jalan |
| Kepala Depo ke atas menekan "Buka lagi" | Hitungan hari itu mulai dari nol |
| Ambang dinaikkan sesudah saklar mati | Tetap mati sampai "Buka lagi" ditekan atau hari berganti |
| Panggilan ditolak (batas laju atau saklar) | Tidak dihitung dan tidak menulis hitungan |
| Perangkat ke-3 ditolak | Tetap maks 2 perangkat; maks **50 catatan** per tautan per hari, semua percobaan dihitung |
| Lebih dari 50 percobaan ditolak dalam sehari | Daftar tautan Admin menampilkan "Banyak percobaan" + jumlah |

## Mengubah ambang tanpa deploy
Firestore Console → koleksi `sistem`, dokumen `tautanPublik`, field angka `ambang` (bilangan bulat > 0). Kosong = bawaan di `functions/konfigurasi.js`. Berlaku dalam ±30 detik.

## Satuan dan perkiraan
Satu satuan kira-kira 5 pembacaan. Tiap panggilan 1 satuan, ditambah 1 per 5 dokumen yang dibaca saat menyusun daftar, membuka rincian, atau mengunduh banyak. Ambang 5.000 satuan kira-kira 25 ribu baca dan 15 ribu tulis sehari, masih di bawah jatah gratis Firestore. Sebagai gambaran: tiap pratinjau foto satu satuan, jadi membuka satu kontainer berisi 8 foto memakai ±12 satuan (sekitar 400 pembukaan kontainer sehari). Trafik unduhan Storage tidak dihitung.

## Tidak termasuk
Batas anggaran di tingkat Google Cloud (budget alert: tugas pemilik), penyetelan ambang dari dalam aplikasi, dan App Check untuk aplikasi internal.
