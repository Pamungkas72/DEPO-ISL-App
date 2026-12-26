// Tautan berbagi customer (tanpa login). Kesepakatan: docs/kesepakatan/tautan-berbagi.md.
// Dua jenis: satu customer (tanpa kode) dan grup forwarder (kode 6 angka per perangkat). Maks 2 perangkat, mati di hari ke-7.
import { onCall, HttpsError } from "firebase-functions/v2/https";
import { randomInt } from "node:crypto";
import { sha256 } from "./logika.js";
import { db, opsiPublik, ipKlien, batasi, tahan, fn, galat, tidakAda, sekarang, bucket, FieldValue, Timestamp } from "./umum.js";
import { ALAMAT_TAUTAN, BATAS_BUKA_JAM, BATAS_RINCIAN_JAM, BATAS_FOTO_JAM, BATAS_CATAT_TOLAK } from "./konfigurasi.js";
import { cekSaklar, pakai, satuanBaca, keadaanSaklar, bukaSaklar, ringkasan } from "./anggaran.js";
import { kirimEmail, emailSiap } from "./email.js";
import { susunReport, emailKode } from "./laporan.js";
import {
  wib, stempelWib, idLampiran, buatToken, tokenSah, perangkatSah, validasiPenerima, validasiKomentar, bentukPublik, idSah, samarkanEmail, jenisPerangkat,
  awalJendela, awalSetahun, gabungRentang, lolosJendela, gabungPortal, BATAS_KUERI_PORTAL, batasHariCustomer, validasiDataMinta, validasiPutus, validasiFotoBanyak,
  MAKS_HARI_TAUTAN, MAKS_PERANGKAT, SIMPAN_AKSES_HARI,
} from "./logika-kontainer.js";

const HARI = 86400_000, KODE_MENIT = 10, MAKS_COBA = 5, MAKS_KIRIM = 20;
const ms = (x) => (x && x.toMillis ? x.toMillis() : null);
const tolakAkses = (kode, alasan, pesan, lain = {}) => new HttpsError(kode, pesan, { alasan, ...lain });

// ---------- penerima report dan grup forwarder ----------
const namaCustomer = async (ids) => (ids.length ? await db.getAll(...ids.map((i) => db.doc(`customers/${i}`))) : []);
const labelPenerima = async (v) => {
  const cs = await namaCustomer(v.customerIds);
  if (cs.some((c) => !c.exists)) throw new HttpsError("not-found", "customer tidak ditemukan");
  return v.tipe === "grup" ? v.nama : String(cs[0].data().nama || "").slice(0, 120);
};
// Semua perubahan tautan milik satu penerima lewat transaksi yang juga menulis dokumen penerima, sehingga berjalan bergiliran.
const milik = async (tx, sasaran) => (await tx.get(db.collection("tautan").where("sasaran", "==", sasaran))).docs.filter((x) => x.data().dicabut !== true);
const cabut = (tx, docs, uid) => docs.forEach((x) => tx.update(x.ref, { dicabut: true, dicabutOleh: uid, dicabutAt: sekarang() }));
export const penerimaSimpan = fn("admin", "penerima", 30, async (data, p) => {
  const v = validasiPenerima(data), { id: lama, ...isi } = v, label = await labelPenerima(v);
  // Satu catatan per customer (id tetap dari kodenya); grup boleh banyak.
  const id = v.tipe === "customer" ? `c_${v.customerIds[0]}` : lama || db.collection("penerimaReport").doc().id;
  if (v.tipe === "customer" ? lama && lama !== id : id.startsWith("c_")) throw new HttpsError("invalid-argument", "jenis atau customer penerima tidak bisa diubah");
  const ref = db.doc(`penerimaReport/${id}`);
  const beda = await db.runTransaction(async (tx) => {
    const s = await tx.get(ref);
    if (v.tipe === "grup" && lama && !s.exists) throw tidakAda();
    const berubah = s.exists && JSON.stringify([s.data().customerIds, [...s.data().email].sort()]) !== JSON.stringify([isi.customerIds, [...isi.email].sort()]);
    // Cakupan atau penerima berubah: tautan lama tidak boleh tetap membuka cakupan lama.
    const aktif = berubah ? await milik(tx, id) : [];
    tx.set(ref, { ...isi, label, diubahOleh: p.uid, diubahAt: sekarang() });
    cabut(tx, aktif, p.uid);
    return berubah;
  });
  return { ok: true, id, tautanDicabut: beda };
});
export const penerimaHapus = fn("admin", "penerimahapus", 30, async (data, p) => {
  const id = idSah(data.id), ref = db.doc(`penerimaReport/${id}`);
  await db.runTransaction(async (tx) => {
    if (!(await tx.get(ref)).exists) throw tidakAda();
    cabut(tx, await milik(tx, id), p.uid);
    tx.delete(ref);
  });
  return { ok: true };
});

