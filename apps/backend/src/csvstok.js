// Impor dan ekspor stok lewat file CSV. Format: id_produk,stok (kolom lain diabaikan).
const { db, sekarang, naikkanVersi, semuaProduk, produkById, hitungStatus } = require("./db");
const { Galat } = require("./galat");

const bulat2 = (x) => Math.round(x * 100) / 100;

function pecahBaris(baris, pemisah) {
  const hasil = []; let sel = ""; let kutip = false;
  for (let i = 0; i < baris.length; i++) {
    const c = baris[i];
    if (kutip) {
      if (c === '"' && baris[i + 1] === '"') { sel += '"'; i++; } else if (c === '"') kutip = false; else sel += c;
    } else if (c === '"') kutip = true;
    else if (c === pemisah) { hasil.push(sel.trim()); sel = ""; } else sel += c;
  }
  hasil.push(sel.trim());
  return hasil;
}

function bacaCSV(teks) {
  const baris = teks.replace(/^﻿/, "").split(/\r?\n/).filter((b) => b.trim() !== "");
  if (baris.length < 2) throw new Galat(422, "File CSV kosong atau hanya berisi judul kolom.");
  const pemisah = (baris[0].match(/;/g) || []).length > (baris[0].match(/,/g) || []).length ? ";" : ",";
  const judul = pecahBaris(baris[0], pemisah).map((h) => h.toLowerCase());
  const iId = judul.indexOf("id_produk"), iStok = judul.indexOf("stok");
  if (iId < 0 || iStok < 0) throw new Galat(422, "Judul kolom harus memuat 'id_produk' dan 'stok'. Unduh contoh dari tombol Unduh stok.");
  if (baris.length - 1 > 500) throw new Galat(422, "Maksimal 500 baris per unggahan.");
  return baris.slice(1).map((b, i) => {
    const k = pecahBaris(b, pemisah);
    return { baris: i + 2, id: (k[iId] || "").trim(), mentah: (k[iStok] || "").trim() };
  });
}

/** Periksa isi CSV tanpa mengubah apa pun. Hasilnya dipakai untuk pratinjau dan penerapan. */
function pratinjau(teks) {
  const baris = bacaCSV(teks);
  const lihat = new Set();
  const hasil = baris.map((r) => {
    const p = produkById(r.id);
    const angka = r.mentah.replace(",", ".");
    const stok = Number(angka);
    const dasar = { baris: r.baris, id: r.id, nama: p ? p.nama : null, stok_sekarang: p ? p.stok : null, stok_baru: null };
    if (!r.id) return { ...dasar, hasil: "galat", pesan: "id_produk kosong." };
    if (!p) return { ...dasar, hasil: "galat", pesan: "Produk dengan id itu tidak ada." };
    if (lihat.has(r.id)) return { ...dasar, hasil: "galat", pesan: "id_produk muncul lebih dari sekali." };
    lihat.add(r.id);
    if (r.mentah === "" || !Number.isFinite(stok)) return { ...dasar, hasil: "galat", pesan: `Stok '${r.mentah}' bukan angka.` };
    if (stok < 0) return { ...dasar, hasil: "galat", pesan: "Stok tidak boleh negatif." };
    if (stok > 1000000) return { ...dasar, hasil: "galat", pesan: "Stok terlalu besar." };
    const baru = bulat2(stok);
    return { ...dasar, stok_baru: baru, hasil: baru === p.stok ? "sama" : "ubah", pesan: baru === p.stok ? "Tidak berubah." : `${p.stok} menjadi ${baru}.` };
  });
  return {
    baris: hasil,
    ringkas: { total: hasil.length, ubah: hasil.filter((x) => x.hasil === "ubah").length, sama: hasil.filter((x) => x.hasil === "sama").length, galat: hasil.filter((x) => x.hasil === "galat").length },
  };
}

/** Terapkan semua perubahan dalam satu transaksi. Satu baris galat membatalkan seluruh unggahan. */
function terapkan(teks, user, namaFile) {
  const p = pratinjau(teks);
  if (p.ringkas.galat > 0) throw new Galat(422, `Ada ${p.ringkas.galat} baris yang salah. Perbaiki file lalu unggah lagi. Belum ada stok yang diubah.`);
  const ubah = p.baris.filter((x) => x.hasil === "ubah");
  db.transaction(() => {
    for (const r of ubah) {
      const lama = produkById(r.id);
      db.prepare("UPDATE products SET stok=?, diubah=? WHERE id=?").run(r.stok_baru, sekarang(), r.id);
      db.prepare("INSERT INTO stock_log(waktu,product_id,product_nama,user_id,username,mode,jumlah,stok_sebelum,stok_sesudah,catatan) VALUES(?,?,?,?,?,?,?,?,?,?)")
        .run(sekarang(), r.id, lama.nama, user.id, user.username, "atur", bulat2(r.stok_baru - lama.stok), lama.stok, r.stok_baru, `Impor CSV${namaFile ? " " + namaFile : ""}`);
    }
    if (ubah.length) {
      db.prepare("INSERT INTO audit_log(waktu,username,aksi,detail) VALUES(?,?,?,?)").run(sekarang(), user.username, "impor_stok", `${ubah.length} produk diubah dari CSV`);
      naikkanVersi();
    }
  })();
  return { ...p, diterapkan: ubah.length };
}

function ekspor() {
  const q = (v) => (/[",;\n]/.test(String(v)) ? `"${String(v).replace(/"/g, '""')}"` : String(v));
  const baris = ["id_produk,nama,stok,satuan,status"];
  for (const p of semuaProduk()) baris.push([p.id, p.nama, p.stok, p.satuan_harga.replace(/^per /, ""), hitungStatus(p.stok, p.batas_rendah)].map(q).join(","));
  return baris.join("\n") + "\n";
}

module.exports = { pratinjau, terapkan, ekspor };
