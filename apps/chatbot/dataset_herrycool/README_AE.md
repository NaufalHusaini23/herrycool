# Paket data AE - Herry Cool (Tim A26-CS081), versi final

Baca juga `PANDUAN_FILE.md` untuk penjelasan tiap file.

Paket ini berisi data untuk dua model di Project Plan. Model 1 mengenali jenis produk dari nama. Model 2 merekomendasikan merek pembanding untuk produk toko.

## Model 1: pengenal jenis produk (`model_1_pengenal_produk/`)
- File: `data_latih.csv` (742 baris) dan `data_uji.csv` (474 baris).
- Fitur: `teks`. Kunci: `id_teks`.
- Target: `label_cakupan` (8 kelas), `label_jenis_produk`, `label_kategori`, `label_merek`, `label_kemasan`. Kelima label jangan dipakai sebagai fitur satu sama lain.
- Nama produk sengaja berantakan (huruf besar kecil, kurung, typo, singkatan) seperti nama asli di POS.
- Validasi: GroupKFold dengan grup `id_produk_asal` dari `pendukung/metadata_model1_validasi.csv`. Kolom `jenis_data` di file itu menandai asli atau sintetis.
- Teks asli hanya 42 dari 1216 baris. Laporkan skor pada baris asli secara terpisah.

## Model 2: rekomendasi pembanding (`model_2_pembanding/`)
- `katalog_toko.csv` (22 item) dan `katalog_pembanding_latih/validasi/uji.csv` (636, 202, 202 baris). Kolom kedua katalog identik.
- `pasangan_latih/validasi/uji.csv` (4416, 1416, 1416 baris). Satu baris adalah satu pasangan item toko dan satu pembanding.
- **Target: `relevansi`.** Nilai 2 berarti jenis sama, kemasan sama, dan varian sama (freon) atau varian sama (kabel dan pipa). Nilai 1 berarti jenis sama saja. Nilai 0 berarti jenis berbeda.
- Metrik yang cocok: precision@k atau NDCG@k per item toko. Playbook menyebut precision@k untuk rekomendasi.
- Pembanding dibagi per kombinasi jenis dan merek. Tidak ada merek yang muncul di dua split.
- Item toko (22) muncul di ketiga split, tetapi dengan pembanding yang berbeda. Yang diuji adalah merek pembanding yang belum pernah dilihat.
- Karena merek per split sedikit (R11, kabel, dan pipa hanya 1 merek di validasi dan uji), gunakan GroupKFold dengan grup `merek_pembanding` bila skor tampak loncat-loncat.

### Dua cara memakai pasangan
| Cara | Fitur | Catatan |
|---|---|---|
| Teks saja | `teks_toko` dan `nama_pembanding` | Model harus membaca jenis dan kemasan dari teks. Tidak ada kebocoran |
| Atribut | Kolom `*_toko` dan `*_pembanding` | Label ditentukan oleh jenis, kemasan, dan varian, sehingga hasilnya hampir sempurna. Aturan sederhana bisa menyamainya |

### Kolom yang bukan fitur atau target
- `arah_harga` dan `rasio_harga`: turunan harga untuk tampilan dan AI generatif.
- `skor_*`, `kelebihan`, `kekurangan`, `cocok_untuk`, `material_utama`, `pemakaian_umum`: bahan penjelasan untuk AI generatif. Skor adalah estimasi sintetis dan bukan penilaian kualitas merek.
- `kelas_harga`: turunan dari harga.
- Peran setiap kolom ada di `pendukung/kamus_model2_katalog.csv` dan `kamus_model2_pasangan.csv`.

## pendukung/
- `tabel_perbandingan.csv`: fakta terverifikasi untuk tampilan website. Bukan data latih.
- `pengganti_stok_habis.csv` dan `stok_toko.csv`: pengganti saat stok habis berasal dari aturan jenis sama dan stok lebih dari 0. Jumlahnya 14 baris, terlalu sedikit untuk dilatih.
- Metadata dan kamus untuk Model 1 dan Model 2.

## dokumentasi/
Log, pemeriksaan, sumber, dan perubahan. Mulai dari `log_perubahan_final.csv` dan `daftar_sumber_final.csv`.

## Asal data
| Data | Asal |
|---|---|
| Nama, merek, kemasan, harga item toko | POS Herry Cool, dibersihkan tim |
| Ukuran item toko non-ecer | Asumsi tim (kolom `ukuran_asal = asumsi_tim`) |
| Kolom rincian item toko | Sintetis |
| Seluruh baris pembanding | Sintetis. Bukan SKU nyata |
| Sifat zat freon (GWP, ODP, titik didih, keselamatan) | Sama dengan tabel terverifikasi |
| Spesifikasi kabel dan pipa | Pengetahuan umum, belum dicocokkan datasheet |

Data sintetis hanya untuk pelatihan dan tidak boleh tampil di website sebagai fakta.

## Batasan
- Label `relevansi` berasal dari aturan. Skor tinggi tidak membuktikan model memahami perbandingan.
- Tidak ada label kualitas. Perbandingan "mana lebih bagus" tidak didukung data ini.
- Merek pembanding di katalog bukan hasil verifikasi datasheet.
