# Cetak IR masuk

Disetujui pemilik 27 Des 2026 (Varian C di kanvas). Acuan tampilan: `docs/prototipe/cetak-ir-c.html`. Kode: `public/js/cetak-ir.js`.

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
