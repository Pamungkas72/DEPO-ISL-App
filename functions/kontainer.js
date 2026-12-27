// Fungsi callable halaman Kontainer. Kontrak: docs/kesepakatan/model-data-kontainer.md; logika murni: logika-kontainer.js
import { HttpsError } from "firebase-functions/v2/https";
import { createHash } from "node:crypto";
import { sha256 } from "./logika.js";
import { db, fn, bucket, tidakAda, sekarang, FieldValue, Timestamp } from "./umum.js";
import {
  MAKS_FOTO, MAKS_FOTO_ADMIN, MAKS_DOK, validasiMasuk, validasiUbah, terapkanUbah, validasiKeluar, kelompokBon, formatBon, wib, stempelWib,
  validasiLampiran, cekBerkas, idLampiran, validasiLaporanKrani, validasiKegiatan, URUT_KEGIATAN, validasiBeritaAcara, validasiJadwal, idSah, alasan, bersih,
  validasiPeriksa, cekDigit, validasiKunci, SISI_WAJIB, ADMIN_MENANG, KRANI_MENANG,
} from "./logika-kontainer.js";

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
      if (s.data().perluDilengkapi) throw new HttpsError("failed-precondition", `${s.data().nomor} belum dilengkapi Admin (customer, ukuran, isi, arah)`);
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
  if (v.patch.customerNama && !v.patch.customerId) v.patch.customerId = await customerDariNama(v.patch.customerNama, p);
  delete v.patch.customerNama;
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
    const g = { ...d, ...baru };
    if (d.perluDilengkapi && g.customerId && g.ukuran && g.isi && g.arah) baru.perluDilengkapi = false;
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

// ---------- penerimaan krani: simpan data fisik, unggah foto (kontainerLampiran), lalu kunci ----------
const LABEL_BEDA = { seal: "Seal", nopolMasuk: "Nopol", sopir: "Sopir", lokasi: "Lokasi", hp: "Telepon sopir" };
export const kontainerPeriksaSimpan = fn("krani", "periksa", 30, async (data, p) => {
  const v = validasiPeriksa(data);
  return db.runTransaction(async (tx) => {
    let ref, d = null;
    if (v.id) ({ ref, d } = await muat(tx, v.id));
    else {
      const q = await tx.get(db.collection("containers").where("nomor", "==", v.nomor)); // nomor yang sama dipakai, tidak digandakan
      const ada = q.docs.find((x) => ["in", "plan"].includes(x.data().status) && !x.data().dihapus);
      if (ada) { ref = ada.ref; d = ada.data(); } else ref = db.collection("containers").doc();
    }
    if (d && !["in", "plan"].includes(d.status)) throw new HttpsError("failed-precondition", "kontainer tidak sedang masuk");
    if (d && d.ir) throw new HttpsError("already-exists", "sudah diperiksa", { nomor: d.ir.nomor });
    if (d && d.nomor !== v.nomor) throw new HttpsError("failed-precondition", "nomor berbeda dengan catatan yang dipilih");
    const kontakRef = ref.collection("pribadi").doc("kontak"), kontak = d ? (await tx.get(kontakRef)).data() : null;
    const periksa = { nomor: v.nomor, lapangan: v.lapangan, seal: v.seal, nopolMasuk: v.nopolMasuk, sopir: v.sopir, lokasi: v.lokasi };
    const BANDING = [...ADMIN_MENANG, ...KRANI_MENANG];
    if (!d) {
      if (!cekDigit(v.nomor)) throw new HttpsError("invalid-argument", "digit pemeriksa tidak cocok");
      tx.create(ref, {
        ...periksa, ukuran: null, tipe: "", isi: "", arah: "", dg: false, cnSama: false, srepo: false, consignee: "", doNo: "", bl: "", aju: "", tps: "", barang: "",
        catatan: "", trucking: "", ctRusakJenis: [], kc: 0, tujuan: "", petugas: "", nopolKeluar: "", tglKeluar: "", jamKeluar: "", tglMasuk: "", jamMasuk: "",
        customerId: "", viewerIds: [], status: "plan", perluDilengkapi: true, dmg: false, beda: null, nFotoMasuk: 0, nFotoKeluar: 0, nDokumen: 0, nKomentarBuka: 0,
        periksa: { ...periksa, asli: Object.fromEntries(BANDING.map((k) => [k, ""])), hasil: Object.fromEntries(BANDING.map((k) => [k, v[k]])) },
        lapKrani: null, ajuanHapus: null, dihapus: null, bonMuat: null, masukAt: null, keluarAt: null, dibuatOleh: p.uid, dibuatAt: sekarang(), diubahAt: sekarang(),
      });
      if (v.hp) tulisKontak(tx, ref.id, { hp: v.hp, hpKrani: v.hp, hpAdmin: "" });
    } else {
      const ubah = { lapangan: v.lapangan, diubahAt: sekarang() }, beda = [], asli = {}, hasil = {};
      // Nilai yang berbeda dari hasil simpanan Krani terakhir berarti isian Admin; itu yang dibandingkan, bukan isian Krani sendiri.
      // Isian Krani yang kosong tidak menimpa; nilai Admin yang kosong diisi Krani.
      for (const k of BANDING) {
        const kini = d[k] || "", baru = v[k];
        const lama = d.periksa && kini === d.periksa.hasil?.[k] ? d.periksa.asli?.[k] || "" : kini;
        if (baru && lama && lama.toUpperCase() !== baru.toUpperCase()) beda.push(`${LABEL_BEDA[k]}: admin ${lama}, krani ${baru}`);
        if (baru && (!lama || KRANI_MENANG.includes(k))) ubah[k] = baru;
        asli[k] = lama; hasil[k] = ubah[k] ?? kini;
      }
      ubah.periksa = { ...periksa, asli, hasil };
      // nomor telepon tidak ditulis di dokumen utama (terbaca Krani lain); nilai Admin dibekukan walau Krani belum mengisinya
      const hpKini = kontak?.hp || "", hpAdmin = hpKini === (kontak?.hpKrani || "") ? kontak?.hpAdmin || "" : hpKini, hp = v.hp || hpKini;
      if (hp) tulisKontak(tx, ref.id, { hp, hpKrani: hp, hpAdmin });
      if (hpAdmin && hp !== hpAdmin) beda.push(LABEL_BEDA.hp);
      // beda buatan Krani dihitung ulang tiap simpan; catatan beda yang ditulis Admin tetap dipertahankan
      const manual = d.beda?.sumber === "krani" ? d.beda.sebelum || "" : d.beda?.catatan || "";
      ubah.beda = beda.length ? { catatan: [manual, ...beda].filter(Boolean).join("; ").slice(0, 300), at: Timestamp.now(), sumber: "krani", sebelum: manual }
        : manual ? { catatan: manual, at: d.beda.at || Timestamp.now() } : null;
      tx.update(ref, ubah);
    }
    catat(tx, ref.id, "periksa", p, { nomor: v.nomor });
    return { ok: true, id: ref.id };
  });
});

