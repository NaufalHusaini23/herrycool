const path = require("path");
require("dotenv").config({ path: path.join(__dirname, "..", ".env") });
const crypto = require("crypto");

const env = process.env;
const produksi = env.NODE_ENV === "production";

let jwtSecret = env.JWT_SECRET || "";
if (!jwtSecret) {
  if (produksi) throw new Error("JWT_SECRET wajib diisi saat NODE_ENV=production.");
  jwtSecret = crypto.randomBytes(32).toString("hex");
  console.warn("[peringatan] JWT_SECRET kosong: dibuat acak sementara, semua orang harus masuk ulang tiap server dimulai ulang. Jalankan: npm run buat-env");
}

module.exports = {
  produksi,
  port: parseInt(env.PORT, 10) || 4000,
  dbPath: path.resolve(path.join(__dirname, ".."), env.DB_PATH || "./data/herrycool.db"),
  fastapiUrl: (env.FASTAPI_URL || "http://127.0.0.1:8000").replace(/\/+$/, ""),
  apiToken: env.API_TOKEN || "",
  syncToken: env.SYNC_TOKEN || "",
  jwtSecret,
  jwtExpires: env.JWT_EXPIRES || "8h",
  origins: (env.ALLOWED_ORIGINS || (produksi ? "" : "*")).split(",").map((s) => s.trim()).filter(Boolean),
  ownerUsername: (env.OWNER_USERNAME || "pemilik").toLowerCase(),
  ownerPassword: env.OWNER_PASSWORD || "",
  telegramToken: env.TELEGRAM_BOT_TOKEN || "",
  telegramApi: (env.TELEGRAM_API_BASE || "https://api.telegram.org").replace(/\/+$/, ""),
  telegramPollDetik: parseInt(env.TELEGRAM_POLL_DETIK, 10) >= 0 ? parseInt(env.TELEGRAM_POLL_DETIK, 10) : 25,
};
