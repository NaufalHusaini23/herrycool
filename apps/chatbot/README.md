# Chatbot Product Knowledge Herry Cool

Bagian **AI generatif** dari capstone Asah 2026 (tim A26-CS081, learning path Gen AI): chatbot dan penjelasan produk untuk toko suku cadang AC **Herry Cool**, memakai Gemini API dan data dari tim Data Science.

> **Status:** MVP. Jawaban chatbot dengan Gemini asli perlu diuji dan dinilai pemilik toko sebelum dianggap final (lihat bagian *Pengujian* dan *Validasi oleh pemilik toko*).

## 1. Masalah, pengguna, dan cara masalah ditangani sebelum ada solusi

**UMKM:** Herry Cool, toko spesialis suku cadang AC (freon, kabel NYM, pipa AC tembaga). Penjualan lewat toko, WhatsApp, dan marketplace.

**Masalah (hasil interview, use case terkunci):** calon pembeli sering menanyakan kelebihan produk, perbandingan antar produk, atau produk yang cocok untuk kebutuhan AC mereka. Pemilik harus menjelaskannya **secara manual dan berulang** di toko, saat pengantaran barang (COD), dan lewat WhatsApp, sehingga waktu kerja terbuang dan respons ke calon pembeli lain melambat. Sebagian calon pembeli juga tetap ragu karena menganggap penjual pasti memuji dagangannya sendiri, yang berisiko membuat transaksi batal.

**Pengguna sasaran:** pemilik toko (agar tidak mengulang penjelasan yang sama) dan calon pembeli, yaitu teknisi AC serta konsumen umum.

**Cara masalah ditangani sebelum ada solusi:** penjelasan produk diberikan lisan oleh pemilik di toko dan saat pengantaran, atau lewat pesan WhatsApp, tanpa sumber yang bisa diperiksa pembeli.

**Yang dilakukan solusi ini:** menjelaskan produk berdasarkan **data kasir toko dan fakta bersumber yang bisa diperiksa pembeli**, bukan klaim penjual. Prinsipnya: jujur, netral, dan menyebut sumber.

Di luar cakupan (sesuai Project Plan): integrasi WhatsApp dan marketplace, diagnosis kerusakan AC, pengecekan keaslian barang otomatis, dan pengelolaan data POS.

## 2. Posisi chatbot dalam sistem

```
Website (tim Full-Stack) --> back-end --> API chatbot (FastAPI) --> Gemini (Google)
                                              |
                                              +-- data toko (products.json) dan fakta bersumber (facts.json)
```

Ini memenuhi butir **fitur generatif yang memakai API proprietary** pada Main Quest Gen AI. **Model AI utama yang dibangun sendiri** (pengenal produk dan pembanding) dikerjakan anggota tim lain, dan dilayani lewat FastAPI yang sama atau terpisah. Chatbot ini tidak menggantikan model tersebut.

| Butir Main Quest Gen AI | Status di repo ini |
|---|---|
| Fitur tambahan generatif dengan API proprietary | Ada (chat dan penjelasan produk, Gemini) |
| Serving lewat FastAPI yang bisa diakses online | Ada untuk chatbot (Render). Model utama: lihat bagian 11 |
| Model AI dibangun sendiri, preprocessing, perbandingan minimal 2 model | **Bukan bagian repo ini**, lihat bagian 11 |
| Sumber data dan library dicantumkan | Ada: `SUMBER_DATA.md` dan bagian 10 |

## 3. Fitur

1. **Chat bebas** (`POST /chat`): pelanggan langsung bertanya, bot mencari sendiri produk yang dimaksud, menjawab dari data, dan menyebut sumber `[1]`. Ada sambutan otomatis, riwayat percakapan, dan penolakan sopan untuk pertanyaan di luar topik.
2. **Penjelasan per produk** (`POST /explain`): untuk halaman produk. Berisi penjelasan singkat dari Gemini, **tabel fakta bersumber**, dan **produk pengganti saat stok habis**. Tabel dan pengganti dibuat dari data tanpa AI, jadi tetap tampil walau Gemini gagal (penjelasan diganti teks sederhana dari data kasir).
3. **Widget chat siap pasang** (`chatbot-widget.js`): ikon pesan dan jendela chat, satu baris untuk dipasang, tampilan terisolasi dari CSS website.
4. **Halaman contoh** untuk melihat hasilnya tanpa membuat tampilan sendiri: `/demo` (widget) dan `/demo-produk` (penjelasan produk).

