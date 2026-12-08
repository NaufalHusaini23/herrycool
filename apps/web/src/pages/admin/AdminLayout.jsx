import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "../../lib/auth.jsx";
import { tombolBiasa } from "../../components/ui.jsx";

const tab = ({ isActive }) =>
  "whitespace-nowrap border-b-2 px-3 py-2.5 text-sm font-semibold " + (isActive ? "border-biru text-biru-tua" : "border-transparent text-baja hover:text-tinta");

export default function AdminLayout() {
  const { user, keluar, adalahPemilik } = useAuth();
  const nav = useNavigate();
  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold">Kelola toko</h1>
          <p className="text-sm text-baja">Masuk sebagai <span className="font-semibold text-tinta">{user.nama}</span> ({adalahPemilik ? "pemilik" : "staf"})</p>
        </div>
        <button onClick={() => { keluar(); nav("/"); }} className={tombolBiasa}>Keluar</button>
      </div>
      <nav aria-label="Menu kelola toko" className="mt-4 flex overflow-x-auto border-b border-garis">
        <NavLink to="/admin" end className={tab}>Stok</NavLink>
        <NavLink to="/admin/riwayat" className={tab}>Riwayat stok</NavLink>
        <NavLink to="/admin/pengecekan" className={tab}>Pengecekan nama</NavLink>
        {adalahPemilik && <NavLink to="/admin/produk" className={tab}>Produk dan harga</NavLink>}
        <NavLink to="/admin/akun" className={tab}>Akun</NavLink>
      </nav>
      <div className="mt-5"><Outlet /></div>
    </div>
  );
}
