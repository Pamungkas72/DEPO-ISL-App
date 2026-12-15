# Rancangan peran akun dan dokumen penerimaan kontainer

Rancangan dari Ega (peran) yang dicek terhadap sistem lama, lalu didesain untuk Firestore. **Rancangan, belum dibangun.** Repo ini publik: tidak ada data customer atau baris data asli; hanya struktur, label, dan nama kolom.

Istilah depo dipakai apa adanya: **krani** (bukan *checker*). Semua teks tampilan dan dokumen tersedia Indonesia dan English (aturan repo). Dokumen selalu terbit atas nama ISL.

## 1. Yang sudah ada di sistem lama

Sumber: kode API Python dan Laravel di repo privat legacy, serta skema database produksi.

| Kebutuhan | Padanan di sistem lama | Kesimpulan |
|---|---|---|
| **Karcis bongkar** | **"Acc Bongkar"**: PDF A5 mendatar, dibuat otomatis saat admin memasukkan kontainer (`container_in`), disimpan per nomor kontainer di `public/files/accbongkar/<ct_no>.pdf`. Isi: kop PT, nomor, tanggal dan waktu cetak, nomor petikemas, DG, ukuran, tipe, nomor polisi, status (export), tujuan, petugas, sopir/customer, nomor B/L, shipper/customer, tanggal in, jenis barang | **Modifikasi dari sini.** Isi dasarnya sudah mirip; belum ada: nomor karcis sendiri, 2 lembar berlabel, kondisi hasil krani, cap shift |
| **Form checklist krani** | Bagian **EIR (Equipment Interchange Receipt, "Pemeriksaan Peti Kemas")** di bawah Acc Bongkar: tabel pemeriksaan + **11 kode kerusakan** (lihat §6.2). Hanya form cetak untuk diisi tangan; **tidak ada checklist digital** | **Modifikasi**: kode kerusakan dipakai ulang, checklist dibuat digital |
| **Bukti penerimaan dengan catatan damage** | **Berita Acara (BA)**: tabel `beritaacara` (`ba_nomor_berita`, `ba_tanggal_berita`, `ba_tempat`, `ba_petugas`, `ba_keterangan`, `ct_no`, `ct_rusak`, `bm_id`, `status in/out`) dan template Excel (judul, hari/tanggal/pukul/tempat, kalimat "setelah dilakukan pengecekan ... IN/Masuk ... posisi ON Chassis, terdapat kerusakan berupa", tabel No. Container/Size/Type/Keterangan, tanda tangan Petugas Lapangan ISL, pihak lain, Supir). BA dibuat otomatis saat foto diunggah dengan flag rusak | **Modifikasi**. Masalah: pada produksi `ba_tempat` kosong di hampir semua baris dan `ba_keterangan` hampir tidak pernah diisi; catatan kerusakan hanya teks bebas tanpa kode, lokasi, atau foto terkait |
| **Relasi forwarder → customer** | **Tidak ada.** Hanya `container.ct_importir` (teks bebas) dan `container.c_client` (kode customer, 1:1 dengan `customer_nama`). Tabel `customer_biaya` tidak punya jenis customer (importir/eksportir/forwarder) dan tidak ada relasi banyak-ke-banyak | **Desain baru** |
| **Shift** | Tidak ada. Tidak ada kolom shift di tabel mana pun | **Desain baru** |

Catatan lain dari legacy:
- Tabel `accbongkar` didefinisikan di kode API tetapi **tidak ada di database produksi**; PDF dihasilkan langsung dari baris `container`. Karena file disimpan per nomor kontainer, kunjungan berikutnya dengan nomor yang sama **menimpa** karcis sebelumnya. Di rancangan baru karcis disimpan per kunjungan.
- Peran lama (`administrator.user_type`): `superadmin`, `master`, `admin`, `krani` (unggah foto), `verify` (unggah dokumen), `invoice`, `customer`. Akun customer terkait ke data hanya lewat kemiripan nama.
- Stempel pembuat dokumen lama hanya nama petugas (`bm_petugas`, `ba_petugas`); tanpa jam shift dan tanpa riwayat perubahan.

## 2. Peran dan hak akses