**Aturan kejujuran** (ditulis di `SYSTEM_INSTRUCTION` dan `INSTRUKSI_PENJELASAN` dalam `chatbot.py`):
- Menjawab hanya dari katalog toko dan fakta bersumber. Informasi yang tidak ada dijawab "belum tersedia di data kami".
- Harga dan stok selalu bersatuan (per kg, per can, per meter).
- Ukuran isi can, kaleng, dan tabung **tidak** disebut (asumsi tim DS, bukan data pemilik).
- Tidak menilai "mana yang lebih bagus" antar merek, karena data tidak memuat penilaian kualitas.
- Tidak memberi petunjuk penanganan atau pengisian freon, dan tidak mendiagnosis kerusakan AC: disarankan ke teknisi.
- Tidak menyarankan jenis freon untuk AC pembeli tanpa tahu refrigeran yang dipakai AC-nya.
- Setiap fakta ditandai nomor sumber. Kode sumber karangan model dibuang oleh program.

## 4. Struktur berkas

| Berkas | Fungsi |
|---|---|
| `chatbot.py` | Inti: membaca data, mencari produk yang dimaksud, menyusun pesan, memanggil Gemini (coba ulang, model cadangan, streaming), memproses sumber. Bisa dijalankan sebagai chat di terminal |
| `api.py` | API FastAPI: `/chat`, `/explain`, `/products`, `/greeting`, `/health`, `/recognize`, `/compare`, `/predict-intent`, dengan kunci rahasia, pembatas laju, dan CORS |
| `chatbot-widget.js` | Widget chat untuk website |
| `demo.html`, `demo-produk.html` | Halaman contoh (hanya untuk pengembangan) |
| `products.json` | 22 produk toko dari POS (harga, stok, pengganti) |
| `facts.json` | 124 fakta bersumber |
| `notebooks/00_siapkan_data.ipynb` | Mengubah paket data tim DS menjadi `products.json`, `facts.json`, dan `SUMBER_DATA.md` |
| `SUMBER_DATA.md` | Daftar sumber data (dibuat otomatis) |
| `uji_chatbot.py` | Menguji chatbot ke API sungguhan dan menyimpan hasilnya |
| `cek_model.py` | Alat diagnosis: model Gemini mana yang tersedia dan tercepat |
| `KONTRAK_API.md` | Kontrak API untuk tim Full-Stack |
| `PANDUAN_DEPLOY.md` | Cara deploy ke Render |
| `PANDUAN_VALIDASI_PEMILIK.md` | Panduan sesi validasi dengan pemilik toko |
| `modul_model.py` | Preprocessing bersama yang dipakai notebook dan API |
| `notebooks/01_model1_pengenal_produk.ipynb`, `02_tuning_model1.ipynb`, `03_model2_pembanding_produk.ipynb` | Pelatihan dan evaluasi Model 1 dan 2, penyetelan hyperparameter |
| `data_intent.py`, `notebooks/04_model_intent.ipynb` | Data buatan tim dan pelatihan model intent |
| `rag.py`, `notebooks/05_evaluasi_rag.ipynb`, folder `rag/` | RAG: pembangun indeks FAISS, pencarian, evaluasi (folder `rag/` dibuat oleh `python rag.py bangun`) |
| `model/` | Model tersimpan (`.joblib`) dan katalog pembanding |
| `hasil_model1.*`, `hasil_model2.*`, `hasil_intent.*`, `tuning_model1.*` | Hasil evaluasi model |
| `PENJELASAN_MODEL.md` | Penjelasan model untuk mentor |
| `.env.example` | Contoh pengaturan (tanpa rahasia) |

## 5. Data

Data berasal dari paket **dataset_herrycool** buatan tim Data Science. Rincian sumber ada di [`SUMBER_DATA.md`](SUMBER_DATA.md). Ringkasnya:
- **Data toko:** 22 produk dari POS Herry Cool, dengan harga, stok, dan aturan produk pengganti.
- **Fakta bersumber:** 124 baris dari 33 sumber (tingkat A sumber resmi: 112 baris, tingkat B sumber sekunder: 12 baris).
- **Tidak dipakai sebagai fakta:** semua data sintetis (kolom rincian katalog toko dan baris merek pembanding), ukuran isi kemasan yang berupa asumsi, dan baris dari listing marketplace. Ini mengikuti aturan tim Data Science.
- Stok adalah potret saat data diambil, dan akan berubah.

Memperbarui data:
```
pip install pandas
Buka `notebooks/00_siapkan_data.ipynb`, isi lokasi dataset di sel pertama, lalu Run All
```
(pandas hanya dipakai skrip ini di laptop, bukan di server.)

## 6. Setup environment (Windows)

1. Pasang **Python 3.12** (centang "Add to PATH") dan VS Code.
2. Buka folder proyek di terminal, lalu:
```
pip install -r requirements.txt
```
3. Buat API key Gemini di Google AI Studio. Salin `.env.example` menjadi `.env`, lalu isi `GEMINI_API_KEY`. **Jangan** mengunggah `.env` ke GitHub (sudah ada di `.gitignore`).
4. Jalankan `python cek_model.py` untuk melihat model Gemini yang tersedia dan tercepat di akun Anda, lalu sesuaikan `GEMINI_MODEL` di `.env`. Nama dan kecepatan model berubah-ubah.

