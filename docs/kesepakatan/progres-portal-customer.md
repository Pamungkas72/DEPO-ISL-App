# Progres: portal customer, Tautan berbagi (admin), Krani melapor

Dibangun 22 Des 2026 sesuai `portal-customer.md` dan `laporan-krani.md`. Uji: tampilan 114, fungsi 59, aturan akses 46 (hijau). Ditinjau agent `peninjau`; temuan sedang sudah diperbaiki.

## Belum / menyimpang
- Pratinjau PDF dokumen di halaman butuh `frame-src blob:` di CSP atau pdf.js (sekarang kartu + Unduh).
- Pratinjau foto, Excel, ZIP butuh CORS bucket Storage (`tugas-pemilik.md`); indeks Firestore `customerId`+`tglKeluar` dan TTL `permintaanData` perlu diaktifkan pemilik.
- Kolom No. IR di Excel kosong sampai fitur IR dibangun; Forwarder dan Nama sopir sengaja bukan kolom publik. Nomor dokumen PDF masih sementara (penomoran resmi menunggu server).
- Galat validasi di dialog tidak dipulihkan saat digambar ulang (hanya nilai isian dan fokus).
- Portal diuji dengan API tiruan; uji end-to-end terhadap fungsi sungguhan menunggu deploy.
- Sesi berikutnya: IR/denah/bon muat/karcis, Pusat laporan + email, halaman Customer/Tarif, Dokumen, Hapus, Akun.