| Peran | Jumlah | Tugas | Boleh | Tidak boleh |
|---|---|---|---|---|
| **Krani** | 2 (shift) | Terima kontainer, periksa fisik, foto kontainer dan dokumen fisik, catat damage/anomali | Buat dan isi checklist, unggah foto, catat anomali, melihat kontainer yang sedang aktif | Terbitkan karcis, ubah data dokumen impor, koreksi setelah checklist dikunci |
| **Admin** | 2 (shift) | Data dokumen impor (IR, BL, dll), unggah dokumen, terbitkan dokumen | Buat/ubah data kontainer sebelum terbit, terbitkan dan cetak karcis dan bukti penerimaan | Koreksi data setelah terbit, hapus foto/riwayat |
| **Head/Master depo** | 1 | Satu-satunya yang boleh koreksi setelah dokumen terbit | Koreksi dengan alasan wajib dan riwayat, batalkan dokumen, kelola akun, jadwal shift, relasi forwarder | Menghapus riwayat atau stempel |
| **Customer** | per akun | Hanya lihat dan unduh data miliknya | Melihat kontainer, foto, dokumen miliknya; unduh | Mengubah apa pun; melihat data customer lain |

Jenis customer: **importir**, **eksportir**, atau **forwarder**. Forwarder bertindak seperti broker: satu akun forwarder melihat data **beberapa customer** yang dia naungi (§4).

Semua akun **perorangan** (tanpa akun bersama per shift), supaya cap nama bermakna.

## 3. Cap nama, jam, dan shift (24 jam)

Setiap **foto, catatan, entri checklist, penerbitan dan cetak dokumen** distempel:

| Field | Isi | Sumber |
|---|---|---|
| `oleh` | uid akun | Firebase Auth |
| `namaOleh` | nama tampil saat itu (disalin, agar tetap benar bila nama diganti) | profil |
| `waktu` | **waktu server** (`serverTimestamp`), disimpan UTC, ditampilkan WIB | server, **bukan jam HP** |
| `shift` | `{ id, label }` dari jadwal | dihitung server |
| `diambilPada` | (foto) waktu pengambilan dari EXIF atau jam perangkat | klien, hanya informasi |

Aturan shift:
- Shift ditentukan dari **jadwal akun** (`shifts/{tanggal}/…` atau jadwal per akun), bukan hanya dari jam, karena shift malam melewati tengah malam. Tanggal shift = tanggal **mulai** shift.
- Pembentukan stempel dilakukan oleh Cloud Function atau aturan yang memvalidasi bahwa `waktu` adalah waktu server dan `oleh == request.auth.uid`. Klien tidak bisa mengisi sendiri.
- Stempel **tidak dapat diubah** setelah ditulis (Rules melarang `update` pada field stempel).
- Stempel ditampilkan di aplikasi dan dicetak di dokumen. **Tidak dibakar ke piksel foto** (menjaga ketajaman bukti; lihat `docs/aturan-upload-berkas.md`). Hash SHA-256 foto menjaga bahwa berkas tidak berubah.

## 4. Relasi forwarder → customer (desain baru)

**Entitas.** Satu koleksi `customers` dengan field `tipe` (`importir | eksportir | forwarder`) dan `kode` (kode customer; di sistem lama = `c_client`). Forwarder adalah customer bertipe `forwarder`.

**Relasi.** Customer dapat dinaungi nol, satu, atau banyak forwarder; forwarder menaungi banyak customer.

```
customers/{id}
  tipe: importir | eksportir | forwarder
  kode: string
  forwarderIds: [customerId, ...]     // forwarder yang menaungi customer ini
  forwarderBolehLihatInvoice: boolean // default false
  (konfigurasi biaya dari customer_biaya dipertahankan)

users/{uid}
  role: krani | admin | head | customer
  entitasId: customerId | null        // untuk role customer: customer atau forwarder-nya
  aktif: boolean
```

**Akses ke kontainer.** Saat admin mencatat kontainer: `customerId` = pemilik barang. Server mengisi `viewerIds = [customerId, ...forwarderIds milik customer itu]`.

- Customer atau forwarder: `where viewerIds array-contains <entitasId>`; Rules: `request.auth.uid` punya `entitasId` yang ada di `resource.data.viewerIds`.
- Alasan memakai `viewerIds` terdenormalisasi: Firestore Rules tidak bisa memfilter daftar dokumen lewat pembacaan dokumen lain per baris; batas klaim token 1000 byte dan batas `in` 30 menghalangi forwarder dengan banyak customer.
- Konsekuensinya: **bila relasi forwarder berubah, `viewerIds` kontainer lama perlu diisi ulang** oleh fungsi backfill. Perubahan relasi hanya oleh Head, dengan riwayat.
- Dokumen lain (foto, karcis, bukti penerimaan, riwayat) di bawah dokumen kontainer memakai aturan yang sama lewat `get()` ke induknya.
- Invoice dan tarif **tidak** otomatis terlihat oleh forwarder: hanya bila `forwarderBolehLihatInvoice = true` untuk customer itu.

