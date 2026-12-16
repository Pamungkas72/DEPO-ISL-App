# Pemetaan Data DEPO ISL: Sistem Lama → Firestore

Dokumen ini memetakan sistem lama (Laravel + API Python FastAPI + MariaDB) ke Firestore dan Firebase Storage.

> **Dokumen ini publik.** Isinya hanya struktur, nama tabel/kolom, dan angka agregat. Tidak ada data customer, password, isi `.env` / `config.json`, atau contoh baris asli. Jangan menambahkan hal-hal itu saat memperbarui dokumen ini.

## 1. Sumber yang dianalisis

Repo privat `DEPO-ISL-Legacy`:

| Berkas | Isi | Dipakai? |
|---|---|---|
| `islogist_isl.sql` | Dump database **produksi** (MariaDB 10.6, dumped 15 Des 2026) | **Ya, sumber utama** |
| `islogist_db_testing.sql` | Dump database testing. Skema identik dengan produksi, datanya salinan lama (container 2021-08 s.d. 2023-01) yang sebagian besar sudah ada di produksi | Hanya rujukan, **jangan dimigrasi** |
| `information_schema.sql` | Dump skema sistem MariaDB (79 tabel `information_schema`, tanpa `INSERT`) | Tidak relevan |
| `api-kode.zip` | API Python (FastAPI + SQLAlchemy). Folder `service/` adalah versi terbaru; folder `src/` di root adalah salinan lebih lama yang berbeda di beberapa controller | Ya, untuk logika dan relasi |
| `public-html.zip` | Aplikasi web Laravel (controller, routes, view) yang memanggil API di atas | Ya, untuk alur upload foto/dokumen |

Folder `images/` dan `docs/` berisi file foto/dokumen asli. **Keduanya tidak ada di repo legacy**. Keduanya hanya ada di server lama, jadi harus diambil terpisah (lihat §5).

## 2. Ringkasan sistem lama

- Basis data `islogist_isl`: 15 tabel, **tanpa foreign key**. Semua relasi bersifat implisit lewat nilai kolom, sebagian lewat teks bebas (nama), bukan ID.
- Engine campuran (InnoDB, `barang` MyISAM). Charset campuran (`latin1` untuk tabel lama, `utf8mb4` untuk tabel baru).
- Tidak ada kolom `created_at`/`updated_at` di kebanyakan tabel. Hanya sebagian punya `*_last_update`.
- Tabel `transaksi` ada di skema tetapi **kosong** dan tidak dipakai kode.
- Alur utama: **Container masuk** (`get_in`) → **Bon Muat** dibuat saat keluar (`get_out`) → foto keluar & Berita Acara kerusakan → **Invoice** dihitung dari tarif (`invoiced`).

### Volume data produksi

| Tabel | Baris |
|---|---:|
| `container` | 31.228 |
| `bonmuat` | 29.785 |
| `containerout_images` | 5.777 |
| `beritaacara` | 2.769 |
| `deskripsibarang` | 722 |
| `client` | 405 |
| `barang` | 293 |
| `harga` | 221 |
| `invoice_item` | 88 |
| `customer_biaya` | 78 |
| `administrator` | 29 |
| `invoice` | 24 |
| `trucking` | 11 |
| `depo` | 5 |
| `transaksi` | 0 |

## 3. Daftar tabel lama: kolom dan relasi

Tipe ditulis seperti di MariaDB. `PK` = primary key. "→" menandai relasi implisit.

### 3.1 `container` (pusat data, satu baris = satu kunjungan kontainer ke depo)

PK `ct_id` (auto-increment). Tidak ada index lain.

| Kolom | Tipe | Catatan |
|---|---|---|
| `ct_id` | int | PK |
| `tr_id` | varchar(70) | ID transaksi. Tabel `transaksi` kosong, praktis tidak berguna |
| `ct_no` | varchar(50) | **Nomor kontainer** (4 huruf + 7 angka). Tidak unik: kontainer yang sama bisa datang berkali-kali |
| `ct_do` | varchar(20) | Nomor delivery order |
| `c_client` | varchar(20) | **Kode customer pemilik kontainer** (dikonfirmasi pemilik, 15 Des 2026). Di data, 1:1 dengan `customer_nama` (89 pasangan). **Bukan** relasi ke tabel `client` |
| `ct_nomor_bl` | varchar(50) | Nomor B/L |
| `ct_importir` | varchar(100) | Nama importir, teks bebas |
| `ct_type` | varchar(10) | Jenis: `DRY`, `TNK`, `RF`, `MTY`, `FLT`, `HQ` |
| `ct_type_2` | varchar(10) | `FCL` / `MTY` (isi/kosong) |
| `ct_ukuran` | int | 20 / 40 / 45 |
| `ct_dg` | varchar(10) | `0`/`1`, barang berbahaya (dangerous goods) |
| `ct_tps_asal` | varchar(100) | Asal TPS/depo, teks bebas → `depo.depo_nama` |
| `ct_tanggal_masuk` | datetime | Tanggal masuk (gate in) |
| `ct_nopol_masuk` | varchar(10) | Plat truk masuk |
| `ct_trucking` | varchar(100) | Nama trucking, teks bebas → `trucking.trucking_nama` |
| `ct_tanggal_keluar` | datetime null | Tanggal keluar (gate out) |
| `ct_nopol_keluar` | varchar(10) null | Plat truk keluar |
| `ct_deskripsi` | varchar(200) | Deskripsi barang, teks bebas → `barang` / `deskripsibarang` |
| `ct_nomor_seal` | varchar(10) | Nomor seal |
| `ct_aju` | varchar(10) | Nomor aju (dokumen pabean) |
| `bm_id` | varchar(70) null | → `bonmuat.bm_id` (terisi sejak masuk) |
| `ct_lama_hari` | int null | Lama di depo (hari). Dihitung saat keluar: selisih tanggal + 1 |
| `ct_ei` | varchar(15) | Export/Import |
| `status` | varchar(15) | `get_in`, `get_out`, `invoiced` |
| `ct_rusak` | text null | Status rusak: `tidak`, `NO`, `no`, `ya`, NULL |
| `customer_nama` | varchar(50) | Nama customer penagihan → `customer_biaya.customer_nama` |
| `ct_sopir` | varchar(25) | Nama sopir saat keluar |
| `stripping` | int | 0 = tidak, 1 = container-to-truck, 2 = container-to-container (dipakai di rumus invoice) |
| `remark_batal_muat` | text null | Alasan batal muat |
| `ct_document` | text null | Daftar path dokumen, dipisah `;` |
| `ct_gambar` | text null | Daftar **nama file** foto masuk, dipisah `;` (lihat §5) |

### 3.2 `containerout_images` (foto saat kontainer keluar)

PK `id`. Satu baris per `ct_id` (API menghapus baris lama lalu menyisipkan baru).

| Kolom | Tipe | Catatan |
|---|---|---|
| `id` | int | PK |
| `ct_id` | int | → `container.ct_id` |
| `ct_no` | varchar(100) | Salinan `container.ct_no` |
| `ct_rusak` | enum('1','0') | Flag rusak versi foto keluar (tidak selalu sama dengan `container.ct_rusak`) |
| `images` | text | Daftar nama file, dipisah `;` |
| `created_at` | datetime | |

### 3.3 `bonmuat` (surat bon muat / pengeluaran)

PK `id`, unique `bm_id`. Relasi dengan `container` hampir 1:1 (maksimal 2 kontainer per bon).

| Kolom | Tipe | Catatan |
|---|---|---|
| `id` | int | PK |
| `bm_id` | varchar(70) | Nomor bon muat, unik (format huruf-angka) → `container.bm_id` |
| `bm_tanggal_bon` | datetime | |
| `bm_tujuan` | varchar(100) | Tujuan |
| `bm_petugas` | varchar(50) | Nama petugas |
| `bm_total_cetak` | int | Berapa kali dicetak |

### 3.4 `beritaacara` (berita acara kerusakan)

PK `ba_nomor_berita` (format `BA-ddmmyy-nnn`).

