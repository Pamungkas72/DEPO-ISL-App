# Prototipe DEPO ISL

Prototipe yang bisa diklik untuk menyepakati alur dan tampilan **sebelum dibangun**. Seluruh data fiktif (nama, nomor kontainer, nomor polisi). Foto diwakili gambar contoh.

## Cara membuka
Buka berkas `.html` di peramban (tanpa server). Bilah atas prototipe: layar **HP/Desktop**, bahasa **ID/EN**, tema **Terang/Gelap**, dan **Lihat tur lagi**.

## Daftar
| Berkas | Isi | Status |
|---|---|---|
| `krani-penerimaan.html` | Penerimaan oleh krani, 3 langkah: data fisik, foto & kondisi, tinjau dan kunci; penggabungan dengan catatan admin loket | Draf 3 (27 Des 2026), menunggu persetujuan |
| `portal-customer.html` | Portal customer tanpa login (tautan, kode verifikasi, 2 perangkat) + halaman Tautan berbagi untuk Admin | Draf 24 (26 Des 2026): data lama maks 1 tahun, cari importir, usulan hapus massal pegawai (bagian 3, penyetuju disepakati 26 Des), geser dan tekan lama di HP, nomor urut di daftar, kotak centang muncul saat judul dicentang; dinyatakan fix 26 Des |
| `krani-laporan.html` | Layar HP Krani untuk laporan Krani (foto/dokumen/seal kurang, kerusakan) + tindak lanjut Admin | Draf 1, menunggu komentar Ega (22 Des 2026) |
| `beranda-depo.html` | Beranda sistem depo untuk owner, admin pusat, kepala depo, admin depo (desain 2C, palet Navy Oranye): kartu angka, peta penumpukan, peringatan menurut peran, customer terbanyak, tren 14 hari. Acuan: `docs/kesepakatan/beranda-depo.md` | Draf 1 (20 Des 2026), dinyatakan fix 26 Des per halaman |
| `beranda-depo-usulan-info.html` | 3 usulan desain desktop beranda yang lebih kaya informasi (komposisi stok, top customer, stripping/stuffing, BA kerusakan; peta di bawah) | Menunggu pilihan Ega (21 Des 2026) |
| `beranda-depo-usulan-customer.html` | 3 model diagram untuk kartu Customer terbanyak (treemap, batang menurut umur, peringkat dengan tren mini) | Menunggu pilihan Ega (21 Des 2026) |

Tangkapan layar ada di `tangkapan/`.

## Arah desain (keputusan Ega, 16 Des 2026)
- **Desain baru penuh**, dengan **tur pengenalan singkat** saat pertama dipakai.
- Acuan visual: **tema ISL HUB** (navy, oranye aksen, Inter).
- Aturan antarmuka: HP dan desktop, terang dan gelap, ID dan English, tombol berawalan kata kerja, label selalu terlihat, sasaran sentuh minimal 44 px, tanpa angka biaya untuk krani.

## Perubahan draf 2 (keputusan Ega, 17 Des 2026)
1. **3 langkah**: foto dan kondisi digabung. Konsep seperti BAST di ISL Hub: bila ada kerusakan, foto kerusakan menjadi lampiran Berita Acara yang **disusun admin depo** dari temuan krani.
2. **Data fisik krani**: nama sopir, nomor polisi, nomor telepon, nomor kontainer, nomor seal. **Semua boleh kosong**; yang kosong dilengkapi admin depo. Forwarder, pemilik, ukuran, jenis, dan dokumen impor diisi admin.
3. **Satu data, tidak ganda**: pencatat pertama bisa admin (di loket) atau krani. Yang kedua memakai catatan yang sudah ada (cocok lewat nomor kontainer atau nomor polisi). Bila isinya **berbeda**, muncul peringatan dan pemberitahuan ke admin depo dan Kepala Depo; kedua nilai tetap tersimpan.
4. Foto boleh dari **kamera atau galeri**. Tur dipertahankan.

## Revisi draf 2b (komentar Ega di artefak, 17 Des 2026)
- **Wajib:** lokasi penerimaan (depo), nomor kontainer, nomor seal. Yang lain boleh kosong (admin depo melengkapi).
- **Urutan isian:** yang wajib di atas: lokasi penerimaan, nomor kontainer, nomor seal; lalu nomor polisi, nama sopir, nomor telepon, lokasi penumpukan.
- **Lokasi penerimaan:** pilihan lapangan HLC, Pasoso, Karem (satu sampai tiga depo ISL). **HLC menjadi bawaan** (paling sering dipakai) supaya penerimaan lebih cepat; krani hanya mengganti bila diterima di lapangan lain.

