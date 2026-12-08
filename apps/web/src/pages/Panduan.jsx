import { Link } from "react-router-dom";

const Langkah = ({ judul, children }) => (
  <li className="rounded-xl border border-garis bg-white p-4">
    <h3 className="text-lg font-semibold">{judul}</h3>
    <div className="mt-1 space-y-1 text-sm">{children}</div>
  </li>
);

export default function Panduan() {
  return (
    <div className="max-w-3xl space-y-8">
      <div>
        <h1 className="text-4xl font-bold">Cara memakai</h1>
        <p className="mt-1 text-baja">Dibuat untuk pelanggan dan untuk pemilik atau staf toko. Tidak perlu memasang aplikasi, cukup buka lewat browser di ponsel atau komputer.</p>
      </div>

      <section aria-labelledby="h-pel">
        <h2 id="h-pel" className="text-2xl font-semibold">Untuk pelanggan</h2>
        <ol className="mt-3 space-y-3">
          <Langkah judul="Cari barang dan cek stok">
            <p>Buka <Link to="/" className="font-medium underline">Katalog</Link>, ketik nama barang (mis. R32) atau pilih jenis. Setiap barang menunjukkan gambar, harga, dan apakah masih ada.</p>
          </Langkah>
          <Langkah judul="Kalau barang habis">
            <p>Buka barangnya. Halaman produk menunjukkan pengganti yang masih ada stok, dan alasan kenapa barang itu mirip.</p>
          </Langkah>
          <Langkah judul="Tidak tahu nama barangnya">
            <p>Buka <Link to="/cek-nama" className="font-medium underline">Cek nama produk</Link>, tulis seperti biasa Anda menyebutnya (mis. "freon 134 kaleng"). Sistem menebak jenis barang dan menunjukkan produk yang mirip.</p>
          </Langkah>
          <Langkah judul="Tanya asisten">
            <p>Tekan <b>Tanya lewat chat</b>. Asisten menjawab dari data toko dan sumber yang tertulis. Pertanyaan di luar urusan toko AC ditolak dengan sopan.</p>
          </Langkah>
        </ol>
      </section>

      <section aria-labelledby="h-peng">
        <h2 id="h-peng" className="text-2xl font-semibold">Untuk pemilik dan staf</h2>
        <ol className="mt-3 space-y-3">
          <Langkah judul="Masuk">
            <p>Tekan <Link to="/masuk" className="font-medium underline">Masuk</Link> lalu isi nama pengguna dan kata sandi. Tidak ada pendaftaran sendiri. Pemilik membuatkan akun staf di menu Akun.</p>
          </Langkah>
          <Langkah judul="Tambah atau kurangi stok (pemilik dan staf)">
            <p>Di menu <b>Stok</b>, tekan <b>Ubah stok</b> pada barang. Pilih <b>Tambah</b> saat barang masuk, <b>Kurangi</b> saat barang keluar, atau <b>Atur</b> untuk mengisi angka hasil hitung ulang. Stok tidak bisa menjadi minus. Setiap perubahan tercatat di Riwayat stok bersama nama pelakunya.</p>
          </Langkah>
          <Langkah judul="Banyak stok sekaligus">
            <p>Di <Link to="/dasbor" className="font-medium underline">Dasbor</Link> pilih tab <b>Perbarui stok (CSV)</b>. Unduh stok, ubah angka stok di Excel, unggah. Anda melihat pratinjau dulu sebelum diterapkan.</p>
          </Langkah>
          <Langkah judul="Harga, produk baru, dan foto (pemilik)">
            <p>Menu <b>Produk dan harga</b>: tambah produk (ketik nama lalu tekan <b>Isi otomatis dari nama</b>, periksa hasilnya, lalu simpan), ubah harga, atur batas "tinggal sedikit", pilih pengganti, dan unggah foto barang asli. Selama belum ada foto, katalog memakai ilustrasi.</p>
          </Langkah>
        </ol>
      </section>

      <section aria-labelledby="h-cat" className="rounded-xl border border-garis bg-white p-4 text-sm">
        <h2 id="h-cat" className="text-lg font-semibold">Hal yang perlu diketahui</h2>
        <ul className="mt-2 list-disc space-y-1 pl-5">
          <li>Penjelasan dan jawaban chat dibuat AI dari data toko dan fakta bersumber. Untuk keputusan pembelian penting, konfirmasi ke toko.</li>
          <li>Ilustrasi barang hanya gambaran bentuk, bukan foto barang yang dijual.</li>
          <li>Stok mengikuti yang tercatat di website. Bila ada penjualan langsung di kasir yang belum dicatat, angkanya bisa berbeda.</li>
        </ul>
      </section>
    </div>
  );
}
