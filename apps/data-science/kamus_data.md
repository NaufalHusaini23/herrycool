# Kamus data

Kolom pada `hasil/produk_bersih.csv` (satu baris per produk toko, 22 baris). Sumber: POS Herry Cool yang dibersihkan tim Data Science.

| Kolom | Tipe | Arti | Asal |
|---|---|---|---|
| `id_produk` | teks | Kunci produk, mis. P020 | POS |
| `nama_standar` | teks | Nama produk yang diseragamkan | POS, dirapikan tim DS |
| `jenis_produk` | teks | Jenis, mis. Freon R32, Kabel NYM, Pipa AC tembaga (7 jenis) | tim DS |
| `merek` | teks | Merek, "Tanpa merek" bila tidak tertulis | POS |
| `kategori_baku` | teks | Freon, Freon Kaleng, Kabel Power, atau Pipa AC | tim DS |
| `varian` | teks | Standar (freon), ukuran kabel (2x1.5), atau set pipa | tim DS |
| `kemasan` | teks | Ecer, Can, Tabung, Kaleng, atau Tidak berlaku | POS |
| `satuan_harga` | teks | Satuan harga dan stok: per kg, per can, per tabung, per kaleng, per meter | POS |
| `harga_jual_rp` | bulat | Harga jual per satuan, rupiah | POS |
| `ukuran_numerik` | angka | Isi satu satuan: kg untuk freon, meter untuk kabel dan pipa | pemilik (ecer, kabel, pipa) atau **asumsi tim** (can, tabung, kaleng) |
| `satuan_ukuran` | teks | kg atau m | tim DS |
| `ukuran_asal` | teks | `pemilik` atau `asumsi_tim` | tim DS |
| `harga_per_satuan_rp` | bulat | `harga_jual_rp / ukuran_numerik` (per kg atau per meter) | turunan |
| `satuan_standar` | teks | per kg atau per meter | turunan |
| `stok` | angka | Stok saat ini, satuan sama dengan `satuan_harga` | POS |
| `status_stok` | teks | Normal, Rendah, atau Habis | POS |
| `ukuran_asumsi` | benar/salah | `True` bila ukuran adalah asumsi tim | notebook 01 |
| `perlu_konfirmasi_pemilik` | benar/salah | `True` bila ada produk lain dengan jenis, merek, kemasan, satuan, dan harga sama | notebook 01 |
| `nilai_persediaan_rp` | bulat | `harga_jual_rp x stok`, perkiraan nilai jual (bukan modal) | notebook 01 |

## Kolom yang sengaja tidak dipakai
`skor_ketahanan`, `skor_kemudahan_pakai`, `skor_keamanan`, `skor_ramah_lingkungan`, `kelebihan`, `kekurangan`, `cocok_untuk`, `material_utama`, `pemakaian_umum`, `spesifikasi_teknis`: berisi estimasi sintetis atau kalimat templat dari data tim, bukan fakta toko.

## `hasil/fakta_bersih.csv`
Fakta bersumber tentang jenis freon (rumus, GWP, ODP, titik didih, keselamatan, dll.). Kolom: `nama_produk, jenis_informasi, merek, atribut, nilai, satuan, sumber, url, tanggal_akses, tingkat_sumber`. Tingkat A = sumber resmi, B = sumber sekunder. Tingkat C (klaim marketplace) dibuang.

## `hasil/analisis_ds.json`
Dibaca backend dan ditampilkan di halaman Dasbor.
`pertanyaan[]`: `id`, `pertanyaan`, `jawaban`, `tabel[]`, `catatan`. `rekomendasi[]`: `judul`, `isi`, `dasar`. `keterbatasan[]`. `sumber_data`, `dibuat`.
