// Fungsi callable halaman Kontainer. Kontrak: docs/kesepakatan/model-data-kontainer.md; logika murni: logika-kontainer.js
import { onCall, HttpsError } from "firebase-functions/v2/https";
import { createHash } from "node:crypto";
import { getStorage } from "firebase-admin/storage";
import { sha256 } from "./logika.js";
import { db, opsi, ipKlien, batasi, FieldValue, Timestamp } from "./umum.js";
import {
  GalatInput, RANK, MAKS_FOTO, MAKS_DOK, validasiMasuk, validasiUbah, terapkanUbah, validasiKeluar, kelompokBon, formatBon, wib, stempelWib,
  validasiLampiran, cekBerkas, idLampiran, validasiLaporanKrani, validasiKegiatan, URUT_KEGIATAN, validasiBeritaAcara, validasiTautan,
  buatToken, tokenSah, validasiKomentar, bentukPublik, validasiJadwal, idSah, alasan, bersih,
  awalJendela, awalDariPeriode, periodeTerluas, lolosJendela, gabungPortal, batasHariCustomer, BATAS_KUERI_PORTAL, validasiDataMinta, validasiPerpanjang, validasiPutus, validasiFotoBanyak,
} from "./logika-kontainer.js";

const sekarang = () => FieldValue.serverTimestamp();
const galat = (e) => (e instanceof GalatInput ? new HttpsError("invalid-argument", e.message) : e);
const tidakAda = () => new HttpsError("not-found", "tidak ditemukan");

// Pegawai: sesi, akun aktif, peran minimal, batas laju per akun per fungsi.
async function pegawai(req, min, kunci, maks) {
  if (!req.auth) throw new HttpsError("unauthenticated", "perlu masuk");
  const uid = req.auth.uid, s = await db.doc(`users/${uid}`).get(), u = s.exists ? s.data() : null;
  if (!u || u.aktif !== true || (RANK[u.role] || 0) < RANK[min]) throw new HttpsError("permission-denied", "tidak diizinkan");
  await batasi(`k:${kunci}:${uid}`, maks, 60_000);
  return { uid, peran: u.role, nama: String(u.nama || "").slice(0, 80) };
}
const fn = (min, kunci, maks, isi) => onCall(opsi, async (req) => {
  const p = await pegawai(req, min, kunci, maks);
  try { return await isi(req.data || {}, p); } catch (e) { throw galat(e); }
});
const catat = (tx, id, jenis, p, data = {}) => tx.create(db.collection(`containers/${id}/riwayat`).doc(), {
  jenis, teks: `riwayat.${jenis}`, data, oleh: p.uid, olehNama: p.nama, waktu: sekarang(),
});
// Muat kontainer dalam transaksi; yang sudah dihapus dianggap tidak ada.
async function muat(tx, id) {
  const ref = db.doc(`containers/${idSah(id)}`), s = await tx.get(ref);
  if (!s.exists || s.data().dihapus) throw tidakAda();
  return { ref, d: s.data() };
}
const aktifDuplikat = (q) => q.docs.some((x) => ["in", "plan"].includes(x.data().status) && !x.data().dihapus);
const sudahAda = (nomor) => new HttpsError("already-exists", "nomor sudah tercatat", { nomor });
const tulisKontak = (tx, id, pribadi) => Object.keys(pribadi).length && tx.set(db.doc(`containers/${id}/pribadi/kontak`), { ...pribadi, diubahAt: sekarang() }, { merge: true });

// Cari customer menurut nama (tanpa beda huruf besar/kecil); bila belum ada, buat dengan id tetap dari nama agar panggilan serentak tidak menggandakan.
async function customerDariNama(nama, p) {
  const kunci = nama.toLowerCase(), id = "c" + sha256(kunci).slice(0, 19);
  const s = await db.doc(`customers/${id}`).get();
  if (s.exists) return id;
  const semua = await db.collection("customers").select("nama").get();
  const ada = semua.docs.find((x) => String(x.data().nama || "").trim().toLowerCase() === kunci);
  if (ada) return ada.id;
  try { await db.doc(`customers/${id}`).create({ nama, jenis: "forwarder", dibuatOleh: p.uid, waktu: sekarang() }); } catch (e) { if (e.code !== 6) throw e; }
  return id;
}

// ---------- masuk, tiba, keluar ----------
export const kontainerCatatMasuk = fn("admin", "masuk", 20, async (data, p) => {
  const v = validasiMasuk(data);
  const kamus = {};
  for (const it of v.items) if (!it.doc.customerId) { it.doc.customerId = kamus[it.customerNama] ||= await customerDariNama(it.customerNama, p); }
  const idCust = [...new Set(v.items.map((i) => i.doc.customerId))], cust = {};
  for (const s of await Promise.all(idCust.map((c) => db.doc(`customers/${c}`).get()))) {
    if (!s.exists) throw new HttpsError("not-found", "customer tidak ditemukan");
    cust[s.id] = s.data();
  }
  const ids = await db.runTransaction(async (tx) => {
    const cek = await Promise.all(v.items.map((i) => tx.get(db.collection("containers").where("nomor", "==", i.doc.nomor))));
    cek.forEach((q, i) => { if (aktifDuplikat(q)) throw sudahAda(v.items[i].doc.nomor); });
    return v.items.map(({ doc, pribadi }) => {
      if (doc.cnSama && !doc.consignee) doc.consignee = String(cust[doc.customerId].nama || "").slice(0, 120);
      if (v.status === "in" && !doc.consignee) throw new HttpsError("invalid-argument", `consignee ${doc.nomor} wajib`);
      const ref = db.collection("containers").doc(), tgl = stempelWib(doc.tglMasuk, doc.jamMasuk);
      tx.create(ref, {
        ...doc, viewerIds: [doc.customerId], dmg: false, beda: null, nFotoMasuk: 0, nFotoKeluar: 0, nDokumen: 0, nKomentarBuka: 0, lapKrani: null, ajuanHapus: null,
        dihapus: null, bonMuat: null, masukAt: v.status === "in" && tgl ? Timestamp.fromDate(tgl) : null, keluarAt: null,
        dibuatOleh: p.uid, dibuatAt: sekarang(), diubahAt: sekarang(),
      });
      tulisKontak(tx, ref.id, pribadi);
      catat(tx, ref.id, v.status === "in" ? "masuk" : "rencana", p, { nomor: doc.nomor });
      return ref.id;
    });
  });
  return { ok: true, ids };
});