// ---------- buat, cabut, kirim ----------
// Tulis tautan baru dari data penerima terkini; matikanLama sekaligus mencabut yang lain.
async function tulisTautan(penerimaId, p, matikanLama, rentang = null) {
  const ref = db.doc(`penerimaReport/${idSah(penerimaId)}`);
  const token = buatToken(), id = sha256(token), dibuat = Date.now(), kedaluwarsa = dibuat + MAKS_HARI_TAUTAN * HARI;
  const r = await db.runTransaction(async (tx) => {
    const s = await tx.get(ref);
    if (!s.exists) throw tidakAda();
    const d = s.data(), lama = matikanLama ? await milik(tx, s.id) : [];
    tx.set(db.doc(`tautan/${id}`), {
      tipe: d.tipe, sasaran: s.id, customerIds: d.customerIds, label: d.label, email: d.email, bahasa: d.bahasa,
      dibuatOleh: p.uid, dibuatOlehNama: p.nama, dibuatAt: Timestamp.fromMillis(dibuat), kedaluwarsa: Timestamp.fromMillis(kedaluwarsa),
      rentang, perangkat: [], dibukaN: 0, dibukaAt: null, koreksiN: 0, kodeKirimN: 0, dicabut: false, hapusPada: Timestamp.fromMillis(kedaluwarsa + 23 * HARI),
    });
    cabut(tx, lama, p.uid);
    tx.update(ref, { tautanAt: sekarang() });
    return { id: s.id, ...d };
  });
  return { r, token, id, dibuat, kedaluwarsa };
}
// Sesudah kirim: berhasil = cabut tautan yang lebih lama (bukan yang dibuat sesudahnya); gagal = cabut yang baru.
const selesaiKirim = (t, uid, berhasil) => db.runTransaction(async (tx) => {
  const ref = db.doc(`penerimaReport/${t.r.id}`), s = await tx.get(ref);
  const aktif = await milik(tx, t.r.id);
  cabut(tx, aktif.filter((x) => (berhasil ? x.id !== t.id && x.data().dibuatAt.toMillis() <= t.dibuat : x.id === t.id)), uid);
  if (s.exists) tx.update(ref, { tautanAt: sekarang() });
});
// Tautan baru tanpa email (Admin menyalin sendiri): tautan lama penerima itu mati.
export const tautanBuat = fn("admin", "tautanbuat", 20, async (data, p) => {
  const rentang = data.setahun === true ? { dari: awalSetahun(), sampai: wib().tgl } : null;
  const { token, id, kedaluwarsa } = await tulisTautan(data.penerimaId, p, true, rentang);
  return { ok: true, token, id, kedaluwarsa, url: `${ALAMAT_TAUTAN}#${token}` };
});
export const tautanCabut = fn("admin", "tautancabut", 30, async (data, p) => {
  const hid = tokenSah(data.token) ? sha256(data.token) : data.id; // boleh dengan token asli atau id (hash) dari tautanBuat
  if (typeof hid !== "string" || !/^[0-9a-f]{64}$/.test(hid)) throw new HttpsError("invalid-argument", "token atau id tidak sah");
  const ref = db.doc(`tautan/${hid}`);
  await db.runTransaction(async (tx) => { const s = await tx.get(ref); if (!s.exists) throw tidakAda(); tx.update(ref, { dicabut: true, dicabutOleh: p.uid, dicabutAt: sekarang() }); });
  return { ok: true };
});
// Kirim report Excel + tautan baru ke semua email terdaftar. Tautan lama baru dimatikan bila minimal satu email terkirim.
export const laporanKirim = fn("admin", "laporankirim", 10, async (data, p) => {
  if (!emailSiap()) throw tolakAkses("failed-precondition", "email-belum-aktif", "penyedia email belum dipilih");
  const t = await tulisTautan(data.penerimaId, p, false), { r } = t;
  let terkirim = 0, terpotong = false;
  try {
    const isi = await isiCakupan(r.customerIds, { awal: awalJendela() });
    terpotong = isi.terpotong;
    const pesan = susunReport({ bahasa: r.bahasa, nama: r.label, daftar: isi.daftar.map((s) => bentukPublik(s.id, s.data())), terpotong, hariIni: wib().tgl, tautan: `${ALAMAT_TAUTAN}#${t.token}`, kedaluwarsa: t.kedaluwarsa });
    for (const kepada of r.email) {
      try { await kirimEmail({ kepada, ...pesan }); terkirim++; } catch (e) { console.error("email report gagal", e.message); }
    }
  } finally {
    await selesaiKirim(t, p.uid, terkirim > 0);
  }
  if (!terkirim) throw tolakAkses("unavailable", "kirim-gagal", "email tidak terkirim; tautan lama tetap berlaku");
  return { ok: true, id: t.id, kedaluwarsa: t.kedaluwarsa, terkirim, gagal: r.email.length - terkirim, terpotong };
});

