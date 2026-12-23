# Kesepakatan: tautan berbagi customer (tanpa login)

Status: **disetujui pemilik, 22 Des 2026**. Menggantikan bagian akun, Perpanjang, dan jenis tautan di `portal-customer.md`; sisanya (aturan 3 bulan, permintaan data lama, koreksi, unduhan) tetap berlaku.

## Ringkasan
1. **Tidak ada login customer.** Akses dari luar hanya lewat tautan. Rules menolak peran customer di Firestore dan Storage; halaman login tanpa "Daftar akun"; `mintaAkun` selalu menolak.
2. Dua jenis tautan: **satu customer** (semua kontainer satu kode; importir hanya filter halaman) dan **grup forwarder** (2-20 kode yang dipilih Admin/Head). Tidak ada tautan tanpa cakupan.
3. Halaman tautan: di depo atau sudah keluar, lama di depo, filter importir dan status, unduh foto dan dokumen. Tanpa tarif, PIC, kontak sopir, atau komentar staf.
4. Tautan diikat ke **penerima report terdaftar** (1-5 email; satu tautan dipakai bersama). Report baru atau tautan baru mematikan tautan lama. Admin bisa mencabut dan membuat lagi kapan saja.
5. Grup forwarder: **kode 6 angka** ke email terdaftar saat pertama dibuka di sebuah perangkat. Satu customer tanpa kode.
6. **Maksimal 2 perangkat** per tautan (penanda di peramban). Perangkat ke-3 ditolak; 2 yang terdaftar tetap jalan.
7. Mati di **hari ke-7** sejak dibuat. Tidak ada perpanjangan.
8. Pembukaan dan penolakan dicatat (waktu, jenis perangkat, IP) **30 hari**, terlihat Admin dan Head.

## Tabel logika
| Jika | Maka |
|---|---|
| Admin "Kirim report" | Excel + tautan baru ke semua email penerima; setelah terkirim, tautan lama mati |
| Email gagal terkirim | Tautan lama tetap berlaku, tautan baru dibatalkan |
| Penyedia email belum dipasang | "Kirim report" mati; "Buat tautan" + salin manual tetap bisa; tautan grup belum bisa dibuka |
| Penerima diubah (email/kode customer) atau dihapus | Tautan aktifnya mati |
| Perangkat ke-3 membuka | Ditolak dan dicatat |
| Penolakan ke-51 dan seterusnya pada satu tautan dalam satu hari (WIB) | Tetap ditolak, tidak dicatat satu per satu, hanya dihitung; daftar tautan Admin menampilkan "Banyak percobaan: +jumlah" (keputusan pemilik, 23 Des) |
| Peramban mode privat / data situs dihapus | Terhitung perangkat baru |
| Token salah, kedaluwarsa, dicabut | Jawaban "tidak bisa dibuka" yang sama |

## Keputusan terbuka
- **Penyedia email** (pertanyaan #38 rancangan). `functions/email.js` adalah lapisan yang bisa diganti: pilih penyedia, tambah adaptornya di situ, simpan kuncinya di Secret Manager, set `EMAIL_PENYEDIA`. Diuji dengan tiruan/emulator saja.
- Kirim report **terjadwal** otomatis belum dibangun.
- Perkiraan lokasi hanya berupa alamat IP (tanpa layanan geolokasi).
