const jwt = require("jsonwebtoken");
const cfg = require("./config");
const { db } = require("./db");

function buatToken(user) {
  return jwt.sign({ sub: user.id, role: user.role }, cfg.jwtSecret, { expiresIn: cfg.jwtExpires });
}

/** Wajib masuk. Tanda masuk dikirim lewat header Authorization: Bearer <token>. Status akun dicek ke database tiap permintaan. */
function wajibMasuk(req, res, next) {
  const h = req.headers.authorization || "";
  const token = h.startsWith("Bearer ") ? h.slice(7) : "";
  if (!token) return res.status(401).json({ detail: "Silakan masuk dulu." });
  try {
    const p = jwt.verify(token, cfg.jwtSecret);
    const u = db.prepare("SELECT id, username, nama, role, aktif FROM users WHERE id=?").get(p.sub);
    if (!u || !u.aktif) return res.status(401).json({ detail: "Akun tidak aktif. Hubungi pemilik toko." });
    req.user = u;
    next();
  } catch {
    return res.status(401).json({ detail: "Sesi habis. Silakan masuk lagi." });
  }
}

function wajibPemilik(req, res, next) {
  if (req.user.role !== "owner") return res.status(403).json({ detail: "Hanya pemilik toko yang boleh melakukan ini." });
  next();
}

/** Masuk bersifat opsional: bila tanda masuk valid, req.user terisi; bila tidak, permintaan tetap berjalan sebagai pengunjung. */
function masukOpsional(req, res, next) {
  const h = req.headers.authorization || "";
  if (h.startsWith("Bearer ")) {
    try {
      const p = jwt.verify(h.slice(7), cfg.jwtSecret);
      const u = db.prepare("SELECT id, username, nama, role, aktif FROM users WHERE id=?").get(p.sub);
      if (u && u.aktif) req.user = u;
    } catch { /* anggap pengunjung biasa */ }
  }
  next();
}

module.exports = { buatToken, wajibMasuk, wajibPemilik, masukOpsional };