export const kontainerKonfirmasiTiba = fn("krani", "tiba", 60, async (data, p) => {
  const n = wib(), temuan = bersih(data.temuan, { maks: 300, nama: "temuan" });
  await db.runTransaction(async (tx) => {
    const { ref, d } = await muat(tx, data.id);
    if (d.status !== "plan") throw new HttpsError("failed-precondition", "hanya kontainer rencana masuk yang dapat dikonfirmasi");
    const catatan = temuan ? [d.catatan, temuan].filter(Boolean).join(" | ") : d.catatan;
    if (catatan && catatan.length > 500) throw new HttpsError("invalid-argument", "catatan terlalu panjang");
    tx.update(ref, { status: "in", tglMasuk: n.tgl, jamMasuk: n.jam, masukAt: Timestamp.now(), catatan: catatan || "", diubahAt: sekarang() });
    catat(tx, ref.id, "tiba", p, { nomor: d.nomor, ...(temuan ? { temuan } : {}) });
  });
  return { ok: true };
});

export const kontainerKeluar = fn("admin", "keluar", 20, async (data, p) => {
  const v = validasiKeluar(data), n = wib();
  const bon = await db.runTransaction(async (tx) => {
    const refs = v.ids.map((i) => db.doc(`containers/${i}`)), snaps = await tx.getAll(...refs);
    snaps.forEach((s) => {
      if (!s.exists || s.data().dihapus) throw tidakAda();
      if (s.data().status !== "in") throw new HttpsError("failed-precondition", `${s.data().nomor} tidak berstatus di depo`);
      if (s.data().beda) throw new HttpsError("failed-precondition", `${s.data().nomor} menunggu verifikasi beda data oleh Kepala Depo`);
      if (s.data().tglMasuk && v.tglKeluar < s.data().tglMasuk) throw new HttpsError("invalid-argument", `tglKeluar sebelum tglMasuk ${s.data().nomor}`);
    });
    const ctr = db.doc(`penghitung/bon-${n.yymm}`), cs = await tx.get(ctr);
    let c = cs.exists ? cs.data().n : 0;
    const hasil = [];
    for (const grup of kelompokBon(v.ids)) {
      const nomor = formatBon(n.yymm, ++c);
      for (const id of grup) {
        const s = snaps[v.ids.indexOf(id)];
        const ubah = { status: "out", nopolKeluar: v.nopolKeluar, tglKeluar: v.tglKeluar, jamKeluar: v.jamKeluar, keluarAt: Timestamp.fromDate(v.keluarAt), tujuan: v.tujuan, petugas: v.petugas, bonMuat: { nomor, at: Timestamp.now() }, diubahAt: sekarang() };
        if (v.sopir) ubah.sopir = v.sopir;
        tx.update(s.ref, ubah);
        catat(tx, id, "keluar", p, { nomor: s.data().nomor, bon: nomor, nopolKeluar: v.nopolKeluar, tglKeluar: v.tglKeluar, jamKeluar: v.jamKeluar, ...(v.tujuan ? { tujuan: v.tujuan } : {}) });
      }
      hasil.push({ nomor, ids: grup });
    }
    tx.set(ctr, { n: c });
    return hasil;
  });
  return { ok: true, bon };
});

export const kontainerBatalKeluar = fn("admin", "batalkeluar", 30, async (data, p) => {
  const a = alasan(data.alasan, 5);
  await db.runTransaction(async (tx) => {
    const { ref, d } = await muat(tx, data.id);
    if (d.status !== "out") throw new HttpsError("failed-precondition", "hanya kontainer yang sudah keluar (belum ditagih) yang dapat dibatalkan keluarnya");
    // kontainer yang sama bisa sudah masuk lagi: jangan sampai ada dua catatan aktif
    if (aktifDuplikat(await tx.get(db.collection("containers").where("nomor", "==", d.nomor)))) throw sudahAda(d.nomor);
    tx.update(ref, { status: "in", tglKeluar: "", jamKeluar: "", nopolKeluar: "", keluarAt: null, tujuan: "", petugas: "", bonMuat: null, diubahAt: sekarang() });
    catat(tx, ref.id, "batalkeluar", p, { alasan: a, bon: d.bonMuat && d.bonMuat.nomor || null, tglKeluar: d.tglKeluar, nopolKeluar: d.nopolKeluar });
  });
  return { ok: true };
});

export const kontainerBatalkan = fn("head", "batalkan", 30, async (data, p) => {
  const a = alasan(data.alasan, 5);
  await db.runTransaction(async (tx) => {
    const { ref, d } = await muat(tx, data.id);
    if (!["in", "plan"].includes(d.status)) throw new HttpsError("failed-precondition", "hanya kontainer di depo atau rencana masuk yang dapat dibatalkan");
    // viewerIds dikosongkan: customer tidak lagi melihat catatan salah input.
    tx.update(ref, { status: "batal", viewerIds: [], diubahAt: sekarang() });
    catat(tx, ref.id, "batalkan", p, { alasan: a, nomor: d.nomor, statusSebelum: d.status });
  });
  return { ok: true };
});

