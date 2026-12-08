# Herry Cool

Katalog harga dan stok toko suku cadang AC Herry Cool, lengkap dengan chatbot dan halaman kelola stok untuk pemilik. Satu repositori berisi tiga aplikasi (monorepo).

```
herrycool/
├── apps/
│   ├── web/           React + Vite + Tailwind + Radix UI (katalog bergambar, dasbor, kelola toko)
│   ├── backend/       Express + SQLite (API /api/v1, akun, stok, foto, CSV, Telegram, Swagger)
│   ├── chatbot/       FastAPI + model ML (notebook .ipynb) + RAG + Gemini
│   └── data-science/  Notebook wrangling, analisis bisnis, validasi (data asli saja)
├── docs/              PEMETAAN_QUEST, DEPLOY, DESAIN, GIT, UJI_PENGGUNA
├── render.yaml        konfigurasi deploy backend dan chatbot
└── package.json       (npm workspaces: web dan backend)
```

Alur: browser → backend (Express) → chatbot (FastAPI). Hanya backend yang memegang kunci rahasia; browser tidak pernah melihatnya.

## Menjalankan di komputer sendiri
Butuh Node 20+ dan Python 3.10+.

```
npm install                          # sekali, dari folder utama
pip install -r apps/chatbot/requirements.txt
```

1. Salin `apps/chatbot/.env.example` menjadi `apps/chatbot/.env`. Isi `GEMINI_API_KEY`, `SYNC_TOKEN`, dan `RATE_LIMIT_PER_MINUTE=300`.
2. Salin `apps/backend/.env.example` menjadi `apps/backend/.env`. Isi `SYNC_TOKEN` (sama dengan chatbot), `JWT_SECRET`, dan `OWNER_PASSWORD`. Atau jalankan `npm run buat-env` untuk mengisi otomatis dan tempel `SYNC_TOKEN`-nya ke chatbot.
3. Jalankan ketiganya sekaligus: `npm run dev`. Atau di tiga terminal: `npm run dev:chatbot`, `npm run dev:backend`, `npm run dev:web`.
4. Buka http://localhost:5173. Masuk lewat tombol "Masuk" dengan akun pemilik.

## Peran
- **Pemilik**: tambah/ubah produk dan harga, kelola akun staf, tambah/kurangi/atur stok, lihat semua riwayat.
- **Staf**: tambah/kurangi/atur stok, lihat riwayat stok dan pengecekan nama.
- Tidak ada pendaftaran terbuka. Pemilik membuat akun staf.

## Dokumen
- `docs/PEMETAAN_QUEST.md`: setiap quest Full-Stack, Gen AI, Data Science beserta bukti dan status jujur
- `docs/COLAB.md`: menjalankan notebook model dan analisis di Google Colab
- `docs/DEPLOY.md`: deploy ke Vercel dan Render, langkah demi langkah
- `docs/DESAIN.md`, `docs/GIT.md`, `docs/UJI_PENGGUNA.md`
- `apps/data-science/README.md`: analisis data
- `apps/chatbot/KONTRAK_API.md`: kontrak API chatbot
- `apps/chatbot/README.md`: model, RAG, evaluasi
- `apps/backend/README.md`: endpoint backend

## Jangan diunggah
File `.env` dan `*.db` sudah diabaikan oleh `.gitignore`. Kunci Gemini dan token tidak boleh masuk repositori.

## Hubungan dengan Project Plan
Fitur inti sesuai Project Plan A26-CS081 (katalog, rincian, perbandingan bersumber, pengganti saat habis, penjelasan AI, tambah produk dengan isi otomatis). Pengelolaan stok, dasbor, dan Telegram adalah pengembangan tambahan di luar plan; lihat `docs/PEMETAAN_QUEST.md`.

## Catatan
- Stok disimpan di SQLite (`apps/backend/data/`). Hosting dengan disk sementara menghapusnya saat deploy ulang.
- Data pembanding di "Cek nama produk" adalah data sintetis dan diberi label itu.
- Gambar produk adalah ilustrasi sampai pemilik mengunggah foto asli (menu Produk dan harga, tombol Foto).
- Analisis Data Science hanya memakai data asli; model prediksi dan sentimen tidak dibuat karena tidak ada datanya (lihat `apps/data-science/README.md`).
