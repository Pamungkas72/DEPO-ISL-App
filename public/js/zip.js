// Penulis ZIP "store" (tanpa kompresi), murni JS. Tanpa ZIP64: maks 65535 entri dan 4 GB.
const TABEL = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; }
  return t;
})();

export function crc32(data) {
  let c = 0xffffffff;
  for (let i = 0; i < data.length; i++) c = TABEL[(c ^ data[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

// Tanggal/jam DOS (jam lokal, resolusi 2 detik, minimal 1980).
function waktuDos(d) {
  const th = Math.max(1980, d.getFullYear());
  return { tgl: ((th - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate(), jam: (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1) };
}

/** berkas: [{nama, data:Uint8Array}] → Uint8Array ZIP. Nama UTF-8 (flag bit 11). Galat: zip_terlalu_besar. */
export function buatZip(berkas, { waktu = new Date() } = {}) {
  const enc = new TextEncoder(), { tgl, jam } = waktuDos(waktu);
  const lokal = [], pusat = [];
  let offset = 0;
  if (berkas.length > 0xffff) throw Object.assign(new Error("zip_terlalu_besar"), { kode: "zip_terlalu_besar" });
  for (const b of berkas) {
    const nama = enc.encode(b.nama), crc = crc32(b.data), n = b.data.length;
    const h = new DataView(new ArrayBuffer(30));
    h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x0800, true); h.setUint16(8, 0, true);
    h.setUint16(10, jam, true); h.setUint16(12, tgl, true); h.setUint32(14, crc, true); h.setUint32(18, n, true); h.setUint32(22, n, true);
    h.setUint16(26, nama.length, true); h.setUint16(28, 0, true);
    const c = new DataView(new ArrayBuffer(46));
    c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true); c.setUint16(6, 20, true); c.setUint16(8, 0x0800, true); c.setUint16(10, 0, true);
    c.setUint16(12, jam, true); c.setUint16(14, tgl, true); c.setUint32(16, crc, true); c.setUint32(20, n, true); c.setUint32(24, n, true);
    c.setUint16(28, nama.length, true); c.setUint32(42, offset, true);
    lokal.push(new Uint8Array(h.buffer), nama, b.data);
    pusat.push(new Uint8Array(c.buffer), nama);
    offset += 30 + nama.length + n;
  }
  const ukPusat = pusat.reduce((a, x) => a + x.length, 0);
  if (offset + ukPusat > 0xffffffff) throw Object.assign(new Error("zip_terlalu_besar"), { kode: "zip_terlalu_besar" });
  const e = new DataView(new ArrayBuffer(22));
  e.setUint32(0, 0x06054b50, true); e.setUint16(8, berkas.length, true); e.setUint16(10, berkas.length, true);
  e.setUint32(12, ukPusat, true); e.setUint32(16, offset, true);
  const hasil = new Uint8Array(offset + ukPusat + 22);
  let p = 0;
  for (const x of [...lokal, ...pusat, new Uint8Array(e.buffer)]) { hasil.set(x, p); p += x.length; }
  return hasil;
}
