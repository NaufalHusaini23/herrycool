import { useState } from "react";
import { buatUser, daftarUser, gantiPassword, ubahUser, pesanError, auditLog } from "../../api.js";
import { useAuth } from "../../lib/auth.jsx";
import { useAsync } from "../../lib/useAsync.js";
import { useToast } from "../../lib/toast.jsx";
import { fmtWaktu } from "../../lib/format.js";
import { Memuat, Gagal } from "../../components/Keadaan.jsx";
import { Dialog, Kolom, kelasInput, tombolUtama, tombolBiasa } from "../../components/ui.jsx";

export default function Akun() {
  const { adalahPemilik } = useAuth();
  return (
    <div className="space-y-8">
      <GantiSandi />
      {adalahPemilik && <KelolaStaf />}
      {adalahPemilik && <Aktivitas />}
    </div>
  );
}

function GantiSandi() {
  const [lama, setLama] = useState(""); const [baru, setBaru] = useState(""); const [ulang, setUlang] = useState("");
  const [galat, setGalat] = useState(""); const [proses, setProses] = useState(false);
  const toast = useToast();
  async function kirim(e) {
    e.preventDefault(); setGalat("");
    if (baru.length < 8) return setGalat("Kata sandi baru minimal 8 karakter.");
    if (baru !== ulang) return setGalat("Pengulangan kata sandi baru tidak sama.");
    setProses(true);
    try { await gantiPassword(lama, baru); setLama(""); setBaru(""); setUlang(""); toast("Kata sandi sudah diganti."); }
    catch (err) { setGalat(pesanError(err)); }
    finally { setProses(false); }
  }
  return (
    <section aria-labelledby="h-sandi">
      <h2 id="h-sandi" className="text-xl font-bold">Ganti kata sandi saya</h2>
      <form onSubmit={kirim} className="mt-3 max-w-sm space-y-4 rounded-md border border-garis bg-white p-4">
        <Kolom label="Kata sandi sekarang" id="sl"><input id="sl" type="password" autoComplete="current-password" value={lama} onChange={(e) => setLama(e.target.value)} required className={kelasInput} /></Kolom>
        <Kolom label="Kata sandi baru" id="sb" petunjuk="Minimal 8 karakter."><input id="sb" type="password" autoComplete="new-password" value={baru} onChange={(e) => setBaru(e.target.value)} required className={kelasInput} /></Kolom>
        <Kolom label="Ulangi kata sandi baru" id="su"><input id="su" type="password" autoComplete="new-password" value={ulang} onChange={(e) => setUlang(e.target.value)} required className={kelasInput} /></Kolom>
        {galat && <p role="alert" className="rounded bg-habis-muda p-3 text-sm font-medium text-habis">{galat}</p>}
        <button type="submit" disabled={proses} className={tombolUtama}>{proses ? "Menyimpan..." : "Ganti kata sandi"}</button>
      </form>
    </section>
  );
}

