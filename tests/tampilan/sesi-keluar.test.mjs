import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// Setelah keluar, tombol kembali tidak boleh membuka halaman terlindung.
const app = readFileSync('public/js/app.js', 'utf8');
const fb = JSON.parse(readFileSync('firebase.json', 'utf8'));
test('app.js: keluar dan tanpa sesi memakai location.replace, bukan href', () => {
  assert.doesNotMatch(app, /location\.href\s*=/);
  assert.match(app, /location\.replace\(ALAMAT_MASUK\(\)\)/);
});
test('app.js: halaman dari bfcache dimuat ulang', () => {
  assert.match(app, /pageshow[\s\S]*persisted[\s\S]*location\.reload\(\)/);
});
test('firebase.json: app.html Cache-Control no-store', () => {
  const h = fb.hosting.headers.find((x) => x.source === '/app{,.html}');
  assert.ok(h && h.headers.some((x) => x.key === 'Cache-Control' && x.value === 'no-store'));
});
