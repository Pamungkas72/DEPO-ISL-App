// Pengaturan non-rahasia. Alamat ISL HUB diisi pemilik saat tautan portal ditetapkan.
export const ALAMAT_ISL_HUB = "https://system-marketing-bd-isl-2026.web.app/index.html"; // sementara
export const REGION_FUNGSI = "asia-southeast2";
export const EMULATOR = { auth: [ "127.0.0.1", 9099 ], firestore: [ "127.0.0.1", 8080 ], fungsi: [ "127.0.0.1", 5001 ] };
// Satu pintu masuk: halaman login ada di portal ISL HUB (chip DEPO ISL), jadi pindah chip tidak memuat halaman baru.
// Aktif sejak 18 Des 2026 (chip DEPO ISL di portal ISL HUB sudah diuji pemilik). Halaman login DEPO dan tombol Keluar mengarah ke portal (#depo).
export const LOGIN_DI_PORTAL = true;
export const ALAMAT_MASUK = () => (LOGIN_DI_PORTAL && ALAMAT_ISL_HUB ? ALAMAT_ISL_HUB + "#depo" : "index.html");

// Absen: data dan aturan di ISL HUB (docs/kesepakatan/kontrak-fungsi-absen-depo.md). DEPO hanya layar.
// Saklar dimatikan sampai fungsi ISL HUB dirilis; pemilik menyalakannya. Mode tiruan (?tiruan=1) hanya di localhost.
export const ABSEN_AKTIF = false;
export const DEPO_ID = "depo-hlc";
export const ALAMAT_ABSEN_HUB = "https://system-marketing-bd-isl-2026.web.app/api/absen/";