| Kolom | Tipe | Catatan |
|---|---|---|
| `ba_nomor_berita` | varchar(50) | PK |
| `ba_tanggal_berita` | datetime | |
| `ba_tempat` | varchar(50) | Hampir selalu kosong |
| `ba_petugas` | varchar(50) | Nama petugas |
| `ba_keterangan` | text | |
| `ct_no` | varchar(100) | → `container.ct_no` (nomor, bukan ID, jadi ambigu untuk kunjungan berulang) |
| `ct_rusak` | text | Deskripsi kerusakan |
| `bm_id` | varchar(50) | → `bonmuat.bm_id` (kunci yang lebih tepat) |
| `status` | enum('in','out') | Kerusakan saat masuk atau keluar |

### 3.5 `invoice` dan `invoice_item`

`invoice`: PK `invoice_id`. `invoice_item`: PK `id`, → `invoice.invoice_id`.

| `invoice` | Tipe | | `invoice_item` | Tipe |
|---|---|---|---|---|
| `invoice_id` | varchar(30) | | `id` | int |
| `total_biaya_admin` | int null | | `invoice_id` | varchar(30) |
| `biaya_ppn` | int null | | `bm_id` | varchar(70) → `bonmuat` |
| `biaya_materai` | int null | | `h_id` | int → `harga.h_id` |
| `total_sebelum_pajak` | int | | `ct_no`, `ct_nomor_bl`, `ct_type`, `ct_ukuran` | salinan dari container |
| `total_keseluruhan` | int null | | `ct_tanggal_masuk`, `ct_tanggal_keluar`, `ct_lama_hari` | salinan |
| `tanggal_hitung` | datetime null | | `biaya_storage`, `lolo`, `plugging_monitoring`, `shifting`, `biaya_admin`, `biaya_cont_to_truck`, `biaya_cont_to_cont`, `total` | int |

`invoice_item` menyimpan **snapshot** nilai container dan tarif saat invoice dihitung. Snapshot ini harus dipertahankan apa adanya, bukan dihitung ulang.

Rumus (dari `invoiceController.py`): `storage = lama_hari × h_storage_per_day`; `plugging = lama_hari × h_plugging`; `total_item = storage + lolo + shifting + biaya_admin + plugging + (cont_to_truck jika stripping=1 | cont_to_cont jika stripping=2)`. Customer premium (`status_premium=1`) dikenai admin per invoice, selain itu admin per container. PPN dari `customer_biaya.ppn` (persen). Materai ditambahkan jika subtotal ≥ 5.000.000.

### 3.6 `harga` (tarif per customer)

PK `h_id`. Kunci pencarian tarif di kode: `(h_customer, h_type, h_size, h_dg)`.

Kolom: `h_id`, `h_type` (DRY/TNK/RF), `h_size` (20/40), `h_customer` (teks → `customer_biaya.customer_nama`), `h_storage_per_day`, `h_lolo`, `h_shifting`, `h_plugging`, `h_cont_to_truck`, `h_cont_to_cont` (semua int), `h_dg` (0/1), `h_status` (selalu kosong, tidak dipakai).

### 3.7 `customer_biaya` (customer penagihan + konfigurasi biaya)

PK `id`. Kolom: `customer_nama`, `customer`, `alamat`, `pic_customer`, `status_premium` (0/1), `biaya_adm_per_container`, `biaya_adm_per_invoice`, `biaya_materai`, `ppn` (angka persen, saat ini semuanya 11), `d_last_update`.

### 3.8 `client` (klien/pelayaran/prinsipal)

PK `c_id`. Kolom: `c_prinsp`, `c_name`, `c_alamat` (semua text), `c_last_update`. Hanya dipakai sebagai daftar pilihan (prinsipal/pelayaran). **Tidak dirujuk oleh `container`**: `container.c_client` adalah kode customer, bukan `client.c_id`/`c_name`.

### 3.9 Master sederhana

| Tabel | Kolom | Dipakai oleh |
|---|---|---|
| `depo` | `id` (PK), `depo_nama`, `d_last_update` | `container.ct_tps_asal` (teks) |
| `trucking` | `id` (PK), `trucking_nama`, `t_last_update` | `container.ct_trucking` (teks) |
| `barang` | `id` (PK), `nama_barang`, `d_last_update` | `container.ct_deskripsi` (teks) |
| `deskripsibarang` | `des_id` (PK), `des_name` | `container.ct_deskripsi` (teks), daftar kedua yang tumpang tindih dengan `barang` |

### 3.10 `administrator` (akun login)

PK `adm_id` (varchar, hash MD5 dari ID), unique `adm_name`.

Kolom: `adm_name` (username), `user_type`, `adm_email`, `adm_pswd`, `status` (int, selalu 0, tidak dipakai), `deskripsi` (`active`/`deactive`, ini yang sebenarnya menentukan aktif), `adm_created_at`, `adm_last_update`, `adm_last_login`.

`user_type` yang ada: `superadmin`, `master`, `admin`, `krani` (petugas lapangan/foto), `verify` (unggah dokumen), `invoice`, `customer` (akun customer, sebagian bernama sama dengan `customer_biaya.customer_nama`).

### 3.11 `transaksi` (kosong, abaikan)

Kolom: `tr_id`, `adm_id`, `ct_id` (text), `c_id`, `h_id`, `bm_id`, `tr_kode_pembayaran`. Tanpa PK, tanpa data, tidak dipakai.

### 3.12 Diagram relasi (implisit)

```
(tanpa relasi)  client  — daftar prinsipal, tidak dirujuk container
customer_biaya ..(kode)..... container.c_client  (kode customer; 1:1 dengan customer_nama)
customer_biaya.customer_nama ..(nama).. container.customer_nama
                              \.(nama).. harga.h_customer
depo.depo_nama .....(nama)..... container.ct_tps_asal
trucking.trucking_nama .(nama). container.ct_trucking
barang / deskripsibarang (nama) container.ct_deskripsi

container --(bm_id)-- bonmuat --(bm_id)-- beritaacara
container --(ct_id)-- containerout_images
container --(ct_no, nama file)-- file foto di server: images/<ct_no>/<file>
invoice --(invoice_id)-- invoice_item --(bm_id)-- bonmuat/container
invoice_item --(h_id)-- harga
```

## 4. Usulan koleksi Firestore

Prinsip: satu dokumen = satu entitas yang dibaca sebagai satu kesatuan. Data kecil yang selalu dibaca bersama container (bon muat, daftar foto, dokumen) disatukan ke dokumen container. Relasi berbasis nama teks diganti referensi ID, nama asli tetap disimpan (`*Raw`) untuk jejak audit. ID dokumen bersifat deterministik agar migrasi bisa dijalankan ulang tanpa duplikat.

Nama field memakai camelCase. Tanggal disimpan sebagai `Timestamp`, angka uang sebagai integer rupiah.

### 4.1 Koleksi

| Koleksi | ID dokumen | Sumber | Catatan |
|---|---|---|---|
| `containers` | `ct_<ct_id>` | `container` + `bonmuat` + `containerout_images` | Satu dokumen per kunjungan. Lihat §4.2 |
| `damageReports` | slug dari `ba_nomor_berita` | `beritaacara` | Berita acara kerusakan. Field `containerId` (ref, hasil resolusi lewat `bm_id`), `ctNo`, `status` (`in`/`out`) |
| `invoices` | `invoice_id` dengan `/` → `_` | `invoice` | **`invoice_id` berisi `/`, tidak boleh jadi ID dokumen**. Simpan aslinya di field `invoiceNo`. Subkoleksi `items`. **Arsip hanya baca**: invoice baru digantikan *Estimasi Tagihan* (`estimasiTagihan`, proforma per kontainer; lihat `docs/rancangan-peran-dan-dokumen-penerimaan.md` §8) |
| `invoices/{id}/items` | `item_<id>` | `invoice_item` | Snapshot biaya persis seperti di sumber |
| `tariffs` | `h_<h_id>` | `harga` | Field `customerId`, `type`, `size`, `isDangerousGoods`, biaya-biaya. Buang `h_status` |
| `customers` | `cust_<id>` | `customer_biaya` | Konfigurasi biaya + status premium, PPN, materai. Field `kode` diisi dari `container.c_client` (dipasangkan lewat `customer_nama`) |
| `clients` | `cl_<c_id>` | `client` | Prinsipal/pelayaran. Daftar mandiri, tidak terhubung ke `containers` |
| `depos` | `depo_<id>` | `depo` | |
| `truckings` | `trk_<id>` | `trucking` | |
| `cargoTypes` | slug nama ter-normalisasi | `barang` ∪ `deskripsibarang` | Gabungan dua daftar yang tumpang tindih, deduplikasi |
| `users` | **UID Firebase Auth** | `administrator` | Profil + `role`, `active`, `entitasId` (customer/forwarder untuk role customer). Password **tidak** dimigrasikan (§6.7). Peran dan akses: `docs/rancangan-peran-dan-dokumen-penerimaan.md` |
| `counters` | nama counter | baru | Pengganti nomor urut (BA, invoice) yang dulu dibangkitkan di kode |
| `legacyMap` | tabel + ID lama | baru | Opsional: petakan ID lama → ID baru untuk rekonsiliasi dan rollback |