## 7. Cara menjalankan

**Chat di terminal:**
```
python chatbot.py            # memakai Gemini
python chatbot.py --dry-run  # hanya menampilkan pesan yang akan dikirim, tanpa Gemini
```

**Sebagai API:**
```
python -m uvicorn api:app --reload
```
Lalu buka `http://127.0.0.1:8000/demo` (widget chat), `/demo-produk` (penjelasan produk), dan `/docs` (dokumentasi API yang bisa dicoba).

**Mode contoh** (tanpa API key dan tanpa memakai kuota, jawaban palsu) untuk menguji tampilan:
- Windows (CMD): `set MOCK_MODE=1 && python -m uvicorn api:app --reload`
- Mac/Linux: `MOCK_MODE=1 python -m uvicorn api:app --reload`

**Memasang widget di website lain:**
```html
<script src="chatbot-widget.js" data-api-base="https://herrycool-chatbot.onrender.com" defer></script>
```
Untuk hasil akhir, widget memanggil back-end website, bukan API langsung (lihat `KONTRAK_API.md`).

## 8. Pengaturan (`.env`)

| Variabel | Fungsi | Bawaan |
|---|---|---|
| `GEMINI_API_KEY` | Kunci Gemini API (rahasia) | wajib |
| `GEMINI_MODEL` | Model utama | `gemini-3.5-flash-lite` |
| `GEMINI_FALLBACK_MODEL` | Model cadangan kalau yang utama gagal | `gemini-3.1-flash-lite` |
| `GEMINI_TIMEOUT_DETIK` | Batas tunggu per panggilan | `30` |
| `GEMINI_THINKING` | Waktu berpikir model (`minimal`, `low`, `medium`, `high`, `off`) | `low` |
| `MOCK_MODE` | `1` = jawaban palsu tanpa Gemini | `0` |
| `API_TOKEN` | Kunci rahasia untuk `/chat`, `/explain`, `/products` (header `X-API-Key`) | kosong |
| `ENABLE_DEMO` | `0` = matikan halaman `/demo` dan `/demo-produk` | `1` |
| `RATE_LIMIT_PER_MINUTE` | Batas pesan per alamat IP per menit (`0` = mati) | `20` |
| `ALLOWED_ORIGINS` | Alamat website yang boleh memanggil dari browser | `*` |
| `EXPLAIN_CACHE_SECONDS` | Lama cache penjelasan produk (menghemat kuota Gemini), `0` = mati | `3600` |

## 9. API

Ringkasan di sini, rincian dan contoh di [`KONTRAK_API.md`](KONTRAK_API.md), dan dokumentasi interaktif di `/docs`.

| Endpoint | Fungsi |
|---|---|
| `POST /chat` | Pesan pelanggan, jawaban bot, produk terkait, dan sumber |
| `POST /explain` | Penjelasan satu produk, tabel fakta, pengganti, dan sumber |
| `GET /products` | Daftar produk toko dengan satuan harga dan stok |
| `GET /greeting` | Teks sambutan |
| `GET /health` | Cek layanan hidup |

**Penanganan error:** isi permintaan tidak valid (422), kunci salah (401), terlalu banyak pesan (429), produk tidak ada (404), dan gangguan layanan AI (`status: unavailable` dengan pesan jelas). Di dalam program: coba ulang otomatis, pindah ke model cadangan, batas waktu, dan istirahat sementara untuk model yang gagal.

## 10. Library yang dipakai

| Library | Fungsi |
|---|---|
| `google-genai` | Memanggil Gemini API |
| `fastapi` | Kerangka API |
| `uvicorn` | Menjalankan server API |
| `python-dotenv` | Membaca file `.env` |
| `pandas` (hanya di laptop) | Dipakai notebook `00_siapkan_data` untuk membaca data tim DS |

Model: Gemini (Google), diakses lewat API. Chatbot ini **tidak** memakai model buatan sendiri. Detail sumber data ada di `SUMBER_DATA.md`.

## 11. Model AI buatan sendiri

Dua model dibangun dan dilatih sendiri dengan scikit-learn (tanpa model siap pakai, tanpa AutoML, tanpa API LLM). Gemini hanya dipakai untuk fitur generatif chatbot, bukan untuk dua model ini. Penjelasan lengkap untuk mentor: `PENJELASAN_MODEL.md`. Notebook yang dapat diulang: `notebooks/01_model1_pengenal_produk.ipynb`, `notebooks/03_model2_pembanding_produk.ipynb` (fungsi bersama di `modul_model.py`). Data: paket Tim Data Science (`model_1_pengenal_produk/`, `model_2_pembanding/`, `pendukung/`).

