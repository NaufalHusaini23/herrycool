import { useEffect, useMemo, useState, Fragment } from "react";
import { Link, useParams } from "react-router-dom";
import { getExplain } from "../api.js";
import { useAsync } from "../lib/useAsync.js";
import { fmtRupiah } from "../lib/format.js";
import StatusStok from "../components/StatusStok.jsx";
import { Memuat, Gagal } from "../components/Keadaan.jsx";
import FotoProduk from "../components/FotoProduk.jsx";
import { IkonChat } from "../components/Ikon.jsx";
import { bukaChat } from "../lib/chat.js";

/** Teks penjelasan dengan penanda [n] diubah menjadi tautan ke daftar sumber. */
function TeksBersumber({ teks }) {
  const bagian = teks.split(/(\[\d+(?:,\s*\d+)*\])/g);
  return (
    <p className="text-[1.05rem] leading-relaxed">
      {bagian.map((b, i) => {
        const m = b.match(/^\[(\d+(?:,\s*\d+)*)\]$/);
        if (!m) return <Fragment key={i}>{b}</Fragment>;
        const nomor = m[1].split(",").map((x) => x.trim());
        return (
          <sup key={i} className="ml-0.5 whitespace-nowrap text-xs font-semibold">
            {nomor.map((n, j) => (
              <Fragment key={n}>
                {j > 0 && ","}
                <a href={`#sumber-${n}`} className="text-tembaga-tua underline decoration-dotted">{n}</a>
              </Fragment>
            ))}
          </sup>
        );
      })}
    </p>
  );
}

export default function Produk() {
  const { id } = useParams();
  const { data, error, loading, lambat, ulang } = useAsync(() => getExplain(id), [id]);

  return (
    <div>
      <Link to="/" className="text-sm font-medium text-tembaga-tua hover:underline">‹ Kembali ke katalog</Link>
      <div className="mt-4">
        {loading && <Memuat lambat={lambat} baris={4} />}
        {error && <Gagal pesan={error} onUlang={ulang} />}
        {data && <Isi data={data} />}
      </div>
    </div>
  );
}

function Isi({ data }) {
  const p = data.product;
  const adaSumber = data.sources?.length > 0;
  const [chatGagal, setChatGagal] = useState(false);
  useEffect(() => () => { window.HerryCoolChat?.setProductId(null); }, []);
  const tanya = () => setChatGagal(!bukaChat(p.id));
  return (
    <article className="space-y-8">
      <header className="flex flex-col gap-5 rounded-xl border border-garis bg-white p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
          <FotoProduk produk={p} ukuran={150} className="shrink-0 rounded-xl" />
          <div>
          <h1 className="text-3xl font-bold sm:text-5xl">{p.name}</h1>
          <p className="mt-1 text-baja">{p.brand}{p.packaging && p.packaging !== "Tidak berlaku" ? ` · kemasan ${p.packaging}` : ""}</p>
          <p className="mt-3 text-3xl font-semibold">
            {fmtRupiah(p.price_rp)} <span className="text-base font-normal text-baja">{p.price_unit}</span>
          </p>
          </div>
        </div>
        <div className="flex items-center gap-4 sm:flex-col sm:items-end sm:gap-2">
          <StatusStok produk={p} />
          <button onClick={tanya} className="inline-flex items-center gap-2 rounded-md bg-tembaga px-4 py-2.5 text-sm font-semibold text-white hover:bg-tembaga-tua">
            <IkonChat className="h-4 w-4" />Tanya soal produk ini
          </button>
          {chatGagal && <p role="alert" className="text-sm text-habis">Chat belum bisa dibuka. Periksa server API.</p>}
        </div>
      </header>

      <Rekomendasi data={data} />

      <section aria-labelledby="h-penjelasan">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 id="h-penjelasan" className="text-2xl font-semibold">Penjelasan singkat</h2>
          {data.explanation_source === "ai" ? (
            <span className="text-sm text-baja">Ditulis oleh AI dari data kasir dan fakta bersumber di bawah</span>
          ) : (
            <span className="rounded-md bg-rendah-muda px-2 py-0.5 text-sm font-medium text-rendah">Ringkasan dari data kasir (penjelasan AI sedang tidak tersedia)</span>
          )}
        </div>
        <div className="mt-3 rounded-xl border border-garis bg-white p-5">
          <TeksBersumber teks={data.explanation} />
        </div>
      </section>

      <TabelFakta baris={data.comparison_table} sumber={data.sources} />

      {adaSumber && (
        <section aria-labelledby="h-sumber">
          <h2 id="h-sumber" className="text-2xl font-semibold">Sumber</h2>
          <ol className="mt-3 space-y-2">
            {data.sources.map((s) => (
              <li key={s.n} id={`sumber-${s.n}`} className="scroll-mt-4 flex gap-3 rounded-lg border border-garis bg-white p-3">
                <span className="font-display text-xl font-bold text-tembaga-tua">[{s.n}]</span>
                <span className="min-w-0 text-sm">
                  {s.url ? (
                    <a href={s.url} target="_blank" rel="noopener noreferrer" className="font-medium text-tinta underline decoration-tembaga underline-offset-2 break-words">{s.label}</a>
                  ) : (<span className="font-medium">{s.label}</span>)}
                  <span className="block text-baja">
                    {s.level === "A" ? "Sumber resmi" : "Sumber sekunder (kurang kuat dibanding sumber resmi)"}
                  </span>
                </span>
              </li>
            ))}
          </ol>
        </section>
      )}
    </article>
  );
}

