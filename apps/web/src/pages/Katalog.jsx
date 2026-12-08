import { useMemo, useState } from "react";
import { getProducts } from "../api.js";
import { useAsync } from "../lib/useAsync.js";
import { kategoriProduk } from "../lib/format.js";
import { bukaChat } from "../lib/chat.js";
import FotoProduk from "../components/FotoProduk.jsx";
import KartuProduk from "../components/KartuProduk.jsx";
import { IkonKategori, IkonCari, IkonChat, IkonProduk } from "../components/Ikon.jsx";
import { Memuat, Gagal, Kosong } from "../components/Keadaan.jsx";

const FILTER_STOK = [
  { id: "semua", teks: "Semua" },
  { id: "ada", teks: "Tersedia" },
  { id: "habis", teks: "Habis" },
];
const URUTAN = {
  nama: { teks: "Nama A sampai Z", fn: (a, b) => a.name.localeCompare(b.name, "id") },
  murah: { teks: "Harga termurah", fn: (a, b) => a.price_rp - b.price_rp },
  mahal: { teks: "Harga termahal", fn: (a, b) => b.price_rp - a.price_rp },
};
const SARAN = ["R32", "R22", "R134a", "kabel 3x1.5", "pipa tembaga"];

export default function Katalog() {
  const { data, error, loading, lambat, ulang } = useAsync(getProducts, []);
  const [cari, setCari] = useState("");
  const [kategori, setKategori] = useState("Semua");
  const [stok, setStok] = useState("semua");
  const [urut, setUrut] = useState("nama");

  const hitung = useMemo(() => {
    const h = {};
    (data || []).forEach((p) => { const k = kategoriProduk(p); h[k] = (h[k] || 0) + 1; });
    return h;
  }, [data]);

  const tampil = useMemo(() => {
    const q = cari.trim().toLowerCase();
    return (data || [])
      .filter((p) => {
        if (kategori !== "Semua" && kategoriProduk(p) !== kategori) return false;
        if (stok === "ada" && p.stock_status === "Habis") return false;
        if (stok === "habis" && p.stock_status !== "Habis") return false;
        if (q && !`${p.name} ${p.brand} ${p.packaging}`.toLowerCase().includes(q)) return false;
        return true;
      })
      .sort(URUTAN[urut].fn);
  }, [data, cari, kategori, stok, urut]);

  const reset = () => { setCari(""); setKategori("Semua"); setStok("semua"); };
  const adaFilter = cari || kategori !== "Semua" || stok !== "semua";

  return (
    <div className="space-y-8">
      <section className="relative overflow-hidden rounded-2xl bg-tinta px-5 py-7 text-white sm:px-8 sm:py-9" aria-labelledby="judul">
        <div className="relative z-10 max-w-xl">
          <h1 id="judul" className="text-4xl font-bold sm:text-5xl">Cari suku cadang AC, cek harga dan stoknya</h1>
          <p className="mt-3 text-white/80">Freon, kabel, dan pipa AC. Kalau barangnya habis, kami tunjukkan penggantinya.</p>
          <form role="search" onSubmit={(e) => e.preventDefault()} className="mt-5">
            <label htmlFor="cari" className="sr-only">Cari produk</label>
            <div className="relative">
              <IkonCari className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-baja" />
              <input id="cari" type="search" value={cari} onChange={(e) => setCari(e.target.value)} autoComplete="off"
                placeholder="Cari barang, mis. R32"
                className="w-full rounded-xl border-0 bg-white py-3.5 pl-12 pr-4 text-lg text-tinta placeholder:text-baja/70" />
            </div>
          </form>
          <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
            <span className="text-white/70">Sering dicari:</span>
            {SARAN.map((s) => (
              <button key={s} onClick={() => setCari(s)} className="rounded-full bg-white/12 px-3 py-1 font-medium text-white hover:bg-white/25">{s}</button>
            ))}
          </div>
        </div>
        <div className="pointer-events-none absolute right-10 top-1/2 hidden -translate-y-1/2 text-white/90 md:block lg:right-16" aria-hidden>
          <FotoProduk produk={{ id: "hero", name: "Freon R32", product_type: "Freon R32", brand: "", packaging: "Tabung" }} ukuran={170} className="rounded-2xl" />
        </div>
      </section>

      <section aria-labelledby="h-kat">
        <h2 id="h-kat" className="text-2xl font-semibold">Pilih jenis barang</h2>
        <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {["Semua", ...Object.keys(hitung)].map((k) => {
            const aktif = kategori === k;
            return (
              <button key={k} onClick={() => setKategori(k)} aria-pressed={aktif}
                className={"kartu flex items-center gap-3 rounded-xl border p-3.5 text-left " + (aktif ? "border-tinta bg-tinta text-white" : "border-garis bg-white")}>
                <span className={"grid h-11 w-11 shrink-0 place-items-center rounded-lg " + (aktif ? "bg-white/15" : "bg-embun text-tinta-2")}><IkonKategori nama={k} className="h-6 w-6" /></span>
                <span>
                  <span className="block font-display text-lg font-semibold leading-tight">{k === "Semua" ? "Semua barang" : k}</span>
                  <span className={"text-sm " + (aktif ? "text-white/75" : "text-baja")}>{k === "Semua" ? (data ? `${data.length} produk` : " ") : `${hitung[k]} produk`}</span>
                </span>
              </button>
            );
          })}
        </div>
      </section>

      <section aria-labelledby="h-hasil">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h2 id="h-hasil" className="text-2xl font-semibold">Daftar produk</h2>
          <div className="flex flex-wrap items-center gap-3">
            <div className="inline-flex overflow-hidden rounded-lg border border-garis bg-white" role="group" aria-label="Filter stok">
              {FILTER_STOK.map((f) => (
                <button key={f.id} onClick={() => setStok(f.id)} aria-pressed={stok === f.id}
                  className={"px-3.5 py-2 text-sm font-medium " + (stok === f.id ? "bg-tinta text-white" : "hover:bg-embun")}>{f.teks}</button>
              ))}
            </div>
            <label className="flex items-center gap-2 text-sm text-baja">
              Urutkan
              <select value={urut} onChange={(e) => setUrut(e.target.value)} className="rounded-lg border border-garis bg-white px-3 py-2 text-sm text-tinta">
                {Object.entries(URUTAN).map(([id, u]) => <option key={id} value={id}>{u.teks}</option>)}
              </select>
            </label>
          </div>
        </div>

        <div className="mt-4">
          {loading && <Memuat lambat={lambat} />}
          {error && <Gagal pesan={error} onUlang={ulang} />}
          {data && (
            <>
              <p className="mb-3 text-sm text-baja" aria-live="polite">
                Menampilkan {tampil.length} dari {data.length} produk
                {adaFilter && <button onClick={reset} className="ml-3 font-medium text-tembaga-tua hover:underline">Hapus pilihan</button>}
              </p>
              {tampil.length === 0 ? (
                <Kosong
                  judul="Barang yang dicari belum ketemu"
                  isi="Coba kata lain atau hapus pilihan di atas. Bisa juga tanya langsung lewat chat."
                  aksi={
                    <div className="mt-4 flex flex-wrap justify-center gap-2">
                      <button onClick={reset} className="rounded-md bg-tinta px-4 py-2 text-sm font-medium text-white hover:bg-tinta-2">Tampilkan semua</button>
                      <button onClick={() => bukaChat()} className="inline-flex items-center gap-2 rounded-md border border-garis bg-white px-4 py-2 text-sm font-medium hover:border-tembaga"><IkonChat className="h-4 w-4" />Tanya lewat chat</button>
                    </div>
                  }
                />
              ) : (
                <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
                  {tampil.map((p) => <KartuProduk key={p.id} produk={p} />)}
                </div>
              )}
            </>
          )}
        </div>
      </section>

      {data && (
        <section className="flex flex-col items-start justify-between gap-3 rounded-2xl bg-white p-5 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-xl font-semibold">Masih bingung barang mana yang cocok?</h2>
            <p className="text-sm text-baja">Tanya asisten Herry Cool. Jawabannya berdasarkan data toko dan sumber yang jelas.</p>
          </div>
          <button onClick={() => bukaChat()} className="inline-flex shrink-0 items-center gap-2 rounded-md bg-tembaga px-5 py-3 font-semibold text-white hover:bg-tembaga-tua"><IkonChat />Tanya lewat chat</button>
        </section>
      )}
    </div>
  );
}
