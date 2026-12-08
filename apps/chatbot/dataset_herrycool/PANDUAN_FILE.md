# Panduan file - paket data AE Herry Cool

Dokumen ini menjelaskan isi setiap folder dan file. Baca bersama `README_AE.md`. Semua file berformat CSV.

## Gambaran besar
Proyek ini punya dua model AI.
1. **Model 1** membaca nama produk berantakan dan menebak jenis, kategori, merek, dan kemasan.
2. **Model 2** menerima satu item toko dan mengurutkan produk pembanding dari merek lain berdasarkan kecocokan.

AI generatif tidak dilatih di sini. Ia hanya menyusun kalimat penjelasan dari tabel perbandingan terverifikasi.

## Alur hubungan antar file
- `katalog_toko` adalah daftar produk toko (22 item).
- `katalog_pembanding_*` adalah daftar produk merek lain (1040 baris), dibagi menjadi latih, validasi, dan uji.
- `pasangan_*` memasangkan satu item toko dengan satu pembanding. Kolom `id_toko` merujuk ke `katalog_toko`, dan `id_pembanding` merujuk ke katalog pembanding pada split yang sama.
- `model_1_pengenal_produk` berdiri sendiri. Ia tidak memakai file Model 2.
- `tabel_perbandingan.csv` dipakai untuk tampilan website dan bahan AI generatif. Ia bukan data latih.

## Folder `model_1_pengenal_produk/`
| File | Baris | Isi dan kegunaan |
|---|---|---|
| `data_latih.csv` | 742 | Data latih. Fitur: `teks`. Target: `label_cakupan`, `label_jenis_produk`, `label_kategori`, `label_merek`, `label_kemasan`. `id_teks` hanya kunci |
| `data_uji.csv` | 474 | Data uji dengan kolom sama. Jangan dipakai untuk melatih |

Teks sengaja berantakan (huruf besar kecil, kurung, typo) seperti nama di kasir. Hanya 42 dari 1216 teks yang asli dari POS, sisanya sintetis. Penanda asli atau sintetis ada di `pendukung/metadata_model1_validasi.csv`.

## Folder `model_2_pembanding/`
| File | Baris | Isi dan kegunaan |
|---|---|---|
| `katalog_toko.csv` | 22 | Item toko Herry Cool beserta rincian (spesifikasi, ukuran, harga, skor, kelebihan, kekurangan). Ini dataset 1 asli Anda |
| `katalog_pembanding_latih.csv` | 636 | Pembanding untuk melatih. Kolom sama dengan katalog toko |
| `katalog_pembanding_validasi.csv` | 202 | Pembanding untuk memilih pengaturan model |
| `katalog_pembanding_uji.csv` | 202 | Pembanding untuk ujian akhir |
| `pasangan_latih.csv` | 4416 | Pasangan item toko dan pembanding untuk melatih. **Target: `relevansi`** |
| `pasangan_validasi.csv` | 1416 | Pasangan untuk validasi |
| `pasangan_uji.csv` | 1416 | Pasangan untuk uji akhir |

Arti `relevansi`: 2 berarti jenis, kemasan, dan varian sama. Nilai 1 berarti jenis saja yang sama. Nilai 0 berarti jenis berbeda. Untuk kabel dan pipa, nilai 2 cukup varian yang sama.

Tidak ada merek yang muncul di dua split, sehingga model diuji pada merek yang belum pernah dilihat. Semua baris pembanding sintetis.

## Folder `pendukung/`
| File | Isi dan kegunaan |
|---|---|
| `kamus_model1_pengenal_produk.csv` | Arti setiap kolom Model 1 |
| `kamus_model2_katalog.csv` | Arti setiap kolom katalog. Kolom `peran` menandai id, fitur, target, turunan, tampilan, atau metadata |
| `kamus_model2_pasangan.csv` | Arti setiap kolom pasangan, dengan kolom `peran` yang sama |
| `kamus_tabel_perbandingan.csv` | Arti kolom tabel perbandingan |
| `tabel_perbandingan.csv` | 125 baris fakta terverifikasi untuk website dan AI generatif |
| `metadata_model1_validasi.csv` | Asli atau sintetis, produk asal, dan nomor fold. Dipakai untuk GroupKFold Model 1 |
| `metadata_model1_uji_ketat.csv` | Kemiripan tiap teks uji ke data latih, untuk melihat uji yang ketat |
| `evaluasi_baseline.csv` | Skor model pembanding sederhana untuk Model 1. Dipakai sebagai acuan awal |
| `stok_toko.csv` | Stok per item toko. Bukan fitur |
| `pengganti_stok_habis.csv` | 14 pasangan produk yang habis dan penggantinya. Terlalu sedikit untuk dilatih |

## Folder `dokumentasi/` (arsip, tidak dipakai untuk training)
Folder ini menjawab pertanyaan "apa yang diubah dan dari mana sumbernya".
- **Mulai dari dua file ini:** `log_perubahan_final.csv` (apa yang dihapus, diperbaiki, dan ditambah) dan `daftar_sumber_final.csv` (sumber tiap data).
- File `log_pembersihan`, `log_pembuatan_training`, dan `log_verifikasi_pembanding` mencatat langkah dari paket sebelumnya.
- File `pemeriksaan_*` berisi hasil uji kualitas data.
- File `item_training`, `item_dikeluarkan`, `pemetaan_pos`, `produk_pembanding`, dan `acuan_jenis` adalah tabel bantu dari paket sebelumnya.
- Sisanya (`recall_per_kelas_cv`, `ringkasan_kelas`, `distribusi_label_atribut`, `kesalahan_validasi_silang`, `temuan_assessing`, `cakupan_pembanding`, `sumber_data`) adalah ringkasan statistik.

## Yang tidak boleh dilakukan
- Jangan memakai `skor_*` sebagai target. Skor adalah estimasi sintetis.
- Jangan menampilkan data sintetis di website sebagai fakta.
- Jangan melatih memakai `data_uji.csv` atau `pasangan_uji.csv`.
