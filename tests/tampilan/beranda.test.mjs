// Beranda dan Kontainer memakai data yang sama: hitungan murni, kamus, dan tidak ada angka contoh.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { KAMUS } from "../../public/js/kamus.js";
import * as H from "../../public/js/beranda-hitung.js";
import { buatXlsx } from "../../public/js/ekspor.js";
import { KOLOM_DEPO, lembarDepo } from "../../public/js/ekspor-depo.js";

const kode = readFileSync(new URL("../../public/js/beranda.js", import.meta.url), "utf8");
const b = (o) => ({ id: 0, fid: "x", gone: 0, no: "ABCD 123456 7", cu: "c1", cuN: "PT Contoh", cn: "", sz: 20, tp: "DRY", cs: "FCL", ei: "imp", st: "in", din: "2026-12-01", tin: "09:30", dout: "", tout: "", days: 1, bl: "–", tps: "", pl: "", plo: "", tk: "", br: "", aju: "", note: "", sr: 0, dg: 0, ...o });

test("beranda.js: setiap t('kunci') literal ada di kamus id dan en", () => {
  const kunci = new Set([...kode.matchAll(/\bt\('([A-Za-z0-9_.]+)'(?=[,)])/g)].map((m) => "b." + m[1]));
  assert.ok(kunci.size > 40);
  assert.deepEqual([...kunci].filter((k) => !(k in KAMUS.id) || !(k in KAMUS.en)), []);
});

test("beranda.js: tanpa data contoh, tanggal tetap, atau tulis Firestore", () => {
  assert.doesNotMatch(kode, /20(24|25|26)-\d\d|Contoh|Pasoso|Karem|genDay|Math\.random/);
  assert.doesNotMatch(kode, /\b(addDoc|setDoc|updateDoc|deleteDoc)\b/);
});

test("bulanIni: pembanding tanggal yang sama, akhir bulan dan awal tahun aman", () => {
  assert.deepEqual(H.bulanIni("2026-03-31"), { a: "2026-03-01", b: "2026-03-31", la: "2026-02-01", lb: "2026-02-28" });
  assert.deepEqual(H.bulanIni("2026-01-05"), { a: "2026-01-01", b: "2026-01-05", la: "2025-12-01", lb: "2025-12-05" });
});

test("perHari dan stokHarian: masuk, keluar, lebih dari 14 hari, dan jumlah di depo", () => {
  const R = [b({ din: "2026-12-01", dout: "2026-12-20" }), b({ din: "2026-12-18" }), b({ din: "2026-12-01", ei: "exp" })];
  const h = Object.fromEntries(H.perHari(R, "2026-12-14", "2026-12-21").map((x) => [x.d, x.v]));
  assert.deepEqual(h["2026-12-14"], [0, 0, 0]);
  assert.deepEqual(h["2026-12-15"], [0, 0, 1]);
  assert.deepEqual(h["2026-12-18"], [1, 0, 1]);
  assert.deepEqual(h["2026-12-20"], [0, 1, 0]);
  assert.deepEqual(H.stokHarian(R, "2026-12-17", "2026-12-20"), [2, 3, 3, 2]);
});

test("rentangTanggal: tiap umur masuk tepat satu ember, sama dengan filter tanggalnya", () => {
  for (const hariPertama of [true, false]) for (let n = 0; n < 60; n++) {
    const d = H.geser("2026-12-22", -n), kena = ["dx.l.d7", "dx.l.d14", "dx.l.d30", "dx.l.d31"].filter((k) => H.diRentang(d, H.rentangTanggal(k, "2026-12-22", hariPertama)));
    const hari = hariPertama ? n + 1 : n;
    assert.deepEqual(kena, [hari <= 7 ? "dx.l.d7" : hari <= 14 ? "dx.l.d14" : hari <= 30 ? "dx.l.d30" : "dx.l.d31"], `${hariPertama} ${n}`);
  }
});

test("slotDari: hanya posisi yang ada di peta", () => {
  assert.deepEqual(H.slotDari("Blok A-3-2"), { b: 0, i: 17 });
  for (const x of ["", "Gudang", "Blok A-9-9", "Blok Z-1-1"]) assert.equal(H.slotDari(x), null);
});

test("ekspor database depo: 25 kolom dengan urutan dan judul arsip", () => {
  assert.equal(KOLOM_DEPO.map((k) => k.judul).join("|"), "No.|FWDR|PARTY|NO. CONTAINER|NO. B/L|CONSIGNE|TYPE|SIZE|BB|TPS ASAL|TGL. IN|NO POLISI|TRUCKING|JAM IN|TGL OUT|NOPOL|JAM OUT|Final Duration Days|Deskripsi Barang|STS|AJU|DEPO|STATUS REVO|CATATAN|NO INVOICE");
});

test("ekspor database depo: satu lembar per tahun, PARTY per B/L, kode STS, rumus menunjuk barisnya sendiri", () => {
  const R = [
    b({ id: 1, fid: "a", bl: "BL1", din: "2026-12-02", dout: "2026-12-05", days: 4 }), b({ id: 2, fid: "b", bl: "bl1", din: "2026-12-03", cs: "MTY" }),
    b({ id: 3, fid: "c", din: "2025-12-31", ei: "exp", dg: 1 }), b({ id: 4, fid: "d", st: "plan", din: "" }), b({ id: 5, fid: "e", st: "batal" }),
  ];
  const L = lembarDepo(R);
  assert.deepEqual(L.map((x) => [x.nama, x.baris.length]), [["DATA BASE 2026", 2], ["DATA BASE 2025", 1]]);
  const [x, y] = L[0].baris;
  assert.deepEqual([x.party, y.party, x.sts, y.sts, y.tipe, L[1].baris[0].sts, L[1].baris[0].bb], [1, 2, "I", "K", "MTY", "E", "Y"]);
  assert.deepEqual([x.nomor, x.lama.nilai, y.lama.nilai], ["ABCD1234567", 4, ""]);
  L.forEach((l) => l.baris.forEach((r, i) => assert.equal(r.lama.rumus, `IF(O${i + 2}="","",O${i + 2}-K${i + 2}+1)`)));
  assert.ok(buatXlsx({ lembar: L }).length > 1000);
});
