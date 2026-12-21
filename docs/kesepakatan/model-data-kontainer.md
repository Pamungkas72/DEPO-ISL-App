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
| `nopolMasuk`, `nopolKeluar`, `sopir`, `hp` | string | `hp` data pribadi: tidak ikut ke tautan customer |
| `tglMasuk`, `jamMasuk`, `tglKeluar`, `jamKeluar` | string | lihat §1 |
| `masukAt`, `keluarAt`, `dibuatAt`, `diubahAt` | Timestamp | server |
| `dmg` | boolean | ada kerusakan (dari laporan Krani/berita acara) |
| `beda` | map/null | `{ catatan, at }` bila krani dan admin mengisi nilai berbeda; `null` bila beres |
| `nFotoMasuk`, `nFotoKeluar`, `nDokumen` | number | hitungan, diisi fungsi lampiran |
| `lapKrani` | map/null | `{ kurang: ['foto','dok','seal'], rusak: bool, catatan, at, oleh, buka: bool }` |
| `ajuanHapus` | map/null | `{ oleh, alasan, at, status: 'menunggu' }` |
| `dihapus` | map/null | `{ oleh, alasan, at }` (soft delete; tidak tampil di daftar) |
| `bonMuat` | map/null | `{ nomor, at }` untuk karcis keluar |
| `viewerIds` | string[] | `[customerId]`; hanya server |
| `ctRusakJenis` | string[] | kode kerusakan (opsional) |

Subkoleksi:
- `riwayat/{id}`: `{ jenis, teks (kunci kamus), data, oleh, waktu }`; jenis: `masuk, rencana, tiba, bonmuat, ba, keluar, batalkeluar, batalkan, ubah, verifikasi, foto, dokumen, ajuhapus, hapus, tolakhapus, lapkrani, lapselesai, komentar, komentarselesai`. Dibaca Krani ke atas (customer tidak), ditulis server.
- `photos/{id}`: `{ path, arah:'masuk'|'keluar', sisi:'depan|belakang|kiri|kanan|atas|bawah|tambahan', nama, ukuran, sha256, diambilPada, oleh, peran (krani|admin), waktu, dibatalkan? }`. Maks 10 per arah.
- `docs/{id}`: `{ path, judul, nama, tipe, ukuran, oleh, waktu }`. Berkas PDF/JPG/PNG maks 4 MB. Judul maks 80.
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
| `kontainerCatatMasuk` | admin | `{ bersama, items[] }` banyak kontainer sekaligus (maks 30); status `in` atau `plan`; tolak nomor yang sudah `in`/`plan`; tulis `riwayat`; isi `viewerIds`; kembalikan `ids` |
| `kontainerKonfirmasiTiba` | krani | `{ id }` `plan`→`in`, jam masuk dari server |
| `kontainerKeluar` | admin | `{ ids[], nopolKeluar, sopir?, tglKeluar?, jamKeluar? }` hanya `in`; `out`; buat `bonMuat.nomor` (satu bon maks 2 kontainer); kembalikan nomor bon |
| `kontainerBatalKeluar` | admin | `{ id, alasan }` `out`→`in`, bukan `inv` |
| `kontainerBatalkan` | head | `{ id, alasan(>=5) }` hanya `in`/`plan` → `batal` |
| `kontainerUbah` | admin | `{ id, patch }` daftar putih field data (bukan status/viewerIds/hitungan); catat riwayat |
| `kontainerVerifikasiBeda` | head | `{ id, catatan }` `beda`→`null` |
| `kontainerLampiran` | krani (foto/dokumen), admin | `{ id, jenis:'foto'|'dokumen', arah, sisi, path, judul, nama, sha256, diambilPada }` cek path = `containers/{id}/…`, berkas ada di Storage, ukuran dan tipe sah, hitungan ≤ batas; perbarui hitungan; riwayat |
| `kontainerLaporanKrani` | krani | `{ id, kurang[], rusak, catatan }` |
| `kontainerTandaiLaporan` | admin | `{ id }` tutup laporan |
| `kontainerAjuHapus` | admin | `{ id, alasan(>=10) }` bukan `inv`, tanpa ajuan terbuka |
| `kontainerHapus` | head | `{ id, alasan(>=10) }` langsung soft delete; `kontainerPutusHapus` `{ id, setuju, catatan }` untuk ajuan (head) |
| `kegiatanBuat` / `kegiatanUbah` | krani | jadwal stripping/stuffing (kontainer harus `in`) |
| `beritaAcaraBuat` | admin | draf berita acara; menandai `dmg` |
| `tautanBuat` | admin | `{ customerId, ids?, hari (1–7) }` → `{ token }` (43 karakter acak); simpan hanya hash |
| `tautanBaca` (tanpa login) | publik | `{ token }` → daftar kontainer milik customer (tanpa `hp`, `sopir`, `lapKrani`, tanpa biaya) + nama customer; batas laju per alamat; token kedaluwarsa/dicabut = `not-found` |
| `tautanKomentar` (tanpa login) | publik | `{ token, id, nama, kontak, teks }` batas laju ketat, validasi panjang |
| `tautanFoto` (tanpa login) | publik | `{ token, id, path }` → tautan unduh bertanda tangan 5 menit untuk foto/dokumen kontainer milik customer tautan itu |
| `komentarSelesai` | admin | `{ id }` |
| `jadwalLaporanSimpan` / `jadwalLaporanHapus` | admin | pengaturan Pusat laporan |

## 5. Aturan akses ringkas
- `containers`: baca staf; customer bila `entitasId in viewerIds` (dan akun aktif). **Tulis dari klien ditutup** (hanya fungsi). Subkoleksi `riwayat`: Krani ke atas; `photos`/`docs`: baca staf atau customer pemilik; tulis fungsi.
- Storage: `containers/{id}/photos/{file}` JPEG/WebP < 1 MB, `containers/{id}/docs/{file}` PDF/JPEG/PNG ≤ 4 MB; create oleh staf aktif, tanpa timpa, tanpa hapus; baca staf atau customer pemilik. Foto/dokumen tidak pernah publik.
- Uji aturan wajib: akun menunggu/nonaktif, krani tidak boleh mengubah status, customer lain tidak bisa membaca, klien tidak bisa menulis `viewerIds`/`status`.
