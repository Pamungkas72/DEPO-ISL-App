// Alamat portal ISL HUB yang boleh memanggil fungsi dari peramban (CORS). Isi saat tautan portal ditetapkan, mis. "https://contoh.example".
export const ASAL_PORTAL = ["https://system-marketing-bd-isl-2026.web.app"]; // sementara, ganti bila domain final ditetapkan
// Alamat halaman customer yang ditaruh di email report. Ganti bila domain pendek ISL sudah dipasang (temuan #9).
export const ALAMAT_TAUTAN = "https://depo-isl-1.web.app/lihat";

// Pelindung biaya tautan publik (docs/kesepakatan/pelindung-biaya-tautan.md).
export const AMBANG_HARIAN = 5000; // satuan (±5 pembacaan) per hari WIB sebelum saklar mati; bisa ditimpa field `ambang` di Firestore sistem/tautanPublik
export const BATAS_BUKA_JAM = 30; // buka daftar per tautan
export const BATAS_RINCIAN_JAM = 120; // buka rincian satu kontainer per tautan
export const BATAS_FOTO_JAM = 300; // unduh satu berkas per tautan
export const RINGKASAN_MENIT = 15;
export const BATAS_CATAT_TOLAK = 50; // catatan penolakan per tautan per hari; sisanya hanya dihitung
