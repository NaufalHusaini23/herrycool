import { IkonStatus } from "./Ikon.jsx";
import { infoStatus, fmtAngka } from "../lib/format.js";

/** Status stok dengan ikon + kata (+ jumlah). Tidak mengandalkan warna saja. */
export default function StatusStok({ produk, jumlah = true }) {
  const s = infoStatus(produk.stock_status);
  return (
    <span className={`inline-flex items-center gap-1.5 font-semibold ${s.kelas}`}>
      <IkonStatus status={produk.stock_status} />
      <span>{s.teks}</span>
      {jumlah && produk.stock_status !== "Habis" && (
        <span className="font-normal text-baja">({fmtAngka(produk.stock)} {produk.stock_unit})</span>
      )}
    </span>
  );
}
