# Kesepakatan: portal customer tanpa login + halaman Tautan berbagi (admin)

Status: **disetujui pemilik (Ega), 22 Des 2026** ("silakan bangun semuanya"). Acuan tampilan: prototipe `docs/prototipe/portal-customer.html` (draf 18); bila prototipe dan dokumen ini berbeda, **prototipe menang untuk tampilan, dokumen ini menang untuk aturan dan data**. Format unduhan: `docs/kesepakatan/laporan-excel-pdf-customer.md`. Data di prototipe fiktif.

> **22 Des 2026:** jenis tautan, perangkat, kode verifikasi, masa berlaku, dan penghapusan "Perpanjang" kini diatur `tautan-berbagi.md`.

> **Bagian 1-4 memuat rancangan awal.** Perpanjangan tautan dan pilihan periode 6 bulan / 1 tahun / semua sudah diganti: masa tautan di `tautan-berbagi.md`, data lama di §8 (isian `dari`, `sampai`).

## 1. Ringkasan
1. Customer **tidak punya akun**; membuka `lihat` lewat tautan bertoken (token di fragmen `#`, dibuang dari bilah alamat). Server sudah ada: `tautanBuat`, `tautanBaca`, `tautanFoto`, `tautanKomentar`, `tautanCabut`.
2. Portal menampilkan: kartu angka (KPI), grafik Kontainer In/Out (Hari/Minggu/Bulan, batang bisa diketuk untuk menyaring), daftar kontainer (cari, filter, rentang tanggal, pilih, unduh), rincian dengan foto/dokumen (pratinjau di halaman, bukan hanya unduh), koreksi data, tema terang/gelap, ID/EN.
3. **Aturan 3 bulan**: kontainer yang **masih di depo selalu tampil**; yang sudah keluar hanya bila tanggal keluar dalam 3 bulan terakhir. Kartu angka, grafik, Excel/PDF, ZIP mengikuti batas ini. Server yang menegakkan, bukan hanya tampilan.
4. **Minta data lebih lama**: customer mengajukan (periode 6 bulan / 1 tahun / semua, nama, kontak, alasan) → Admin Depo atau Kepala Depo setujui/tolak → bila setuju, data lama terbuka untuk tautan itu sampai tautan berakhir (maks 7 hari); bila tolak, alasan tampil ke customer.
5. Admin: halaman **Tautan berbagi** (daftar tautan, cari, filter status, Perpanjang, Cabut, tab Permintaan data).
6. **Tidak termasuk:** akun customer, kirim email otomatis (Pusat laporan, sesi lain), biaya/tarif, pengeditan data oleh customer.

## 2. Tabel logika
| Jika | Maka |
|---|---|
| Token salah, kedaluwarsa, dicabut | Jawaban `not-found` yang sama; portal menampilkan "Tautan tidak bisa dibuka" |
| Kontainer status `plan`/`in` | Selalu tampil (di depo) |
| Kontainer `out`/`inv` dengan `tglKeluar` ≥ awal jendela | Tampil. Awal jendela = hari ini − 3 bulan kalender (WIB), kecuali ada permintaan disetujui |
| Kontainer keluar lebih lama dari jendela | Tidak dikirim server (bukan sekadar disembunyikan); rincian/foto/komentar-nya juga `not-found` |
| Customer memilih rentang tanggal masuk lebih awal dari jendela | Dialog "Rentang lebih dari 3 bulan": pakai 3 bulan terakhir, atau ajukan permintaan |
| Permintaan `menunggu` | Customer melihat banner status; tidak bisa mengajukan lagi untuk tautan yang sama |
| Permintaan `disetujui` | Awal jendela mundur sesuai periode (6 bulan, 12 bulan, semua) sampai tautan berakhir |
| Permintaan `ditolak` | Banner dengan alasan; customer boleh mengajukan ulang |
| Admin/Kepala memutuskan | Admin Depo ke atas boleh setujui/tolak; tolak wajib alasan (maks 200 karakter); keputusan dicatat (`diputusOleh`, waktu) |
| Perpanjang | Hanya **Kepala Depo ke atas**; hanya tautan **aktif**; pilihan 1/3/7 hari **dihitung dari hari ini**, total sisa tidak melebihi 7 hari dari sekarang |
| Cabut | Admin Depo ke atas; tautan kedaluwarsa/dicabut tidak bisa diperpanjang (buat tautan baru) |
| ZIP banyak kontainer | Pilih ≤ **20** kontainer; isi ZIP satu folder per kontainer (urut nomor): foto masuk, foto keluar, dokumen |
| Excel / PDF | Format E2/P2 di `laporan-excel-pdf-customer.md`, dibatasi aturan 3 bulan; Excel memuat kontainer yang masih di depo + keluar dalam jendela; PDF hanya yang masih di depo |
| Customer lain / token orang lain | Tidak pernah terlihat: setiap baca memeriksa `customerId` tautan |