// ---------- ubah dan verifikasi ----------
export const kontainerUbah = fn("admin", "ubah", 60, async (data, p) => {
  const v = validasiUbah(data), pribadi = {};
  for (const k of ["hp", "hp2"]) if (v.patch[k] !== undefined) pribadi[k] = v.patch[k];
  if (v.patch.customerId && !(await db.doc(`customers/${v.patch.customerId}`).get()).exists) throw new HttpsError("not-found", "customer tidak ditemukan");
  const berubah = await db.runTransaction(async (tx) => {
    const { ref, d } = await muat(tx, data.id);
    if (["inv", "batal"].includes(d.status)) throw new HttpsError("failed-precondition", "kontainer ditagih atau dibatalkan tidak dapat diubah");
    let dupe = null;
    if (v.patch.nomor && v.patch.nomor !== d.nomor) dupe = await tx.get(db.collection("containers").where("nomor", "==", v.patch.nomor));
    if (dupe && dupe.docs.some((x) => x.id !== ref.id && ["in", "plan"].includes(x.data().status) && !x.data().dihapus)) throw sudahAda(v.patch.nomor);
    const { baru, diff } = terapkanUbah(d, v.patch);
    for (const k of ["hp", "hp2"]) delete baru[k];
    if (baru.customerId) baru.viewerIds = [baru.customerId];
    if (v.beda !== undefined) { baru.beda = { catatan: v.beda, at: Timestamp.now() }; diff.beda = { ke: v.beda }; }
    if (!Object.keys(diff).length) return false;
    if (Object.keys(baru).length) tx.update(ref, { ...baru, diubahAt: sekarang() });
    tulisKontak(tx, ref.id, pribadi);
    catat(tx, ref.id, Object.keys(diff).length === 1 && diff.kc ? "kc" : "ubah", p, { diff });
    return true;
  });
  return { ok: true, berubah };
});

export const kontainerVerifikasiBeda = fn("head", "verifikasi", 30, async (data, p) => {
  const c = alasan(data.catatan, 5, "catatan");
  await db.runTransaction(async (tx) => {
    const { ref, d } = await muat(tx, data.id);
    if (!d.beda) throw new HttpsError("failed-precondition", "tidak ada perbedaan data yang perlu diverifikasi");
    tx.update(ref, { beda: null, diubahAt: sekarang() });
    catat(tx, ref.id, "verifikasi", p, { catatan: c, bedaSebelum: d.beda.catatan || "" });
  });
  return { ok: true };
});

// ---------- foto dan dokumen ----------
function bucket() {
  const proj = process.env.GCLOUD_PROJECT || "demo-depo-isl";
  try { return getStorage().bucket(); } catch { return getStorage().bucket(`${proj}.appspot.com`); }
}
export const kontainerLampiran = fn("krani", "lampiran", 90, async (data, p) => {
  const id = idSah(data.id), v = validasiLampiran(data, id);
  const awal = await db.doc(`containers/${id}`).get();
  if (!awal.exists || awal.data().dihapus) throw tidakAda();
  if (["batal"].includes(awal.data().status)) throw new HttpsError("failed-precondition", "kontainer dibatalkan");
  // Berkas harus benar-benar ada di Storage; ukuran dan tipe dari metadata server, hash dihitung ulang dari isi berkas.
  const file = bucket().file(v.path);
  let meta;
  try { [meta] = await file.getMetadata(); } catch { throw new HttpsError("failed-precondition", "berkas belum ada di penyimpanan"); }
  const g = cekBerkas(v.jenis, meta);
  if (g) throw new HttpsError("invalid-argument", g);
  const [isi] = await file.download(), hash = createHash("sha256").update(isi).digest("hex");
  if (v.sha256 && v.sha256 !== hash) throw new HttpsError("invalid-argument", "sha256 tidak cocok dengan berkas");
  const lid = idLampiran(v.path, sha256), peran = p.peran === "krani" ? "krani" : "admin";
  const urut = await db.runTransaction(async (tx) => {
    const { ref, d } = await muat(tx, id), lref = ref.collection(v.jenis === "foto" ? "photos" : "docs").doc(lid), ls = await tx.get(lref);
    if (ls.exists) throw new HttpsError("already-exists", "berkas sudah terdaftar");
    let n = 0;
    if (v.jenis === "foto") {
      const k = v.arah === "masuk" ? "nFotoMasuk" : "nFotoKeluar";
      n = (d[k] || 0) + 1;
      if (n > MAKS_FOTO) throw new HttpsError("failed-precondition", `maksimal ${MAKS_FOTO} foto per arah`);
      tx.create(lref, { path: v.path, arah: v.arah, sisi: v.sisi, nama: v.nama, ukuran: Number(meta.size), tipe: meta.contentType, sha256: hash, diambilPada: v.diambilPada ? Timestamp.fromDate(v.diambilPada) : null, urut: n, oleh: p.uid, olehNama: p.nama, peran, waktu: sekarang() });
      tx.update(ref, { [k]: FieldValue.increment(1), diubahAt: sekarang() });
      catat(tx, id, "foto", p, { arah: v.arah, sisi: v.sisi, urut: n });
    } else {
      n = (d.nDokumen || 0) + 1;
      if (n > MAKS_DOK) throw new HttpsError("failed-precondition", `maksimal ${MAKS_DOK} dokumen`);
      tx.create(lref, { path: v.path, judul: v.judul, nama: v.nama, tipe: meta.contentType, ukuran: Number(meta.size), sha256: hash, oleh: p.uid, olehNama: p.nama, waktu: sekarang() });
      tx.update(ref, { nDokumen: FieldValue.increment(1), diubahAt: sekarang() });
      catat(tx, id, "dokumen", p, { judul: v.judul });
    }
    return n;
  });
  return { ok: true, id: lid, urut, sha256: hash };
});

