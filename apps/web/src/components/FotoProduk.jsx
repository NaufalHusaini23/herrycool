import { useState } from "react";
import { BASE } from "../api.js";
import { kategoriProduk, kodeJenis } from "../lib/format.js";

// Warna badan tabung mengikuti kebiasaan kode warna refrigeran, supaya cepat dikenali dari jauh.
const WARNA_FREON = { R32: "#2e8b6a", R22: "#4f9ab8", R134A: "#3b6fb0", R410A: "#c76b8a", R11: "#8a6bb0", R404A: "#d17a2c", R407C: "#9a7b3a", R600A: "#b5443a" };
const LATAR = { Freon: ["#eaf3f6", "#d3e5ec"], Kabel: ["#f1f1ec", "#e0e0d5"], Pipa: ["#f8efe6", "#efd9c4"], Lain: ["#edf3f5", "#d9e6eb"] };

function Freon({ p }) {
  const kode = kodeJenis(p.product_type || p.name);
  const warna = WARNA_FREON[kode.toUpperCase()] || "#1f4358";
  const kem = (p.packaging || "").toLowerCase();
  const merek = p.brand && p.brand !== "Tanpa merek" ? p.brand : "";
  // bentuk menurut kemasan: tabung tinggi, can sedang, kaleng pendek, ecer kecil
  const B = { tabung: { x: 70, y: 40, w: 60, h: 130 }, can: { x: 62, y: 62, w: 76, h: 108 }, kaleng: { x: 72, y: 96, w: 56, h: 74 }, ecer: { x: 76, y: 74, w: 48, h: 96 } }[kem] || { x: 66, y: 60, w: 68, h: 110 };
  const fs = kode.length > 4 ? 12 : 15;
  const tinggiBand = Math.min(34, B.h * 0.3);
  const yBand = B.y + B.h * 0.4;
  return (
    <g>
      <ellipse cx="100" cy="172" rx={B.w * 0.62} ry="6" fill="#0d2b3a" opacity=".14" />
      {(kem === "tabung" || kem === "can" || !kem) && (<>
        <rect x="92" y={B.y - 20} width="16" height="14" rx="3" fill="#5a7080" />
        <rect x="85" y={B.y - 10} width="30" height="9" rx="3" fill="#7f95a3" />
      </>)}
      <rect x={B.x} y={B.y} width={B.w} height={B.h} rx={kem === "kaleng" ? 8 : 20} fill={warna} />
      <rect x={B.x + 6} y={B.y + 6} width="7" height={B.h - 12} rx="3.5" fill="#fff" opacity=".28" />
      <rect x={B.x} y={yBand} width={B.w} height={tinggiBand} fill="#fff" opacity=".94" />
      <text x="100" y={yBand + tinggiBand * 0.64} textAnchor="middle" fontSize={fs} fontWeight="800" fill="#0d2b3a" fontFamily="Barlow Semi Condensed, Arial Narrow, sans-serif">{kode || "AC"}</text>
      {merek && <text x="100" y={B.y + B.h - 10} textAnchor="middle" fontSize="8.5" fontWeight="700" fill="#fff" opacity=".92" fontFamily="Public Sans, sans-serif">{merek.length > 11 ? merek.slice(0, 10) + "." : merek}</text>}
      {kem === "ecer" && <rect x="118" y="52" width="38" height="16" rx="8" fill="#b8672a" />}
      {kem === "ecer" && <text x="137" y="63.5" textAnchor="middle" fontSize="8.5" fontWeight="800" fill="#fff">ECER</text>}
    </g>
  );
}