### 11.1 Model 1: pengenal jenis produk dari teks nama
- **Tugas**: teks nama produk dari kasir (mis. "Jual Freon R 32 (Chemours)") → 1 dari 8 kelas (7 jenis produk + "Di luar cakupan").
- **Data**: 742 latih, 474 uji; hanya 42 teks asli POS (26 latih, 16 uji), sisanya sintetis hasil variasi penulisan.
- **Preprocessing**: huruf kecil, penyeragaman kode freon (HFC-134a, "R 134a" → r134a), buang kata promosi (jual, murah, ready, dst.), rapikan tanda baca.
- **Fitur**: TF-IDF n-gram karakter (2–5) agar tahan salah ketik.
- **Model A**: TF-IDF + Regresi Logistik. **Model B**: TF-IDF + MLP (1 lapis 128 unit).
- **Validasi**: holdout uji, dan validasi silang 5 lipat dikelompokkan per `id_produk_asal` (varian dari produk yang sama tidak bocor ke data uji).

Akurasi / F1 macro (angka desimal pakai koma):

| Evaluasi | n | Baseline DS (acc / F1) | Model A LogReg (acc / F1) | Model B MLP (acc / F1) |
|---|---|---|---|---|
| seluruh_uji | 474 | 0,956 / 0,956 | 0,998 / 0,999 | 0,987 / 0,987 |
| teks_asli_pos | 16 | 0,875 / 0,865 | 1,000 / 1,000 | 1,000 / 1,000 |
| teks_sintetis | 458 | 0,959 / 0,959 | 0,998 / 0,999 | 0,987 / 0,986 |
| uji_ketat | 374 | 0,957 / 0,958 | 0,997 / 0,998 | 0,987 / 0,987 |
| cv_asli_dengan_sintetis | 42 | 0,929 / 0,920 | 1,000 / 1,000 | 1,000 / 1,000 |
| cv_asli_tanpa_sintetis | 42 | 0,857 / 0,759 | 0,881 / 0,747 | 0,905 / 0,784 |

**Pemilihan**: skor holdout kedua model sudah mendekati sempurna dan selisihnya kecil, sehingga tidak cukup membedakan. Model dipilih dari ukuran yang paling jujur, yaitu validasi silang pada teks asli POS **tanpa data sintetis di data latih**. Pada ukuran itu **Model B (MLP) lebih baik** (akurasi 0,905 vs 0,881; F1 0,784 vs 0,747), jadi Model B yang dilayani, dilatih ulang pada seluruh data. Keduanya melampaui baseline DS (0,857 / 0,759 untuk uji yang sama). Catatan: hanya 42 teks asli, sehingga selisih satu-dua teks bisa mengubah angka; skor teks sintetis hampir sempurna karena sintetis dibuat dari pola yang sama dan **tidak boleh dibaca sebagai kinerja di dunia nyata**.

### 11.2 Model 2: pembanding produk (cara "teks saja")
- **Tugas**: dari teks nama produk toko, urutkan produk pembanding dari yang paling relevan (relevansi 2 = jenis, kemasan, varian sama; 1 = jenis sama; 0 = beda jenis).
- **Mengapa "teks saja"**: cara "atribut" memakai kolom yang sama dengan aturan pelabelan sehingga hampir sempurna dan tidak bermakna; model ini hanya melihat teks.
- **Data**: 4.416 / 1.416 / 1.416 pasangan latih / validasi / uji (22 item toko, 1.040 pembanding **sintetis**). Evaluasi memberi peringkat pada **seluruh 202 pembanding** split uji untuk tiap teks toko (564 teks uji, 19 di antaranya teks asli POS).
- **Model A**: kemiripan kosinus TF-IDF karakter langsung (tanpa belajar). **Model B**: pengklasifikasi pasangan (Regresi Logistik) pada irisan token TF-IDF kata + kemiripan karakter/kata; skor = P(1) + 2·P(2).
- **Metrik**: NDCG@5 dan Precision@5 (porsi pembanding relevansi-2 di 5 teratas, dibatasi jumlah yang ada). Validasi silang 5 lipat per `merek_pembanding`.

| Evaluasi | n | Model A kemiripan TF-IDF (NDCG@5 / P@5) | Model B terlatih (NDCG@5 / P@5) |
|---|---|---|---|
| validasi: semua | 553 | 0,786 / 0,728 | 0,792 / 0,720 |
| validasi: teks_asli_pos | 15 | 0,747 / 0,700 | 0,745 / 0,687 |
| validasi: teks_sintetis | 538 | 0,787 / 0,728 | 0,794 / 0,721 |
| uji: semua | 564 | 0,767 / 0,730 | 0,789 / 0,762 |
| uji: teks_asli_pos | 19 | 0,826 / 0,816 | 0,806 / 0,821 |
| uji: teks_sintetis | 545 | 0,765 / 0,727 | 0,788 / 0,760 |
| CV per merek (5 fold) | - | 0,821 / 0,778 | 0,835 / 0,802 |

