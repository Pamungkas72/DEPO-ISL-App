# Rancangan peran akun, dokumen penerimaan, dan estimasi tagihan

Fokus dokumen ini **pemetaan**: peran, data, alur, dan relasi ke sistem lama. **Desain cetak (tata letak dokumen) direvisi Ega nanti lewat prototipe**, jadi bagian dokumen di sini hanya menetapkan isi, bukan tampilan. Rancangan, belum dibangun.

Repo ini publik: tanpa data customer atau baris data asli, hanya struktur, label, dan nama kolom. Istilah depo dipakai apa adanya (**krani**, bukan *checker*). Semua teks tampilan dan dokumen tersedia Indonesia dan English. Dokumen selalu terbit atas nama ISL.

**Keputusan Ega (15 Des 2026)** sudah dimasukkan: urutan krani sebelum kontainer turun; form checklist dicetak admin dan ditandatangani driver; karcis bongkar 2 rangkap; shift 09.00–21.00 dan 21.00–09.00 WIB; `verify` digabung ke Admin; invoice diganti **Estimasi Tagihan**. Absensi lintas ISL HUB masih **usulan** (§9).

## 1. Yang sudah ada di sistem lama

| Kebutuhan | Padanan di sistem lama | Kesimpulan |
|---|---|---|
| **Karcis bongkar** | **"Acc Bongkar"**: PDF A5 mendatar, dibuat otomatis saat admin memasukkan kontainer, disimpan per nomor kontainer di `public/files/accbongkar/<ct_no>.pdf`. Isi: kop PT, nomor, tanggal/waktu cetak, nomor petikemas, DG, ukuran, tipe, nomor polisi, status (export), tujuan, petugas, sopir/customer, nomor B/L, shipper/customer, tanggal in, jenis barang | **Contoh dasar** (Ega: "contoh dari legacy"). Belum ada: nomor karcis sendiri, 2 rangkap berlabel, kondisi hasil krani, cap shift |
| **Form checklist** | Bagian **EIR ("Pemeriksaan Peti Kemas")** di bawah Acc Bongkar: tabel pemeriksaan + **11 kode kerusakan** (§7.2). Form cetak untuk diisi tangan, tidak digital | **Modifikasi**: kode kerusakan dipakai ulang, form terbit otomatis dari data krani |
| **Catatan damage/bukti** | **Berita Acara (BA)**: tabel `beritaacara` (`ba_nomor_berita`, `ba_tanggal_berita`, `ba_tempat`, `ba_petugas`, `ba_keterangan`, `ct_no`, `ct_rusak`, `bm_id`, `status in/out`) dan template Excel. Dibuat otomatis saat foto diunggah dengan flag rusak. Pada produksi `ba_tempat` dan `ba_keterangan` hampir selalu kosong; kerusakan hanya teks bebas tanpa kode, lokasi, atau foto terkait | **Modifikasi**: damage terstruktur (kode, lokasi, foto, keterangan) |
| **Forwarder → customer** | **Tidak ada.** Hanya `container.ct_importir` (teks bebas) dan `container.c_client` (kode customer). `customer_biaya` tak punya jenis customer atau relasi banyak-ke-banyak | **Desain baru** (§5) |
| **Shift** | Tidak ada kolom shift di tabel mana pun | **Desain baru** (§4) |
| **Invoice** | `invoice` + `invoice_item` (24 + 88 baris): dihitung manual per daftar `bm_id` dan customer lalu dicetak ke Excel (`docs/inv/`). Tarif dari `harga` dan konfigurasi dari `customer_biaya`; **tidak ada kolom TOP (termin pembayaran)** dan tidak ada status bayar | **Diganti Estimasi Tagihan** (§8). Invoice lama menjadi arsip |
| **Peran** | `administrator.user_type`: `superadmin`, `master`, `admin`, `krani` (foto), `verify` (dokumen), `invoice`, `customer` | Dipetakan di §3 |

Catatan lain:
- Tabel `accbongkar` ada di kode API tetapi **tidak ada di database produksi**; PDF dihasilkan langsung dari baris `container`. File per nomor kontainer **tertimpa** tiap kunjungan baru. Di rancangan baru dokumen disimpan per kunjungan.
- Akun customer lama hanya terkait ke data lewat kemiripan nama.
- Stempel pembuat dokumen lama hanya nama petugas; tanpa jam, shift, atau riwayat perubahan.

