# Rancangan peran akun, dokumen penerimaan, dan estimasi tagihan

Fokus dokumen ini **pemetaan**: peran, data, alur, dan relasi ke sistem lama. **Desain cetak (tata letak dokumen) direvisi Ega nanti lewat prototipe**, jadi bagian dokumen di sini hanya menetapkan isi, bukan tampilan. Rancangan, belum dibangun.

Repo ini publik: tanpa data customer atau baris data asli, hanya struktur, label, dan nama kolom. Istilah depo dipakai apa adanya (**krani**, bukan *checker*). Semua teks tampilan dan dokumen tersedia Indonesia dan English. Dokumen selalu terbit atas nama ISL.

**Keputusan Ega (15 Des 2026)** sudah dimasukkan: urutan krani sebelum kontainer turun; form checklist dicetak admin dan ditandatangani driver; karcis bongkar 2 rangkap; shift 09.00–21.00 dan 21.00–09.00 WIB; `verify` digabung ke Admin; invoice diganti **Estimasi Tagihan**; form checklist = bukti penerimaan; karcis tidak terbit sebelum driver tanda tangan; aturan outstanding dan tanggapan customer (§8). Integrasi finance ISL HUB berupa **rencana** (§8.2).

**Keputusan Ega (16 Des 2026)** sudah dimasukkan: dua dokumen ditandatangani driver di meja admin (form checklist, lalu karcis bongkar yang juga serah terima dokumen dan pernyataan titip); **tanpa foto KTP sopir**, cukup nama dan nomor WhatsApp sopir; forwarder = agregator dan **penanggung tagihan per kontainer** (satu importir dapat ditangani beberapa forwarder); forwarder selalu melihat tagihan kontainer yang dia bawa; semua akun staf wajib absen sesuai tanggal dan shift, **akun DEPO tidak harus punya akun ISL HUB** (hanya rekap absensi masuk ISL HUB); portal login satu desain dengan ISL HUB, dengan pilihan "pintu"; notifikasi WhatsApp ke sopir **ditunda** (mulai dari halaman QR di karcis); rekap email customer/forwarder 2 kali sehari (§6.2, §9).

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
| **Owner** (pemilik) | 1+ | Pemegang tertinggi: lihat semua; **satu-satunya yang menyetujui penghapusan** (§2.1); kelola akun semua peran | Semua akses Admin Pusat; putuskan `ajuanHapus` | Tidak ada batas selain stempel/riwayat yang tidak bisa diubah |
| **Admin Pusat** (tangan kanan owner) | 1–2 | Kelola akun semua peran, **tarif dan TOP**, pengaturan; lihat semua data | Semua akses Head; kelola kontrak/tarif; **ajukan penghapusan** | **Menghapus langsung** (hanya mengajukan ke Owner) |
| **Kepala Depo** (`head`) | 1+ | Operasional depo dan **koreksi setelah dokumen terbit** (dengan riwayat); kelola akun krani/admin depo, relasi forwarder, PIC | Semua akses Admin depo; koreksi; kunci/batalkan foto | Ubah tarif/TOP; menghapus langsung |
| **Krani** | 2 (shift) | Periksa kontainer **sebelum diturunkan**; isi data fisik; foto; catat damage atau nyatakan lulus; **proses gate-out** (scan kode, foto nopol/trailer, catat nama dan WhatsApp sopir) | Buat catatan penerimaan, unggah foto, isi damage | Melihat/mengubah dokumen impor (verify), tarif, estimasi tagihan; terbitkan karcis; koreksi setelah dikunci |
| **Admin depo** | 2 (shift) | Data dokumen impor (IR, BL, dll), unggah dokumen, cetak form checklist, terbitkan dan cetak karcis; **buat permintaan keluar atas nama customer** (masa transisi WhatsApp) | Seluruh akses dokumen impor (**eks-peran `verify`**), cetak, lihat estimasi tagihan | Koreksi data setelah terbit; hapus foto/riwayat; ubah tarif/TOP |
| **Customer** | per akun | Lihat dan unduh data miliknya, termasuk **estimasi tagihan miliknya**; **minta pengambilan kontainer** (§6.1); beri tanggapan tagihan (§8.1) | Baca; buat permintaan keluar dan tanggapan | Mengubah data kontainer atau dokumen; melihat data customer lain |

- **Akses dokumen impor/verifikasi: Admin dan Head, tidak untuk Krani** (keputusan Ega).
- Jenis customer: **importir**, **eksportir**, atau **forwarder** (agregator). Forwarder melihat kontainer dan tagihan **yang dia bawa**, bukan semua kontainer importirnya (§5).
- **Wajib absen: Kepala Depo, Admin Depo, Krani** sesuai tanggal masuk dan shift (§9). **Pemilik dan Admin Pusat dibebaskan** (bekerja di luar depo; absen mereka lewat ISL HUB) (keputusan Ega 17 Des 2026). Admin Pusat menjadi penghubung depo ke Pemilik (tim business development).
- Semua akun perorangan.

- **Hierarki (keputusan Ega 17 Des 2026): Pemilik (`owner`) > Admin Pusat (`admin_pusat`) > Kepala Depo (`head`) > Admin Depo (`admin`) > Krani (`krani`)**; Customer terpisah. Nilai `role` di `users/{uid}`: `owner`, `admin_pusat`, `head`, `admin`, `krani`, `customer`. **Head** dipegang kepala depo yang ditunjuk (bukan Ega). Akun konsol Firebase tidak sama dengan akun aplikasi.

### 2.1 Penghapusan lewat persetujuan Owner

- **Tidak ada peran yang menghapus langsung dari klien** (Rules: `delete: false` untuk semua, termasuk Owner). Penghapusan nyata dilakukan **Cloud Function** setelah Owner menyetujui.
- Yang dapat diajukan hapus: akun dan master data; kontainer salah input (tanpa foto); foto (alat bukti); estimasi tagihan dan dokumen terbit.
- **Pengaju: semua peran staf kecuali customer.** Dokumen `ajuanHapus/{id}`: `target`, `jenis`, `alasan` (min. 10 karakter), `pengaju`, `status` (`menunggu` → `disetujui`/`ditolak`), `waktu` server. Pengaju hanya melihat ajuannya sendiri; Head ke atas melihat semua.
- **Hanya Owner** mengubah status (menyetujui/menolak, dengan `diputuskanOleh`, `diputuskanPada`, `catatan`).
- **Notifikasi Owner: lonceng di aplikasi** (`notifikasi/{uid}/pesan/{id}`; sejak 28 Des 2026 klien hanya membaca, tanda dibaca kelak lewat fungsi) **+ email langsung tiap ajuan** (Cloud Function).
- Setiap penghapusan yang disetujui dicatat (siapa mengajukan, siapa menyetujui, alasan) dan tidak dapat diubah.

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
  - **Keputusan Ega (§9):** dari **absensi DEPO sendiri** (absen masuk pada tanggal dan shift tertentu); rekap absensi diteruskan ke ISL HUB. Operasi depo tidak bergantung pada ISL HUB untuk menentukan shift.
  - Jadwal/penugasan shift: `shifts/{tanggal}/{shiftId}` diatur Head.
- Pencatatan di luar jendela penugasan akun ditandai `shift.luarJadwal: true` dan tetap tersimpan.

## 5. Forwarder, importir/eksportir, dan penanggung tagihan (desain baru)

Keputusan Ega: **forwarder bersifat agregator.** Contoh: forwarder A berkontrak tarif depo dengan ISL dan menyebut 10 importir; bila kontainer importir itu masuk, **tagihan menjadi tanggung jawab forwarder A**. Sebaliknya satu importir dapat ditangani **3 forwarder**: tagihan jatuh ke masing-masing forwarder **per nomor kontainer**. Karena itu relasinya **banyak-ke-banyak** dan pembawa dicatat **per kontainer**, bukan per customer.

