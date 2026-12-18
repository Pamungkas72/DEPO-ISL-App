import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { KAMUS } from '../../public/js/kamus.js';

// Kontrak: docs/kesepakatan/login-satu-portal.md (sama di repo ISL HUB dan DEPO ISL).
const md = readFileSync('docs/kesepakatan/login-satu-portal.md', 'utf8');
const K = JSON.parse(md.match(/```json kontrak-login\n([\s\S]*?)```/)[1]);
const html = readFileSync('public/index.html', 'utf8');
const form = html.match(/<form id="login-form"[\s\S]*?<\/form>/)[0];

test('kontrak login: bidang dan tombol berurutan sesuai kontrak', () => {
  const ids = [...form.matchAll(/<(?:input|button)[^>]*\bid="([^"]+)"/g)].map((m) => m[1]);
  assert.deepEqual(ids, [...K.bidangUrut, K.tombolMasuk]);
});
test('kontrak login: urutan chip sesuai kontrak', () => {
  const chip = [...html.matchAll(/<button[^>]*class="mob-chip[^"]*"[^>]*id="(chip-[a-z]+)"|<button[^>]*class="mob-chip[^"]*chip-m(\d)"/g)].map((m) => m[1] || 'm' + m[2]);
  assert.deepEqual(chip, K.chipUrut);
});
test('kontrak login: teks tetap sama persis di ID dan EN', () => {
  for (const [k, [id, en]] of Object.entries(K.kamusTetap)) { assert.equal(KAMUS.id[k], id, k); assert.equal(KAMUS.en[k], en, k); }
});