// ---------- halaman admin ----------
export const tautanDaftar = fn("admin", "tautandaftar", 30, async () => {
  const [ts, ps, rs, saklar] = await Promise.all([
    db.collection("tautan").orderBy("dibuatAt", "desc").limit(200).get(), db.collection("permintaanData").orderBy("dibuatAt", "desc").limit(100).get(),
    db.collection("penerimaReport").limit(500).get(), keadaanSaklar(),
  ]);
  const nowMs = Date.now();
  return {
    ok: true, emailSiap: emailSiap(), saklar: { mati: saklar.mati, n: saklar.n, ambang: saklar.ambang },
    penerima: rs.docs.map((x) => ({ id: x.id, tipe: x.data().tipe, label: x.data().label, customerIds: x.data().customerIds, email: x.data().email, bahasa: x.data().bahasa }))
      .sort((a, b) => a.label.localeCompare(b.label)),
    tautan: ts.docs.filter((x) => x.data().tipe).map((x) => {
      const d = x.data(), kedaluwarsa = ms(d.kedaluwarsa);
      return {
        id: x.id, tipe: d.tipe, sasaran: d.sasaran, label: d.label, dibuatAt: ms(d.dibuatAt), dibuatOlehNama: d.dibuatOlehNama || "", kedaluwarsa,
        status: d.dicabut === true ? "dicabut" : kedaluwarsa <= nowMs ? "lewat" : "aktif", perangkatN: (d.perangkat || []).length, dibukaN: d.dibukaN || 0, dibukaAt: ms(d.dibukaAt), koreksiN: d.koreksiN || 0,
        banyakTolak: d.banyakTolak || null,
      };
    }),
    permintaan: ps.docs.map((x) => {
      const d = x.data();
      return { id: x.id, tautanId: d.tautanId, customerNama: d.customerNama || "", dari: d.dari, sampai: d.sampai, nama: d.nama, kontak: d.kontak, alasan: d.alasan, status: d.status, dibuatAt: ms(d.dibuatAt), diputusOlehNama: d.diputusOlehNama || "", alasanTolak: d.alasanTolak || null };
    }),
  };
});
// Catatan pembukaan dan penolakan perangkat, 30 hari terakhir (Admin Depo ke atas).
export const tautanAkses = fn("admin", "tautanakses", 30, async () => {
  const q = await db.collection("aksesTautan").where("waktu", ">=", Timestamp.fromMillis(Date.now() - SIMPAN_AKSES_HARI * HARI)).orderBy("waktu", "desc").limit(500).get();
  return { ok: true, akses: q.docs.map((x) => { const d = x.data(); return { id: x.id, tautanId: d.tautanId, label: d.label, waktu: ms(d.waktu), hasil: d.hasil, baru: d.baru === true, perangkat: d.perangkat, tanda: d.tanda, ip: d.ip }; }) };
});

// Kepala Depo ke atas membuka lagi halaman tautan yang dihentikan saklar darurat.
export const tautanSaklarBuka = fn("head", "saklar", 10, async (data, p) => { await bukaSaklar(p); return { ok: true }; });

// Keputusan permintaan data lama: setuju membuka rentang itu di tautan (rentang lama digabung); tolak wajib beralasan. Dicatat di permintaan dan salinannya di tautan.
export const tautanDataPutus = fn("admin", "tautanputus", 60, async (data, p) => {
  const v = validasiPutus(data), pref = db.doc(`permintaanData/${v.id}`);
  await db.runTransaction(async (tx) => {
    const s = await tx.get(pref);
    if (!s.exists) throw tidakAda();
    const x = s.data();
    if (x.status !== "menunggu") throw new HttpsError("failed-precondition", "permintaan sudah diputuskan");
    const tref = db.doc(`tautan/${x.tautanId}`), ts = await tx.get(tref), status = v.setuju ? "disetujui" : "ditolak", alasanTolak = v.setuju ? null : v.alasan;
    tx.update(pref, { status, alasanTolak, diputusOleh: p.uid, diputusOlehNama: p.nama, diputusAt: sekarang() });
    if (ts.exists) tx.update(tref, { permintaan: { id: v.id, status, dari: x.dari, sampai: x.sampai, alasanTolak }, ...(v.setuju ? { rentang: gabungRentang(ts.data().rentang, { dari: x.dari, sampai: x.sampai }) } : {}) });
  });
  return { ok: true };
});

