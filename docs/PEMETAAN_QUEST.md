# Pemetaan quest ke bukti

Status ditulis apa adanya. **Selesai** = ada di repo dan sudah diuji. **Perlu tindakan tim** = bergantung pada hal yang hanya bisa dilakukan manusia (mis. wawancara, deploy, izin). **Tidak dikerjakan** = sengaja, dengan alasan.

## Full-Stack (Main Quest)
| Syarat | Status | Bukti |
|---|---|---|
| Masalah nyata dan solusi digital | Selesai | `README.md`, `apps/web/src/pages/Panduan.jsx` |
| Minimal 2 fitur | Selesai | Katalog+stok, pengganti produk, cek nama, chat, dasbor, kelola stok, impor CSV, Telegram |
| Umpan balik pengguna | **Perlu tindakan tim** | Lembar `docs/UJI_PENGGUNA.md` siap diisi. Belum ada data nyata |
| Mudah dipakai UMKM | Selesai (hasil uji pengguna menunggu) | `docs/DESAIN.md` |
| Bisa dibuka lewat browser/ponsel tanpa pasang aplikasi | Selesai setelah deploy | `docs/DEPLOY.md` |

## Full-Stack (Side Quest)
| Syarat | Status | Bukti |
|---|---|---|
| Frontend dan backend terpisah | Selesai | `apps/web`, `apps/backend` |
| React + Vite | Selesai | `apps/web` |
| Tailwind + komponen UI modern | Selesai | Tailwind 4, Radix UI (Dialog, Tabs) di `components/ui.jsx`, `pages/Dasbor.jsx` |
| Axios | Selesai | `apps/web/src/api.js` |
| Penyimpanan data persisten | Selesai (dengan catatan) | SQLite. **Di Render gratis disk sementara** |
| REST Express `/api/v1/resource` | Selesai | `apps/backend/src/app.js`, `docs/openapi.yaml` |
| Simpan riwayat inferensi AI | Selesai | tabel `inference_log`, menu Pengecekan (chat web dan Telegram ikut tercatat) |
| Backend sebagai penghubung, kunci tersembunyi | Selesai | Hanya backend memegang `API_TOKEN`/`SYNC_TOKEN`; browser tanpa kunci |
| Tampilkan hasil Data Science di web | Selesai | Halaman Dasbor tab Analisis data (dari `analisis_ds.json`) |
| Validasi Joi | Selesai | `apps/backend/src/validasi.js` |
| Penanganan kegagalan | Selesai | Pesan galat, Memuat/Gagal, pengulangan, uji kegagalan FastAPI di `test/api.test.js` |
| Mockup | Selesai (deskripsi + halaman nyata) | `docs/DESAIN.md`. Belum ada berkas Figma |
| Responsif dengan alasan desain | Selesai | `docs/DESAIN.md`, tangkapan 1280 px dan 390 px |
| Git/GitHub | **Perlu tindakan tim** | `docs/GIT.md`. Riwayat commit multi-anggota harus dibuat tim |
| API contract | Selesai | `docs/openapi.yaml` (Swagger di `/api/v1/docs`), `apps/chatbot/KONTRAK_API.md` |
| Deploy gratis | **Perlu tindakan tim** | Konfigurasi `render.yaml`, `apps/web/vercel.json`, `docs/DEPLOY.md` siap. Belum di-deploy |

## Gen AI (Main dan Side)
| Syarat | Status | Bukti |
|---|---|---|
| README: problem statement, preprocessing, sumber | Selesai | `apps/chatbot/README.md`, `SUMBER_DATA.md` |
| Minimal 2 model dibandingkan, FastAPI | Selesai | Notebook 01-02, `hasil_model1.md`, `api.py` |
| Class imbalance, tuning, metrik uji, model tambahan | Selesai | Notebook 01-03 |
| RAG | Selesai (indeks dibangun oleh tim) | `rag.py`, notebook 05. Notebook 05 belum dijalankan; folder `rag/` dibuat tim |
| Intent minimal 4 | Selesai | Notebook 04 |
| Prompt terstruktur, tolak di luar konteks, minimal 10 uji | Selesai | `uji_chatbot.py` |
| Penanganan galat, API contract | Selesai | `api.py`, `KONTRAK_API.md` |
| Telegram | Selesai (belum diuji dengan token asli) | `apps/backend/src/telegram.js`, diuji dengan server palsu |
| Swagger/OpenAPI | Selesai | `/docs` (FastAPI) dan `/api/v1/docs` (backend) |
| Diuji dengan Gemini asli setelah perubahan terbaru | **Perlu tindakan tim** | Dijalankan dengan MOCK_MODE saja |

## Data Science (Main Quest)
| Syarat | Status | Bukti |
|---|---|---|
| Pertanyaan bisnis | Selesai | 5 pertanyaan di `apps/data-science/notebooks/02_analisis_bisnis.ipynb` |
| Data wrangling: gathering, assessing, cleaning | Selesai | Notebook 01 dan `hasil/log_pembersihan.csv` |
| Analisis dan visualisasi | Selesai | Notebook 02, `hasil/q*.png` |
| Temuan dan rekomendasi | Selesai | `hasil/analisis_ds.json`, Dasbor |
| Hasil bisa dibagikan | Selesai | Notebook berisi keluaran, JSON, PNG, tampil di web |
| Ketepatan data | Selesai | Notebook 03: 11 pemeriksaan lulus |

