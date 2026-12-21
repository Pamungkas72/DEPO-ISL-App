# Serah terima: denah layout Depo HLC (21 Des 2026)

Dibuat untuk sesi baru yang fokus ke denah. Baca juga `docs/kesepakatan/progres-beranda-depo.md` dan `docs/kesepakatan/beranda-depo.md`.

## Tujuan
Denah bersih berskala area ISL di depo HLC: dibagikan atau diarsipkan untuk customer, dan jadi dasar peta penumpukan di beranda depo (prototipe `docs/prototipe/beranda-depo.html`).

## Artefak (ada di luar repo, privat)
| Artefak | Isi | Slug | Versi terakhir |
|---|---|---|---|
| Pemeta Layout Depo HLC | alat gambar denah (satu berkas HTML + SVG) | `df93ef8f-1199-4914-aa3e-9c26dff7402a` | `1797831551-ebc7` |
| Beranda depo (prototipe) | prototipe yang sudah disepakati (palet C Navy Oranye) | `7028645f-4aea-48f1-a905-6f347822bbda` | `1797829301-4eac` |
| Canvas desain putaran 1–3 | pilihan desain (dipilih 2C, palet C) | `2bae239f-cf02-490d-94ff-c12e09769cfd` | `1797781757-b549` |

Citra satelit dan PDF denah acuan proyek lama **tidak ada di repo** (memuat nama perusahaan lain). Keduanya hanya di artefak Pemeta, sebagai latar "Citra satelit HLC" dan "Denah acuan". Jangan menyalin nama perusahaan lain dari PDF itu.

Sumber lokal sesi ini (bisa hilang): `/tmp/claude-0/s/053928910200/scratchpad/mapper/index.html`. Cara termudah melanjutkan: `read_artifact` slug Pemeta lalu `edit_version` atau `publish_files`.

## Keputusan pemilik (Ega)
- Hanya kargo **ISL** yang dipetakan. Depo dipakai beberapa perusahaan sejenis, area mereka tidak digambar.
- Batas lahan: **pagar hijau bagian dalam** (garis terluar yang benar-benar dipakai).
- Satu gerbang IN/OUT di bawah (15,91 m). Pos/loket ISL di ujung seberang gerbang.
- Gudang cold storage di kiri, dirancang lebih baik dari denah acuan (nilai jual ke customer). Isi: zona beku −18 °C, zona dingin +2…+8 °C, kantor dan entry operasional gudang di bawah.
- **Pintu dock D1–D6 di dinding kanan gudang**, menghadap tumpukan di depannya. Tumpukan itu adalah **isotank kosong**, bukan reefer.
- **Panel mesin pendingin menempel ke dinding kiri gudang**; sisa celah ke DG dipakai untuk manuver jalan.
- Tumpukan DG di kiri gudang; Blok D, Blok E, Blok F2 (DG/isotank) sesuai angka denah acuan.
- Parkir motor dan mobil, ruang B-handle/operator, dua tower lampu ikut digambar. Angka ukuran (dimensi) dari denah acuan ikut dibawa.
- Tier maksimum 5, rata-rata 4.
- Dihapus atas permintaan: panah arus merah/hijau, area perusahaan lain, "open yard ISL" acuan, pagar pemisah tengah, latar "Denah bersih v1", alat yang tak terpakai (bangunan, jalur, reefer, arus kendaraan, area perusahaan lain, pintu).

## Fitur alat saat ini
Gambar dan geser objek, panel properti (baris, kolom, tier), ringkasan kapasitas, panel ukuran dan luas (lahan 24.771,8 m², keliling 641 m, per jenis), zoom (tombol + Ctrl-roda), ekspor PNG/SVG dan JSON. Data tersimpan di `localStorage` kunci `depo-layout-v1`; denah bawaan dimuat sekali per penanda `depo-layout-seedN` (sekarang `seed17`).

## Pelajaran dari galat
- Jangan mengosongkan `store.bersih2` di luar blok seed: itu sempat membuat denah kosong setiap halaman dibuka (sudah diperbaiki).
- Menaikkan nomor `seedN` memuat ulang denah bawaan dan **menimpa gambar pengguna** di peramban yang sama. Peringatkan pemilik untuk menyalin JSON dulu.
- Nama fungsi `snap` sudah dipakai alat ekspor; jangan dipakai ulang untuk fitur lain.

## Belum selesai / pertanyaan terbuka
1. Gerbang samping (acuan) 14,98 m: pertahankan atau hapus? (belum dijawab)
2. Ukuran tumpukan isotank kosong (8×48 m, 3 kolom × 12 baris) adalah **asumsi**; minta pemilik menyesuaikan.
3. Tombol **Undo/Redo** pernah dibuat tetapi ditarik (dicurigai terkait kehilangan data). Pasang lagi bersama tombol "Simpan cadangan" (salinan JSON otomatis).
4. Cantumkan luas lahan dan keliling di kop gambar supaya ikut ke unduhan PNG/SVG?
5. Area manuver antara DG dan panel pendingin: gambar sebagai area jalur berlabel? (jenis "Jalur" sudah disembunyikan, perlu dimunculkan lagi).
6. Pemeriksaan tampilan otomatis artefak sempat gagal (`not_alone`); verifikasi memakai Playwright sendiri.

## Langkah berikut
1. Pemilik menyelesaikan gambar sisa blok; sesi membaca JSON/komentar lalu merapikan.
2. Gambar ulang peta penumpukan di prototipe beranda dari denah final (blok, area DG, kapasitas tier 5/4); samakan `docs/prototipe/beranda-depo.html` dan artefaknya.
3. Perbarui `docs/kesepakatan/beranda-depo.md`; arsipkan denah final (SVG/PNG) yang bisa dibagikan ke customer tanpa data nyata.
4. Bila denah dibagikan ke customer: dokumen formal atau operasional? (tanya pemilik, lihat aturan dokumen cetak).

## Catatan keamanan
Tidak ada data nyata di denah atau dokumen ini (hanya bentuk, ukuran, dan label generik). Temuan terbuka: 1 tinggi, 1 sedang, 2 rendah (`docs/keamanan/temuan-terbuka.md`).
