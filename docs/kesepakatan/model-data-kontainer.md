# Model data dan fungsi server: halaman Kontainer

Status: **dibangun 22 Des 2026** atas "Sepakat, bangun" pemilik. Acuan bersama klien (`public/js/kontainer*.js`) dan server (`functions/`, `firestore.rules`, `storage.rules`). Data contoh di repo selalu fiktif.

## 1. Prinsip
- **Semua perubahan penting lewat Cloud Function (callable)**: status, riwayat, tautan customer (`viewerIds`), hitungan foto/dokumen, hapus. Klien hanya **membaca** `containers` dan mengunggah berkas ke Storage. Stempel (`oleh`, `waktu`) selalu diisi server.
- Tanggal bisnis memakai zona **Asia/Jakarta** (`tglMasuk` / `tglKeluar` teks `YYYY-MM-DD`; jam `HH:mm`). Waktu pasti disimpan juga sebagai `Timestamp`.
- Lama tinggal = selisih tanggal + 1 (hari masuk dihitung 1), dihitung di klien dan di fungsi laporan; tidak disimpan sebagai sumber kebenaran.
- Peran: `krani`(1) < `admin`(2) < `head`(3) < `admin_pusat`/`owner`(4). Customer (`customer`) tidak memakai halaman ini.

## 2. Dokumen `containers/{id}` (id = id otomatis)
| Field | Tipe | Catatan |
|---|---|---|
| `nomor` | string | `ABCD1234567` tanpa spasi, huruf besar. Tampil `ABCD 123456 7`. Wajib: 4 huruf + 7 angka |
| `ukuran` | number | 20, 40, 45 |
| `tipe` | string | `DRY` `HQ` `RF` `TNK` `FLT` (tipe lain boleh diketik, maks 12 karakter) |
| `isi` | string | `FCL` / `MTY` |
| `arah` | string | `imp` / `exp` / `dom` |
| `dg` | boolean | barang berbahaya |
| `status` | string | `plan` (rencana masuk), `in`, `out`, `inv` (ditagih, hanya Finance/server), `batal` |
| `customerId` | string | id dokumen `customers/{id}` (forwarder atau customer) |
| `consignee` | string | consignee/shipper sesuai B/L (wajib saat catat masuk, maks 120) |
| `cnSama` | boolean | consignee sama dengan customer |
| `seal`, `doNo`, `bl`, `aju`, `tps`, `barang`, `lokasi`, `catatan` | string | opsional; `seal` wajib saat catat masuk |
| `trucking` | string | nama vendor (teks); `srepo` boolean = Shipment repo (trucking ISL, dapat ditagihkan) |
| `nopolMasuk`, `nopolKeluar`, `sopir` | string | `sopir` tidak ikut ke tautan customer |
| `hp`, `hp2` | string | **Tidak ada di dokumen ini** (Krani bisa membaca dokumen): disimpan di `containers/{id}/pribadi/kontak` = `{ hp, hp2, diubahAt }`, baca Admin Depo ke atas. Masukan fungsi tetap `hp`/`hp2` |
| `kc` | number | 0-3, jumlah rangkap karcis bongkar yang sudah dicetak (lewat `kontainerUbah`; riwayat `kc` bila hanya ini yang berubah) |
| `tujuan`, `petugas` | string | diisi saat keluar (maks 120 / 80); dikosongkan saat batal keluar |
| `tglMasuk`, `jamMasuk`, `tglKeluar`, `jamKeluar` | string | lihat §1 |
| `masukAt`, `keluarAt`, `dibuatAt`, `diubahAt` | Timestamp | server |
| `dmg` | boolean | ada kerusakan (dari laporan Krani/berita acara) |
| `beda` | map/null | `{ catatan, at }` bila krani dan admin mengisi nilai berbeda; `null` bila beres |
| `nFotoMasuk`, `nFotoKeluar`, `nDokumen` | number | hitungan, diisi fungsi lampiran |
| `nKomentarBuka` | number | komentar customer yang belum selesai: +1 oleh `tautanKomentar`, -1 oleh `komentarSelesai` (hanya bila tadinya belum selesai) |
| `lapKrani` | map/null | `{ kurang: ['foto','dok','seal'], rusak: bool, catatan, at, oleh, buka: bool }` |
| `ajuanHapus` | map/null | `{ oleh, alasan, at, status: 'menunggu' }` |
| `dihapus` | map/null | `{ oleh, alasan, at }` (soft delete; tidak tampil di daftar) |
| `bonMuat` | map/null | `{ nomor, at }` untuk karcis keluar |
| `viewerIds` | string[] | `[customerId]`; hanya server |
| `ctRusakJenis` | string[] | kode kerusakan (opsional) |
| `lapangan` | string | `HLC`/`Pasoso`/`Karem`, diisi Krani saat penerimaan |
| `periksa` | map/null | data fisik yang dicatat Krani `{ at, oleh, olehNama, nomor, seal, lapangan, nopolMasuk, sopir, lokasi }` |
| `ir` | map/null | `{ nomor: 'IR-yymm-0001', at, oleh, olehNama }`; terbit sekali saat dikunci |
| `temuan` | array | `{ kode, sisi, ket, foto: [id foto] }` maks 10 |
| `perluDilengkapi` | bool | catatan baru dari Krani: belum ada customer/ukuran/isi/arah; tidak bisa dikeluarkan |