## Data Science (Side Quest)
| Syarat | Status | Bukti |
|---|---|---|
| Dasbor interaktif: indikator, saringan, unggah file | Selesai | Halaman Dasbor: 4 saringan, angka, grafik, unggah CSV stok terintegrasi di web |
| Data provision, kamus data | Selesai | `apps/data-science/kamus_data.md` |
| Feature engineering | Sebagian | Fitur turunan (harga per satuan, nilai persediaan, penanda asumsi). Tidak untuk model |
| Pembagian data latih/uji | Selesai untuk model chatbot | `apps/chatbot` (dikelompokkan per produk asal dan merek) |
| Model prediksi (permintaan/stok) | **Tidak dikerjakan** | Tidak ada riwayat penjualan. Hanya satu gambaran stok |
| Analisis sentimen | **Tidak dikerjakan** | Tidak ada ulasan pelanggan |

## Yang harus dilakukan tim sebelum 20 Des
1. Hapus kunci Gemini lama, buat baru, simpan hanya di `.env`/dashboard host.
2. Unggah ke GitHub dengan beberapa anggota (`docs/GIT.md`), termasuk `apps/chatbot/model/`.
3. Deploy (`docs/DEPLOY.md`), lalu uji chatbot dengan Gemini asli dan jalankan `python uji_chatbot.py <alamat>`.
4. Isi `docs/UJI_PENGGUNA.md` dengan hasil nyata, dan ringkas perubahan yang dibuat.
5. Izin tertulis pemilik toko untuk data dan foto. Tautan Drive (README 11.3) dan catatan penggunaan AI (README 17).
6. Konfirmasi ke pemilik: isi can/tabung/kaleng, dan apakah Freon R32 Ecer 1 dan 2 barang berbeda.

## Kesesuaian dengan Project Plan A26-CS081
**Fitur inti plan (semua ada):** katalog dan pencarian; rincian produk (spesifikasi, harga, stok); perbandingan dengan merek sejenis beserta sumber; pengganti saat stok habis (atau "belum ada pengganti"); penjelasan AI generatif dengan cadangan bila AI gagal; **tambah produk dengan atribut terisi otomatis** oleh model pengenal jenis produk (tombol "Isi otomatis dari nama" di Produk dan harga; pemilik memeriksa dan mengoreksi sebelum menyimpan).

**Cara kerja isi otomatis:** jenis ditebak model pengenal (`POST /recognize`). Kategori, merek, kemasan, dan satuan harga dicocokkan dengan produk toko yang sudah ada agar penulisannya konsisten. Bila model menilai nama di luar cakupan atau kurang yakin (< 50%), form memberi peringatan dan tidak memaksa isian.

## Pengembangan tambahan di luar Project Plan
Bagian ini tidak ada di plan. Dikerjakan atas permintaan anggota tim sebagai nilai tambah untuk quest Side. Cakupan yang **dikecualikan plan tetap tidak dikerjakan**: integrasi WhatsApp/marketplace/POS, input keluhan dan diagnosis, cek keaslian barang, rekomendasi produk di luar toko, transaksi online.

| Tambahan | Alasan | Catatan |
|---|---|---|
| Akun pemilik dan staf, tambah/kurangi/atur stok, riwayat stok | Stok di website bisa selalu diperbarui tanpa menyentuh POS. Tidak ada "hapus data di POS" | Stok di website terpisah dari POS; perubahan di kasir belum otomatis masuk |
| Impor/ekspor stok lewat CSV | Memperbarui banyak stok sekaligus | Pratinjau, semua-atau-tidak-sama-sekali |
| Dasbor interaktif dan analisis DS di web | Quest Side Data Science dan Full-Stack | Analisis memakai data asli saja |
| Foto produk (unggah pemilik) dan ilustrasi | Pelanggan mengenali barang dari gambar | Ilustrasi bukan foto barang |
| Bot Telegram (opsional) | Quest Side Gen AI (Telegram atau WhatsApp). Ini bukan integrasi WhatsApp yang dikecualikan plan | Belum diuji dengan token asli |
| Swagger/OpenAPI, riwayat inferensi, audit log | Quest Side Full-Stack dan Gen AI | |

**Saran kalimat untuk README/Project Brief:** "Selain fitur inti pada Project Plan, tim menambahkan pengelolaan stok oleh pemilik/staf, dasbor, dan bot Telegram sebagai pengembangan tambahan. Fitur-fitur ini tidak mengubah cakupan inti dan tidak mencakup hal yang dikecualikan pada Project Plan."

## Hal yang berbeda dari Project Plan dan perlu dikonfirmasi
- Plan menyebut 44 produk dan 13 kategori. Data yang dipakai aplikasi dan notebook saat ini 22 produk dan 4 kategori. Tanyakan ke tim DS apakah ada data lengkap; bila ada, jalankan ulang notebook `apps/data-science` dan impor produknya.
- Data pembanding Model 2 sebagian sintetis (diberi label). Plan meminta data datasheet resmi dengan sumber dan tanggal akses; pastikan tim DS melengkapinya.
