# ASET GAMBAR (frontend/src/assets)

Semua gambar yang dipakai oleh kode disimpan di sini. Saat build, Vite memberi nama unik
(mis. monogram-BnvQPo6s.webp) sehingga HP tamu selalu mengambil versi terbaru.

| Folder        | Isi                                                             |
|---------------|-----------------------------------------------------------------|
| `brand/`      | Identitas: monogram AA                                          |
| `icons/`      | Ikon pihak ketiga: logo Instagram                               |
| `invitation/` | Foto contoh undangan (dipakai bila admin belum mengunggah foto) |

Yang TIDAK di sini: `frontend/public/` (favicon.png, apple-touch-icon.png).
Browser mencarinya di alamat tetap (/favicon.png), jadi wajib di folder public.

Foto asli mempelai, galeri, dan musik tidak disimpan di repo: diunggah lewat admin ke Cloudinary.
