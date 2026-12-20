# Kesepakatan: sidik jari dan absen di login DEPO ISL (20 Des 2026)

Keputusan pemilik lewat pop-up 20 Des 2026. Melengkapi `login-satu-portal.md` (kontrak form tunggal). Belum dibangun; bangun setelah prototipe layar absen DEPO dikomentari pemilik. Bila perlu menyimpang, berhenti dan tanya. Tanpa data nyata di berkas ini.

## Tujuan
1. Login DEPO punya **sidik jari** (passkey) dan tombol **"Absen hari ini"** persis seperti login ISL HUB, di posisi dan desain yang sama pada kartu yang sama.
2. Layar absen DEPO sama dengan ISL HUB: kamera depan (selfie), GPS, peta zona, formulir dinas luar, Kehadiran saya. Acuan: `docs/kesepakatan/absensi.md` dan `absensi-teknis.md` di repo ISL HUB.
3. **Pengaturan absensi hanya HRD**, dikelola di ISL HUB (zona, aturan absen, persetujuan dinas luar, laporan); jadwal shift krani tetap disusun Kepala Depo/Owner.
4. ISL HUB (Daily Job) punya kelompok **Tim DEPO**, hanya baca: hasil kerja tim depo dan absensinya.
5. **Kepala Depo** melihat absensi timnya, tanpa mengubah pengaturan, kecuali memegang izin tukar shift (hanya menukar shift timnya).

## Keputusan
| Hal | Keputusan |
|---|---|
| Letak data absen krani | **Disimpan di proyek DEPO** (`depo-isl-1`). ISL HUB mendapat data lewat fungsi khusus (baca atau dorong, mekanismenya belum diputuskan; tujuannya real time), terautentikasi, peran HRD/pengurus; tidak ada akses Firestore langsung lintas proyek |
| Aturan verifikasi | **Desain ISL HUB**: selfie, GPS, zona. Lokasi depo = zona yang diatur HRD. IP depo dan PIN dari kesepakatan 17 Des: status (syarat atau opsional) **belum diputuskan**, lihat bawah |
| Siapa mengatur apa | **Jadwal shift krani tetap disusun Kepala Depo/Owner** (`jadwal-shift-krani.md`, tidak berubah). **HRD mengatur zona lokasi depo dan aturan absen** (toleransi, dinas luar) di ISL HUB; DEPO menerima salinannya satu arah. Krani dan Kepala Depo tidak mengubah zona/aturan. Menandai mana yang menggantikan kesepakatan 17 Des: lihat "Belum diputuskan" |
| Pembagian pekerjaan | DEPO dikerjakan di repo ini; ISL HUB di repo ISL HUB lewat sesi terpisah dengan prompt `prompt-isl-hub-absen-depo.md`. Sesi ini tidak menulis ke repo ISL HUB |

## Tabel logika
| Jika | Maka |
|---|---|
| Perangkat mendukung dan sudah mendaftarkan sidik jari | Ikon sidik jari tampil di samping Masuk; sidik jari masuk seperti Masuk biasa. Jika tidak, tersembunyi |
| Sidik jari didaftarkan di portal | Terikat ke alamat portal; kredensial modul tetap diperiksa server modul (DEPO tidak dilonggarkan) |
| Akun krani terjadwal, absensi aktif | Tombol "Absen hari ini" tampil; setelah Masuk membuka layar absen |
| Akun tanpa shift terjadwal pada hari itu | Tombol absen tidak tampil. Wajib absen: Krani, Admin Depo, Kepala Depo (`rancangan-peran-dan-dokumen-penerimaan.md`). Depo jalan bergantian shift, jadi tidak ada aturan Sabtu/Minggu ala kantor |
| Absen di dalam zona depo pada shift terjadwal | Diterima, dicatat jam server, foto, koordinat, zona |
| Di luar zona | Dinas luar mengikuti aturan ISL HUB |
| Absen masuk kedua pada shift yang sama | Ditolak (satu catatan = satu shift; Shift 2 bisa lewat tengah malam) |
| HRD mengubah zona/aturan absen di ISL HUB | Berlaku di DEPO setelah sinkron |
| HRD membuka absensi tim DEPO | Hanya lewat ISL HUB; melihat dan menyetujui sesuai aturan ISL HUB |
| Kepala Depo membuka absensi tim | Hanya baca |
| Kepala Depo punya izin tukar shift | Boleh menukar shift anggota timnya; tidak boleh mengubah zona, aturan absen, atau data absen |
| Peran lain di Tim DEPO (Daily Job ISL HUB) | Hanya lihat |
| Customer | Tidak ada tombol absen; data absen tidak pernah terlihat |

## Keamanan
- Absen ditulis hanya lewat Cloud Function (cek zona, jam server). Fungsi lintas proyek untuk ISL HUB: CORS dan peran ketat, batas laju, tanpa foto mentah (tautan bertoken pendek bila perlu), data minimum.
- Foto selfie mengikuti `docs/aturan-upload-berkas.md` (≤ 1 MB, tidak pernah publik). Aturan Firestore/Storage baru wajib diuji (akun nonaktif, peran lain, customer).
- Tombol kembali dan keluar mengikuti `login-satu-portal.md`.

## Tambahan keputusan (20 Des 2026, jawaban pemilik)
- **Izin tukar shift dipegang Kepala Depo.** Ia yang mengizinkan/melakukan pertukaran shift anggota timnya sendiri; tidak ada pemberian izin oleh HRD atau Owner. Ia tetap tidak boleh mengubah zona, template, atau data absen.
- **Data absen tim DEPO tampil real time di ISL HUB.** Kolom dan periode sama dengan absensi karyawan ISL HUB (hari ini, riwayat, laporan, persetujuan dinas luar), tanpa batas periode khusus. Untuk akun HRD, **tim DEPO diperlakukan sama dengan karyawan ISL HUB**: bisa dilihat dan dikelola lewat halaman Absensi yang sama, dengan tim DEPO sebagai kelompok.
- **Prototipe layar absen DEPO** diakses oleh Owner, Admin Pusat, Admin Depo, dan Kepala Depo (hak tiap peran: Kepala Depo tukar shift timnya; peran lain sesuai kesepakatan di atas). Belum dibuat; dibangun di sesi baru, dikomentari pemilik dulu.

## Belum diputuskan (tanya sebelum dibangun)
- **Pertentangan dengan `jadwal-shift-krani.md` (17 Des):** apakah IP depo + PIN tetap **syarat** absen atau menjadi opsional, dan apakah template HRD menggantikan penyusunan jadwal 30 hari oleh Kepala Depo/Owner. Sampai diputuskan, `jadwal-shift-krani.md` yang berlaku untuk keduanya.
- **Cara real time lintas proyek.** Usulan: tiap absen/perubahan di DEPO langsung didorong oleh fungsi DEPO ke fungsi penerima ISL HUB (terautentikasi, bertanda tangan, idempoten) yang menulis salinan hanya-baca; bukan polling. Perlu disepakati kontrak data kedua sisi.
- Hak persis tiap peran DEPO (Owner, Admin Pusat, Admin Depo, Kepala Depo) di layar absen: lihat saja, ubah, atau setujui.
- Prototipe layar absen DEPO HP dan desktop (belum ada).

## Tidak termasuk
Gaji/potongan, cuti dan sakit, pengenalan wajah, perubahan aturan login ISL HUB di luar kontrak.