// ---------- laporan krani ----------
export const kontainerLaporanKrani = fn("krani", "lapkrani", 30, async (data, p) => {
  const v = validasiLaporanKrani(data);
  await db.runTransaction(async (tx) => {
    const { ref, d } = await muat(tx, data.id);
    if (d.status === "batal") throw new HttpsError("failed-precondition", "kontainer dibatalkan");
    if (d.status !== "in") throw new HttpsError("failed-precondition", "laporan hanya untuk kontainer yang masih di depo");
    tx.update(ref, { lapKrani: { ...v, at: Timestamp.now(), oleh: p.uid, olehNama: p.nama, buka: true }, ...(v.rusak ? { dmg: true } : {}), diubahAt: sekarang() });
    catat(tx, ref.id, "lapkrani", p, { kurang: v.kurang, rusak: v.rusak });
  });
  return { ok: true };
});
export const kontainerTandaiLaporan = fn("admin", "lapselesai", 60, async (data, p) => {
  await db.runTransaction(async (tx) => {
    const { ref, d } = await muat(tx, data.id);
    if (!d.lapKrani || d.lapKrani.buka !== true) throw new HttpsError("failed-precondition", "tidak ada laporan Krani yang terbuka");
    tx.update(ref, { lapKrani: { ...d.lapKrani, buka: false, selesaiOleh: p.uid, selesaiOlehNama: p.nama, selesaiAt: Timestamp.now() }, diubahAt: sekarang() });
    catat(tx, ref.id, "lapselesai", p, {});
  });
  return { ok: true };
});

// ---------- ajuan hapus ----------
export const kontainerAjuHapus = fn("admin", "ajuhapus", 20, async (data, p) => {
  const a = alasan(data.alasan, 10);
  await db.runTransaction(async (tx) => {
    const { ref, d } = await muat(tx, data.id);
    if (d.status === "inv") throw new HttpsError("failed-precondition", "kontainer yang sudah ditagih tidak dapat dihapus");
    if (d.ajuanHapus && d.ajuanHapus.status === "menunggu") throw new HttpsError("already-exists", "sudah ada ajuan hapus yang menunggu");
    tx.update(ref, { ajuanHapus: { oleh: p.uid, olehNama: p.nama, alasan: a, at: Timestamp.now(), status: "menunggu" }, diubahAt: sekarang() });
    catat(tx, ref.id, "ajuhapus", p, { alasan: a });
  });
  return { ok: true };
});
function hapusLunak(tx, ref, d, p, a, ajuan) {
  tx.update(ref, { dihapus: { oleh: p.uid, olehNama: p.nama, alasan: a, at: Timestamp.now() }, viewerIds: [], diubahAt: sekarang(), ...(ajuan ? { ajuanHapus: { ...d.ajuanHapus, status: "disetujui", putusOleh: p.uid, putusAt: Timestamp.now() } } : {}) });
  catat(tx, ref.id, "hapus", p, { alasan: a, nomor: d.nomor });
}
export const kontainerHapus = fn("head", "hapus", 20, async (data, p) => {
  const a = alasan(data.alasan, 10);
  await db.runTransaction(async (tx) => {
    const { ref, d } = await muat(tx, data.id);
    if (d.status === "inv") throw new HttpsError("failed-precondition", "kontainer yang sudah ditagih tidak dapat dihapus");
    hapusLunak(tx, ref, d, p, a, d.ajuanHapus && d.ajuanHapus.status === "menunggu");
  });
  return { ok: true };
});
export const kontainerPutusHapus = fn("head", "putushapus", 30, async (data, p) => {
  if (typeof data.setuju !== "boolean") throw new HttpsError("invalid-argument", "setuju harus benar/salah");
  const c = data.setuju ? bersih(data.catatan, { maks: 300, nama: "catatan" }) : alasan(data.catatan, 5, "catatan");
  await db.runTransaction(async (tx) => {
    const { ref, d } = await muat(tx, data.id);
    if (!d.ajuanHapus || d.ajuanHapus.status !== "menunggu") throw new HttpsError("failed-precondition", "tidak ada ajuan hapus yang menunggu");
    if (d.status === "inv") throw new HttpsError("failed-precondition", "kontainer yang sudah ditagih tidak dapat dihapus");
    if (data.setuju) hapusLunak(tx, ref, d, p, d.ajuanHapus.alasan, true);
    else { tx.update(ref, { ajuanHapus: null, diubahAt: sekarang() }); catat(tx, ref.id, "tolakhapus", p, { alasanAjuan: d.ajuanHapus.alasan, catatan: c }); }
  });
  return { ok: true };
});

