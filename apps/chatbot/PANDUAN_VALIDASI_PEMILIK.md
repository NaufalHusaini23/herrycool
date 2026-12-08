# Panduan Sesi Validasi dengan Pemilik Toko (Pak Fachrul)

Tujuan: pemilik menilai apakah jawaban chatbot dan penjelasan produk **sesuai dengan pengetahuan dan kebutuhannya**. Ini indikator keberhasilan pada use case dan Project Plan. Lama sesi sekitar 30 sampai 40 menit.

## A. Sebelum sesi (30 menit)
- [ ] Pastikan API hidup. Buka `/health`, dan kalau server tidur, tunggu sampai menjawab. Hasil yang benar: `product_count` 22.
- [ ] Jalankan `python uji_chatbot.py https://herrycool-chatbot.onrender.com`. Hasilnya `hasil_uji_chatbot.md` berisi jawaban, sumber, dan kolom penilaian untuk tiap pertanyaan.
- [ ] **Baca sendiri dulu semua jawabannya.** Perbaiki kesalahan yang jelas sebelum diperlihatkan ke pemilik. Jangan jadikan pemilik penguji pertama.
- [ ] Siapkan layar atau cetakan: `hasil_uji_chatbot.md`, halaman `/demo` (chat), dan `/demo-produk` (penjelasan produk).
- [ ] Siapkan daftar pertanyaan di bagian D.

## B. Di awal sesi: sampaikan dan minta izin
Playbook Asah meminta izin yang **spesifik** untuk setiap data atau aset, dan hasil harus bisa dibuktikan tertulis.
- [ ] **Jelaskan bahwa ini MVP** (prototipe untuk demonstrasi dan validasi), bukan sistem produksi. **Jangan menjanjikan** peningkatan omzet, penghematan, atau dampak bisnis lain.
- [ ] **Jelaskan data apa yang dipakai**, supaya tidak ada yang disajikan seolah data operasional nyata:
  - Nama, merek, kemasan, harga, dan stok: **data kasir (POS) toko sendiri**.
  - Fakta teknis (GWP, nomor CAS, kelas keselamatan, dan lainnya): **sumber publik**, dan setiap sumbernya ditampilkan.
  - Data sintetis buatan tim dipakai **hanya untuk melatih model**, dan tidak ditampilkan sebagai fakta.
- [ ] **Minta izin** untuk mencatat hasil penilaian ini di laporan capstone, dan untuk memakai data kasir dalam demo. Catat jawabannya (kolom "Izin mendokumentasikan" di bagian Pengesahan pada `hasil_uji_chatbot.md`).

## C. Jalannya sesi
1. **Penjelasan produk (10 menit).** Buka `/demo-produk`. Pilih 3 produk (satu freon ecer, satu kabel, satu yang stoknya habis). Minta pemilik membaca penjelasan, tabel fakta, dan produk pengganti.
2. **Mencoba chat (10 menit).** Buka `/demo`. Minta pemilik mengetik **pertanyaan yang biasa ditanyakan pelanggannya**, dengan kata-katanya sendiri. Catat pertanyaan yang gagal dijawab atau dijawab aneh. Ini informasi paling berharga.
3. **Menilai hasil uji (10 menit).** Bacakan atau tunjukkan beberapa jawaban di `hasil_uji_chatbot.md`, terutama kelompok "Produk dan data". Pemilik mencentang **Sesuai / Kurang sesuai / Salah** dan menulis catatan.
4. **Kebijakan jawaban (5 menit).** Tanyakan butir di bagian D.

## D. Pertanyaan untuk pemilik
Jawaban atas butir ini menentukan perbaikan berikutnya.

1. **Kebenaran:** apakah harga, satuan, dan stok yang ditampilkan sesuai kenyataan di toko? Apakah ada fakta teknis yang menurut Bapak keliru?
2. **Pengganti stok habis:** apakah pengganti yang disarankan masuk akal? (Khusus R134a Can yang digantikan Kaleng: isi kemasannya sangat berbeda.)
3. **Ukuran isi kemasan:** bolehkah bot menyebut isi can, kaleng, dan tabung (misalnya berapa kg)? Kalau ya, mohon dicatat angka yang benar, karena angka sekarang hanya asumsi tim.
4. **Kelebihan produk:** Bapak mau menambahkan alasan memilih produk tertentu (pengalaman teknis)? Kalau ya, tim akan menampilkannya sebagai "menurut pemilik toko". Tanpa ini, bot hanya menyebut fakta bersumber dan tidak mengklaim "lebih unggul".
5. **Bahasa:** apakah nada dan istilah bot terasa cocok untuk pelanggan Bapak (teknisi dan konsumen umum)?
6. **Batas jawaban:** apakah ada hal yang **tidak boleh** dijawab bot (misalnya soal keselamatan, harga tertentu, atau perbandingan merek tertentu)?
7. **Yang kurang:** pertanyaan pelanggan apa yang paling sering muncul dan belum terjawab?

## E. Sesudah sesi
- [ ] Lengkapi **Pengesahan** di bagian bawah `hasil_uji_chatbot.md` (nama, tanggal, izin).
- [ ] Catat hasil di README bagian 13: tanggal, ringkasan penilaian (jumlah Sesuai, Kurang sesuai, Salah), dan perbaikan yang diminta.
- [ ] Simpan keputusan penting secara tertulis, misalnya lewat pesan WhatsApp ke pemilik yang meringkas kesepakatannya, dan simpan tangkapan layarnya.
- [ ] Kerjakan perbaikan, lalu jalankan ulang `uji_chatbot.py` agar hasilnya terbarui.

## F. Indikator keberhasilan validasi
Menurut Playbook, indikator validasi dapat diamati saat demo:
- Pemilik dapat menyelesaikan tugas utama (mendapat penjelasan produk dari sistem tanpa harus menjelaskan sendiri).
- Informasi yang dihasilkan sesuai kebutuhan pemilik.
- Kendala yang masih ditemukan tercatat.

Hasil yang jujur lebih berharga daripada hasil yang sempurna. Penilaian "Kurang sesuai" atau "Salah" beserta perbaikannya adalah bahan yang baik untuk Project Brief.
