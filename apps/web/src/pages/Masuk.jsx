import { useState } from "react";
import { Navigate, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../lib/auth.jsx";
import { pesanError } from "../api.js";
import { Kolom, kelasInput, tombolUtama } from "../components/ui.jsx";

export default function Masuk() {
  const { user, masuk, sesiHabis } = useAuth();
  const nav = useNavigate();
  const lok = useLocation();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [galat, setGalat] = useState("");
  const [proses, setProses] = useState(false);
  if (user) return <Navigate to="/admin" replace />;

  async function kirim(e) {
    e.preventDefault();
    setGalat(""); setProses(true);
    try {
      await masuk(username.trim(), password);
      nav(lok.state?.dari || "/admin", { replace: true });
    } catch (err) {
      setGalat(pesanError(err));
    } finally {
      setProses(false);
    }
  }

  return (
    <div className="mx-auto max-w-sm">
      <h1 className="text-2xl font-extrabold">Masuk untuk kelola stok</h1>
      <p className="mt-1 text-sm text-baja">Khusus pemilik dan staf toko. Pelanggan tidak perlu masuk untuk melihat daftar harga.</p>
      {sesiHabis && <p role="alert" className="mt-4 rounded bg-rendah-muda p-3 text-sm text-rendah">Sesi Anda sudah berakhir. Silakan masuk lagi.</p>}
      <form onSubmit={kirim} className="mt-5 space-y-4 rounded-md border border-garis bg-white p-5">
        <Kolom label="Username" id="u">
          <input id="u" value={username} onChange={(e) => setUsername(e.target.value)} autoComplete="username" autoCapitalize="none" required className={kelasInput} />
        </Kolom>
        <Kolom label="Kata sandi" id="p">
          <input id="p" type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" required className={kelasInput} />
        </Kolom>
        {galat && <p role="alert" className="rounded bg-habis-muda p-3 text-sm font-medium text-habis">{galat}</p>}
        <button type="submit" disabled={proses} className={tombolUtama + " w-full"}>{proses ? "Memeriksa..." : "Masuk"}</button>
      </form>
      <p className="mt-3 text-sm text-baja">Lupa kata sandi? Minta pemilik toko mengatur ulang lewat menu Akun.</p>
    </div>
  );
}