## Keputusan Ega atas pertanyaan draf 2 (17 Des 2026)
- Bila data beda, **nilai sementara mengikuti kategori** (kedua nilai tetap tersimpan, admin depo dan Kepala Depo diberi tahu, **Kepala Depo memverifikasi**):

| Kategori | Dipercaya sementara |
|---|---|
| Nomor kontainer, nomor seal | **Catatan admin** (admin memegang dokumen) |
| Nomor polisi, nama sopir, nomor telepon sopir, lokasi penumpukan | **Temuan krani** (melihat langsung di lapangan) |

  Nomor telepon dan lokasi penumpukan dikelompokkan bersama sopir/lapangan atas dugaan saya; mohon dikoreksi bila keliru.
- Lokasi penumpukan (blok/baris/tier): **krani mengisi, opsional**; bila kosong admin yang isi.
- Nomor polisi: **satu kolom**.
- Ukuran dan jenis kontainer: diisi admin (belum ada keberatan; konfirmasi saat meninjau draf 2).

## Draf 3 (keputusan pemilik, 27 Des 2026)
- **Krani boleh mencatat kontainer baru** bila belum diinput admin; bila sudah, pilih dari daftar (ada pencarian nomor kontainer atau nopol).
- **Kerusakan:** 7 kode utama + "Kode lain", sisi dipilih lewat tombol, foto temuan wajib.
- **Video ditunda** (bagian video di bawah tetap sebagai acuan).
- Langkah 1-3 memakai gaya B3: kartu nomor kontainer, bidikan foto besar, geser antar sisi. Dokumen hasil disebut **IR masuk** (sesuai `ir-bon-denah-kontainer.md`).

## Video bukti kerusakan (keputusan Ega, 17 Des 2026)
Opsional per kerusakan: maks. 30 detik, 2 video per kerusakan, 4 per kontainer. Empat jalur: (1) rekam atau pilih dari galeri, dikecilkan di HP ke 720p ±1 Mbps; (2) gagal di HP, berkas asli dikirim dan dikecilkan server (Cloud Function, batas sementara 100 MB, hasil maks. 15 MB); (3) lebih dari 30 detik dipotong ke 30 detik pertama; (4) cadangan terakhir: tautan Google Drive, ditandai "tautan luar, belum terverifikasi", hanya drive.google.com, tidak dikirim otomatis ke customer; admin depo memindahkannya ke sistem. Masa simpan usulan 12 bulan setelah BA selesai. Di prototipe, pengecilan hanya simulasi. Perlu uji di HP krani asli (Android/iPhone belum dijawab). Tangkapan: `tangkapan/13-video-kerusakan-hp.png`.

