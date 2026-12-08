import { inferenceLog } from "../../api.js";
import { useAsync } from "../../lib/useAsync.js";
import { fmtWaktu } from "../../lib/format.js";
import { Memuat, Gagal, Kosong } from "../../components/Keadaan.jsx";

function ringkas(r) {
  const h = r.hasil;
  if (r.aksi === "recognize") return `${h.jenis} (${Math.round(h.keyakinan * 100)}%)${h.dalam_cakupan ? "" : ", di luar cakupan"}`;
  return (h.teratas || []).map((x) => x.nama).join("; ");
}

export default function Pengecekan() {
  const { data, error, loading, lambat, ulang } = useAsync(() => inferenceLog(150), []);
  return (
    <div>
      <h2 className="text-xl font-bold">Riwayat pengecekan nama produk</h2>
      <p className="mt-1 text-sm text-baja">Teks yang diketik pengunjung di halaman Cek nama produk beserta tebakan model. Berguna untuk melihat nama-nama yang sering dipakai pelanggan. Tidak menyimpan identitas pengunjung.</p>
      <div className="mt-4">
        {loading && <Memuat lambat={lambat} />}
        {error && <Gagal pesan={error} onUlang={ulang} />}
        {data && (data.length === 0 ? <Kosong judul="Belum ada pengecekan" isi="Riwayat muncul setelah ada yang memakai halaman Cek nama produk." /> : (
          <div className="overflow-x-auto rounded-md border border-garis bg-white">
            <table className="w-full min-w-[36rem] text-left text-sm">
              <thead className="bg-latar text-baja"><tr><th className="px-3 py-2.5 font-semibold">Waktu</th><th className="px-3 py-2.5 font-semibold">Fitur</th><th className="px-3 py-2.5 font-semibold">Teks yang diketik</th><th className="px-3 py-2.5 font-semibold">Hasil model</th></tr></thead>
              <tbody>
                {data.map((r) => (
                  <tr key={r.id} className="border-t border-garis align-top">
                    <td className="whitespace-nowrap px-3 py-2.5">{fmtWaktu(r.waktu)}</td>
                    <td className="px-3 py-2.5">{r.aksi === "recognize" ? "Kenali jenis" : "Cari pembanding"}</td>
                    <td className="px-3 py-2.5 font-semibold">{r.teks}</td>
                    <td className="px-3 py-2.5 text-baja">{ringkas(r)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ))}
      </div>
    </div>
  );
}
