# GitHub Actions ke Firebase (deploy aturan dan skrip data produksi)

Tanpa kunci rahasia: GitHub membuktikan identitas ke Google lewat Workload Identity Federation (WIF). Tidak ada nilai rahasia di repo ini; yang ditulis hanya nama dan struktur.

```
Run workflow → Pemilik menyetujui (environment produksi) → OIDC ke Google → skrip Admin SDK → Firestore/Auth depo-isl-1
Merge ke main → uji aturan lulus → environment deploy → firebase deploy (aturan, indeks)
```

## 1. Google Cloud (sekali, pemilik proyek, di Cloud Shell proyek `depo-isl-1`)
```bash
PROJECT_ID=depo-isl-1
PROJECT_NUM=$(gcloud projects describe $PROJECT_ID --format='value(projectNumber)')
REPO=Pamungkas72/DEPO-ISL-App
gcloud services enable iam.googleapis.com iamcredentials.googleapis.com sts.googleapis.com --project $PROJECT_ID

gcloud iam workload-identity-pools create github --location=global --project $PROJECT_ID
gcloud iam workload-identity-pools providers create-oidc depo-isl-app \
  --location=global --workload-identity-pool=github --project $PROJECT_ID \
  --issuer-uri="https://token.actions.githubusercontent.com" \
  --attribute-mapping="google.subject=assertion.sub,attribute.repository=assertion.repository,attribute.environment=assertion.environment" \
  --attribute-condition="assertion.repository=='$REPO'"

# Dua akun layanan terpisah (deploy aturan tidak boleh menulis data)
gcloud iam service-accounts create gh-deploy-aturan --project $PROJECT_ID
for R in roles/firebaserules.admin roles/datastore.indexAdmin; do
  gcloud projects add-iam-policy-binding $PROJECT_ID --role=$R \
    --member="serviceAccount:gh-deploy-aturan@$PROJECT_ID.iam.gserviceaccount.com"; done
gcloud iam service-accounts create gh-data-produksi --project $PROJECT_ID
for R in roles/datastore.user roles/firebaseauth.admin; do
  gcloud projects add-iam-policy-binding $PROJECT_ID --role=$R \
    --member="serviceAccount:gh-data-produksi@$PROJECT_ID.iam.gserviceaccount.com"; done

POOL="projects/$PROJECT_NUM/locations/global/workloadIdentityPools/github"
gcloud iam service-accounts add-iam-policy-binding gh-deploy-aturan@$PROJECT_ID.iam.gserviceaccount.com \
  --role=roles/iam.workloadIdentityUser --member="principalSet://iam.googleapis.com/$POOL/attribute.environment/deploy"
gcloud iam service-accounts add-iam-policy-binding gh-data-produksi@$PROJECT_ID.iam.gserviceaccount.com \
  --role=roles/iam.workloadIdentityUser --member="principalSet://iam.googleapis.com/$POOL/attribute.environment/produksi"
echo "$POOL/providers/depo-isl-app"
```

## 2. GitHub (sekali, pemilik repo)
1. Settings → Environments: buat **`deploy`** (batasi ke branch `main`) dan **`produksi`** (Required reviewers = pemilik; Deployment branches = `main`).
2. Settings → Secrets and variables → Actions → **Variables**: `GCP_WIF_PROVIDER` (baris terakhir langkah 1), `GCP_SA_DEPLOY` = `gh-deploy-aturan@depo-isl-1.iam.gserviceaccount.com`, `GCP_SA_DATA` = `gh-data-produksi@depo-isl-1.iam.gserviceaccount.com`.
3. Environment `produksi` → **Secrets** → `AKUN_AWAL` (JSON `[{"email","nama","role"}]`; role: `owner`, `admin_pusat`, `head`, `admin`, `krani`). Hanya dipakai skrip `buat-akun-awal`.
4. Settings → Branches: lindungi `main` (wajib PR dan CI hijau). `.github/CODEOWNERS` sudah mewajibkan tinjauan pemilik untuk workflow, skrip, dan aturan.
5. Settings → Actions → General: *Require approval for all outside collaborators*.

## 3. Memakai
- **Deploy aturan:** otomatis saat merge ke `main` (setelah uji aturan lulus). Dapat dijalankan manual lewat Actions → Deploy Firebase → Run workflow (hanya `main`).
- **Skrip data:** Actions → Skrip data produksi → Run workflow → pilih skrip. Biarkan `terapkan` kosong untuk **mode uji** (tidak menulis, hanya melaporkan jumlah). Setelah hasil uji benar, jalankan lagi dengan `terapkan` dicentang; pemilik menyetujui.
- Skrip tersedia: `seed-master` (kode kerusakan), `buat-akun-awal` (akun dari secret; kata sandi acak dibuang, pengguna memakai "Reset password" di konsol Firebase → Authentication).
- Setiap penerapan menulis `auditProduksi/{id}` (skrip, pemicu, tautan eksekusi, jumlah).

## 4. Aturan
- Log Actions repo publik terlihat semua orang: skrip hanya mencetak jumlah dan status, tidak pernah isi baris, email, atau tautan.
- Data nyata (arsip Excel, customer) tidak masuk repo ini; skrip pemuat data nyata ada di repo privat dengan workflow dan penyedia WIF sendiri.
- Akun layanan memakai Admin SDK sehingga melewati Firestore Rules; penjaganya adalah persetujuan pemilik, daftar skrip tetap, dan jejak audit.
- Skrip baru: tambahkan berkas di `scripts/produksi/`, tambahkan ke daftar `options` dan `case` di workflow lewat PR, uji dulu di emulator.
- Rules belum membuka baca `damageCodes` untuk aplikasi; ditambahkan bersama fitur penerimaan krani.