// ---------- portal publik ----------
// Token salah, kedaluwarsa, dicabut, atau tautan model lama selalu dijawab not-found yang sama.
async function bukaTautan(token) {
  if (!tokenSah(token)) throw tidakAda();
  const s = await db.doc(`tautan/${sha256(token)}`).get();
  if (!s.exists) throw tidakAda();
  const d = s.data();
  if (!["customer", "grup"].includes(d.tipe) || d.dicabut === true || d.kedaluwarsa.toMillis() <= Date.now()) throw tidakAda();
  return { ...d, kunci: s.id };
}
const hashPerangkat = (d) => { if (!perangkatSah(d.perangkat)) throw tolakAkses("invalid-argument", "perangkat", "penanda perangkat tidak sah"); return sha256(`p:${d.perangkat}`); };
const dikenal = (t, h) => (t.perangkat || []).some((x) => x.h === h);
const penuh = () => tolakAkses("permission-denied", "batas-perangkat", "tautan sudah dipakai di 2 perangkat");
// Catatan akses: kegagalan tulis tidak boleh menggagalkan baca.
// Penolakan dicatat sekali per menit per perangkat dan paling banyak BATAS_CATAT_TOLAK per tautan per hari (WIB); semua percobaan tetap dihitung.
async function catatAkses(req, t, h, hasil, baru = false) {
  try {
    const log = db.collection("aksesTautan");
    const isi = () => ({
      tautanId: t.kunci, sasaran: t.sasaran, label: t.label, hasil, baru, perangkat: jenisPerangkat(req.rawRequest.headers["user-agent"]), tanda: h.slice(0, 6),
      ip: ipKlien(req), waktu: sekarang(), hapusPada: Timestamp.fromMillis(Date.now() + SIMPAN_AKSES_HARI * HARI),
    });
    if (hasil !== "ditolak") return await log.doc().set(isi());
    const tref = db.doc(`tautan/${t.kunci}`), lref = log.doc(`${t.kunci.slice(0, 32)}_${h.slice(0, 32)}_${Math.floor(Date.now() / 60_000)}`), tgl = wib().tgl;
    await db.runTransaction(async (tx) => {
      const s = await tx.get(tref);
      if (!s.exists) return;
      const d = s.data(), hariIni = d.tolakTgl === tgl, n = (hariIni ? d.tolakN || 0 : 0) + 1;
      let dicatat = hariIni ? d.tolakDicatatN || 0 : 0;
      if (dicatat < BATAS_CATAT_TOLAK && !(await tx.get(lref)).exists) { tx.set(lref, isi()); dicatat++; }
      tx.update(tref, { tolakTgl: tgl, tolakN: n, tolakDicatatN: dicatat, ...(n > BATAS_CATAT_TOLAK ? { banyakTolak: { tgl, n } } : {}) });
    });
  } catch (e) { console.error("catat akses", e.message); }
}
// Daftarkan perangkat dalam transaksi (dua pembukaan serentak tidak boleh melewati batas). Hasil: true bila baru terdaftar.
async function daftarkan(req, t, h) {
  return db.runTransaction(async (tx) => {
    const ref = db.doc(`tautan/${t.kunci}`), s = await tx.get(ref), l = (s.exists && s.data().perangkat) || [];
    if (!s.exists) throw tidakAda();
    if (l.some((x) => x.h === h)) return false;
    if (l.length >= MAKS_PERANGKAT) return null;
    tx.update(ref, { perangkat: [...l, { h, jenis: jenisPerangkat(req.rawRequest.headers["user-agent"]), at: Timestamp.now() }] });
    return true;
  });
}
// Gerbang semua aksi portal selain membuka daftar: hanya perangkat yang sudah terdaftar.
async function bukaPerangkat(req, d) {
  const t = await bukaTautan(d.token), h = hashPerangkat(d);
  if (dikenal(t, h)) return t;
  await catatAkses(req, t, h, "ditolak");
  throw (t.perangkat || []).length >= MAKS_PERANGKAT ? penuh() : tidakAda();
}
// Saat daftar dibuka: tautan satu customer mendaftarkan perangkat langsung; grup forwarder meminta kode dulu.
async function masuk(req, d) {
  const t = await bukaTautan(d.token), h = hashPerangkat(d);
  if (dikenal(t, h)) return { t, h, baru: false };
  if ((t.perangkat || []).length < MAKS_PERANGKAT) {
    if (t.tipe === "grup") throw tolakAkses("failed-precondition", "perlu-kode", "kode verifikasi diperlukan", { email: t.email.map(samarkanEmail) });
    const baru = await daftarkan(req, t, h);
    if (baru !== null) return { t, h, baru };
  }
  await catatAkses(req, t, h, "ditolak");
  throw penuh();
}
export const tautanKodeMinta = onCall(opsiPublik, (req) => publik(req, { awalan: "tkm", maks: 10, jendela: 3600_000 }, async (d) => {
  const t = await bukaTautan(d.token), h = hashPerangkat(d);
  if (t.tipe !== "grup" || dikenal(t, h)) throw tidakAda();
  if ((t.perangkat || []).length >= MAKS_PERANGKAT) { await catatAkses(req, t, h, "ditolak"); throw penuh(); }
  const ke = Number.isInteger(d.ke) ? t.email[d.ke] : undefined;
  if (!ke) throw new HttpsError("invalid-argument", "email tidak dikenal");
  if (!emailSiap()) throw tolakAkses("failed-precondition", "email-belum-aktif", "pengiriman email belum aktif");
  await batasi(`tkm:${t.kunci}`, 5, 3600_000);
  const tref = db.doc(`tautan/${t.kunci}`), kref = tref.collection("kode").doc(h), kode = String(randomInt(1_000_000)).padStart(6, "0");
  await db.runTransaction(async (tx) => {
    const [ts, ks] = [await tx.get(tref), await tx.get(kref)];
    if (ks.exists && Date.now() - ks.data().dikirim < 60_000) throw new HttpsError("resource-exhausted", "tunggu sebentar");
    if ((ts.data().kodeKirimN || 0) >= MAKS_KIRIM) throw new HttpsError("resource-exhausted", "batas kode tautan tercapai");
    tx.set(kref, { hash: sha256(`k:${d.token}:${h}:${kode}`), dikirim: Date.now(), sampai: Date.now() + KODE_MENIT * 60_000, coba: 0, hapusPada: Timestamp.fromMillis(Date.now() + HARI) });
    tx.update(tref, { kodeKirimN: FieldValue.increment(1) });
  });
  try { await kirimEmail({ kepada: ke, ...emailKode(t.bahasa, { kode, menit: KODE_MENIT }) }); }
  catch (e) { console.error("email kode gagal", e.message); await kref.delete(); throw tolakAkses("unavailable", "kirim-gagal", "email tidak terkirim"); }
  return { ok: true, email: samarkanEmail(ke) };
}));
export const tautanKodeCek = onCall(opsiPublik, (req) => publik(req, { awalan: "tkc", maks: 30, jendela: 3600_000 }, async (d) => {
  const t = await bukaTautan(d.token), h = hashPerangkat(d);
  if (t.tipe !== "grup") throw tidakAda();
  if (typeof d.kode !== "string" || !/^\d{6}$/.test(d.kode)) throw tolakAkses("invalid-argument", "kode-salah", "kode 6 angka");
  const kref = db.doc(`tautan/${t.kunci}/kode/${h}`);
  // Galat dikembalikan, bukan dilempar, agar hitungan percobaan tetap tersimpan.
  const hasil = await db.runTransaction(async (tx) => {
    const s = await tx.get(kref), k = s.exists ? s.data() : null;
    if (!k || k.sampai <= Date.now() || k.coba >= MAKS_COBA) return "kode-habis";
    if (k.hash !== sha256(`k:${d.token}:${h}:${d.kode}`)) { tx.update(kref, { coba: k.coba + 1 }); return "kode-salah"; }
    tx.delete(kref);
    return "ok";
  });
  if (hasil !== "ok") throw tolakAkses("invalid-argument", hasil, "kode tidak berlaku");
  if ((await daftarkan(req, t, h)) === null) { await catatAkses(req, t, h, "ditolak"); throw penuh(); }
  return { ok: true };
}));

