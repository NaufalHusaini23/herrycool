const express = require("express");
const bcrypt = require("bcryptjs");
const rateLimit = require("express-rate-limit");
const { db, sekarang, catat } = require("../db");
const { periksa } = require("../validasi");
const { buatToken, wajibMasuk } = require("../auth");
const { Galat } = require("../galat");

const router = express.Router();

// Batasi percobaan masuk yang gagal: 10 kali per 15 menit per alamat IP
const batasLogin = rateLimit({
  windowMs: 15 * 60 * 1000, limit: 10, skipSuccessfulRequests: true, standardHeaders: true, legacyHeaders: false,
  message: { detail: "Terlalu banyak percobaan masuk yang gagal. Coba lagi 15 menit lagi." },
});

const HASH_PALSU = bcrypt.hashSync("tidak-dipakai", 10); // supaya waktu respons sama walau username tidak ada

router.post("/login", batasLogin, periksa("login"), (req, res) => {
  const { username, password } = req.body;
  const u = db.prepare("SELECT * FROM users WHERE username=?").get(username);
  const cocok = bcrypt.compareSync(password, u ? u.password_hash : HASH_PALSU);
  if (!u || !cocok || !u.aktif) throw new Galat(401, "Username atau kata sandi salah.");
  db.prepare("UPDATE users SET login_terakhir=? WHERE id=?").run(sekarang(), u.id);
  res.json({ token: buatToken(u), user: { id: u.id, username: u.username, nama: u.nama, role: u.role } });
});

router.get("/me", wajibMasuk, (req, res) => res.json({ user: req.user }));

router.post("/ganti-password", wajibMasuk, periksa("gantiPassword"), (req, res) => {
  const u = db.prepare("SELECT * FROM users WHERE id=?").get(req.user.id);
  if (!bcrypt.compareSync(req.body.lama, u.password_hash)) throw new Galat(401, "Kata sandi lama salah.");
  db.prepare("UPDATE users SET password_hash=? WHERE id=?").run(bcrypt.hashSync(req.body.baru, 10), u.id);
  catat(u.username, "ganti_password");
  res.json({ ok: true });
});

module.exports = router;
