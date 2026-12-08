// Ringkasan bisnis untuk dasbor. Semua angka dihitung dari database (stok dan harga sungguhan),
// bukan data contoh. Pembagian per satuan menghindari membandingkan harga per kg dengan harga per kaleng.
const fs = require("fs");
const path = require("path");
const { db, semuaProduk, hitungStatus } = require("./db");

const bulat = (x) => Math.round(x * 100) / 100;
const unik = (arr) => [...new Set(arr)].sort((a, b) => a.localeCompare(b, "id"));

function filterProduk(semua, q) {
  return semua.filter((p) => {
    if (q.jenis && p.jenis !== q.jenis) return false;
    if (q.merek && p.merek !== q.merek) return false;
    if (q.kategori && p.kategori !== q.kategori) return false;
    if (q.status && hitungStatus(p.stok, p.batas_rendah) !== q.status) return false;
    return true;
  });
}

function bacaAnalisisDS() {
  try {
    return JSON.parse(fs.readFileSync(path.join(__dirname, "..", "data", "analisis_ds.json"), "utf8"));
  } catch {
    return null;
  }
}

function ringkasan(q = {}, { dalam = false } = {}) {
  const semua = semuaProduk();
  const daftar = filterProduk(semua, q);
  const status = (p) => hitungStatus(p.stok, p.batas_rendah);
  const hitung = { Normal: 0, Rendah: 0, Habis: 0 };
  daftar.forEach((p) => { hitung[status(p)]++; });

  // per jenis dan satuan harga
  const kelompok = new Map();
  for (const p of daftar) {
    const k = `${p.jenis}|${p.satuan_harga}`;
    if (!kelompok.has(k)) kelompok.set(k, { jenis: p.jenis, kategori: p.kategori, satuan: p.satuan_harga, produk: 0, tersedia: 0, harga: [] });
    const g = kelompok.get(k);
    g.produk++; if (status(p) !== "Habis") g.tersedia++;
    g.harga.push(p.harga_rp);
  }
  const per_jenis = [...kelompok.values()].map((g) => ({
    jenis: g.jenis, kategori: g.kategori, satuan: g.satuan, produk: g.produk, tersedia: g.tersedia,
    harga_min: Math.min(...g.harga), harga_maks: Math.max(...g.harga),
    harga_rata: Math.round(g.harga.reduce((a, b) => a + b, 0) / g.harga.length),
  })).sort((a, b) => a.kategori.localeCompare(b.kategori) || a.jenis.localeCompare(b.jenis, "id", { numeric: true }));

  const perKategori = {};
  daftar.forEach((p) => {
    const k = (perKategori[p.kategori] ||= { kategori: p.kategori, Normal: 0, Rendah: 0, Habis: 0 });
    k[status(p)]++;
  });

  // produk yang perlu perhatian, lengkap dengan pengganti yang masih ada stok
  const byId = new Map(semua.map((p) => [p.id, p]));
  const perlu_perhatian = daftar.filter((p) => status(p) !== "Normal").map((p) => {
    const pengganti = JSON.parse(p.pengganti).map((id) => byId.get(id)).filter((x) => x && x.stok > 0);
    return {
      id: p.id, nama: p.nama, status: status(p), stok: p.stok, satuan_stok: p.satuan_harga.replace(/^per /, ""),
      pengganti: pengganti.map((x) => ({ id: x.id, nama: x.nama })),
      tanpa_pengganti: status(p) === "Habis" && pengganti.length === 0,
    };
  }).sort((a, b) => (a.status === b.status ? a.nama.localeCompare(b.nama, "id") : a.status === "Habis" ? -1 : 1));

  const hasil = {
    sumber: "Database Herry Cool (harga dan stok dari POS, diperbarui lewat website)",
    filter_aktif: { jenis: q.jenis || null, merek: q.merek || null, kategori: q.kategori || null, status: q.status || null },
    pilihan_filter: {
      jenis: unik(semua.map((p) => p.jenis)), merek: unik(semua.map((p) => p.merek)),
      kategori: unik(semua.map((p) => p.kategori)), status: ["Normal", "Rendah", "Habis"],
    },
    ringkas: { produk: daftar.length, normal: hitung.Normal, rendah: hitung.Rendah, habis: hitung.Habis, jenis: unik(daftar.map((p) => p.jenis)).length },
    per_status: [{ status: "Normal", jumlah: hitung.Normal }, { status: "Rendah", jumlah: hitung.Rendah }, { status: "Habis", jumlah: hitung.Habis }],
    per_kategori: Object.values(perKategori),
    per_jenis,
    perlu_perhatian,
    analisis_ds: bacaAnalisisDS(),
  };

  if (dalam) {
    // Khusus pemilik dan staf: nilai persediaan (harga jual x stok, satuan stok sama dengan satuan harga) dan aktivitas
    const nilaiPerJenis = {};
    let total = 0;
    for (const p of daftar) {
      const n = p.harga_rp * p.stok;
      total += n; nilaiPerJenis[p.jenis] = (nilaiPerJenis[p.jenis] || 0) + n;
    }
    const mulai = new Date(Date.now() - 13 * 864e5).toISOString().slice(0, 10);
    const baris = db.prepare("SELECT substr(waktu,1,10) AS tgl, mode, COUNT(*) n FROM stock_log WHERE substr(waktu,1,10) >= ? GROUP BY tgl, mode").all(mulai);
    const aktivitas = [];
    for (let i = 13; i >= 0; i--) {
      const tgl = new Date(Date.now() - i * 864e5).toISOString().slice(0, 10);
      const d = { tanggal: tgl, tambah: 0, kurangi: 0, atur: 0 };
      baris.filter((r) => r.tgl === tgl).forEach((r) => { if (r.mode in d) d[r.mode] += r.n; else d.atur += r.n; });
      aktivitas.push(d);
    }
    const sering = db.prepare("SELECT product_id id, product_nama nama, COUNT(*) perubahan FROM stock_log WHERE substr(waktu,1,10) >= ? GROUP BY product_id ORDER BY perubahan DESC, nama LIMIT 5").all(mulai);
    hasil.dalam = {
      nilai_persediaan_rp: Math.round(total),
      catatan_nilai: "Perkiraan: harga jual dikali stok sekarang. Bukan modal dan bukan laba.",
      nilai_per_jenis: Object.entries(nilaiPerJenis).map(([jenis, nilai]) => ({ jenis, nilai: Math.round(nilai) })).sort((a, b) => b.nilai - a.nilai),
      aktivitas_14_hari: aktivitas,
      paling_sering_diubah: sering,
      produk_habis_tanpa_pengganti: perlu_perhatian.filter((x) => x.tanpa_pengganti).length,
    };
  }
  return hasil;
}

module.exports = { ringkasan, bulat };
