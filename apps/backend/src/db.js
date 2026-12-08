const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const Database = require("better-sqlite3");
const bcrypt = require("bcryptjs");
const cfg = require("./config");

fs.mkdirSync(path.dirname(cfg.dbPath), { recursive: true });
const db = new Database(cfg.dbPath);
db.pragma("journal_mode = WAL");
db.pragma("foreign_keys = ON");

db.exec(`
CREATE TABLE IF NOT EXISTS meta (key TEXT PRIMARY KEY, value TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  username TEXT NOT NULL UNIQUE COLLATE NOCASE,
  nama TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('owner','staff')),
  aktif INTEGER NOT NULL DEFAULT 1,
  dibuat TEXT NOT NULL,
  login_terakhir TEXT
);
CREATE TABLE IF NOT EXISTS products (
  id TEXT PRIMARY KEY,
  nama TEXT NOT NULL,
  jenis TEXT NOT NULL,
  kategori TEXT NOT NULL,
  kemasan TEXT NOT NULL,
  merek TEXT NOT NULL,
  harga_rp INTEGER NOT NULL CHECK (harga_rp >= 0),
  satuan_harga TEXT NOT NULL,
  stok REAL NOT NULL CHECK (stok >= 0),
  batas_rendah REAL,
  pengganti TEXT NOT NULL DEFAULT '[]',
  sumber TEXT NOT NULL DEFAULT '',
  ukuran TEXT,
  diubah TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS stock_log (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  waktu TEXT NOT NULL,
  product_id TEXT NOT NULL,
  product_nama TEXT NOT NULL,
  user_id INTEGER,
  username TEXT NOT NULL,
  mode TEXT NOT NULL,
  jumlah REAL NOT NULL,
  stok_sebelum REAL NOT NULL,
  stok_sesudah REAL NOT NULL,
  catatan TEXT NOT NULL DEFAULT ''
);
CREATE TABLE IF NOT EXISTS audit_log (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  waktu TEXT NOT NULL,
  username TEXT NOT NULL,
  aksi TEXT NOT NULL,
  detail TEXT NOT NULL DEFAULT ''
);
CREATE TABLE IF NOT EXISTS inference_log (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  waktu TEXT NOT NULL,
  aksi TEXT NOT NULL,
  teks TEXT NOT NULL,
  hasil TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS ix_stock_log_waktu ON stock_log (waktu DESC);
CREATE INDEX IF NOT EXISTS ix_inference_waktu ON inference_log (waktu DESC);
`);

// Foto produk (unggahan pemilik) disimpan di database; kolom ditambahkan otomatis pada database lama.
{
  const kolom = db.prepare("PRAGMA table_info(products)").all().map((c) => c.name);
  if (!kolom.includes("foto_ver")) {
    db.exec("ALTER TABLE products ADD COLUMN foto_ver INTEGER NOT NULL DEFAULT 0");
    db.exec("ALTER TABLE products ADD COLUMN foto_mime TEXT");
    db.exec("ALTER TABLE products ADD COLUMN foto_data BLOB");
  }
}
// Kolom tanpa foto_data: jangan memuat isi gambar saat membaca daftar produk
const KOLOM = "id,nama,jenis,kategori,kemasan,merek,harga_rp,satuan_harga,stok,batas_rendah,pengganti,sumber,ukuran,diubah,foto_ver";

const sekarang = () => new Date().toISOString();

// ---------- versi data: berubah setiap produk berubah, dipakai untuk sinkron ke FastAPI
function versi() {
  const r = db.prepare("SELECT value FROM meta WHERE key='versi'").get();
  return r ? r.value : "0";
}
function naikkanVersi() {
  const baru = String(parseInt(versi(), 10) + 1);
  db.prepare("INSERT INTO meta(key,value) VALUES('versi',?) ON CONFLICT(key) DO UPDATE SET value=excluded.value").run(baru);
  return baru;
}

// ---------- status stok
function hitungStatus(stok, batas) {
  if (stok <= 0) return "Habis";
  if (batas !== null && batas !== undefined && stok <= batas) return "Rendah";
  return "Normal";
}
const satuanStok = (satuanHarga) => satuanHarga.replace(/^per /, "");

