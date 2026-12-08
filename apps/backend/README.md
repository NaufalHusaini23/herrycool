# Backend Herry Cool (Express + SQLite)

Penghubung antara website (React) dan FastAPI (AI). Menyimpan produk, stok, akun, dan riwayat. Kunci API tidak pernah sampai ke browser.

## Menjalankan
```
npm install
npm run buat-env      # membuat .env (JWT_SECRET, SYNC_TOKEN, kata sandi pemilik acak)
npm start             # http://127.0.0.1:4000
npm test              # 15 tes
```
`buat-env` menampilkan baris `SYNC_TOKEN=...`: tempel ke `.env` FastAPI. Isi `API_TOKEN` sama di kedua sisi (atau kosongkan keduanya). Kata sandi pemilik awal ada di `.env` (`OWNER_PASSWORD`); ganti setelah masuk pertama.

## Peran
- **pemilik**: tambah/ubah produk dan harga, kelola akun, ubah stok, lihat semua riwayat.
- **staf**: ubah stok, lihat riwayat stok dan pengecekan nama.
- Tidak ada pendaftaran terbuka; akun dibuat pemilik.

## Endpoint ringkas
Semua di bawah `/api/v1` (dokumentasi interaktif: `/api/v1/docs`, sumber `docs/openapi.yaml`).
Publik: `GET /products`, `GET /products/:id/image`, `GET /products/:id/explain`, `GET /dashboard` (nilai persediaan dan aktivitas hanya bila masuk), `POST /recognize`, `/compare`, `/chat`, `GET /health`, `/chatbot-widget.js`.
Masuk: `POST /auth/login`, `GET /auth/me`, `POST /auth/ganti-password`.
Admin (Bearer token): `/admin/products`, `/admin/products/:id/stock`, `PUT/DELETE /admin/products/:id/image` (pemilik), `GET /admin/stock/export`, `POST /admin/stock/import` (pratinjau `terapkan=false`, terapkan `true`), `/admin/stock-log`, `/admin/inference-log`, `/admin/users`, `/admin/audit-log`.
Telegram (opsional): isi `TELEGRAM_BOT_TOKEN`; bot memakai long-polling dan memanggil jalur chat yang sama.
Galat berbentuk `{"detail": "..."}`.

## Catatan penting
- Stok tersimpan di file SQLite (`DB_PATH`). Di hosting gratis yang disk-nya sementara (mis. Render free), file hilang saat deploy ulang. Pakai disk persisten atau database lain.
- Jangan unggah `.env` atau file `.db` ke GitHub.
