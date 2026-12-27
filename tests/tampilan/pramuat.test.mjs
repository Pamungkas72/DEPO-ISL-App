// Daftar modulepreload harus sama dengan rantai import: yang tertinggal membuat login lambat lagi, versi SDK lama terunduh sia-sia.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { posix } from 'node:path';

const baca = (f) => readFileSync(new URL('../../public/' + f, import.meta.url), 'utf8');
function graf(entri) {
  const semua = new Set([entri]);
  for (const f of semua) { // Set yang bertambah saat diiterasi ikut ditelusuri
    if (f.startsWith('http')) continue;
    for (const m of baca(f).matchAll(/^(?:import|export)\s[^;]*?from\s+"([^"]+)"|^import\s+"([^"]+)"/gm)) {
      const u = m[1] || m[2];
      semua.add(u.startsWith('http') ? u : posix.join(posix.dirname(f), u));
    }
  }
  return [...semua].sort();
}

for (const [halaman, entri] of [['serah-terima.html', 'js/serah-terima.js'], ['app.html', 'js/app.js']]) {
  test(`${halaman}: semua modul dipramuat`, () => {
    const ada = [...baca(halaman).matchAll(/<link rel="modulepreload" href="([^"]+)"/g)].map((m) => m[1]).sort();
    assert.deepEqual(ada, graf(entri));
  });
}
