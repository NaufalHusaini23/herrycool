import { Link } from "react-router-dom";
import StatusStok from "./StatusStok.jsx";
import FotoProduk from "./FotoProduk.jsx";
import { fmtRupiah } from "../lib/format.js";

export default function KartuProduk({ produk }) {
  const habis = produk.stock_status === "Habis";
  return (
    <Link to={`/produk/${produk.id}`} className="kartu group flex flex-col overflow-hidden rounded-xl border border-garis bg-kertas">
      <FotoProduk produk={produk} className={habis ? "opacity-60 grayscale-[40%]" : ""} />
      <div className="flex flex-1 flex-col p-3.5">
        <h3 className="font-display text-lg font-semibold leading-tight group-hover:text-tembaga-tua">{produk.name}</h3>
        <p className="text-sm text-baja">{produk.brand}{produk.packaging && produk.packaging !== "Tidak berlaku" ? ` · ${produk.packaging}` : ""}</p>
        <p className="mt-2 text-lg font-semibold">
          {fmtRupiah(produk.price_rp)} <span className="text-sm font-normal text-baja">{produk.price_unit}</span>
        </p>
        <p className="mt-auto pt-2"><StatusStok produk={produk} /></p>
      </div>
    </Link>
  );
}
