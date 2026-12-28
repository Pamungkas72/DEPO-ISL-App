// Pagar keamanan yang harus tetap lulus siapa pun (orang atau agen AI) yang mengubah repo. Aturan: docs/keamanan/aturan-keamanan.md
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { execFileSync } from "node:child_process";

const baca = (p) => readFileSync(p, "utf8");
const tanpaKomentar = (s) => s.replace(/(^|\s)\/\/.*$/gm, "$1");
const terlacak = () => execFileSync("git", ["ls-files", "-z"], { encoding: "utf8" }).split("\0").filter(Boolean);

test("GitHub Action dikunci ke SHA commit penuh", () => {
  for (const f of readdirSync(".github/workflows")) {
    for (const [, u] of baca(`.github/workflows/${f}`).matchAll(/uses:\s*(\S+)/g)) assert.match(u, /@[0-9a-f]{40}$/, `${f}: ${u}`);
    assert.doesNotMatch(baca(`.github/workflows/${f}`), /pull_request_target/, f);
  }
});
test("Firestore Rules: klien tidak menulis apa pun, penutup menolak semua", () => {
  const r = tanpaKomentar(baca("firestore.rules"));
  for (const [baris, aksi, syarat] of r.matchAll(/allow\s+([a-z, ]+):\s*if\s+([^;]+);/g)) {
    assert.notEqual(syarat.trim(), "true", baris);
    if (/write|create|update|delete/.test(aksi)) assert.equal(syarat.trim(), "false", baris);
  }
  assert.doesNotMatch(r, /allow\s+[a-z, ]+;/);
  assert.match(r, /match \/\{path=\*\*\} \{ allow read, write: if false; \}/);
});
test("Storage Rules: tanpa akses terbuka, tanpa timpa atau hapus, penutup menolak semua", () => {
  const r = tanpaKomentar(baca("storage.rules"));
  for (const [baris, aksi, syarat] of r.matchAll(/allow\s+([a-z, ]+):\s*if\s+([^;]+);/g)) {
    assert.notEqual(syarat.trim(), "true", baris);
    if (syarat.trim() !== "false") assert.match(syarat, /staf\(\)/, baris);
    if (/write|update|delete/.test(aksi)) assert.equal(syarat.trim(), "false", baris);
  }
  assert.match(r, /match \/\{allPaths=\*\*\} \{ allow read, write: if false; \}/);
});
test("Hosting: skrip tanpa unsafe-inline/eval dan tidak seluruh gstatic", () => {
  for (const h of JSON.parse(baca("firebase.json")).hosting.headers) for (const x of h.headers) {
    if (x.key !== "Content-Security-Policy") continue;
    const s = x.value.split(";").map((v) => v.trim()).find((v) => v.startsWith("script-src"));
    assert.doesNotMatch(s, /unsafe|\*|data:|https:\/\/www\.gstatic\.com(\s|$)/, h.source);
  }
});
test("Cloud Functions: tiap onCall memakai opsi bersama (CORS, App Check publik)", () => {
  for (const f of readdirSync("functions").filter((f) => f.endsWith(".js"))) {
    for (const [, o] of tanpaKomentar(baca(`functions/${f}`)).matchAll(/\bonCall\(\s*([^,]+),/g)) assert.match(o, /^(opsi|opsiPublik)$/, f);
  }
});
test("tidak ada rahasia atau berkas data di repo", () => {
  const rahasia = /BEGIN [A-Z ]*PRIVATE KEY|"private_key"\s*:|\bgh[pousr]_[A-Za-z0-9]{30}|github_pat_[A-Za-z0-9_]{20}|\bre_[A-Za-z0-9]{8}_[A-Za-z0-9]{20}|\bsk-[A-Za-z0-9_-]{30}|\bAKIA[0-9A-Z]{16}\b|\bxox[bp]-\d/;
  for (const f of terlacak()) {
    assert.doesNotMatch(f, /(^|\/)\.env|service.?account.*\.json$|\.(pem|key|p12|sql|csv|xlsx)$|(^|\/)config\.json$/i, f);
    if (/\.(png|jpe?g|webp|ico|woff2?)$/i.test(f) || f.endsWith("keamanan.test.mjs")) continue;
    assert.doesNotMatch(baca(f), rahasia, f);
  }
});