Subkoleksi:
- `riwayat/{id}`: `{ jenis, teks (kunci kamus), data, oleh, waktu }`; jenis: `masuk, rencana, tiba, bonmuat, ba, keluar, batalkeluar, batalkan, ubah, verifikasi, foto, dokumen, ajuhapus, hapus, tolakhapus, lapkrani, lapselesai, komentar, komentarselesai, kc, kegiatan` (dua terakhir tambahan 22 Des 2026), `periksa, periksakunci` (27 Des 2026). Tiap baris juga memuat `olehNama` (nama pegawai, disalin server supaya klien tidak perlu membaca `users`). Dibaca Krani ke atas (customer tidak), ditulis server.
- `photos/{id}`: `{ path, arah:'masuk'|'keluar', sisi:'depan|belakang|kiri|kanan|atas|bawah|tambahan', nama, ukuran, sha256, diambilPada, oleh, peran (krani|admin), waktu, dibatalkan? }`. Maks 10 per arah; foto temuan Krani (`temuan: true`) dihitung terpisah di `nFotoTemuan`; Admin maks 4 foto masuk sebelum IR.
- `docs/{id}`: `{ path, judul, nama, tipe, ukuran, oleh, waktu }`. Berkas PDF/JPG/PNG maks 4 MB. Judul maks 80.
- `pribadi/kontak`: `{ hp, hp2, diubahAt }`; baca Admin Depo ke atas, tulis fungsi. Nomor HP tidak pernah masuk `riwayat`.
- `komentar/{id}`: `{ nama, kontak, teks, waktu, selesai, selesaiOleh }` dari customer lewat tautan; hanya server menulis.

## 3. Koleksi lain
- `customers/{id}`: sudah ada (master). Tambahan field `nama` (string), `jenis` (`forwarder|importir`).
- `kegiatan/{id}` (stripping/stuffing): `{ containerId, nomor, jenis:'strip'|'stuff', cara:'c2t'|'c2c'|'sc'|'st'|'behandle'|'rework', tanggal, status:'queue'|'run'|'done', catatan, dibuatOleh, waktu }`. Dibaca staf; dibuat staf lewat fungsi; status diubah staf.
- `beritaAcara/{id}`: `{ containerId, nomor, jenis (kode kerusakan), ket, status:'draft'|'sign'|'done', dibuatOleh, waktu }`. Admin ke atas.
- `tautan/{sha256(token)}`: `{ customerId, ids (opsional), kedaluwarsa, dibuatOleh, dicabut, hapusPada }`. Tidak dapat dibaca klien.
- `laporanJadwal/{id}`: pengaturan Pusat laporan (customer atau kelompok, frekuensi, jam, isi, lampiran, penerima maks 5, masa tautan ≤ 7 hari). Admin ke atas baca/tulis lewat fungsi; **pengiriman email belum aktif** (butuh akun layanan email, lihat daftar pertanyaan).
- `tampilanTersimpan/{uid}/item/{id}`: filter tersimpan per akun; pemilik akun saja.