## 3. Data (tambahan pada `tautan/{hash}`)
`customerNama` (salinan untuk daftar admin), `dibuatOlehNama`, `jumlah` (null = semua), `dibukaN`, `dibukaAt`, `koreksiN`, `diperpanjangOleh`, `diperpanjangAt`, `diperpanjangN`. Koleksi baru `permintaanData/{id}`: `tautanId`, `customerId`, `periode` (`6`|`12`|`all`), `nama`, `kontak`, `alasan`, `status` (`menunggu`|`disetujui`|`ditolak`), `dibuatAt`, `diputusOleh`, `diputusOlehNama`, `diputusAt`, `alasanTolak`, `hapusPada`. **Klien tidak boleh membaca/menulis** keduanya (Rules `if false`; semua lewat fungsi).

## 4. Kontrak fungsi
| Fungsi | Siapa | Masukan | Hasil |
|---|---|---|---|
| `tautanDaftar` | admin+ | `{}` | `{ok, tautan:[{id, customerId, customerNama, jumlah, dibuatAt, dibuatOlehNama, kedaluwarsa, dicabut, status(aktif/lewat/dicabut), dibukaN, dibukaAt, koreksiN}], permintaan:[{id, tautanId, customerNama, periode, nama, kontak, alasan, status, dibuatAt, diputusOlehNama, alasanTolak}]}` (maks 200 tautan terbaru, 100 permintaan) |
| `tautanPerpanjang` | head+ | `{id, hari: 1\|3\|7}` | `{ok, kedaluwarsa}`; gagal `failed-precondition` bila tidak aktif |
| `tautanDataMinta` | publik (token) | `{token, periode, nama, kontak, alasan}` | `{ok}`; maks 1 `menunggu` per tautan; batas laju per IP |
| `tautanDataPutus` | admin+ | `{id, setuju:boolean, alasan?}` | `{ok}` |
| `tautanBaca` (ubah) | publik | `{token[, id]}` | tambah `batasMulai` (ms), `permintaan:{status, periode, alasanTolak}` atau null; daftar sudah disaring jendela; mencatat `dibukaN/dibukaAt` (tulis maks 1×/menit/tautan) |
| `tautanFotoBanyak` | publik | `{token, ids:[≤20]}` | `{ok, berkas:[{id, nomor, path, nama, url}]}` tautan unduh 5 menit, hanya kontainer yang lolos jendela dan milik tautan |
| `tautanKomentar` (ubah) | publik | tetap | menambah `koreksiN` pada tautan |

## 5. Hak akses
Semua fungsi admin: sesi, akun aktif, peran minimal, batas laju (pola `fn()` di `functions/kontainer.js`). Foto/dokumen tidak pernah publik; tautan unduh pendek 5 menit. Uji aturan: akun menunggu/nonaktif, peran lain (Krani tidak boleh), customer lain.

## 6. Asumsi yang dipilih sendiri (ubah lewat komentar bila keliru)
- Admin Depo dan Kepala Depo **masing-masing boleh memutuskan** permintaan data (salah satu cukup).
- Data lama terbuka **sampai tautan berakhir** (maks 7 hari). Jendela data lama yang disetujui berlaku selama tautan aktif; bila Kepala Depo memperpanjang tautan (`tautanPerpanjang`), jendela itu ikut diperpanjang, karena tersimpan di tautan yang sama.
- Aturan 3 bulan memakai **tanggal keluar**; kontainer di depo selalu tampil.
- Rentang tanggal di filter portal memakai **tanggal masuk**.
- Teks berjalan di desktop: sapaan + ringkasan data + peringatan impor > batas hari (otomatis, tanpa pengumuman yang ditulis admin).
- Teks UI: Indonesia dan English di `kamus-lihat.js` / `kamus-kontainer.js`; "In/Out" tetap.

## 7. Uji wajib
Fungsi (jendela 3 bulan, permintaan, perpanjang, ZIP, kebocoran lintas customer), Rules (koleksi baru tertutup), tampilan (`tests/tampilan/lihat.test.mjs`: bahasa English tanpa sisa Indonesia, kontrak login tetap lulus), HP dan desktop, tema.

## 8. Batas data lama (keputusan pemilik, 26 Des 2026; sudah dibangun)
Mengganti pilihan periode 6 bulan / 1 tahun / semua di §1.4 dan §2.
- Keluar **3 bulan terakhir**: tanpa izin. Lebih lama: perlu persetujuan admin depo.
- Customer memilih **rentang tanggal**, paling jauh **1 tahun ke belakang**. Tidak ada pilihan "semua data".
- Akses diberikan lewat **tautan yang sama**, atau bila tautan sudah mati, **tautan baru** yang sudah memuat data 1 tahun.
- Alasan: menekan biaya Firebase. Server hanya membaca 3 bulan terakhir ditambah rentang yang disetujui; dua rentang yang bertumpuk atau bersambung digabung; bila terpisah, yang terbaru menggantikan (tidak ada bulan yang terbuka tanpa persetujuan).

## 9. Revisi tampilan (disepakati lewat prototipe draf 24, 26 Des 2026)
- Daftar bernomor urut; di tabel, kotak centang muncul saat disorot atau setelah judul dicentang.
- HP: geser kanan = Unduh ZIP, geser kiri = Foto dan Koreksi (hanya membuka tombol); tekan lama = mode pilih dengan Pilih semua.
- Filter importir: kotak cari dan daftar yang bisa digulir.
- Admin: saat membuat tautan bisa mencentang "data sampai 1 tahun".
