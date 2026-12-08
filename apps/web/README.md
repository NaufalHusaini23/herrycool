# apps/web

React 18 + Vite + Tailwind 4 + Radix UI (Dialog, Tabs) + Axios + React Router. Hanya berbicara dengan backend (`VITE_API_BASE`, bawaan http://127.0.0.1:4000, prefiks `/api/v1`). Jalankan dari folder utama: `npm run dev:web`.

| Alamat | Isi |
|---|---|
| `/` | Katalog bergambar, pencarian, penyaring |
| `/produk/:id` | Detail, pengganti beserta alasan, penjelasan AI bersumber, fakta |
| `/cek-nama` | Pengenalan nama produk bebas |
| `/dasbor` | Angka dan grafik stok, saringan, analisis Data Science, unggah CSV (setelah masuk) |
| `/panduan` | Cara memakai |
| `/masuk`, `/admin` | Stok, riwayat, pengecekan, produk dan harga dan foto (pemilik), akun (pemilik) |

Gambar produk: foto unggahan pemilik (`image_url`) bila ada, jika tidak ilustrasi `components/FotoProduk.jsx`.
Deploy: `vercel.json` (Root Directory `apps/web`), panduan di `../../docs/DEPLOY.md`.
