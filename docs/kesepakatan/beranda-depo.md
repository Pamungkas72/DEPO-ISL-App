# Kesepakatan: Beranda sistem depo (peran owner, admin pusat, kepala depo, admin depo)

Disepakati Ega, 20 Des 2026. Acuan desain: kanvas "DEPO ISL: desain tampilan sistem depo", halaman Putaran 3, **2C palet C (Navy dan Oranye ISL)**, mode gelap dan terang. Prototipe: `docs/prototipe/beranda-depo.html`. Krani dan customer tidak termasuk.

## Ringkasan
1. **Tujuan:** satu beranda depo yang menjawab "apa yang perlu saya kerjakan sekarang dan bagaimana kondisi depo".
2. **Pengguna:** Owner, Admin Pusat, Kepala Depo, Admin Depo. Isi sama; menu, tombol aksi, dan peringatan menyesuaikan peran.
3. **Isi beranda:** empat kartu angka (di depo, masuk, keluar, perlu tindakan Anda), peta penumpukan blok A/B/C/R, peringatan, customer terbanyak, tren 14 hari (masuk, keluar, lebih dari 14 hari).
4. **Sumber angka (prototipe):** data fiktif. Versi nyata: agregat dari kontainer di depo, per hari.
5. **Tidak termasuk:** halaman lain di menu (Kontainer, Keluar, Dokumen, Ajuan hapus, Jadwal, Akun, Tarif dan TOP), tampilan krani dan customer, cetak dokumen.
6. **Aturan lintas halaman:** HP dan desktop, gelap dan terang per akun, Indonesia dan English, warna lewat variabel tema, kartu sejenis sama ukuran.
7. **Status** selalu ikon + teks (▲ kritis, ◆ peringatan, ● baik, ○ info), tidak hanya warna.

## Tabel logika
| Jika | Maka |
|---|---|
| Peran Admin Depo | Melihat peringatan operasional; aksi: Cocokkan karcis. Menu tanpa Jadwal, Akun, Tarif dan TOP. |
| Peran Kepala Depo | Menambah Jadwal dan Akun; aksi: Verifikasi beda data, Tetapkan susulan, Setujui absen. |
| Peran Admin Pusat | Menambah Tarif dan TOP, pilihan depo, kartu depo lain; aksi: Isi tarif. |
| Peran Owner | Semua; satu-satunya yang boleh **Putuskan ajuan hapus**. |
| Peringatan di luar wewenang aksi | Tampil tanpa tombol, bertulis "Menunggu" dan nama peran yang berwenang. |
| Kartu "Perlu tindakan Anda" | Jumlah peringatan yang boleh diaksi peran itu. |
| Slot kontainer > 14 hari | Warna amber + tanda ◆ pada peta; dihitung pada tren "Lebih dari 14 hari". |
| Klik slot | Panel menampilkan blok, baris, kolom, kontainer, customer, umur (atau "Kosong"). |
| Klik baris customer | Ringkasan: jumlah, persen dari depo, jumlah > 14 hari. |
| Sentuh tren | Garis penanda di hari yang sama pada tiga grafik; tombol Tabel menampilkan angka. |
| Tidak ada peringatan | Keadaan kosong: "Semua beres". |
| Tombol aksi di prototipe | Hanya memunculkan pemberitahuan "belum aktif". |

## Keputusan
- Palet: Navy dan Oranye ISL (identitas perusahaan). Oranye = aksi utama.
- Customer hanya dilihat staf; isi beranda tidak pernah tampil ke customer.
- Perubahan lain saat membangun: berhenti dan tanya.