// ---------- stripping/stuffing dan berita acara ----------
export const kegiatanBuat = fn("krani", "kegiatan", 30, async (data, p) => {
  const v = validasiKegiatan(data, true), cid = idSah(data.containerId, "containerId");
  const ref = db.collection("kegiatan").doc();
  await db.runTransaction(async (tx) => {
    const { d } = await muat(tx, cid);
    if (d.status !== "in") throw new HttpsError("failed-precondition", "kegiatan hanya untuk kontainer yang masih di depo");
    tx.create(ref, { ...v, containerId: cid, nomor: d.nomor, status: "queue", dibuatOleh: p.uid, dibuatOlehNama: p.nama, waktu: sekarang() });
    catat(tx, cid, "kegiatan", p, { aksi: "buat", jenis: v.jenis, cara: v.cara, tanggal: v.tanggal });
  });
  return { ok: true, id: ref.id };
});
export const kegiatanUbah = fn("krani", "kegiatanubah", 60, async (data, p) => {
  const v = validasiKegiatan(data, false), ref = db.doc(`kegiatan/${idSah(data.id)}`);
  if (!Object.keys(v).length) throw new HttpsError("invalid-argument", "tidak ada yang diubah");
  await db.runTransaction(async (tx) => {
    const s = await tx.get(ref);
    if (!s.exists) throw tidakAda();
    const d = s.data();
    if (d.status === "done") throw new HttpsError("failed-precondition", "kegiatan yang selesai tidak dapat diubah");
    if (v.status && URUT_KEGIATAN[v.status] < URUT_KEGIATAN[d.status]) throw new HttpsError("failed-precondition", "status tidak boleh mundur");
    tx.update(ref, { ...v, diubahOleh: p.uid, diubahAt: sekarang() });
    catat(tx, d.containerId, "kegiatan", p, { aksi: "ubah", ...v });
  });
  return { ok: true };
});
export const beritaAcaraBuat = fn("admin", "ba", 20, async (data, p) => {
  const v = validasiBeritaAcara(data), cid = idSah(data.containerId, "containerId"), ref = db.collection("beritaAcara").doc();
  await db.runTransaction(async (tx) => {
    const { ref: cref, d } = await muat(tx, cid);
    if (d.status === "batal") throw new HttpsError("failed-precondition", "kontainer dibatalkan");
    tx.create(ref, { ...v, containerId: cid, nomor: d.nomor, status: "draft", dibuatOleh: p.uid, dibuatOlehNama: p.nama, waktu: sekarang() });
    tx.update(cref, { dmg: true, diubahAt: sekarang() });
    catat(tx, cid, "ba", p, { jenis: v.jenis, beritaAcaraId: ref.id });
  });
  return { ok: true, id: ref.id };
});

// ---------- tautan customer ----------
export const tautanBuat = fn("admin", "tautanbuat", 20, async (data, p) => {
  const v = validasiTautan(data);
  const c = await db.doc(`customers/${v.customerId}`).get();
  if (!c.exists) throw new HttpsError("not-found", "customer tidak ditemukan");
  if (v.ids) for (const s of await db.getAll(...v.ids.map((i) => db.doc(`containers/${i}`)))) {
    if (!s.exists || s.data().dihapus || s.data().customerId !== v.customerId) throw new HttpsError("invalid-argument", "ada kontainer yang bukan milik customer ini");
  }
  const token = buatToken(), id = sha256(token), kedaluwarsa = Date.now() + v.hari * 86400_000;
  await db.doc(`tautan/${id}`).set({
    customerId: v.customerId, customerNama: String(c.data().nama || "").slice(0, 120), ...(v.ids ? { ids: v.ids } : {}), jumlah: v.ids ? v.ids.length : null,
    kedaluwarsa: Timestamp.fromMillis(kedaluwarsa), dibuatOleh: p.uid, dibuatOlehNama: p.nama, dibuatAt: sekarang(),
    dibukaN: 0, dibukaAt: null, koreksiN: 0, dicabut: false, hapusPada: Timestamp.fromMillis(kedaluwarsa + 86400_000),
  });
  return { ok: true, token, id, kedaluwarsa };
});
export const tautanCabut = fn("admin", "tautancabut", 30, async (data, p) => {
  const hid = tokenSah(data.token) ? sha256(data.token) : data.id; // boleh dengan token asli atau id (hash) dari tautanBuat
  if (typeof hid !== "string" || !/^[0-9a-f]{64}$/.test(hid)) throw new HttpsError("invalid-argument", "token atau id tidak sah");
  const ref = db.doc(`tautan/${hid}`);
  await db.runTransaction(async (tx) => { const s = await tx.get(ref); if (!s.exists) throw tidakAda(); tx.update(ref, { dicabut: true, dicabutOleh: p.uid, dicabutAt: sekarang() }); });
  return { ok: true };
});

