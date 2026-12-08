const express = require("express");
const bcrypt = require("bcryptjs");
const {
  db, sekarang, naikkanVersi, semuaProduk, produkById, simpanFoto, hapusFoto, idBaru, catat, bentukAdmin,
} = require("../db");
const { periksa } = require("../validasi");
const csvstok = require("../csvstok");
const { wajibMasuk, wajibPemilik } = require("../auth");
const { sinkronkanLatar, status: statusSinkron } = require("../sinkron");
const { Galat } = require("../galat");

const router = express.Router();
router.use(wajibMasuk);

const bulat2 = (x) => Math.round(x * 100) / 100;
const batas = (q, def = 50, maks = 200) => Math.min(Math.max(parseInt(q, 10) || def, 1), maks);

router.get("/status", (req, res) => res.json({ sinkron: statusSinkron() }));

// ------------------------------------------------------------------ produk
router.get("/products", (req, res) => res.json(semuaProduk().map(bentukAdmin)));

function cekPengganti(ids, selfId) {
  for (const id of ids) {
    if (id === selfId) throw new Galat(422, "Produk tidak boleh menjadi penggantinya sendiri.");
    if (!produkById(id)) throw new Galat(422, `Produk pengganti ${id} tidak ada.`);
  }
}

// Tambah produk baru: hanya pemilik
router.post("/products", wajibPemilik, periksa("produkBaru"), (req, res) => {
  const b = req.body;
  cekPengganti(b.pengganti, null);
  const sama = db.prepare("SELECT id FROM products WHERE nama = ? COLLATE NOCASE").get(b.nama);
  if (sama) throw new Galat(409, `Produk dengan nama itu sudah ada (${sama.id}).`);
  const id = idBaru();
  db.transaction(() => {
    db.prepare(`INSERT INTO products(id,nama,jenis,kategori,kemasan,merek,harga_rp,satuan_harga,stok,batas_rendah,pengganti,sumber,ukuran,diubah)
      VALUES(?,?,?,?,?,?,?,?,?,?,?,?,NULL,?)`)
      .run(id, b.nama, b.jenis, b.kategori, b.kemasan, b.merek, b.harga_rp, b.satuan_harga, bulat2(b.stok), b.batas_rendah, JSON.stringify(b.pengganti), "Ditambahkan pemilik lewat website", sekarang());
    if (b.stok > 0) {
      db.prepare("INSERT INTO stock_log(waktu,product_id,product_nama,user_id,username,mode,jumlah,stok_sebelum,stok_sesudah,catatan) VALUES(?,?,?,?,?,?,?,?,?,?)")
        .run(sekarang(), id, b.nama, req.user.id, req.user.username, "awal", b.stok, 0, bulat2(b.stok), "Stok awal produk baru");
    }
    catat(req.user.username, "tambah_produk", `${id} ${b.nama}`);
    naikkanVersi();
  })();
  sinkronkanLatar();
  res.status(201).json(bentukAdmin(produkById(id)));
});

// Ubah harga, nama, merek, batas menipis, pengganti: hanya pemilik
router.patch("/products/:id", wajibPemilik, periksa("produkUbah"), (req, res) => {
  const lama = produkById(req.params.id);
  if (!lama) throw new Galat(404, "Produk tidak ditemukan.");
  const b = req.body;
  if (b.pengganti) cekPengganti(b.pengganti, lama.id);
  if (b.nama && b.nama.toLowerCase() !== lama.nama.toLowerCase()) {
    const sama = db.prepare("SELECT id FROM products WHERE nama = ? COLLATE NOCASE AND id <> ?").get(b.nama, lama.id);
    if (sama) throw new Galat(409, `Produk dengan nama itu sudah ada (${sama.id}).`);
  }
  const baru = {
    nama: b.nama ?? lama.nama,
    merek: b.merek ?? lama.merek,
    harga_rp: b.harga_rp ?? lama.harga_rp,
    batas_rendah: "batas_rendah" in b ? b.batas_rendah : lama.batas_rendah,
    pengganti: b.pengganti ? JSON.stringify(b.pengganti) : lama.pengganti,
  };
  const ubah = [];
  if (baru.harga_rp !== lama.harga_rp) ubah.push(`harga ${lama.harga_rp} -> ${baru.harga_rp}`);
  if (baru.nama !== lama.nama) ubah.push(`nama '${lama.nama}' -> '${baru.nama}'`);
  if (baru.merek !== lama.merek) ubah.push(`merek '${lama.merek}' -> '${baru.merek}'`);
  if (baru.batas_rendah !== lama.batas_rendah) ubah.push(`batas menipis ${lama.batas_rendah} -> ${baru.batas_rendah}`);
  if (baru.pengganti !== lama.pengganti) ubah.push("daftar pengganti");
  db.transaction(() => {
    db.prepare("UPDATE products SET nama=?, merek=?, harga_rp=?, batas_rendah=?, pengganti=?, diubah=? WHERE id=?")
      .run(baru.nama, baru.merek, baru.harga_rp, baru.batas_rendah, baru.pengganti, sekarang(), lama.id);
    if (ubah.length) { catat(req.user.username, "ubah_produk", `${lama.id}: ${ubah.join("; ")}`); naikkanVersi(); }
  })();
  if (ubah.length) sinkronkanLatar();
  res.json(bentukAdmin(produkById(lama.id)));
});

