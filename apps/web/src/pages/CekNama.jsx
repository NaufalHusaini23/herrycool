import { useState } from "react";
import { recognize, compare, pesanError } from "../api.js";
import { Gagal } from "../components/Keadaan.jsx";

const CONTOH = ["Jual Freon R 32 Chemours", "hfc134a a-gas", "kabel nym 3x1.5 supreme", "Lem daktip merk Saeki"];
const LABEL_RELEVANSI = {
  sama_persis: { teks: "Paling sepadan", kelas: "bg-aman-muda text-aman" },
  jenis_sama: { teks: "Jenis sama", kelas: "bg-rendah-muda text-rendah" },
  beda_jenis: { teks: "Jenis berbeda", kelas: "bg-habis-muda text-habis" },
};
const JENIS_DIKENAL = "Freon R11, R22, R32, R134a, R404a, kabel NYM, dan pipa AC tembaga";

export default function CekNama() {
  const [teks, setTeks] = useState("");
  const [proses, setProses] = useState(false);
  const [hasil, setHasil] = useState(null);
  const [error, setError] = useState(null);

  async function kirim(nilai) {
    const t = (nilai ?? teks).trim();
    if (!t) { setError("Ketik dulu nama produk yang ingin dicek."); setHasil(null); return; }
    setTeks(t); setProses(true); setError(null); setHasil(null);
    try {
      const r = await recognize(t);
      let banding = null, bandingGagal = null;
      if (r.in_scope) {
        try { banding = await compare(t, 5); } catch (e) { bandingGagal = pesanError(e); }
      }
      setHasil({ r, banding, bandingGagal });
    } catch (e) {
      setError(pesanError(e));
    } finally {
      setProses(false);
    }
  }

  return (
    <div>
      <h1 className="text-4xl font-bold sm:text-5xl">Cek nama produk</h1>
      <p className="mt-2 max-w-2xl text-baja">
        Nama barang di nota atau chat pelanggan sering berbeda-beda. Ketik apa adanya, lalu kami kenali jenisnya dan carikan produk yang mirip.
      </p>

      <form onSubmit={(e) => { e.preventDefault(); kirim(); }} className="mt-6 space-y-3">
        <label htmlFor="nama" className="block font-medium">Nama produk</label>
        <input id="nama" value={teks} onChange={(e) => setTeks(e.target.value)} maxLength={300}
          placeholder="Contoh: Jual Freon R 32 Chemours"
          className="w-full rounded-xl border border-garis bg-white px-4 py-3.5 text-lg" />
        <div className="flex flex-wrap items-center gap-2">
          <button type="submit" disabled={proses}
            className="rounded-md bg-tembaga px-6 py-3 text-lg font-semibold text-white hover:bg-tembaga-tua disabled:opacity-60">
            {proses ? "Memeriksa..." : "Cek sekarang"}
          </button>
          <span className="text-sm text-baja">atau coba contoh:</span>
          {CONTOH.map((c) => (
            <button key={c} type="button" onClick={() => kirim(c)} disabled={proses}
              className="rounded-full border border-garis bg-white px-3.5 py-1.5 text-sm hover:border-tembaga disabled:opacity-60">{c}</button>
          ))}
        </div>
      </form>

      <div className="mt-6" aria-live="polite">
        {proses && <div role="status"><div className="kerangka h-36" aria-hidden /><p className="mt-2 text-sm text-baja">Sedang membaca nama produk...</p></div>}
        {error && <Gagal pesan={error} />}
        {hasil && <Hasil {...hasil} />}
      </div>
    </div>
  );
}

function Hasil({ r, banding, bandingGagal }) {
  const persen = Math.round(r.confidence * 100);
  return (
    <div className="space-y-6">
      <section className="rounded-xl border border-garis bg-white p-5" aria-labelledby="h-jenis">
        <h2 id="h-jenis" className="text-lg font-semibold text-baja">{r.in_scope ? "Sepertinya ini:" : "Hasil pengecekan"}</h2>
        <p className="mt-1 font-display text-4xl font-bold">{r.in_scope ? r.product_type : "Bukan produk yang dikenali toko"}</p>
        <div className="mt-3 flex items-center gap-3">
          <div className="h-2.5 w-full max-w-xs overflow-hidden rounded-full bg-embun" aria-hidden>
            <div className="h-full bg-tembaga" style={{ width: `${persen}%` }} />
          </div>
          <span className="text-sm font-medium">{persen >= 85 ? "Sangat yakin" : persen >= 60 ? "Cukup yakin" : "Kurang yakin"} ({persen}%)</span>
        </div>
        {!r.in_scope && (
          <p className="mt-3 text-sm text-baja">Toko ini menjual {JENIS_DIKENAL}. Nama yang dimasukkan tidak mirip salah satunya.</p>
        )}
        {r.low_confidence && (
          <p className="mt-3 rounded-md bg-rendah-muda p-2.5 text-sm text-rendah">
            Kami kurang yakin dengan tebakan ini. Periksa lagi nama barangnya sebelum dipakai.
          </p>
        )}
        {r.top.length > 1 && (
          <p className="mt-3 text-sm text-baja">
            Kemungkinan lain: {r.top.slice(1).map((t) => `${t.label} (${Math.round(t.probability * 100)}%)`).join(", ")}
          </p>
        )}
      </section>

      {r.in_scope && (
        <section aria-labelledby="h-banding">
          <h2 id="h-banding" className="text-2xl font-semibold">Produk yang mirip</h2>
          {bandingGagal && <div className="mt-3"><Gagal pesan={bandingGagal} /></div>}
          {banding && (
            <>
              <ul className="mt-3 space-y-2">
                {banding.results.map((b) => {
                  const l = LABEL_RELEVANSI[b.estimated_relevance];
                  return (
                    <li key={b.id} className="flex flex-wrap items-start justify-between gap-2 rounded-lg border border-garis bg-white p-3">
                      <div>
                        <p className="font-medium">{b.name}</p>
                        <p className="text-sm text-baja">Merek {b.brand} · kemasan {b.packaging}</p>
                        {b.reasons?.length > 0 && (
                          <ul className="mt-1 list-disc space-y-0.5 pl-5 text-sm text-tinta-2">{b.reasons.map((a, i) => <li key={i}>{a}</li>)}</ul>
                        )}
                      </div>
                      <span className={`rounded-md px-2 py-0.5 text-sm font-medium ${l.kelas}`}>{l.teks}</span>
                    </li>
                  );
                })}
              </ul>
              <p className="mt-3 rounded-md bg-embun p-3 text-sm text-baja">
                Contoh pembanding ini berasal dari data buatan tim, bukan produk nyata di pasar. Jangan dipakai sebagai fakta harga atau ketersediaan.
              </p>
            </>
          )}
        </section>
      )}
    </div>
  );
}