// Jendela data tautan: 3 bulan terakhir, ditambah rentang lama bila disetujui (atau tautan dibuat dengan data 1 tahun).
const jendelaTautan = (t) => ({ awal: awalJendela(), rentang: t.rentang || null });
// Satu-satunya syarat kontainer boleh sampai ke customer: kodenya ada di cakupan, tidak dihapus/batal, di depo atau keluar di dalam jendela.
const dapatDilihat = (ids, { awal, rentang }, s) => s.exists && !s.data().dihapus && s.data().status !== "batal" && ids.includes(s.data().customerId) && lolosJendela(s.data(), awal, rentang);
// Isi cakupan: per kode customer di depo, keluar sejak awal jendela, dan (bila ada) hanya rentang lama yang disetujui; yang di depo didahulukan saat dipotong.
async function isiCakupan(customerIds, jendela) {
  const { awal, rentang } = jendela, dp = [], kl = []; let kueriPenuh = false, dibaca = 0;
  for (const c of customerIds) {
    const q = db.collection("containers").where("customerId", "==", c);
    const keluar = (dari, sampai) => (sampai ? q.where("tglKeluar", ">=", dari).where("tglKeluar", "<=", sampai) : q.where("tglKeluar", ">=", dari)).orderBy("tglKeluar", "desc").limit(BATAS_KUERI_PORTAL).get();
    const lama = rentang && rentang.dari < awal ? keluar(rentang.dari, rentang.sampai < awal ? rentang.sampai : awal) : null;
    const [a, ...bs] = await Promise.all([q.where("status", "==", "in").limit(BATAS_KUERI_PORTAL).get(), keluar(awal), ...(lama ? [lama] : [])]);
    kueriPenuh ||= [a, ...bs].some((x) => x.size >= BATAS_KUERI_PORTAL);
    dibaca += [a, ...bs].reduce((n, x) => n + x.size, 0);
    const unik = new Map(bs.flatMap((x) => x.docs).map((s) => [s.id, s])); // hari batas bisa terbaca dua kali
    dp.push(...a.docs.filter((s) => dapatDilihat(customerIds, jendela, s))); kl.push(...[...unik.values()].filter((s) => dapatDilihat(customerIds, jendela, s)));
  }
  return { ...gabungPortal(dp, kl, { kueriPenuh }), dibaca };
}
async function kontainerTautan(t, id) {
  if (typeof id !== "string" || !/^[A-Za-z0-9_-]{1,64}$/.test(id)) throw tidakAda();
  const s = await db.doc(`containers/${id}`).get();
  if (!dapatDilihat(t.customerIds, jendelaTautan(t), s)) throw tidakAda();
  return s;
}
// Hitung pembukaan: ditulis paling sering sekali per menit per tautan.
async function catatBuka(t) {
  if (Date.now() - (ms(t.dibukaAt) || 0) < 60_000) return;
  try { await db.doc(`tautan/${t.kunci}`).update({ dibukaN: FieldValue.increment(1), dibukaAt: sekarang() }); } catch { /* abaikan */ }
}
// Tautan unduh tidak boleh hidup lebih lama daripada tautannya.
const batasUnduh = (t) => Math.min(Date.now() + 5 * 60_000, t.kedaluwarsa.toMillis());
// Unduh bertanda tangan 5 menit; di emulator tanpa kunci penanda tangan dipakai URL emulator.
async function urlUnduh(path, nama, kedaluwarsa) {
  try { return (await bucket().file(path).getSignedUrl({ action: "read", expires: kedaluwarsa, responseDisposition: `attachment; filename="${nama}"` }))[0]; }
  catch (e) {
    // Di produksi kegagalan ini berarti izin IAM belum diberikan (docs/keamanan/tugas-pemilik.md).
    if (!process.env.FIREBASE_STORAGE_EMULATOR_HOST) throw new HttpsError("internal", "tautan unduhan gagal dibuat");
    return `http://${process.env.FIREBASE_STORAGE_EMULATOR_HOST}/v0/b/${bucket().name}/o/${encodeURIComponent(path)}?alt=media`;
  }
}
const namaFoto = (nomor, x, path) => `${nomor}_${x.arah}_${x.sisi}_${x.urut}.${path.split(".").pop()}`;
const namaDok = (nomor, x, path) => `${nomor}_${String(x.judul).replace(/[^A-Za-z0-9._-]+/g, "-").slice(0, 40)}.${path.split(".").pop()}`;
// Urutan hemat biaya: tolak dari memori, cek saklar, batas per alamat, baru dihitung sebagai pemakaian.
const publik = async (req, { awalan, maks, jendela }, isi) => {
  const d = req.data || {};
  if (!tokenSah(d.token)) throw tidakAda();
  try {
    const ip = `${awalan}:${ipKlien(req)}`, hash = sha256(d.token);
    // tautanBaca punya dua jatah per tautan: daftar dan rincian.
    const per = `${awalan === "tb" ? (d.id === undefined ? "tbb" : "tbr") : awalan}:${hash}`;
    tahan(ip, per);
    await cekSaklar();
    await batasi(ip, maks, jendela);
    await pakai(1);
    return await isi(d, per);
  } catch (e) { throw galat(e); }
};

