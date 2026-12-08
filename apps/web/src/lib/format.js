const rupiah = new Intl.NumberFormat("id-ID");
const angka = new Intl.NumberFormat("id-ID", { maximumFractionDigits: 2 });

export const fmtRupiah = (n) => "Rp" + rupiah.format(n);
export const fmtAngka = (n) => angka.format(n);
export const fmtWaktu = (iso) => {
  try {
    return new Date(iso).toLocaleString("id-ID", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
  } catch { return iso; }
};

/** Kelompok besar untuk saringan: Freon, Kabel, Pipa. */
export function kategoriProduk(p) {
  const t = p.product_type || p.name || "";
  if (/^freon/i.test(t)) return "Freon";
  if (/^kabel/i.test(t)) return "Kabel";
  if (/^pipa/i.test(t)) return "Pipa";
  return t.split(" ")[0] || "Lainnya";
}

/** Kode pada badan tabung, mis. "Freon R32" -> "R32". */
export const kodeJenis = (jenis = "") => (jenis.match(/R\s?\d+[a-z]?/i)?.[0] || "").replace(/\s/g, "").toUpperCase().replace(/A$/, "a");

export const STATUS = {
  Normal: { teks: "Tersedia", kelas: "text-aman", latar: "bg-aman-muda", batas: "border-l-aman" },
  Rendah: { teks: "Tinggal sedikit", kelas: "text-rendah", latar: "bg-rendah-muda", batas: "border-l-[#d9a21b]" },
  Habis: { teks: "Habis", kelas: "text-habis", latar: "bg-habis-muda", batas: "border-l-habis" },
};
export const infoStatus = (s) => STATUS[s] || STATUS.Normal;
