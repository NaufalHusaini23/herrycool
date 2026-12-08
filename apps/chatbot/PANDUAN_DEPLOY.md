# Panduan Deploy API Chatbot ke Render (gratis)

Tujuan: API chatbot tetap hidup walau laptop Anda mati, dan bisa dipanggil oleh back-end tim Full-Stack.

> Aturan layanan gratis sering berubah. Selama mengikuti panduan ini, cocokkan dengan tampilan dan keterangan di situs Render.

## Gambaran singkat
Kode di GitHub -> Render mengambil kode itu -> menjalankannya di server mereka -> Anda dapat alamat seperti `https://nama-anda.onrender.com`.

## Sebelum mulai (cek dulu)
- [ ] Chatbot sudah terbukti jalan di laptop dengan Gemini asli (`python -m uvicorn api:app --reload`, lalu coba di `/demo`).
- [ ] API key Gemini yang lama (yang sempat terkirim di chat) sudah dihapus di Google AI Studio dan diganti baru.
- [ ] Punya akun GitHub.

## Langkah 1: Simpan kode ke GitHub (repo PRIVATE)
1. Di github.com klik **New repository**. Beri nama (misalnya `herrycool-chatbot`), pilih **Private**, lalu buat.
2. Di terminal VS Code (folder `chatbot`), jalankan satu per satu:
```
git init
git add .
git status
```
3. **Periksa daftar dari `git status`. File `.env` TIDAK boleh ada di sana.** Kalau ada, hentikan dulu dan jangan lanjut (cek file `.gitignore`).
4. Lanjutkan (ganti USERNAME dan NAMA-REPO):
```
git commit -m "Chatbot Herry Cool"
git branch -M main
git remote add origin https://github.com/USERNAME/NAMA-REPO.git
git push -u origin main
```
Kalau diminta login, ikuti petunjuknya. Setelah itu buka halaman repo di browser dan pastikan `.env` tidak terlihat.

> Koordinasikan dengan tim: apakah chatbot ini satu repo dengan bagian lain atau repo sendiri? Playbook meminta repo GitHub untuk pengumpulan akhir.

## Langkah 2: Buat kunci rahasia
Kunci ini yang membuat hanya back-end tim Anda yang boleh memakai API. Jalankan:
```
python -c "import secrets; print(secrets.token_urlsafe(32))"
```
Salin hasilnya (teks acak panjang) dan simpan di tempat aman. **Jangan masukkan ke GitHub atau grup chat umum.**

## Langkah 3: Buat layanan di Render
1. Buka render.com dan daftar dengan akun GitHub. Menurut dokumentasi, tidak perlu kartu kredit untuk paket gratis.
2. Klik **New +**, lalu **Web Service**, lalu pilih repo Anda (izinkan Render mengakses repo private).
3. Isi pengaturannya:

| Kolom | Isi |
|---|---|
| Name | `herrycool-chatbot` (menjadi bagian alamat) |
| Region | Pilih yang terdekat dengan Indonesia, kalau tersedia (misalnya Singapore) |
| Runtime | Python 3 |
| Build Command | `pip install -r requirements.txt` |
| Start Command | `uvicorn api:app --host 0.0.0.0 --port $PORT` |
| Instance Type | Free |

4. Di bagian **Environment Variables**, tambahkan (satu baris per variabel):

| Key | Value |
|---|---|
| `GEMINI_API_KEY` | API key Gemini Anda yang baru |
| `GEMINI_MODEL` | `gemini-3.5-flash-lite` |
| `GEMINI_FALLBACK_MODEL` | `gemini-3.1-flash-lite` |
| `GEMINI_TIMEOUT_DETIK` | `30` |
| `GEMINI_THINKING` | `low` |
| `API_TOKEN` | Kunci rahasia dari Langkah 2 |
| `ENABLE_DEMO` | `0` |
| `RATE_LIMIT_PER_MINUTE` | `60` (lihat catatan di bawah) |
| `PYTHON_VERSION` | `3.12.3` |

5. Klik **Create Web Service**. Tunggu beberapa menit sampai statusnya **Live**. Kalau gagal, lihat tab **Logs**.

## Langkah 4: Uji
1. Buka `https://NAMA-ANDA.onrender.com/health`. Harus muncul `{"status":"ok","mode":"live",...}`.
2. Buka `https://NAMA-ANDA.onrender.com/docs`. Klik tombol **Authorize**, isi kunci rahasia Anda, lalu coba `POST /chat` dengan pesan contoh. Jawaban dari Gemini harus muncul.
3. Coba `POST /chat` tanpa Authorize. Harus ditolak dengan 401. Itu tandanya pengaman bekerja.

## Langkah 5: Serahkan ke tim Full-Stack
Kirim:
- Alamat API (`https://NAMA-ANDA.onrender.com`)
- Kunci rahasia (lewat pesan pribadi, bukan grup)
- File `KONTRAK_API.md`

Back-end mereka memanggil `POST /chat` dengan header `X-API-Key: <kunci>`.

## Hal yang perlu diketahui

**Server tidur saat sepi.** Layanan gratis Render dimatikan sementara setelah sekitar 15 menit tanpa permintaan, dan permintaan berikutnya butuh sekitar 1 menit untuk membangunkannya. Akibatnya:
- Pesan pertama setelah lama sepi akan sangat lambat. Beri tahu tim Full-Stack agar batas tunggu mereka cukup panjang (90 detik) di panggilan pertama.
- **Di hari demo, buka `/health` beberapa menit sebelumnya** agar server sudah bangun.
- Ada yang memakai layanan ping gratis (misalnya UptimeRobot atau cron-job.org) untuk memanggil `/health` secara berkala. Itu cara tidak resmi dan tidak dijamin, dan ikut memakai jam gratis bulanan. Pakai hanya kalau perlu.

**Pembatas laju.** Karena yang memanggil adalah back-end, semua pelanggan terlihat dari satu alamat. Angka `RATE_LIMIT_PER_MINUTE` berarti total pesan per menit untuk seluruh pengunjung. Sesuaikan dengan perkiraan lalu lintas saat demo, ingat kuota gratis Gemini juga terbatas, dan pembatasan per pengguna sebaiknya dilakukan di sisi back-end mereka.

**Memperbarui kode.** Setiap kali Anda `git push` ke GitHub, Render biasanya otomatis memasang versi barunya (periksa pengaturan Auto-Deploy di dashboard).

**Variabel environment.** Mengubah nilainya (misalnya mengganti model) cukup lewat tab **Environment** di dashboard Render, tanpa mengubah kode.

## Kalau ada masalah

| Gejala | Kemungkinan penyebab dan solusi |
|---|---|
| Build gagal | Buka **Logs**. Kalau soal versi Python, ubah `PYTHON_VERSION` sesuai yang disarankan pesan error |
| Log menulis "API key belum diisi" | `GEMINI_API_KEY` belum diisi atau salah ketik di Environment |
| Chat selalu 401 | Header `X-API-Key` tidak dikirim atau nilainya berbeda dengan `API_TOKEN` |
| Chat 429 | Batas `RATE_LIMIT_PER_MINUTE` tercapai, naikkan nilainya |
| Jawaban selalu "layanan tidak tersedia" | Lihat Logs. Kemungkinan model sibuk atau kuota Gemini habis |
| Permintaan pertama lama sekali | Normal, server baru bangun dari tidur |
| `/demo` tidak ditemukan | Normal saat `ENABLE_DEMO=0`. Halaman demo hanya untuk lokal |