// Halaman admin Tautan berbagi. Hash tautan (id) tidak dapat dipakai membuka portal; token asli tidak pernah disimpan.
const namaDari = async (koleksi, ids) => {
  const m = new Map(), perlu = [...new Set(ids.filter(Boolean))];
  if (perlu.length) for (const s of await db.getAll(...perlu.map((i) => db.doc(`${koleksi}/${i}`)))) m.set(s.id, String(s.exists && s.data().nama || ""));
  return m;
};
export const tautanDaftar = fn("admin", "tautandaftar", 30, async () => {
  const [ts, ps] = await Promise.all([
    db.collection("tautan").orderBy("dibuatAt", "desc").limit(200).get(), db.collection("permintaanData").orderBy("dibuatAt", "desc").limit(100).get(),
  ]);
  // Tautan lama belum punya customerNama/dibuatOlehNama: lengkapi dari master.
  const nc = await namaDari("customers", [...ts.docs, ...ps.docs].filter((x) => !x.data().customerNama).map((x) => x.data().customerId));
  const nu = await namaDari("users", ts.docs.filter((x) => !x.data().dibuatOlehNama).map((x) => x.data().dibuatOleh));
  const sekarangMs = Date.now(), cust = new Map(ts.docs.filter((x) => x.data().customerNama).map((x) => [x.data().customerId, x.data().customerNama]));
  const namaC = (c, bawaan) => bawaan || cust.get(c) || nc.get(c) || "";
  return {
    ok: true,
    tautan: ts.docs.map((x) => {
      const d = x.data(), kedaluwarsa = ms(d.kedaluwarsa);
      return {
        id: x.id, customerId: d.customerId, customerNama: namaC(d.customerId, d.customerNama), jumlah: d.jumlah === undefined ? (d.ids ? d.ids.length : null) : d.jumlah,
        dibuatAt: ms(d.dibuatAt), dibuatOlehNama: d.dibuatOlehNama || nu.get(d.dibuatOleh) || "", kedaluwarsa, dicabut: d.dicabut === true,
        status: d.dicabut === true ? "dicabut" : kedaluwarsa <= sekarangMs ? "lewat" : "aktif", dibukaN: d.dibukaN || 0, dibukaAt: ms(d.dibukaAt), koreksiN: d.koreksiN || 0, diperpanjangN: d.diperpanjangN || 0,
      };
    }),
    permintaan: ps.docs.map((x) => {
      const d = x.data();
      return { id: x.id, tautanId: d.tautanId, customerNama: namaC(d.customerId, d.customerNama), periode: d.periode, nama: d.nama, kontak: d.kontak, alasan: d.alasan, status: d.status, dibuatAt: ms(d.dibuatAt), diputusOlehNama: d.diputusOlehNama || "", alasanTolak: d.alasanTolak || null };
    }),
  };
});
// Perpanjang tidak pernah memendekkan masa tautan: kedaluwarsa baru = yang lebih lama antara masa sekarang dan (hari ini + hari); maksimal 7 hari dari sekarang.
export const tautanPerpanjang = fn("head", "tautanperpanjang", 30, async (data, p) => {
  const v = validasiPerpanjang(data), ref = db.doc(`tautan/${v.id}`);
  let kedaluwarsa;
  await db.runTransaction(async (tx) => {
    const s = await tx.get(ref);
    if (!s.exists) throw tidakAda();
    const d = s.data(), now = Date.now();
    if (d.dicabut === true || d.kedaluwarsa.toMillis() <= now) throw new HttpsError("failed-precondition", "tautan sudah tidak aktif, buat tautan baru");
    kedaluwarsa = Math.max(d.kedaluwarsa.toMillis(), now + v.hari * 86400_000);
    tx.update(ref, { kedaluwarsa: Timestamp.fromMillis(kedaluwarsa), hapusPada: Timestamp.fromMillis(kedaluwarsa + 86400_000), diperpanjangOleh: p.uid, diperpanjangAt: sekarang(), diperpanjangN: FieldValue.increment(1) });
  });
  return { ok: true, kedaluwarsa };
});
// Keputusan permintaan data lama: setuju memperluas jendela tautan (yang terluas menang); tolak wajib beralasan. Dicatat di permintaan dan salinannya di tautan.
export const tautanDataPutus = fn("admin", "tautanputus", 60, async (data, p) => {
  const v = validasiPutus(data), pref = db.doc(`permintaanData/${v.id}`);
  await db.runTransaction(async (tx) => {
    const s = await tx.get(pref);
    if (!s.exists) throw tidakAda();
    const x = s.data();
    if (x.status !== "menunggu") throw new HttpsError("failed-precondition", "permintaan sudah diputuskan");
    const tref = db.doc(`tautan/${x.tautanId}`), ts = await tx.get(tref), status = v.setuju ? "disetujui" : "ditolak", alasanTolak = v.setuju ? null : v.alasan;
    tx.update(pref, { status, alasanTolak, diputusOleh: p.uid, diputusOlehNama: p.nama, diputusAt: sekarang() });
    if (ts.exists) tx.update(tref, { permintaan: { id: v.id, status, periode: x.periode, alasanTolak }, ...(v.setuju ? { jendelaPeriode: periodeTerluas(ts.data().jendelaPeriode, x.periode) } : {}) });
  });
  return { ok: true };
});

// Fungsi publik: token salah, kedaluwarsa, dicabut, atau kontainer bukan milik tautan selalu dijawab not-found yang sama.
async function bukaTautan(token) {
  if (!tokenSah(token)) throw tidakAda();
  const s = await db.doc(`tautan/${sha256(token)}`).get();
  if (!s.exists) throw tidakAda();
  const d = s.data();
  if (d.dicabut === true || d.kedaluwarsa.toMillis() <= Date.now()) throw tidakAda();
  return { ...d, kunci: s.id };
}
// Awal jendela data tautan: 3 bulan, atau lebih lama bila ada permintaan data yang disetujui (tautan lama tanpa field itu memakai bawaan).
const awalTautan = (t) => { const a = awalJendela(); return t.jendelaPeriode ? [a, awalDariPeriode(t.jendelaPeriode)].sort()[0] : a; };
// Satu-satunya syarat kontainer boleh sampai ke customer lewat tautan: milik customer itu, tidak dihapus/batal, dan di dalam jendela.
const dapatDilihat = (t, awal, s) => s.exists && !s.data().dihapus && s.data().status !== "batal" && s.data().customerId === t.customerId && lolosJendela(s.data(), awal);
async function kontainerTautan(t, id) {
  if (typeof id !== "string" || !/^[A-Za-z0-9_-]{1,64}$/.test(id) || (t.ids && !t.ids.includes(id))) throw tidakAda();
  const s = await db.doc(`containers/${id}`).get();
  if (!dapatDilihat(t, awalTautan(t), s)) throw tidakAda();
  return s;
}
const ms = (x) => (x && x.toMillis ? x.toMillis() : null);
// Hitung pembukaan portal: ditulis paling sering sekali per menit per tautan; kegagalan tulis tidak boleh menggagalkan baca.
async function catatBuka(t) {
  if (Date.now() - (ms(t.dibukaAt) || 0) < 60_000) return;
  try { await db.doc(`tautan/${t.kunci}`).update({ dibukaN: FieldValue.increment(1), dibukaAt: sekarang() }); } catch { /* abaikan */ }
}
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
const publik = async (req, isi) => {
  const d = req.data || {};
  if (!tokenSah(d.token)) throw tidakAda();
  try { return await isi(d); } catch (e) { throw galat(e); }
};

