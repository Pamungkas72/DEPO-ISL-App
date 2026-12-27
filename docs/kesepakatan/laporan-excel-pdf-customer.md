# Kesepakatan: laporan Excel dan PDF untuk customer

Status: **desain dipilih pemilik (Ega), 21 Des 2026**. Belum dibangun. Prototipe: `docs/prototipe/kontainer-depo-laporan-excel-pdf-terpilih.html` (usulan awal: `...-usulan-laporan-excel-pdf.html`).

## 1. Excel (data mentah, bisa diolah atau diimpor ke sistem customer)
- Desain **E2** (dasbor dulu) dengan sheet data **dikelompokkan per pemilik B/L** (diambil dari E3): Ringkasan, Di depo, Sudah keluar, Kamus.
- **Ringkasan:** periode, angka kunci (di depo, keluar, rata-rata lama, impor > 14 hari, isu kondisi), **grafik garis volume** masuk/keluar per bulan, daftar perlu perhatian.
- **Data:** satu baris per kontainer, tanpa sel gabungan, tanggal dan angka asli, kolom lengkap dan kaku (mis. nopol, nama sopir; **tanpa kontak sopir**, jam masuk dan keluar). Diurutkan per pemilik B/L, berpita warna, garis pemisah tiap pemilik, **tanpa baris subtotal** supaya mudah diimpor.
- **Penanda:** baris kuning = impor lebih dari 14 hari (demurrage; ekspor dan domestik tidak ditandai karena tanpa storage/demurrage); sel merah = kontainer dengan isu kondisi saat masuk (penyok dan lain-lain).
- **Kamus:** tiap kolom (nama, kunci mesin, tipe, contoh, wajib) dan arti warna.
- **Kolom dipilih per customer di UI** (preset Ringkas/Standar/Lengkap); kolom kunci selalu ada. Customer yang sekaligus consignee/shipper melihat satu pemilik; forwarder melihat banyak pemilik (kolom Consignee/Shipper wajib terisi saat catat masuk).

## 2. PDF (formal, A4, satu templat, tidak bisa dipilih)
- Desain **P2**: kop ISL penuh, bingkai, kaki "PT Indo Sukses Logistik · judul No. · Hal x/n", dikelompokkan per pemilik B/L dengan subtotal.
- Isi hanya info penting: nomor kontainer, nomor B/L, nomor seal, tanggal masuk, tanggal keluar, lama (hari). Memuat **hanya kontainer yang masih di depo**.
- Tanda impor > 14 hari dan isu kondisi; daftar lengkap ada di Excel.

## 3. Aturan periode
| Dokumen | Jika | Maka |
|---|---|---|
| PDF | Selalu | Awal periode = **tanggal masuk kontainer terlama yang masih di depo** (walau masuk Maret dan belum keluar sampai Desember); akhir = **tanggal cetak hari itu**. |
| Excel | Ada permintaan data disetujui (portal) | Awal periode = awal jendela yang disetujui. |
| Excel (portal) | Selain itu | Awal = max(awal jendela 3 bulan, min(1 Januari, masuk terlama yang masih di depo)); keputusan 22 Des 2026 agar tidak bentrok dengan aturan 3 bulan. |
| Excel | Selalu | Awal periode = **1 Januari tahun berjalan**; akhir = hari ini. Memuat semua kontainer yang masih di depo dan yang keluar dalam periode. |
| Excel | Ada kontainer di depo yang masuk **tahun lalu** | Awal periode **mundur** ke tanggal masuk kontainer itu; kontainer tetap masuk daftar. |
| Excel | Kontainer tahun lalu itu sudah keluar | Dihitung di periode tahun berjalan (keluar tahun ini); awal periode kembali ke 1 Januari. |
| Keduanya | Lama (hari) | Tanggal masuk sampai hari ini (di depo) atau tanggal keluar; hari masuk dihitung 1; tidak dipotong awal periode. |

## 4. Keputusan lanjutan (pemilik, 22 Des 2026)
- **Kolom kunci Excel disetujui:** No. Container, Status, Tgl masuk, Consignee/Shipper.
- **Batas 14 hari = aturan bawaan**, bisa diatur **per customer** (field pengaturan customer; bawaan 14).
- **Isu kondisi memakai nomor IR** (kolom "No. IR" ikut di Excel; sel merah tetap menandai kondisi).
- **Sheet "Sudah keluar" ikut dikelompokkan per pemilik B/L** (seragam dengan "Di depo").
- **Grafik volume** per bulan dari awal periode: disetujui sesuai usulan.
- **Portal customer tanpa login:** customer **tidak perlu akun**. Cukup **tautan bertoken** (pendek, kedaluwarsa, tanpa nama project/Firestore/Storage) untuk melihat dan menarik data miliknya sendiri. Ini menggantikan gagasan "customer ikut ekosistem dan membuat akun" untuk kebutuhan tarik data. Tampilan khusus untuk customer ini dibahas di **sesi berikutnya**, bersama **batas ukuran lampiran email dan masa berlaku tautan** (keputusan masih terbuka). Fondasinya sudah ada di halaman Kontainer: fungsi `tautanBuat`/`tautanBaca`/`tautanKomentar`/`tautanFoto` dan halaman publik `lihat.html`.

## 5. Catatan teknis
- Grafik garis asli dan format kondisional Excel paling baik dibuat dengan **XlsxWriter (Python) di Cloud Function**; ExcelJS (Node) lemah pada grafik.
- PDF dibuat dengan modul kop/bingkai bersama (jangan buat per dokumen). Data customer hanya milik customer itu (aturan akses), tautan unduhan bertoken dan kedaluwarsa.

## Ekspor "Database depo" (permintaan pemilik, 22 Des 2026)
- Tombol Excel di Kontainer menawarkan dua susunan: **Database depo** (bawaan) dan **Daftar ringkas** untuk customer; cakupan: filter sekarang/yang dipilih, per tahun masuk, atau semua data.
- Database depo: 25 kolom dengan urutan dan judul sama dengan lembar `DATA BASE 2026`, satu lembar per tahun masuk, header beku, filter otomatis, tanggal/jam/durasi bertipe Excel. Judul tidak diterjemahkan karena ini format berkas. Kode: `public/js/ekspor-depo.js`.
- Isian: `FWDR` = nama customer (kode singkat belum ada di sistem), `PARTY` = urutan dalam customer + B/L, `TYPE` = MTY bila kosong, `STS` = I/E/K/D, `DEPO` = HLC, `STATUS REVO` = REPO bila shipment repo, `NO INVOICE` kosong sampai alur invoice ada.
- `Final Duration Days` = rumus tanggal keluar − masuk + 1 pada **barisnya sendiri**.
- Menunggu berkas terbaru dari pemilik untuk mencocokkan ulang susunan dan aturan kode.