## Revisi desktop: desain A (keputusan Ega, 21 Des 2026)
Beranda desktop dibuat lebih kaya informasi; peta penumpukan dipindah ke bawah. Urutan: kartu angka (pertama: **masuk bulan ini**) → empat diagram komposisi stok (ukuran 20/40/45 ft, DG dan non-DG, kondisi baik/perlu repair/sedang repair, tipe kontainer) → tiga kartu (customer terbanyak, stripping dan stuffing hari ini, berita acara kerusakan) → peta penumpukan + peringatan → tren 14 hari + porsi customer.
- Berita acara kerusakan dan kegiatan stripping/stuffing bisa dibuka dari beranda (di prototipe baru menampilkan toast "belum aktif").
- "Kargo biji / non biji" diartikan DG dan non-DG (menunggu konfirmasi Ega).
- Tampilan HP belum diubah (fokus desktop). Angka komposisi fiktif.
- Usulan A/B/C: `docs/prototipe/beranda-depo-usulan-info.html`.
- Menu samping desktop bisa **dilipat/dibuka** (ikon saja ↔ ikon + nama, cukup klik logo); awal: terlipat. Logo ISL asli (dari ikon situs depo-isl-1) menggantikan kotak "ISL" di desktop dan HP.
- Kartu "Ukuran kontainer" dihapus (dinilai kurang penting); diganti **Lama tinggal di depo** (0–7, 8–14, 15–30, >30 hari; dari `ct_tanggal_masuk`/`ct_lama_hari`). Kandidat informasi lain dari data lama: keluar belum ditagih (`status` get_out vs invoiced), ekspor vs impor (`ct_ei`), isi vs kosong (`ct_type_2`), top trucking (`ct_trucking`), jenis stripping (`stripping` 1/2), rusak per customer (`ct_rusak`), rata-rata lama tinggal bulan ini. Menunggu pilihan Ega.
- Kartu pertama baris komposisi diganti **Keluar belum ditagih** (jumlah kontainer keluar tanpa invoice + umur sejak keluar 0–7, 8–14, 15–30, >30 hari, dalam batang bertumpuk; tombol "Lihat daftar" untuk Admin Pusat ke atas). Sumber: `status` get_out vs invoiced. "Lama tinggal" ditarik; bisa dipasang lagi di tempat lain.

## Usulan: alur "keluar → ditagih" dengan akun Finance ISL Hub (21 Des 2026, menunggu persetujuan Ega)
Komentar Ega: akun Finance di ISL Hub perlu terhubung dengan kartu "Keluar belum ditagih"; depo menginformasikan kontainer sudah keluar, Finance yang menagih dan mengonfirmasi status sudah ditagih.
- Depo mencatat kontainer keluar → muncul di antrean "Perlu ditagih" Finance (ISL Hub).
- Finance menagih, lalu menandai "Sudah ditagih" (nomor invoice dan tanggal). Status kontainer: keluar → ditagih (padanan `get_out` → `invoiced` di sistem lama).
- Kartu di beranda depo hanya **membaca** status itu; pegawai depo tidak mengubahnya dan tidak melihat nominal.
- Pertanyaan terbuka: satu invoice untuk banyak kontainer atau per kontainer; perlu notifikasi ke Finance; apakah Finance juga membuka beranda depo. Kode belum ditulis sebelum disepakati.
- Kartu "Kondisi kontainer" dihapus; diganti **Lama tinggal di depo** dengan diagram kolom (0–7, 8–14, 15–30, >30 hari), rata-rata hari, dan jumlah lebih dari 14 hari (amber ◆).
- Kartu **Customer terbanyak**: model C (peringkat dengan garis tren 14 hari dan selisih dibanding 7 hari lalu); di HP tanpa garis tren. Baris tetap bisa dipilih untuk melihat rincian.
- Kartu **Stripping dan stuffing** (komentar Ega, 21 Des 2026): daftar kegiatan bisa diklik untuk **membuka karcis** (nomor karcis, kontainer, posisi, tanggal, cara, status; tombol cetak dan buka halaman stripping/stuffing); tombol **+ Jadwalkan** membuka form: jenis (stripping/stuffing), nomor kontainer (4 huruf + 7 angka), posisi (sudah di depo / rencana masuk + perkiraan masuk), tanggal kegiatan, cara stripping (kontainer ke truk / kontainer ke kontainer, dari kolom `stripping` sistem lama), catatan. Status awal: Antre (sudah di depo) atau Terjadwal (rencana masuk). Halaman stripping/stuffing penuh belum ada (tombol menampilkan toast).
- Pertanyaan terbuka: siapa yang boleh menjadwalkan (di prototipe semua peran), apakah karcis dicetak A4 (operasional, tanpa kop) dan nomor karcis otomatis.

