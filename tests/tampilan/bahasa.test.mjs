import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { KAMUS } from '../../public/js/kamus.js';

const KATA_ID = /\b(dan|yang|untuk|dengan|belum|sudah|akun|masuk|keluar|kata sandi|lupa|kirim|nama|perusahaan|tidak|silakan|hubungi|periksa|coba|lagi|admin akan|halaman|sedang|disiapkan|pintu|satu|seluruh|operasi|Anda|terkirim|permintaan|kembali)\b/i;

test('kamus: setiap kunci id punya pasangan en dan sebaliknya', () => {
  assert.deepEqual(Object.keys(KAMUS.id).sort(), Object.keys(KAMUS.en).sort());
});
test('kamus: teks English tidak mengandung kata Indonesia (kecuali istilah tetap)', () => {
  const tetap = new Set(['judul.app', 'judul.login', 'judul.serah']);
  for (const [k, v] of Object.entries(KAMUS.en)) { if (tetap.has(k)) continue; assert.doesNotMatch(v.replace(/\{\w+\}/g, ""), KATA_ID, `en["${k}"] = "${v}"`); }
});
test('kamus: placeholder {..} sama di id dan en', () => {
  for (const k of Object.keys(KAMUS.id)) assert.deepEqual((KAMUS.id[k].match(/\{\w+\}/g) || []).sort(), (KAMUS.en[k].match(/\{\w+\}/g) || []).sort(), k);
});
test('HTML: setiap elemen bertanda data-i18n memakai kunci yang ada; tanpa atribut on* dan skrip inline', () => {
  for (const f of readdirSync('public').filter((x) => x.endsWith('.html'))) {
    const h = readFileSync('public/' + f, 'utf8');
    for (const m of h.matchAll(/data-i18n(?:-ph|-aria)?="([^"]+)"/g)) assert.ok(KAMUS.id[m[1]], `${f}: kunci ${m[1]}`);
    assert.doesNotMatch(h, /\son[a-z]+\s*=/i, `${f}: atribut on*`);
    assert.doesNotMatch(h, /<script(?![^>]*\bsrc=)[^>]*>/i, `${f}: skrip inline`);
  }
});
