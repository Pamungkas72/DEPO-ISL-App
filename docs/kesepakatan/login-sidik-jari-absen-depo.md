# Kesepakatan: sidik jari dan absen di login DEPO ISL (20 Des 2026)

Keputusan pemilik lewat pop-up 20 Des 2026. Melengkapi `login-satu-portal.md` (kontrak form tunggal). Belum dibangun; bangun setelah prototipe layar absen DEPO dikomentari pemilik. Bila perlu menyimpang, berhenti dan tanya. Tanpa data nyata di berkas ini.

## Tujuan
1. Login DEPO punya **sidik jari** (passkey) dan tombol **"Absen hari ini"** persis seperti login ISL HUB, di posisi dan desain yang sama pada kartu yang sama.
2. Layar absen DEPO sama dengan ISL HUB: kamera depan (selfie), GPS, peta zona, formulir dinas luar, Kehadiran saya. Acuan: `docs/kesepakatan/absensi.md` dan `absensi-teknis.md` di repo ISL HUB.
3. **Pengaturan absensi hanya HRD**, dikelola di ISL HUB (zona, template jadwal, persetujuan dinas luar, laporan).
4. ISL HUB (Daily Job) punya kelompok **Tim DEPO**, hanya baca: hasil kerja tim depo dan absensinya.
5. **Kepala Depo** melihat absensi timnya, tanpa mengubah pengaturan, kecuali memegang izin tukar shift (hanya menukar shift timnya).

## Keputusan
| Hal | Keputusan |
|---|---|
| Letak data absen krani | **Disimpan di proyek DEPO** (`depo-isl-1`). ISL HUB membaca ringkasan lewat fungsi khusus hanya baca, terautentikasi, dengan peran HRD/pengurus; tidak ada akses Firestore langsung lintas proyek |
| Aturan verifikasi | **Desain ISL HUB**: selfie, GPS, zona. Lokasi depo = zona yang diatur HRD; jadwal shift krani = template. IP depo dan PIN (kesepakatan jadwal shift 17 Des) menjadi lapisan tambahan opsional, bukan syarat dasar |
| Sumber zona dan template | HRD mengaturnya di ISL HUB; DEPO menerima salinannya lewat fungsi sinkron (satu arah ISL HUB ke DEPO). Krani dan Kepala Depo tidak mengubahnya |
| Pembagian pekerjaan | DEPO dikerjakan di repo ini; ISL HUB di repo ISL HUB lewat sesi terpisah dengan prompt `prompt-isl-hub-absen-depo.md`. Sesi ini tidak menulis ke repo ISL HUB |

## Tabel logika
| Jika | Maka |
|---|---|
| Perangkat mendukung dan sudah mendaftarkan sidik jari | Ikon sidik jari tampil di samping Masuk; sidik jari masuk seperti Masuk biasa. Jika tidak, tersembunyi |
| Sidik jari didaftarkan di portal | Terikat ke alamat portal; kredensial modul tetap diperiksa server modul (DEPO tidak dilonggarkan) |
| Akun krani terjadwal, absensi aktif | Tombol "Absen hari ini" tampil; setelah Masuk membuka layar absen |
| Akun bukan krani, tanpa jadwal, atau Sabtu/Minggu | Tombol absen tidak tampil |
| Absen di dalam zona template | Diterima, dicatat jam server, foto, koordinat, zona |
| Di luar zona | Dinas luar mengikuti aturan ISL HUB |
| Absen masuk kedua di hari sama | Ditolak |
| HRD mengubah zona/template di ISL HUB | Berlaku di DEPO setelah sinkron |
| HRD membuka absensi tim DEPO | Hanya lewat ISL HUB; melihat dan menyetujui sesuai aturan ISL HUB |
| Kepala Depo membuka absensi tim | Hanya baca |
| Kepala Depo punya izin tukar shift | Boleh menukar shift anggota timnya; tidak boleh mengubah zona, template, atau data absen |
| Peran lain di Tim DEPO (Daily Job ISL HUB) | Hanya lihat |
| Customer | Tidak ada tombol absen; data absen tidak pernah terlihat |

## Keamanan
- Absen ditulis hanya lewat Cloud Function (cek zona, jam server). Fungsi baca untuk ISL HUB: CORS dan peran ketat, batas laju, tanpa foto mentah (tautan bertoken pendek bila perlu), data minimum.
- Foto selfie mengikuti `docs/aturan-upload-berkas.md` (≤ 1 MB, tidak pernah publik). Aturan Firestore/Storage baru wajib diuji (akun nonaktif, peran lain, customer).
- Tombol kembali dan keluar mengikuti `login-satu-portal.md`.

## Tambahan keputusan (20 Des 2026, jawaban pemilik)
- **Izin tukar shift dipegang Kepala Depo.** Ia yang mengizinkan/melakukan pertukaran shift anggota timnya sendiri; tidak ada pemberian izin oleh HRD atau Owner. Ia tetap tidak boleh mengubah zona, template, atau data absen.
- **Data absen tim DEPO tampil real time di ISL HUB.** Kolom dan periode sama dengan absensi karyawan ISL HUB (hari ini, riwayat, laporan, persetujuan dinas luar), tanpa batas periode khusus. Untuk akun HRD, **tim DEPO diperlakukan sama dengan karyawan ISL HUB**: bisa dilihat dan dikelola lewat halaman Absensi yang sama, dengan tim DEPO sebagai kelompok.
- **Prototipe layar absen DEPO** diakses oleh Owner, Admin Pusat, Admin Depo, dan Kepala Depo (hak tiap peran: Kepala Depo tukar shift timnya; peran lain sesuai kesepakatan di atas). Belum dibuat; dibangun di sesi baru, dikomentari pemilik dulu.

## Belum diputuskan (tanya sebelum dibangun)
- **Cara real time lintas proyek.** Usulan: tiap absen/perubahan di DEPO langsung didorong oleh fungsi DEPO ke fungsi penerima ISL HUB (terautentikasi, bertanda tangan, idempoten) yang menulis salinan hanya-baca; bukan polling. Perlu disepakati kontrak data kedua sisi.
- Hak persis tiap peran DEPO (Owner, Admin Pusat, Admin Depo, Kepala Depo) di layar absen: lihat saja, ubah, atau setujui.
- Prototipe layar absen DEPO HP dan desktop (belum ada).

## Tidak termasuk
Gaji/potongan, cuti dan sakit, pengenalan wajah, perubahan aturan login ISL HUB di luar kontrak.
