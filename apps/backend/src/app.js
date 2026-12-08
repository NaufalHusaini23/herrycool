const express = require("express");
require("express-async-errors"); // Express 4 tidak menangkap galat async sendiri
const helmet = require("helmet");
const cors = require("cors");
const rateLimit = require("express-rate-limit");
const cfg = require("./config");
const publik = require("./routes/publik");
const auth = require("./routes/auth");
const admin = require("./routes/admin");
const docs = require("./docs");

const app = express();
app.set("trust proxy", 1); // di belakang proxy (Render, Vercel): ambil IP pengunjung yang asli
// CORP cross-origin: website di alamat lain perlu memuat chatbot-widget.js dari sini
app.use(helmet({ crossOriginResourcePolicy: { policy: "cross-origin" }, contentSecurityPolicy: false }));
app.use(cors({
  origin(origin, cb) {
    if (!origin || cfg.origins.includes("*") || cfg.origins.includes(origin)) return cb(null, true);
    cb(null, false); // tidak diizinkan: browser yang memblokir
  },
  allowedHeaders: ["Content-Type", "Authorization"],
  methods: ["GET", "POST", "PATCH", "PUT", "DELETE", "OPTIONS"],
}));
// Impor CSV butuh batas lebih besar dari permintaan biasa; harus dipasang sebelum parser umum
app.use("/api/v1/admin/stock/import", express.json({ limit: "300kb" }));
app.use(express.json({ limit: "50kb" }));
app.use(rateLimit({ windowMs: 60 * 1000, limit: 240, standardHeaders: true, legacyHeaders: false, message: { detail: "Terlalu banyak permintaan. Coba lagi sebentar." } }));

// Versi API ada di alamat (/api/v1/...), mengikuti konvensi RESTful
app.use("/api/v1/docs", docs);
app.use("/api/v1/auth", auth);
app.use("/api/v1/admin", admin);
app.use("/api/v1", publik);

app.use((req, res) => res.status(404).json({ detail: "Alamat tidak ditemukan." }));
app.use((err, req, res, next) => {
  if (err.type === "entity.parse.failed") return res.status(400).json({ detail: "Isi permintaan bukan JSON yang valid." });
  if (err.type === "entity.too.large") return res.status(413).json({ detail: "Permintaan terlalu besar." });
  const status = err.status || 500;
  if (status >= 500 && status !== 502) console.error(err);
  res.status(status).json({ detail: status === 500 ? "Terjadi kesalahan di server." : err.message });
});

module.exports = app;
