# Kesepakatan: Halaman Kontainer (pegawai)

Status: **DISEPAKATI dan DIBANGUN v1 (22 Des 2026); lihat `progres-halaman-kontainer.md` dan `pertanyaan-terbuka-kontainer.md`.** Prototipe: `docs/prototipe/kontainer-depo.html` (data fiktif). Disusun 21 Des 2026.

## 1. Ringkasan pemahaman
1. **Tujuan:** satu tempat untuk mencari, melihat, dan menindaklanjuti semua kontainer depo (di depo, keluar belum ditagih, sudah ditagih).
2. **Pengguna:** pegawai saja (Krani, Admin Depo, Kepala Depo, Owner). **Customer tidak** memakai halaman ini; customer punya halaman sendiri (nanti) dan hanya melihat kontainer miliknya.
3. **Isi halaman:** daftar dengan pencarian dan filter; klik baris membuka detail (Data, Foto, Dokumen, Riwayat); tombol aksi di detail.
4. **Aksi (keputusan pemilik: lengkap):** Terima kontainer, Keluarkan kontainer, Cetak bon muat, Buat berita acara kerusakan, Jadwalkan stripping/stuffing, Lengkapi data, Verifikasi beda data.
5. **Bentuk:** desktop = tabel + panel detail di kanan; HP = kartu satu kolom, detail layar penuh dengan bilah aksi di bawah, filter dalam lembar "Filter".
6. **Sumber data:** satu dokumen `containers` per kunjungan (lihat `docs/pemetaan-data-legacy-ke-firestore.md` §4.2).
7. **Status "ditagih" diisi Finance**, bukan di halaman ini (selaras alur Finance di `beranda-depo.md`, yang masih dibahas).
8. **Tidak termasuk:** layar krani di lapangan (penerimaan berfoto), absensi, invoice/tagihan, tarif, halaman customer, peta penumpukan (halaman sendiri), migrasi data lama.

## 2. Filter dan pencarian
| Jenis | Isi |
|---|---|
| Cari | nomor kontainer, nomor seal, DO, B/L, nomor polisi |
| Status (chip + jumlah) | Semua, Di depo, Keluar belum ditagih, Sudah ditagih (ikon + teks) |
| Pilihan | Customer, ukuran (20/40/45), tipe (DRY/HQ/RF/TNK/FLT), arah (impor/ekspor), isi/kosong (FCL/MTY), trucking |
| Kondisi khusus | Barang berbahaya, Rusak, Lebih dari 14 hari, Belum ditagih |
| Tanggal | pilih "masuk" atau "keluar", rentang Dari-Sampai |
Dari tabel `container` lama ditambahkan: arah (`ct_ei`), isi/kosong (`ct_type_2`), trucking (`ct_trucking`). **Dipertimbangkan, belum dimasukkan:** asal TPS/depo (hanya 5 nilai), importir (teks bebas), jenis barang, nomor aju, jenis stripping.

## 3. Tabel logika
| Jika | Maka |
|---|---|
| Peran Krani | Boleh melihat dan menjadwalkan stripping/stuffing; aksi lain nonaktif dengan keterangan "Hanya Admin Depo ke atas" |
| Peran Admin Depo ke atas | Boleh Terima, Keluarkan, Bon muat, Berita acara, Lengkapi data |
| Peran Kepala Depo ke atas | Boleh Verifikasi beda data (muncul hanya bila krani dan admin mengisi nilai berbeda) |
| Customer | Tidak punya akses halaman ini; aturan Firestore hanya mengembalikan dokumen dengan `customerId` miliknya |
| Terima kontainer | Wajib: nomor (4 huruf + 7 angka) dan seal. Nomor yang sudah **di depo** ditolak. Bon muat dibuat otomatis. Lainnya boleh kosong (dilengkapi admin) |
| Keluarkan kontainer | Hanya bila status "Di depo". Wajib nomor polisi keluar. Status menjadi "Keluar, belum ditagih" dan masuk kartu beranda; lama tinggal = selisih tanggal + 1 |
| Status "Sudah ditagih" | Hanya dapat diubah Finance; tombol tidak ada di halaman ini |
| Jadwalkan stripping/stuffing | Hanya untuk kontainer yang masih di depo; semua pegawai boleh (keputusan 21 Des 2026) |
| Lebih dari 14 hari | Kontainer "Di depo" dengan lama tinggal > 14 hari ditandai ⏱ |
| Daftar kosong | Pesan "Tidak ada kontainer yang cocok" + tombol Atur ulang |
| Foto | Standar 6 (4 sisi kontainer, truk depan dengan nopol, truk samping; keputusan 22 Des 2026), maks 10 per arah; kecil otomatis ≤ 1 MB (`docs/aturan-upload-berkas.md`); tidak pernah publik |
| Bon muat | Cetak A5 (karcis depo A5, 21 Des 2026) |

