# Penjelasan Model Buatan Sendiri (untuk mentor dan presentasi)

## Ringkasan satu paragraf
Kami membangun dua model dengan scikit-learn, dilatih dari data tim Data Science. **Model 1** menebak jenis produk dari teks nama di kasir yang tulisannya berantakan ("Jual Freeon R 32 murah"). **Model 2** mengurutkan produk pembanding yang paling relevan untuk sebuah produk toko. Gemini hanya dipakai untuk menulis jawaban chatbot, bukan untuk dua model ini.

## Cara kerja (bahasa sederhana)
1. **Bersihkan teks**: huruf kecil, samakan "HFC-134a" dan "R 134a" menjadi satu bentuk, buang kata promosi, rapikan tanda baca.
2. **Ubah teks jadi angka (TF-IDF karakter)**: teks dipotong jadi potongan 2–5 huruf. Potongan yang jarang tapi khas (mis. "r32", "nym") diberi bobot tinggi. Cara ini tahan salah ketik karena "freeon" dan "freon" berbagi banyak potongan.
3. **Model 1**: Model A = Regresi Logistik (garis pemisah antar kelas); Model B = MLP (jaringan saraf kecil 1 lapis, 128 unit). Keluaran: 8 kelas + tingkat keyakinan.
4. **Model 2**: Model A = kemiripan kosinus teks langsung (tidak belajar); Model B = pengklasifikasi pasangan yang belajar kata mana yang menentukan relevansi (jenis, kemasan, varian) dari 4.416 pasangan latih.

## Mengapa pilihan ini
- Data kecil (742 latih, hanya 42 teks asli): model berat tidak perlu dan berisiko menghafal; scikit-learn cepat dan muat di Render gratis (RAM puncak ±190 MB dari 512 MB).
- Dua model per tugas dibandingkan dengan metrik yang sama, hasil di README bagian 11.

## Hasil dan cara membacanya dengan jujur
- Model 1: pada uji penuh kedua model ≥ 0,987; angka itu didominasi teks sintetis yang polanya mirip data latih. Ukuran yang lebih jujur: validasi silang per item pada teks asli tanpa sintetis di data latih. Model B (MLP): akurasi 0,905, F1 macro 0,784, di atas baseline DS (0,857 / 0,759) dan Model A (0,881 / 0,747). Jumlahnya hanya 42 teks.
- Model 2: Model B NDCG@5 0,789 (uji) dan 0,835 (validasi silang per merek) vs Model A 0,767 dan 0,821. Selisih kecil; pada 19 teks asli keduanya setara.
- Seluruh pembanding adalah data sintetis; hasilnya bukan fakta pasar.

## Kemungkinan pertanyaan mentor
- *Mengapa bukan deep learning?* Data sedikit dan server gratis; hasil scikit-learn sudah di atas baseline.
- *Apakah ada kebocoran data?* Validasi dikelompokkan per `id_produk_asal` (Model 1) dan `merek_pembanding` (Model 2), sehingga variasi produk yang sama tidak muncul di latih dan uji sekaligus.
- *Mengapa Model B dipilih padahal skor holdout A lebih tinggi?* Selisih holdout sangat kecil dan dibentuk data sintetis; keputusan memakai validasi pada teks asli tanpa sintetis.
- *Apa kelemahannya?* Teks asli sedikit; kelas "Di luar cakupan" beragam; Model 2 dilatih dari label berbasis aturan dan pembanding sintetis.

## Menjalankan ulang
notebook `notebooks/01_model1_pengenal_produk.ipynb` dan `notebooks/03_model2_pembanding_produk.ipynb`; hasil ke `hasil_model1.md/json`, `hasil_model2.md/json`, dan folder `model/`.
