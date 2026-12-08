// Membuat .env dengan rahasia acak. Jalankan: npm run buat-env
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const tujuan = path.join(__dirname, "..", ".env");
if (fs.existsSync(tujuan)) {
  console.log(".env sudah ada, tidak ditimpa. Hapus dulu kalau ingin membuat ulang.");
  process.exit(0);
}
const acak = (n) => crypto.randomBytes(n).toString("hex");
const sandi = crypto.randomBytes(9).toString("base64url");
const syncToken = acak(16);
const isi = fs
  .readFileSync(path.join(__dirname, "..", ".env.example"), "utf8")
  .replace(/^JWT_SECRET=.*$/m, `JWT_SECRET=${acak(32)}`)
  .replace(/^SYNC_TOKEN=.*$/m, `SYNC_TOKEN=${syncToken}`)
  .replace(/^OWNER_PASSWORD=.*$/m, `OWNER_PASSWORD=${sandi}`);
fs.writeFileSync(tujuan, isi);
console.log(".env dibuat.\n");
console.log("Akun pemilik   : pemilik");
console.log(`Kata sandi     : ${sandi}   (simpan, lalu ganti di menu Akun setelah masuk)`);
console.log("\nTambahkan baris ini ke file .env milik FastAPI (folder chatbot_v1), lalu jalankan ulang FastAPI:");
console.log(`SYNC_TOKEN=${syncToken}`);
console.log("Jika API_TOKEN di FastAPI diisi, isi juga API_TOKEN di .env backend ini dengan nilai yang sama.");