Tabel `transaksi` tidak dimigrasikan.

### 4.2 Dokumen `containers`

```
containers/ct_<ct_id>
  legacyId            number     ← ct_id
  nomorKontainer      string     ← ct_no (apa adanya, juga dipakai untuk folder foto lama)
  nomorKontainerKey   string     ← ct_no di-trim + uppercase (untuk pencarian)
  bmId                string     ← bm_id
  doNumber            string     ← ct_do
  blNumber            string     ← ct_nomor_bl
  customerCode        string     ← c_client (kode customer, apa adanya)
  customerId          ref|null   ← customer_nama / c_client (dipetakan ke customers), customerRaw: string
  importir            string     ← ct_importir
  type                string     ← ct_type (DRY|TNK|RF|MTY|FLT|HQ), trim
  cargoState          string     ← ct_type_2 (FCL|MTY)
  size                number     ← ct_ukuran
  isDangerousGoods    boolean    ← ct_dg
  depoId              ref|null   ← ct_tps_asal, depoRaw: string
  truckingId          ref|null   ← ct_trucking, truckingRaw: string
  cargoTypeId         ref|null   ← ct_deskripsi, cargoRaw: string
  direction           string     ← ct_ei dinormalisasi: import|export|empty|domestik
  status              string     ← get_in→in_depo, get_out→out, invoiced→invoiced
  stripping           string     ← 0→none, 1→cont_to_truck, 2→cont_to_cont
  seal, ajuNumber     string     ← ct_nomor_seal, ct_aju
  gateIn  { at: Timestamp, plate: string }                         ← ct_tanggal_masuk, ct_nopol_masuk
  gateOut { at: Timestamp, plate: string, driver: string } | null  ← ct_tanggal_keluar, ct_nopol_keluar, ct_sopir
  daysInDepo          number|null ← ct_lama_hari (disimpan; boleh dihitung ulang, lihat §6.4)
  isDamaged           boolean|null ← ct_rusak dinormalisasi; damageNote: string
  cancelRemark        string|null ← remark_batal_muat
  bonMuat { tujuan, petugas, tanggal: Timestamp, totalCetak: number } | null  ← bonmuat (digabung lewat bm_id)
  photos  { in: [Photo], out: [Photo], outIsDamaged: boolean|null }          ← lihat §5
  documents: [ { name, storagePath, legacyPath } ]                           ← ct_document
  invoiceId           string|null ← diisi dari invoice_item.bm_id
  year, month         number     ← turunan dari gateIn.at (untuk statistik)
  createdAt, updatedAt Timestamp ← tidak ada di sumber: pakai gateIn.at dan waktu migrasi
  migration { source: "islogist_isl", importedAt: Timestamp, issues: [string] }
```

`Photo` = `{ name: string, storagePath: string, legacy: boolean }`.

Query yang perlu composite index (dari endpoint lama): `status + gateIn.at`, `customerId + status`, `nomorKontainerKey`, `bmId`, `year + month`, `gateOut.at`.

### 4.3 Catatan desain

- **Bon muat disatukan ke container**, bukan koleksi terpisah: hubungannya 1:1, `bm_id` tetap disimpan dan diindeks. 1 bon muat yang tidak punya container dan bon muat yang merujuk container hilang masuk `migration.issues`.
- `invoices.items` sengaja snapshot (tidak refer ke tariffs) supaya invoice lama tidak berubah saat tarif diubah.
- Hindari satu dokumen untuk seluruh foto. Batas 1 MiB per dokumen aman karena maksimal sekitar 10+ nama file per kunjungan.
- Role customer di Security Rules harus dibatasi `resource.data.customerId == request.auth.token.customerId`.

## 5. Foto kontainer di Firebase Storage

### 5.1 Perilaku sistem lama

1. Web Laravel menerima foto (maks ~1 MB per file), mengompres JPEG kualitas 40, lalu meneruskannya ke API `POST /ba/uploads?ct_id=<nilai>`.
2. Walaupun parameternya bernama `ct_id`, **yang dikirim adalah nomor kontainer** (`upload-image-ct-number`). API menulis file ke `images/<ct_no>/<nama_file_asli>` di server (`os.mkdir` + `open(..., "wb")`).
3. Nama file yang berhasil disimpan dikirim kembali, lalu disimpan sebagai teks `a.jpg;b.jpg;...`:
   - **Foto masuk** (petugas `krani`): → `container.ct_gambar`
   - **Foto keluar**: → `containerout_images.images`
4. Endpoint unduh foto (`/container/download-image-by-no-cont`) mengarsipkan seluruh folder `images/<ct_no>/`, jadi **folder dibagi untuk semua kunjungan dan foto masuk/keluar** kontainer itu.
5. Dokumen (`ct_document`) disimpan terpisah oleh Laravel: `storage/ct_docs/<username>/<ddmmyyyy-nnn>/<nama>.<ext>` (disk `public` Laravel), bukan di `images/`. Sebagian kecil baris berisi nama file saja (tanpa folder). API juga punya `docs/container/<ct_id>/` yang tampaknya tidak dipakai UI.

### 5.2 Skala dan bentuk data foto

- ±144 ribu referensi nama file di `ct_gambar` (±132 ribu nama unik). Rata-rata 4–6 foto per kunjungan, maksimal sekitar 10+.
- Ekstensi: hampir semuanya `.jpg`, sebagian `.jpeg`, ada sedikit `.png` dan `.pdf` di kolom foto.
- Pola nama: mayoritas `<huruf>_<angka>_<angka>.jpg`. Sekitar 3 ribu nama berisi spasi dan sekitar 1,4 ribu berisi tanda kurung (hasil unggah dari kamera/WhatsApp).

### 5.3 Usulan tata letak Storage

Dua tahap, supaya aman dan dapat diverifikasi:

**Tahap 1: salin mentah (tanpa mengubah nama).**

```
legacy-images/<ct_no persis seperti nama folder lama>/<nama_file persis>
legacy-docs/<path relatif lama>/<nama_file>
```

Salin langsung dari server lama (`gsutil -m rsync` atau skrip Admin SDK). Jangan ubah huruf besar/kecil: folder lama case-sensitive dan dibuat dari nilai `ct_no` mentah yang diketik petugas.

**Tahap 2: hubungkan ke Firestore.** Untuk tiap container, `photos.in[]` diisi dari `ct_gambar` dan `photos.out[]` dari `containerout_images.images` (lewat `ct_id`), dengan `storagePath = legacy-images/<ct_no>/<nama>` dan `legacy: true`. Hanya file yang benar-benar ada di Storage yang masuk daftar. Sisanya masuk `migration.issues`.

**Foto baru** dari aplikasi baru memakai struktur yang terikat ke dokumen, bukan ke nomor kontainer:

```
containers/<containerDocId>/in/<uuid>.jpg
containers/<containerDocId>/out/<uuid>.jpg
containers/<containerDocId>/docs/<uuid>.<ext>
```

Alasan: nomor kontainer berulang antar kunjungan, jadi folder per `ct_no` mencampur foto kunjungan berbeda dan memungkinkan penimpaan file.

### 5.4 Risiko pada foto yang harus dicek sebelum migrasi

