import { useEffect, useMemo, useState } from "react";
import { adminProducts, adminStatus, ubahStok, pesanError } from "../../api.js";
import { useAsync } from "../../lib/useAsync.js";
import { useToast } from "../../lib/toast.jsx";
import { fmtAngka, fmtRupiah } from "../../lib/format.js";
import { IkonCari } from "../../components/Ikon.jsx";
import StatusStok from "../../components/StatusStok.jsx";
import FotoProduk from "../../components/FotoProduk.jsx";
import { Memuat, Gagal } from "../../components/Keadaan.jsx";
import { Dialog, Kolom, kelasInput, tombolUtama, tombolBiasa } from "../../components/ui.jsx";

const MODE = {
  tambah: { teks: "Barang masuk", bantu: "Tambah ke stok yang ada (misalnya barang baru datang)." },
  kurangi: { teks: "Barang keluar", bantu: "Kurangi stok (terjual, rusak, atau terpakai)." },
  atur: { teks: "Hitung ulang", bantu: "Isi jumlah sebenarnya hasil menghitung di rak." },
};

export default function Stok() {
  const { data, error, loading, lambat, ulang } = useAsync(adminProducts, []);
  const [daftar, setDaftar] = useState(null);
  const [saring, setSaring] = useState("semua");
  const [cari, setCari] = useState("");
  const [pilih, setPilih] = useState(null);
  const [sinkron, setSinkron] = useState(null);
  const toast = useToast();

  useEffect(() => { if (data) setDaftar(data); }, [data]);
  const muatSinkron = () => adminStatus().then((r) => setSinkron(r.sinkron)).catch(() => {});
  useEffect(() => { muatSinkron(); }, []);

  const hitung = useMemo(() => ({
    semua: (daftar || []).length,
    rendah: (daftar || []).filter((p) => p.stock_status === "Rendah").length,
    habis: (daftar || []).filter((p) => p.stock_status === "Habis").length,
  }), [daftar]);

  const tampil = useMemo(() => {
    const q = cari.trim().toLowerCase();
    return (daftar || []).filter((p) => {
      if (saring === "rendah" && p.stock_status !== "Rendah") return false;
      if (saring === "habis" && p.stock_status !== "Habis") return false;
      return !q || `${p.name} ${p.brand} ${p.product_type}`.toLowerCase().includes(q);
    });
  }, [daftar, saring, cari]);

  function sudah(baru) {
    setDaftar((d) => d.map((p) => (p.id === baru.id ? baru : p)));
    setPilih(null);
    toast(`Stok ${baru.name} sekarang ${fmtAngka(baru.stock)} ${baru.stock_unit}.`);
    setTimeout(muatSinkron, 1500);
  }

  return (
    <div>
      {sinkron && (
        <p className={"mb-4 rounded p-3 text-sm " + (!sinkron.aktif ? "bg-rendah-muda text-rendah" : sinkron.sinkron ? "bg-aman-muda text-aman" : "bg-biru-muda text-biru-tua")}>
          {!sinkron.aktif
            ? "Chatbot belum tersambung ke stok ini (SYNC_TOKEN belum diisi). Stok di website tetap berubah, tetapi chatbot masih memakai data lama."
            : sinkron.sinkron
              ? "Chatbot sudah memakai stok terbaru."
              : sinkron.galat ? `Stok belum sampai ke chatbot: ${sinkron.galat}` : "Stok sedang dikirim ke chatbot..."}
        </p>
      )}

      <div className="grid grid-cols-3 gap-2 sm:gap-3">
        {[["semua", "Semua produk", hitung.semua], ["rendah", "Tinggal sedikit", hitung.rendah], ["habis", "Habis", hitung.habis]].map(([id, label, n]) => (
          <button key={id} onClick={() => setSaring(id)} aria-pressed={saring === id}
            className={"rounded-md border p-3 text-left " + (saring === id ? "border-biru bg-biru-muda" : "border-garis bg-white hover:border-biru")}>
            <span className="block text-2xl font-extrabold">{n}</span>
            <span className="text-sm text-baja">{label}</span>
          </button>
        ))}
      </div>

      <div className="relative mt-4">
        <label htmlFor="cari-stok" className="sr-only">Cari produk</label>
        <IkonCari className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-baja" />
        <input id="cari-stok" type="search" value={cari} onChange={(e) => setCari(e.target.value)} placeholder="Cari produk" className={kelasInput + " pl-10"} />
      </div>

      <div className="mt-4">
        {loading && <Memuat lambat={lambat} />}
        {error && <Gagal pesan={error} onUlang={ulang} />}
        {daftar && (
          <ul className="divide-y divide-garis overflow-hidden rounded-md border border-garis bg-white">
            {tampil.map((p) => (
              <li key={p.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 p-3 sm:p-4">
                <FotoProduk produk={p} ukuran={52} className="shrink-0 rounded-lg" />
                <div className="min-w-0 flex-1 basis-48">
                  <p className="font-semibold leading-snug">{p.name}</p>
                  <p className="text-sm text-baja">{fmtRupiah(p.price_rp)} {p.price_unit}</p>
                </div>
                <div className="text-sm"><StatusStok produk={p} /></div>
                <button onClick={() => setPilih(p)} className={tombolBiasa}>Ubah stok</button>
              </li>
            ))}
            {tampil.length === 0 && <li className="p-6 text-center text-baja">Tidak ada produk yang cocok.</li>}
          </ul>
        )}
      </div>

      <Dialog buka={!!pilih} onTutup={() => setPilih(null)} judul={pilih ? `Ubah stok: ${pilih.name}` : ""}>
        {pilih && <FormStok produk={pilih} onSelesai={sudah} onBatal={() => setPilih(null)} />}
      </Dialog>
    </div>
  );
}

function FormStok({ produk, onSelesai, onBatal }) {
  const [mode, setMode] = useState("tambah");
  const [jumlah, setJumlah] = useState("");
  const [catatan, setCatatan] = useState("");
  const [galat, setGalat] = useState("");
  const [proses, setProses] = useState(false);

  const n = parseFloat(String(jumlah).replace(",", "."));
  const valid = Number.isFinite(n) && n >= 0 && (mode === "atur" || n > 0);
  const hasil = !valid ? null : Math.round((mode === "tambah" ? produk.stock + n : mode === "kurangi" ? produk.stock - n : n) * 100) / 100;

  async function simpan(e) {
    e.preventDefault();
    if (!valid) { setGalat("Isi jumlah yang benar (angka, lebih dari 0)."); return; }
    if (hasil < 0) { setGalat(`Stok tidak cukup. Stok sekarang ${fmtAngka(produk.stock)} ${produk.stock_unit}.`); return; }
    setGalat(""); setProses(true);
    try { onSelesai(await ubahStok(produk.id, mode, n, catatan.trim())); }
    catch (err) { setGalat(pesanError(err)); setProses(false); }
  }

  return (
    <form onSubmit={simpan} className="space-y-4">
      <p className="text-sm text-baja">Stok sekarang: <span className="font-bold text-tinta">{fmtAngka(produk.stock)} {produk.stock_unit}</span></p>
      <fieldset>
        <legend className="mb-1 text-sm font-semibold">Pilih tindakan</legend>
        <div className="space-y-1.5">
          {Object.entries(MODE).map(([id, m]) => (
            <label key={id} className={"flex cursor-pointer gap-2.5 rounded-md border p-2.5 " + (mode === id ? "border-biru bg-biru-muda" : "border-garis")}>
              <input type="radio" name="mode" value={id} checked={mode === id} onChange={() => setMode(id)} className="mt-1" />
              <span><span className="block text-sm font-semibold">{m.teks}</span><span className="block text-sm text-baja">{m.bantu}</span></span>
            </label>
          ))}
        </div>
      </fieldset>
      <Kolom label={`Jumlah (${produk.stock_unit})`} id="jml">
        <input id="jml" inputMode="decimal" value={jumlah} onChange={(e) => setJumlah(e.target.value)} placeholder="0" autoFocus className={kelasInput + " text-lg"} />
        {mode !== "atur" && (
          <div className="mt-2 flex gap-2">
            {[1, 5, 10].map((x) => (
              <button key={x} type="button" onClick={() => setJumlah(String((Number.isFinite(n) ? n : 0) + x))} className="rounded-md border border-garis px-3 py-1 text-sm font-semibold hover:border-biru">+{x}</button>
            ))}
          </div>
        )}
      </Kolom>
      <Kolom label="Catatan (boleh dikosongkan)" id="cat">
        <input id="cat" value={catatan} onChange={(e) => setCatatan(e.target.value)} maxLength={200} placeholder="Contoh: barang datang dari supplier" className={kelasInput} />
      </Kolom>
      {hasil !== null && (
        <p className={"rounded p-3 text-sm " + (hasil < 0 ? "bg-habis-muda text-habis" : "bg-latar")}>
          Stok setelah disimpan: <span className="font-bold">{hasil < 0 ? "kurang dari 0 (tidak bisa)" : `${fmtAngka(hasil)} ${produk.stock_unit}`}</span>
        </p>
      )}
      {galat && <p role="alert" className="rounded bg-habis-muda p-3 text-sm font-medium text-habis">{galat}</p>}
      <div className="flex justify-end gap-2">
        <button type="button" onClick={onBatal} className={tombolBiasa}>Batal</button>
        <button type="submit" disabled={proses || hasil === null || hasil < 0} className={tombolUtama}>{proses ? "Menyimpan..." : "Simpan stok"}</button>
      </div>
    </form>
  );
}
