# Undangan Digital Anti & Asep (MYWUDINV)

Undangan pernikahan digital + dashboard admin. Gratis kecuali domain.

| Bagian | Teknologi | Hosting (gratis) |
|---|---|---|
| `frontend/` | React 19 + Vite + Tailwind 4 | Vercel (project 1) |
| `backend/` | FastAPI (Python) | Vercel (project 2), region `sin1` |
| Database | MongoDB | Atlas M0 (`DVMYWINV` laptop, `DBMYWINV` produksi) |
| Foto & musik | — | Cloudinary (unggah langsung dari browser) |

Penamaan mengikuti standar myfinaa: collection `MYWUDINV_MST…/TXN…/LOG…`, index `MUD…_PK` / `IX_<IDENT>_UDINV_n`,
field berawalan I/V/D/B/N/A, variabel berawalan v/s/n/b/a/i, respons `{Status, Message, Data}`, menu `MYWUDINV001–011`.

```
wedding-invitation/
├─ backend/
│  ├─ app.py                 entrypoint (Vercel mencari variabel "app")
│  ├─ core/                  settings, database, keamanan, sesi, audit, sequence, Cloudinary
│  ├─ routers/               1 file per menu (+ auth, invitation, export, health)
│  ├─ services/<modul>/      logika bisnis per menu
│  └─ scripts/               init_db.py, create_user.py, copy_content.py, download_album.py
└─ frontend/
   └─ src/
      ├─ shared/             api, login, layout, komponen UI, format, unggah media
      └─ features/<modul>/   halaman per menu + invitation/ (undangan tamu)
```

---

## 1. Install di laptop (sekali, Windows)

Buka **PowerShell**, jalankan satu per satu:

```powershell
winget install --id Git.Git -e
winget install --id Python.Python.3.12 -e
winget install --id OpenJS.NodeJS.LTS -e
```

Tutup lalu buka lagi PowerShell, cek:

```powershell
git --version
python --version
node --version
```

Di VS Code pasang extension **Python** (Microsoft).

## 2. Letak folder (agar mudah dipindah ke laptop asli)

Taruh di `C:\Projects\wedding-invitation` (bukan di Desktop/Downloads/OneDrive).
**Pindah laptop lewat GitHub, bukan copy folder**: folder `.venv` dan `node_modules` tidak bisa dipindah
(berisi path laptop lama) dan memang dibuat ulang. Satu-satunya file yang dibawa manual: `backend\.env`
(berisi password, tidak boleh masuk GitHub).

## 3. Akun (semua gratis)

1. **GitHub**: buat repository **private** `wedding-invitation`.
2. **MongoDB Atlas**: Create cluster **M0**, region **Singapore**.
   - Database Access → user `mud_app` (password acak, simpan).
   - Network Access → `0.0.0.0/0` (Vercel tidak punya IP tetap).
   - Connect → Drivers → Python → salin connection string.
3. **Cloudinary**: Dashboard → catat *Cloud name*, *API Key*, *API Secret*.

## 4. Jalankan di laptop

```powershell
cd C:\Projects\wedding-invitation\backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1          # jika ditolak: Set-ExecutionPolicy -Scope CurrentUser RemoteSigned
pip install -r requirements.txt -r requirements-dev.txt
copy .env.example .env                # lalu isi .env di VS Code
python -c "import secrets; print(secrets.token_urlsafe(64))"   # tempel ke JWT_SECRET_KEY
python -m scripts.init_db             # buat collection, index, data awal
python -m scripts.create_user         # buat akun admin asep, lalu ulangi untuk anti
uvicorn app:app --reload --port 8020  # API: http://127.0.0.1:8020/api/health
```

Terminal kedua:

```powershell
cd C:\Projects\wedding-invitation\frontend
npm install
npm run dev                           # buka http://localhost:5180/admin
```

## 5. Simpan ke GitHub

```powershell
cd C:\Projects\wedding-invitation
git init
git add .
git commit -m "Undangan digital: backend + frontend"
git branch -M main
git remote add origin https://github.com/<username>/wedding-invitation.git
git push -u origin main
```

Pastikan `backend/.env` **tidak** ikut (sudah diblokir `.gitignore`; cek dengan `git status`).

## 6. Deploy ke Vercel (login Vercel pakai akun GitHub)

**Backend** — Add New Project → pilih repo → *Root Directory* `backend` → Environment Variables:

| Nama | Nilai |
|---|---|
| `APP_ENV` | `production` |
| `MONGODB_URI` | connection string Atlas |
| `MONGODB_DB` | `DBMYWINV` |
| `JWT_SECRET_KEY` | token baru (beda dari laptop) |
| `FRONTEND_ORIGIN` | `https://<domain-undangan>` |
| `CLOUDINARY_CLOUD_NAME` / `_API_KEY` / `_API_SECRET` / `_FOLDER` | dari Cloudinary |
| `ADMIN_GATE_KEY` | kunci gerbang admin, min. 24 karakter (buka `https://<domain>/admin#k=<kunci>` sekali per perangkat) |

Catat alamat backend, mis. `https://wedding-invitation-api.vercel.app`, cek `/api/health`.

**Frontend** — ganti `GANTI-DENGAN-ALAMAT-BACKEND` di `frontend/vercel.json`, commit & push →
Add New Project → repo yang sama → *Root Directory* `frontend` → Deploy → Settings → Domains → tambah domain.

**Isi database produksi** (dari laptop): di `backend\.env` ubah sementara `MONGODB_DB=DBMYWINV`, jalankan
`python -m scripts.init_db`, `python -m scripts.create_user`, dan `python -m scripts.copy_content` (salin konten dari
development), lalu kembalikan ke `DVMYWINV`. Langkah lengkap, ganti domain, dan kembali ke development: dokumen
"Panduan database produksi, ganti domain, dan kembali ke development".

Admin: `https://<domain>/admin` · Tamu: `https://<domain>/inv/<token>` (link dibuat otomatis per tamu).

## 7. Pindah ke laptop asli

1. Install Git, Python, Node (langkah 1).
2. `cd C:\Projects` lalu `git clone https://github.com/<username>/wedding-invitation.git`
3. Salin `backend\.env` dari laptop lama (lewat flashdisk / pesan ke diri sendiri, lalu hapus pesannya).
4. Ulangi langkah 4 **kecuali** `init_db` dan `create_user` (data sudah ada di Atlas).

## Catatan

- **Ayat bawaan**: QS. Al-A'raf : 189, hanya penggalan awal (lanjutan ayat membahas kehamilan). Bisa diganti di menu Konten.
- **Musik**: 7 judul bawaan tanpa file. Unggah MP3 per judul di Konten → Musik latar (maks. 15 MB, saran ≤ 5 MB).
  Lagu populer dilindungi hak cipta; risikonya ada pada pemilik undangan.
- **Batas gratis**: Atlas M0 512 MB, Cloudinary 25 kredit/bulan, Vercel Hobby (pemakaian pribadi). Cukup untuk ±300 tamu.
- **Cadangan**: menu Sistem → Cadangan (.json). Simpan di tempat aman (berisi nomor WA tamu).