1. **Nomor kontainer berulang.** Ada 1.086 `ct_no` dengan lebih dari satu kunjungan (total 2.608 baris). Foto semuanya ada di satu folder. Atribusi ke kunjungan dilakukan lewat daftar nama file di `ct_gambar` / `images`, bukan lewat folder.
2. **Penimpaan file.** Pada 11 nomor kontainer, nama file yang sama muncul di lebih dari satu kunjungan. File aslinya hanya ada satu, dan foto lama kemungkinan sudah tertimpa. Tandai di `migration.issues`.
3. **File tanpa referensi / referensi tanpa file.** Bandingkan isi folder `images/` dengan seluruh nama di DB. Referensi tanpa file diabaikan; file tanpa referensi masuk `legacy-images/` saja (jangan dibuang).
4. **Nomor kontainer tak aman untuk path.** 1 `ct_no` mengandung karakter tak aman (spasi atau simbol), dan sebagian berbeda huruf besar/kecil dari bentuk normalnya. Pakai nama folder persis dari server untuk penyalinan; gunakan `nomorKontainerKey` hanya untuk pencarian.
5. **Nama file dengan spasi/kurung.** Valid di Storage, tetapi pastikan URL di-encode. Hindari karakter `# [ ] * ?` pada nama baru.
6. **Foto keluar vs masuk bukan duplikat.** Hanya 10 baris yang `containerout_images.images` sama dengan `ct_gambar`; keduanya harus tetap dipisah (`in` / `out`).
7. **Cakupan foto keluar rendah.** Hanya 5.777 dari ±30,9 ribu kontainer `get_out` yang punya baris `containerout_images`. Bukan masalah migrasi, tetapi jangan menganggap foto keluar lengkap.
8. **Ukuran.** Foto sudah dikompres (kualitas 40, ≤ 1 MB). Perkirakan total di orde puluhan GB; cek ukuran folder `images/` di server sebelum menjadwalkan.
9. **Kolom 'ct_gambar' di model SQLAlchemy** dideklarasikan `String(200)` padahal di database `text` (nilai terpanjang 629 karakter). Jangan memakai model Python sebagai acuan panjang.

## 6. Catatan pembersihan data

Angka diambil dari dump produksi. Hitung ulang setelah dump baru. Semua temuan ini harus **ditandai dan diperbaiki lewat skrip migrasi (transformasi + log)**, jangan diubah manual di database lama.

### 6.1 Nomor kontainer (`container.ct_no`)

- 51 baris tidak berbentuk ISO 6346 (4 huruf + 7 angka): panjang salah, ada karakter non-alfanumerik, atau campuran. Lima di antaranya (di seluruh tabel) memakai huruf kecil. Normalisasi (trim + uppercase) hanya untuk `nomorKontainerKey`; nilai asli tetap disimpan.
- Duplikat nomor: 1.086 nomor muncul lebih dari satu kali (maks 12 kali). Ini **sah** (kunjungan berulang), jadi jangan di-merge. Namun periksa pasangan kunjungan yang berurutan tumpang tindih: kontainer yang masih `get_in` tetapi masuk lagi.

### 6.2 Status dan konsistensi

- 207 kontainer masih berstatus `get_in` (tanpa tanggal keluar). Verifikasi dengan lapangan; sebagian mungkin data basi.
- 1 baris `get_out` tanpa tanggal keluar dan 1 baris `get_in` yang punya tanggal keluar.
- 2 baris dengan tanggal keluar lebih awal dari tanggal masuk; 1 baris `ct_lama_hari` negatif; 1 baris tanggal nol (`0000-00-00`) → jadikan `null`.
- `status` bernilai `invoiced` hanya 88 baris, cocok dengan 88 `invoice_item`.

### 6.3 Nilai kategori tidak konsisten

| Kolom | Masalah | Aturan usulan |
|---|---|---|
| `ct_ei` | `Import`, `Export`, `I`, `E`, `Empty`, `Domestik`, `A` | `I`→import, `E`→export, `A` (15 baris) tinjau manual |
| `ct_rusak` | `tidak`, `NO`, `no`, `ya`, NULL (1.337) | `ya`→true; `tidak`/`no`→false; NULL→null (tidak diketahui) |
| `containerout_images.ct_rusak` | `0`/`1`, sering bertentangan dengan `container.ct_rusak` (mis. foto keluar `0` tetapi container `ya`) | Putuskan sumber kebenaran; simpan keduanya (`isDamaged`, `photos.outIsDamaged`) |
| `ct_type` | 1 nilai `'DRY '` (spasi akhir); `MTY`/`FLT`/`HQ` jarang | trim; `MTY` di `ct_type` sebenarnya status kosong → pindah ke `cargoState` |
| `ct_type_2` | `MTY` dipakai juga pada kontainer DRY/TNK (artinya kosong) | Pertahankan sebagai `cargoState` |
| `ct_ukuran` | 1 baris bernilai `0`, 4 baris `45` | Tinjau; 45 valid tetapi tidak ada tarif |
| `stripping` | 0/1/2 | Petakan ke enum (§4.2) |
| `ct_dg` | string `'0'/'1'` | boolean |

### 6.4 Referensi berbasis teks bebas (belum ada ID)

Persentase kecocokan nilai dengan tabel master di produksi:

| Kolom | Cocok master | Catatan |
|---|---|---|
| `container.customer_nama` | ±88% | 89 nilai berbeda vs 78 baris `customer_biaya`; sisanya perlu pemetaan manual |
| `container.c_client` | (kode customer) | 89 nilai berbeda, **1:1 dengan `customer_nama`** (tidak ada kode yang memetakan ke dua nama, atau sebaliknya). Hanya ±27% cocok dengan `customer_biaya.customer` (52 nilai berbeda), jadi kode customer belum tercatat lengkap di master; bangun tabel kode → customer dari pasangan ini |
| `container.ct_trucking` | ±99,5% | 16 nilai berbeda vs 11 trucking |
| `container.ct_tps_asal` | ±97% | 6 nilai berbeda vs 5 depo |
| `container.ct_deskripsi` | ±99,6% di `barang`, ±93,6% di `deskripsibarang` | 320 nilai berbeda; dua master saling tumpang tindih |
| `harga.h_customer` | ±97% | Sisanya tidak punya `customer_biaya` |

Langkah: buat tabel pemetaan **nilai teks → ID master** (dengan trim, case-insensitive), tinjau yang tidak cocok secara manual, baru isi referensi. Nilai asli tetap disimpan di field `*Raw`. 4.245 nilai teks bebas punya spasi di awal/akhir.

Master yang punya duplikat nama (case/spasi-insensitive): `client` 3, `deskripsibarang` 1. Duplikat kombinasi tarif `(h_customer, h_type, h_size, h_dg)`: 5 → kode lama memakai `.first()`, jadi hasil invoice lama bergantung pada urutan baris. Tentukan satu tarif yang berlaku.

### 6.5 Relasi yatim (orphan)

| Relasi | Jumlah yatim |
|---|---:|
| `container.bm_id` tidak ada di `bonmuat` | 1.442 |
| `bonmuat` tanpa container | 1 |
| `beritaacara.bm_id` tidak ada di `bonmuat` | 73 |
| `beritaacara.ct_no` tidak ada di `container` | 66 |
| `containerout_images.ct_id` tidak ada di `container` | 1 |
| `containerout_images.images` kosong | 18 |
| `invoice_item.invoice_id` tidak ada di `invoice` | 55 dari 88 |
| `invoice_item.h_id` tidak ada di `harga` | 25 |

Untuk tiap yatim: simpan dokumennya, isi `migration.issues`, jangan dibuang. Khusus `invoice_item` yang yatim, invoice induknya tampaknya sudah dihapus. Putuskan bersama keuangan apakah item ini dimigrasikan sebagai arsip.

### 6.6 Tipe data dan kemungkinan terpotong

