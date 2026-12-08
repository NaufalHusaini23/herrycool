const Joi = require("joi");

const teks = (min, max) => Joi.string().trim().min(min).max(max);
const idProduk = Joi.string().trim().pattern(/^[A-Za-z0-9_-]{1,20}$/);

const skema = {
  login: Joi.object({ username: teks(3, 40).required(), password: Joi.string().min(1).max(100).required() }),

  gantiPassword: Joi.object({ lama: Joi.string().min(1).max(100).required(), baru: Joi.string().min(8).max(100).required() }),

  stok: Joi.object({
    mode: Joi.string().valid("tambah", "kurangi", "atur").required(),
    jumlah: Joi.number().min(0).max(1000000).precision(2).required(),
    catatan: Joi.string().trim().max(200).allow("").default(""),
  }),

  produkBaru: Joi.object({
    nama: teks(3, 120).required(),
    jenis: teks(2, 60).required(),
    kategori: teks(2, 40).required(),
    kemasan: teks(2, 30).required(),
    merek: teks(1, 60).default("Tanpa merek"),
    harga_rp: Joi.number().integer().min(0).max(1000000000).required(),
    satuan_harga: Joi.string().trim().pattern(/^per [a-z]{2,15}$/).required(),
    stok: Joi.number().min(0).max(1000000).precision(2).default(0),
    batas_rendah: Joi.number().min(0).max(1000000).precision(2).allow(null).default(null),
    pengganti: Joi.array().items(idProduk).max(10).default([]),
  }),

  produkUbah: Joi.object({
    nama: teks(3, 120),
    merek: teks(1, 60),
    harga_rp: Joi.number().integer().min(0).max(1000000000),
    batas_rendah: Joi.number().min(0).max(1000000).precision(2).allow(null),
    pengganti: Joi.array().items(idProduk).max(10),
  }).min(1),

  userBaru: Joi.object({
    username: Joi.string().trim().lowercase().pattern(/^[a-z0-9._-]{3,30}$/).required()
      .messages({ "string.pattern.base": "username hanya boleh huruf kecil, angka, titik, garis bawah, atau strip (3 sampai 30 karakter)" }),
    nama: teks(2, 60).required(),
    password: Joi.string().min(8).max(100).required(),
  }),

  userUbah: Joi.object({ aktif: Joi.boolean(), password: Joi.string().min(8).max(100) }).min(1),

  impor: Joi.object({
    csv: Joi.string().min(5).max(200000).required().messages({ "string.max": "File CSV terlalu besar (maksimal sekitar 200 KB)." }),
    terapkan: Joi.boolean().default(false),
    nama_file: Joi.string().trim().max(80).allow("").default(""),
  }),

  dasbor: Joi.object({
    jenis: Joi.string().trim().max(60), merek: Joi.string().trim().max(60), kategori: Joi.string().trim().max(40),
    status: Joi.string().valid("Normal", "Rendah", "Habis"),
  }),

  recognize: Joi.object({ text: teks(1, 300).required() }),
  compare: Joi.object({ text: teks(1, 300).required(), top_k: Joi.number().integer().min(1).max(10).default(5) }),
  chat: Joi.object({
    message: teks(1, 1000).required(),
    history: Joi.array().items(Joi.object({
      role: Joi.string().valid("user", "assistant").required(),
      content: Joi.string().max(4000).required(),
    })).max(20).default([]),
    product_id: idProduk.allow(null),
  }),
};

/** Middleware: periksa req.body dengan skema, ganti dengan hasil yang sudah dibersihkan. */
function periksa(nama) {
  return (req, res, next) => {
    const { value, error } = skema[nama].validate(req.body ?? {}, { abortEarly: false, stripUnknown: true });
    if (error) {
      return res.status(422).json({ detail: error.details.map((d) => d.message.replace(/"/g, "'")).join("; ") });
    }
    req.body = value;
    next();
  };
}

/** Sama seperti periksa, tetapi untuk query string (GET). */
function periksaQuery(nama) {
  return (req, res, next) => {
    const { value, error } = skema[nama].validate(req.query ?? {}, { abortEarly: false, stripUnknown: true });
    if (error) return res.status(422).json({ detail: error.details.map((d) => d.message.replace(/"/g, "'")).join("; ") });
    req.query = value;
    next();
  };
}

module.exports = { periksa, periksaQuery };
