import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const baca = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), 'utf8');

test('tanda versi dipasang di halaman masuk dan aplikasi (tanpa skrip inline)', () => {
  for (const h of ['public/index.html', 'public/app.html'])
    assert.match(baca(h), /<script src="js\/versi\.js"><\/script>/, h);
});

test('baris data versi cocok dengan pola yang ditimpa workflow deploy', () => {
  const js = baca('public/js/versi.js');
  assert.match(js, /^window\.DEPO_VERSI = \{ pr: "", sha: "lokal", waktu: "" \};$/m);
  assert.match(baca('.github/workflows/deploy-firebase.yml'), /public\/js\/versi\.js/);
});

test('simulasi workflow: nomor PR diambil dari judul commit gabungan', async () => {
  const { execFileSync } = await import('node:child_process');
  const ambil = (judul) => execFileSync('bash', ['-c',
    `printf '%s' "$1" | grep -oE '\\(#[0-9]+\\)$|^Merge pull request #[0-9]+' | grep -oE '[0-9]+' | head -n1 || true`, '_', judul]).toString().trim();
  assert.equal(ambil('Beranda depo (#18)'), '18');
  assert.equal(ambil('Merge pull request #7 from x/y'), '7');
  assert.equal(ambil('Perbaikan tanpa nomor'), '');
  assert.equal(ambil('Rujukan (#5) di tengah'), '');
});
