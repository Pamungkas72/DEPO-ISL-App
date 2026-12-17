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
Nama environment **harus huruf kecil persis** (`deploy`, `produksi`); izin di Google memakai nama itu.
1. Settings → Environments → New environment: **`deploy`** (Deployment branches: rule branch `main`; tanpa reviewer) dan **`produksi`**.
2. `produksi`: centang **Required reviewers** (pemilik), **hilangkan centang "Allow administrators to bypass"**, Save protection rules; Deployment branches: rule branch `main`; Environment secret `AKUN_AWAL` (JSON `[{"email","nama","role"}]`; role: `owner`, `admin_pusat`, `head`, `admin`, `krani`).
3. Settings → Secrets and variables → Actions → tab **Variables**: `GCP_WIF_PROVIDER` (baris terakhir langkah 1), `GCP_SA_DEPLOY` = `gh-deploy-aturan@depo-isl-1.iam.gserviceaccount.com`, `GCP_SA_DATA` = `gh-data-produksi@depo-isl-1.iam.gserviceaccount.com`.
4. Settings → Rules → Rulesets → New branch ruleset `lindungi-main`: Active, target default branch, Require a pull request (approvals 0 selama pemilik bekerja sendiri), Require status checks (`rules`), Block force pushes.
5. Settings → Actions → General: *Require approval for all outside collaborators*; workflow permissions *Read repository contents*.
6. Penjaga utama jalur produksi adalah Required reviewers di `produksi`. `.github/CODEOWNERS` baru berfungsi bila ruleset mewajibkan review code owner (butuh lebih dari satu orang).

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

## 5. Skrip master tanpa persetujuan (otomatis)
Skrip yang aman diulang dan tidak menghapus (saat ini `seed-master`) berjalan lewat workflow **Skrip master produksi** tanpa Approve manual. Identitas Google-nya terpisah dan hanya boleh baca/tulis Firestore. Setelan sekali jalan:
```bash
gcloud iam service-accounts create gh-data-master --project depo-isl-1
gcloud projects add-iam-policy-binding depo-isl-1 --role=roles/datastore.user --member="serviceAccount:gh-data-master@depo-isl-1.iam.gserviceaccount.com" --condition=None > /dev/null
gcloud iam service-accounts add-iam-policy-binding gh-data-master@depo-isl-1.iam.gserviceaccount.com --role=roles/iam.workloadIdentityUser --member="principalSet://iam.googleapis.com/projects/<NOMOR_PROYEK>/locations/global/workloadIdentityPools/github/attribute.environment/produksi-master"
```
Lalu di GitHub: environment **`produksi-master`** (tanpa reviewer; Deployment branches hanya `main`) dan variabel repo `GCP_SA_MASTER` = `gh-data-master@depo-isl-1.iam.gserviceaccount.com`.
Skrip yang membuat akun, memuat arsip, atau mengubah data customer tetap lewat "Skrip data produksi" (wajib persetujuan pemilik).

## 6. Hosting dan Cloud Functions (login DEPO ISL)
Setelan sekali jalan oleh pemilik; urut:
1. **Paket Blaze aktif** (cek: `gcloud billing projects describe depo-isl-1 --format="value(billingEnabled)"` harus `True`).
2. **Daftarkan aplikasi web** agar `/__/firebase/init.json` tersedia (tanpa kunci di repo): `npx firebase apps:create web "DEPO ISL Web" --project depo-isl-1`.
3. **Hosting dari Actions:** beri `gh-deploy-aturan` peran Firebase Hosting Admin:
   `gcloud projects add-iam-policy-binding depo-isl-1 --role=roles/firebasehosting.admin --member="serviceAccount:gh-deploy-aturan@depo-isl-1.iam.gserviceaccount.com" --condition=None > /dev/null`
4. **Fungsi:** aktifkan layanan, buat akun layanan `gh-deploy-fungsi` dengan peran `cloudfunctions.admin`, `run.admin`, `iam.serviceAccountUser`, `artifactregistry.admin`, `cloudscheduler.admin`, `firebase.viewer`, `serviceusage.serviceUsageConsumer`; izinkan environment `deploy-fungsi` meminjamnya (pola sama dengan bagian 1); buat environment `deploy-fungsi` (Required reviewers = pemilik, bypass admin mati, branch `main`); variabel repo `GCP_SA_FUNGSI`.
5. **Penandatanganan token serah-terima:** akun layanan fungsi harus boleh membuat custom token:
   `gcloud iam service-accounts add-iam-policy-binding depo-isl-1@appspot.gserviceaccount.com --role=roles/iam.serviceAccountTokenCreator --member="serviceAccount:depo-isl-1@appspot.gserviceaccount.com"`
   (bila akun bawaan fungsi memakai akun Compute: ganti dengan `842180706535-compute@developer.gserviceaccount.com`).
6. **Alamat portal ISL HUB:** isi `functions/konfigurasi.js` (`ASAL_PORTAL`) dan `public/js/konfigurasi.js` (`ALAMAT_ISL_HUB`) lewat PR.
7. Jalankan Actions → **Deploy fungsi** (setujui), lalu merge ke `main` men-deploy hosting.
8. **TTL Firestore** (hapus otomatis kode dan batas laju kedaluwarsa): `gcloud firestore fields ttls update hapusPada --collection-group=kodeMasuk --enable-ttl --project depo-isl-1`, ulangi untuk `batasLaju`.
