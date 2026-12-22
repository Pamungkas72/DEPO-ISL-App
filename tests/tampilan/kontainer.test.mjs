// Uji statis halaman Kontainer: kunci kamus yang dipakai ada (id dan en), tanpa handler inline atau skema berbahaya di templat.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { KAMUS } from "../../public/js/kamus.js";

const kode = readFileSync(new URL("../../public/js/kontainer.js", import.meta.url), "utf8");
const cetak = readFileSync(new URL("../../public/js/cetak.js", import.meta.url), "utf8");

test("kontainer.js: setiap t('kunci') literal ada di kamus id dan en", () => {
  const kunci = new Set([...kode.matchAll(/\bt\('([A-Za-z0-9_.]+)'(?=[,)])/g)].map((m) => "k." + m[1]));
  const kvKunci = [...kode.matchAll(/\bkv\('(k\.[A-Za-z0-9_.]+)'/g)].map((m) => "k." + m[1]);
  kvKunci.forEach((x) => kunci.add(x));
  const hilang = [...kunci].filter((k) => !(k in KAMUS.id) || !(k in KAMUS.en));
  assert.deepEqual(hilang, []);
});

test("cetak: kunci pr.* yang dipakai ada di kamus", () => {
  const kunci = new Set([...cetak.matchAll(/\bt\("([A-Za-z0-9_.]+)"(?=[,)])/g)].map((m) => "k." + m[1]));
  const hilang = [...kunci].filter((k) => !(k in KAMUS.id) || !(k in KAMUS.en));
  assert.deepEqual(hilang, []);
});

test("templat tanpa atribut on*, javascript: atau eval", () => {
  for (const [nama, s] of [["kontainer.js", kode], ["cetak.js", cetak]]) {
    assert.doesNotMatch(s, /\son(click|change|input|submit|load|error|keydown)\s*=\s*["'`]/i, nama);
    assert.doesNotMatch(s, /javascript:/i, nama);
    assert.doesNotMatch(s, /\beval\(|new Function\(/, nama);
  }
});

test("semua mutasi lewat fungsi server: tidak ada tulis Firestore dari klien", () => {
  const data = readFileSync(new URL("../../public/js/kontainer-data.js", import.meta.url), "utf8");
  for (const s of [kode, data]) assert.doesNotMatch(s, /\b(addDoc|setDoc|updateDoc|deleteDoc|writeBatch|runTransaction)\b/);
});