## 4. Fungsi callable (region `asia-southeast2`, semua cek `request.auth`, akun aktif, peran, batas laju)
| Fungsi | Peran minimal | Isi |
|---|---|---|
| `kontainerCatatMasuk` | admin | `{ bersama, items[] }` banyak kontainer sekaligus (maks 30); `bersama.status` `in` (bawaan) atau `plan`; `bersama.customerId` atau `customerNama` (nama dicocokkan tanpa beda huruf besar/kecil, bila belum ada dibuat `customers` `{nama, jenis:'forwarder'}`); `bersama.nopol` = `nopolMasuk`; seal wajib bila `in`; tolak nomor yang sudah `in`/`plan` (`already-exists`); tulis `riwayat`; isi `viewerIds`; kembalikan `{ ok, ids }` berurutan sama dengan `items` |
| `kontainerKonfirmasiTiba` | krani | `{ id, temuan? }` `plan`→`in`, jam masuk dari server; `temuan` (maks 300) ditambahkan ke `catatan` dengan pemisah " \| " |
| `kontainerPeriksaSimpan` | krani | `{ id?, nomor, seal, lapangan, nopol?, sopir?, hp?, lokasi? }` pakai catatan `plan`/`in` yang ada atau buat baru (`plan`, `perluDilengkapi`); beda dengan Admin ke `beda`; telepon ke `pribadi/kontak` |
| `kontainerPeriksaKunci` | krani | `{ id, temuan? }` wajib foto masuk 6 sisi (4 sisi + truk depan + truk samping) dan foto tiap temuan; terbit IR; `plan`→`in` |
| `kontainerKeluar` | admin | `{ ids[], nopolKeluar, sopir?, tujuan?, petugas?, tglKeluar?, jamKeluar? }` hanya `in`; `out`; buat `bonMuat.nomor` `BM-yymm-nnnn` (satu bon maks 2 kontainer, `ids` dipasangkan berurutan); kembalikan `{ ok, bon:[{ nomor, ids[] }] }` |
| `kontainerBatalKeluar` | admin | `{ id, alasan }` `out`→`in`, bukan `inv` |
| `kontainerBatalkan` | head | `{ id, alasan(>=5) }` hanya `in`/`plan` → `batal` |
| `kontainerUbah` | admin | `{ id, patch }` daftar putih field data (bukan status/viewerIds/hitungan; `nomor` boleh dikoreksi, duplikat ditolak; `customerId` memperbarui `viewerIds`; `beda:{catatan}` mengisi perbedaan data); tidak untuk `inv`/`batal`; catat riwayat; hasil `{ ok, berubah }` |
| `kontainerVerifikasiBeda` | head | `{ id, catatan }` `beda`→`null` |
| `kontainerLampiran` | krani ke atas | `{ id, jenis:'foto'|'dokumen', arah, sisi, path, judul, nama, sha256, diambilPada }` cek path = `containers/{id}/…`, berkas ada di Storage, ukuran dan tipe sah, hitungan ≤ batas; perbarui hitungan; riwayat |
| `kontainerLaporanKrani` | krani | `{ id, kurang[], rusak, catatan }` |
| `kontainerTandaiLaporan` | admin | `{ id }` tutup laporan |
| `kontainerAjuHapus` | admin | `{ id, alasan(>=10) }` bukan `inv`, tanpa ajuan terbuka |
| `kontainerHapus` | head | `{ id, alasan(>=10) }` langsung soft delete (`viewerIds` dikosongkan); `kontainerPutusHapus` `{ id, setuju, catatan }` untuk ajuan (head; tolak wajib catatan >= 5) |
| `kegiatanBuat` / `kegiatanUbah` | krani | `{ containerId, jenis, cara?, tanggal, catatan? }` / `{ id (kegiatan), status?, tanggal?, cara?, catatan? }`; kontainer harus `in`; status hanya maju |
| `beritaAcaraBuat` | admin | `{ containerId, jenis (kode, maks 8), ket (maks 300) }` draf berita acara; menandai `dmg` |
| `tautanBuat` | admin | `{ customerId, ids?, hari (1–7) }` → `{ ok, token, id (hash), kedaluwarsa (ms) }` (token 43 karakter acak); simpan hanya hash |
| `tautanCabut` | admin | `{ token }` atau `{ id }` (hash dari `tautanBuat`); tautan jadi `not-found` |
| `tautanBaca` (tanpa login) | publik | `{ token, id? }` (`id` kontainer menambah `rincian`: foto, dokumen, komentar tanpa kontak) → daftar kontainer milik customer (tanpa `hp`, `sopir`, `lapKrani`, tanpa biaya) + nama customer; batas laju per alamat; token kedaluwarsa/dicabut = `not-found` |
| `tautanKomentar` (tanpa login) | publik | `{ token, id, nama, kontak, teks }` batas laju ketat, validasi panjang |
| `tautanFoto` (tanpa login) | publik | `{ token, id, path }` → tautan unduh bertanda tangan 5 menit untuk foto/dokumen kontainer milik customer tautan itu |
| `komentarSelesai` | admin | `{ id (kontainer), komentarId }` |
| `jadwalLaporanSimpan` / `jadwalLaporanHapus` | admin | pengaturan Pusat laporan |