## 4. Bahasa dan tampilan
ID/EN penuh (kamus), tema terang/gelap lewat variabel, status selalu ikon + teks, HP dan desktop diperiksa.

## 5. Keputusan pemilik atas pertanyaan terbuka (21 Des 2026)
| # | Pertanyaan | Keputusan |
|---|---|---|
| 1 | Pagination | **50 per halaman**, cari dan filter dijalankan di server (prototipe menampilkan 5 per halaman sebagai contoh) |
| 2 | Krani menerima kontainer di halaman ini | **Tidak.** Krani memakai layar penerimaannya; di sini hanya lihat dan jadwal stripping/stuffing |
| 3 | Ekspor Excel/CSV | **Ya, Admin Depo ke atas**, mengikuti filter yang aktif; krani tidak punya tombolnya |
| 4 | Batal kontainer salah input | Status **"Dibatalkan"** oleh **Kepala Depo ke atas**, hanya untuk kontainer yang masih di depo, alasan wajib, tercatat di riwayat; tidak ada hapus dari klien |

Tabel logika tambahan: Krani melihat keterangan "Menerima kontainer lewat layar penerimaan krani" sebagai ganti tombol Terima. Chip status ke-5: Dibatalkan (ikon + teks). Kontainer dibatalkan tidak dihitung di kartu beranda.

## 6. Status
Disepakati dan dibangun v1 (22 Des 2026). Keputusan lanjutan: `jawaban-pemilik-kontainer.md`.

## 7. Perluasan lingkup (permintaan pemilik, 21 Des 2026; DRAF, menunggu komentar pada desain v2)
Halaman ini menggabungkan **Container In dan Container Out** sistem lama. Fungsi utama: **mencatat kontainer masuk dan keluar**, **dokumentasi** (foto dan dokumen), **laporan dan unduhan**. Prototipe desain: `docs/prototipe/kontainer-depo-usulan-desain-v2.html` (3 desain).

| Sistem lama (diperiksa di repo privat legacy, tanpa menyalin data) | Di halaman gabungan |
|---|---|
| Container In: tambah, ubah, cetak bon muat, unggah foto, unggah dokumen, hapus | Catat masuk, Lengkapi data, Bon muat, foto, dokumen; hapus diganti Ajuan hapus / Dibatalkan |
| Container Out: keluarkan, Batal muat (alasan), foto keluar, unduh foto | Catat keluar (satu atau banyak), Batal keluar (alasan wajib), foto keluar, unduh foto |
| Rekap Data: filter tipe, depo, customer, masuk/keluar, tanggal; unduh Excel | Pusat laporan: filter tadi + jenis barang, ukuran, arah, kondisi; Excel, PDF, paket ZIP |
| Berita Acara kerusakan | Buat berita acara; ikut paket unduhan |
| Arah I / E; sistem lama juga mengenal Domestik | Arah: Impor, Ekspor, Domestik (Excel: I, E, K, D) |

**Aturan baru yang diusulkan (belum disepakati):**
| Jika | Maka |
|---|---|
| Krani belum memotret | Admin Depo boleh mengunggah foto; pemotret dicatat (krani / admin) |
| Foto | Kamera atau galeri, standar 6, maks 10 per arah, ≤ 1 MB, tidak pernah publik; indikator kelengkapan (mis. 4/6) di daftar |
| Dokumen | Beberapa berkas sekaligus (PDF, JPG, PNG), satu fungsi unggah bersama |
| Unduh | Per berkas, per kontainer, atau paket ZIP (data + foto + dokumen + BA) untuk semua kontainer hasil filter atau yang dipilih; Excel dan PDF mengikuti filter |
| Kirim ke customer | Tautan pendek bertoken dan kedaluwarsa dari satu fungsi bersama; customer hanya melihat kontainernya; tanpa angka biaya |
| Laporan harian customer | Dari laporan tersimpan; jadwal dan penerima diatur di halaman Notifikasi (nanti) |
| Keluar banyak sekaligus | Boleh; satu bon muat memuat paling banyak 2 kontainer (seperti sistem lama) |
| Peran | Catat masuk/keluar dan unduh: Admin Depo ke atas; krani tidak punya (tetap memakai layar penerimaannya) |