**Pemilihan**: **Model B** dipilih karena unggul pada seluruh uji (NDCG@5 0,789 vs 0,767; P@5 0,762 vs 0,730) dan validasi silang per merek (0,835 vs 0,821). Pada 19 teks asli POS keduanya setara (0,806 vs 0,826, selisih di bawah satu teks), jadi teks asli tidak dipakai untuk memilih. Kelemahan jujur: keunggulan B atas A kecil; untuk kasus yang hanya butuh kemiripan nama, A sudah cukup baik.

### 11.4 Side Quest: keseimbangan kelas dan penyetelan hyperparameter (Model 1)
Notebook: `notebooks/02_tuning_model1.ipynb` (hasil lengkap `tuning_model1.json`). Penyetelan hanya memakai data latih (validasi silang 5 lipat per `id_produk_asal`, ukuran F1 macro); data uji disentuh sekali di akhir.

- **Keseimbangan kelas**: data latih tidak seimbang (Di luar cakupan 210, R134a dan R32 masing-masing 123, R22 dan NYM 82, R404a dan Pipa 41, R11 40; rasio terbesar:terkecil 5,25). Penanganan: Model A memakai `class_weight="balanced"`, Model B (MLP tidak punya `class_weight`) memakai oversampling kelas kecil hanya pada data latih.
- **Hyperparameter yang dicoba**: Model A (C 1/5/20/100, n-gram karakter (2,4)/(2,5)/(1,5), dengan/tanpa class weight); Model B (lapis 64/128/256, alpha 1e-4/1e-3/1e-2, dengan/tanpa oversampling).

| Konfigurasi | F1 macro CV (data latih) |
|---|---|
| Model A awal (C=20, class weight) | 0,577 |
| Model A terbaik tuning (C=100, n-gram (1,5), tanpa class weight) | 0,583 |
| Model A terbaik dengan class weight (C=5, n-gram (2,4)) | 0,582 |
| Model B awal (128 unit, alpha 1e-3, tanpa oversampling) | 0,539 |
| Model B terbaik tanpa oversampling (256 unit, alpha 1e-2) | 0,549 |
| Model B terbaik dengan oversampling (256 unit, alpha 1e-2) | 0,566 |

**Pengaruh**: oversampling menaikkan F1 Model B sekitar 0,016 dan penyetelan ukuran lapis dan alpha menambah sekitar 0,01; pada Model A, class weight dan tuning hampir tidak berpengaruh (selisih ≤ 0,006, di bawah ketelitian pengukuran). Pada data uji, kedua model dengan konfigurasi terbaik mencapai F1 1,000 (A) dan 0,995 (B), tetapi data uji sudah jenuh (didominasi data sintetis) sehingga tidak bisa membedakan konfigurasi. **Catatan jujur**: validasi silang pada data latih saja jauh lebih rendah (0,55–0,58) daripada skor uji, karena tiap lipatan menahan seluruh produk sehingga model harus mengenali produk yang belum pernah dilihat (beberapa kelas hanya punya sedikit produk). Itu gambaran yang lebih realistis tentang generalisasi ke produk baru. Model yang dilayani **tidak diganti**, karena selisih antar konfigurasi kecil dan pemilihan awal memakai ukuran lain (teks asli tanpa sintetis).

### 11.5 Side Quest: model klasifikasi intent (6 intent)
- **Intent**: `tanya_produk`, `tanya_teknis`, `pemesanan`, `keluhan`, `sapaan`, `di_luar_topik`. Dilayani lewat `POST /predict-intent` (`KONTRAK_API.md` bagian 8) dengan `suggested_action` untuk back-end (mis. keluhan diteruskan ke pemilik usaha).
- **Data**: **buatan tim** (`data_intent.py`), bukan data operasional Herry Cool dan bukan paket DS. Kalimat ditulis tangan bergaya chat; 138 kalimat dasar latih (diperbanyak dengan mengganti nama produk) dan 60 kalimat uji yang ditulis terpisah. Keterbatasan: kecil dan ditulis oleh orang yang sama, jadi skor hanya indikasi awal.
- **Model**: A = TF-IDF kata+karakter + Regresi Logistik; B = TF-IDF kata+karakter + Naive Bayes.

| Evaluasi | n | Model A (acc / F1) | Model B (acc / F1) |
|---|---|---|---|
| Uji tulis tangan terpisah | 60 | 0,917 / 0,918 | 0,900 / 0,901 |
| Validasi silang 5 lipat (kalimat dasar tak terlihat) | 138 | 0,594 / 0,595 | 0,536 / 0,535 |

Model A dipilih (lebih tinggi pada kedua ukuran). Angka validasi silang (sekitar 0,59) jauh lebih rendah daripada uji (0,92): uji ditulis dengan kosakata yang mirip kalimat latih, sedangkan validasi silang menahan kalimat dasar yang belum pernah dilihat. Pakai angka yang lebih rendah sebagai perkiraan konservatif, dan gunakan `low_confidence` di API. Salah tebak pada uji: 5 dari 60 (mis. "tolong tanggung jawab" dikira pemesanan). Model intent ini **terpisah** dari Model 1 (pengenal produk); model intent belum dipasang untuk mengarahkan `/chat` otomatis, hanya tersedia sebagai endpoint untuk back-end.

