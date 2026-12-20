// Logika murni pengirim jadwal DEPO -> ISL HUB (kontrak: docs/kesepakatan/kontrak-fungsi-absen-depo.md, jadwalDepoTerima).
import { sha256 } from "./logika.js";

export const MAKS_ENTRI = 120, MAKS_HARI = 62;
export const tanggalSah = (s) => typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s + "T00:00:00Z"));
const UID = /^[A-Za-z0-9]{6,128}$/;
const hari = (s) => Math.round(Date.parse(s + "T00:00:00Z") / 86_400_000);

// docs: [{ id: "YYYY-MM-DD", shifts: { <uidDepo>: 1 | 2 | null } }] -> entri kontrak. Nilai di luar 1/2/null dan uid aneh dibuang.
export function susunEntri(docs) {
  const e = [];
  for (const d of [...docs].filter((x) => tanggalSah(x.id)).sort((a, b) => a.id.localeCompare(b.id))) {
    for (const uid of Object.keys(d.shifts || {}).filter((k) => UID.test(k)).sort()) {
      const v = d.shifts[uid];
      if (v === 1 || v === 2) e.push({ uidDepo: uid, tanggal: d.id, shift: v });
      else if (v === null) e.push({ uidDepo: uid, tanggal: d.id, shift: null }); // libur eksplisit
    }
  }
  return e;
}
// Pecah menjadi bagian: maks 120 entri dan rentang <= 62 hari per permintaan; satu tanggal tidak dipecah.
export function pecahBagian(entri) {
  const perTgl = new Map();
  for (const x of entri) { if (!perTgl.has(x.tanggal)) perTgl.set(x.tanggal, []); perTgl.get(x.tanggal).push(x); }
  const out = []; let cur = null;
  for (const [tgl, xs] of [...perTgl].sort((a, b) => a[0].localeCompare(b[0]))) {
    if (xs.length > MAKS_ENTRI) throw new Error("terlalu banyak entri pada satu tanggal");
    if (!cur || cur.entri.length + xs.length > MAKS_ENTRI || hari(tgl) - hari(cur.dari) + 1 > MAKS_HARI) { cur = { dari: tgl, sampai: tgl, entri: [] }; out.push(cur); }
    cur.entri.push(...xs); cur.sampai = tgl;
  }
  return out;
}
// Hash isi (tanpa versi): isi sama = versi sama = kirim ulang idempoten.
export const hashIsi = (depoId, bagian) => sha256(JSON.stringify([depoId, bagian]));
export const badan = (depoId, versi, b) => ({ depoId, versi, dari: b.dari, sampai: b.sampai, entri: b.entri });