- Nilai pada panjang maksimal kolom (indikasi terpotong): `ct_do` varchar(20) 324 baris, `ct_nopol_masuk` / `ct_nopol_keluar` varchar(10) 57 / 51 baris, `ct_nomor_bl` 2 baris; `invoice_item.ct_nomor_bl` varchar(10) 56 baris (kolom ini lebih pendek dari `container.ct_nomor_bl` varchar(50), jadi nomor B/L di invoice bisa terpotong). Di Firestore tidak ada batas panjang, tetapi nilai ini perlu dicek manual.
- Uang disimpan `int`. `invoice.biaya_ppn` dihitung sebagai pecahan lalu dipotong ke int, jadi total lama bisa berbeda beberapa rupiah dari perhitungan ulang. **Gunakan nilai tersimpan**, jangan hitung ulang.
- Zona waktu: dump berlabel `+00:00`, tetapi **nilai datetime adalah waktu lokal WIB (UTC+7)** (dikonfirmasi pemilik, 15 Des 2026). Saat dikonversi ke `Timestamp`, tafsirkan sebagai `Asia/Jakarta` (kurangi 7 jam untuk mendapat UTC); jangan memakai label `+00:00` dump. Berlaku untuk semua kolom datetime. Nilai `year`/`month` di dokumen dihitung dari waktu WIB.
- Karakter non-ASCII hanya muncul di 4 sel alamat; tidak ditemukan tanda mojibake. Tabel `latin1` aman, tetapi baca dump sebagai UTF-8 saat memproses.

### 6.7 Akun pengguna dan rahasia

- `adm_pswd` di sistem lama adalah **hash SHA-512 hex tanpa salt**. Jangan dimigrasikan ke Firebase Auth. Buat akun baru lewat undangan atau reset password.
- `adm_id` tampaknya MD5 dari sebuah ID (fungsi di `adminController.py`). Tidak berguna sebagai kunci; pakai UID Firebase.
- Kolom `status` selalu 0. Gunakan `deskripsi` (`active`/`deactive`) untuk menentukan akun aktif (satu akun `deactive`).
- 13 akun `customer`: 11 punya nama yang sama dengan `customer_biaya.customer_nama` → pemetaan awal `users.customerId`. Sisanya manual.
- **Temuan keamanan di repo legacy:** `config/config.json` memuat kredensial database dan `adminController.py` menyimpan kunci penandatangan JWT secara hardcode. Keduanya ada di riwayat repo privat. Anggap sudah bocor ke siapa pun yang pernah punya akses: **rotasi kredensial DB dan kunci JWT** setelah migrasi, dan jangan menyalin nilai-nilainya ke repo ini atau ke Firebase.

### 6.8 Data testing

`islogist_db_testing.sql` berisi salinan lama produksi: 6.065 dari 7.552 `ct_id` yang sama juga ada di produksi. ID yang bertabrakan belum tentu berisi data yang sama. Jangan menggabungkannya ke produksi; gunakan hanya sebagai data uji.

## 7. Urutan migrasi yang disarankan

1. Ambil folder `images/` dan `docs/` dari server lama (di luar repo). Catat total ukuran dan jumlah file.
2. Muat dump produksi ke MariaDB lokal sementara (jangan ke server produksi) untuk analisis dan skrip.
3. Migrasi master: `depos`, `truckings`, `clients`, `customers`, `cargoTypes`, `tariffs`. Bangun tabel pemetaan nama → ID, selesaikan yang tak cocok (§6.4).
4. Migrasi `containers` (termasuk `bonMuat`, `photos`) dengan ID `ct_<ct_id>`, idempoten, memakai `BulkWriter`. Isi `migration.issues` untuk tiap temuan di §6.
5. Salin foto/dokumen mentah ke `legacy-images/` dan `legacy-docs/` (Tahap 1 §5.3). Lalu validasi referensi (Tahap 2) dan perbarui `photos`.
6. Migrasi `damageReports`, `invoices` + `items`.
7. Buat `users` dan kirim undangan (§6.7).
8. Rekonsiliasi: jumlah dokumen per koleksi vs jumlah baris; sampel acak 100 container per tahun; total invoice sama dengan sumber; semua `storagePath` di `photos` benar-benar ada.
9. Rotasi kredensial lama (§6.7), lalu matikan sistem lama setelah masa paralel.

Rencana rinci untuk file di hosting (arsip zip bulanan, migrasi bertahap ke Storage, dan biaya Blaze) ada di §9. Untuk nomor kontainer berulang, §9.3 menggantikan penyalinan mentah di §5.3 Tahap 1.

## 8. Pertanyaan terbuka

Sudah dijawab pemilik (15 Des 2026): zona waktu data lama = WIB (UTC+7); `c_client` = kode customer pemilik kontainer. Sisanya:

- Apakah item invoice yatim (55) perlu dimigrasikan?
- Berapa ukuran total `images/` dan apakah ada file di luar `images/<ct_no>/`?
- Apakah 207 kontainer `get_in` benar-benar masih ada di depo?
- Nilai `A` pada `ct_ei` (15 baris) artinya apa?

## 9. Rencana file lama di hosting DomaiNesia

> Ini **rencana saja**. Belum ada file yang disalin, di-zip, atau diunggah. Daftar CSV dan zip yang dibahas di bawah berisi data customer, jadi **tidak boleh masuk repo ini**. Simpan hanya di Storage privat atau penyimpanan internal.

### 9.1 Inventaris file lama: lokasi dan tabel yang mencatatnya

Path relatif terhadap folder aplikasi di hosting (API Python di `service/`, Laravel di `public_html`). Lokasi pastinya di server harus dikonfirmasi saat akses SSH/cPanel tersedia.

| Jenis file | Lokasi di hosting | Dicatat di | Migrasi? |
|---|---|---|---|
| Foto kontainer masuk | `images/<ct_no>/<nama_file>` | `container.ct_gambar` (daftar nama, `;`) | **Ya** |
| Foto kontainer keluar | folder yang sama `images/<ct_no>/` | `containerout_images.images` (via `ct_id`) | **Ya** |
| Dokumen / scan verifikasi | `storage/app/public/ct_docs/<username>/<ddmmyyyy-nnn>/<nama>.<ext>` (disk `public` Laravel, di web: `storage/ct_docs/...`) | `container.ct_document` (path dipisah `;`) | **Ya** |
| Dokumen nama-saja (±100 baris) | Diduga `docs/container/<ct_id>/<nama>` (endpoint `/container/doc-uploads`) | `container.ct_document` (tanpa folder) | Ya, setelah lokasi dikonfirmasi |
| Invoice Excel hasil cetak | `docs/inv/<invoice_id dengan / → _>.xlsx` | `invoice` + `invoice_item` (nama file diturunkan dari `invoice_id`). Tidak ada kolom path | **Ya, arsip** (bukti keuangan; berisi snapshot saat dicetak) |
| Karcis/dokumen turunan Laravel | `public/files/accbongkar/<ct_no>.pdf`, `files/bonmuat/`, `files/berita/`, `files/photo/`, `files/document/` (disimpan Laravel setelah memanggil API) | Tidak dicatat di tabel mana pun | **Tidak.** Turunan; `accbongkar/` bahkan tertimpa tiap kunjungan dengan nomor kontainer sama. Rancangan dokumen baru: `docs/rancangan-peran-dan-dokumen-penerimaan.md` |
| `file_generated/` | PDF Bon Muat `BonMuat-<bm_id>-<id>.pdf`; PDF Acc Bongkar `AccBongkar-<bm_id>-<ct_id>.pdf`; Excel BA `<ba_nomor_berita>.xlsx`; laporan `Report_Container_out_<mulai>_<akhir>.xlsx`; zip unduhan foto `img_<ct_no>_<waktu>_<user>.zip` | **Tidak dicatat di tabel mana pun**; dibuat ulang dari data tiap kali dicetak | **Tidak.** Turunan. Jangan dimigrasikan; aplikasi baru membuatnya lagi. Zip unduhan foto bisa besar dan boleh dihapus |
| `tmpimg/` (di `public/` Laravel) | Salinan sementara foto sebelum diteruskan ke API | Tidak ada | Tidak. `ContainerController` menghapusnya setelah unggah, tetapi `KraniController` (foto masuk) **tidak**, jadi folder ini kemungkinan berisi sisa foto masuk terkompres. Pakai hanya sebagai cadangan jika ada foto hilang dari `images/` |
| Log | `storage/logslogrequest.log` (Laravel; ada bug penggabungan path tanpa `/`), `appfastapilog.log` (API) | Tidak ada | Tidak. Mungkin memuat ID pengguna; simpan offline lalu hapus |
| Template & aset | `tools/*.xlsx` (template invoice, BA, bon muat, container), `static/*.png`, `sample*.xlsx` | Tidak ada | Bukan data. Masuk repo aplikasi baru jika template masih dipakai |

