# DEPO-ISL-App
ini adalah sistem depo PT Indo sukses logistik yang di kembangkan oleh karyawan internal

**Melanjutkan pekerjaan:** lihat [daftar pekerjaan terbuka](docs/kesepakatan/PEKERJAAN-TERBUKA.md).

## Uji aturan akses (Firebase Rules)

Aturan Firestore dan Storage diuji dengan emulator (`tests/rules/`). Butuh Node 22 dan Java 21.

```
npm install
npm run uji:rules
```

Yang diuji antara lain: importir tidak membaca tagihan yang ditanggung forwarder; forwarder hanya melihat kontainer yang dia bawa; kontrak (tarif, TOP) hanya Admin dan Head; foto maksimal 1 MB, hanya JPEG/WebP, tidak dapat ditimpa. PR yang mengubah aturan akses menunggu persetujuan pemilik.