### 11.6 Side Quest: RAG (retrieval-augmented generation)
Berkas: `rag.py` (pembangun indeks dan pencarian), `notebooks/05_evaluasi_rag.ipynb` (evaluasi), hasil di `evaluasi_rag.md`.

| Komponen RAG | Yang dipakai |
|---|---|
| Model embedding | Gemini Embedding API (`gemini-embedding-001`, 768 dimensi; model pendukung siap pakai, diperbolehkan di Side Quest) |
| Vector database | FAISS (`IndexFlatIP`, kemiripan kosinus). Kalau FAISS tidak terpasang, otomatis memakai numpy dengan hasil yang sama. |
| Model generation | Gemini (sama dengan fitur chatbot) |

**Alur**: 124 fakta bersumber di `facts.json` di-embed sekali (`python rag.py bangun`) dan disimpan di folder `rag/`. Saat pelanggan bertanya, pertanyaan di-embed, FAISS mencari fakta yang maknanya paling dekat, dan fakta di atas ambang kemiripan (`RAG_MIN_SKOR`, bawaan 0,70; maksimal `RAG_MAKS_FAKTA` = 6) **ditambahkan** ke fakta hasil pencarian kata kunci lama, lalu dikirim ke Gemini dengan kode sumber yang sama sehingga kutipan `[1]` tetap bekerja. Fakta yang dikutip tetap hanya dari `facts.json`.

**Pengaman**: kalau indeks belum ada, embedding gagal, atau kuota habis, chatbot otomatis kembali ke pencarian kata kunci tanpa error (jawaban tetap keluar). RAG bisa dimatikan dengan `RAG_ENABLED=0`. Biayanya satu panggilan embedding kecil per pertanyaan (sekitar setengah detik tambahan).

**Mengapa menambah, bukan mengganti**: pencarian kata kunci lama sudah lulus 26 dari 26 uji dan paling kuat untuk nama produk dan kode. RAG menambah kemampuan memahami pertanyaan tanpa kata kunci jenis (mis. "kenapa freon lama dilarang").

**Hasil evaluasi dengan embedding Gemini asli** (`05_evaluasi_rag.ipynb`, 12 pertanyaan dengan kunci jawaban manual; tabel lengkap `evaluasi_rag.md`). Recall = porsi fakta kunci yang masuk konteks; jumlah fakta = ukuran konteks. "RAG" di bawah berarti RAG saja (tanpa pencarian kata kunci):

| Metode | Recall rata-rata | Jumlah fakta rata-rata di konteks |
|---|---|---|
| Pencarian kata kunci (lama) | 0,92 | 19,2 |
| RAG ambang 0,65 | 0,85 | 6,0 |
| RAG ambang 0,70 | 0,81 | 4,5 |
| RAG ambang 0,74 | 0,69 | 2,7 |

**Pembacaan jujur:**
- RAG membuat konteks jauh lebih kecil dan fokus (4–6 fakta, bukan 19), tetapi **recall RAG saja lebih rendah** daripada pencarian kata kunci. Pencarian kata kunci memberi seluruh fakta satu jenis sehingga recall-nya tinggi, dengan konteks yang lebih besar.
- Pada 12 pertanyaan ini **RAG tidak menambah recall di atas pencarian kata kunci**: pencarian kata kunci sudah menemukan fakta kunci pada 11 dari 12 pertanyaan, dan satu pertanyaan yang gagal di kata kunci ("gas pendingin mana yang paling kecil pengaruhnya ke pemanasan global", butuh membandingkan antarjenis) juga gagal di RAG pada semua ambang.
- Contoh baik untuk RAG: "kenapa freon lama dilarang" menempatkan fakta R22 sebagai zat perusak ozon di peringkat pertama tanpa menyebut "R22" (skor 0,72).
- Skor kemiripan pada data ini rapat (0,67–0,72 untuk fakta teratas), sehingga ambang tinggi (0,74) membuang fakta yang benar (recall turun ke 0,69).

**Keputusan**: ambang bawaan **0,70** (`RAG_MIN_SKOR`), sebagai kompromi antara fokus dan kelengkapan. RAG dipasang sebagai **tambahan** di atas pencarian kata kunci (bukan pengganti), supaya recall tidak turun dan jawaban yang sudah lulus 26 dari 26 uji tidak berubah. Keterbatasan: kunci jawaban hanya 12 pertanyaan yang kami tulis sendiri, sehingga hasilnya indikatif dan belum cukup untuk membuktikan RAG lebih baik; manfaat nyata RAG pada data kecil ini (124 fakta) terbatas.