export const kontainerPeriksaKunci = fn("krani", "periksakunci", 30, async (data, p) => {
  const v = validasiKunci(data), n = wib();
  return db.runTransaction(async (tx) => {
    const { ref, d } = await muat(tx, v.id);
    if (d.ir) throw new HttpsError("already-exists", "sudah diperiksa", { nomor: d.ir.nomor });
    if (!d.periksa || !["in", "plan"].includes(d.status)) throw new HttpsError("failed-precondition", "data fisik belum diisi");
    const foto = (await tx.get(ref.collection("photos"))).docs.filter((x) => x.data().arah === "masuk" && !x.data().dibatalkan);
    if (SISI_WAJIB.some((s) => !foto.some((x) => x.data().sisi === s))) throw new HttpsError("failed-precondition", "foto 6 sisi belum lengkap", { alasan: "foto" });
    if (v.temuan.some((t) => t.foto.some((f) => !foto.some((x) => x.id === f)))) throw new HttpsError("failed-precondition", "foto temuan tidak ditemukan", { alasan: "foto" });
    const ctr = db.doc(`penghitung/ir-${n.yymm}`), c = ((await tx.get(ctr)).data()?.n || 0) + 1, nomor = `IR-${n.yymm}-${String(c).padStart(4, "0")}`;
    const ubah = { ir: { nomor, at: Timestamp.now(), oleh: p.uid, olehNama: p.nama }, temuan: v.temuan, ...(v.temuan.length ? { dmg: true } : {}), diubahAt: sekarang() };
    if (d.status === "plan") Object.assign(ubah, { status: "in", tglMasuk: n.tgl, jamMasuk: n.jam, masukAt: Timestamp.now() });
    tx.set(ctr, { n: c });
    tx.update(ref, ubah);
    catat(tx, ref.id, "periksakunci", p, { nomor: d.nomor, ir: nomor, temuan: v.temuan.length });
    return { ok: true, nomor };
  });
});

// ---------- foto dan dokumen ----------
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
    if (ls.exists) throw new HttpsError("already-exists", "berkas sudah terdaftar", { id: lid }); // coba-ulang klien memakai id ini
    let n = 0;
    if (v.jenis === "foto") {
      const k = v.arah === "masuk" ? "nFotoMasuk" : "nFotoKeluar";
      // foto pemeriksaan Krani (sebelum IR) tidak kena batas Admin; foto temuannya dihitung terpisah dari batas 10 per arah
      const periksa = data.periksa === true && v.arah === "masuk" && !!d.periksa && !d.ir, temuan = periksa && data.temuan === true;
      if (v.arah === "masuk" && !d.ir && !periksa && peran === "admin") {
        const q = await tx.get(ref.collection("photos").where("arah", "==", "masuk"));
        if (q.docs.filter((x) => x.data().peran === "admin" && !x.data().periksa && !x.data().dibatalkan).length >= MAKS_FOTO_ADMIN) throw new HttpsError("failed-precondition", `maksimal ${MAKS_FOTO_ADMIN} foto masuk dari Admin sebelum IR`, { alasan: "kuota-admin" });
      }
      const nTemuan = v.arah === "masuk" ? d.nFotoTemuan || 0 : 0;
      n = (d[k] || 0) + 1;
      if (temuan ? nTemuan + 1 > MAKS_FOTO : n - nTemuan > MAKS_FOTO) throw new HttpsError("failed-precondition", `maksimal ${MAKS_FOTO} foto per arah`);
      tx.create(lref, { path: v.path, arah: v.arah, sisi: v.sisi, nama: v.nama, ukuran: Number(meta.size), tipe: meta.contentType, sha256: hash, diambilPada: v.diambilPada ? Timestamp.fromDate(v.diambilPada) : null, urut: n, oleh: p.uid, olehNama: p.nama, peran, ...(periksa ? { periksa: true } : {}), ...(temuan ? { temuan: true } : {}), waktu: sekarang() });
      tx.update(ref, { [k]: FieldValue.increment(1), ...(temuan ? { nFotoTemuan: FieldValue.increment(1) } : {}), diubahAt: sekarang() });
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