// ------------------------------------------------------------------ stok (pemilik dan staf)
router.post("/products/:id/stock", periksa("stok"), (req, res) => {
  const { mode, jumlah, catatan } = req.body;
  if (mode !== "atur" && jumlah <= 0) throw new Galat(422, "Jumlah harus lebih dari 0.");
  const hasil = db.transaction(() => {
    const p = produkById(req.params.id);
    if (!p) throw new Galat(404, "Produk tidak ditemukan.");
    const baru = bulat2(mode === "tambah" ? p.stok + jumlah : mode === "kurangi" ? p.stok - jumlah : jumlah);
    if (baru < 0) throw new Galat(422, `Stok tidak cukup. Stok sekarang ${p.stok}, tidak bisa dikurangi ${jumlah}.`);
    db.prepare("UPDATE products SET stok=?, diubah=? WHERE id=?").run(baru, sekarang(), p.id);
    db.prepare("INSERT INTO stock_log(waktu,product_id,product_nama,user_id,username,mode,jumlah,stok_sebelum,stok_sesudah,catatan) VALUES(?,?,?,?,?,?,?,?,?,?)")
      .run(sekarang(), p.id, p.nama, req.user.id, req.user.username, mode, bulat2(baru - p.stok), p.stok, baru, catatan);
    naikkanVersi();
    return produkById(p.id);
  })();
  sinkronkanLatar();
  res.json(bentukAdmin(hasil));
});

// ------------------------------------------------------------------ impor dan ekspor stok (CSV)
router.get("/stock/export", (req, res) => {
  res.set({ "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": 'attachment; filename="stok-herrycool.csv"' }).send(csvstok.ekspor());
});

// terapkan=false: hanya pratinjau (tidak mengubah apa pun). terapkan=true: ubah semua dalam satu transaksi.
router.post("/stock/import", periksa("impor"), (req, res) => {
  const { csv, terapkan, nama_file } = req.body;
  if (!terapkan) return res.json({ ...csvstok.pratinjau(csv), diterapkan: 0 });
  const hasil = csvstok.terapkan(csv, req.user, nama_file);
  if (hasil.diterapkan) sinkronkanLatar();
  res.json(hasil);
});

