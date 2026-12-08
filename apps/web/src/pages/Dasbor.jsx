import { useRef, useState } from "react";
import { Link } from "react-router-dom";
import * as Tabs from "@radix-ui/react-tabs";
import { getDashboard, pratinjauCsv, terapkanCsv, unduhStokCsv, pesanError } from "../api.js";
import { useAsync } from "../lib/useAsync.js";
import { useAuth } from "../lib/auth.jsx";
import { useToast } from "../lib/toast.jsx";
import { fmtRupiah, fmtAngka } from "../lib/format.js";
import { Memuat, Gagal, Kosong } from "../components/Keadaan.jsx";
import { tombolUtama, tombolBiasa, kelasInput } from "../components/ui.jsx";

const WARNA = { Normal: "#1f7a4d", Rendah: "#d9a21b", Habis: "#a8261c" };
const NAMA = { Normal: "Tersedia", Rendah: "Tinggal sedikit", Habis: "Habis" };
const tabKelas = "border-b-2 border-transparent px-4 py-2.5 text-sm font-semibold text-baja hover:text-tinta data-[state=active]:border-tinta data-[state=active]:text-tinta";

export default function Dasbor() {
  const { user } = useAuth();
  const [f, setF] = useState({ kategori: "", jenis: "", merek: "", status: "" });
  const { data, error, loading, lambat, ulang } = useAsync(() => getDashboard(f), [f.kategori, f.jenis, f.merek, f.status, user?.id]);
  const [simpanan, setSimpanan] = useState(null);
  const d = data || simpanan;
  if (data && data !== simpanan) setSimpanan(data);
  const adaFilter = Object.values(f).some(Boolean);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-4xl font-bold">Dasbor toko</h1>
        <p className="mt-1 max-w-2xl text-baja">Ringkasan stok dan harga dari data toko, ditambah analisis tim Data Science. Angka berubah saat stok diubah.</p>
      </div>

      {error && !d && <Gagal pesan={error} onUlang={ulang} />}
      {loading && !d && <Memuat lambat={lambat} />}
      {d && (
        <Tabs.Root defaultValue="kondisi">
          <Tabs.List aria-label="Bagian dasbor" className="flex overflow-x-auto border-b border-garis">
            <Tabs.Trigger value="kondisi" className={tabKelas}>Kondisi toko</Tabs.Trigger>
            <Tabs.Trigger value="analisis" className={tabKelas}>Analisis data</Tabs.Trigger>
            {user && <Tabs.Trigger value="stok" className={tabKelas}>Perbarui stok (CSV)</Tabs.Trigger>}
          </Tabs.List>

          <Tabs.Content value="kondisi" className="space-y-6 pt-5">
            <Saringan d={d} f={f} setF={setF} adaFilter={adaFilter} sibuk={loading} />
            <Kondisi d={d} />
          </Tabs.Content>
          <Tabs.Content value="analisis" className="pt-5"><AnalisisDS a={d.analisis_ds} /></Tabs.Content>
          {user && <Tabs.Content value="stok" className="pt-5"><UnggahStok onSelesai={ulang} /></Tabs.Content>}
        </Tabs.Root>
      )}
    </div>
  );
}

function Saringan({ d, f, setF, adaFilter, sibuk }) {
  const o = d.pilihan_filter;
  const Pilih = ({ k, label, opsi, nama = (x) => x }) => (
    <label className="text-sm font-medium">
      {label}
      <select value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} className={kelasInput + " mt-1 py-2 text-sm"}>
        <option value="">Semua</option>
        {opsi.map((x) => <option key={x} value={x}>{nama(x)}</option>)}
      </select>
    </label>
  );
  return (
    <section aria-label="Saringan" className="rounded-xl border border-garis bg-white p-4">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Pilih k="kategori" label="Kategori" opsi={o.kategori} />
        <Pilih k="jenis" label="Jenis" opsi={o.jenis} />
        <Pilih k="merek" label="Merek" opsi={o.merek} />
        <Pilih k="status" label="Status stok" opsi={o.status} nama={(x) => NAMA[x]} />
      </div>
      <p className="mt-3 text-sm text-baja" aria-live="polite">
        {sibuk ? "Memperbarui..." : `Menampilkan ${d.ringkas.produk} produk.`}
        {adaFilter && <button onClick={() => setF({ kategori: "", jenis: "", merek: "", status: "" })} className="ml-3 font-medium text-tembaga-tua hover:underline">Hapus saringan</button>}
      </p>
    </section>
  );
}

