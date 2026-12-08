import { kategoriProduk, kodeJenis } from "../lib/format.js";

const garis = { fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true };

/** Ikon produk. Freon = tabung gas dengan kode jenis (R32, R22, ...) di badannya; kabel = gulungan; pipa = pipa tembaga. */
export function IkonProduk({ jenis, nama, ukuran = 44 }) {
  const k = kategoriProduk({ product_type: jenis, name: nama });
  if (k === "Freon") {
    const kode = kodeJenis(jenis || nama);
    const fs = kode.length > 4 ? 7 : kode.length > 3 ? 8 : 9;
    return (
      <svg viewBox="0 0 48 48" width={ukuran} height={ukuran} aria-hidden className="shrink-0">
        <rect x="19" y="2.5" width="10" height="5" rx="1.5" fill="#5a7080" />
        <rect x="21.5" y="7" width="5" height="4" fill="#5a7080" />
        <rect x="11.5" y="10.5" width="25" height="35" rx="9" fill="#e1ebef" stroke="#1f4358" strokeWidth="2" />
        <rect x="11.5" y="21" width="25" height="13" fill="#1f4358" />
        <text x="24" y="30.4" textAnchor="middle" fontSize={fs} fontWeight="800" fill="#fff" fontFamily="system-ui, sans-serif">{kode || "AC"}</text>
      </svg>
    );
  }
  if (k === "Kabel") {
    return (
      <svg viewBox="0 0 48 48" width={ukuran} height={ukuran} aria-hidden className="shrink-0">
        <rect x="6" y="9" width="7" height="30" rx="2.5" fill="#1f4358" />
        <rect x="35" y="9" width="7" height="30" rx="2.5" fill="#1f4358" />
        <rect x="13" y="13" width="22" height="22" fill="#e1ebef" stroke="#1f4358" strokeWidth="2" />
        <path d="M13 19h22M13 24h22M13 29h22" stroke="#1f4358" strokeWidth="2.2" />
        <path d="M35 24c4 0 4 9 9 9" fill="none" stroke="#0d2b3a" strokeWidth="2" strokeLinecap="round" />
      </svg>
    );
  }
  if (k === "Pipa") {
    return (
      <svg viewBox="0 0 48 48" width={ukuran} height={ukuran} aria-hidden className="shrink-0">
        <path d="M5 33h24a9 9 0 0 0 9-9V9" fill="none" stroke="#a8622b" strokeWidth="7" strokeLinecap="round" />
        <path d="M5 33h24a9 9 0 0 0 9-9V9" fill="none" stroke="#d99a62" strokeWidth="2" strokeLinecap="round" />
        <path d="M5 42h30" stroke="#a8622b" strokeWidth="3.5" strokeLinecap="round" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 48 48" width={ukuran} height={ukuran} aria-hidden className="shrink-0">
      <path d="M8 15l16-8 16 8v18l-16 8-16-8z" fill="#e1ebef" stroke="#1f4358" strokeWidth="2" strokeLinejoin="round" />
      <path d="M8 15l16 8 16-8M24 23v18" stroke="#1f4358" strokeWidth="2" fill="none" />
    </svg>
  );
}

/** Ikon status stok: centang (tersedia), segitiga (tinggal sedikit), silang (habis). */
export function IkonStatus({ status, className = "h-5 w-5" }) {
  if (status === "Habis")
    return (<svg viewBox="0 0 24 24" className={className + " shrink-0"} aria-hidden><circle cx="12" cy="12" r="10" fill="currentColor" /><path d="M8.5 8.5l7 7M15.5 8.5l-7 7" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" /></svg>);
  if (status === "Rendah")
    return (<svg viewBox="0 0 24 24" className={className + " shrink-0"} aria-hidden><path d="M12 2.8c.5 0 1 .3 1.3.8l8.4 14.6c.6 1-.1 2.3-1.3 2.3H3.6c-1.2 0-1.9-1.3-1.3-2.3l8.4-14.6c.3-.5.8-.8 1.3-.8z" fill="currentColor" /><path d="M12 9v5" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" /><circle cx="12" cy="17" r="1.3" fill="#fff" /></svg>);
  return (<svg viewBox="0 0 24 24" className={className + " shrink-0"} aria-hidden><circle cx="12" cy="12" r="10" fill="currentColor" /><path d="M7.5 12.5l3.2 3.2 5.8-6.4" fill="none" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" /></svg>);
}

export const IkonCari = ({ className = "h-5 w-5" }) => <svg viewBox="0 0 24 24" className={className + " shrink-0"} {...garis}><circle cx="11" cy="11" r="6.5" /><path d="M16 16l4.5 4.5" /></svg>;
export const IkonChat = ({ className = "h-5 w-5" }) => <svg viewBox="0 0 24 24" className={className + " shrink-0"} {...garis}><path d="M5 5h14a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-7l-4.5 3.5V17H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2z" /></svg>;
export const IkonDaftar = ({ className = "h-6 w-6" }) => <svg viewBox="0 0 24 24" className={className + " shrink-0"} {...garis}><path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01" /></svg>;
export const IkonPeriksa = ({ className = "h-6 w-6" }) => <svg viewBox="0 0 24 24" className={className + " shrink-0"} {...garis}><rect x="3.5" y="3.5" width="17" height="17" rx="3" /><path d="M8 12.5l3 3 5-6" /></svg>;
export const IkonKunci = ({ className = "h-5 w-5" }) => <svg viewBox="0 0 24 24" className={className + " shrink-0"} {...garis}><rect x="5" y="10.5" width="14" height="10" rx="2" /><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" /></svg>;
export const Salju = ({ className = "h-6 w-6" }) => <svg viewBox="0 0 24 24" className={className + " shrink-0"} fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden><path d="M12 3v18M4.2 7.5l15.6 9M4.2 16.5l15.6-9" /></svg>;

const dasarLama = { viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true };
export function IkonKategori({ nama, className = "h-6 w-6" }) {
  const k = className + " shrink-0";
  switch (nama) {
    case "Freon": return <svg {...dasarLama} className={k}><path d="M9 3h6M10 3v2M14 3v2" /><rect x="7" y="5" width="10" height="16" rx="3" /><path d="M7 11h10" /></svg>;
    case "Kabel": return <svg {...dasarLama} className={k}><circle cx="12" cy="12" r="8" /><circle cx="12" cy="12" r="3" /><path d="M12 4v2M12 18v2M4 12h2M18 12h2" /></svg>;
    case "Pipa": return <svg {...dasarLama} className={k}><path d="M3 9h12a3 3 0 0 1 3 3v3" /><path d="M3 13h8a1 1 0 0 1 1 1v6" /><path d="M16 15h4M17 18h2" /></svg>;
    case "Semua": return <svg {...dasarLama} className={k}><rect x="4" y="4" width="7" height="7" rx="1.5" /><rect x="13" y="4" width="7" height="7" rx="1.5" /><rect x="4" y="13" width="7" height="7" rx="1.5" /><rect x="13" y="13" width="7" height="7" rx="1.5" /></svg>;
    default: return <svg {...dasarLama} className={k}><path d="M4 8l8-4 8 4v8l-8 4-8-4z" /><path d="M4 8l8 4 8-4M12 12v8" /></svg>;
  }
}
export const IkonPanah = ({ className = "h-5 w-5" }) => <svg {...dasarLama} className={className + " shrink-0"}><path d="M9 6l6 6-6 6" /></svg>;
export const IkonKatalog = ({ className = "h-6 w-6" }) => <svg {...dasarLama} className={className + " shrink-0"}><path d="M4 6h16M4 12h16M4 18h10" /></svg>;

export function IkonDasbor({ className = "h-6 w-6" }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M4 20V10M10 20V4M16 20v-8M22 20H2" />
    </svg>
  );
}
