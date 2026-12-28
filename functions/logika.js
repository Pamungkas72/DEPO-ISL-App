// Logika murni (diuji tanpa emulator): hash kode, validasi permintaan akun, nomor WhatsApp.
import { createHash, randomBytes } from "node:crypto";

export const sha256 = (s) => createHash("sha256").update(s).digest("hex");
export const buatKode = () => randomBytes(32).toString("base64url"); // 43 karakter, 256 bit
export const KODE_TTL_MS = 60_000;
export const kodeBentukSah = (k) => typeof k === "string" && /^[A-Za-z0-9_-]{40,64}$/.test(k);

const EMAIL = /^[^\s@]{1,64}@[^\s@]{1,190}\.[^\s@]{2,}$/;
export function normalisasiWa(v) {
  const d = String(v || "").replace(/[\s\-().]/g, "");
  if (/^\+62\d{8,12}$/.test(d)) return "0" + d.slice(3);
  if (/^62\d{8,12}$/.test(d)) return "0" + d.slice(2);
  if (/^0\d{8,13}$/.test(d)) return d;
  return null;
}
export function validasiPermintaan(d) {
  if (!d || typeof d !== "object") return null;
  const nama = String(d.nama || "").trim(), perusahaan = String(d.perusahaan || "").trim();
  const email = String(d.email || "").trim().toLowerCase(), wa = normalisasiWa(d.wa);
  if (nama.length < 2 || nama.length > 80 || perusahaan.length < 2 || perusahaan.length > 120) return null;
  if (!EMAIL.test(email) || email.length > 120 || !wa) return null;
  return { nama, perusahaan, email, wa };
}

// Sesi pegawai berakhir 24 jam sesudah masuk (keputusan pemilik 28 Des 2026). Rules memakai angka yang sama.
export const BATAS_SESI_DETIK = 24 * 3600;
export const sesiHabis = (token, kiniMs = Date.now()) => !(kiniMs < (Number(token && token.auth_time) + BATAS_SESI_DETIK) * 1000);
// Kode serah-terima melahirkan sesi baru, jadi hanya boleh diminta tepat sesudah masuk dengan password; tanpa ini batas 24 jam bisa diperpanjang terus.
export const baruMasukPassword = (token, kiniMs = Date.now()) => !!token && !!token.firebase && token.firebase.sign_in_provider === "password" && kiniMs < (Number(token.auth_time) + 600) * 1000;