// Daftar disusun paling sering sekali per RINGKASAN_MENIT per tautan; di antaranya cukup dokumen tautan + ringkasan.
const batasHariTautan = async (t) => { const cs = await namaCustomer(t.customerIds); return batasHariCustomer(cs.length === 1 && cs[0].exists ? cs[0].data() : null); };
const susunDaftar = (t, jendela) => async () => {
  const [{ daftar, terpotong, dibaca }, batasHari] = await Promise.all([isiCakupan(t.customerIds, jendela), batasHariTautan(t)]);
  await pakai(satuanBaca(dibaca));
  return { kontainer: daftar.map((s) => bentukPublik(s.id, s.data())), terpotong, batasHari };
};
export const tautanBaca = onCall(opsiPublik, (req) => publik(req, { awalan: "tb", maks: 60, jendela: 60_000 }, async (d, per) => {
  const satu = d.id !== undefined;
  const { t, h, baru } = satu ? { t: await bukaPerangkat(req, d) } : await masuk(req, d);
  // Batas per tautan sesudah perangkat dikenali: perangkat yang ditolak tidak bisa menghabiskan jatah yang sah.
  await batasi(per, satu ? BATAS_RINCIAN_JAM : BATAS_BUKA_JAM, 3600_000);
  const jendela = jendelaTautan(t), { awal, rentang } = jendela, mulai = rentang && rentang.dari < awal ? rentang.dari : awal;
  // Rincian satu kontainer tidak memuat daftar sama sekali.
  const s = satu ? await kontainerTautan(t, d.id) : null;
  const isi = s ? { kontainer: [bentukPublik(s.id, s.data())], terpotong: false, batasHari: await batasHariTautan(t) } : await ringkasan(t, [awal, rentang?.dari, rentang?.sampai].join("|"), susunDaftar(t, jendela));
  const hasil = { ok: true, tipe: t.tipe, customer: { nama: t.label }, batasHari: isi.batasHari, kedaluwarsa: t.kedaluwarsa.toMillis(),
    batasMulai: stempelWib(mulai, "00:00").getTime(), rentang, permintaan: t.permintaan ? { status: t.permintaan.status, dari: t.permintaan.dari, sampai: t.permintaan.sampai, alasanTolak: t.permintaan.alasanTolak || null } : null,
    kontainer: isi.kontainer, terpotong: isi.terpotong };
  if (!s) { await catatBuka(t); await catatAkses(req, t, h, "dibuka", baru); }
  else { // daftar foto, dokumen, komentar customer (tanpa kontak pengomentar)
    const [f, o, k] = await Promise.all(["photos", "docs", "komentar"].map((c) => s.ref.collection(c).orderBy("waktu").limit(100).get()));
    await pakai(satuanBaca(f.size + o.size + k.size));
    hasil.rincian = {
      id: s.id,
      foto: f.docs.filter((x) => !x.data().dibatalkan).map((x) => ({ path: x.data().path, arah: x.data().arah, sisi: x.data().sisi, urut: x.data().urut })),
      dokumen: o.docs.map((x) => ({ path: x.data().path, judul: x.data().judul, tipe: x.data().tipe })),
      komentar: k.docs.map((x) => ({ nama: x.data().nama, teks: x.data().teks, selesai: x.data().selesai === true, waktu: x.data().waktu && x.data().waktu.toMillis() })),
    };
  }
  return hasil;
}));