**Data lama.** `container.c_client` dan `customer_nama` dipetakan ke `customers` (1:1, lihat dokumen pemetaan). Tidak ada data forwarder di sistem lama, jadi relasi `forwarderIds` diisi baru oleh Head. Importir yang sebenarnya forwarder harus diidentifikasi manual.

## 5. Alur penerimaan

```
Kontainer tiba di atas sasis
  1. Krani periksa fisik di atas sasis → checklist + foto (6 sisi) + damage/anomali → KUNCI
  2. Admin mendata dokumen impor (IR, BL, dll), unggah dokumen
  3. Sistem menerbitkan KARCIS BONGKAR (memuat hasil krani) → cetak 2 lembar
  4. Manpower alat berat menurunkan kontainer ke penumpukan/open yard (dengan karcis)
  5. BUKTI PENERIMAAN diterbitkan (memuat kondisi dan catatan damage/anomali krani)
Koreksi setelah terbit: hanya Head, dengan alasan dan riwayat
```

Status kontainer: `menunggu_pemeriksaan → diperiksa → dokumen_terdata → karcis_terbit → dibongkar → diterima` (lalu alur keluar dan invoice seperti sistem lama). Urutan langkah 1 dan 2 adalah pertanyaan terbuka #1.

## 6. Dokumen

Semua dokumen: A4 dengan kop/aksen sesuai aturan repo (`CLAUDE.md`), kaki "PT Indo Sukses Logistik · <judul> No. <nomor> · Hal x/n", TTD dan cap di tengah (TTD 100% di bawah, cap 30% di atas), ID/EN, dibagikan lewat tautan bertoken, dan **bertanda tangan elektronik/nama** sesuai keputusan nanti.

### 6.1 Karcis bongkar (*Unloading Ticket*)

