// Tiruan fungsi absen ISL HUB untuk uji dan pratinjau lokal (hanya localhost, ?tiruan=<skenario>). Data fiktif.
const WIB = () => new Date(Date.now() + 7 * 3600_000).toISOString();
const ok = (data) => ({ status: 200, json: async () => ({ ok: true, data }) });
const gal = (kode, rinci, status = 422) => ({ status, json: async () => ({ ok: false, kode, pesan: kode, rinci }) });

export function buatFetchTiruan(skenario = "normal") {
  const catat = []; // catatan hari ini
  const kerja = ["normal", "luar", "tanpa-shift", "tak-tertaut", "hub-mati", "pulang-awal"].includes(skenario) ? skenario : "normal";
  return async (url, opsi) => {
    const nama = String(url).split("/").pop().split("?")[0];
    const badan = opsi && opsi.body ? JSON.parse(opsi.body) : {};
    if (kerja === "hub-mati") throw new TypeError("jaringan");
    if (kerja === "tak-tertaut") return gal("AKUN_BELUM_TERTAUT", {}, 403);
    const tgl = WIB().slice(0, 10), jam = WIB().slice(11, 16);
    const masuk = catat.find((c) => c.jenis === "masuk"), pulang = catat.find((c) => c.jenis === "pulang");
    if (nama === "absenRiwayatSaya") return ok({
      hariIni: masuk ? { tanggal: tgl, status: "tepat", masuk: { jamWib: masuk.jam, zona: "Zona Contoh" }, pulang: pulang ? { jamWib: pulang.jam } : null, shift: 1 } : null,
      jadwal: kerja === "tanpa-shift" ? null : { shift: 1, mulai: "09:00", selesai: "21:00" }, bisaAbsen: kerja !== "tanpa-shift" && !pulang,
      ringkasan: { hadir: 15, terlambat: 2, dinas: 0, tidakHadir: 0, pulangAwal: 1 },
      riwayat: [{ tanggal: "2026-12-18", shift: 1, status: "tepat", telatMenit: 0, masuk: { jamWib: "09:02", zona: "Zona Contoh" }, pulang: { jamWib: "21:03", status: "normal" } }, { tanggal: "2026-12-17", shift: 1, status: "terlambat", telatMenit: 24, masuk: { jamWib: "09:24", zona: "Zona Contoh" }, pulang: { jamWib: "21:01", status: "normal" } }], dinas: [] });
    if (nama === "absenCatat") {
      if (kerja === "tanpa-shift") return gal("TIDAK_TERJADWAL");
      if (kerja === "luar") return gal("DI_LUAR_ZONA", { jarak: 320, zona: "Zona Contoh" });
      if (typeof badan.foto !== "string" || badan.foto.length < 10) return gal("FOTO_TIDAK_VALID", {}, 400);
      if (badan.jenis === "masuk" && masuk) return gal("SUDAH_MASUK", { tanggal: tgl }, 409);
      if (badan.jenis === "pulang" && kerja === "pulang-awal" && !badan.awal) return gal("PULANG_AWAL", { selesai: "21:00" }, 409);
      catat.push({ jenis: badan.jenis, jam });
      return ok({ status: "tepat", jam: WIB(), jamWib: jam, zona: "Zona Contoh", terlambat: false, telatMenit: 0, jarak: 12, tanggal: tgl, shift: 1, pulangStatus: badan.jenis === "pulang" ? (badan.awal ? "awal" : "normal") : undefined });
    }
    if (nama === "absenDinasLuarAjukan") return ok({ id: "dl-contoh", status: "menunggu", otomatis: false });
    if (nama === "absenTimDepo") return ok({ depoId: "depo-hlc", tanggal: tgl, anggota: [
      { pegawaiId: "p1", nama: "Andi Contoh", peran: "Krani", shift: 1, status: "tepat", telatMenit: 0, masuk: { jamWib: "09:02", zona: "Zona Contoh", foto: { t: "tokencontoh0123456789", kedaluwarsaDetik: 300 } }, pulang: null },
      { pegawaiId: "p2", nama: "Budi Contoh", peran: "Krani", shift: 2, status: "belum", telatMenit: 0, masuk: null, pulang: null }], ringkasan: { tepat: 1, terlambat: 0, dinas: 0, belum: 1, tidakHadir: 0 } });
    return gal("DATA_TIDAK_VALID", {}, 400);
  };
}
