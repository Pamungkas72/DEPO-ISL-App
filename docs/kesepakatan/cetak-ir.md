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

## IR Gate Out (arah dari pemilik 27 Des 2026; BELUM dibangun, rancangan perlu disetujui)
- IR Gate In = pemeriksaan detail (yang sudah ada).
- IR Gate Out bukan pemeriksaan ulang: Krani hanya memverifikasi apakah kondisi saat keluar berbeda dari saat masuk.
- Tidak ada perbedaan: langsung dicetak ulang sebagai IR Gate Out, isi pemeriksaan sama dengan Gate In.
- Ada temuan: dilampirkan pada IR Gate Out sehingga perubahan terlihat; IR Gate In tidak berubah.
- Untuk dipastikan saat merancang: aturan lama di `ir-bon-denah-kontainer.md` (nomor turunan `/K`, Berita Acara, kunci bon) masih berlaku atau tidak. Rekomendasi: tetap berlaku.

### Usulan konsep Gate Out (dari Claude, diminta pemilik; BELUM disetujui)
1. Krani memindai QR lembar Gate In (atau mencari nomor), lalu melihat temuan dan foto Gate In.
2. Cek seal, lalu pilih **Sama** atau **Ada perbedaan**. Perbedaan: temuan baru, atau temuan lama yang memburuk (foto wajib).
3. Lembar `IR-…/K` memakai tampilan yang sama, judul "(GATE OUT)", hasil tercetak jelas; tiap perbedaan menampilkan foto Gate In di samping foto Gate Out. TTD: Krani, driver, Admin Depo/Security.
4. "Ada perbedaan": Berita Acara wajib dan bon terkunci sampai Kepala Depo memutuskan (aturan 21 Des).
