import { useEffect, useState } from "react";
import { NavLink, Link, useLocation } from "react-router-dom";
import { bukaChat, sesuaikanWidgetPonsel } from "../lib/chat.js";
import { useAuth } from "../lib/auth.jsx";
import { IkonChat, IkonKatalog, IkonPeriksa, IkonKunci, IkonDasbor } from "./Ikon.jsx";

const tautan = ({ isActive }) =>
  "rounded-md px-3 py-2 text-sm font-medium " + (isActive ? "bg-white/15 text-white" : "text-white/80 hover:text-white");
const tabBawah = ({ isActive }) =>
  "flex flex-1 flex-col items-center gap-0.5 py-2 text-xs font-medium " + (isActive ? "text-tembaga-tua" : "text-baja");

export default function Tata({ children }) {
  const { user } = useAuth();
  const { pathname } = useLocation();
  const area = /^\/(admin|masuk)/.test(pathname);
  const [chatGagal, setChatGagal] = useState(false);
  useEffect(() => sesuaikanWidgetPonsel(), []);
  useEffect(() => {
    document.body.classList.toggle("ada-menu-bawah", !area);
    return () => document.body.classList.remove("ada-menu-bawah");
  }, [area]);
  const tanya = () => { if (!bukaChat()) { setChatGagal(true); setTimeout(() => setChatGagal(false), 4000); } };

  return (
    <div className="min-h-screen">
      <a href="#isi" className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-50 focus:rounded focus:bg-white focus:px-3 focus:py-2">
        Lewati ke isi halaman
      </a>
      <header className="bg-tinta text-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-3">
          <Link to="/" className="flex items-center gap-2.5">
            <svg viewBox="0 0 64 64" width="30" height="30" aria-hidden><rect width="64" height="64" rx="14" fill="#edf3f5" /><path d="M14 40a18 18 0 0 1 36 0" fill="none" stroke="#0d2b3a" strokeWidth="5" strokeLinecap="round" /><path d="M32 40l9-14" stroke="#b8672a" strokeWidth="5" strokeLinecap="round" /><circle cx="32" cy="40" r="4" fill="#0d2b3a" /></svg>
            <span className="font-display text-2xl font-bold leading-none">Herry Cool</span>
          </Link>
          <nav className="hidden items-center gap-1 sm:flex" aria-label="Menu utama">
            <NavLink to="/" end className={tautan}>Katalog</NavLink>
            <NavLink to="/cek-nama" className={tautan}>Cek nama produk</NavLink>
            <NavLink to="/dasbor" className={tautan}>Dasbor</NavLink>
            <NavLink to="/panduan" className={tautan}>Cara pakai</NavLink>
            <button onClick={tanya} className="ml-2 inline-flex items-center gap-2 rounded-md bg-tembaga px-3.5 py-2 text-sm font-semibold text-white hover:bg-tembaga-tua">
              <IkonChat className="h-4 w-4" /> Tanya lewat chat
            </button>
            <NavLink to={user ? "/admin" : "/masuk"} className={(s) => tautan(s) + " inline-flex items-center whitespace-nowrap"}><IkonKunci className="mr-1.5 h-4 w-4" />{user ? "Kelola stok" : "Masuk"}</NavLink>
          </nav>
        </div>
      </header>
      {chatGagal && (
        <p role="alert" className="bg-rendah-muda px-4 py-2 text-center text-sm text-rendah">
          Chat belum bisa dibuka. Pastikan server API menyala, lalu muat ulang halaman.
        </p>
      )}
      <main id="isi" className="mx-auto max-w-5xl px-4 py-6 sm:py-8">{children}</main>
      <footer className="mx-auto max-w-5xl px-4 pb-10 pt-4 text-sm text-baja">
        <p>Harga dan stok berasal dari data kasir toko. Fakta teknis diambil dari sumber yang dicantumkan di setiap halaman produk. <Link to="/panduan" className="font-medium underline">Cara memakai website ini</Link></p>
      </footer>

      {!area && <nav aria-label="Menu bawah" className="fixed inset-x-0 bottom-0 z-40 flex border-t border-garis bg-white pb-[env(safe-area-inset-bottom)] sm:hidden">
        <NavLink to="/" end className={tabBawah}><IkonKatalog />Katalog</NavLink>
        <NavLink to="/cek-nama" className={tabBawah}><IkonPeriksa />Cek nama</NavLink>
        <NavLink to="/dasbor" className={tabBawah}><IkonDasbor />Dasbor</NavLink>
        <button onClick={tanya} className="flex flex-1 flex-col items-center gap-0.5 py-2 text-xs font-medium text-baja"><IkonChat className="h-6 w-6" />Tanya</button>
      </nav>}
    </div>
  );
}
