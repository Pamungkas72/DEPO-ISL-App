# Prototipe DEPO ISL

Prototipe yang bisa diklik untuk menyepakati alur dan tampilan **sebelum dibangun**. Seluruh data fiktif (nama, nomor kontainer, nomor polisi). Foto diwakili gambar contoh.

## Cara membuka
Buka berkas `.html` di peramban (tanpa server). Bilah atas prototipe: layar **HP/Desktop**, bahasa **ID/EN**, tema **Terang/Gelap**, dan **Lihat tur lagi**.

## Daftar
| Berkas | Isi | Status |
|---|---|---|
| `krani-penerimaan.html` | Penerimaan oleh krani: beranda, data fisik (validasi digit pemeriksa nomor kontainer), foto (6 sisi + 4 tambahan), kondisi (kode kerusakan), tinjau dan kunci, checklist terbit | Draf 1 untuk ditinjau |

Tangkapan layar ada di `tangkapan/`.

## Arah desain (keputusan Ega, 16 Des 2026)
- **Desain baru penuh**, dengan **tur pengenalan singkat** saat pertama dipakai (staf lama tidak kaget).
- Acuan visual: **tema ISL HUB** (navy, oranye aksen, Inter), agar portal login seragam.
- Prototipe dibuat sebagai HTML di repo; komentar lewat PR.
- Aturan antarmuka: HP dan desktop, terang dan gelap, ID dan English, tombol berawalan kata kerja, label selalu terlihat, sasaran sentuh minimal 44 px, tanpa angka biaya untuk krani.

## Yang sengaja ditunjukkan di draf 1
1. Empat langkah dengan kemajuan terlihat; draf tersimpan otomatis.
2. Nomor kontainer divalidasi saat diketik (4 huruf + 7 angka, digit pemeriksa ISO 6346).
3. Pembawa (forwarder) dan pemilik dipilih dari daftar; bila tidak ada, ketik nama dan admin menautkan.
4. Foto: 6 sisi wajib, sampai 10; foto dikecilkan otomatis di bawah 1 MB dan tetap tajam saat diperbesar.
5. Kondisi: Lulus atau Ada kerusakan (kode B, M, Br, S, H, T, C, L, D, F, O + lokasi + keterangan).
6. Cap otomatis (akun, waktu server WIB, shift) terlihat sebelum mengunci.
7. Setelah dikunci: nomor checklist dan status menunggu cetak admin.

## Pertanyaan untuk Ega
- Apakah urutan 4 langkah dan isiannya sudah sesuai kerja krani di lapangan?
- Apakah ada isian lain yang krani perlu isi (mis. nomor seal, lokasi penumpukan)?
- Apakah foto sebaiknya langsung memakai kamera HP (bukan galeri)?
