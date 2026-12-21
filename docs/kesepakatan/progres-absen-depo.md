# Progres: absen DEPO (20 Des 2026)

Acuan: `kontrak-fungsi-absen-depo.md`, `kontrak-absen-lintas-proyek.md`, `login-sidik-jari-absen-depo.md`, prototipe `docs/prototipe/absen-depo.html`. Tanpa data nyata.

## Selesai (sisi DEPO)
- Portal: `#btn-bio` dan `#btn-absen` ada di form (urutan sesuai kontrak), tersembunyi bawaan; Absen tampil bila `ABSEN_AKTIF`. Uji kontrak diperluas (`aksiTambahan`).
- Serah terima: `#k=<kode>&ke=absen` membuka layar absen.
- Klien API `public/js/absen-api.js` (Bearer ID token, `idKlien`, pemetaan kode galat ke ID/EN, ulang sekali untuk `TOKEN_KEDALUWARSA`/jaringan, selfie <= 1 MB tajam, lampiran 3 x 1 MB, tautan foto bertoken). Tiruan fungsi: `absen-tiruan.js` (pratinjau lokal `absen.html?tiruan=normal|luar|tanpa-shift|tak-tertaut|hub-mati|pulang-awal`, hanya localhost).
- Layar `absen.html`: absen masuk/pulang (kamera depan dengan bingkai kepala-bahu, GPS), pulang awal dengan konfirmasi, di luar zona + dinas luar sekunder (lampiran opsional), Kehadiran saya (KPI, donat, batang 14 hari, riwayat), Tim (hanya Kepala Depo). Admin Depo dan Krani tanpa tab Tim; Owner/Admin Pusat tidak wajib absen. Tanpa antrean offline; gagal = pesan + Coba lagi dengan `idKlien` sama.
- Hosting: `camera=(self)`, `geolocation=(self)`, CSP `connect-src` + host ISL HUB, `/absen` no-store.
- Pengirim jadwal: `jadwalShift/{tanggal}` (Kepala Depo/Owner), pemicu + ulang tiap 15 menit, versi naik, kirim ulang idempoten, OIDC; aturan Firestore + uji.
- Teks ID/EN lengkap; uji otomatis hijau (tampilan 23, aturan + pengirim di emulator 27, jadwal murni 3).

## Belum / menunggu
- `ABSEN_AKTIF=false` sampai fungsi ISL HUB dirilis (pemilik menyalakan).
- Akun layanan pengirim jadwal, `DEPO_SA_EMAIL`, depoId `depo-hlc`: `docs/keamanan/tugas-pemilik.md`.
- Push pengingat: butuh konfigurasi messaging + VAPID ISL HUB; aplikasi Firebase kedua + service worker + `absenTokenDaftar` belum dibangun.
- Sidik jari `#btn-bio` di DEPO: tersembunyi (passkey dikelola portal ISL HUB).
- Peta zona: kontrak tidak memberi geometri zona; layar menampilkan jarak dari respons `DI_LUAR_ZONA`. Ringkasan `hadir` diasumsikan tidak termasuk `terlambat`/`dinas` di donat; minta ISL HUB memastikan.
- Layar penyusun jadwal Kepala Depo belum ada (hanya koleksi, aturan, dan pengirim).
- Ringkasan kerja Tim DEPO: fitur terpisah, belum dikontrakkan.

## Perbaikan setelah tinjauan (21 Des 2026)
- Foto tim memakai `foto.t`, `absenTimDepo` dipanggil dengan `tanggal`; rentang jadwal dari id dokumen (termasuk yang dikosongkan) dan bagian bersambung; izin kamera/lokasi hanya di `/absen`; CSP tanpa host cloudfunctions ISL HUB; status galat direset setelah sukses.
- Pertanyaan untuk ISL HUB: `jadwalDepoTerima` perlu menerima `entri: []` (bagian yang seluruh tanggalnya dikosongkan) agar shift lama terhapus.