| | |
|---|---|
| Sifat | **Operasional** (tanpa kop penuh, hanya aksen), karena dokumen kerja untuk manpower |
| Terbit | Saat admin mendata dokumen impor dan syarat terpenuhi (§5, pertanyaan #1) |
| Syarat | Karcis adalah **syarat menurunkan** kontainer dari sasis ke penumpukan/open yard |
| Nomor | `KB-<YYMMDD>-<urut 4 digit>`, urut dari `counters/` lewat transaksi (tanpa `/` di ID dokumen) |
| Cetak | **2 lembar**: **Lembar 1 untuk manpower alat berat**, **Lembar 2 untuk tanda terima** (pengemudi/pengirim). Nomor sama, label lembar di kaki |
| Cetak ulang | Setiap cetak dicatat (siapa, kapan, shift). Cetak ulang diberi tanda "CETAK ULANG ke-n". Pembatalan hanya Head |

Isi (dasar dari "Acc Bongkar", ditambah kolom baru):

| Bagian | Field | Asal |
|---|---|---|
| Kepala | Nomor karcis, tanggal dan jam (WIB), shift, nama admin penerbit | baru |
| Pemilik barang | Nama customer dan kode | `customer`; `c_client` |
| Kontainer | Nomor kontainer, tipe (DRY/TNK/RF/…), ukuran, FCL/MTY, DG | `ct_no`, `ct_type`, `ct_ukuran`, `ct_type_2`, `ct_dg` |
| Dokumen | Nomor B/L, nomor DO/IR, arah (import/export) | `ct_nomor_bl`, `ct_do`, `ct_ei` |
| Kargo | Jenis barang | `ct_deskripsi` |
| Angkutan | Nomor polisi, sopir, trucking | `ct_nopol_masuk`, `ct_sopir`, `ct_trucking` |
| **Kondisi/kerusakan saat diterima** | Ringkasan hasil krani: baik/ada damage, daftar damage (kode, lokasi), anomali | dari checklist krani (baru) |
| Penumpukan | Lokasi penumpukan (blok/baris), diisi opsional | baru |
| Tanda tangan | Admin, krani, operator alat berat (lembar 1), sopir (lembar 2) | baru |

### 6.2 Form checklist krani (*Receiving Checklist*)

Bukti kondisi kontainer **saat diterima**. Digital di HP krani, bisa dicetak. Dikunci setelah krani menyelesaikan; setelah itu hanya Head yang dapat mengoreksi.

| Seksi | Isi |
|---|---|
| Identitas | Nomor kontainer terbaca sama dengan dokumen? (ya/tidak, foto nomor), ukuran/tipe sesuai, nomor polisi |
| Seal | Ada/tidak, utuh/rusak, nomor seal cocok dengan dokumen (ya/tidak), foto seal |
| Pemeriksaan 6 sisi | Depan, belakang, kiri, kanan, **atas, bawah**: tiap sisi **baik** atau **damage**; satu foto minimal per sisi (standar 6, maksimum 10 per arah) |
| Damage | Untuk tiap damage: **kode kerusakan**, sisi/bagian, ukuran/tingkat (ringan/sedang/berat), foto |
| Kondisi dalam | Lantai, dinding, pintu dan gasket, bau/kebocoran (bila dapat dilihat), kebersihan |
| Anomali | Pilihan: seal rusak/berbeda, nomor kontainer tidak terbaca, kebocoran, label DG tidak sesuai, muatan miring/bergeser, lainnya + catatan bebas |
| Penutup | Hasil: **baik** atau **ada damage/anomali**; stempel krani, jam, shift |

**Kode kerusakan** (diambil dari bagian EIR sistem lama, dijadikan master `damageCodes`):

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

### 6.3 Bukti penerimaan (*Receiving Receipt*)

| | |
|---|---|
| Sifat | **Formal** (kop penuh + bingkai): bisa dipakai sebagai alat bukti |
| Terbit | Setelah checklist krani dikunci dan karcis terbit; satu per kunjungan |
| Nomor | `BP-<YYMMDD>-<urut 4 digit>` |
| Isi | Kepala (nomor, tanggal/jam WIB, shift), pemilik barang, kontainer (nomor, ukuran, tipe, seal), arah, dokumen acuan (B/L, DO, karcis), **kondisi saat diterima**, **tabel damage** (kode, sisi, tingkat, keterangan) dan **anomali** dari krani, pernyataan penerimaan, TTD krani, admin, sopir |
| Halaman 2 | **Lampiran foto**: foto bertanda sisi, dengan cap waktu dan krani, dan hash pendek per foto |
| Bila ada damage | Memuat kalimat berita acara (setara BA sistem lama); BA lama tidak lagi dibuat terpisah (pertanyaan #6) |
| Revisi | Koreksi Head menghasilkan **revisi ke-n**; versi sebelumnya tetap tersimpan dan ditandai "DIGANTI" |

## 7. Model data (usulan)

```
containers/{id}
  ... (lihat dokumen pemetaan)
  status           menunggu_pemeriksaan | diperiksa | dokumen_terdata | karcis_terbit | dibongkar | diterima | ...
  viewerIds        [entitasId...]                   // §4
  checklist        { selesai, hasil: baik|damage, seksi: {...}, stempel }
  damages          [ { kode, bagian, tingkat, catatan, fotoIds[], stempel } ]
  anomali          [ { jenis, catatan, stempel } ]
  karcis           { no, terbitAt, oleh, shift, cetak: [ { ke, oleh, waktu, shift, lembar } ], batal?: {...} }
  penerimaan       { no, terbitAt, oleh, shift, revisi }
containers/{id}/photos/{fotoId}   { path, arah: in|out, sisi, sha256, diambilPada, oleh, namaOleh, waktu, shift, dibatalkan? }
containers/{id}/revisions/{revId} { oleh, namaOleh, waktu, shift, dokumen, field, sebelum, sesudah, alasan }
damageCodes/{kode}                 { en, id }
shifts/{tanggal}/{shiftId}         { label, mulai, selesai, akun: [uid] }
counters/{nama}                    { nilai }
```

Aturan Firestore (garis besar):
- Krani: `create/update` checklist, damages, anomali, foto **selama checklist belum dikunci**.
- Admin: `create/update` data kontainer dan dokumen impor **selama dokumen belum terbit**; menerbitkan karcis/penerimaan lewat fungsi.
- Setelah terbit/dikunci: `update` hanya Head, dan setiap perubahan **wajib** menulis `revisions` (alasan tidak boleh kosong; dijaga fungsi).
- Foto tidak pernah dihapus; Head hanya dapat menandai `dibatalkan` dengan alasan.
- Field stempel tidak dapat diubah oleh siapa pun.
- Customer: `read` bila `viewerIds` memuat `entitasId` miliknya; tidak ada `write`.

## 8. Dampak ke migrasi data lama

- `administrator.user_type` → `users.role`: `krani`→krani, `admin`→admin, `master`/`superadmin`→head, `customer`→customer, `verify` dan `invoice` → lihat pertanyaan #7. Hash password tidak dimigrasikan.
- Kontainer lama tidak punya checklist, karcis, bukti penerimaan, atau shift: field itu `null` dan `legacy: true`. Stempel shift lama tidak dikarang.
- `beritaacara` (2.769 baris) → `damageReports` arsip yang menautkan ke kontainer lewat `bm_id`; tidak diubah menjadi bukti penerimaan baru.
- PDF lama di `public/files/accbongkar/` (per nomor kontainer, tertimpa tiap kunjungan) bersifat turunan; **tidak dimigrasikan** (lihat dokumen pemetaan §9.1).

## 9. Pertanyaan terbuka (dengan rekomendasi)

| # | Pertanyaan | Rekomendasi |
|---|---|---|
| 1 | **Urutan krani dan admin.** Karcis terbit saat admin mendata dokumen, tetapi karcis juga memuat "kondisi/kerusakan saat diterima" yang berasal dari krani. Mana yang lebih dulu? | **Krani memeriksa dulu (di atas sasis), admin mendata dokumen, karcis terbit otomatis dengan hasil krani.** Kerusakan harus tercatat *sebelum* diturunkan agar tidak jadi sengketa. Bila admin lebih dulu: karcis terbit dengan "belum diperiksa" dan hasil krani menyusul di bukti penerimaan. Head dapat menerbitkan lebih awal dengan alasan (darurat) |
| 2 | **Jam shift.** Berapa jam mulai dan selesai, dan berapa shift? | **2 shift × 12 jam**: 07:00–19:00 dan 19:00–07:00 WIB, ditentukan lewat jadwal akun oleh Head; tanggal shift = tanggal mulai |
| 3 | **Format karcis 2 lembar.** | **Satu A4 dibagi dua (A5)** dengan garis potong, label "Lembar 1 — Manpower Alat Berat" dan "Lembar 2 — Tanda Terima", plus kode QR berisi nomor karcis untuk verifikasi. Alternatif: 2 lembar A5 terpisah seperti dokumen lama |
| 4 | **Cap nama/jam/shift pada foto.** Dibakar ke gambar atau metadata? | **Metadata + tampil di aplikasi/PDF, tidak dibakar ke piksel** (menjaga ketajaman bukti). Hash SHA-256 untuk integritas |
| 5 | **Forwarder melihat apa?** Hanya data kontainer atau juga invoice? Berlaku untuk semua customer yang dinaungi? | **Kontainer, foto, dan dokumen: ya. Invoice dan tarif: tidak, kecuali customer mengizinkan** (`forwarderBolehLihatInvoice`, default mati). Relasi dikelola Head, berlaku sejak tanggal ditetapkan, dengan riwayat |
| 6 | **Berita Acara terpisah atau digabung?** | **Digabung ke Bukti Penerimaan** (bagian damage). Satu dokumen, satu nomor `BP-…`. BA lama jadi arsip |
| 7 | **Peran `verify` dan `invoice`** dari sistem lama: dilanjutkan? | **Digabung ke Admin** (`verify`) dan **Head/Admin** (`invoice`). Bila ada orang keuangan terpisah, buat peran `keuangan` nanti, bukan sekarang |
| 8 | **Apa yang boleh dikoreksi Head?** | Semua field data dengan alasan wajib dan riwayat. **Foto tidak dihapus** (hanya dibatalkan dengan alasan), **stempel tidak bisa diubah**, dokumen lama bertanda "DIGANTI" |
| 9 | **Kontainer ekspor** juga memakai karcis bongkar dan checklist yang sama? | **Ya**, satu bentuk dokumen dengan kolom arah (import/export). Aturan lain bila ada |
| 10 | **Lokasi penumpukan** (blok/baris/tier) dicatat? | **Opsional di karcis**, diisi admin atau dilengkapi manpower; master blok dibuat belakangan |
| 11 | **Akun bersama per shift** diizinkan? | **Tidak.** Satu akun per orang agar cap nama berarti |
| 12 | **Pemeriksaan isi kontainer** (dalam) oleh krani saat penerimaan, atau hanya luar? | **Luar wajib (6 sisi), dalam bila pintu dibuka atau kontainer kosong/MTY.** Perlu konfirmasi proses lapangan |