function Kabel({ p }) {
  const m = (p.name.match(/\d+\s?x\s?[\d.,]+/i) || [""])[0].replace(/\s/g, "");
  return (
    <g>
      <ellipse cx="100" cy="170" rx="62" ry="7" fill="#0d2b3a" opacity=".14" />
      <rect x="42" y="52" width="14" height="112" rx="5" fill="#1f4358" />
      <rect x="144" y="52" width="14" height="112" rx="5" fill="#1f4358" />
      <rect x="56" y="66" width="88" height="84" fill="#d8ddd0" />
      {[0, 1, 2, 3, 4, 5].map((i) => <rect key={i} x="56" y={70 + i * 13} width="88" height="8" rx="4" fill="#2f2f2f" opacity={i % 2 ? 0.88 : 1} />)}
      <path d="M144 120c18 0 14 34 38 34" fill="none" stroke="#2f2f2f" strokeWidth="7" strokeLinecap="round" />
      <path d="M182 154h6" stroke="#c9302c" strokeWidth="4" strokeLinecap="round" />
      <path d="M178 154h4" stroke="#1d5fa6" strokeWidth="4" strokeLinecap="round" opacity="0" />
      {m && <><rect x="70" y="100" width="60" height="20" rx="4" fill="#fff" opacity=".95" /><text x="100" y="114" textAnchor="middle" fontSize="12" fontWeight="800" fill="#0d2b3a" fontFamily="Barlow Semi Condensed, Arial Narrow, sans-serif">{m}</text></>}
    </g>
  );
}

function Pipa() {
  return (
    <g>
      <ellipse cx="100" cy="170" rx="66" ry="7" fill="#0d2b3a" opacity=".14" />
      {[0, 1, 2].map((i) => (<g key={i}>
        <ellipse cx="100" cy={118 + i * 4} rx={56 - i * 9} ry={34 - i * 6} fill="none" stroke="#9a5424" strokeWidth="10" />
        <ellipse cx="100" cy={116 + i * 4} rx={56 - i * 9} ry={34 - i * 6} fill="none" stroke="#d99a62" strokeWidth="3.5" />
      </g>))}
      <path d="M156 118c18 0 22-30 22-48" fill="none" stroke="#9a5424" strokeWidth="10" strokeLinecap="round" />
      <path d="M156 116c18 0 22-30 22-48" fill="none" stroke="#d99a62" strokeWidth="3.5" strokeLinecap="round" />
      <path d="M44 130c-18 6-20 26-8 30" fill="none" stroke="#9a5424" strokeWidth="10" strokeLinecap="round" />
    </g>
  );
}

/**
 * Gambar produk. Memakai foto unggahan pemilik bila ada (image_url dari backend);
 * jika belum ada atau gagal dimuat, memakai ilustrasi sesuai jenis barang.
 * Ilustrasi hanya gambaran bentuk barang, bukan foto barang yang dijual.
 */
export default function FotoProduk({ produk, className = "", ukuran }) {
  const [rusak, setRusak] = useState(false);
  const k = kategoriProduk(produk);
  const [a, b] = LATAR[k] || LATAR.Lain;
  const adaFoto = !!produk.image_url && !rusak;
  const gaya = ukuran ? { width: ukuran, height: ukuran } : undefined;
  const id = "g" + String(produk.id || produk.name).replace(/\W/g, "");
  return (
    <div className={"relative aspect-square overflow-hidden " + className} style={gaya}>
      {adaFoto ? (
        <img src={BASE + produk.image_url} alt={`Foto ${produk.name}`} loading="lazy" onError={() => setRusak(true)} className="h-full w-full object-cover" />
      ) : (
        <svg viewBox="0 0 200 200" role="img" aria-label={`Ilustrasi ${produk.name}`} className="h-full w-full">
          <defs><linearGradient id={id} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor={a} /><stop offset="1" stopColor={b} /></linearGradient></defs>
          <rect width="200" height="200" fill={`url(#${id})`} />
          {k === "Freon" ? <Freon p={produk} /> : k === "Kabel" ? <Kabel p={produk} /> : k === "Pipa" ? <Pipa /> : <rect x="60" y="70" width="80" height="80" rx="8" fill="#7f95a3" />}
        </svg>
      )}
    </div>
  );
}