## Pembaruan 21 Des 2026 (komentar prototipe)
- **Tren**: pilih periode lewat chip 7 hari, 14 hari, 30 hari, 3 bulan, dan "Pilih tanggal" (kalender pop-up, 2–92 hari, 1 Jan–20 Des 2026). Lebih dari 31 hari ditampilkan per minggu.
- **Porsi customer**: periode "Tahun berjalan 2026" (bawaan) atau "Sesuai periode tren".
- **Customer terbanyak**: sparkline 1 bulan terakhir, selisih dibanding 1 bulan lalu.
- **Tipe kontainer**: periode 1 tahun terakhir.
- **Peta penumpukan**: akan digambar ulang dari denah final (disiapkan pemilik di sesi Pemeta Layout); belum dibangun.

## Keputusan pemilik, 21 Des 2026
- **Penjadwalan stripping/stuffing**: semua pegawai depo boleh membuat jadwal; customer tidak.
- **Karcis**: ukuran **A5 untuk semua karcis depo** (menggantikan A4 untuk karcis; dokumen lain tetap A4).
- **Alur Finance "keluar → ditagih"**: belum disepakati, dibahas lagi.

## Tata letak ulang (dipilih pemilik, 21 Des 2026): Desain 3 "Peta Jadi Panggung (Bento)"
- Informasi tetap sama; hanya penempatan. Desktop: grid 12 kolom jarak 20 px. Kiri (8 kolom) KPI + Peta penumpukan; kanan (4) Peringatan + Keluar belum ditagih; lalu baris 3 kartu (Stripping/stuffing, Berita acara, Lama tinggal), baris 3 kartu (Kargo DG, Tipe kontainer, Porsi customer), lalu Customer terbanyak (7) + Tren (5).
- HP: satu kolom: KPI, peta, peringatan, lalu kartu lain berurutan.
- Beranda dianggap cukup; pembahasan berlanjut ke halaman lain.

## Keputusan pemilik, 21 Des 2026 (tayang dan prototipe gabungan)
- **Beranda ditayangkan di aplikasi.** Prototipe beranda tetap boleh direvisi.
- **Satu prototipe gabungan:** bila perlu, beranda, Kontainer, dan halaman lain digabung menjadi satu prototipe (`prototipe-depo.html`) agar menu dan alurnya bisa diklik utuh. Selama pembahasan, tiap halaman boleh punya berkas sendiri; jaga CSS, kamus ID/EN, dan data tiruan agar mudah dipindah.

## Beranda di aplikasi (21 Des 2026)
- Dibangun di `public/js/beranda.js` + `public/css/beranda.css` (diturunkan dari prototipe), dimuat `app.js` untuk peran owner, admin_pusat, head, admin. Krani dan customer tetap melihat halaman "sedang disiapkan".
- **Data masih contoh** (keputusan pemilik: data tiruan dulu); lencana "Data contoh" selalu terlihat. Sambungan ke Firestore menyusul setelah migrasi/struktur data disepakati.
- Menu "Akun dan pengaturan": bahasa, tema, keluar. Halaman lain (Kontainer dll.) masih "segera".
- Seluruh isi prototipe ikut terbawa (termasuk pilihan tanggal Tren dan jadwal stripping/stuffing). Belum ditinjau agent `peninjau` dan belum di-deploy.

## Perbandingan dengan beranda sistem lama (21 Des 2026)
Beranda lama (Laravel, `DashboardController`/`ChartController`) hanya memuat: (1) tiga angka "Hari ini": kontainer masuk, kontainer keluar, **invoice** (jumlah berstatus `invoiced` hari ini); (2) grafik kontainer masuk/keluar 30 hari; (3) grafik kontainer **invoiced** 30 hari.
| Fitur lama | Di beranda baru |
|---|---|
| Masuk hari ini | Ada |
| Keluar hari ini | Ada |
| Invoice hari ini | **Belum**: butuh alur Finance "keluar → ditagih" (masih dibahas) |
| Grafik masuk/keluar 30 hari | Ada (Tren, chip 30 hari) |
| Grafik invoiced 30 hari | **Belum**: usul seri "Ditagih" di Tren atau kartu terpisah, setelah alur Finance disepakati |
Selebihnya (peta, peringatan, customer, stripping, BA, dll.) adalah tambahan baru.