## 2. Peran dan hak akses

| Peran | Jumlah | Tugas | Boleh | Tidak boleh |
|---|---|---|---|---|
| **Krani** | 2 (shift) | Periksa kontainer **sebelum diturunkan**; isi data fisik; foto; catat damage atau nyatakan lulus | Buat catatan penerimaan, unggah foto, isi damage | Melihat/mengubah dokumen impor (verify), tarif, estimasi tagihan; terbitkan karcis; koreksi setelah dikunci |
| **Admin** | 2 (shift) | Data dokumen impor (IR, BL, dll), unggah dokumen, cetak form checklist, terbitkan dan cetak karcis | Seluruh akses dokumen impor (**eks-peran `verify`**), cetak, lihat estimasi tagihan | Koreksi data setelah terbit; hapus foto/riwayat; ubah tarif/TOP |
| **Head/Master depo** | 1 | Satu-satunya yang boleh **koreksi setelah dokumen terbit** (dengan riwayat); kelola akun, relasi forwarder, **tarif dan TOP per customer** | Semua akses Admin; koreksi; kelola master | Menghapus riwayat atau stempel |
| **Customer** | per akun | Lihat dan unduh data miliknya, termasuk **estimasi tagihan miliknya** | Baca saja | Mengubah apa pun; melihat data customer lain |

- **Akses dokumen impor/verifikasi: Admin dan Head, tidak untuk Krani** (keputusan Ega).
- Jenis customer: **importir**, **eksportir**, atau **forwarder**. Satu akun forwarder melihat data beberapa customer yang dia naungi (§5).
- Semua akun perorangan.

Pemetaan dari peran lama: `krani`→krani; `admin`→admin; `verify`→**admin**; `master`/`superadmin`→head; `customer`→customer; `invoice`→**dihapus** (finance tidak lagi memakai; estimasi tagihan dikelola Head dan dibaca Admin/customer).

## 3. Cap nama, jam, dan shift (24 jam)

Setiap **foto, catatan, entri damage, penerbitan dan cetak dokumen** distempel:

| Field | Isi | Sumber |
|---|---|---|
| `oleh` | uid akun | Firebase Auth |
| `namaOleh` | nama tampil saat itu (disalin) | profil |
| `waktu` | **waktu server**, disimpan UTC, tampil WIB | server, **bukan jam HP** |
| `shift` | `{ id, label, tanggal }` | §4 |
| `diambilPada` | (foto) waktu dari EXIF/perangkat | klien, informasi saja |

Stempel diisi server (Rules/Cloud Function memvalidasi `oleh == uid`), **tidak dapat diubah**, ditampilkan di aplikasi dan dokumen, dan **tidak dibakar ke piksel foto** (menjaga ketajaman bukti; hash SHA-256 menjaga integritas, lihat `docs/aturan-upload-berkas.md`).

## 4. Shift

Keputusan Ega: **Shift 1: 09.00–21.00 WIB; Shift 2: 21.00–09.00 WIB** (melewati tengah malam).

- **Tanggal shift = tanggal mulai shift.** Pencatatan jam 02:00 tanggal 16 masuk Shift 2 tanggal 15.
- Penentuan shift **tidak hanya dari jam**: dihitung dari jadwal/penugasan akun, supaya pergantian shift yang telat atau lembur tidak salah cap. Sumber jadwal ada dua opsi:
  - **Usulan (§9):** dibaca dari data absensi ISL HUB.
  - **Cadangan (tanpa integrasi):** jadwal di DEPO ISL sendiri, `shifts/{tanggal}/{shiftId}` diatur Head.
- Pencatatan di luar jendela penugasan akun ditandai `shift.luarJadwal: true` dan tetap tersimpan.

## 5. Relasi forwarder → customer (desain baru)