Catatan: repo legacy hanya memuat `docs/inv` dan `file_generated` contoh (±41 dan 23 file) serta `images/` kosong. Berkas asli harus diambil dari hosting.

### 9.2 Arsip zip per bulan (cadangan sebelum migrasi)

Tujuan: satu salinan utuh yang tetap bisa dipahami setelah diekstrak, tanpa bergantung pada database lama.

1. **Penentuan bulan dari database, bukan dari tanggal file.** Tanggal modifikasi file di hosting tidak dipercaya (hasil salin/restore bisa mengubahnya).
   - foto masuk dan dokumen: bulan `container.ct_tanggal_masuk`
   - foto keluar: bulan `container.ct_tanggal_keluar` (fallback `containerout_images.created_at`)
   - invoice Excel: bulan `invoice.tanggal_hitung`
2. **Satu zip per bulan per jenis**, contoh `2025-03_foto-masuk.zip`, `2025-03_foto-keluar.zip`, `2025-03_dokumen.zip`, `2025-03_invoice.zip`. Di dalamnya isi file diberi struktur `<nomor kontainer>/ct_<ct_id>/<nama_file>` sehingga dua kunjungan kontainer yang sama tidak bercampur setelah diekstrak.
3. **Setiap zip disertai `daftar.csv`** (di dalam zip dan salinan terpisah), satu baris per file:

   | Kolom CSV | Sumber |
   |---|---|
   | `nama_file` | nama file asli |
   | `path_asal_hosting` | path file di server lama |
   | `path_dalam_zip` | path di dalam zip |
   | `path_storage_tujuan` | path rencana di Storage (§9.3) |
   | `ukuran_byte`, `sha256` | dihitung saat membaca file |
   | `jenis` | `foto_masuk` / `foto_keluar` / `dokumen` / `invoice` |
   | `nomor_kontainer`, `ct_id`, `bm_id` | tabel `container` |
   | `customer` | `container.customer_nama` (teks mentah dari DB) |
   | `tanggal_masuk`, `tanggal_keluar` | `container.ct_tanggal_masuk` / `ct_tanggal_keluar` |
   | `catatan` | `ok`, `nama_ganda_antar_kunjungan`, `tanpa_referensi`, `referensi_tanpa_file` |

   File yang ada di disk tetapi **tidak dirujuk database** dimasukkan ke zip khusus `tanpa-referensi` dengan `catatan=tanpa_referensi`. Untuk file ini saja, tanggal modifikasi file dipakai sebagai petunjuk tambahan dan ditandai demikian, bukan sebagai identitas.
4. Zip dan CSV mengandung nama customer, jadi disimpan di bucket/penyimpanan **privat**. Verifikasi tiap zip dengan `sha256` dan jumlah file di CSV sebelum dianggap selesai. Hash disimpan di manifest terpisah (`manifest.sha256`).
5. Salinan zip ke tempat kedua di luar hosting (mis. bucket arsip, §9.5). Jangan menghapus apa pun di hosting sampai migrasi diverifikasi (§9.6).

### 9.3 Migrasi bertahap ke Firebase Storage

Skrip migrasi membaca **database dump/produksi yang sama** dengan skrip Firestore (satu sumber kebenaran), sehingga path Storage dan field `photos`/`documents` selalu konsisten.

- **Urutan:** dari bulan terbaru ke terlama, dalam batch per bulan. Bulan terbaru dipakai sehari-hari sehingga paling dulu terlihat di aplikasi baru; sisanya bisa menyusul. Satu bulan dianggap selesai hanya setelah verifikasi (§9.6). Skrip idempoten dan bisa dilanjutkan (cek keberadaan objek + `sha256` sebelum mengunggah ulang).
- **Path tujuan** (menyesuaikan usulan `legacy-images/` di §5.3):

  | Kasus | Path Storage |
  |---|---|
  | Nomor kontainer hanya satu kunjungan | `legacy-images/<ct_no persis>/<nama_file>` |
  | Nomor kontainer **berulang** (banyak kunjungan) | `legacy-images/<ct_no persis>/ct_<ct_id>/<nama_file>` |
  | Dokumen | `legacy-docs/ct_<ct_id>/<nama_file>` |
  | Invoice Excel | `legacy-invoices/<invoice_id dengan / → _>.xlsx` |

  Folder foto lama tetap berawalan `legacy-images/<ct_no>/` seperti usulan awal. Untuk nomor yang berulang, skrip mengunggah langsung ke subfolder per kunjungan, jadi tidak perlu tahap salin mentah lalu pisah.
- **Memisahkan kunjungan yang berulang:** foto dikaitkan ke kunjungan lewat **daftar nama file di database** (`ct_gambar` untuk masuk, `containerout_images.images` untuk keluar), bukan lewat folder. Jika file dengan nama sama dirujuk oleh beberapa kunjungan (11 nomor kontainer), file fisik yang ada adalah hasil unggahan terakhir. Skrip mengaitkannya ke **kunjungan terbaru** yang merujuk nama itu dan menandai referensi di kunjungan sebelumnya sebagai `tertimpa` di `migration.issues`. Foto lama yang tertimpa tidak dapat dipulihkan dari data ini.
- **Metadata objek:** setiap objek diberi custom metadata `ctId`, `nomorKontainer`, `jenis`, `sumber=legacy`, `sha256`, agar identitas file tetap ada di Storage walau Firestore hilang. Metadata tidak berisi nama customer.
- **Firestore:** `photos.in[]`, `photos.out[]`, `documents[]` (§4.2) diisi hanya untuk objek yang terverifikasi ada. Referensi yang file-nya tidak ada masuk `migration.issues`.
- **Kecepatan:** unggah paralel terbatas (mis. 8 koneksi) supaya tidak membebani hosting; baca dari hosting lewat SSH/rsync ke mesin perantara, bukan lewat HTTP publik. Perhatikan kuota bandwidth hosting.
- **Foto baru** dari aplikasi baru tetap memakai path §5.3 (`containers/<id>/in|out/...`). Foto lama dan baru berdampingan sampai migrasi selesai.

### 9.4 Aturan akses

Bucket tidak publik. Security Rules Storage mengikuti rule Firestore: pegawai sesuai peran; role `customer` hanya boleh membaca file kontainer yang `customerId`-nya sama (diteruskan lewat custom claim, atau akses lewat URL bertanda tangan jangka pendek). Bucket arsip (§9.5) hanya dapat dibaca lewat Admin SDK / akun layanan.

### 9.5 Rencana biaya (paket Blaze)

Cloud Storage untuk Firebase di paket Blaze adalah bucket Google Cloud Storage biasa, jadi **kelas penyimpanan** dapat dipilih. Angka tarif berubah dan bergantung region: **verifikasi di halaman harga resmi Google Cloud Storage dan Firebase sebelum memutuskan.** Yang tetap berlaku: kelas dingin murah per GB tetapi mengenakan biaya baca dan masa simpan minimum.

| Data | Kelas | Alasan |
|---|---|---|
| Foto/dokumen **aktif** (bulan-bulan terakhir, sering dibuka) | **Standard** | Tanpa biaya pengambilan dan tanpa masa minimum |
| Arsip lama (mis. > 12 bulan, jarang dibuka) | **Archive** | Termurah per GB; **masa simpan minimum 365 hari** (menghapus atau mengganti kelas sebelum itu tetap ditagih sisa harinya) dan ada biaya pengambilan per GB |