export const tautanKomentar = onCall(opsiPublik, (req) => publik(req, { awalan: "tk", maks: 10, jendela: 600_000 }, async (d) => {
  const v = validasiKomentar(d); idSah(d.id);
  const t = await bukaPerangkat(req, d), s = await kontainerTautan(t, d.id);
  await batasi(`tk:${sha256(d.token)}`, 30, 3600_000);
  if ((await s.ref.collection("komentar").count().get()).data().count >= 100) throw new HttpsError("resource-exhausted", "terlalu banyak komentar");
  const b = db.batch();
  b.update(s.ref, { nKomentarBuka: FieldValue.increment(1), diubahAt: sekarang() });
  b.update(db.doc(`tautan/${t.kunci}`), { koreksiN: FieldValue.increment(1) });
  b.create(s.ref.collection("komentar").doc(), { ...v, waktu: sekarang(), selesai: false, selesaiOleh: null });
  b.create(s.ref.collection("riwayat").doc(), { jenis: "komentar", teks: "riwayat.komentar", data: { nama: v.nama }, oleh: `tautan:${s.data().customerId}`, olehNama: v.nama, waktu: sekarang() });
  await b.commit();
  return { ok: true };
}));

// Permintaan data lebih lama dari customer: satu yang menunggu per tautan (dijaga lewat salinan status di dokumen tautan, dalam transaksi).
export const tautanDataMinta = onCall(opsiPublik, (req) => publik(req, { awalan: "tdm", maks: 10, jendela: 3600_000 }, async (d) => {
  const v = validasiDataMinta(d);
  const t = await bukaPerangkat(req, d), tref = db.doc(`tautan/${t.kunci}`), pref = db.collection("permintaanData").doc();
  await batasi(`tdm:${sha256(d.token)}`, 10, 3600_000);
  const customerNama = t.label;
  await db.runTransaction(async (tx) => {
    const s = await tx.get(tref);
    if (!s.exists) throw tidakAda();
    if (s.data().permintaan && s.data().permintaan.status === "menunggu") throw new HttpsError("already-exists", "permintaan sebelumnya masih menunggu");
    tx.create(pref, {
      ...v, tautanId: t.kunci, sasaran: t.sasaran, customerNama, status: "menunggu", dibuatAt: sekarang(), diputusOleh: null, diputusOlehNama: null, diputusAt: null, alasanTolak: null,
      hapusPada: Timestamp.fromMillis(Date.now() + 90 * 86400_000),
    });
    tx.update(tref, { permintaan: { id: pref.id, status: "menunggu", dari: v.dari, sampai: v.sampai, alasanTolak: null } });
  });
  return { ok: true };
}));