// Tautan dengan daftar ids: bagi yang sudah lolos saringan menjadi di depo dan keluar.
const bagiDepo = (cs) => [cs.filter((s) => !["out", "inv"].includes(s.data().status)), cs.filter((s) => ["out", "inv"].includes(s.data().status))];
export const tautanBaca = onCall(opsi, (req) => publik(req, async (d) => {
  await batasi(`tb:${ipKlien(req)}`, 60, 60_000);
  await batasi(`tb:${sha256(d.token)}`, 300, 3600_000);
  const t = await bukaTautan(d.token), awal = awalTautan(t);
  // Rincian satu kontainer tidak perlu memuat seluruh daftar customer.
  const satu = d.id !== undefined ? await kontainerTautan(t, d.id) : null;
  const cust = await db.doc(`customers/${t.customerId}`).get();
  let semua, terpotong = false;
  if (satu) semua = [satu];
  else if (t.ids) ({ daftar: semua, terpotong } = gabungPortal(...bagiDepo((await db.getAll(...t.ids.map((i) => db.doc(`containers/${i}`)))).filter((s) => dapatDilihat(t, awal, s)))));
  else {
    // Dua kueri: yang di depo (status plan/in) dan yang keluar sejak awal jendela; batas 1000 per kueri, yang di depo didahulukan saat dipotong.
    const c = db.collection("containers").where("customerId", "==", t.customerId);
    const [dp, kl] = await Promise.all([c.where("status", "in", ["plan", "in"]).limit(BATAS_KUERI_PORTAL).get(), c.where("tglKeluar", ">=", awal).orderBy("tglKeluar", "desc").limit(BATAS_KUERI_PORTAL).get()]);
    ({ daftar: semua, terpotong } = gabungPortal(dp.docs.filter((s) => dapatDilihat(t, awal, s)), kl.docs.filter((s) => dapatDilihat(t, awal, s)), { kueriPenuh: dp.size >= BATAS_KUERI_PORTAL || kl.size >= BATAS_KUERI_PORTAL }));
  }
  const hasil = { ok: true, customer: { nama: String(cust.exists && cust.data().nama || "") }, batasHari: batasHariCustomer(cust.exists ? cust.data() : null), kedaluwarsa: t.kedaluwarsa.toMillis(),
    batasMulai: stempelWib(awal, "00:00").getTime(), permintaan: t.permintaan ? { status: t.permintaan.status, periode: t.permintaan.periode, alasanTolak: t.permintaan.alasanTolak || null } : null,
    kontainer: semua.map((s) => bentukPublik(s.id, s.data())), terpotong };
  if (!satu) await catatBuka(t);
  else { // rincian satu kontainer: daftar foto, dokumen, komentar (tanpa kontak pengomentar)
    const s = satu;
    const [f, o, k] = await Promise.all(["photos", "docs", "komentar"].map((c) => s.ref.collection(c).orderBy("waktu").limit(100).get()));
    hasil.rincian = {
      id: s.id,
      foto: f.docs.filter((x) => !x.data().dibatalkan).map((x) => ({ path: x.data().path, arah: x.data().arah, sisi: x.data().sisi, urut: x.data().urut })),
      dokumen: o.docs.map((x) => ({ path: x.data().path, judul: x.data().judul, tipe: x.data().tipe })),
      komentar: k.docs.map((x) => ({ nama: x.data().nama, teks: x.data().teks, selesai: x.data().selesai === true, waktu: x.data().waktu && x.data().waktu.toMillis() })),
    };
  }
  return hasil;
}));

export const tautanKomentar = onCall(opsi, (req) => publik(req, async (d) => {
  const v = validasiKomentar(d); idSah(d.id);
  await batasi(`tk:${ipKlien(req)}`, 10, 600_000);
  await batasi(`tk:${sha256(d.token)}`, 30, 3600_000);
  const t = await bukaTautan(d.token), s = await kontainerTautan(t, d.id);
  if ((await s.ref.collection("komentar").count().get()).data().count >= 100) throw new HttpsError("resource-exhausted", "terlalu banyak komentar");
  const b = db.batch();
  b.update(s.ref, { nKomentarBuka: FieldValue.increment(1), diubahAt: sekarang() });
  b.update(db.doc(`tautan/${t.kunci}`), { koreksiN: FieldValue.increment(1) });
  b.create(s.ref.collection("komentar").doc(), { ...v, waktu: sekarang(), selesai: false, selesaiOleh: null });
  b.create(s.ref.collection("riwayat").doc(), { jenis: "komentar", teks: "riwayat.komentar", data: { nama: v.nama }, oleh: `tautan:${t.customerId}`, olehNama: v.nama, waktu: sekarang() });
  await b.commit();
  return { ok: true };
}));

// Permintaan data lebih lama dari customer: satu yang menunggu per tautan (dijaga lewat salinan status di dokumen tautan, dalam transaksi).
export const tautanDataMinta = onCall(opsi, (req) => publik(req, async (d) => {
  const v = validasiDataMinta(d);
  await batasi(`tdm:${ipKlien(req)}`, 10, 3600_000);
  await batasi(`tdm:${sha256(d.token)}`, 10, 3600_000);
  const t = await bukaTautan(d.token), tref = db.doc(`tautan/${t.kunci}`), pref = db.collection("permintaanData").doc();
  const customerNama = t.customerNama || (await namaDari("customers", [t.customerId])).get(t.customerId) || "";
  await db.runTransaction(async (tx) => {
    const s = await tx.get(tref);
    if (!s.exists) throw tidakAda();
    if (s.data().permintaan && s.data().permintaan.status === "menunggu") throw new HttpsError("already-exists", "permintaan sebelumnya masih menunggu");
    tx.create(pref, {
      ...v, tautanId: t.kunci, customerId: t.customerId, customerNama, status: "menunggu", dibuatAt: sekarang(), diputusOleh: null, diputusOlehNama: null, diputusAt: null, alasanTolak: null,
      hapusPada: Timestamp.fromMillis(Date.now() + 90 * 86400_000),
    });
    tx.update(tref, { permintaan: { id: pref.id, status: "menunggu", periode: v.periode, alasanTolak: null } });
  });
  return { ok: true };
}));