**Ide tambahan:** pindai nomor kontainer lewat kamera, tampilan filter tersimpan, antrean "foto belum lengkap", ringkasan ukuran unduhan sebelum ZIP dibuat.
**Perlu diputuskan:** desain pilihan (A, B, atau C); peran yang boleh mengirim ke customer; batas ukuran paket ZIP (pembuatan di server, fungsi Cloud); masa berlaku tautan (usul 7 hari); apakah PDF laporan operasional (tanpa kop) atau formal (kop penuh).

## 8. Keputusan desain (21 Des 2026)
Pemilik memilih **desain C (buku besar + keranjang unduhan)**. Prototipe `kontainer-depo.html` diganti menjadi prototipe yang bisa diklik berdasarkan desain C: tampilan tersimpan di kiri, tabel dengan kotak centang dan kolom Berkas, keranjang unduhan, dok ringkasan baris, laci detail (Data, Foto, Dokumen, Riwayat), Catat masuk dan Catat keluar (unggah foto dan dokumen, pemotret dicatat), Batal keluar, pusat laporan (Excel, PDF, ZIP, kirim ke customer, laporan harian). Desain A dan B tidak dipakai. Menunggu revisi pemilik lewat komentar.

## 9. Revisi atas komentar (21 Des 2026)
- **Header dan menu mengikuti beranda:** menu samping (Beranda, Kontainer, Dokumen, Ajuan hapus, Jadwal, Akun, Tarif dan TOP menurut peran; menu "Keluar" lama sudah menyatu di Kontainer), depo dan jam/shift, hitungan kritis/peringatan, pencarian global, ID/EN, terang/gelap, dan menu akun (bahasa, tema, pengaturan, keluar). HP: header ringkas + dok bawah (Beranda, Cari, Kontainer, Lainnya).
- **Tata letak filter:** dinilai berantakan; 3 usulan gambar di `kontainer-depo-usulan-filter.html`. Menunggu pilihan pemilik sebelum diterapkan ke prototipe.
- **Filter: dipilih desain A** (tombol Filter + panel berkelompok Siapa dan apa / Kontainer / Waktu / Kondisi; filter aktif tampil sebagai label yang bisa dihapus; HP: panel layar penuh). Diterapkan di daftar dan Pusat laporan (21 Des 2026).
- **Header:** menu akun selalu di pojok kanan atas satu baris seperti beranda; tombol ID/EN dan terang/gelap cepat disembunyikan di layar sempit (tetap ada di menu akun).
- **Pencarian:** kotak cari di header dihapus; pencarian ada di bilah daftar bersama tombol Filter (21 Des 2026).
- **Judul halaman:** "Pusat pencarian data kontainer" (21 Des 2026).
- **Header:** jam dan shift (mis. 10:55 · Shift 1) selalu tampil di desktop, seperti beranda; tanpa rentang jam (21 Des 2026).
- **Header:** hitungan kritis/peringatan dihapus; diganti tombol ikon tema terang/gelap (☀/🌙) di samping menu akun (21 Des 2026).
- **Ikon menu:** ikon Kontainer diganti gambar kontainer pelayaran (sisi bergelombang, pintu berpalang, sudut baja); ikon menu lain disamakan menjadi ikon garis agar serasi (21 Des 2026).
- Tabel daftar: desain G dipilih (21 Des 2026): kotak pilih semua di judul, kolom Hari berupa batang (hijau, kuning, merah di atas 14 hari), kolom Foto dan Dok terpisah (foto kurang dari 6 berwarna kuning), kolom Aksi per baris (Keluar untuk kontainer di depo bagi Admin Depo ke atas, Detail). HP: baris dua susun dengan menu ⋯ ke detail.
- Filter: desain D dipilih (21 Des 2026): dialog dua kolom, kategori di kiri (Siapa dan apa, Kontainer, Waktu, Kondisi) dengan lencana jumlah aktif, isian di kanan; HP: daftar kategori, ketuk masuk, lalu kembali. Kondisi berupa satu kolom pilihan. Komponen sama dipakai di Pusat laporan.
- Laporan Krani (21 Des 2026): data dari layar Krani (kekurangan foto/dokumen/seal dan laporan kondisi fisik rusak) tampil di daftar ini. Kontainer bertanda 🚩 + garis kuning (kurang data) atau merah (rusak), ada tampilan "Laporan Krani", dan kotak laporan di detail dengan tombol "Tandai sudah ditindak" (Admin Depo ke atas; tercatat di riwayat). Urutan daftar: tanggal masuk terbaru di atas. Di aplikasi sebenarnya laporan dikirim dari layar Krani ke dokumen kontainer; di prototipe memakai data tiruan.