```
customers/{id}
  tipe: importir | eksportir | forwarder
  kode: string                        // di sistem lama = container.c_client
  forwarderIds: [customerId, ...]     // forwarder yang menaungi customer ini
  forwarderBolehLihatTagihan: boolean // default false
users/{uid}
  role: krani | admin | head | customer
  entitasId: customerId | null        // role customer: customer atau forwarder-nya
  aktif: boolean
```

- Saat kontainer dicatat: `customerId` = pemilik barang; server mengisi `viewerIds = [customerId, ...forwarderIds]`.
- Customer/forwarder membaca dengan `viewerIds array-contains <entitasId>`; Rules mencocokkan `entitasId` akun dengan `viewerIds` dokumen. Alasan denormalisasi: Rules tidak bisa memfilter daftar lewat baca dokumen lain per baris; klaim token dibatasi 1000 byte; kueri `in` dibatasi 30.
- Bila relasi forwarder berubah, `viewerIds` kontainer lama diisi ulang oleh fungsi backfill. Perubahan relasi hanya oleh Head, dengan riwayat dan tanggal berlaku.
- **Nama customer yang diisi krani** (forwarder/consignee) mulanya teks/pilihan sementara; admin menautkannya ke `customers` saat mendata dokumen (§6).
- Tidak ada data forwarder di sistem lama; relasi diisi baru oleh Head. Data lama: `c_client`/`customer_nama` → `customers` (1:1).

## 6. Alur penerimaan

```
Kontainer tiba di atas sasis (belum diturunkan)
 1. KRANI isi data fisik: nopol trailer (sarana pengangkut), nomor kontainer, nama customer (forwarder/consignee)
 2. KRANI unggah foto kontainer (standar 6 sisi, maks 10)
 3. Sistem menerbitkan FORM CHECKLIST: 
      - lulus, atau
      - daftar damage: lokasi kerusakan + foto + keterangan
 4. ADMIN mencetak form checklist; driver memegang dan menandatangani
 5. ADMIN mendata dokumen impor (IR, BL, dll) + unggah dokumen
 6. ADMIN menerbitkan dan mencetak KARCIS BONGKAR (2 rangkap)
 7. Manpower alat berat menurunkan kontainer ke penumpukan/open yard (dengan karcis)
Koreksi setelah terbit: hanya Head, dengan alasan dan riwayat
```

Status kontainer: `menunggu_pemeriksaan → foto_diunggah → checklist_terbit → dokumen_terdata → karcis_terbit → dibongkar` (lalu keluar dan estimasi tagihan, §8).

**Krani hanya mengisi data fisik** (nopol trailer, nomor kontainer, customer) dan foto/damage; **tidak** mengisi atau melihat data dokumen impor.

## 7. Dokumen (isi; tata letak menyusul di prototipe)

Aturan umum repo tetap berlaku: A4 sesuai `CLAUDE.md`, ID/EN, tautan bertoken, cap shift pada penerbitan dan cetak.

### 7.1 Karcis bongkar (*Unloading Ticket*)

- **Dicetak admin, 2 rangkap**, berbasis contoh Acc Bongkar legacy. Nomor sama; label rangkap membedakan (usulan: untuk manpower alat berat; untuk tanda terima).
- Terbit saat admin mendata dokumen impor. **Syarat menurunkan** kontainer dari sasis ke penumpukan/open yard.
- Nomor `KB-<YYMMDD>-<urut 4 digit>` dari `counters/` (tanpa `/` pada ID dokumen). Setiap cetak dicatat (siapa, kapan, shift, rangkap ke-n); cetak ulang diberi tanda; pembatalan hanya Head.

| Bagian | Field | Asal |
|---|---|---|
| Kepala | Nomor karcis, tanggal/jam WIB, shift, admin penerbit | baru |
| Pemilik barang | Nama customer dan kode | `customer`; `c_client` |
| Kontainer | Nomor, tipe, ukuran, FCL/MTY, DG | `ct_no`, `ct_type`, `ct_ukuran`, `ct_type_2`, `ct_dg` |
| Dokumen | B/L, DO/IR, arah (import/export) | `ct_nomor_bl`, `ct_do`, `ct_ei` |
| Kargo | Jenis barang | `ct_deskripsi` |
| Angkutan | Nopol trailer, sopir, trucking | `ct_nopol_masuk`, `ct_sopir`, `ct_trucking` |
| **Kondisi/kerusakan saat diterima** | Hasil dari form checklist: lulus, atau ringkasan damage (kode, lokasi) | checklist krani |
| Penumpukan | Lokasi (opsional) | baru |