## Desain B3 "Kartu Tangkapan" (Ega, 17 Des 2026)
Beranda memakai gaya B3 (header navy melengkung, kartu Target bergambar kontainer, kartu angka, daftar bergambar). Tangkapan: `tangkapan/15-desain-b3-beranda-*.png`, gelap: `tangkapan/16-desain-b3-gelap-*.png`. Arah lengkap: `docs/kesepakatan/desain-tampilan-krani.md`.
| `beranda-depo-usulan-tata-letak.html` | 3 usulan tata letak ulang beranda (desktop + HP): Fokus Hari Ini, Tab Topik, Dua Kolom |
| `beranda-depo-usulan-tata-letak-v2.html` | Usulan v2: informasi tetap, 3 penempatan baru (Zona Bertema, Utama + Rel Tindakan, Bento) desktop + HP |
| `kontainer-depo.html` | Halaman Kontainer pegawai: desain C (dipilih Ega 21 Des 2026), bisa diklik: daftar masuk+keluar gabungan, keranjang unduhan, catat masuk/keluar dengan foto dan dokumen, pusat laporan. Acuan: `docs/kesepakatan/halaman-kontainer.md` |
| `kontainer-depo-usulan-desain.html` | 3 usulan desain halaman Kontainer (Tabel + panel detail, Papan status, Buku besar), desktop + HP | Menunggu pilihan Ega (21 Des 2026) |
| `kontainer-depo-usulan-desain-v2.html` | Desain v2: catat masuk + keluar gabungan, foto/dokumen, pusat laporan (Excel, PDF, ZIP, kirim customer); 3 desain desktop + HP | Menunggu pilihan Ega (21 Des 2026) |
| `kontainer-depo-usulan-filter.html` | 3 usulan tata letak filter Kontainer (tombol Filter + panel, bilah chip, panel samping) desktop + HP | Menunggu pilihan Ega (21 Des 2026) |
| `kontainer-depo-usulan-ikon.html` | 6 usulan ikon kontainer untuk menu (aktif, biasa, dok HP, ukuran besar, gelap/terang). |
| `kontainer-depo-usulan-filter-2.html` | Putaran 2: 3 alternatif tata letak filter (dialog berkategori, kalimat, filter di judul kolom), desktop dan HP. |
| `kontainer-depo-usulan-tabel.html` | 3 desain tabel daftar Kontainer (tabel padat + aksi, baris kaya informasi, kartu berfoto), desktop dan HP. |
| `kontainer-depo-usulan-pusat-laporan.html` | 3 desain Pusat laporan dan pemberitahuan (per customer, per waktu kirim, dasbor + tabel), desktop dan HP. |
| `kontainer-depo-usulan-form-laporan.html` | 3 desain ulang formulir Customer baru di Pusat laporan (wizard 4 langkah, dua kartu + pratinjau email, panel samping dengan bagian lipat), desktop dan HP. |
| `kontainer-depo-usulan-form-masuk.html` | 3 desain ulang formulir Catat kontainer masuk (langkah di lapangan, bon masuk bergaya dokumen, banyak kontainer gaya spreadsheet), desktop dan HP. |
| `kontainer-depo-usulan-bon-ir.html` | 3 desain cetak A4 Bon muat (TTD ISL, driver, operator alat) dan IR / checklist pemeriksaan fisik (TTD Krani, driver, Admin/Kepala Depo): dua dokumen tabel rapi, visual denah + foto, satu dokumen dua halaman. | Menunggu pilihan Ega (21 Des 2026) |
| `kontainer-depo-usulan-bon-ir-a5.html` | Putaran 2: Bon muat dan IR cetak **A5 landscape** berbingkai logo ISL (biru, oranye, navy), 2 pilihan bingkai (U pita, V bingkai penuh); denah 6 sisi untuk dicoret, foto kecil, legenda 11 kode kerusakan, TTD; bon muat tanpa shipper/consignee. | Menunggu pilihan Ega (21 Des 2026) |
| `kontainer-depo-usulan-bon-ir-alur.html` | Putaran 3 (bingkai U dipilih): alur masuk-keluar dengan penguncian Kepala Depo, tabel logika, denah 6 tipe kontainer (dry, open top, open side, flat rack, ISO tank, reefer), IR masuk dengan foto temuan, IR keluar (konfirmasi), Bon bongkar, pemetaan kode kerusakan dua kolom. | Disepakati 21 Des 2026: `docs/kesepakatan/ir-bon-denah-kontainer.md` |
| `kontainer-depo-usulan-laporan-excel-pdf.html` | 3 desain laporan Excel customer (data mentah siap impor, dasbor dulu, per pemilik B/L; grafik garis volume, tanda impor >14 hari, isu kondisi) dan 3 desain PDF formal A4 berkop ISL (klasik, per pemilik, visual); panel pilihan kolom Excel. | Menunggu pilihan Ega (21 Des 2026) |
| `kontainer-depo-usulan-karcis-stripping-stuffing.html` | Karcis Stripping dan Stuffing A5 landscape (bingkai U; TTD petugas ISL, buruh, pemilik barang; jenis kegiatan CTT, C2C, Behandle, Rework) dan contoh formulir jadwal untuk Admin Depo (desktop dan HP). | Menunggu keputusan Ega (21 Des 2026) |
| `kontainer-depo-laporan-excel-pdf-terpilih.html` | Desain terpilih: Excel E2 (sheet data dikelompokkan per pemilik B/L) dan PDF P2 (A4), dengan aturan periode. | Dipilih Ega 21 Des 2026: `docs/kesepakatan/laporan-excel-pdf-customer.md` |

- `cetak-ir.html`: alur dan lembar A5 cetak IR masuk (menunggu persetujuan).
- `cetak-ir-varian.html`: tiga varian lembar IR halaman 1 (menunggu pilihan pemilik).
- `cetak-ir-varian-2.html`: varian D (3D), E (matriks hitam-putih), F (bukti foto).
- `cetak-ir-c.html`: varian C terpilih, keadaan tanpa kerusakan dan halaman 2.