// ------------------------------------------------------------------ foto produk (pemilik)
const UKURAN_FOTO_MAKS = 1024 * 1024;
function jenisGambar(b) {
  if (b.length > 12 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "image/jpeg";
  if (b.length > 12 && b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "image/png";
  if (b.length > 12 && b.subarray(0, 4).toString() === "RIFF" && b.subarray(8, 12).toString() === "WEBP") return "image/webp";
  return null;
}
router.put("/products/:id/image", wajibPemilik,
  express.raw({ type: ["image/jpeg", "image/png", "image/webp"], limit: UKURAN_FOTO_MAKS }),
  (req, res) => {
    const p = produkById(req.params.id);
    if (!p) throw new Galat(404, "Produk tidak ditemukan.");
    if (!Buffer.isBuffer(req.body) || req.body.length === 0) throw new Galat(415, "Kirim file gambar JPG, PNG, atau WebP.");
    const mime = jenisGambar(req.body);
    if (!mime) throw new Galat(415, "Isi file bukan gambar JPG, PNG, atau WebP yang valid.");
    simpanFoto(p.id, mime, req.body);
    catat(req.user.username, "ubah_foto", `${p.id} ${p.nama}`);
    res.json(bentukAdmin(produkById(p.id)));
  });
router.delete("/products/:id/image", wajibPemilik, (req, res) => {
  const p = produkById(req.params.id);
  if (!p) throw new Galat(404, "Produk tidak ditemukan.");
  hapusFoto(p.id);
  catat(req.user.username, "hapus_foto", `${p.id} ${p.nama}`);
  res.json(bentukAdmin(produkById(p.id)));
});

router.get("/stock-log", (req, res) => {
  const n = batas(req.query.limit);
  const baris = req.query.product_id
    ? db.prepare("SELECT * FROM stock_log WHERE product_id=? ORDER BY id DESC LIMIT ?").all(String(req.query.product_id), n)
    : db.prepare("SELECT * FROM stock_log ORDER BY id DESC LIMIT ?").all(n);
  res.json(baris);
});

router.get("/inference-log", (req, res) => {
  const baris = db.prepare("SELECT * FROM inference_log ORDER BY id DESC LIMIT ?").all(batas(req.query.limit));
  res.json(baris.map((r) => ({ ...r, hasil: JSON.parse(r.hasil) })));
});

router.get("/audit-log", wajibPemilik, (req, res) => {
  res.json(db.prepare("SELECT * FROM audit_log ORDER BY id DESC LIMIT ?").all(batas(req.query.limit)));
});

// ------------------------------------------------------------------ akun (hanya pemilik)
const bentukUser = (u) => ({ id: u.id, username: u.username, nama: u.nama, role: u.role, aktif: !!u.aktif, dibuat: u.dibuat, login_terakhir: u.login_terakhir });

router.get("/users", wajibPemilik, (req, res) => {
  res.json(db.prepare("SELECT * FROM users ORDER BY role DESC, id").all().map(bentukUser));
});

// Tidak ada pendaftaran terbuka: hanya pemilik yang bisa membuat akun staf.
router.post("/users", wajibPemilik, periksa("userBaru"), (req, res) => {
  const b = req.body;
  if (db.prepare("SELECT 1 FROM users WHERE username=?").get(b.username)) throw new Galat(409, "Username itu sudah dipakai.");
  const r = db.prepare("INSERT INTO users(username,nama,password_hash,role,aktif,dibuat) VALUES(?,?,?,?,1,?)")
    .run(b.username, b.nama, bcrypt.hashSync(b.password, 10), "staff", sekarang());
  catat(req.user.username, "buat_akun", b.username);
  res.status(201).json(bentukUser(db.prepare("SELECT * FROM users WHERE id=?").get(r.lastInsertRowid)));
});

router.patch("/users/:id", wajibPemilik, periksa("userUbah"), (req, res) => {
  const u = db.prepare("SELECT * FROM users WHERE id=?").get(parseInt(req.params.id, 10));
  if (!u) throw new Galat(404, "Akun tidak ditemukan.");
  if (u.role === "owner" && "aktif" in req.body) throw new Galat(422, "Akun pemilik tidak bisa dinonaktifkan.");
  if (u.id === req.user.id && req.body.aktif === false) throw new Galat(422, "Anda tidak bisa menonaktifkan akun sendiri.");
  if ("aktif" in req.body) { db.prepare("UPDATE users SET aktif=? WHERE id=?").run(req.body.aktif ? 1 : 0, u.id); catat(req.user.username, req.body.aktif ? "aktifkan_akun" : "nonaktifkan_akun", u.username); }
  if (req.body.password) { db.prepare("UPDATE users SET password_hash=? WHERE id=?").run(bcrypt.hashSync(req.body.password, 10), u.id); catat(req.user.username, "reset_password", u.username); }
  res.json(bentukUser(db.prepare("SELECT * FROM users WHERE id=?").get(u.id)));
});

module.exports = router;