### 7.2 Form checklist penerimaan (*Receiving Checklist*)

- **Terbit otomatis setelah krani mengunggah foto.** Isi: identitas fisik (nopol trailer, nomor kontainer, customer) dan hasil: **lulus**, atau **daftar damage** dengan **lokasi kerusakan + foto + keterangan**.
- **Dicetak admin, dipegang driver, ditandatangani driver.**
- **Hanya sebagian foto yang tampil di form** (maksimal 6; usulan: semua foto damage + foto nomor kontainer). **Foto lengkap lewat QR** di form ke halaman **lihat dan unduh foto** untuk kunjungan itu.
- Setelah krani menyelesaikan, form **dikunci**; koreksi hanya Head (revisi bernomor, versi lama bertanda "DIGANTI").
- Form ini memuat catatan damage/anomali dari krani, sehingga **berfungsi sebagai bukti penerimaan** (usulan; pertanyaan #1).

Entri damage: `{ kode, lokasi (sisi/bagian), keterangan, fotoIds[], stempel }`. Anomali bebas (mis. seal rusak, nomor tidak terbaca) dicatat sebagai entri bertipe `anomali` dengan keterangan.

**Kode kerusakan** (diambil dari EIR sistem lama, menjadi master `damageCodes`):

| Kode | Inggris | Indonesia |
|---|---|---|
| B | Bent | Bengkok |
| M | Missing | Hilang |
| Br | Broken | Pecah |
| S | Scraped | Tergores |
| H | Hole | Berlobang |
| T | Torn | Robek |
| C | Cut | Terpotong |
| L | Leaking | Bocor |
| D | Dented | Penyok |
| F | Flat | Ringsek |
| O | Bruised | Menggelembung |

### 7.3 Halaman lihat dan unduh foto (tujuan QR)

- Menampilkan foto kunjungan itu (zoom, resolusi penuh) dan tombol **unduh semua (zip)**.
- Akses lewat **token acak bertanda kedaluwarsa** (pendek, tersamar; aturan repo). Tanpa login karena dipakai driver. **Tanpa nama customer** di halaman.
- Pegawai dan customer yang berhak membuka foto yang sama lewat login (tanpa token).

## 8. Estimasi Tagihan (pengganti invoice)

Keputusan Ega: invoice tidak lagi untuk finance. Diganti nama **Estimasi Tagihan** (EN: *Billing Estimate*). **Proforma, bukan dokumen resmi.** Menjadi **invoice resmi yang bisa diunduh setelah terhubung ke ISL HUB**.

- **Dihitung otomatis saat kontainer keluar**, dari **tarif** dan **TOP per customer**. Tarif dan TOP **dikelola Head**.
- **TOP** (termin pembayaran) per customer berbeda-beda: **cash, 14 hari, 30 hari**. Kolom TOP **belum ada di sistem lama** → field baru di `customers`.
- **Customer melihat status miliknya**: **belum jatuh tempo** atau **outstanding**.
- Rumus biaya mengikuti sistem lama (`invoiceController.py`): `storage = lama_hari × h_storage_per_day`; `plugging = lama_hari × h_plugging`; ditambah lolo, shifting, admin, dan CTT/CTC bila stripping. Lama hari = selisih tanggal keluar dan masuk + 1.

```
customers/{id}
  tarifBerlaku: ref(tariffs)...      // tarif per (tipe, ukuran, DG), dikelola Head
  top: { jenis: cash | tempo, hari: 0 | 14 | 30 }   // Head; berlaku sejak tanggal tertentu, dengan riwayat
estimasiTagihan/{id}                 // satu per kontainer yang keluar
  containerId, customerId, tanggalKeluar
  items snapshot: storage, lolo, shifting, plugging, admin, ctt, ctc, total   // snapshot tarif saat itu
  top: { jenis, hari }, jatuhTempo
  status: belum_jatuh_tempo | outstanding | lunas        // turunan tanggal + penanda lunas
  proforma: true
  revisi, oleh/stempel
  invoiceResmi: { nomor, url } | null  // diisi setelah terhubung ke ISL HUB
```

- **Snapshot**: perubahan tarif/TOP tidak mengubah estimasi yang sudah terbit; berlaku untuk kontainer yang keluar sesudah tanggal efektif. Koreksi data kontainer oleh Head setelah keluar menghasilkan **revisi estimasi**, bukan menimpa.
- Customer dan forwarder hanya membaca estimasi miliknya (forwarder hanya bila `forwarderBolehLihatTagihan`).
- Data lama: `invoice` (24) dan `invoice_item` (88) dimigrasikan sebagai **arsip invoice resmi sistem lama** (`invoices` hanya baca), terpisah dari estimasi baru. Status kontainer `invoiced` (88) dipetakan ke "ada arsip invoice", bukan estimasi.
- PPN, materai, dan biaya admin per invoice di sistem lama dihitung pada tingkat invoice (gabungan banyak kontainer); pada estimasi per kontainer hal itu **indikatif atau ditunda ke invoice resmi** (pertanyaan #8).

## 9. Usulan (belum diputuskan): absensi dan akun staf lewat ISL HUB

**Usulan:** identitas staf depo satu, di ISL HUB. Staf login di halaman DEPO ISL dengan **akun ISL HUB**; absensi ditulis ke ISL HUB lewat API mengikuti aturan absensi ISL HUB; shift di DEPO ISL dibaca dari data absensi. **Customer hanya punya akun DEPO ISL.**

### 9.1 Yang sudah ada di absensi ISL HUB (dari dokumen kontrak teknis ISL HUB)
- Absen masuk/pulang lewat Cloud Function (`absenMasuk`, `absenPulang`, region `asia-southeast2`, waktu server Asia/Jakarta), dengan foto selfie ≤ 1 MB, akurasi lokasi dan **zona** (lingkaran koordinat dan radius).
- **Template jadwal** `absensi_template` (`mulai`, `selesai`, `hari[1..7]`, `zonaIds`) dan **penugasan** `absensi_penugasan/{uid}` (satu template per akun). **Shift melewati tengah malam sudah didukung** (masuk setelah 00:00 sebelum jam selesai masuk dokumen tanggal kemarin).
- Dokumen `absensi/{uid}_{tanggal}` dengan status tepat/terlambat/dinas/tidak hadir; hanya ditulis lewat fungsi.
- Penyesuaian yang dibutuhkan untuk depo: dua template shift (09:00–21:00 dan 21:00–09:00) dengan **hari 1–7** (bawaan ISL HUB Senin–Jumat), satu zona depo, dan penugasan per akun.

### 9.2 Cara kerja yang diusulkan
1. **Login:** halaman login DEPO memuat Firebase Auth ISL HUB (app kedua), mendapatkan ID token ISL HUB, lalu memanggil fungsi DEPO `tukarToken`. Fungsi **memverifikasi token** (tanpa rahasia; hanya kunci publik Google dan ID project ISL HUB), mencari/membuat `users/{uid}` di DEPO dan membaca **peran DEPO dari DEPO** (diberi Head), lalu menerbitkan **custom token DEPO** dengan uid yang sama. Peran depo tidak disimpan di ISL HUB.
2. **Absen:** tombol absen di halaman DEPO memanggil fungsi `absenMasuk/absenPulang` ISL HUB dengan token ISL HUB. Aturan (zona, selfie, akurasi, telat) sepenuhnya milik ISL HUB. DEPO tidak menyalin data absensi.
3. **Shift untuk stempel:** ISL HUB menambah satu fungsi baca-saja `absensiStatusSaya` (template, status masuk, tanggal dokumen). DEPO memakainya saat login dan bila perlu saat stempel, untuk mengisi `shift`. Perubahan di ISL HUB dikerjakan di repo ISL HUB, bukan di sini.
4. **Customer** mendaftar dan login di DEPO (Auth DEPO), tanpa menyentuh ISL HUB.

### 9.3 Risiko dan syarat
- **Ketergantungan:** operasi depo 24 jam, jadi gangguan ISL HUB tidak boleh menghentikan penerimaan kontainer. Perlu **akun darurat (break-glass)** lokal di DEPO untuk Head, dengan stempel `shift.manual: true`.
- **Pencabutan akses:** token DEPO yang sudah terbit tetap hidup sampai kedaluwarsa walau akun ISL HUB dinonaktifkan; kendalikan lewat `users.aktif` dan umur sesi pendek.
- **Cakupan serangan:** dua project terhubung; DEPO dipakai customer, ISL HUB internal. Verifikasi token harus ketat (audience, issuer, kedaluwarsa), dan fungsi `tukarToken` dibatasi laju.
- **Rotasi shift:** ISL HUB hanya mendukung **satu template per akun**; bila shift bergantian per minggu, penugasan diganti manual atau ISL HUB perlu jadwal per tanggal.
- **Siapa mengelola** zona, template, dan penugasan depo di ISL HUB (HRD ISL HUB atau Head depo).
- **Cadangan bila tidak disetujui:** akun staf dan jadwal shift sepenuhnya di DEPO ISL (§4 opsi cadangan), tanpa absensi lintas project.

## 10. Model data (usulan ringkas)

```
containers/{id}
  (lihat dokumen pemetaan)
  status        menunggu_pemeriksaan | foto_diunggah | checklist_terbit | dokumen_terdata | karcis_terbit | dibongkar | ...
  viewerIds     [entitasId...]
  fisik         { nopolTrailer, nomorKontainer, customerTeks, customerId|null, stempel }   // diisi krani
  checklist     { hasil: lulus|damage, dicetak: [...], ttdDriver: { diterima, oleh, waktu }, dikunci, stempel }
  damages       [ { kode, lokasi, keterangan, fotoIds[], tampilDiForm, stempel } ]
  karcis        { no, terbitAt, oleh, shift, cetak: [ { ke, oleh, waktu, shift, rangkap } ], batal?: {...} }
containers/{id}/photos/{fotoId}      { path, sisi, sha256, diambilPada, stempel, dibatalkan? }
containers/{id}/revisions/{revId}    { dokumen, field, sebelum, sesudah, alasan, stempel }
containers/{id}/tokenFoto/{token}    { kedaluwarsa, dibuatOleh }
estimasiTagihan/{id}                 (§8)
damageCodes/{kode}  customers/{id}  tariffs/{id}  counters/{nama}  shifts/{tanggal}/{shiftId}   (shifts: hanya opsi cadangan)
```

Rules (garis besar): krani hanya menulis `fisik`, `damages`, foto sebelum dikunci; admin menulis dokumen impor dan menerbitkan; setelah dikunci/terbit hanya Head dan setiap perubahan wajib menulis `revisions` dengan alasan; foto tidak dihapus (hanya `dibatalkan` dengan alasan); stempel tidak bisa diubah; customer baca bila `viewerIds` cocok, tanpa tulis; `tariffs`, `top` hanya Head.

## 11. Dampak ke migrasi data lama

- `users`: peran dipetakan seperti §2; hash password tidak dimigrasikan.
- Kontainer lama tidak punya data fisik krani, checklist, karcis, atau shift: field itu `null` dan `legacy: true`; shift tidak dikarang.
- `beritaacara` (2.769 baris) → `damageReports` arsip, tertaut lewat `bm_id`; tidak diubah menjadi form baru.
- `invoice` dan `invoice_item` → arsip hanya baca (§8). `customer_biaya` → `customers` tanpa `top` (diisi Head sebelum estimasi pertama).
- PDF lama di `public/files/accbongkar/` bersifat turunan dan **tidak dimigrasikan** (dokumen pemetaan §9.1).

## 12. Pertanyaan terbuka (dengan rekomendasi)

Sudah diputuskan Ega dan tidak lagi terbuka: urutan krani dulu; shift 09–21/21–09 WIB; `verify` digabung ke Admin dengan akses Admin dan Head; karcis dicetak admin 2 rangkap; invoice menjadi Estimasi Tagihan dengan TOP per customer; tarif dan TOP oleh Head.

| # | Pertanyaan | Rekomendasi |
|---|---|---|
| 1 | Apakah **form checklist yang ditandatangani driver = bukti penerimaan** (dokumen terpisah dihapus), dan BA lama diarsipkan? | **Ya, satu dokumen** (satu nomor, mis. `CK-…`). Judul menyebut "Checklist / Bukti Penerimaan" bila perlu |
| 2 | Bisakah **karcis terbit sebelum form checklist ditandatangani driver**? | **Tidak.** Admin menandai "TTD driver diterima" (foto/scan opsional) dulu, karena kerusakan harus diakui sebelum kontainer diturunkan. Head dapat menerbitkan lebih awal dengan alasan (darurat) |
| 3 | **Foto di form**: berapa, dan siapa memilih? | **Maksimal 6**, krani menandai; bawaan = semua foto damage + foto nomor kontainer. Sisanya lewat QR |
| 4 | **QR/halaman foto**: masa berlaku dan siapa yang boleh membuka tanpa login? | **Token acak 128-bit, kedaluwarsa 30 hari, tanpa nama customer**, hanya foto kunjungan itu; admin dapat mencabut |
| 5 | **Nama customer yang diisi krani**: bebas atau pilih dari daftar? | **Pilih dari daftar dengan pencarian**; bila tidak ada, teks bebas yang ditandai untuk admin menautkan saat mendata dokumen |
| 6 | **Nopol**: hanya trailer, atau juga kepala truk? | **Trailer wajib, kepala truk opsional** (sistem lama hanya satu kolom nopol, `ct_nopol_masuk`) |
| 7 | **Jumlah rangkap form checklist** (karcis sudah 2) | **2 rangkap**: driver dan arsip depo |
| 8 | **Estimasi Tagihan per kontainer** atau digabung per customer/periode? PPN, materai, admin-per-invoice (premium)? | **Per kontainer**; ditambah ringkasan outstanding per customer. PPN indikatif ditampilkan; **materai dan admin-per-invoice ditunda ke invoice resmi** di ISL HUB (karena bergantung gabungan kontainer) |
| 9 | **Status "outstanding"** diketahui dari mana sebelum pembayaran tersedia di ISL HUB? | **Turunan tanggal**: sampai jatuh tempo = belum jatuh tempo; lewat jatuh tempo tanpa penanda lunas = outstanding. **Head dapat menandai lunas** manual dengan riwayat, sampai ISL HUB menyediakan data pembayaran |
| 10 | **TOP dihitung dari kapan?** Dan arti **cash** | **Dari tanggal kontainer keluar.** Cash = jatuh tempo di hari yang sama |
| 11 | **Forwarder** melihat estimasi tagihan customer yang dia naungi? | **Tidak, kecuali customer mengizinkan** (`forwarderBolehLihatTagihan`, default mati). Kontainer, foto, dan dokumen: ya |
| 12 | **Absensi/akun staf lewat ISL HUB** (§9): disetujui? | **Ya untuk identitas staf dan absensi**, dengan akun darurat lokal untuk Head. Bila tidak: jadwal shift mandiri di DEPO (§4 cadangan) |
| 13 | Wajibkah **absen masuk (di ISL HUB) sebelum bisa mencatat** di DEPO? | **Ya untuk krani dan admin** (stempel shift bergantung padanya); Head dikecualikan. Pencatatan di luar jadwal ditandai `luarJadwal` |
| 14 | **Rotasi shift**: ISL HUB hanya 1 template per akun | **Awalnya penugasan manual oleh HRD** saat rotasi (staf sedikit). Tambah jadwal per tanggal di ISL HUB bila rotasi sering |
| 15 | **Siapa mengelola zona dan penugasan shift depo** di ISL HUB | **HRD ISL HUB** (sudah ada); Head depo hanya membaca |
| 16 | **Kontainer ekspor** memakai karcis dan checklist yang sama? | **Ya**, satu bentuk dengan kolom arah (import/export) |
| 17 | **Lokasi penumpukan** (blok/baris/tier) dicatat? | **Opsional di karcis**; master blok dibuat belakangan |
| 18 | **Koreksi Head**: apa yang boleh? | Semua field data dengan alasan wajib dan riwayat. **Foto tidak dihapus** (dibatalkan dengan alasan); **stempel tidak bisa diubah**; dokumen lama bertanda "DIGANTI" |