## 5. Aturan akses ringkas
- `containers`: baca staf; customer bila `entitasId in viewerIds` (dan akun aktif). **Tulis dari klien ditutup** (hanya fungsi). Subkoleksi `riwayat`: Krani ke atas; `photos`/`docs`: baca staf atau customer pemilik; tulis fungsi.
- Storage: `containers/{id}/photos/{file}` JPEG/WebP < 1 MB, `containers/{id}/docs/{file}` PDF/JPEG/PNG ≤ 4 MB; create oleh staf aktif, tanpa timpa, tanpa hapus; baca staf atau customer pemilik. Foto/dokumen tidak pernah publik.
- Uji aturan wajib: akun menunggu/nonaktif, krani tidak boleh mengubah status, customer lain tidak bisa membaca, klien tidak bisa menulis `viewerIds`/`status`.

## 6. Catatan pembangunan server (22 Des 2026)
- Semua fungsi `kontainer*` mengembalikan `{ ok: true, ... }`; galat memakai kode HttpsError standar. Fungsi publik menjawab `not-found` generik untuk token salah, kedaluwarsa, dicabut, atau kontainer bukan milik tautan.
- Foto: sisi sah = `depan, belakang, kiri, kanan, atas, bawah, trukDepan, trukSamping, tambahan` (gabungan daftar di atas dan `docs/aturan-upload-berkas.md`). Hash `sha256` dihitung ulang server dari berkas di Storage.
- `viewerIds` dikosongkan saat kontainer dibatalkan atau dihapus (customer tidak melihat lagi).
- Peran pemutus ajuan hapus: Kepala Depo ke atas (keputusan pemilik terbaru); koleksi lama `ajuanHapus` tinggal untuk objek selain kontainer.
- Aturan Firestore tidak dapat menyembunyikan field: bila customer membaca dokumen `containers` langsung, `sopir`, `lapKrani`, `catatan` ikut terbaca. Jalur resmi customer = tautan (`tautanBaca`) yang menyaring kolom. Dicatat di `docs/keamanan/temuan-terbuka.md`.