Rencana:
1. **Dua bucket.** Bucket Firebase default (Standard) untuk foto aktif. Bucket terpisah, mis. `<project>-arsip`, dengan kelas default Archive untuk arsip lama. Bucket kedua tidak otomatis dikelola Firebase Rules, jadi akses lewat Admin SDK/URL bertanda tangan. Aplikasi menampilkan "arsip, perlu diminta" saat membuka foto di sana.
2. **Aturan lifecycle** di bucket aktif: pindahkan objek `legacy-*` dan foto lama ke kelas Archive setelah umur tertentu (mis. 365 hari dari waktu unggah). Karena migrasi mengunggah ulang file lama, "umur" objek dihitung dari saat unggah, bukan tanggal kunjungan. Untuk bulan lama yang jelas sudah arsip, **unggah langsung ke kelas Archive** (set kelas saat unggah) agar tidak membayar Standard dulu.
3. **Jangan hapus objek Archive sebelum 365 hari**, dan jangan memindahkan bolak-balik antar kelas.
4. **Zip bulanan (§9.2)** disimpan di bucket arsip (Archive) sebagai cadangan; cukup satu salinan, tidak digandakan ke Standard.
5. **Perkiraan biaya**: setelah ukuran total `images/`, `docs/`, dan `docs/inv` diketahui, hitung `GB_aktif × tarif_Standard + GB_arsip × tarif_Archive + biaya_operasi (unggah/baca)`. Dari struktur data (±144 ribu foto terkompres ≤ 1 MB) totalnya diperkirakan puluhan GB, sehingga biaya bulanan kemungkinan kecil, tetapi **angka pastinya menunggu ukuran nyata**. Unduhan (egress) ke pengguna dan biaya baca Archive adalah komponen yang paling mudah membengkak.
6. **Anggaran dan peringatan.** Aktifkan penagihan Blaze dengan **budget Cloud Billing** (mis. batas bulanan sedikit di atas perkiraan) dan alert di 50%, 90%, dan 100% ke email pemilik dan pengelola. Budget **hanya memperingatkan, tidak menghentikan** layanan. Jika dibutuhkan batas keras, pasang fungsi pemutus (Pub/Sub dari budget) hanya setelah dipahami risikonya, karena memutus penagihan bisa mematikan aplikasi. Tambahkan juga alert penggunaan Storage dan egress di Cloud Monitoring. Selama migrasi masif, pantau harian.
7. **Hindari biaya tak terduga:** batasi ukuran unggahan di Security Rules, jangan beri akses baca publik, dan cache gambar di klien.

### 9.6 Verifikasi dan penutupan

Per bulan: jumlah file di CSV = jumlah objek di Storage = jumlah entri `photos`/`documents` yang terisi; `sha256` objek cocok; sampel acak 20 foto per bulan dibuka dari aplikasi. Bulan baru dianggap selesai setelah ketiganya cocok. File di hosting baru dihapus setelah seluruh bulan lolos dan zip arsip terverifikasi di tempat kedua, dengan masa tunggu yang disepakati (mis. 90 hari paralel).

### 9.7 Pertanyaan tambahan

- Lokasi pasti folder `images/`, `storage/app/public/ct_docs/`, `docs/`, dan `file_generated/` di hosting, serta ukuran dan jumlah file masing-masing.
- Apakah ada file di luar struktur di atas (mis. unggahan manual lewat cPanel/FTP)?
- Batas usia foto "aktif" (12 bulan?) dan batas anggaran bulanan yang diinginkan.
- Apakah invoice Excel lama perlu dibuka lagi oleh pengguna, atau cukup arsip?

## 10. Arsip backup Excel pencatatan depo (rencana; berkas belum diterima)

**Konteks (keterangan Ega, 16 Des 2026):** depo mencatat di dua tempat: **sistem lama** (yang dipetakan dokumen ini) dan **Excel manual** sebagai backup, karena sistem lama tidak menampung pencatatan yang lebih kompleks. Backup Excel berisi **kontainer masuk dan keluar tahun 2022**. Ega ingin dapat **menelusuri (tracing) kontainer dan nama PT** dari data ini di sistem baru, **dalam bentuk arsip** (hanya baca).

**Aturan repo:** berkas Excel berisi data customer dan nomor kontainer asli, jadi **disimpan di repo privat DEPO-ISL-Legacy, bukan di repo ini**. Dokumen ini hanya akan memuat struktur (nama lembar, nama kolom, tipe), jumlah baris, dan catatan pembersihan, tanpa contoh baris asli.

**Rencana kerja setelah berkas diterima:**
1. Baca struktur tiap lembar: kolom, tipe, baris judul, sel gabungan, format tanggal, kolom turunan/rumus.
2. Bandingkan dengan tabel sistem lama: cakupan tanggal (apakah 2022 ada di sistem lama), kolom yang tidak ada di sistem lama (yang membuat Excel dipakai), dan selisih jumlah kontainer.
3. Usulkan pemetaan kolom Excel → Firestore. **Koleksi arsip terpisah** (mis. `arsipExcel2022/{id}`, hanya baca) dengan field `sumber: excel`, nomor lembar dan baris asal, serta tautan ke `customers`, `truckingVendors`, dan `containers` bila cocok.
4. **Pencarian/tracing**: indeks pencarian per nomor kontainer, nama PT/customer, dan trucking; tampil di portal staf, dan di portal customer hanya untuk entitasnya (`viewerIds`), tanpa angka biaya bila bukan penanggung.
5. **Pembersihan**: nomor kontainer tidak valid, nama PT bervariasi (digabung lewat tabel pemetaan nama), tanggal bertipe teks, duplikat antar-lembar, dan baris yang sama dengan sistem lama (satu kontainer satu catatan, sumber ditandai).
6. Nama PT/vendor trucking dan nama sopir dari Excel memperkaya master vendor (§6.3 dokumen rancangan peran), dengan pencocokan nama dinormalkan.

**Jawaban Ega (16 Des 2026) atas pertanyaan di atas:**
- **Acuan bila berbeda:** tidak ada konflik. Excel **lebih lengkap** karena formulir sistem lama kurang kolom, mis. **vendor/perusahaan trucking pembawa dan kepemilikan angkutannya** (milik forwarder, milik importir, atau pihak ketiga) yang tidak disediakan sistem lama. Excel menjadi sumber untuk penelusuran angkutan; sistem lama tetap sumber untuk data yang hanya ada di sana.
- **Rentang:** Excel dicatat **mulai 2022** (pencatatan pertama; catatan 2021 seharusnya ada tetapi lokasi arsipnya belum diketahui). Diarsipkan dari 2022.
- **Tarif/harga:** seharusnya **tidak ada**. Excel memuat **kegiatan depo** (stripping, bon karcis, bon muat, bon bongkar, bon stripping) yang menjadi acuan rancangan Bon Kegiatan (dokumen rancangan peran §6.4). Bila ternyata ada angka biaya, arsip diperlakukan seperti tagihan (tidak terlihat importir non-penanggung).
- **Dampak ke rencana:** pemetaan kolom Excel harus mencakup `angkutan.kepemilikan`, vendor trucking, dan jenis kegiatan; koleksi arsip menyimpan `sumber: excel` dan tetap hanya baca.

### 10.1 Hasil pembacaan struktur berkas (diterima 16 Des 2026; hanya struktur dan jumlah, tanpa isi baris)

Berkas: satu buku kerja di repo privat dengan **11 lembar**.

| Lembar | Isi | Baris data | Rentang tanggal masuk |
|---|---|---|---|
| `REKAP DATA 2022` | database keluar-masuk | ±6.950 (±6.480 nomor berbeda) | 1 Jan – 31 Des 2022 (keluar sampai Mar 2023) |
| `DATABASE (2)` | database bulanan lama (format lebih awal) | ±2.400 | Des 2021 – Mei 2022 (hampir seluruhnya 2022; **tumpang tindih dengan lembar 2022**, perlu dicek) |
| `REKAP DATA 2023` | idem | ±5.690 (±5.510) | 2023 |
| `DATABASE 2024` (judul di dalam lembar tertulis 2023) | idem | ±5.430 (±5.300) | Mar 2023 – Jan 2025 (kontainer yang masuk 2023 dan keluar 2024 ada di sini) |
| `DATA BASE 2025` | idem | ±5.620 (±5.540) | Nov 2024 – Jan 2026 |
| `DATA BASE 2026` | idem, **masih berjalan** | ±10.130 (±9.320) | Jul 2025 – Des 2026 |
| `ADDRESING` | penempatan kontainer di lapangan 1 (blok, slot, row, tier) | ±300 baris | tidak bertanggal |
| `BON MUAT`, `BON STRIPPING`, `ACC BONGKAR`, `BON BONGKAR MOBIL` | **templat cetak** bon (bukan data); memuat kepala perusahaan, nomor, tanggal, petugas, kontainer, dan baris tanda tangan; berisi nama petugas, **tidak dimigrasikan** | - | - |

