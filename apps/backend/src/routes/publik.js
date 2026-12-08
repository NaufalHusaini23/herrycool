const express = require("express");
const rateLimit = require("express-rate-limit");
const { db, sekarang, semuaProduk, produkById, fotoById, bentukPublik } = require("../db");
const { periksa, periksaQuery } = require("../validasi");
const { masukOpsional } = require("../auth");
const { ringkasan } = require("../dasbor");
const { panggil, pastikanSinkron } = require("../sinkron");
const { Galat } = require("../galat");

const router = express.Router();

const batasAI = rateLimit({
  windowMs: 60 * 1000, limit: 20, standardHeaders: true, legacyHeaders: false,
  message: { detail: "Terlalu banyak permintaan dalam waktu singkat. Silakan tunggu sebentar lalu coba lagi." },
});

/** Teruskan jawaban FastAPI apa adanya (status dan isi), supaya pesan galatnya tetap sampai ke pengguna. */
function teruskan(res, r) {
  if (r.data === null) throw new Galat(502, "Layanan AI memberi jawaban yang tidak dikenali.");
  return res.status(r.status).json(r.data);
}

router.get("/health", (req, res) => {
  panggil("/health", { timeoutMs: 60000 }).catch(() => {}); // sekaligus membangunkan FastAPI yang tidur
  res.json({ status: "ok", product_count: db.prepare("SELECT COUNT(*) n FROM products").get().n });
});

router.get("/products", (req, res) => {
  res.json(semuaProduk().map(bentukPublik));
});

// Foto produk yang diunggah pemilik. Bila belum ada, website memakai ilustrasi bawaan.
router.get("/products/:id/image", (req, res) => {
  const f = fotoById(req.params.id);
  if (!f || !f.data) throw new Galat(404, "Produk ini belum punya foto.");
  const etag = `"foto-${req.params.id}-${f.ver}"`;
  res.set({ "Cache-Control": "public, max-age=86400", ETag: etag, "Content-Type": f.mime });
  if (req.headers["if-none-match"] === etag) return res.status(304).end();
  res.send(f.data);
});

// Dasbor: bagian umum untuk semua pengunjung; nilai persediaan dan aktivitas hanya bila sudah masuk
router.get("/dashboard", masukOpsional, periksaQuery("dasbor"), (req, res) => {
  res.json(ringkasan(req.query, { dalam: !!req.user }));
});

router.get("/products/:id/explain", batasAI, async (req, res) => {
  if (!produkById(req.params.id)) throw new Galat(404, "Produk tidak ditemukan.");
  await pastikanSinkron();
  const r = await panggil("/explain", { method: "POST", body: { product_id: req.params.id } });
  // tambahkan alamat foto (disimpan di backend, FastAPI tidak tahu foto)
  if (r.status === 200 && r.data && r.data.product) {
    const row = produkById(req.params.id);
    r.data.product.image_url = row && row.foto_ver > 0 ? `/api/v1/products/${row.id}/image?v=${row.foto_ver}` : null;
  }
  teruskan(res, r);
});

function catatInferensi(aksi, teks, hasil) {
  db.prepare("INSERT INTO inference_log(waktu,aksi,teks,hasil) VALUES(?,?,?,?)").run(sekarang(), aksi, teks.slice(0, 300), JSON.stringify(hasil));
  db.prepare("DELETE FROM inference_log WHERE id <= (SELECT MAX(id) FROM inference_log) - 5000").run();
}

router.post("/recognize", batasAI, periksa("recognize"), async (req, res) => {
  const r = await panggil("/recognize", { method: "POST", body: { text: req.body.text } });
  if (r.status === 200 && r.data) {
    catatInferensi("recognize", req.body.text, { jenis: r.data.product_type, keyakinan: r.data.confidence, dalam_cakupan: r.data.in_scope });
  }
  teruskan(res, r);
});

router.post("/compare", batasAI, periksa("compare"), async (req, res) => {
  const r = await panggil("/compare", { method: "POST", body: { text: req.body.text, top_k: req.body.top_k } });
  if (r.status === 200 && r.data) {
    catatInferensi("compare", req.body.text, { teratas: r.data.results.slice(0, 3).map((x) => ({ nama: x.name, relevansi: x.estimated_relevance })) });
  }
  teruskan(res, r);
});

router.post("/chat", batasAI, periksa("chat"), async (req, res) => {
  await pastikanSinkron();
  const body = { message: req.body.message, history: req.body.history };
  if (req.body.product_id) body.product_id = req.body.product_id;
  const r = await panggil("/chat", { method: "POST", body });
  if (r.status === 200 && r.data) {
    catatInferensi("chat", req.body.message, { status: r.data.status, produk_terkait: (r.data.related_products || []).slice(0, 3).map((p) => p.id || p.name) });
  }
  teruskan(res, r);
});

// Widget chat dimuat dari backend ini (bukan langsung dari FastAPI) supaya semua lalu lintas browser lewat satu pintu.
let widget = { isi: null, waktu: 0 };
router.get("/chatbot-widget.js", async (req, res) => {
  if (!widget.isi || Date.now() - widget.waktu > 10 * 60 * 1000) {
    try {
      const r = await panggil("/chatbot-widget.js", { timeoutMs: 70000 });
      if (r.status === 200) widget = { isi: r.teks, waktu: Date.now() };
    } catch { /* pakai salinan lama kalau ada */ }
  }
  if (!widget.isi) throw new Galat(502, "Widget chat belum bisa dimuat dari layanan AI.");
  res.type("application/javascript").set("Cache-Control", "public, max-age=300").send(widget.isi);
});

module.exports = router;
