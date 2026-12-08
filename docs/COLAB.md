# Menjalankan notebook di Google Colab

Semua pelatihan model dan analisis data ada di notebook `.ipynb`:

| Folder | Notebook | Isi |
|---|---|---|
| `apps/chatbot/notebooks/` | `00_siapkan_data` | Menyiapkan data dari paket tim DS |
| | `01_model1_pengenal_produk` | Model 1: pengenal jenis produk (2 model dibandingkan) |
| | `02_tuning_model1` | Tuning Model 1 |
| | `03_model2_pembanding_produk` | Model 2: pembanding dan pengganti |
| | `04_model_intent` | Model intent (6 kelas) |
| | `05_evaluasi_rag` | Evaluasi RAG vs kata kunci (butuh kunci Gemini) |
| `apps/data-science/notebooks/` | `01_wrangling_data`, `02_analisis_bisnis`, `03_validasi_hasil` | Pengolahan dan analisis data |

> `api.py`, `chatbot.py`, `modul_model.py` tetap berupa `.py`. Itu program yang **menyajikan** model lewat FastAPI, bukan pelatihannya. File `.py` memang harus begitu agar bisa dijalankan sebagai server.

## Langkah di Colab
1. Buka https://colab.research.google.com lalu **File → Upload notebook**. Pilih satu notebook, misalnya `apps/chatbot/notebooks/01_model1_pengenal_produk.ipynb` (ekstrak zip dulu di laptop).
2. Jalankan sel pertama bagian "Persiapan". Colab meminta Anda mengunggah **`herrycool_monorepo.zip`**. Pilih zip proyek ini. Sel itu mengekstraknya ke `/content/herrycool` dan berpindah ke folder notebook yang benar.
3. Pilih **Runtime → Run all**. Tidak perlu memasang pandas atau scikit-learn, karena Colab sudah memilikinya.
4. Urutan untuk model: `00` → `01` → `02` → `03` → `04`. Notebook DS: `01` → `02` → `03`.
5. Hasil (model `.joblib`, `hasil_*.md`, dll.) tersimpan di `/content/herrycool/...`. Unduh lewat panel Files di kiri bila perlu. **File di Colab hilang saat sesi berakhir.**

## Notebook 05 (RAG) butuh kunci
Di Colab: panel kiri, ikon kunci (**Secrets**), tambah secret `GEMINI_API_KEY`, nyalakan "Notebook access". Kunci tidak boleh ditulis di dalam sel. Pembuatan indeks memakan beberapa menit karena batas kuota gratis.

## Catatan
- Versi scikit-learn di Colab bisa berbeda dari `requirements.txt`. Model hasil latih di Colab sebaiknya dipakai di laptop dengan versi yang sama, atau pasang versi yang sama (`pip install scikit-learn==1.9.1`) sebelum melatih. Hasil dari notebook yang saya jalankan sama dengan model yang ada di repo (metrik identik).
- Dataset tim DS ada di `apps/chatbot/dataset_herrycool/` (ukuran sekitar 2,4 MB). Karena berisi data toko, simpan repo sebagai Private sampai pemilik memberi izin tertulis.
