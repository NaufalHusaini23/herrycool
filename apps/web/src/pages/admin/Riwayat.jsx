import { stockLog } from "../../api.js";
import { useAsync } from "../../lib/useAsync.js";
import { fmtAngka, fmtWaktu } from "../../lib/format.js";
import { Memuat, Gagal, Kosong } from "../../components/Keadaan.jsx";

const MODE = { tambah: "Barang masuk", kurangi: "Barang keluar", atur: "Hitung ulang", awal: "Stok awal" };

export default function Riwayat() {
  const { data, error, loading, lambat, ulang } = useAsync(() => stockLog(150), []);
  return (
    <div>
      <h2 className="text-xl font-bold">Riwayat perubahan stok</h2>
      <p className="mt-1 text-sm text-baja">Setiap perubahan stok tercatat: siapa, kapan, dan berapa. Catatan ini tidak bisa diubah dari website.</p>
      <div className="mt-4">
        {loading && <Memuat lambat={lambat} />}
        {error && <Gagal pesan={error} onUlang={ulang} />}
        {data && (data.length === 0 ? <Kosong judul="Belum ada perubahan stok" isi="Perubahan stok yang dilakukan lewat menu Stok akan muncul di sini." /> : (
          <div className="overflow-x-auto rounded-md border border-garis bg-white">
            <table className="w-full min-w-[40rem] text-left text-sm">
              <thead className="bg-latar text-baja"><tr>
                <th className="px-3 py-2.5 font-semibold">Waktu</th><th className="px-3 py-2.5 font-semibold">Produk</th><th className="px-3 py-2.5 font-semibold">Perubahan</th>
                <th className="px-3 py-2.5 font-semibold">Stok</th><th className="px-3 py-2.5 font-semibold">Oleh</th><th className="px-3 py-2.5 font-semibold">Catatan</th>
              </tr></thead>
              <tbody>
                {data.map((r) => (
                  <tr key={r.id} className="border-t border-garis align-top">
                    <td className="whitespace-nowrap px-3 py-2.5">{fmtWaktu(r.waktu)}</td>
                    <td className="px-3 py-2.5 font-semibold">{r.product_nama}</td>
                    <td className="whitespace-nowrap px-3 py-2.5"><span className={r.jumlah >= 0 ? "font-bold text-aman" : "font-bold text-habis"}>{r.jumlah >= 0 ? "+" : ""}{fmtAngka(r.jumlah)}</span> <span className="text-baja">({MODE[r.mode] || r.mode})</span></td>
                    <td className="whitespace-nowrap px-3 py-2.5">{fmtAngka(r.stok_sebelum)} → <span className="font-semibold">{fmtAngka(r.stok_sesudah)}</span></td>
                    <td className="px-3 py-2.5">{r.username}</td>
                    <td className="px-3 py-2.5 text-baja">{r.catatan || "-"}</td>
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
