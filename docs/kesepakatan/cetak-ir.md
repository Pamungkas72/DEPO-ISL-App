# Cetak IR masuk

Disetujui pemilik 27 Des 2026 (Varian C di kanvas). Acuan tampilan: `docs/prototipe/cetak-ir-c.html`. Kode: `public/js/cetak-ir.js`.

## Istilah (pemilik, 27 Des 2026)
Di lembar cetak IR: **Gate In** dan **Gate Out** (bukan "Masuk"/"Keluar"), ID maupun EN. Halaman aplikasi lain tidak diubah.

## Cakupan
- IR **masuk** saja, A5 landscape. Tidak termasuk: IR keluar, nama customer/forwarder/consignee, centang komponen oleh sistem (dicentang tangan).
- Yang mencetak: Krani, Admin Depo, Kepala Depo, Admin Pusat, Owner. Customer tidak.

## Logika
| Jika | Maka |
|---|---|
| Kontainer punya IR | tombol "Cetak IR" di detail kontainer; juga di layar Krani sesudah IR terbit |
| Tidak ada temuan | 1 halaman, foto 6 sisi (foto yang tidak ada ditulis "Tidak ada foto") |
| Ada temuan | halaman 1: foto pertama D1 dan D2 |
| Foto lain tersisa | halaman lanjutan, 6 per halaman, urut nomor temuan; tidak ada foto dibuang |
| Tipe RF / TNK / FLT | komponen dan denah Reefer / ISO Tank / Flat Rack; selain itu Dry |
| QR dipindai | membuka kontainer itu di aplikasi, **wajib login** (tidak pernah publik) |

Kaki: "PT Indo Sukses Logistik · IR No. <nomor> · Hal x/n".

## Belum dipastikan
- Daftar komponen per tipe: usulan, perlu dicek Krani.
- Uji cetak di printer depo (kaki berada ±3 mm dari tepi kertas).

## IR Gate Out (keputusan pemilik 27 Des 2026; **baru prototipe disetujui, kode BELUM dibangun**)
Prototipe: `docs/prototipe/ir-gate-out.html`.

| Jika | Maka |
|---|---|
| Kontainer ber-IR Gate In akan keluar | Krani membuka lewat QR lembar Gate In atau daftar, mengecek seal dan nopol; bukan pemeriksaan ulang |
| Setiap Gate Out, juga hasil "Sama" | wajib 2 foto: (a) pintu, terlihat nomor kontainer dan seal; (b) truk, terlihat nopol |
| Tidak ada perbedaan | lembar tertulis **SAMA**, langsung bisa dicetak |
| Ada perbedaan (kerusakan baru, memburuk, seal berbeda, komponen hilang) | lembar tertulis **ADA PERBEDAAN**; foto temuan wajib, di luar 2 foto itu; foto Gate In dan Gate Out berdampingan |
| Seal berbeda | pilihan "Sama" terkunci |
| Temuan lama | ditandai "sudah ada saat Gate In"; bisa ditandai "memburuk" |
| Ada perbedaan | Berita Acara wajib, bon terkunci sampai Kepala Depo menangani (setujui lepas dengan catatan, atau tagihan/klaim) |

Lembar: nomor `IR-…/K`, A5 landscape; TTD Krani, driver, Admin Depo atau Security. IR Gate In tidak berubah.
