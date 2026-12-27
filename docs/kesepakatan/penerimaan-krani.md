# Kesepakatan: penerimaan kontainer oleh Krani

Status: **disetujui pemilik, 27 Des 2026** ("Sepakat, bangun"). Prototipe draf 3: `docs/prototipe/krani-penerimaan.html`. Melengkapi `ir-bon-denah-kontainer.md` (IR) dan `model-data-kontainer.md`.

## 1. Alur
1. Krani mencari kontainer yang sudah diinput Admin (rencana masuk atau di depo tetapi belum diperiksa), atau **mencatat baru**.
2. Data fisik: lapangan (HLC bawaan, Pasoso, Karem), nomor kontainer, seal (wajib); nopol, sopir, telepon, lokasi tumpuk (boleh kosong).
3. Foto 6 sisi (4 sisi kontainer, truk depan, truk samping) dan kondisi: lulus, atau temuan **kode + sisi + foto**.
4. Tinjau lalu kunci: terbit nomor **IR masuk** (`IR-yymm-0001`), status Di depo.

## 2. Tabel logika
| Jika | Maka |
|---|---|
| Sudah diinput Admin | Diperiksa dari daftar; setelah dikunci status Di depo, jam masuk dari server (bila sebelumnya rencana) |
| Belum diinput | Krani mencatat baru; wajib nomor (digit pemeriksa cocok), seal, lapangan; ditandai **perlu dilengkapi Admin** |
| Catatan baru tanpa customer | Tidak terlihat customer mana pun; **tidak bisa dikeluarkan** sebelum Admin mengisi customer |
| Nomor sudah rencana atau di depo | Tidak dibuat ganda; catatan yang ada dipakai |
| Isian berbeda dari Admin | Keduanya disimpan; nomor dan seal ikut Admin; nopol, sopir, telepon, lokasi ikut Krani; Kepala Depo memverifikasi |
| Foto sisi kurang dari 6 | Tidak bisa dikunci (server memeriksa) |
| Ada kerusakan | Minimal 1 temuan: kode, sisi, foto; kontainer bertanda rusak |
| Sudah dikunci | Tidak bisa diperiksa ulang oleh Krani |
| Keluar tanpa IR (diinput Admin, belum diperiksa Krani) | Boleh, dialog keluar memberi peringatan (keputusan 27 Des) |
| Foto masuk dari Admin sebelum IR | Maksimal 4; sisanya jatah Krani (keputusan 27 Des) |
| Foto temuan Krani | Dihitung terpisah, tidak masuk batas 10 per arah; pengaman server 10 foto temuan (keputusan 27 Des) |
| Krani | Tidak melihat biaya, dokumen impor, atau kontak di luar yang ia isi |

## 3. Belum termasuk
Video bukti, cetak IR A4/A5, IR keluar, karcis, koreksi IR oleh Kepala Depo di layar, draf tersimpan di HP, tur pengenalan, pemindaian nomor lewat kamera.

## 4. Foto temuan di cetak IR (disetujui pemilik, 27 Des 2026; dibangun, lihat cetak-ir.md)
Acuan gambar: `docs/prototipe/cetak-ir-c.html`. Berlaku setelah pemilik menyetujui pembangunan cetak IR.

| Jika | Maka |
|---|---|
| Halaman 1 | Foto pertama temuan D1 dan D2 |
| Krani punya foto temuan lebih banyak (temuan D3 ke atas, atau foto ke-2 dst.) | Halaman lanjutan, **6 foto per halaman** (3 × 2), urut nomor temuan; setiap foto berlabel nomor, kode, sisi |
| Lebih dari 6 foto lanjutan | Tambah halaman; tidak ada foto yang dibuang |

Batas Krani tidak berubah: 1–4 foto per temuan, paling banyak 10 temuan.
