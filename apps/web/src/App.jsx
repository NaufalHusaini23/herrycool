import { useEffect } from "react";
import { Routes, Route, Link, Navigate, useLocation } from "react-router-dom";
import Tata from "./components/Tata.jsx";
import Katalog from "./pages/Katalog.jsx";
import Produk from "./pages/Produk.jsx";
import CekNama from "./pages/CekNama.jsx";
import Dasbor from "./pages/Dasbor.jsx";
import Panduan from "./pages/Panduan.jsx";
import Masuk from "./pages/Masuk.jsx";
import AdminLayout from "./pages/admin/AdminLayout.jsx";
import Stok from "./pages/admin/Stok.jsx";
import Riwayat from "./pages/admin/Riwayat.jsx";
import Pengecekan from "./pages/admin/Pengecekan.jsx";
import KelolaProduk from "./pages/admin/KelolaProduk.jsx";
import Akun from "./pages/admin/Akun.jsx";
import { Kosong, Memuat } from "./components/Keadaan.jsx";
import { useAuth } from "./lib/auth.jsx";
import { tombolUtama } from "./components/ui.jsx";

function GulirKeAtas() {
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  return null;
}

function WajibMasuk({ children }) {
  const { user, siap } = useAuth();
  const lok = useLocation();
  if (!siap) return <Memuat baris={2} />;
  if (!user) return <Navigate to="/masuk" state={{ dari: lok.pathname }} replace />;
  return children;
}
function WajibPemilik({ children }) {
  const { adalahPemilik } = useAuth();
  if (!adalahPemilik) return <Kosong judul="Hanya untuk pemilik toko" isi="Menu ini tidak tersedia untuk akun staf." aksi={<Link to="/admin" className={tombolUtama + " mt-4"}>Kembali ke Stok</Link>} />;
  return children;
}

export default function App() {
  return (
    <Tata>
      <GulirKeAtas />
      <Routes>
        <Route path="/" element={<Katalog />} />
        <Route path="/produk/:id" element={<Produk />} />
        <Route path="/cek-nama" element={<CekNama />} />
        <Route path="/dasbor" element={<Dasbor />} />
        <Route path="/panduan" element={<Panduan />} />
        <Route path="/masuk" element={<Masuk />} />
        <Route path="/admin" element={<WajibMasuk><AdminLayout /></WajibMasuk>}>
          <Route index element={<Stok />} />
          <Route path="riwayat" element={<Riwayat />} />
          <Route path="pengecekan" element={<Pengecekan />} />
          <Route path="produk" element={<WajibPemilik><KelolaProduk /></WajibPemilik>} />
          <Route path="akun" element={<Akun />} />
        </Route>
        <Route path="*" element={<Kosong judul="Halaman tidak ditemukan" isi="Alamat yang dibuka tidak ada. Kembali ke katalog untuk memilih produk." aksi={<Link to="/" className={tombolUtama + " mt-4"}>Ke katalog</Link>} />} />
      </Routes>
    </Tata>
  );
}