function Angka({ label, nilai, warna, catatan }) {
  return (
    <div className="rounded-xl border border-garis bg-white p-4">
      <p className="text-sm text-baja">{label}</p>
      <p className="mt-1 font-display text-4xl font-bold leading-none" style={warna ? { color: warna } : undefined}>{nilai}</p>
      {catatan && <p className="mt-2 text-xs text-baja">{catatan}</p>}
    </div>
  );
}

function Kondisi({ d }) {
  const r = d.ringkas;
  if (r.produk === 0) return <Kosong judul="Tidak ada produk yang cocok" isi="Ubah atau hapus saringan di atas." />;
  const dlm = d.dalam;
  const maksKat = Math.max(1, ...d.per_kategori.map((k) => k.Normal + k.Rendah + k.Habis));
  return (
    <>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Angka label="Jumlah produk" nilai={r.produk} catatan={`${r.jenis} jenis barang`} />
        <Angka label="Tersedia" nilai={r.normal} warna={WARNA.Normal} />
        <Angka label="Tinggal sedikit" nilai={r.rendah} warna={WARNA.Rendah} />
        <Angka label="Habis" nilai={r.habis} warna={WARNA.Habis} catatan={dlm ? `${dlm.produk_habis_tanpa_pengganti} tanpa pengganti` : undefined} />
      </div>
      {dlm && (
        <div className="grid gap-3 md:grid-cols-2">
          <Angka label="Perkiraan nilai persediaan" nilai={fmtRupiah(dlm.nilai_persediaan_rp)} catatan={dlm.catatan_nilai} />
          <Aktivitas data={dlm.aktivitas_14_hari} sering={dlm.paling_sering_diubah} />
        </div>
      )}

      <section aria-labelledby="h-kat" className="rounded-xl border border-garis bg-white p-4 sm:p-5">
        <h2 id="h-kat" className="text-xl font-semibold">Status stok per kategori</h2>
        <ul className="mt-3 space-y-3">
          {d.per_kategori.map((k) => {
            const total = k.Normal + k.Rendah + k.Habis;
            return (
              <li key={k.kategori}>
                <div className="flex justify-between text-sm"><span className="font-medium">{k.kategori}</span><span className="text-baja">{total} produk</span></div>
                <div className="mt-1 flex h-5 overflow-hidden rounded bg-embun" style={{ width: `${Math.max(12, (total / maksKat) * 100)}%` }} role="img" aria-label={`${k.kategori}: ${k.Normal} tersedia, ${k.Rendah} tinggal sedikit, ${k.Habis} habis`}>
                  {["Normal", "Rendah", "Habis"].map((s) => k[s] > 0 && <span key={s} style={{ flex: k[s], background: WARNA[s] }} className="grid place-items-center text-xs font-bold text-white">{k[s]}</span>)}
                </div>
              </li>
            );
          })}
        </ul>
        <p className="mt-3 flex flex-wrap gap-4 text-xs text-baja">{Object.keys(WARNA).map((s) => <span key={s} className="inline-flex items-center gap-1.5"><i className="inline-block h-3 w-3 rounded-sm" style={{ background: WARNA[s] }} />{NAMA[s]}</span>)}</p>
      </section>

      <section aria-labelledby="h-harga" className="rounded-xl border border-garis bg-white p-4 sm:p-5">
        <h2 id="h-harga" className="text-xl font-semibold">Harga per jenis</h2>
        <p className="text-sm text-baja">Harga dibandingkan hanya pada satuan yang sama (per kg, per can, per meter, dan seterusnya).</p>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead><tr className="border-b border-garis"><th className="py-1.5 pr-3 font-semibold">Jenis</th><th className="py-1.5 pr-3 font-semibold">Satuan</th><th className="py-1.5 pr-3 font-semibold">Tersedia</th><th className="py-1.5 text-right font-semibold">Harga</th></tr></thead>
            <tbody>
              {d.per_jenis.map((j) => (
                <tr key={j.jenis + j.satuan} className="border-b border-garis/60">
                  <td className="py-1.5 pr-3 font-medium">{j.jenis}</td>
                  <td className="py-1.5 pr-3 text-baja">{j.satuan}</td>
                  <td className="py-1.5 pr-3">{j.tersedia} dari {j.produk}</td>
                  <td className="py-1.5 text-right tabular-nums">{j.harga_min === j.harga_maks ? fmtRupiah(j.harga_min) : `${fmtRupiah(j.harga_min)} - ${fmtRupiah(j.harga_maks)}`}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section aria-labelledby="h-perlu">
        <h2 id="h-perlu" className="text-xl font-semibold">Perlu perhatian</h2>
        {d.perlu_perhatian.length === 0 ? <p className="mt-2 text-sm text-baja">Semua produk pada pilihan ini tersedia.</p> : (
          <ul className="mt-3 grid gap-2 md:grid-cols-2">
            {d.perlu_perhatian.map((p) => (
              <li key={p.id} className="rounded-lg border border-garis bg-white p-3 text-sm">
                <p className="flex items-start justify-between gap-2">
                  <Link to={`/produk/${p.id}`} className="font-semibold underline decoration-garis underline-offset-2 hover:decoration-tembaga">{p.nama}</Link>
                  <span className="shrink-0 rounded px-2 py-0.5 text-xs font-bold text-white" style={{ background: WARNA[p.status] }}>{NAMA[p.status]}</span>
                </p>
                <p className="mt-1 text-baja">
                  {p.pengganti.length ? <>Pengganti: {p.pengganti.map((x) => x.nama).join(", ")}</> : p.status === "Habis" ? <span className="font-medium text-habis">Belum ada pengganti yang tersedia</span> : <>Stok {fmtAngka(p.stok)} {p.satuan_stok}</>}
                </p>
              </li>
            ))}
          </ul>
        )}
      </section>
      <p className="text-xs text-baja">Sumber: {d.sumber}.</p>
    </>
  );
}

function Aktivitas({ data, sering }) {
  const maks = Math.max(1, ...data.map((x) => x.tambah + x.kurangi + x.atur));
  const total = data.reduce((a, x) => a + x.tambah + x.kurangi + x.atur, 0);
  return (
    <div className="rounded-xl border border-garis bg-white p-4">
      <p className="text-sm text-baja">Perubahan stok 14 hari terakhir</p>
      <div className="mt-2 flex h-14 items-end gap-1" role="img" aria-label={`${total} perubahan stok dalam 14 hari`}>
        {data.map((x) => { const n = x.tambah + x.kurangi + x.atur; return <span key={x.tanggal} title={`${x.tanggal}: ${n}`} className="flex-1 rounded-sm bg-tinta-2" style={{ height: `${Math.max(n ? 12 : 3, (n / maks) * 100)}%`, opacity: n ? 1 : 0.2 }} />; })}
      </div>
      <p className="mt-2 text-xs text-baja">{total === 0 ? "Belum ada perubahan stok." : `${total} perubahan.${sering[0] ? ` Paling sering: ${sering[0].nama}.` : ""}`}</p>
    </div>
  );
}

const judulKolom = (k) => k.replace(/_/g, " ");
const sel = (k, v) => {
  if (v === null || v === undefined) return "-";
  if (typeof v === "boolean") return v ? "ya" : "tidak";
  if (typeof v === "number") return /rp|harga|nilai|per_kg|termurah|termahal/.test(k) && !/persen/.test(k) ? fmtRupiah(v) : fmtAngka(v);
  return String(v);
};

function AnalisisDS({ a }) {
  if (!a) return <Kosong judul="Hasil analisis belum dipasang" isi="Jalankan notebook di apps/data-science lalu salin hasil/analisis_ds.json ke apps/backend/data/." />;
  return (
    <div className="space-y-6">
      <p className="max-w-2xl text-sm text-baja">Analisis ini dibuat tim Data Science dari data kasir (dibuat {a.dibuat}). Angkanya foto satu waktu, bukan hitungan langsung dari stok hari ini.</p>
      {a.pertanyaan.map((q) => (
        <section key={q.id} className="rounded-xl border border-garis bg-white p-4 sm:p-5">
          <h2 className="text-lg font-semibold">{q.pertanyaan}</h2>
          <p className="mt-2">{q.jawaban}</p>
          {q.tabel?.length > 0 && (
            <details className="mt-3">
              <summary className="cursor-pointer text-sm font-semibold text-tembaga-tua">Lihat tabel ({q.tabel.length} baris)</summary>
              <div className="mt-2 overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead><tr className="border-b border-garis">{Object.keys(q.tabel[0]).map((k) => <th key={k} className="whitespace-nowrap px-2 py-1.5 font-semibold capitalize">{judulKolom(k)}</th>)}</tr></thead>
                  <tbody>{q.tabel.map((b, i) => <tr key={i} className="border-b border-garis/60">{Object.entries(b).map(([k, v]) => <td key={k} className="px-2 py-1.5 align-top">{sel(k, v)}</td>)}</tr>)}</tbody>
                </table>
              </div>
            </details>
          )}
          {q.catatan && <p className="mt-3 rounded bg-rendah-muda px-3 py-2 text-sm text-rendah">Catatan: {q.catatan}</p>}
        </section>
      ))}
      <section>
        <h2 className="text-xl font-semibold">Saran untuk pemilik</h2>
        <ul className="mt-3 grid gap-2 md:grid-cols-2">
          {a.rekomendasi.map((r) => <li key={r.judul} className="rounded-lg border border-garis bg-white p-3 text-sm"><p className="font-semibold">{r.judul}</p><p className="mt-1">{r.isi}</p><p className="mt-1 text-xs text-baja">Dasar: {r.dasar}</p></li>)}
        </ul>
      </section>
      <section>
        <h2 className="text-xl font-semibold">Keterbatasan data</h2>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-sm">{a.keterbatasan.map((k) => <li key={k}>{k}</li>)}</ul>
      </section>
    </div>
  );
}

function UnggahStok({ onSelesai }) {
  const toast = useToast();
  const [csv, setCsv] = useState(null);
  const [nama, setNama] = useState("");
  const [prat, setPrat] = useState(null);
  const [galat, setGalat] = useState("");
  const [proses, setProses] = useState(false);
  const ref = useRef(null);

  async function pilih(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setGalat(""); setPrat(null);
    if (file.size > 190000) return setGalat("File terlalu besar (maksimal sekitar 190 KB).");
    const teks = await file.text();
    setCsv(teks); setNama(file.name);
    setProses(true);
    try { setPrat(await pratinjauCsv(teks, file.name)); } catch (err) { setGalat(pesanError(err)); }
    setProses(false);
  }
  async function terapkan() {
    setProses(true); setGalat("");
    try {
      const h = await terapkanCsv(csv, nama);
      toast(`${h.diterapkan} produk diperbarui dari ${nama}.`);
      setCsv(null); setPrat(null); setNama(""); if (ref.current) ref.current.value = "";
      onSelesai();
    } catch (err) { setGalat(pesanError(err)); }
    setProses(false);
  }
  const r = prat?.ringkas;
  return (
    <div className="max-w-3xl space-y-4">
      <p>Perbarui banyak stok sekaligus. Unduh stok sekarang, ubah kolom <b>stok</b> di Excel atau Google Sheets, lalu unggah kembali. Semua baris diperiksa dulu. Bila ada satu baris salah, tidak ada stok yang berubah.</p>
      <div className="flex flex-wrap gap-2">
        <button onClick={() => unduhStokCsv().catch((e) => setGalat(pesanError(e)))} className={tombolBiasa}>1. Unduh stok sekarang</button>
        <label className={tombolUtama + " cursor-pointer"}>2. Pilih file CSV<input ref={ref} type="file" accept=".csv,text/csv" onChange={pilih} className="sr-only" /></label>
      </div>
      {galat && <p role="alert" className="rounded bg-habis-muda p-3 text-sm font-medium text-habis">{galat}</p>}
      {proses && !prat && <p className="text-sm text-baja" role="status">Memeriksa file...</p>}
      {prat && (
        <div className="rounded-xl border border-garis bg-white p-4">
          <p className="font-semibold">{nama}: {r.total} baris. {r.ubah} akan berubah, {r.sama} sama, {r.galat} salah.</p>
          <div className="mt-2 max-h-72 overflow-auto">
            <table className="w-full text-left text-sm">
              <thead><tr className="border-b border-garis"><th className="px-2 py-1">Baris</th><th className="px-2 py-1">Produk</th><th className="px-2 py-1">Hasil</th></tr></thead>
              <tbody>{prat.baris.filter((b) => b.hasil !== "sama").map((b) => (
                <tr key={b.baris} className="border-b border-garis/60"><td className="px-2 py-1">{b.baris}</td><td className="px-2 py-1">{b.nama || b.id}</td>
                  <td className={"px-2 py-1 " + (b.hasil === "galat" ? "font-medium text-habis" : "")}>{b.pesan}</td></tr>))}</tbody>
            </table>
            {r.ubah + r.galat === 0 && <p className="p-2 text-sm text-baja">Tidak ada perubahan di file ini.</p>}
          </div>
          <button onClick={terapkan} disabled={proses || r.galat > 0 || r.ubah === 0} className={tombolUtama + " mt-3"}>{proses ? "Menyimpan..." : `3. Terapkan ${r.ubah} perubahan`}</button>
          {r.galat > 0 && <p className="mt-2 text-sm text-habis">Perbaiki baris yang salah lalu unggah ulang.</p>}
        </div>
      )}
    </div>
  );
}