function KelolaStaf() {
  const { data, error, loading, ulang } = useAsync(daftarUser, []);
  const [dialog, setDialog] = useState(null); // "baru" | {reset: user}
  const toast = useToast();
  async function alih(u) {
    try { await ubahUser(u.id, { aktif: !u.aktif }); toast(`Akun ${u.username} ${u.aktif ? "dinonaktifkan" : "diaktifkan"}.`); ulang(); }
    catch (err) { toast(pesanError(err), "gagal"); }
  }
  return (
    <section aria-labelledby="h-staf">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 id="h-staf" className="text-xl font-bold">Akun staf</h2>
          <p className="mt-1 text-sm text-baja">Staf bisa mengubah stok dan melihat riwayat, tetapi tidak bisa mengubah harga, menambah produk, atau mengelola akun. Akun hanya dibuat oleh pemilik (tidak ada pendaftaran terbuka).</p>
        </div>
        <button onClick={() => setDialog("baru")} className={tombolUtama}>+ Buat akun staf</button>
      </div>
      <div className="mt-3">
        {loading && <Memuat />}
        {error && <Gagal pesan={error} onUlang={ulang} />}
        {data && (
          <ul className="divide-y divide-garis overflow-hidden rounded-md border border-garis bg-white">
            {data.map((u) => (
              <li key={u.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 p-3 sm:p-4">
                <div className="min-w-0 flex-1 basis-48">
                  <p className="font-semibold">{u.nama} <span className="text-sm font-normal text-baja">({u.username})</span></p>
                  <p className="text-sm text-baja">{u.role === "owner" ? "Pemilik" : "Staf"} · {u.aktif ? "aktif" : "nonaktif"} · masuk terakhir {u.login_terakhir ? fmtWaktu(u.login_terakhir) : "belum pernah"}</p>
                </div>
                {u.role !== "owner" && (
                  <div className="flex gap-2">
                    <button onClick={() => setDialog({ reset: u })} className={tombolBiasa}>Atur ulang sandi</button>
                    <button onClick={() => alih(u)} className={tombolBiasa}>{u.aktif ? "Nonaktifkan" : "Aktifkan"}</button>
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
      <Dialog buka={!!dialog} onTutup={() => setDialog(null)} judul={dialog === "baru" ? "Buat akun staf" : dialog ? `Atur ulang sandi: ${dialog.reset.username}` : ""}>
        {dialog === "baru" && <FormStaf onSelesai={() => { setDialog(null); ulang(); toast("Akun staf dibuat."); }} onBatal={() => setDialog(null)} />}
        {dialog?.reset && <FormReset user={dialog.reset} onSelesai={() => { setDialog(null); toast("Kata sandi staf diatur ulang."); }} onBatal={() => setDialog(null)} />}
      </Dialog>
    </section>
  );
}

function FormStaf({ onSelesai, onBatal }) {
  const [v, setV] = useState({ username: "", nama: "", password: "" });
  const [galat, setGalat] = useState(""); const [proses, setProses] = useState(false);
  const set = (k) => (e) => setV((s) => ({ ...s, [k]: e.target.value }));
  async function kirim(e) {
    e.preventDefault(); setGalat(""); setProses(true);
    try { await buatUser({ ...v, username: v.username.trim().toLowerCase() }); onSelesai(); }
    catch (err) { setGalat(pesanError(err)); setProses(false); }
  }
  return (
    <form onSubmit={kirim} className="space-y-4">
      <Kolom label="Nama" id="fn"><input id="fn" value={v.nama} onChange={set("nama")} required className={kelasInput} /></Kolom>
      <Kolom label="Username" id="fu" petunjuk="Huruf kecil, angka, titik, garis bawah atau strip."><input id="fu" value={v.username} onChange={set("username")} required autoCapitalize="none" className={kelasInput} /></Kolom>
      <Kolom label="Kata sandi awal" id="fp" petunjuk="Minimal 8 karakter. Berikan ke staf, lalu minta ia menggantinya."><input id="fp" type="text" value={v.password} onChange={set("password")} required minLength={8} autoComplete="off" className={kelasInput} /></Kolom>
      {galat && <p role="alert" className="rounded bg-habis-muda p-3 text-sm font-medium text-habis">{galat}</p>}
      <div className="flex justify-end gap-2"><button type="button" onClick={onBatal} className={tombolBiasa}>Batal</button><button type="submit" disabled={proses} className={tombolUtama}>{proses ? "Membuat..." : "Buat akun"}</button></div>
    </form>
  );
}

function FormReset({ user, onSelesai, onBatal }) {
  const [sandi, setSandi] = useState(""); const [galat, setGalat] = useState(""); const [proses, setProses] = useState(false);
  async function kirim(e) {
    e.preventDefault(); setGalat(""); setProses(true);
    try { await ubahUser(user.id, { password: sandi }); onSelesai(); }
    catch (err) { setGalat(pesanError(err)); setProses(false); }
  }
  return (
    <form onSubmit={kirim} className="space-y-4">
      <Kolom label={`Kata sandi baru untuk ${user.nama}`} id="rp" petunjuk="Minimal 8 karakter."><input id="rp" type="text" value={sandi} onChange={(e) => setSandi(e.target.value)} required minLength={8} autoComplete="off" className={kelasInput} /></Kolom>
      {galat && <p role="alert" className="rounded bg-habis-muda p-3 text-sm font-medium text-habis">{galat}</p>}
      <div className="flex justify-end gap-2"><button type="button" onClick={onBatal} className={tombolBiasa}>Batal</button><button type="submit" disabled={proses} className={tombolUtama}>Simpan</button></div>
    </form>
  );
}

function Aktivitas() {
  const { data, error, loading, ulang } = useAsync(() => auditLog(60), []);
  return (
    <section aria-labelledby="h-akt">
      <h2 id="h-akt" className="text-xl font-bold">Riwayat aktivitas</h2>
      <p className="mt-1 text-sm text-baja">Perubahan harga, produk, dan akun (hanya terlihat oleh pemilik).</p>
      <div className="mt-3">
        {loading && <Memuat baris={2} />}
        {error && <Gagal pesan={error} onUlang={ulang} />}
        {data && (
          <ul className="divide-y divide-garis overflow-hidden rounded-md border border-garis bg-white text-sm">
            {data.length === 0 && <li className="p-4 text-baja">Belum ada aktivitas.</li>}
            {data.map((a) => (
              <li key={a.id} className="flex flex-wrap gap-x-3 px-3 py-2.5"><span className="text-baja">{fmtWaktu(a.waktu)}</span><span className="font-semibold">{a.username}</span><span>{a.aksi.replace(/_/g, " ")}</span><span className="text-baja">{a.detail}</span></li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
