# apps/data-science

Pengolahan dan analisis data Herry Cool. Semua pekerjaan berupa notebook Jupyter. **Hanya data asli dari tim**: tidak ada data sintetis di folder ini.

## Masalah dan pertanyaan bisnis
Pemilik toko perlu tahu barang apa yang habis atau menipis, apa penggantinya, kemasan mana yang hemat, dan berapa nilai barang di toko. Lima pertanyaan bisnis dijawab di notebook 02:

1. Berapa produk yang habis atau menipis, dan kategori mana yang paling terdampak?
2. Dari produk yang habis, mana yang masih punya pengganti yang ada stoknya?
3. Kemasan freon mana yang paling hemat per kg? (ukuran kemasan non-ecer masih asumsi tim)
4. Berapa perkiraan nilai persediaan, dan jenis mana yang terbesar?
5. Seberapa besar selisih harga antarmerek pada jenis yang sama?

## Urutan notebook
| Notebook | Isi |
|---|---|
| `notebooks/01_wrangling_data.ipynb` | Gathering, assessing, dan cleaning. Tiap tindakan dicatat di `hasil/log_pembersihan.csv` |
| `notebooks/02_analisis_bisnis.ipynb` | Analisis lima pertanyaan, grafik, rekomendasi, ekspor `hasil/analisis_ds.json` |
| `notebooks/03_validasi_hasil.ipynb` | Memeriksa ketepatan: hitung ulang angka, cocokkan dengan sumber dan database aplikasi (11 pemeriksaan) |

## Cara menjalankan
```
pip install pandas matplotlib jupyter
cd apps/data-science/notebooks
jupyter notebook          # lalu Run All pada 01, 02, 03 berurutan
```
Setelah 03 lulus, salin `hasil/analisis_ds.json` ke `apps/backend/data/analisis_ds.json`. Hasil ini tampil di halaman **Dasbor** website.

## Cara memakai hasil (untuk anggota tim lain)
- Tim Full-stack: `GET /api/v1/dashboard` mengembalikan angka dari database langsung (stok dan harga hari ini) ditambah `analisis_ds`.
- Tim Gen AI: `hasil/produk_bersih.csv` memakai kunci `id_produk` yang sama dengan `products.json` chatbot. Kamus kolom ada di `kamus_data.md`.

## Pembagian data dan kebocoran
Folder ini tidak melatih model, jadi tidak ada pembagian latih dan uji. Pembagian data untuk model ada pada paket data tim DS yang dipakai `apps/chatbot` (latih, validasi, uji, dikelompokkan per `id_produk_asal` dan per merek agar tidak bocor).

## Yang tidak dikerjakan, dan alasannya
| Item | Status | Alasan |
|---|---|---|
| Model prediksi permintaan atau risiko kehabisan stok | Tidak dibuat | Tidak ada riwayat penjualan atau stok dari waktu ke waktu. Hanya satu gambaran stok. Model tanpa data riwayat hanya akan mengarang. Begitu riwayat perubahan stok terkumpul di tabel `stock_log` aplikasi, notebook baru bisa dibuat |
| Model sentimen ulasan | Tidak dibuat | Tidak ada ulasan pelanggan |
| Data primer tambahan | Menunggu pemilik | Data yang dipakai berasal dari kasir, perlu persetujuan tertulis pemilik untuk dipublikasikan |

## Keterbatasan
- Hanya 22 produk dan satu waktu pengamatan. Kesimpulan menggambarkan keadaan sekarang, bukan tren.
- Ukuran kemasan can, tabung, dan kaleng adalah asumsi tim.
- Batas stok menipis tidak ada di data kasir.
- Nilai persediaan memakai harga jual, bukan modal.
