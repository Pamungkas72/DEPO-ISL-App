#!/usr/bin/env bash
# Deploy fungsi bertahap (dipakai .github/workflows/deploy-fungsi.yml).
# - 3 fungsi per tahap, dan jeda 4 menit sebelum mengulang: kuota CPU Cloud Run dihitung dari instans yang masih hidup, dan instans menganggur baru mati setelah beberapa menit.
# - Fungsi disebut satu per satu: deploy penuh melewati fungsi yang tadi gagal karena dianggap tidak berubah.
# - Izin panggil dipasang bila belum ada: Firebase hanya memasangnya saat fungsi pertama kali dibuat. Login dan peran tetap diperiksa di dalam fungsi.
# Fungsi yang dihapus dari kode tidak ikut dihapus di sini; hapus lewat `firebase functions:delete`.
set -uo pipefail
PROYEK=depo-isl-1 WILAYAH=asia-southeast2 HASIL=${HASIL:-/tmp/hasil.txt} JEDA=${JEDA:-240} JEDA_CEK=${JEDA_CEK:-15}
: > "$HASIL"
catat() { echo "$*" | tee -a "$HASIL"; }
mapfile -t SEMUA < <(grep -hoE '^export const [A-Za-z]+ = (fn|onCall)\(' functions/index.js functions/kontainer.js functions/tautan.js | awk '{print $3}')
[ "${#SEMUA[@]}" -gt 0 ] || { catat "daftar fungsi kosong"; exit 1; }

# Fungsi tautan publik mewajibkan App Check: halaman yang sudah tayang harus membawa kunci situs, kalau tidak semua tautan customer ditolak.
curl -sf -m 30 "https://$PROYEK.web.app/js/konfigurasi.js" | grep -q '^export const KUNCI_APPCHECK = "..*";' || { catat "situs tayang belum memuat KUNCI_APPCHECK: selesaikan App Check dulu (docs/keamanan/tugas-pemilik.md)"; exit 1; }

pasang() { npx firebase deploy --only "$(printf 'functions:%s,' "$@" | sed 's/,$//')" --non-interactive --project "$PROYEK"; }
sisa=("${SEMUA[@]}")
for putaran in 1 2 3; do
  gagal=()
  for ((i = 0; i < ${#sisa[@]}; i += 3)); do
    kelompok=("${sisa[@]:i:3}")
    pasang "${kelompok[@]}" || gagal+=("${kelompok[@]}")
  done
  catat "putaran $putaran: $((${#sisa[@]} - ${#gagal[@]})) terpasang, ${#gagal[@]} gagal"
  sisa=(${gagal[@]+"${gagal[@]}"})
  [ "${#sisa[@]}" -gt 0 ] || break
  [ "$putaran" = 3 ] || sleep "$JEDA"
done
[ "${#sisa[@]}" -eq 0 ] || { catat "belum terpasang: ${sisa[*]}"; exit 1; }

# Tanpa login: JSON dari aplikasi = berjalan; selain itu jawaban Google (403 = izin panggil belum ada).
ISI=$(mktemp)
panggil() { : > "$ISI"; KODE=$(curl -s -m 30 -o "$ISI" -w '%{http_code}' -X POST -H 'content-type: application/json' -d '{"data":{}}' "https://$WILAYAH-$PROYEK.cloudfunctions.net/$1"); grep -qE '"(error|result)"' "$ISI"; }
rusak=()
for f in "${SEMUA[@]}"; do
  panggil "$f" && continue
  if [ "$KODE" = 403 ]; then
    catat "pasang izin panggil: $f"
    gcloud run services add-iam-policy-binding "${f,,}" --region "$WILAYAH" --project "$PROYEK" --member=allUsers --role=roles/run.invoker --quiet > /dev/null || catat "izin gagal: $f"
  fi
  baik=0; for _ in 1 2 3 4; do sleep "$JEDA_CEK"; if panggil "$f"; then baik=1; break; fi; done
  [ "$baik" = 1 ] || rusak+=("$f($KODE)")
done
[ "${#rusak[@]}" -eq 0 ] || { catat "tidak menjawab: ${rusak[*]}"; exit 1; }
catat "semua ${#SEMUA[@]} fungsi terpasang dan menjawab"
