// Mengisi atribut produk baru dari nama yang diketik pemilik.
// Jenis produk ditebak oleh model pengenal (API /recognize). Atribut lain dicocokkan dengan
// produk yang sudah ada di toko supaya penulisannya konsisten (mis. "Chemours", "Ecer").
const KEMASAN = ["ecer", "can", "tabung", "kaleng"];
const SATUAN_KEMASAN = { ecer: "per kg", can: "per can", tabung: "per tabung", kaleng: "per kaleng" };
const norm = (s) => String(s || "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

export function isiOtomatis(nama, jenisModel, semua) {
  const t = " " + norm(nama) + " ";
  const hasil = {};

  const jenis = jenisModel && jenisModel !== "Di luar cakupan" ? jenisModel : "";
  if (jenis) hasil.jenis = jenis;

  const mirip = jenis ? semua.filter((p) => p.product_type === jenis) : [];
  const kat = (mirip[0] || {}).category;
  if (kat) hasil.kategori = kat;

  // merek: cocokkan dengan merek yang sudah dipakai toko (yang terpanjang lebih dulu)
  const mereks = [...new Set(semua.map((p) => p.brand))].filter((b) => b && b !== "Tanpa merek").sort((a, b) => b.length - a.length);
  const merek = mereks.find((m) => t.includes(" " + norm(m) + " "));
  if (merek) hasil.merek = merek;

  // kemasan: kata kunci pada nama, jika tidak ada pakai Ecer untuk freon, Tidak berlaku untuk kabel dan pipa
  const k = KEMASAN.find((x) => t.includes(" " + x + " "));
  if (k) hasil.kemasan = k[0].toUpperCase() + k.slice(1);
  else if (kat && /freon/i.test(kat)) hasil.kemasan = "Ecer";
  else if (kat) hasil.kemasan = "Tidak berlaku";

  // satuan harga: ikuti produk toko dengan jenis dan kemasan sama, jika tidak ada tebak dari kemasan atau jenis
  const sama = mirip.find((p) => p.packaging.toLowerCase() === (hasil.kemasan || "").toLowerCase());
  if (sama) hasil.satuan = sama.price_unit;
  else if (k) hasil.satuan = SATUAN_KEMASAN[k];
  else if (/kabel|pipa/i.test(jenis)) hasil.satuan = "per meter";
  else if (kat && /freon/i.test(kat)) hasil.satuan = "per kg";

  return hasil;
}
