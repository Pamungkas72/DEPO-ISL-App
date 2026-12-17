# Prototipe DEPO ISL

Prototipe yang bisa diklik untuk menyepakati alur dan tampilan **sebelum dibangun**. Seluruh data fiktif (nama, nomor kontainer, nomor polisi). Foto diwakili gambar contoh.

## Cara membuka
Buka berkas `.html` di peramban (tanpa server). Bilah atas prototipe: layar **HP/Desktop**, bahasa **ID/EN**, tema **Terang/Gelap**, dan **Lihat tur lagi**.

## Daftar
| Berkas | Isi | Status |
|---|---|---|
| `krani-penerimaan.html` | Penerimaan oleh krani, 3 langkah: data fisik, foto & kondisi, tinjau dan kunci; penggabungan dengan catatan admin loket | Draf 2 (revisi atas komentar Ega, 17 Des 2026) |

| `pemberitahuan-masuk.html` | Pemberitahuan kontainer masuk (H-7 sampai H-1): customer di portal, admin depo mencatat atas nama customer, krani memakainya saat tiba | Draf 1 untuk ditinjau (17 Des 2026) |

Tangkapan layar ada di `tangkapan/` (awalan `pm-` untuk pemberitahuan masuk).

## Arah desain (keputusan Ega, 16 Des 2026)
- **Desain baru penuh**, dengan **tur pengenalan singkat** saat pertama dipakai.
- Acuan visual: **tema ISL HUB** (navy, oranye aksen, Inter).
- Aturan antarmuka: HP dan desktop, terang dan gelap, ID dan English, tombol berawalan kata kerja, label selalu terlihat, sasaran sentuh minimal 44 px, tanpa angka biaya untuk krani.

## Perubahan draf 2 (keputusan Ega, 17 Des 2026)
1. **3 langkah**: foto dan kondisi digabung. Konsep seperti BAST di ISL Hub: bila ada kerusakan, foto kerusakan menjadi lampiran Berita Acara yang **disusun admin depo** dari temuan krani.
2. **Data fisik krani**: nama sopir, nomor polisi, nomor telepon, nomor kontainer, nomor seal. **Semua boleh kosong**; yang kosong dilengkapi admin depo. Forwarder, pemilik, ukuran, jenis, dan dokumen impor diisi admin.
3. **Satu data, tidak ganda**: pencatat pertama bisa admin (di loket) atau krani. Yang kedua memakai catatan yang sudah ada (cocok lewat nomor kontainer atau nomor polisi). Bila isinya **berbeda**, muncul peringatan dan pemberitahuan ke admin depo dan Kepala Depo; kedua nilai tetap tersimpan.
4. Foto boleh dari **kamera atau galeri**. Tur dipertahankan.

## Keputusan Ega atas pertanyaan draf 2 (17 Des 2026)
- Bila data beda, **nilai sementara mengikuti kategori** (kedua nilai tetap tersimpan, admin depo dan Kepala Depo diberi tahu, **Kepala Depo memverifikasi**):

| Kategori | Dipercaya sementara |
|---|---|
| Nomor kontainer, nomor seal | **Catatan admin** (admin memegang dokumen) |
| Nomor polisi, nama sopir, nomor telepon sopir, lokasi penumpukan | **Temuan krani** (melihat langsung di lapangan) |

  Nomor telepon dan lokasi penumpukan dikelompokkan bersama sopir/lapangan atas dugaan saya; mohon dikoreksi bila keliru.
- Lokasi penumpukan (blok/baris/tier): **krani mengisi, opsional**; bila kosong admin yang isi.
- Nomor polisi: **satu kolom**.
- Ukuran dan jenis kontainer: diisi admin (belum ada keberatan; konfirmasi saat meninjau draf 2).

## Pemberitahuan masuk (usulan, belum disepakati)
Pemberitahuan **bukan kontainer**: catatan terpisah (`diumumkan → tiba | batal | kedaluwarsa`) yang ditautkan ke kontainer saat tiba. Satu nomor kontainer hanya punya satu pemberitahuan aktif. Tanggal rencana masuk lewat 3 hari tanpa kedatangan: keluar dari daftar aktif otomatis. Customer hanya melihat milik akunnya; krani hanya melihat nomor, ukuran, dan jenis (tanpa BL, customer, atau biaya). Kontainer tiba tanpa pemberitahuan tetap diterima dan ditandai.