```
customers/{id}
  tipe: importir | eksportir | forwarder
  kode: string                        // di sistem lama = container.c_client
  importirIds: [customerId, ...]      // khusus forwarder: importir/eksportir yang didaftarkan
  top, tarif                          // kontrak; untuk forwarder berlaku bagi semua kontainer yang dia bawa (§8)
users/{uid}
  role: krani | admin | head | customer
  entitasId: customerId | null        // role customer: importir/eksportir atau forwarder
  aktif: boolean
containers/{id}
  pemilikId        // importir/eksportir (pemilik barang)
  pembawaId        // forwarder yang membawa masuk; null bila customer membawa sendiri
  penanggungId     // = pembawaId ?? pemilikId  -> penanggung Estimasi Tagihan, sumber tarif dan TOP
  viewerIds        // = [pemilikId, pembawaId]  (tanpa forwarder lain milik importir yang sama)
```

- Server mengisi `penanggungId` dan `viewerIds` saat admin menautkan kontainer. **Forwarder B tidak melihat kontainer yang dibawa forwarder A**, walau importirnya sama.
- **Importir/eksportir** (bila punya akun) melihat **kontainer** atas nama PT-nya (nomor, status, foto, dokumen), termasuk yang dibawa forwarder. **Forwarder** melihat kontainer dan **tagihan** yang dia bawa (keputusan Ega: selalu). **Importir tidak pernah melihat tagihan, tarif, atau angka biaya kontainer yang ditanggung forwarder** (keputusan Ega 16 Des): forwarder berkontrak harga dengan ISL, lalu menagih importirnya dengan angka yang sudah di-markup, jadi angka ISL tidak boleh terlihat importir. Akun importir dibuat hanya bila diminta; bila dia sendiri penanggung, tagihannya terlihat.
- **Larangan lebih luas dari estimasi:** angka biaya tidak boleh bocor lewat kanal lain: portal, **email rekap (§6.2)**, halaman QR/sopir (§7.3), dan dokumen yang dilihat importir memuat **nol angka biaya**. Rules/Function menyaring field biaya untuk akun yang bukan penanggung, dan koleksi `estimasiTagihan` tidak dapat dibaca importir pemilik.
- **Gate-out kontainer yang dibawa forwarder: satu pintu** (keputusan Ega 16 Des). Hanya penanggung tagihan (forwarder pembawa) yang meminta pengeluaran, lewat portal atau menginformasikan ke staf depo. Importir yang ingin mengeluarkan **meminta forwarder-nya dulu, lalu forwarder yang menghubungi depo**. Tidak ada fitur izin pengeluaran dari forwarder ke importir; permintaan importir untuk kontainer yang dibawa forwarder **ditolak server**. Alasannya: mencegah sengketa di lapangan.
- Customer/forwarder membaca dengan `viewerIds array-contains <entitasId>`; Rules mencocokkan `entitasId` akun dengan `viewerIds` dokumen. Alasan denormalisasi: Rules tidak bisa memfilter daftar lewat baca dokumen lain per baris; klaim token dibatasi 1000 byte; kueri `in` dibatasi 30.
- Pembawa dan pemilik diisi **krani** (pilih dari daftar dengan pencarian; teks sementara bila belum ada) dan **ditautkan admin** saat mendata dokumen. Bila pemilik tidak ada di `importirIds` forwarder pembawa, sistem **memperingatkan** dan Head memutuskan (pertanyaan #31).
- Perubahan pembawa/pemilik setelah kunci hanya oleh Head dengan riwayat; `viewerIds` dan estimasi ikut direvisi (bukan ditimpa).
- Tidak ada data forwarder di sistem lama; `importirIds` diisi baru oleh Head. Data lama: `c_client`/`customer_nama` → `customers` (1:1); kontainer lama `pembawaId = null`.
## 6. Alur penerimaan

```
Kontainer tiba di atas sasis (belum diturunkan)
 1. KRANI isi data fisik: nopol trailer (sarana pengangkut), nomor kontainer, nama customer (forwarder/consignee)
 2. KRANI unggah foto kontainer (standar 6 sisi, maks 10)
 3. Sistem menerbitkan FORM CHECKLIST: 
      - lulus, atau
      - daftar damage: lokasi kerusakan + foto + keterangan
 4. ADMIN (di meja admin) mencetak FORM CHECKLIST; driver menandatangani DOKUMEN 1
    (admin menandai "TTD driver diterima"); catat nama + nomor WhatsApp sopir
 5. ADMIN mendata dokumen impor/ekspor (IR, BL, dll) + unggah dokumen; tautkan pemilik + pembawa (§5)
 6. ADMIN menerbitkan dan mencetak KARCIS BONGKAR (2 rangkap)
      -> TIDAK BOLEH terbit sebelum langkah 4 selesai.
         Tidak ada izin darurat Kepala Depo (dicabut Ega 17 Des 2026); Owner punya akses penuh. Karcis juga ditahan bila nomor dokumen krani dan admin tidak cocok.
    Karcis = serah terima dokumen impor/ekspor + pernyataan setuju dititip di depo (storage);
    driver menandatangani DOKUMEN 2 (admin menandai "TTD karcis diterima")
 7. Manpower alat berat menurunkan kontainer ke penumpukan/open yard (dengan karcis yang sudah ditandatangani)
Koreksi setelah terbit: hanya Head, dengan alasan dan riwayat
```

**Urutan diperbarui (keputusan Ega, 17 Des 2026, komentar prototipe):** foto diunggah → checklist krani terbit → admin memeriksa dokumen fisik dan nomor dokumen (bila ada) → admin menerbitkan form checklist dan karcis bongkar → dicetak lalu ditandatangani (sebagian dipegang depo, sebagian sopir, sebagian operator alat berat/restrictor sebagai karcis ACC bongkar) → diturunkan. Ini menggantikan urutan lama "TTD form checklist dulu, baru karcis"; siapa menandatangani dokumen yang mana masih dikonfirmasi.

Status kontainer sebelum keluar: `menunggu_pemeriksaan → foto_diunggah → checklist_terbit → ttd_driver_diterima → dokumen_terdata → karcis_terbit → karcis_ttd_diterima → dibongkar` (lalu keluar lewat §6.1 dan estimasi tagihan, §8). Mendata dokumen (admin) boleh berjalan paralel dengan penandatanganan, tetapi `karcis_terbit` mensyaratkan `ttd_driver_diterima` atau izin darurat Head, dan kontainer baru diturunkan setelah `karcis_ttd_diterima`.

**Krani hanya mengisi data fisik** (nopol trailer, nomor kontainer, customer) dan foto/damage; **tidak** mengisi atau melihat data dokumen impor.

### 6.1 Pengambilan kontainer / gate-out (disetujui Ega)

Tujuan: ringan bagi customer, aman lewat **kode dari akun customer + foto di gerbang**, bukan formulir panjang.

```
CUSTOMER / FORWARDER (portal)
 1. Lihat daftar kontainernya (yang masih di depo), centang 1..n kontainer, klik "Keluarkan"
    Nopol dan nama sopir boleh diisi, boleh kosong (tidak memblokir)
 2. Sistem menerbitkan SATU permintaan: 1 QR + 1 kode pendek (mis. 6 huruf) untuk semua kontainer yang dipilih
 3. Customer membagikan kode (mis. ke grup WhatsApp vendor); siapa pun sopirnya
GERBANG (krani)
 4. Krani scan QR / ketik kode -> melihat customer + daftar kontainer permintaan itu
 5. Per kontainer yang keluar: krani foto nopol dan trailer, catat nama dan nomor WhatsApp sopir bila belum terisi
    Semua dicap akun, jam, shift. Estimasi Tagihan terbit saat kontainer keluar (§8)
 6. Kode berlaku sampai SEMUA kontainer di dalamnya keluar, atau customer membatalkan
```

- **Permintaan** `permintaanKeluar/{id}`: satu permintaan = banyak kontainer; tiap kontainer berstatus `menunggu | keluar | batal`; permintaan `aktif | selesai | dibatalkan`. Keluar sebagian diperbolehkan; kode tetap berlaku untuk sisanya.
- **Kode**: 6 huruf besar tanpa karakter yang mudah tertukar (tanpa I dan O), unik di antara permintaan aktif (dijaga transaksi lewat `kodeIndeks/{kode}`). Kode **hanya dapat diselesaikan oleh staf yang login** (krani/admin/head), tidak lewat halaman publik. Pencarian kode dibatasi laju. Kode yang bocor tidak berguna tanpa krani di gerbang, dan customer dapat membatalkannya kapan saja.
- **Siapa boleh meminta (keputusan Ega 16 Des):** hanya **penanggung tagihan** kontainer (`penanggungId`). Permintaan atas kontainer yang dibawa forwarder oleh importir **ditolak server** (tanpa mekanisme izin; alur satu pintu lewat forwarder, §5). Kontainer yang dibawa importir sendiri: importir yang meminta.
- **Forwarder** dapat membuat permintaan untuk kontainer yang `penanggungId`-nya dia. Sistem memvalidasi di server bahwa tiap kontainer: ada di depo, milik/terlihat oleh pembuat, dan belum termasuk permintaan aktif lain.
- **Masa transisi lewat WhatsApp**: customer belum perlu mengubah kebiasaan. **Admin membuat permintaan atas nama customer** dari pesan grup WhatsApp, **hanya bila dikirim dari nomor PIC yang terdaftar** (admin mencocokkan nomor pengirim dengan daftar PIC customer). Tercatat siapa pembuatnya (`dibuatOleh`, `sumber: whatsapp_admin`, `picId`) dan tangkapan layar pesan bila diunggah (opsional). Admin lalu **membalas kode ke grup**. Nomor telepon PIC adalah data pribadi: disimpan di Firestore pada `customers/{id}/pic/{picId}` dan hanya terbaca Admin/Head, **tidak masuk repo**.
- **Foto gerbang** disimpan bersama foto kontainer: `containers/<id>/out/…`. **Tidak ada foto KTP sopir** (keputusan Ega). Yang dicatat: nama dan **nomor WhatsApp sopir**. Nomor telepon adalah data pribadi: hanya terbaca Admin dan Head, tidak tampil ke customer lain, tidak ikut zip/QR foto. **Data sopir dan trucking dikumpulkan sebagai master referensi (§6.3), tidak dihapus otomatis** (keputusan Ega 16 Des).
- **Customer cash dengan estimasi belum lunas**: **hanya peringatan ke krani, tidak memblokir; Head yang memutuskan** (keputusan Ega). Peringatan ditampilkan saat krani membuka permintaan; krani tetap dapat meneruskan keluar, atau Head dapat menahannya dengan alasan. Detail kapan peringatan muncul: pertanyaan #26.
- **Bon muat sistem lama** (dibuat saat keluar, berisi tujuan, petugas, sopir, nopol keluar) tetap dihasilkan dari data gate-out ini, dengan stempel akun, jam, dan shift.

```
permintaanKeluar/{id}
  customerId (pemilik; atau dipilih dari customer yang dinaungi forwarder)
  dibuatOleh { uid, peran, namaOleh }, sumber: portal | whatsapp_admin, picId|null, lampiranWa|null
  kode, status: aktif | selesai | dibatalkan
  items: [ { containerId, status: menunggu | keluar | batal } ]
  nopol?, sopir?                      // opsional dari customer
  dibatalkanOleh?, alasan?, waktu...
containers/{id}.keluar
  { permintaanId, nopol, nopolTrailer, sopir, waSopir, fotoNopolId, fotoTrailerId, stempel }
kodeIndeks/{kode}                     // keunikan kode aktif
customers/{id}/pic/{picId}            // nama, telepon (sensitif), aktif
```

### 6.2 Notifikasi

**Ke sopir (WhatsApp) ditunda.** Keputusan Ega: mulai dari tautan/QR di karcis (§7.3). Nomor WhatsApp sopir dicatat saat penerimaan dan gate-out, dengan pernyataan persetujuan di karcis (§6.3). Tahap berikutnya: pesan otomatis berisi ucapan terima kasih, tautan foto, unduhan bukti penerimaan, cara pengambilan, lokasi depo, kontak admin, dan ajakan rekomendasi; promosi hanya bila sopir setuju.

**Ke customer/forwarder (email), rekap terjadwal:**
- Dikirim **2 kali sehari pada 09.00 dan 21.00 WIB** (batas shift), **hanya bila ada kejadian**: kontainer masuk atau keluar sejak rekap sebelumnya.
- Isi: daftar kontainer (nomor, hanya ke penerima terdaftar), waktu, status (masuk, hasil checklist, keluar), dan tautan ke portal (perlu login). Tanpa lampiran; foto dibuka di portal.
- **Forwarder menerima rekap gabungan** kontainer yang dia bawa; importir/eksportir menerima kontainer miliknya (§5).
- Daftar penerima email per customer; tersedia tautan berhenti berlangganan. Penyedia email dan pengelolaan penerima: pertanyaan #38.
- Pelaksanaan: Cloud Function terjadwal 2x sehari; log `notifikasi/{id}` (penerima, jendela waktu, jumlah kejadian) tanpa isi email. Bila gagal kirim, dicoba lagi pada jadwal berikutnya tanpa menggandakan.


### 6.3 Master sopir dan vendor trucking (aset data; keputusan Ega 16 Des)

Tujuan Ega: setiap truk yang masuk depo menambah **kekayaan data**: nomor sopir, **nama PT/vendor trucking** yang dipakai importir atau forwarder, dan **nama pengurusnya**. Data ini menjadi **referensi vendor untuk Master Rate ISL HUB**, supaya divisi trucking ISL dapat mencari vendor saat ada shipment. (Pemanfaatan di ISL HUB berupa rencana; repo ISL HUB tidak diubah.)

```
truckingVendors/{id}
  nama, namaNormal (huruf kecil, tanpa tanda baca/PT/CV, untuk pencocokan)
  pengurus: [ { nama, telepon } ]        // PIC vendor; telepon = data pribadi
  aktif, sumber: legacy | depo           // legacy = dari tabel trucking lama
  pertamaTercatat, terakhirTercatat, jumlahKunjungan
  dipakaiOleh: [ { customerId, jumlah } ] // forwarder/importir yang memakainya (dihitung server)
sopir/{id}
  nama, waNormal (E.164), vendorId, nopolSeringDipakai: [..]
  persetujuanPesan: { diberikan, waktu, versiTeks }
  pertamaTercatat, terakhirTercatat, jumlahKunjungan
kendaraan/{id}                          // nopol dinormalkan; pasangan sopir+kendaraan dikenali dari riwayat
  nopol, jenis(kepala|trailer), sopirIds: [..], vendorId, terakhirTercatat
containers/{id}.fisik/.keluar   -> sopirId, kendaraanId, vendorId, vendorTeks (teks bebas bila belum ada)
```

- **Dicatat satu kali, selanjutnya riwayat** (keputusan Ega 16 Des): staf tidak mengetik ulang data yang sudah ada. Saat mengisi, staf mencari **nopol, nomor WhatsApp, atau nama sopir** dari riwayat; bila pasangan **sopir + nopol** sudah dikenal, sistem **mengisi otomatis** nama sopir, nomor, vendor trucking, dan pengurus, dan staf hanya mengonfirmasi (kunjungan baru hanya menyimpan referensi `sopirId`, `kendaraanId`, `vendorId`, bukan salinan data). Data baru dicatat hanya bila belum ada: sopir baru, kendaraan baru, pasangan baru, atau vendor baru (dibuat bila tidak ada hasil pencocokan, ditandai untuk ditinjau). Bila data berbeda dari riwayat (mis. nomor sopir berubah), staf memilih **perbarui** (riwayat perubahan tersimpan) atau **catat sebagai orang lain**. Duplikat dicegah lewat nomor WhatsApp dinormalkan dan nopol dinormalkan (huruf besar, tanpa spasi).
- **Data lama**: tabel `trucking` (11 baris) dan `ct_sopir`/`ct_trucking` menjadi **benih** master (nama vendor dan nama sopir saja; sopir lama tanpa nomor). **Backup Excel pencatatan depo** (kontainer masuk/keluar 2022, menyusul dari Ega) juga menjadi sumber benih, setelah strukturnya diperiksa (lihat dokumen pemetaan: arsip Excel).
- **Akses**: Admin dan Head membaca/menulis; **customer dan forwarder tidak melihat master**.
- **Ke ISL HUB (rencana; keputusan Ega 16 Des):** yang dibagikan adalah **identitas kontak**: nama PT/vendor trucking, nama pengurus, dan **nomor sopir**, supaya ISL punya **kontak awal** untuk membangun kerja sama. Nomor sopir ikut dibagikan karena sebagian pelaku trucking **perorangan, bukan perusahaan**. **Akses di ISL HUB: akun master dan admin ISL HUB** (hanya baca, tercatat siapa membuka data apa, tanpa ekspor massal). Data ini **bukan vendor resmi**: bila jasanya dipakai ISL, vendor **harus didaftarkan** di ISL HUB sesuai kelengkapan dokumen vendor di sana. Teks persetujuan di karcis menyebut tujuan ini (#39, #45).
- **Tujuan nomor sopir (keputusan Ega 16 Des):** (1) **kontak bila ada masalah pada kontainer**, untuk membuat **Berita Acara/kronologi**; (2) kontak awal kerja sama oleh ISL (di atas). Karena tujuan 1 operasional, **nomor sopir wajib dicatat saat penerimaan**. Bila sopir tidak punya atau menolak memberi nomor, admin mencatat alasan dan **kontak pengganti** (pengurus vendor trucking atau nomor kantor) dan Head diberi tahu; penerimaan tidak diblokir.
- **Persetujuan:** pernyataan singkat di karcis (nomor dicatat depo, dipakai untuk menghubungi bila ada masalah kontainer, dan dapat dihubungi ISL untuk kerja sama); **tanda tangan sopir pada karcis = persetujuan** (redaksi: pertanyaan #39).
- **Permintaan hapus (Ega):** sopir meminta lewat admin depo; **identitas (nama, nomor) dikosongkan/dianonimkan, riwayat kunjungan dan catatan kontainer tetap utuh** sebagai bukti. Salinan di ISL HUB ikut dihapus lewat penanda penghapusan. Tidak ada penghapusan otomatis berdasarkan waktu.
- **Perlindungan data pribadi**: akses terbatas, jejak akses, dan perlu dikonfirmasi terhadap ketentuan perlindungan data pribadi sebelum rilis.
- **Kualitas**: nama vendor ganda dan salah ketik wajib digabung oleh Head (alat gabung dengan riwayat); nomor tidak valid ditolak saat input.

### 6.4 Kegiatan depo dan Bon Kegiatan (keputusan Ega 16 Des; rancangan)

Selain penerimaan dan pengeluaran, depo melakukan **kegiatan** yang menimbulkan tagihan. Acuannya lini bisnis Depo di ISL HUB (nama dan satuan saja; angka tarif tidak disalin ke sini) dan catatan Excel depo (bon karcis, bon muat, bon bongkar, bon stripping).

| Kelompok | Kegiatan (dari lini Depo ISL HUB) | Satuan tagih |
|---|---|---|
| Storage | Storage dry, DG, reefer, empty | per hari |
| Handling | LOLO full, LOLO empty, **depo shifting**, plugging dan monitoring reefer, PTI, timbangan, sewa forklift/reach stacker, fee administrasi | per kontainer / per hari / per jam / per dokumen |
| Stripping / stuffing | Container to truck, container to container, **rework/behandle**, extra moving (area fumigasi), over dimension, royalty | per kontainer |
| Trucking | REPO | per trip |

**Perilaku sistem (usulan):**
1. **Deteksi kegiatan**: staf mencatat kegiatan pada kontainer (atau sistem menurunkannya: plugging dari reefer yang dicolok, shifting dari pindah lokasi). Pencatatan kegiatan **menerbitkan Bon Kegiatan** otomatis, dan hasil kegiatan menambah **baris pada Estimasi Tagihan** penanggung (§8) memakai tarif kontraknya. Importir yang bukan penanggung tidak melihat angka (§5).
2. **Bon Kegiatan** (EN: *Activity Slip*) mirip karcis bongkar: nomor sendiri (`BK-<YYMMDD>-<urut>`), kontainer, kegiatan, jam mulai/selesai, alat dan operator, kondisi, foto sebelum/sesudah, dan **tiga tanda tangan**:
   - **ISL** (petugas depo yang mengetahui),
   - **pelaksana lapangan** (operator/buruh/kepala regu),
   - **pemilik barang atau forwarder** (penanggung tagihan atau wakilnya).
   Setiap tanda tangan dicap nama, jam, dan shift (§3). Kegiatan **belum masuk estimasi** sebelum tiga tanda tangan lengkap (atau pengecualian Head dengan alasan).
   **Bentuk (keputusan Ega 16 Des):** dicetak, **tanda tangan basah**, admin menandai tiap tanda tangan (scan opsional), seperti karcis. **Bila wakil pemilik barang/forwarder tidak hadir:** tanda tangan **diwakili driver**; bila tidak ada perwakilan, ditandatangani **sekuriti depo** atau **tanda tangan menyusul**. Setiap penggantian dicatat (`ttdPemilik { cara: pemilik | driver | sekuriti | menyusul, nama, waktu }`); tanda tangan "menyusul" punya batas waktu, dan sebelum lengkap bon bertanda **TTD pemilik belum lengkap**. Siapa yang menanggung bila pemilik membantah kegiatan yang diwakili: pertanyaan #46.
3. **Bon yang sudah ada di sistem lama** (bon muat saat keluar, bon bongkar/karcis) tetap menjadi bagian alur §6 dan §6.1; Bon Kegiatan menambah jenis untuk **stripping, stuffing, shifting, behandle, dan kegiatan lain** di atas.
4. Daftar kegiatan menjadi master `kegiatanDepo/{kode}` (nama ID/EN, satuan, perlu bon atau tidak, perlu tanda tangan siapa), dikelola Head. Tarif tetap di `tariffs` (§8).

**Penelusuran angkutan (dari Excel depo):** sistem lama tidak mencatat siapa pemilik angkutan. Excel mencatat bahwa truk pembawa kontainer bisa **milik forwarder, milik importir, atau pihak ketiga**, sehingga kontainer dapat ditelusuri "diangkut/dikeluarkan oleh mobil milik siapa". Di sistem baru, pada **masuk dan keluar** ada `angkutan { kepemilikan: forwarder | importir | pihak_ketiga | depo, pemilikId?, vendorId?, sopirId, kendaraanId }` (terhubung ke master §6.3, diisi dari riwayat). Ini juga melengkapi master vendor trucking.

**Pencarian dan tampilan yang lebih kuat (arah desain):** satu kolom pencarian global (nomor kontainer, PT, nopol, sopir, vendor); **linimasa per kontainer** (masuk, foto, checklist, karcis, kegiatan, keluar, estimasi); papan stok depo (umur tumpukan, free time, reefer yang sedang dicolok); notifikasi kejadian; semua mengikuti aturan antarmuka repo (HP dan desktop, ID/EN, tanpa angka biaya untuk yang bukan penanggung). Tata letak dirancang di prototipe, bukan di dokumen ini.

## 7. Dokumen (isi; tata letak menyusul di prototipe)

Aturan umum repo tetap berlaku: A4 sesuai `CLAUDE.md`, ID/EN, tautan bertoken, cap shift pada penerbitan dan cetak.

### 7.1 Karcis bongkar (*Unloading Ticket*)

- **Dicetak admin, 2 rangkap**, berbasis contoh Acc Bongkar legacy. Nomor sama; label rangkap membedakan (usulan: untuk manpower alat berat; untuk tanda terima).
- Terbit saat admin mendata dokumen impor/ekspor. **Syarat menurunkan** kontainer dari sasis ke penumpukan/open yard.
- **Dokumen kedua yang ditandatangani driver** (setelah form checklist, keduanya di meja admin): karcis ini adalah **serah terima dokumen impor/ekspor** dan memuat **pernyataan setuju kontainer dititip di depo (storage)**. Penandatanganan dicatat admin ("TTD karcis diterima": waktu, admin, shift). Redaksi pernyataan ditinjau pihak ISL (pertanyaan #39).
- **Tidak dapat terbit sebelum driver menandatangani form checklist** (keputusan Ega). **Izin darurat Kepala Depo dicabut (keputusan Ega, 17 Des 2026)**: Owner sudah punya akses penuh. **Karcis ditahan bila nomor dokumen dari krani dan admin tidak cocok** sampai diselesaikan.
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
| Serah terima dokumen | Daftar dokumen yang diterima depo dari driver (B/L, DO/IR, dll, jumlah lembar) | baru |
| Pernyataan | Setuju dititip di depo/storage; persetujuan nomor WhatsApp untuk pesan penerimaan | baru |
| Tanda tangan | Driver dan admin | baru |
| Penumpukan | Lokasi (opsional) | baru |

### 7.2 Form checklist penerimaan (*Receiving Checklist*)

- **Terbit otomatis setelah krani mengunggah foto.** Isi: identitas fisik (nopol trailer, nomor kontainer, customer) dan hasil: **lulus**, atau **daftar damage** dengan **lokasi kerusakan + foto + keterangan**.
- **Dicetak admin, dipegang driver, ditandatangani driver.**
- **Hanya sebagian foto yang tampil di form** (maksimal 6; usulan: semua foto damage + foto nomor kontainer). **Foto lengkap lewat QR** di form ke halaman **lihat dan unduh foto** untuk kunjungan itu.
- Setelah krani menyelesaikan, form **dikunci**; koreksi hanya Head (revisi bernomor, versi lama bertanda "DIGANTI").
- **Form checklist yang ditandatangani driver adalah bukti penerimaan: satu dokumen, satu nomor** (keputusan Ega). Tidak ada dokumen bukti penerimaan terpisah, dan Berita Acara lama tidak dibuat lagi (arsip saja). Nomor: `CK-<YYMMDD>-<urut 4 digit>` dari `counters/`.
- Penandatanganan driver dicatat: admin menandai **"TTD driver diterima"** (waktu, admin, shift; scan/foto form bertanda tangan opsional) sebelum karcis dapat terbit.

Entri damage: `{ kode, lokasi (sisi/bagian), keterangan, fotoIds[], stempel }`. Anomali bebas (mis. seal rusak, nomor tidak terbaca) dicatat sebagai entri bertipe `anomali` dengan keterangan.

**Kode di dokumen (keputusan Ega, 17 Des 2026):** setiap dokumen yang memuat kode kerusakan (form checklist, formulir pemeriksaan, Berita Acara) **mencetak legenda** kode dan artinya (dua bahasa mengikuti bahasa dokumen), supaya penginput dan pembaca tahu maknanya. Di aplikasi, arti kode tampil saat kursor diarahkan atau ditahan lama di HP, dan lewat daftar arti kode.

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
- **Halaman sopir (tahap 1, tanpa WhatsApp otomatis):** QR di karcis dan checklist membuka halaman yang memuat ucapan terima kasih, foto kontainer, unduh bukti penerimaan (checklist), **cara pengambilan kembali kontainer**, lokasi depo, kontak admin depo, dan ajakan merekomendasikan depo ke sopir lain. Isi teks dikelola Head (pertanyaan #40). **Kirim otomatis lewat WhatsApp ditunda**; nomor WhatsApp sopir tetap dicatat sekarang agar tahap berikutnya siap (§6.2).

## 8. Estimasi Tagihan (pengganti invoice)

Keputusan Ega: invoice tidak lagi untuk finance. Diganti nama **Estimasi Tagihan** (EN: *Billing Estimate*). **Proforma, bukan dokumen resmi.** Menjadi **invoice resmi yang bisa diunduh setelah terhubung ke ISL HUB**.

- **Dihitung otomatis saat kontainer keluar**, dari **tarif** dan **TOP per customer**. Tarif dan TOP **dikelola Head**.
- **TOP** (termin pembayaran) per customer berbeda-beda: **cash, 14 hari, 30 hari**. Kolom TOP **belum ada di sistem lama** → field baru di `customers`.
- **Penanggung tagihan melihat status miliknya**: **belum jatuh tempo** atau **outstanding**, dan dapat memberi **tanggapan** (§8.1).
- **Sumber tarif**: tarif/master rate per customer. Di DEPO tarif dimigrasikan dari `harga` (dikelola Head); hubungan dengan Master Rate ISL HUB menjadi pertanyaan #12.
- Rumus biaya mengikuti sistem lama (`invoiceController.py`): `storage = lama_hari × h_storage_per_day`; `plugging = lama_hari × h_plugging`; ditambah lolo, shifting, admin, dan CTT/CTC bila stripping. Lama hari = selisih tanggal keluar dan masuk + 1.

```
customers/{id}
  tarifBerlaku: ref(tariffs)...      // tarif per (tipe, ukuran, DG), dikelola Head
  top: { jenis: cash | tempo, hari: 0 | 14 | 30 }   // Head; berlaku sejak tanggal tertentu, dengan riwayat
  slaKirimDokumenHari: 3             // bawaan global; dapat diubah Head per customer
estimasiTagihan/{id}                 // satu per kontainer yang keluar
  containerId, penanggungId, pemilikId, tanggalKeluar
  items snapshot: storage, lolo, shifting, plugging, admin, ctt, ctc, total   // snapshot tarif saat itu
  top: { jenis, hari }, slaKirimDokumenHari
  mulaiTop      = tanggalKeluar + slaKirimDokumenHari      // dokumen dianggap diterima customer
  jatuhTempo    = mulaiTop + top.hari
  statusFinance: null | dibayar | acc | dihapus | ...      // HANYA dari finance (ISL HUB, §8.2)
  status: belum_jatuh_tempo | outstanding | selesai        // diturunkan, lihat aturan di bawah
  proforma: true
  revisi, stempel
  invoiceResmi: { nomor, url } | null  // diisi setelah terhubung ke ISL HUB
estimasiTagihan/{id}/tanggapan/{tid}   // §8.1
```

**Aturan jatuh tempo dan outstanding** (keputusan Ega, 15 Des 2026):
- **TOP mulai berjalan sejak dokumen invoice diterima customer.** Waktu penerimaan dihitung dari **tanggal kontainer keluar + SLA kirim dokumen 3 hari**; baru setelah itu **+ TOP** (mis. 30 hari). `jatuhTempo = tanggalKeluar + 3 hari + TOP`. Contoh: keluar tanggal 1, TOP 30 hari → jatuh tempo tanggal 34 (hitung hari kalender, tanggal WIB). **Cash** (TOP 0) jatuh tempo pada `tanggalKeluar + 3 hari`.
- Sampai `jatuhTempo`: **belum jatuh tempo**.
- Lewat `jatuhTempo` **selama belum ada status bayar/ACC/penghapusan dari finance**: **outstanding**.
- Status bayar/ACC/penghapusan **hanya berasal dari finance** (nanti dari ISL HUB). **Tanggapan customer tidak mengubah status**; hanya menambah penanda "ada tanggapan" sampai finance memverifikasi. Sebelum integrasi tersedia, tidak ada sumber status bayar, jadi estimasi yang lewat jatuh tempo tetap outstanding.
- Hari dihitung kalender WIB. SLA 3 hari adalah asumsi waktu pengiriman, **bukan tanggal penerimaan yang sebenarnya**.

- **Snapshot**: perubahan tarif/TOP tidak mengubah estimasi yang sudah terbit; berlaku untuk kontainer yang keluar sesudah tanggal efektif. Koreksi data kontainer oleh Head setelah keluar menghasilkan **revisi estimasi**, bukan menimpa.
- **Penanggung tagihan = `penanggungId` kontainer** (§5): forwarder pembawa, atau pemilik bila membawa sendiri. Satu importir dengan 3 forwarder menghasilkan estimasi terpisah per kontainer atas nama forwarder masing-masing. **Tarif dan TOP diambil dari kontrak penanggung.** Penanggung membaca estimasinya; importir tidak melihat estimasi yang ditanggung forwarder (§5).
- Data lama: `invoice` (24) dan `invoice_item` (88) dimigrasikan sebagai **arsip invoice resmi sistem lama** (`invoices` hanya baca), terpisah dari estimasi baru. Status kontainer `invoiced` (88) dipetakan ke "ada arsip invoice", bukan estimasi.
- PPN, materai, dan biaya admin per invoice di sistem lama dihitung pada tingkat invoice (gabungan banyak kontainer); pada estimasi per kontainer hal itu **indikatif atau ditunda ke invoice resmi** (pertanyaan #7).

### 8.1 Tanggapan customer

Pada tiap estimasi, customer (atau forwarder yang berhak) dapat memberi tanggapan:

| Jenis | Isi |
|---|---|
| `bukti_bayar` | Unggah bukti pembayaran (gambar/PDF, aturan unggah di `docs/aturan-upload-berkas.md`), tanggal bayar, nominal, catatan |
| `banding` | Ajukan banding atas tagihan: alasan wajib, lampiran opsional |
| `sudah_dibayar` | Tandai "sudah dibayar" (tanpa bukti), catatan |

```
estimasiTagihan/{id}/tanggapan/{tid}
  jenis, catatan, nominal?, tanggalBayar?, lampiran[ {path, sha256} ]
  oleh (uid customer), waktu (server)
  statusVerifikasi: menunggu | diterima | ditolak         // diisi finance (ISL HUB)
  diverifikasiOleh, diverifikasiPada, catatanFinance
  terkirimKeHub: { waktu, ref } | null                     // §8.2
```

- Customer **hanya dapat membuat** tanggapan (`create`) pada estimasi miliknya; tidak ada ubah atau hapus. Koreksi = tanggapan baru.
- Tanggapan **diteruskan ke finance ISL HUB untuk diverifikasi** (§8.2). Hasil verifikasi kembali ke DEPO dan tampil ke customer.
- Tanggapan tidak menghapus status outstanding; hanya finance yang mengubahnya.
- Admin dan Head dapat membaca tanggapan; Krani tidak.

### 8.2 Rencana integrasi finance ISL HUB (rencana; repo ISL HUB tidak diubah)

Tujuan: status pembayaran dan invoice resmi berasal dari finance di ISL HUB; DEPO hanya menampilkan.

| Arah | Data | Keterangan |
|---|---|---|
| DEPO → ISL HUB | Estimasi tagihan yang terbit (id, customer `kode`, kontainer, items snapshot, TOP, jatuh tempo) | Agar finance menyiapkan invoice resmi |
| DEPO → ISL HUB | Tanggapan customer (bukti bayar, banding, sudah dibayar) | Untuk verifikasi finance |
| ISL HUB → DEPO | Status pembayaran: dibayar, ACC, penghapusan | Mengisi `statusFinance`; menjadi `selesai` |
| ISL HUB → DEPO | Hasil verifikasi tanggapan, catatan finance | Mengisi `statusVerifikasi` |
| ISL HUB → DEPO | Invoice resmi (nomor, tautan unduh) | Mengisi `invoiceResmi`; customer dapat mengunduh |

Cara kerja yang diusulkan:
- **Antarmuka berbasis HTTPS** yang disediakan ISL HUB (fungsi dengan autentikasi antar-layanan), dan **webhook** dari ISL HUB ke fungsi DEPO untuk perubahan status. Pesan bertanda tangan, dengan id idempoten, dan rekonsiliasi harian (DEPO membandingkan daftar estimasi dan status).
- **Rahasia antar-layanan hanya di Secret Manager**, tidak di repo.
- **File bukti bayar tidak disalin mentah**: DEPO memberi tautan bertanda tangan berumur pendek agar finance mengambilnya, dan hash SHA-256 untuk integritas.
- Kunci hubungan data: **`customers.kode`** (kode customer) harus dipetakan ke customer di ISL HUB; perlu tabel pemetaan yang disepakati.
- Pekerjaan di sisi ISL HUB (modul finance, antarmuka, verifikasi, Master Rate bila dipakai bersama) dicatat sebagai kebutuhan, **dikerjakan di repo ISL HUB nanti, bukan dalam pekerjaan ini**.
- Sebelum integrasi jadi: estimasi tetap terbit dan tanggapan tersimpan di DEPO (antrean `terkirimKeHub: null`), lalu dikirim setelah integrasi aktif.

## 9. Absensi dan akun staf (arah diputuskan Ega 16 Des 2026; mekanisme perlu dipastikan)

**Keputusan Ega:**
- **Wajib absen: Kepala Depo, Admin Depo, Krani**; Pemilik dan Admin Pusat dibebaskan (§2).
- Akun DEPO **tidak harus punya akun ISL HUB**. Hanya **absensinya yang masuk rekap sistem ISL HUB**.
- **Portal login satu desain dengan ISL HUB**, tetapi beda "pintu" yang dipilih lewat chip (seperti memilih pintu masuk dengan desain yang sama). **Fitur absen ada di halaman login yang serupa**; akses absen disisipkan di sana.

**Rancangan yang diusulkan:**
1. **Akun staf dan customer sepenuhnya di Auth DEPO.** Tidak ada penukaran token ke ISL HUB; tidak ada dua project yang saling mempercayai untuk login. (Usulan lama dengan `tukarToken` dibatalkan.)
2. **Halaman login** memiliki chip pintu: *Staf Depo*, *Customer / Forwarder*, dan *Absen*. Pintu Absen tidak membuka sesi kerja; ia hanya mencatat kehadiran (identitas absen: nama akun, PIN khusus absen, selfie, dan **titik koordinat GPS**; keputusan Ega 16 Des).
3. **Catatan absensi disimpan di DEPO** (`absensi/{uid}_{tanggalShift}`: waktu server WIB, shift, selfie ≤ 1 MB, **titik GPS + akurasi**, validasi zona depo, status tepat/terlambat), ditulis hanya lewat Cloud Function. Dari sinilah **shift untuk stempel** (§3, §4) ditentukan, jadi gangguan ISL HUB tidak menghentikan penerimaan kontainer.
4. **Rekap ke ISL HUB:** setiap catatan diteruskan ke ISL HUB lewat antarmuka penerima di ISL HUB, dirancang bersama sesi ISL HUB (repo ISL HUB tidak diubah di sini). Pemetaan staf DEPO ke karyawan ISL HUB dan rekapnya **berada di bawah naungan akun HRD ISL HUB** (keputusan Ega 16 Des): HRD memegang tabel pemetaan; rekap absen depo muncul di ISL HUB di bawah HRD. Antrian ulang bila ISL HUB tidak terjangkau.
5. **Wajib absen:** krani dan admin tidak dapat mencatat tanpa absen masuk pada shift yang berlaku; Head diperingatkan dan dicap `luarJadwal` bila belum absen, dengan alasan (pertanyaan #36). Pencatatan di luar jadwal tetap tersimpan bertanda `luarJadwal`.
6. **Kebijakan serupa ISL HUB** yang dapat dipakai ulang sebagai acuan: absen masuk/pulang lewat fungsi server, waktu server Asia/Jakarta, selfie ≤ 1 MB, zona lingkaran koordinat, shift melewati tengah malam (di ISL HUB hari bawaan 1–5; depo perlu 1–7).

**Risiko:** foto selfie dan lokasi adalah data pribadi karyawan (akses terbatas: yang bersangkutan, Head, dan rekap HRD); akun bersama dilarang (semua akun perorangan).

**Mencegah absen curang (GPS HP bisa dipalsukan).** GPS dari browser/HP tidak dapat dipercaya sendirian, jadi dipakai **berlapis** (usulan, pertanyaan #43):
1. **Kode QR yang berganti di depo**: **komputer depo yang aktif 24 jam** (keputusan Ega 16 Des; menggantikan tablet) menampilkan QR yang **berubah tiap 30–60 detik** (token ditandatangani server). Absen mensyaratkan memindai QR itu; mengirim token lama atau foto layar dari rumah gagal. Ini lapisan terkuat karena membuktikan kehadiran fisik di depan layar.
2. **GPS + zona di server** sebagai lapisan kedua (titik, akurasi, radius; ditolak bila di luar zona atau akurasi buruk).
3. **Pengikatan perangkat**: tiap akun mengikat satu HP (dibuat Head); absen dari perangkat lain ditolak atau ditandai. Mengurangi absen titipan.
4. **Selfie hanya dari kamera langsung**, dengan waktu server; wajah ditinjau Head secara sampel dan bila ditandai.
5. **Deteksi kejanggalan di server**: koordinat identik berulang sampai banyak desimal, lompatan lokasi mustahil, akurasi "sempurna" tidak wajar, jam perangkat jauh dari jam server, banyak akun dari satu perangkat; ditandai ke Head, tidak otomatis menghukum.
6. **Bukti silang aktivitas**: absen masuk tanpa satu pun catatan kerja (foto, penerimaan) di shift itu tampil di laporan Head.
7. **Bila perlu lebih kuat**: aplikasi Android terpasang yang dapat mendeteksi lokasi palsu (lebih mahal; tahap lanjut).
Tidak ada cara sempurna di web; QR berganti + zona + perangkat terikat membuat kecurangan jauh lebih sulit dan tercatat.

## 10. Model data (usulan ringkas)

```
containers/{id}
  (lihat dokumen pemetaan)
  status        menunggu_pemeriksaan | foto_diunggah | checklist_terbit | dokumen_terdata | karcis_terbit | karcis_ttd_diterima | dibongkar | ...
  pemilikId, pembawaId, penanggungId, viewerIds [pemilikId, pembawaId]   (§5)
  fisik         { nopolTrailer, nomorKontainer, customerTeks, customerId|null, stempel }   // diisi krani
  checklist     { hasil: lulus|damage, dicetak: [...], ttdDriver: { diterima, oleh, waktu }, sopir: { nama, waSopir, persetujuanPesan }, dikunci, stempel }
  damages       [ { kode, lokasi, keterangan, fotoIds[], tampilDiForm, stempel } ]
  karcis        { no, terbitAt, oleh, shift, ttdDriver: { diterima, oleh, waktu, shift }, dokumenDiserahkan: [..], cetak: [ { ke, oleh, waktu, shift, rangkap } ], batal?: {...} }
containers/{id}/photos/{fotoId}      { path, sisi, sha256, diambilPada, stempel, dibatalkan? }
containers/{id}/revisions/{revId}    { dokumen, field, sebelum, sesudah, alasan, stempel }
containers/{id}/tokenFoto/{token}    { kedaluwarsa, dibuatOleh }
estimasiTagihan/{id}, /tanggapan/{tid}   (§8)
permintaanKeluar/{id}, kodeIndeks/{kode}, customers/{id}/pic/{picId}   (§6.1)
absensi/{uid}_{tanggalShift}   (§9)     truckingVendors/{id}, sopir/{id}, kendaraan/{id}   (§6.3)     notifikasi/{uid}/pesan/{id}   (§6.2, §2.1)     ajuanHapus/{id}   (§2.1)     kontenSopir/{kunci}   (§7.3)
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

Sudah diputuskan Ega dan tidak lagi terbuka: urutan krani dulu; shift 09–21/21–09 WIB; `verify` digabung ke Admin (akses Admin dan Head); karcis dicetak admin 2 rangkap; **form checklist = bukti penerimaan (satu dokumen)**; **karcis tidak terbit sebelum driver tanda tangan (darurat dengan izin Head)**; invoice menjadi Estimasi Tagihan dengan TOP per customer; tarif dan TOP oleh Head; **aturan outstanding (keluar + SLA 3 hari + TOP) dan tanggapan customer**. **Keputusan 16 Des:** dua dokumen TTD driver di meja admin (checklist dulu, lalu karcis; bukti TTD berupa penanda admin); forwarder selalu melihat tagihan miliknya dan menjadi penanggung per kontainer; absen wajib untuk semua akun staf dengan rekap ke ISL HUB tanpa akun ISL HUB wajib; tanpa foto KTP; WhatsApp sopir ditunda; rekap email 09.00 dan 21.00 WIB hanya bila ada kejadian. Nomor pertanyaan yang sudah terjawab tidak dipakai ulang. **Keputusan 16 Des (lanjutan):** importir tidak melihat tagihan yang ditanggung forwarder; gate-out hanya oleh penanggung tagihan (importir ditolak kecuali ada izin forwarder); absen memakai nama akun, PIN, selfie, dan titik GPS; pemetaan dan rekap absen di bawah HRD ISL HUB; data sopir dan vendor trucking dikumpulkan sebagai master referensi tanpa penghapusan otomatis (§6.3). **Keputusan 16 Des (lanjutan 2):** importir tidak melihat tagihan/angka biaya apa pun yang ditanggung forwarder (markup); pengeluaran kontainer satu pintu lewat forwarder dan **tanpa fitur izin** ke importir; data sopir/kendaraan dicatat sekali lalu dipakai dari riwayat; nama PT/vendor trucking, pengurus, dan nomor sopir dibagikan ke ISL HUB sebagai kontak awal (bukan vendor resmi); nomor #41, #42, #44 sudah terjawab. **Keputusan 16 Des (lanjutan 3):** QR absen di komputer depo 24 jam; nomor sopir wajib (untuk BA/kronologi bila ada masalah kontainer), persetujuan lewat TTD karcis, hapus = identitas dikosongkan, akses nomor di ISL HUB hanya master dan admin.

| # | Pertanyaan | Rekomendasi |
|---|---|---|
| 1 | **Foto di form**: berapa, dan siapa memilih? | **Maksimal 6**, krani menandai; bawaan = semua foto damage + foto nomor kontainer. Sisanya lewat QR |
| 2 | **QR/halaman foto**: masa berlaku dan akses tanpa login? | **Token acak 128-bit, kedaluwarsa 30 hari, tanpa nama customer**, hanya foto kunjungan itu; admin dapat mencabut |
| 3 | **Nama customer yang diisi krani**: bebas atau pilih dari daftar? | **Pilih dari daftar dengan pencarian**; bila tidak ada, teks bebas yang ditandai untuk admin menautkan |
| 4 | **Nopol**: hanya trailer, atau juga kepala truk? | **Trailer wajib, kepala truk opsional** |
| 5 | **Jumlah rangkap form checklist** (karcis sudah 2) | **2 rangkap**: driver dan arsip depo |
| 7 | **Estimasi per kontainer** atau digabung per customer/periode? PPN, materai, admin-per-invoice (premium) | **Per kontainer** + ringkasan outstanding per customer. PPN indikatif ditampilkan; **materai dan admin-per-invoice ditunda ke invoice resmi** di ISL HUB |
| 8 | **SLA kirim dokumen 3 hari**: berlaku sama untuk semua customer atau bisa per customer? Hari kalender atau hari kerja? | **Bawaan 3 hari kalender; dapat diubah Head per customer** (field `slaKirimDokumenHari`) |
| 9 | **Cash** = jatuh tempo `keluar + 3 hari` (konsekuensi aturan Ega). Sesuai? | **Ya**, kecuali Ega menetapkan lain |
| 10 | **Sebelum integrasi ISL HUB jadi**, apakah Head boleh menandai lunas manual? | **Tidak**, supaya pemisahan finance terjaga. Estimasi yang lewat jatuh tempo tetap outstanding dan tanggapan customer tersimpan menunggu |
| 11 | **Banding**: apa akibatnya pada status? Siapa yang menjawab dan lewat mana? | **Status tetap outstanding sampai finance memutuskan**; jawaban finance tampil di tanggapan. Penghapusan tagihan = status `dihapus` dari finance |
| 12 | **Tarif/Master Rate**: DEPO memakai tabel tarif sendiri (migrasi dari `harga`), atau membaca **Master Rate ISL HUB**? | **Tabel tarif DEPO sendiri dulu** (data lama jelas, Head yang mengelola); selaraskan dengan Master Rate saat integrasi finance dirancang |
| 13 | **Pemetaan `customers.kode` ↔ customer ISL HUB**: siapa dan kapan? | **Disiapkan sebelum integrasi** oleh Head/finance, sebagai tabel pemetaan satu kali |
| 14 | **Mekanisme integrasi** (§8.2): antarmuka HTTPS + webhook dengan pesan bertanda tangan | **Disetujui sebagai arah**; detail dirancang bersama sesi ISL HUB |
| 18 | **Rotasi shift**: siapa menetapkan siapa bertugas di shift mana | **Head menyusun jadwal di DEPO** (`shifts/…`); rekap absen tetap diteruskan ke ISL HUB |
| 19 | **Siapa mengelola zona absen depo** (koordinat dan radius) | **Head depo**, perubahan tercatat; HRD ISL HUB menerima rekap |
| 20 | **Kontainer ekspor** memakai karcis dan checklist yang sama? | **Ya**, satu bentuk dengan kolom arah (import/export) |
| 21 | **Lokasi penumpukan** (blok/baris/tier) dicatat? | **Opsional di karcis**; master blok belakangan |
| 22 | **Koreksi Head**: apa yang boleh? | Semua field data dengan alasan wajib dan riwayat. **Foto tidak dihapus langsung** (dibatalkan dengan alasan; hapus permanen hanya lewat ajuan yang disetujui Owner, §2.1); **stempel tidak bisa diubah**; dokumen lama bertanda "DIGANTI" |
| 23 | **Kode pengambilan**: panjang dan masa berlaku | **6 huruf (tanpa I/O)**; berlaku sampai semua kontainer keluar atau dibatalkan, **kedaluwarsa otomatis 14 hari** bila tak digunakan (diperpanjang customer) |
| 25 | Bila **nopol/sopir diisi customer tidak cocok** dengan kenyataan di gerbang | **Tidak memblokir**; krani menandai "tidak cocok" dengan foto, Head diberi tahu. Yang menjadi catatan resmi adalah data hasil foto gerbang |
| 26 | **Peringatan customer cash**: kapan muncul? Estimasi yang dianggap belum lunas | **Hanya untuk estimasi cash yang sudah lewat jatuh tempo** (`keluar + 3 hari`) **dan belum ada status dari finance**. Selama integrasi ISL HUB belum ada (semua belum berstatus bayar), tampilkan sebagai **informasi ringan** ("belum ada data pembayaran"), bukan peringatan merah, agar krani tidak terbiasa mengabaikannya |
| 27 | **Kontainer yang belum boleh keluar** (dokumen belum lengkap, ditahan Head) | **Tidak dapat dicentang customer** dan ditolak server; krani melihat alasannya. Head dapat menahan/melepas dengan alasan |
| 28 | **Pembatalan sebagian** (satu kontainer dari permintaan) | **Diizinkan sebelum kontainer itu keluar**, oleh pembuat permintaan atau Admin/Head; tercatat |
| 29 | **Verifikasi nomor PIC** (masa transisi): daftar nomor dikelola siapa? | **Head mengelola** daftar PIC per customer; admin hanya mencocokkan dan tidak dapat menambah |
| 30 | **Tarif dan TOP forwarder**: satu kontrak berlaku untuk semua importir yang dia bawa, atau bisa berbeda per importir? | **Satu kontrak per forwarder**; Head dapat menambah penyimpangan per importir bila ada, dengan tanggal berlaku dan riwayat |
| 31 | **Pemilik tidak ada di daftar `importirIds`** forwarder pembawa | **Tidak memblokir**: peringatan ke admin; Head memutuskan menambah ke daftar atau menolak |
| 38 | **Email rekap**: penyedia, penerima, berhenti berlangganan | **Penyedia email transaksional dengan domain depo** (pilih bersama ISL); daftar penerima per customer dikelola Head/customer; tautan berhenti berlangganan; rekap tanpa lampiran. **Terbuka (22 Des 2026):** penyedia belum dipilih; kode sudah memakai lapisan yang bisa diganti (`functions/email.js`, `kesepakatan/tautan-berbagi.md`) |
| 39 | **Redaksi pernyataan di karcis** (serah terima dokumen, setuju titip, persetujuan pesan, **dan pemakaian data sopir untuk kontak kerja sama oleh ISL**) | **Draf ID/EN disusun, ditinjau pihak ISL** sebelum dicetak |
| 40 | **Isi halaman sopir** (lokasi, kontak, cara pengambilan, ajakan rekomendasi) | **Head mengelola teks** (`kontenSopir`, ID/EN); tanpa data customer |
| 36 | **Wajib absen**: memblokir pencatatan? | **Memblokir krani dan admin**; Head tidak diblokir tetapi dicap `luarJadwal` dengan alasan (darurat depo 24 jam) |
| 43 | **Pencegahan absen curang**: radius zona dan akurasi minimum (QR berganti tampil di komputer depo 24 jam: disetujui) | **QR berganti tiap 30–60 detik di pos depo + GPS/zona di server + perangkat terikat + selfie kamera langsung + deteksi kejanggalan** (rincian §9). Radius diukur di lokasi (mis. 100–150 m); tolak akurasi lebih buruk dari ±50 m |
| 45 | **Penerapan perlindungan data sopir**: tinjauan terhadap ketentuan perlindungan data pribadi | Keputusan Ega sudah dimasukkan (§6.3: persetujuan di karcis, nomor wajib dengan kontak pengganti, hapus = identitas dikosongkan, akses ISL HUB master/admin). **Sisa:** konfirmasi hukum bahwa pernyataan di karcis cukup sebagai dasar pembagian ke ISL, dan nama petugas yang menangani permintaan hapus |
| 46 | **Batas waktu TTD pemilik "menyusul"** dan akibat bila terlambat atau dibantah | **3 hari kalender** (sejalan SLA dokumen); kegiatan tetap masuk estimasi bertanda "TTD belum lengkap"; bantahan ditangani Head dan dicatat |


**Keputusan Ega, 17 Des 2026 (komentar sesi):** HP krani mayoritas Android, sebagian iPhone; depo punya 1 komputer dan 1 HP Android milik depo yang dipakai bersama untuk login masing-masing krani; masa simpan video bukti 12 bulan setelah Berita Acara selesai disetujui. Jadwal shift krani 30 hari dan tukar jadwal: masih diperbincangkan (lihat progres).

**Keputusan Ega, 17 Des 2026 (jadwal shift dan login perangkat depo):**
- Login di HP/komputer depo: pilih nama + **PIN pribadi 6 angka** (percobaan dibatasi, layar terkunci otomatis 5 menit, satu sesi aktif per akun). PIN dipakai lagi saat "Kunci checklist" sebagai tanda tangan digital.
- Penanda tangan: **form checklist** = krani (pemeriksa) + sopir (menyetujui kondisi) + admin (menerbitkan); **karcis bongkar** 2 rangkap = admin + sopir (serah terima dokumen dan pernyataan titip); **ACC bongkar** = operator alat berat atau restrictor saat kontainer diturunkan.
- Jadwal krani 30 hari disusun **Kepala Depo**; **tukar shift**: krani mengajukan, Kepala Depo menyetujui, riwayat tukar tersimpan (usulan: Kepala Depo juga bisa mengubah langsung dengan alasan).
- Krani yang login bukan yang dijadwalkan: **boleh lanjut, catatan ditandai "bukan jadwal", Kepala Depo diberi tahu** sampai ada tukar resmi atau alasan.
- Belum ditanyakan: cara menyusun jadwal (usulan: pola berulang + ubah per hari), serah terima shift tercatat, foto selfie absen.

### Tambahan Ega, 17 Des 2026: biometrik dan selfie di area depo
- Login perangkat depo tidak hanya PIN: setelah PIN, krani **verifikasi sidik jari** dan **selfie yang diperbarui tiap shift, diambil di area depo**.
- Catatan keterbatasan: biometrik (WebAuthn/passkey) memakai sidik jari yang terdaftar di perangkat, bukan identitas per akun. Di HP depo bersama, sidik jari krani mana pun dapat membuka passkey akun mana pun, jadi PIN pribadi + selfie tetap wajib; sidik jari paling kuat di HP pribadi.
- "Di area depo": lokasi (geofence) atau jaringan Wi-Fi depo; GPS dapat dipalsukan sehingga dipakai bersama selfie.
- Belum diputuskan: radius/cara cek area, masa simpan selfie, kebijakan privasi, cadangan bila sensor sidik jari rusak.