const WARNA_TAG = {
  "Lebih murah": "bg-aman-muda text-aman",
  "Stok lebih banyak": "bg-aman-muda text-aman",
  "Pengganti dari toko": "bg-rendah-muda text-rendah",
};

function Rekomendasi({ data }) {
  const p = data.product;
  const habis = p.stock_status === "Habis";
  // API lama belum punya "recommendations": pakai daftar pengganti saja
  const daftar = data.recommendations ?? (data.replacements || []).map((r) => ({ product: r, tag: "Pengganti dari toko", reasons: [] }));
  if (!daftar.length && !habis) return null;
  return (
    <section aria-labelledby="h-rekom">
      <h2 id="h-rekom" className="text-2xl font-semibold">
        {habis ? "Barang ini sedang habis. Ini pilihan penggantinya" : "Pilihan lain yang mirip"}
      </h2>
      {daftar.length === 0 ? (
        <p className="mt-2 rounded-lg border border-garis bg-white p-4 text-baja">
          {data.replacement_message || "Belum ada pengganti yang tersedia."} Hubungi toko untuk pesanan khusus.
        </p>
      ) : (
        <>
          <div className="mt-3 grid gap-3 md:grid-cols-2">
            {daftar.map((r) => (
              <article key={r.product.id} className="kartu flex flex-col rounded-xl border border-garis bg-white p-4">
                <span className={"w-fit rounded-md px-2 py-0.5 text-sm font-semibold " + (WARNA_TAG[r.tag] || "bg-embun text-tinta-2")}>{r.tag}</span>
                <Link to={`/produk/${r.product.id}`} className="mt-2 font-display text-xl font-semibold leading-tight hover:text-tembaga-tua">{r.product.name}</Link>
                <p className="text-sm text-baja">{r.product.brand}{r.product.packaging ? ` · ${r.product.packaging}` : ""}</p>
                <p className="mt-1 text-xl font-semibold">{fmtRupiah(r.product.price_rp)} <span className="text-sm font-normal text-baja">{r.product.price_unit}</span></p>
                {r.reasons.length > 0 && (
                  <div className="mt-3 border-t border-garis pt-3">
                    <p className="text-sm font-semibold">Kenapa kami sarankan</p>
                    <ul className="mt-1.5 list-disc space-y-1 pl-5 text-sm text-tinta-2">
                      {r.reasons.map((a, k) => <li key={k}>{a}</li>)}
                    </ul>
                  </div>
                )}
                <Link to={`/produk/${r.product.id}`} className="mt-3 pt-1 text-sm font-semibold text-tembaga-tua hover:underline">Lihat produk ini</Link>
              </article>
            ))}
          </div>
          <p className="mt-3 rounded-md bg-embun p-3 text-sm text-baja">
            {data.recommendation_note || "Isi kemasan bisa berbeda antarproduk. Tanyakan ke toko sebelum membeli."}
          </p>
        </>
      )}
    </section>
  );
}