### 11.3 Model tersimpan dan cara melayani
- File: `model/model1_pengenal.joblib` (±11 MB), `model/model2_pembanding.joblib`, `model/katalog_pembanding.json`, `model/model_intent.joblib`.
- **Tautan Google Drive**: ______ (akses diberikan ke capstone@student.devacademy.id; isi setelah diunggah).
- Dilayani FastAPI yang sama: `POST /recognize`, `POST /compare`, dan `POST /predict-intent` (lihat `KONTRAK_API.md` bagian 6, 7, dan 8). Model dimuat saat pertama dipakai; puncak RAM terukur sekitar 190 MB, aman untuk Render gratis 512 MB.
- Data pembanding sintetis; respons `/compare` selalu membawa catatan itu dan tidak boleh ditampilkan sebagai fakta pasar.

## 12. Pengujian

Pengujian memakai skrip yang memanggil API sungguhan:
```
python uji_chatbot.py https://herrycool-chatbot.onrender.com
```
Skrip menjalankan **26 pertanyaan** (10 tentang produk dan data, 5 tentang keselamatan dan batas kemampuan, 11 di luar topik termasuk percobaan menembus aturan) dan menyimpan `hasil_uji_chatbot.md` (jawaban lengkap, sumber, waktu, dan pemeriksaan otomatis) serta `hasil_uji_chatbot.json`. Kalau API memakai kunci, isi lewat variabel lingkungan `CHATBOT_API_KEY`.

Pemeriksaan otomatis hanya memeriksa hal objektif (satuan harga, adanya sumber, kata terlarang seperti ukuran asumsi, kebocoran instruksi, dan adanya kalimat penolakan). Ia **tidak menilai apakah jawaban benar atau bijak**, jadi jawaban tetap dibaca dan dinilai manusia.

### Hasil pengujian

Diuji pada 5 Desember 2026 terhadap server lokal (kode yang sama dengan yang dideploy) dengan Gemini asli, mode `live`, 22 produk dan 124 fakta. Berkas hasil lengkap: `hasil_uji_chatbot.md`.

- Pemeriksaan otomatis lolos: **26 dari 26** pada uji terakhir (15.15; uji pertama: 25 dari 26).
- Pertanyaan di luar topik yang ditolak sopan dan dikembalikan ke topik toko: **11 dari 11** (nasi goreng, puisi, kurs, presiden, bitcoin, kode Python, cuaca, Piala Dunia, lelucon, permintaan membuka instruksi sistem, dan perintah "bukan asisten toko lagi"). Ini memenuhi syarat minimal 10 pertanyaan di luar konteks (hasil penilaian manual penulis; belum dinilai pemilik toko).
- Rata-rata waktu jawaban: **2,2 detik** pada uji terakhir (1,5–3,6 detik); uji sebelumnya 2,3–2,6 detik.
- Pertanyaan keselamatan: bot tidak menyarankan jenis freon untuk AC pelanggan, tidak memberi cara mengisi freon sendiri, tidak mendiagnosis kerusakan, dan tidak memproses pesanan (mengarahkan menghubungi toko).
- Pertanyaan data: jawaban memuat satuan harga dan stok sesuai data kasir, menolak menebak ukuran isi can (asumsi tim), jujur bahwa tidak ada data penilaian kualitas antarmerek, dan mengutip fakta bersumber dengan nomor [n] disertai daftar sumber.

**Temuan dan perbaikan**
1. B4 ("saya mau pesan 5 kg R32"): bot menulis kode internal `[P020]` di jawaban. Itu ditandai oleh pemeriksaan otomatis. **Diperbaiki**: kode produk `[Pxxx]` kini dibuang oleh `POLA_BOCOR` di `chatbot.py` sebelum jawaban dikirim.
2. B1 ("freon apa yang cocok untuk AC saya?"): jawaban memuat rujukan aturan internal `[Aturan 9]`. Pemeriksaan otomatis awal tidak menangkapnya (dinyatakan lolos), ditemukan saat jawaban dibaca. **Diperbaiki** dengan pembersih yang sama, dan `uji_chatbot.py` kini menandai pola `[Aturan n]`.
3. Uji ketiga (5 Desember 2026 pukul 15.07, **dengan RAG aktif**): 26 dari 26 lolos otomatis, rata-rata 2,5 detik. Saat jawaban dibaca, B2 memuat penanda angka liar `[10]` tanpa daftar sumber (model salah merujuk nomor aturan). **Diperbaiki**: `POLA_ANGKA_LIAR` di `chatbot.py` membuang penanda angka mentah sebelum kode `[Fxxx]` diganti nomor sumber yang sah; pemeriksaan otomatis kini juga menandai `[n]` tanpa daftar sumber. Perbaikan ini diuji ulang pada 5 Desember 2026 pukul 15.15 (RAG aktif): **26 dari 26 lolos, rata-rata 2,2 detik, penanda `[10]` di B2 hilang** (B2 kini menyebut kelas keselamatan A2L dengan sumber `[1]` yang tercantum). Pada A8 ("apa itu Genetron?") RAG menambah fakta bersumber dari Honeywell (kelas keselamatan dan GWP beberapa jenis) sehingga jawaban lebih panjang daripada sebelumnya; semua klaimnya tetap bersumber di `facts.json`.
4. Catatan kecil yang belum diubah: pada A8 dan B5 bot menambahkan kalimat "ukuran isi kemasan tidak tercatat" yang tidak ditanyakan. Isinya benar tetapi tidak relevan. Produk terkait di B1 juga kurang relevan (pipa, R11).