**Kolom lembar database** (nama bervariasi antar tahun: `FWDR`/`PWDR`/`TRC`, `PARTY`/`PRTY`, `NO. CONTAINER`, `NO. B/L`, `CONSIGNE`/`IMPORTIR`, `TYPE`, `SIZE`/`UKURAN`, `BB`/`DG`, `TPS ASAL`/`PORT`, `TGL. IN`, `NO POLISI`, `TRUCKING`/`TRCK`, `JAM IN`, `TGL OUT`, `NOPOL`, `JAM OUT`, `Final Duration Days` (rumus `tgl keluar − tgl masuk + 1`), `Deskripsi Barang`/`CARGO`, `STS`, `AJU`, `DEPO`/`LAPANGAN`, `STATUS REVO`, `CATATAN`; hanya 2026: `NO INVOICE`; hanya `DATABASE (2)`: `NO. SEAL`, `STATUS LAYANAN`).

**Pemetaan awal ke Firestore (usulan):**

| Kolom Excel | Arti (terbaca dari nilai/aturan) | Tujuan |
|---|---|---|
| `FWDR` | **kode forwarder** | `pembawaId` (via tabel pemetaan kode → `customers`) |
| `CONSIGNE`/`IMPORTIR` | pemilik barang | `pemilikId` |
| `PARTY` | urutan kontainer dalam satu B/L/pengiriman | `party` |
| `BB`/`DG` | barang berbahaya (Y/N) | `dg` |
| `TPS ASAL` | terminal/pelabuhan asal | `terminalAsal` |
| `NO POLISI` + `TRUCKING` (masuk), `NOPOL` (keluar) | angkutan masuk dan keluar; **`TRUCKING` berupa kode vendor** | `angkutan.masuk/keluar` → `truckingVendors`, `kendaraan` |
| `DEPO`/`LAPANGAN` | **lokasi/lapangan** (nilai: beberapa nama lapangan; bukan jenis layanan) | `lapangan` |
| `STS` | **jenis kontainer** (dikonfirmasi Ega: **I = Import, E = Export, K = Kosong, D = Domestik**) | `jenis` |
| `STATUS REVO` | repo/pemindahan (mis. repoan masuk) dari terminal tertentu | `repo` |
| `AJU` | nomor pengajuan/ aju bea cukai | `aju` |
| `NO INVOICE` (2026) | nomor invoice resmi | `arsipInvoiceNo` (hanya penanda) |
| `ADDRESING` | blok, slot, row, tier | `lokasiPenumpukan` (§rancangan peran #21) |

Catatan pemetaan: **kolom yang tidak ada di sistem lama dan kini terisi di Excel** adalah vendor/kode trucking, kode forwarder terhadap importir, `PARTY`, terminal asal, lapangan, status repo, dan lokasi penumpukan; inilah yang membuat Excel dipakai berdampingan.

**Pembersihan yang terlihat (hitungan, tanpa nilai):**
- Nama kolom dan urutan berbeda tiap tahun; `DATABASE 2024` kehilangan judul kolom `TGL OUT` (kolom ada, judul kosong); judul lembar 2024 tertulis "2023".
- **Satu nomor kontainer muncul lebih dari sekali** per tahun (kunjungan berulang): kunci arsip `nomor + tanggal masuk`; 2022: ±470 baris dengan nomor berulang. Kontainer yang melintasi tahun muncul di dua lembar (mis. masuk 2023, keluar 2024).
- Tanggal kosong atau berisi spasi tak terputus: 2022 ±680 baris `TGL IN` tidak berupa tanggal; ±640 `TGL OUT` kosong/ tak valid (sebagian kontainer belum keluar saat dicatat).
- Variasi nilai: `STS` (`I`, `i`, ` I`, `1`), `DEPO` (huruf besar/kecil, spasi akhir, nilai "FIKTIF (DONE)" 7 baris pada 2023, nilai satu huruf), `TYPE` dengan spasi akhir, `BB` huruf kecil, ukuran `45` (6 baris pada 2026).
- **Kode forwarder dan kode trucking berubah-ubah**: forwarder 33 (2022) → 42 (2023) → 48 (2024) → 56 (2025) → 138 (2026) nilai berbeda; trucking 10–37 nilai. Dugaan penyebab: kode, singkatan, dan ejaan berbeda untuk entitas yang sama; wajib tabel pemetaan kode → entitas yang disusun bersama depo.
- Nomor kontainer valid (4 huruf + 7 angka) 2022: 6.945 dari 6.947 baris; nomor seri ISO belum divalidasi digit pemeriksa.
- **`DATABASE (2)` tumpang tindih dengan `REKAP DATA 2022`** (periode Jan–Mei 2022) dan tidak berisi tahun 2021 selain 3 baris Des 2021; catatan 2021 tetap tidak ada.
- Lembar bon memuat **nama petugas** dan nama customer contoh: tidak dimigrasikan.
- Perbandingan dengan basis data lama (`islogist_isl`): **belum dilakukan**; akan dihitung sebagai irisan `nomor + tanggal masuk` (jumlah saja).
- **Bon bongkar mobil**: templat memuat VIN, nomor mesin, dan warna kendaraan, jadi depo juga menangani **kendaraan bermotor (mobil)**, bukan hanya kontainer. **Dikonfirmasi Ega: pernah, sekarang tidak aktif.** Sistem baru tidak membangun fitur kendaraan; templat bon mobil hanya arsip.

### 10.2 Penyaringan data ganda sebelum diarsipkan (permintaan Ega 16 Des 2026)

**Aturan:** baris dianggap **ganda** bila **nomor kontainer** (dinormalkan: huruf besar, tanpa spasi), **tanggal masuk**, **jam masuk**, dan **importir/consignee** (dinormalkan) **sama**. Satu catatan arsip dibuat per kunci itu.

- **Penggabungan:** bila baris ganda berbeda isinya (mis. baris awal belum berisi tanggal keluar, baris di lembar tahun berikutnya sudah), arsip memakai **nilai terisi** dan, untuk bentrok, **lembar tahun paling baru**; semua sumber disimpan di `sumber: [{lembar, baris}]` dan bentrok dicatat di `catatanPenggabungan`. Tidak ada baris yang dihapus tanpa jejak.
- **Dugaan ganda sebagian** (nomor dan tanggal masuk sama, jam atau importir berbeda) **tidak dibuang otomatis**: ditandai `perluTinjau` karena dapat berupa kunjungan berbeda atau salah ketik. Jumlahnya kecil (lihat di bawah).
- **Hasil hitung percobaan (hanya jumlah, tanpa menyimpan data):**

| Lembar | Baris | Ganda dalam lembar (4 kunci) | Dugaan ganda sebagian |
|---|---|---|---|
| `REKAP DATA 2022` | 6.947 | 0 | 4 |
| `DATABASE (2)` | 2.403 | 0 | 2 |
| `REKAP DATA 2023` | 5.692 | 0 | 1 |
| `DATABASE 2024` | 5.428 | 0 | 0 |
| `DATA BASE 2025` | 5.622 | 0 | 2 |
| `DATA BASE 2026` | 10.132 | 7 (3 baris identik seluruhnya) | 2 |
| **Jumlah baris** | **36.224** | | |
| **Catatan unik setelah penyaringan lintas lembar** | **33.909** | **±2.315 baris ganda dibuang/digabung** | |

- **Ganda lintas lembar** (kunci yang sama di lebih dari satu lembar): **2.308 kunci**, terbesar antara `DATABASE (2)` dan `REKAP DATA 2022` (2.069; lembar bulanan awal 2022 ternyata salinan), antara `DATA BASE 2025` dan `2026` (176), `2024` dan `2025` (69), `2023` dan `2024` (4). Ini kontainer yang tercatat ulang saat pindah tahun atau pada rekap bulanan.
- **Setelah penyaringan Excel**, irisan dengan basis data lama (`islogist_isl`) dihitung dengan kunci yang sama (hanya jumlah), lalu ditandai `adaDiSistemLama`; satu kontainer satu catatan arsip.
- **Aturan yang sama dipakai pada pemuatan sebenarnya** dan skrip disimpan di repo privat (bukan di sini), dengan laporan jumlah masuk, digabung, dan perlu tinjau.

**Menunggu:** penyusunan tabel pemetaan kode forwarder/trucking bersama depo (langkah 3 dan 6 di atas) dan penyaringan data ganda (§10.2).