function bentukPublik(r) {
  return {
    id: r.id,
    name: r.nama,
    price_rp: r.harga_rp,
    price_unit: r.satuan_harga,
    stock: r.stok,
    stock_unit: satuanStok(r.satuan_harga),
    stock_status: hitungStatus(r.stok, r.batas_rendah),
    brand: r.merek,
    packaging: r.kemasan,
    product_type: r.jenis,
    image_url: r.foto_ver > 0 ? `/api/v1/products/${r.id}/image?v=${r.foto_ver}` : null,
  };
}
function bentukAdmin(r) {
  return {
    ...bentukPublik(r),
    category: r.kategori,
    low_threshold: r.batas_rendah,
    replacements: JSON.parse(r.pengganti),
    updated_at: r.diubah,
  };
}
// bentuk yang diterima FastAPI (sama dengan products.json)
function bentukSinkron(r) {
  return {
    id: r.id, nama: r.nama, jenis: r.jenis, kategori: r.kategori, kemasan: r.kemasan, merek: r.merek,
    harga_rp: r.harga_rp, satuan_harga: r.satuan_harga, stok: r.stok,
    status_stok: hitungStatus(r.stok, r.batas_rendah),
    pengganti: JSON.parse(r.pengganti), sumber: r.sumber, ukuran: r.ukuran,
  };
}

const semuaProduk = () => db.prepare(`SELECT ${KOLOM} FROM products ORDER BY nama COLLATE NOCASE`).all();
const produkById = (id) => db.prepare(`SELECT ${KOLOM} FROM products WHERE id=?`).get(id);
const fotoById = (id) => db.prepare("SELECT foto_mime AS mime, foto_data AS data, foto_ver AS ver FROM products WHERE id=?").get(id);
function simpanFoto(id, mime, data) {
  db.prepare("UPDATE products SET foto_mime=?, foto_data=?, foto_ver=foto_ver+1, diubah=? WHERE id=?").run(mime, data, sekarang(), id);
}
function hapusFoto(id) {
  db.prepare("UPDATE products SET foto_mime=NULL, foto_data=NULL, foto_ver=0, diubah=? WHERE id=?").run(sekarang(), id);
}

function idBaru() {
  const baris = db.prepare("SELECT id FROM products").all();
  const maks = baris.reduce((m, r) => Math.max(m, parseInt(String(r.id).replace(/\D/g, ""), 10) || 0), 0);
  return "P" + String(maks + 1).padStart(3, "0");
}

function catat(username, aksi, detail = "") {
  db.prepare("INSERT INTO audit_log(waktu,username,aksi,detail) VALUES(?,?,?,?)").run(sekarang(), username, aksi, detail);
}

// ---------- data awal
function isiAwal() {
  if (db.prepare("SELECT COUNT(*) n FROM products").get().n === 0) {
    const awal = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "data", "produk_awal.json"), "utf8"));
    const ins = db.prepare(`INSERT INTO products(id,nama,jenis,kategori,kemasan,merek,harga_rp,satuan_harga,stok,batas_rendah,pengganti,sumber,ukuran,diubah)
      VALUES(@id,@nama,@jenis,@kategori,@kemasan,@merek,@harga_rp,@satuan_harga,@stok,@batas_rendah,@pengganti,@sumber,@ukuran,@diubah)`);
    db.transaction(() => {
      for (const p of awal) {
        ins.run({
          ...p,
          // batas "menipis" tidak ada di data kasir: produk yang sudah berstatus Rendah diberi batas = stok sekarang
          batas_rendah: p.status_stok === "Rendah" ? p.stok : null,
          pengganti: JSON.stringify(p.pengganti || []),
          sumber: p.sumber || "", ukuran: p.ukuran ?? null, diubah: sekarang(),
        });
      }
      naikkanVersi();
    })();
    console.log(`[db] ${awal.length} produk awal dimuat dari data/produk_awal.json`);
  }
  if (db.prepare("SELECT COUNT(*) n FROM users").get().n === 0) {
    const adaSandi = !!cfg.ownerPassword;
    const sandi = cfg.ownerPassword || crypto.randomBytes(9).toString("base64url");
    db.prepare("INSERT INTO users(username,nama,password_hash,role,aktif,dibuat) VALUES(?,?,?,?,1,?)")
      .run(cfg.ownerUsername, "Pemilik Toko", bcrypt.hashSync(sandi, 10), "owner", sekarang());
    console.log(`[db] Akun pemilik dibuat: ${cfg.ownerUsername}`);
    if (!adaSandi) console.log(`[db] Kata sandi sementara (hanya tampil sekali, segera ganti): ${sandi}`);
  }
}
isiAwal();

module.exports = {
  db, sekarang, versi, naikkanVersi, hitungStatus, bentukPublik, bentukAdmin, bentukSinkron,
  semuaProduk, produkById, fotoById, simpanFoto, hapusFoto, idBaru, catat,
};