export const tautanFoto = onCall(opsi, (req) => publik(req, async (d) => {
  await batasi(`tf:${ipKlien(req)}`, 120, 60_000);
  const t = await bukaTautan(d.token), s = await kontainerTautan(t, d.id);
  const m = typeof d.path === "string" && /^containers\/([A-Za-z0-9_-]{1,64})\/(photos|docs)\/[A-Za-z0-9_-]{8,64}\.[a-z]{3,4}$/.exec(d.path);
  if (!m || m[1] !== s.id) throw tidakAda();
  const l = await s.ref.collection(m[2]).doc(idLampiran(d.path, sha256)).get();
  if (!l.exists || l.data().dibatalkan || l.data().path !== d.path) throw tidakAda();
  const x = l.data(), nama = m[2] === "photos" ? namaFoto(s.data().nomor, x, d.path) : namaDok(s.data().nomor, x, d.path);
  const kedaluwarsa = Date.now() + 5 * 60_000;
  return { ok: true, url: await urlUnduh(d.path, nama, kedaluwarsa), kedaluwarsa, nama };
}));

// Banyak berkas sekaligus (untuk ZIP di klien): hanya kontainer milik tautan yang lolos jendela; yang lain diabaikan diam-diam.
const MAKS_BERKAS_ZIP = 500;
export const tautanFotoBanyak = onCall(opsi, (req) => publik(req, async (d) => {
  const ids = validasiFotoBanyak(d);
  await batasi(`tfb:${ipKlien(req)}`, 20, 60_000);
  await batasi(`tfb:${sha256(d.token)}`, 60, 3600_000);
  const t = await bukaTautan(d.token), awal = awalTautan(t), boleh = ids.filter((i) => !t.ids || t.ids.includes(i));
  const cs = boleh.length ? (await db.getAll(...boleh.map((i) => db.doc(`containers/${i}`)))).filter((s) => dapatDilihat(t, awal, s)).sort((a, b) => a.data().nomor.localeCompare(b.data().nomor)) : [];
  const daftar = [];
  for (const s of cs) {
    const [f, o] = await Promise.all(["photos", "docs"].map((c) => s.ref.collection(c).orderBy("waktu").limit(100).get()));
    const nomor = s.data().nomor;
    for (const a of ["masuk", "keluar"]) for (const x of f.docs.filter((x) => !x.data().dibatalkan && x.data().arah === a)) daftar.push({ id: s.id, nomor, path: x.data().path, nama: namaFoto(nomor, x.data(), x.data().path), jenis: "foto", arah: a });
    for (const x of o.docs) daftar.push({ id: s.id, nomor, path: x.data().path, nama: namaDok(nomor, x.data(), x.data().path), jenis: "dokumen", arah: null });
  }
  const kedaluwarsa = Date.now() + 5 * 60_000, terpotong = daftar.length > MAKS_BERKAS_ZIP, berkas = daftar.slice(0, MAKS_BERKAS_ZIP);
  for (let i = 0; i < berkas.length; i += 25) await Promise.all(berkas.slice(i, i + 25).map(async (b) => { b.url = await urlUnduh(b.path, b.nama, kedaluwarsa); }));
  return { ok: true, berkas, kedaluwarsa, terpotong };
}));

export const komentarSelesai = fn("admin", "komselesai", 60, async (data, p) => {
  const ref = db.doc(`containers/${idSah(data.id)}/komentar/${idSah(data.komentarId, "komentarId")}`);
  await db.runTransaction(async (tx) => {
    const s = await tx.get(ref);
    if (!s.exists) throw tidakAda();
    if (s.data().selesai === true) return;
    tx.update(ref, { selesai: true, selesaiOleh: p.uid, selesaiAt: sekarang() });
    tx.update(ref.parent.parent, { nKomentarBuka: FieldValue.increment(-1), diubahAt: sekarang() });
    catat(tx, data.id, "komentarselesai", p, { komentarId: ref.id });
  });
  return { ok: true };
});

// ---------- jadwal laporan (pengiriman email belum aktif) ----------
export const jadwalLaporanSimpan = fn("admin", "jadwal", 30, async (data, p) => {
  const v = validasiJadwal(data);
  if (v.customerId && !(await db.doc(`customers/${v.customerId}`).get()).exists) throw new HttpsError("not-found", "customer tidak ditemukan");
  const ref = data.id ? db.doc(`laporanJadwal/${idSah(data.id)}`) : db.collection("laporanJadwal").doc();
  await db.runTransaction(async (tx) => {
    const s = await tx.get(ref);
    if (data.id && !s.exists) throw tidakAda();
    tx.set(ref, { ...v, ...(s.exists ? { dibuatOleh: s.data().dibuatOleh, dibuatAt: s.data().dibuatAt } : { dibuatOleh: p.uid, dibuatAt: sekarang() }), diubahOleh: p.uid, diubahAt: sekarang() });
  });
  return { ok: true, id: ref.id };
});
export const jadwalLaporanHapus = fn("admin", "jadwalhapus", 30, async (data) => {
  const ref = db.doc(`laporanJadwal/${idSah(data.id)}`);
  await db.runTransaction(async (tx) => { if (!(await tx.get(ref)).exists) throw tidakAda(); tx.delete(ref); });
  return { ok: true };
});