## Kartu bisa diklik sebagai filter cepat (21 Des 2026)
- Permintaan pemilik: kartu di beranda diklik, langsung ke halaman Kontainer dengan filter otomatis sesuai kartu.
- Sekarang (data contoh): klik membuka halaman Kontainer berisi chip "Filter dari kartu: …" dan tombol Hapus filter. Halaman Kontainer sendiri belum dibangun (sesi terpisah); chip ini diganti filter sungguhan di sana.

| Kartu | Klik | Filter di Kontainer |
|---|---|---|
| Masuk bulan ini / Masuk hari ini / Keluar hari ini | seluruh kartu | arah masuk/keluar + rentang tanggal |
| Perlu tindakanmu | seluruh kartu | kontainer dengan peringatan milik pengguna |
| Keluar belum ditagih | kartu atau baris umur | status keluar belum ditagih (+ umur) |
| Lama tinggal | kartu atau batang | di depo (+ rentang hari) |
| Kargo DG / Tipe kontainer / Porsi customer | kartu atau baris | DG atau tipe atau customer, periode ikut kartu |
| Customer terbanyak di depo | tiap baris | customer tersebut (menggantikan aksi pilih baris) |
| Tidak diklik | Tren masuk/keluar 14 hari (informasi saja, bukan data yang bisa difilter), Peta, Berita acara; Stripping/Stuffing ke daftar sendiri | tidak berubah |

## Shift dan jam istirahat di bar atas (21 Des 2026)
- Bar atas menampilkan "Shift 1 / Shift 2 · jam sekarang (WIB)"; rentang 09.00–21.00 dihapus. Saat jam istirahat tampil "Istirahat · jam".
- Sementara: istirahat 12.00–13.00, Shift 2 mulai 15.00 (angka asumsi, belum disepakati).
- Nanti di Pengaturan aplikasi (belum dibangun): jam istirahat bisa diatur dan ditambah (lebih dari satu per hari), begitu juga jam mulai Shift 2.

## Beranda tersambung ke data Kontainer (22 Des 2026)
Permintaan pemilik: Beranda dan Kontainer saling terkait. Keduanya kini memakai **baris data yang sama** (`dataKontainer()` di `kontainer.js`, hitungan di `beranda-hitung.js`); tidak ada lagi angka contoh.
- **Beranda → Kontainer:** kartu membuka daftar dengan filter yang jumlahnya sama dengan angka kartu; peringatan, baris BA, karcis kegiatan, dan slot peta membuka detail kontainernya; kotak cari meneruskan pencarian.
- **Kontainer → Beranda:** tombol "Lihat di peta" di detail (bila lokasi berpola `Blok A-3-2`: blok A/B/C/R, baris 1–5, kolom 1–8); kegiatan dan BA kontainer tampil di detail; ticker di Beranda membuka tampilan Kontainer. Catat masuk, keluar, kegiatan, dan BA langsung mengubah kartu Beranda.
- **Definisi:** rencana masuk, dibatalkan, dan terhapus tidak dihitung. "Bulan ini" dibanding tanggal yang sama bulan lalu. Top Customer = unit masuk pada periode, selisih terhadap periode sebelumnya; garis = jumlah di depo 30 hari. Lebih dari 14 hari pada peta, tren, dan peringatan = impor saja; kartu Lama tinggal = semua arah.
- **Perlu tindakan Anda** = jumlah kontainer: laporan Krani terbuka, komentar customer, impor > 14 hari, foto < 6; Kepala Depo ke atas ditambah beda data dan ajuan hapus.
- Peringatan contoh yang belum punya data (absensi, tarif customer baru, karcis ditahan) dihapus sampai fiturnya ada. "Rencana masuk" di formulir jadwal dihapus karena server hanya menerima kontainer yang ada di depo.
- Data lama dimuat bertahap (awal tahun atau 182 hari ke belakang, mana yang lebih awal; lebih jauh bila periode atau ekspor memintanya).
