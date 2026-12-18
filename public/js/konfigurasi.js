// Pengaturan non-rahasia. Alamat ISL HUB diisi pemilik saat tautan portal ditetapkan.
export const ALAMAT_ISL_HUB = "https://system-marketing-bd-isl-2026.web.app/index.html"; // sementara
export const REGION_FUNGSI = "asia-southeast2";
export const EMULATOR = { auth: [ "127.0.0.1", 9099 ], firestore: [ "127.0.0.1", 8080 ], fungsi: [ "127.0.0.1", 5001 ] };
// Satu pintu masuk: halaman login ada di portal ISL HUB (chip DEPO ISL), jadi pindah chip tidak memuat halaman baru.
// Ubah menjadi true setelah chip DEPO ISL di portal ISL HUB aktif; sebelum itu login tetap di halaman ini.
export const LOGIN_DI_PORTAL = false;
export const ALAMAT_MASUK = () => (LOGIN_DI_PORTAL && ALAMAT_ISL_HUB ? ALAMAT_ISL_HUB + "#depo" : "index.html");
