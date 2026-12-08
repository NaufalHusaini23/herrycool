const app = require("./app");
const cfg = require("./config");
const { pastikanSinkron } = require("./sinkron");
const { mulaiTelegram } = require("./telegram");

app.listen(cfg.port, () => {
  console.log(`Backend Herry Cool berjalan di http://localhost:${cfg.port}`);
  console.log(`  API AI (FastAPI)  : ${cfg.fastapiUrl}`);
  console.log(`  Sinkron ke chatbot: ${cfg.syncToken ? "aktif" : "MATI (isi SYNC_TOKEN di backend dan FastAPI agar stok baru terbaca chatbot)"}`);
  console.log(`  Dokumentasi API   : http://localhost:${cfg.port}/api/v1/docs`);
  console.log(`  Website diizinkan : ${cfg.origins.join(", ") || "(belum diatur)"}`);
  pastikanSinkron({ paksa: true }).then((r) => r.aktif && console.log(`  Sinkron awal      : ${r.ok ? "berhasil" : "gagal, akan dicoba lagi saat dibutuhkan"}`));
  mulaiTelegram();
});