export const tautanFoto = onCall(opsiPublik, (req) => publik(req, { awalan: "tf", maks: 120, jendela: 60_000 }, async (d, per) => {
  const t = await bukaPerangkat(req, d);
  await batasi(per, BATAS_FOTO_JAM, 3600_000);
  const s = await kontainerTautan(t, d.id);
  const m = typeof d.path === "string" && /^containers\/([A-Za-z0-9_-]{1,64})\/(photos|docs)\/[A-Za-z0-9_-]{8,64}\.[a-z]{3,4}$/.exec(d.path);
  if (!m || m[1] !== s.id) throw tidakAda();
  const l = await s.ref.collection(m[2]).doc(idLampiran(d.path, sha256)).get();
  if (!l.exists || l.data().dibatalkan || l.data().path !== d.path) throw tidakAda();
  const x = l.data(), nama = m[2] === "photos" ? namaFoto(s.data().nomor, x, d.path) : namaDok(s.data().nomor, x, d.path);
  const kedaluwarsa = batasUnduh(t);
  return { ok: true, url: await urlUnduh(d.path, nama, kedaluwarsa), kedaluwarsa, nama };
}));

// Banyak berkas sekaligus (untuk ZIP di klien): hanya kontainer milik tautan yang lolos jendela; yang lain diabaikan diam-diam.
const MAKS_BERKAS_ZIP = 500;
export const tautanFotoBanyak = onCall(opsiPublik, (req) => publik(req, { awalan: "tfb", maks: 20, jendela: 60_000 }, async (d) => {
  const ids = validasiFotoBanyak(d);
  const t = await bukaPerangkat(req, d), jendela = jendelaTautan(t);
  await batasi(`tfb:${sha256(d.token)}`, 60, 3600_000);
  const cs = (await db.getAll(...ids.map((i) => db.doc(`containers/${i}`)))).filter((s) => dapatDilihat(t.customerIds, jendela, s)).sort((a, b) => a.data().nomor.localeCompare(b.data().nomor));
  const daftar = [];
  let dibaca = ids.length;
  for (const s of cs) {
    const [f, o] = await Promise.all(["photos", "docs"].map((c) => s.ref.collection(c).orderBy("waktu").limit(100).get()));
    dibaca += f.size + o.size;
    const nomor = s.data().nomor;
    for (const a of ["masuk", "keluar"]) for (const x of f.docs.filter((x) => !x.data().dibatalkan && x.data().arah === a)) daftar.push({ id: s.id, nomor, path: x.data().path, nama: namaFoto(nomor, x.data(), x.data().path), jenis: "foto", arah: a });
    for (const x of o.docs) daftar.push({ id: s.id, nomor, path: x.data().path, nama: namaDok(nomor, x.data(), x.data().path), jenis: "dokumen", arah: null });
  }
  await pakai(satuanBaca(dibaca));
  const kedaluwarsa = batasUnduh(t), terpotong = daftar.length > MAKS_BERKAS_ZIP, berkas = daftar.slice(0, MAKS_BERKAS_ZIP);
  for (let i = 0; i < berkas.length; i += 25) await Promise.all(berkas.slice(i, i + 25).map(async (b) => { b.url = await urlUnduh(b.path, b.nama, kedaluwarsa); }));
  return { ok: true, berkas, kedaluwarsa, terpotong };
}));
