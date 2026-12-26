// Keadaan bersama halaman tautan customer. Modul UI membaca S dan memanggil hook.* (diisi lihat.js) tanpa saling mengimpor.
import { filterKosong, saring, UKURAN_HALAMAN } from "./lihat-logika.js";

export const S = {
  token: "", data: null,
  f: filterKosong(),
  kp: false, // HP: kartu angka dan grafik terlipat bawaan
  ch: "hari", lim: UKURAN_HALAMAN,
  sm: false, pk: [], // mode pilih (HP) dan id kontainer terpilih
  menu: false,
  sel: null, tab: "info", dir: "masuk", // detail kontainer
  vw: null, dk: null, zoom: false, // penampil foto (indeks) dan dokumen (indeks)
  dlg: null, // nama dialog isian yang terbuka: kor | req | lim | zip | xl
  fp: false, // filter terbuka
  rin: new Map(), // id -> {foto, dokumen, urls:Map, blob:Map, mulai:bool}
  xp: "standar", xs: true, // preset kolom Excel dan sertakan ringkasan di ZIP
  rd: { dari: "", sampai: "" }, go: false, // rentang awal dialog minta data
  sw: null, iq: "", // HP: kartu yang sedang digeser; kata cari importir
};
export const hook = { gambar: () => {}, gambarDaftar: () => {}, gambarOverlay: () => {}, gambarGambar: () => {}, toast: () => {}, galat: () => {} };
export const MQ = typeof matchMedia === "function" ? matchMedia("(min-width: 720px)") : { matches: true, addEventListener() {} };
export const sempit = () => !MQ.matches;
export const semua = () => (S.data ? S.data.kontainer : []);
export const tersaring = () => saring(semua(), S.f, S.data.batasHari);
export const kontainerById = (id) => semua().find((k) => k.id === id) || null;
export const permintaanMenunggu = () => !!(S.data && S.data.permintaan && S.data.permintaan.status === "menunggu");
export const diperluas = () => !!(S.data && S.data.rentang);
