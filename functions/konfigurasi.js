// Alamat portal ISL HUB yang boleh memanggil fungsi dari peramban (CORS). Isi saat tautan portal ditetapkan, mis. "https://contoh.example".
export const ASAL_PORTAL = ["https://system-marketing-bd-isl-2026.web.app"]; // sementara, ganti bila domain final ditetapkan

// Jadwal shift dikirim satu arah ke ISL HUB (fungsi jadwalDepoTerima, token OIDC akun layanan fungsi ini).
export const DEPO_ID = "depo-hlc";
export const ALAMAT_JADWAL_HUB = "https://asia-southeast2-system-marketing-bd-isl-2026.cloudfunctions.net/jadwalDepoTerima";
