# Panduan deploy (semua gratis)

Pola: **Vercel** (website) → **Render** (backend Express) → **Render** (chatbot FastAPI). Konfigurasi sudah disiapkan: `render.yaml` dan `apps/web/vercel.json`. Anda hanya menekan tombol dan menempel nilai rahasia.

> Aturan paket gratis sering berubah. Cocokkan dengan tampilan terbaru di situs masing-masing.

## 0. Sebelum mulai
- [ ] Kunci Gemini lama (yang sempat terkirim di chat) sudah dihapus di Google AI Studio dan diganti kunci baru.
- [ ] Repo sudah di GitHub (lihat `docs/GIT.md`). Pastikan `apps/chatbot/model/` ikut (isinya `.joblib`) dan `.env` TIDAK ikut.
- [ ] Siapkan 3 nilai acak (jalankan tiga kali): `python -c "import secrets; print(secrets.token_urlsafe(32))"`. Sebut saja `API_TOKEN`, `SYNC_TOKEN`, dan satu sandi pemilik yang kuat (`OWNER_PASSWORD`). Simpan di pengelola sandi, bukan di chat.

## 1. Render: chatbot dan backend sekaligus
1. render.com → **New** → **Blueprint** → pilih repo GitHub Anda. Render membaca `render.yaml` dan menawarkan dua layanan: `herrycool-chatbot` dan `herrycool-backend`.
2. Isi variabel yang diminta (kolom kosong):
   | Layanan | Variabel | Isi |
   |---|---|---|
   | chatbot | `GEMINI_API_KEY` | kunci Gemini baru |
   | chatbot | `API_TOKEN`, `SYNC_TOKEN` | dua nilai acak dari langkah 0 |
   | backend | `API_TOKEN`, `SYNC_TOKEN` | **sama persis** dengan chatbot |
   | backend | `OWNER_PASSWORD` | sandi pemilik |
   | backend | `FASTAPI_URL` | kosongkan dulu, isi setelah chatbot hidup (langkah 3) |
   | backend | `ALLOWED_ORIGINS` | kosongkan dulu, isi setelah Vercel jadi (langkah 4) |
3. Tekan **Apply**. Tunggu sampai kedua layanan berstatus *Live* (build pertama beberapa menit).
4. Salin alamat chatbot (`https://herrycool-chatbot.onrender.com`).

## 3. Hubungkan backend ke chatbot
Render → `herrycool-backend` → **Environment** → `FASTAPI_URL` = alamat chatbot (tanpa garis miring di akhir) → Save. Backend restart sendiri. Buka `https://<backend>/api/v1/health`: harus `{"status":"ok"...}`.

## 4. Vercel: website
1. vercel.com → **Add New Project** → pilih repo yang sama.
2. **Root Directory**: `apps/web`. Framework terdeteksi Vite.
3. **Environment Variables**: `VITE_API_BASE` = alamat backend Render (tanpa garis miring di akhir).
4. **Deploy**. Salin alamatnya (`https://xxxx.vercel.app`).
5. Kembali ke Render → backend → `ALLOWED_ORIGINS` = alamat Vercel itu → Save. Tanpa ini browser menolak panggilan (CORS).

## 5. Cek hasil
- Buka alamat Vercel: katalog muncul dengan gambar. Percobaan pertama bisa 30-60 detik karena server gratis tidur lalu bangun.
- Masuk sebagai `pemilik` dengan `OWNER_PASSWORD`. Ubah stok, lalu buka Dasbor.
- Tanya chatbot satu pertanyaan.
- Buka `https://<backend>/api/v1/docs` (Swagger UI) untuk lampiran API contract.

## Hal yang perlu Anda tahu
- **Data SQLite hilang** saat Render gratis deploy ulang atau tidur lama (disk sementara). Akun staf, foto, dan perubahan stok kembali ke awal. Untuk demo cukup; untuk dipakai sungguhan pindah ke database terkelola atau paket berdisk. Tulis ini jujur di laporan.
- Server gratis tidur setelah tidak dipakai. Layanan uji (mis. UptimeRobot) bisa memanggil `/api/v1/health` tiap 10 menit bila perlu, tetapi itu memakai jam gratis.
- Telegram (opsional): buat bot lewat @BotFather, isi `TELEGRAM_BOT_TOKEN` di backend. Belum diuji dengan token asli.
- Alternatif Netlify: Base directory `apps/web`, build `npm run build`, publish `dist`, dan `public/_redirects` sudah ada.