function TabelFakta({ baris, sumber }) {
  const [scope, setScope] = useState("Semua");
  const [semua, setSemua] = useState(false);
  const scopes = useMemo(() => ["Semua", ...Array.from(new Set(baris.map((b) => b.scope)))], [baris]);
  const terlihat = baris.filter((b) => scope === "Semua" || b.scope === scope);
  const dipotong = semua ? terlihat : terlihat.slice(0, 8);

  if (!baris.length) {
    return (
      <section aria-labelledby="h-fakta">
        <h2 id="h-fakta" className="text-2xl font-semibold">Fakta teknis</h2>
        <p className="mt-2 rounded-lg border border-garis bg-white p-4 text-baja">Belum ada fakta bersumber untuk produk ini.</p>
      </section>
    );
  }
  return (
    <section aria-labelledby="h-fakta">
      <h2 id="h-fakta" className="text-2xl font-semibold">Fakta teknis dan nama dagang</h2>
      <p className="mt-1 text-sm text-baja">
        &ldquo;Semua merek&rdquo; adalah sifat jenis zat atau standarnya, bukan keunggulan produk toko. Data tidak memuat penilaian kualitas antarmerek.
      </p>
      {scopes.length > 2 && (
        <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Filter merek">
          {scopes.map((s) => (
            <button key={s} aria-pressed={scope === s} onClick={() => { setScope(s); setSemua(false); }}
              className={"rounded-full border px-3 py-1 text-sm font-medium " + (scope === s ? "border-tinta bg-tinta text-white" : "border-garis bg-white hover:border-tembaga")}>
              {s}
            </button>
          ))}
        </div>
      )}
      <ul className="mt-3 divide-y divide-garis rounded-xl border border-garis bg-white sm:hidden">
        {dipotong.map((b, i) => (
          <li key={i} className="px-4 py-3 text-sm">
            <p className="text-baja">{b.attribute} <span className="text-xs">({b.scope})</span></p>
            <p className="mt-0.5 font-medium">
              {b.value}{" "}
              <a href={`#sumber-${b.source}`} className="font-semibold text-tembaga-tua underline decoration-dotted">[{b.source}]</a>
              {b.level === "B" && <span className="ml-1.5 text-xs font-normal text-rendah">sekunder</span>}
            </p>
          </li>
        ))}
      </ul>
      <div className="mt-3 hidden overflow-x-auto rounded-xl border border-garis bg-white sm:block">
        <table className="w-full text-left text-sm">
          <caption className="sr-only">Fakta bersumber</caption>
          <thead className="bg-embun text-baja">
            <tr>
              <th scope="col" className="px-4 py-2.5 font-medium">Merek atau nama dagang</th>
              <th scope="col" className="px-4 py-2.5 font-medium">Atribut</th>
              <th scope="col" className="px-4 py-2.5 font-medium">Nilai</th>
              <th scope="col" className="px-4 py-2.5 font-medium">Sumber</th>
            </tr>
          </thead>
          <tbody>
            {dipotong.map((b, i) => (
              <tr key={i} className="border-t border-garis align-top">
                <td className="px-4 py-2.5">{b.scope}</td>
                <td className="px-4 py-2.5">{b.attribute}</td>
                <td className="px-4 py-2.5 font-medium">{b.value}</td>
                <td className="px-4 py-2.5 whitespace-nowrap">
                  <a href={`#sumber-${b.source}`} className="font-semibold text-tembaga-tua underline decoration-dotted">[{b.source}]</a>
                  {b.level === "B" && <span className="ml-1.5 text-xs text-rendah">sekunder</span>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {terlihat.length > 8 && (
        <button onClick={() => setSemua((v) => !v)} className="mt-3 text-sm font-medium text-tembaga-tua hover:underline">
          {semua ? "Tampilkan lebih sedikit" : `Tampilkan semua ${terlihat.length} baris`}
        </button>
      )}
    </section>
  );
}
