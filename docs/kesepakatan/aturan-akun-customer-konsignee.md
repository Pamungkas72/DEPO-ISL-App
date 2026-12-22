# Aturan akun customer, forwarder, dan konsignee (CATAT, wajib diingat saat membangun Pengaturan Akun)

Status: aturan dari pemilik (komentar prototipe Kontainer, 21 Des 2026). **Saat fitur Pengaturan Akun / pembuatan akun customer dibangun, baca dan ingatkan pemilik tentang aturan ini.**

> **22 Des 2026: tidak ada akun/login customer** (`tautan-berbagi.md`). Aturan di bawah kini hanya berlaku untuk cakupan tautan dan report.

## Aturan
1. **Customer** kita (mis. forwarder) bisa menaungi beberapa **importir/konsignee** (contoh: satu forwarder membawahi 5 importir).
2. Setiap kontainer mencatat dua hal: **customer** (pemilik akun) dan **consignee sesuai B/L** (opsional, boleh importir yang dinaungi customer atau nama baru).
3. Akun customer bisa dibuat **khusus untuk satu atau beberapa konsignee** (bukan sekadar anak akun): saat membuat akun, pegawai **mencentang importir mana saja** yang boleh dibuka akunnya.
4. Customer hanya melihat kontainer dengan `customerId` miliknya **dan** consignee yang dicentang untuk akunnya. Ditegakkan di Firestore/Storage Rules, bukan hanya tampilan.
5. Berlaku juga untuk tautan berbagi dan email laporan (hanya data yang boleh dilihat akun/kelompok itu).

## Isian "Catat kontainer masuk" (dari kolom database Excel depo; hanya nama kolom, tanpa data)
Kolom Excel: No, FWDR (forwarder/customer), PARTY, NO. CONTAINER, NO. B/L, CONSIGNE/IMPORTIR, TYPE, SIZE, BB (berbahaya), TPS ASAL, TGL IN, NO POLISI, TRUCKING (vendor pengangkut), JAM IN, TGL OUT, NOPOL (keluar), JAM OUT, durasi, Deskripsi Barang, STS (I/K), AJU, DEPO, STATUS REVO, CATATAN, NO INVOICE. Lembar lain: bon muat, bon stripping, acc bongkar, bon bongkar mobil, addressing lapangan (blok/slot/row/tier).

| Isian | Sifat |
|---|---|
| No. kontainer, ukuran, tipe, isi (FCL/MTY), arah, customer, vendor pengangkut, nopol masuk, nama sopir, no. HP sopir | **Wajib** |
| Seal, berbahaya (BB), consignee sesuai B/L, No. B/L, No. AJU, asal TPS, jenis barang, no. HP pengurus sopir, lokasi penumpukan, catatan | Opsional (bisa dilengkapi lewat Ubah data) |
| Tanggal dan jam masuk, jam keluar | **Otomatis** oleh sistem (tidak diketik) |

Belum dipetakan (perlu tanya pemilik): arti kolom STATUS REVO, STS (I/K), PARTY, dan kolom DEPO (lapangan) di Firestore.
