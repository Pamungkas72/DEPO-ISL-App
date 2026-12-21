# Progres: prototipe Beranda Depo

| Item | Keterangan |
|---|---|
| Prototipe | `docs/prototipe/beranda-depo.html` (draf 1, 20 Des 2026) |
| Artefak pratinjau (pribadi) | https://claude.ai/artifact/ErHTmYA3ho5n2HdTUarPaq, hanya pemilik; komentar di sana membangunkan sesi |
| Kesepakatan | `docs/kesepakatan/beranda-depo.md` |

## Catatan arsitektur (dari sistem lama, `docs/pemetaan-data-legacy-ke-firestore.md`)
- Status kontainer lama `get_in` / `get_out` / `invoiced` menjadi `in_depo` / `out` / `invoiced`. Kartu "Di depo" = jumlah `in_depo`; "Masuk/Keluar hari ini" dari `gateIn.at` / `gateOut.at`; umur tumpukan dihitung dari tanggal masuk.
- Lama 207 kontainer `get_in` mungkin data basi; angka beranda baru boleh dipercaya setelah verifikasi lapangan.
- Sistem lama punya 5 baris `depo` (nama teks bebas di `ct_tps_asal`); prototipe memakai 3 depo (HLC, Pasoso, Karem) sesuai rancangan peran. Perlu dicocokkan saat migrasi.
- Sistem lama tidak punya blok/baris/kolom penumpukan; peta slot memakai data baru (lokasi penumpukan diisi krani/admin).
- Ajuan hapus, absen, peringatan beda data adalah konsep baru, belum ada di sistem lama.

## Selanjutnya
Ega merevisi lewat komentar di artefak per halaman; sesi membaca komentar dan memperbarui prototipe.

## Keputusan baru (Ega, 21 Des 2026)
- Depo HLC dipakai beberapa perusahaan sejenis ISL. **Peta dan angka beranda hanya memuat kargo milik ISL**; area dan kargo perusahaan lain tidak dipetakan (ditandai "tidak dipetakan" di pemeta layout).
- Kapasitas "slot" pada beranda berarti slot di **area ISL**, bukan seluruh lapangan. Angka 160 pada prototipe masih contoh sampai denah ISL selesai digambar.
- Denah baru digambar di artefak "Pemeta Layout Depo HLC" (render ulang berpagar, gudang cold storage, ruang B-handle/operator, 1 gerbang IN/OUT). Hasil akhirnya diarsipkan sebagai denah yang bisa dibagikan.
- Tier maksimal 5, rata-rata lapangan 4.