## Penghapusan kontainer (usulan, komentar prototipe)
- **Kepala Depo ke atas**: "Hapus kontainer" (alasan wajib, tercatat di log audit). **Admin Depo**: hanya "Ajukan hapus" (alasan wajib) lalu menunggu Kepala Depo menyetujui atau menolak. **Krani**: tidak ada akses.
- Kontainer berstatus Ditagih tidak bisa dihapus. Ajuan tampil sebagai tag 🗑 dan filter "Ajuan hapus".
- Mengubah keputusan lama "tanpa hapus di klien": versi nyata wajib soft delete + log audit; Firestore Rules membatasi ke peran Kepala Depo ke atas.

## Pusat laporan dan pemberitahuan (desain L dipilih pemilik)
- Fungsi: pengaturan jadwal kirim email laporan per customer dan riwayat kiriman. Bukan lagi halaman unduhan.
- Per customer: frekuensi (harian, mingguan, bulanan, tiap kontainer keluar), jam, isi data, lampiran (Excel/PDF/ZIP berisi foto dan dokumen), penerima (maks 5), masa berlaku tautan (maks 7 hari). Selalu hanya **data baru sejak kiriman terakhir**.
- Customer utamanya mengunduh dan menyaring lewat tautan bertoken; hanya data miliknya. Email otomatis lewat layanan pihak ketiga (mis. Resend) dengan tanda tangan. Pembuatan akun customer di sesi lain.
- Layout: 4 kartu angka, tabel semua customer (saklar, jadwal, isi, penerima, terakhir, berikut, status, Atur/Riwayat), "Setel beberapa sekaligus", daftar kiriman terakhir.
- **Tambahan (komentar pemilik):** kelompok customer dengan pengaturan laporan sendiri (berlaku untuk anggota; pengaturan customer menimpa kelompok); beberapa jam kirim per hari (maks 6); hari kirim: setiap hari, hari tertentu, atau rentang tanggal; syarat kirim: selalu, hanya bila ada kontainer masuk, keluar, atau masuk/keluar.

## Rencana masuk dan karcis bongkar 3 rangkap (keputusan pemilik, 21 Des 2026)
- **Catat masuk banyak kontainer sekaligus** (desain P): data bersama diisi sekali; per kontainer: nomor, ukuran, tipe, isi, arah, barang berbahaya, seal. Satu B/L = satu partai (urut masuk, tampil "n/N").
- **Rencana masuk:** admin boleh menginput sebelum kontainer tiba (status `plan`, tampil "⏳ Rencana masuk", tidak dihitung stok dan lama inap, jam masuk kosong). Krani mencari nomor kontainer/B/L yang sudah tercatat, lalu **Konfirmasi tiba**: cukup unggah foto, dokumen, dan temuan pemeriksaan fisik; status menjadi Di depo dan jam masuk terisi otomatis.
- **Karcis bongkar:** standar 3 rangkap per kontainer (ISL arsip, driver, alat/operator); partai 10 = 30 lembar. Admin menyesuaikan rangkap saat mencetak (menggantikan keputusan 2 rangkap). Admin memilih sendiri: cetak sebelum tiba atau setelah tiba dan diperiksa Krani. Cetak massal bisa menyertakan semua kontainer satu B/L.
- **Belum dibangun (hanya prototipe):** PDF karcis A5 sebenarnya, aturan Firestore untuk status `plan`, hak akses Krani hanya pada foto, dokumen, dan temuan.

## Menu akun: halaman yang perlu dikembangkan (catatan pemilik, 21 Des 2026)
Di prototipe, pilihan menu akun baru menampilkan pesan "belum dibuat". Dicatat sebagai pekerjaan berikutnya (butuh kesepakatan tampilan dulu sebelum dibangun):
- **Profil saya** (nama, peran, nomor HP, foto).
- **Ganti kata sandi** (lewat Firebase Authentication).
- **Pengaturan notifikasi** (jadwal dan penerima laporan; terkait Pusat laporan).
- **Pengaturan akun** (bahasa ID/EN dan tema per akun).
- **Bantuan**.

## Hapus massal (keputusan pemilik, 26 Des 2026)
Menggantikan "Kepala Depo ke atas memutus ajuan hapus" (`jawaban-pemilik-kontainer.md` #5). Belum dibangun; prototipe: `docs/prototipe/portal-customer.html` bagian 3. Hanya layar pegawai, tidak pernah di portal customer.
- Kepala Depo: hanya **mengajukan** hapus.
- **Admin Pusat atau Owner (cukup salah satu)**: menyetujui ajuan atau menghapus langsung.
- Tetap berlaku dari bagian "Penghapusan kontainer": soft delete + log audit; kontainer berstatus Ditagih tidak bisa dihapus.
- Belum diputuskan: ajuan hapus per kontainer oleh Admin Depo tetap ada atau tidak; berapa lama data terhapus bisa dipulihkan.
