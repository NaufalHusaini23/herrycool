# Desain: mockup dan alasan keputusan

## Pengguna
1. **Pelanggan** (sering di ponsel, di toko atau di jalan): ingin tahu "ada tidak, berapa harganya, kalau habis apa penggantinya".
2. **Pemilik dan staf toko** (ponsel atau komputer kasir): ingin mengubah stok cepat dan melihat barang yang perlu dipesan.

## Mockup (alur utama)
Mockup dibuat langsung sebagai halaman web yang bisa dicoba (bukan gambar statis), lalu diuji dengan tangkapan layar desktop (1280 px) dan ponsel (390 px). Layar utama:

| Layar | Isi | Pengguna |
|---|---|---|
| Katalog `/` | Pencarian besar, 3 kategori, kartu produk bergambar, penyaring stok | Pelanggan |
| Produk `/produk/:id` | Gambar, harga, status, pengganti beserta alasannya, penjelasan AI bersumber, tabel fakta | Pelanggan |
| Cek nama `/cek-nama` | Tulis nama barang bebas, sistem menebak jenis dan produk mirip | Pelanggan |
| Dasbor `/dasbor` | Angka stok, grafik, saringan, analisis DS, unggah CSV (setelah masuk) | Semua, pemilik lebih banyak |
| Kelola `/admin` | Stok, riwayat, produk dan harga, foto, akun | Pemilik dan staf |

## Keputusan desain dan alasannya
| Keputusan | Alasan |
|---|---|
| Menu bawah di ponsel (Katalog, Cek nama, Dasbor, Tanya), menu atas di layar lebar | Jempol mudah menjangkau bagian bawah layar; pelanggan toko umumnya memakai satu tangan |
| Teks besar, kontras tinggi (biru tua #0d2b3a di atas putih/abu muda), huruf Barlow Semi Condensed untuk judul | Terbaca di bawah cahaya toko dan oleh pengguna yang tidak terbiasa teknologi |
| Status stok memakai warna **dan** ikon **dan** kata (Tersedia, Tinggal sedikit, Habis) | Tidak hanya mengandalkan warna (pengguna buta warna) |
| Setiap barang punya gambar; ilustrasi bila belum ada foto, foto unggahan pemilik bila ada | Pelanggan mengenali barang dari bentuk; warna badan tabung mengikuti kode refrigeran. Ilustrasi diberi label "ilustrasi" untuk pembaca layar |
| Ubah stok lewat dialog dengan tiga mode (Tambah, Kurangi, Atur) dan angka tidak boleh minus | Salah ketik stok adalah kesalahan paling mahal di toko; mode eksplisit mengurangi salah |
| Unggah CSV dengan pratinjau dan semua-atau-tidak-sama-sekali | Pemilik bisa memperbarui puluhan stok sekaligus tanpa takut separuh data berubah |
| Dasbor publik hanya menampilkan jumlah dan harga; nilai persediaan dan aktivitas hanya setelah masuk | Nilai persediaan adalah informasi usaha |
| Penjelasan AI selalu diberi tanda sumber [1], [2] dan penanda bila AI tidak tersedia | Pengguna tahu mana fakta dan mana ringkasan; kepercayaan terjaga |
| Pesan galat menjelaskan apa yang terjadi dan apa yang bisa dilakukan; layar muat menjelaskan server gratis bisa lambat | Server gratis tidur; pengguna tidak mengira web rusak |
| Dialog (Radix UI), tab (Radix UI), fokus terlihat, "Lewati ke isi", gerak dikurangi bila diminta | Aksesibilitas papan ketik dan pembaca layar |
| Tanpa pendaftaran terbuka; akun staf dibuat pemilik | Toko kecil: yang boleh mengubah stok harus orang yang dikenal |

## Umpan balik pengguna (bukti untuk quest "user feedback")
Tim perlu mengisi bagian ini dengan hasil nyata: tanyakan ke Pak Fachrul dan 3-5 pelanggan memakai skenario di `docs/UJI_PENGGUNA.md`, lalu catat temuan dan perubahan yang dibuat. Bagian ini **tidak boleh diisi karangan**.