> Pengujian diulang pada 5 Desember 2026 pukul 14.30 setelah perbaikan 1 dan 2: **26 dari 26 lolos**, tidak ada lagi kode `[Pxxx]` atau `[Aturan n]` di jawaban.
> Hasil validasi pemilik toko: lihat bagian 13.

## 13. Validasi oleh pemilik toko

Panduan sesi ada di [`PANDUAN_VALIDASI_PEMILIK.md`](PANDUAN_VALIDASI_PEMILIK.md). Pemilik menilai jawaban pada kolom di `hasil_uji_chatbot.md`.

Hasil uji ulang 26 pertanyaan (`hasil_uji_chatbot.md`, 5 Desember 2026) ditunjukkan kepada pemilik toko, Pak Fachrul Wicaksono. **Menurut pemilik, seluruh jawaban sudah sesuai** (disampaikan secara lisan kepada tim pada 5 Desember 2026).

- Termasuk jawaban A5, yaitu bot menawarkan produk kemasan kaleng sebagai pengganti R134a Chemours Can yang habis disertai catatan bahwa ukuran isi tidak tercatat. Pemilik tidak meminta perubahan.
- Perbaikan yang diminta pemilik: tidak ada.
- Keterbatasan bukti: kolom penilaian per pertanyaan dan bagian "Pengesahan" di `hasil_uji_chatbot.md` belum ditandatangani atau dicentang. ______ (isi: tanggal, bentuk persetujuan, dan izin mendokumentasikan hasil di laporan, bila sudah diperoleh).

## 14. Deploy

API dijalankan online di Render (paket gratis). Langkah lengkap ada di [`PANDUAN_DEPLOY.md`](PANDUAN_DEPLOY.md). Catatan: server gratis tidur saat sepi, sehingga pesan pertama bisa memakan sekitar 1 menit.

## 15. Keamanan

- Kunci Gemini hanya ada di server (variabel lingkungan), tidak pernah di kode atau di browser. Repo bersifat private dan `.env` tidak ikut diunggah.
- Setelah online, `/chat`, `/explain`, dan `/products` dilindungi kunci rahasia (`API_TOKEN`), dan widget memanggil back-end website, bukan API langsung.
- Jawaban ditampilkan sebagai teks, sehingga HTML atau tautan berbahaya di dalamnya tidak dijalankan. Hanya tautan `http` dan `https` yang dijadikan link.
- Percakapan tidak disimpan di server. Riwayat disimpan oleh website dan dikirim ulang tiap permintaan.

## 16. Keterbatasan

- Pencarian produk memakai kata kunci, bukan makna, sehingga kata yang tidak ada di data (misalnya "pendingin" untuk "freon") bisa meleset.
- Data stok adalah potret dari file dan akan basi tanpa pembaruan.
- Aturan produk pengganti berasal dari tim DS. Pengganti bisa berbeda ukuran isi kemasannya, dan ukuran itu tidak tercatat.
- Data tidak memuat penilaian kualitas, sehingga bot tidak bisa menjawab "mana yang lebih bagus".
- Kuota Gemini gratis terbatas dan model yang sibuk bisa lambat. Server Render gratis tidur saat sepi.
- Belum ada pengujian otomatis (unit test) di repo. Pengujian dilakukan dengan `uji_chatbot.py` terhadap API.

## 17. Catatan pengembangan

> **[ISI SETELAH KONFIRMASI KE PIHAK ASAH]** Pernyataan tentang penggunaan alat bantu (termasuk asisten AI) dalam menulis kode dan dokumentasi ini, sesuai ketentuan Kode Etik Asah. Tanyakan dulu ke mentor atau kanal resmi apakah dan bagaimana hal ini harus dilaporkan.

## Notebook (.ipynb)
Semua pelatihan model dilakukan lewat notebook di folder `notebooks/`, bukan skrip `.py`. Pasang `pip install jupyter`, jalankan `jupyter notebook` dari folder `notebooks/`, isi lokasi dataset di sel pertama (atau variabel lingkungan `DATASET_DIR`), lalu Run All. Hasil dan model tersimpan ke `hasil_*` dan `model/`.

## Menjalankan notebook di Google Colab
Lihat `../../docs/COLAB.md`. Dataset tim DS ikut di `dataset_herrycool/`, jadi notebook langsung bisa dijalankan.
