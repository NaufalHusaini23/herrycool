// Uji menyeluruh backend dengan FastAPI tiruan. Jalankan: npm test
const test = require("node:test");
const assert = require("node:assert/strict");
const http = require("node:http");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "hc-"));
process.env.DB_PATH = path.join(tmp, "uji.db");
process.env.OWNER_USERNAME = "pemilik";
process.env.OWNER_PASSWORD = "SandiUji12345";
process.env.JWT_SECRET = "rahasia-uji-yang-cukup-panjang-1234567890";
process.env.SYNC_TOKEN = "sync-uji";
process.env.API_TOKEN = "kunci-uji";
process.env.SINKRON_JEDA_MS = "0";
process.env.ALLOWED_ORIGINS = "http://localhost:5173";
process.env.TELEGRAM_BOT_TOKEN = "token-uji";
process.env.TELEGRAM_POLL_DETIK = "0";

// ---- FastAPI tiruan
const diterima = { sync: [], chat: [], headers: [] };
let versiFastapi = "bawaan";
const fake = http.createServer((req, res) => {
  let b = "";
  req.on("data", (c) => (b += c));
  req.on("end", () => {
    const j = (s, o) => { res.writeHead(s, { "Content-Type": "application/json" }); res.end(JSON.stringify(o)); };
    diterima.headers.push({ url: req.url, key: req.headers["x-api-key"], sync: req.headers["x-sync-token"] });
    const body = b ? JSON.parse(b) : null;
    if (req.url === "/internal/products/version") return j(200, { versi: versiFastapi, jumlah: 22 });
    if (req.url === "/internal/products" && req.method === "PUT") { diterima.sync.push(body); versiFastapi = body.version; return j(200, { versi: body.version }); }
    if (req.url === "/explain") return j(200, { product: { id: body.product_id }, explanation: "uji" });
    if (req.url === "/recognize") return j(200, { text: body.text, product_type: "Freon R32", confidence: 0.99, in_scope: true, low_confidence: false, top: [] });
    if (req.url === "/compare") return j(200, { text: body.text, results: [{ name: "X", estimated_relevance: "jenis_sama" }], note: "" });
    if (req.url === "/chat") { diterima.chat.push(body); return j(200, { answer: "halo", status: "ok", related_products: [], sources: [] }); }
    if (req.url === "/chatbot-widget.js") { res.writeHead(200, { "Content-Type": "application/javascript" }); return res.end("/*widget*/"); }
    if (req.url === "/health") return j(200, { status: "ok" });
    j(404, { detail: "tidak ada" });
  });
});

// ---- Telegram tiruan
const tg = { dikirim: [], antrean: [] };
const fakeTg = http.createServer((req, res) => {
  let b = "";
  req.on("data", (c) => (b += c));
  req.on("end", () => {
    const metode = req.url.split("/").pop();
    const body = b ? JSON.parse(b) : {};
    const ok = (hasil) => { res.writeHead(200, { "Content-Type": "application/json" }); res.end(JSON.stringify({ ok: true, result: hasil })); };
    if (metode === "getUpdates") return setTimeout(() => ok(tg.antrean.splice(0)), 150);
    if (metode === "sendMessage") tg.dikirim.push(body);
    ok(true);
  });
});

let base, server;
test.before(async () => {
  await new Promise((r) => fakeTg.listen(0, "127.0.0.1", r));
  process.env.TELEGRAM_API_BASE = `http://127.0.0.1:${fakeTg.address().port}`;
  await new Promise((r) => fake.listen(0, "127.0.0.1", r));
  process.env.FASTAPI_URL = `http://127.0.0.1:${fake.address().port}`;
  const app = require("../src/app");
  server = http.createServer(app);
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  base = `http://127.0.0.1:${server.address().port}`;
});
test.after(() => { server.close(); fake.close(); fakeTg.close(); });

const req = async (m, p, { token, body, origin } = {}) => {
  const r = await fetch(base + p, {
    method: m,
    headers: { ...(body ? { "Content-Type": "application/json" } : {}), ...(token ? { Authorization: `Bearer ${token}` } : {}), ...(origin ? { Origin: origin } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  const t = await r.text();
  let data; try { data = JSON.parse(t); } catch { data = t; }
  return { status: r.status, data, headers: r.headers };
};
const masuk = async (username, password) => (await req("POST", "/api/v1/auth/login", { body: { username, password } }));
const tunggu = (ms) => new Promise((r) => setTimeout(r, ms));

let tokenPemilik, tokenStaf, idStaf;

test("katalog publik: 22 produk dengan bentuk yang sama seperti kontrak", async () => {
  const r = await req("GET", "/api/v1/products");
  assert.equal(r.status, 200);
  assert.equal(r.data.length, 22);
  const p = r.data.find((x) => x.id === "P020");
  assert.deepEqual(Object.keys(p).sort(), ["brand", "id", "image_url", "name", "packaging", "price_rp", "price_unit", "product_type", "stock", "stock_status", "stock_unit"]);
  assert.equal(p.stock_status, "Rendah"); // batas menipis awal = stok awal
});

test("masuk: salah ditolak, benar mendapat token; admin tanpa token ditolak", async () => {
  assert.equal((await masuk("pemilik", "salah")).status, 401);
  assert.equal((await masuk("tidakada", "SandiUji12345")).status, 401);
  const ok = await masuk("pemilik", "SandiUji12345");
  assert.equal(ok.status, 200);
  assert.equal(ok.data.user.role, "owner");
  assert.ok(!JSON.stringify(ok.data).includes("hash"));
  tokenPemilik = ok.data.token;
  assert.equal((await req("GET", "/api/v1/admin/products")).status, 401);
  assert.equal((await req("GET", "/api/v1/admin/products", { token: "palsu" })).status, 401);
});

test("pemilik membuat akun staf; staf bisa masuk; staf tidak boleh tambah produk atau kelola akun", async () => {
  assert.equal((await req("POST", "/api/v1/admin/users", { token: tokenPemilik, body: { username: "Budi", nama: "Budi", password: "pendek" } })).status, 422);
  const b = await req("POST", "/api/v1/admin/users", { token: tokenPemilik, body: { username: "budi", nama: "Budi Staf", password: "SandiStaf123" } });
  assert.equal(b.status, 201);
  assert.equal(b.data.role, "staff");
  idStaf = b.data.id;
  assert.equal((await req("POST", "/api/v1/admin/users", { token: tokenPemilik, body: { username: "budi", nama: "Dobel", password: "SandiStaf123" } })).status, 409);
  const s = await masuk("budi", "SandiStaf123");
  assert.equal(s.status, 200);
  tokenStaf = s.data.token;
  assert.equal((await req("GET", "/api/v1/admin/users", { token: tokenStaf })).status, 403);
  const baru = { nama: "Freon R410A Ecer", jenis: "Freon R410A", kategori: "Freon", kemasan: "Ecer", harga_rp: 200000, satuan_harga: "per kg" };
  assert.equal((await req("POST", "/api/v1/admin/products", { token: tokenStaf, body: baru })).status, 403);
  assert.equal((await req("PATCH", "/api/v1/admin/products/P020", { token: tokenStaf, body: { harga_rp: 1 } })).status, 403);
});

test("tambah stok: stok naik, status berubah, riwayat tercatat, ikut tersinkron ke FastAPI", async () => {
  const r = await req("POST", "/api/v1/admin/products/P020/stock", { token: tokenStaf, body: { mode: "tambah", jumlah: 10, catatan: "Barang datang" } });
  assert.equal(r.status, 200);
  assert.equal(r.data.stock, 15);
  assert.equal(r.data.stock_status, "Normal");
  const pub = (await req("GET", "/api/v1/products")).data.find((x) => x.id === "P020");
  assert.equal(pub.stock, 15);
  const log = (await req("GET", "/api/v1/admin/stock-log?product_id=P020", { token: tokenStaf })).data;
  assert.equal(log[0].username, "budi");
  assert.equal(log[0].stok_sebelum, 5);
  assert.equal(log[0].stok_sesudah, 15);
  await tunggu(300);
  const terakhir = diterima.sync.at(-1);
  assert.ok(terakhir, "FastAPI harus menerima sinkron");
  assert.equal(terakhir.products.find((p) => p.id === "P020").stok, 15);
  assert.equal(terakhir.products.find((p) => p.id === "P020").status_stok, "Normal");
  assert.ok(diterima.headers.some((h) => h.url === "/internal/products" && h.sync === "sync-uji"), "SYNC_TOKEN harus dikirim");
});

test("kurangi stok: tidak boleh minus, jumlah harus valid, mode atur boleh 0 (habis)", async () => {
  assert.equal((await req("POST", "/api/v1/admin/products/P020/stock", { token: tokenStaf, body: { mode: "kurangi", jumlah: 999 } })).status, 422);
  assert.equal((await req("POST", "/api/v1/admin/products/P020/stock", { token: tokenStaf, body: { mode: "tambah", jumlah: 0 } })).status, 422);
  assert.equal((await req("POST", "/api/v1/admin/products/P020/stock", { token: tokenStaf, body: { mode: "tambah", jumlah: -5 } })).status, 422);
  assert.equal((await req("POST", "/api/v1/admin/products/P020/stock", { token: tokenStaf, body: { mode: "tambah", jumlah: "abc" } })).status, 422);
  assert.equal((await req("POST", "/api/v1/admin/products/TIDAKADA/stock", { token: tokenStaf, body: { mode: "tambah", jumlah: 1 } })).status, 404);
  const habis = await req("POST", "/api/v1/admin/products/P020/stock", { token: tokenStaf, body: { mode: "atur", jumlah: 0 } });
  assert.equal(habis.data.stock_status, "Habis");
  const koma = await req("POST", "/api/v1/admin/products/P024/stock", { token: tokenStaf, body: { mode: "tambah", jumlah: 0.1 } });
  assert.equal(koma.data.stock, 3.6);
});

test("pemilik: tambah produk baru, ubah harga; nama kembar ditolak; pengganti harus ada", async () => {
  const baru = { nama: "Freon R410A Ecer", jenis: "Freon R410A", kategori: "Freon", kemasan: "Ecer", harga_rp: 200000, satuan_harga: "per kg", stok: 4 };
  const r = await req("POST", "/api/v1/admin/products", { token: tokenPemilik, body: baru });
  assert.equal(r.status, 201);
  assert.match(r.data.id, /^P\d{3}$/);
  assert.equal((await req("POST", "/api/v1/admin/products", { token: tokenPemilik, body: { ...baru, nama: "freon r410a ecer" } })).status, 409);
  assert.equal((await req("POST", "/api/v1/admin/products", { token: tokenPemilik, body: { ...baru, nama: "Lain", pengganti: ["XXX"] } })).status, 422);
  assert.equal((await req("POST", "/api/v1/admin/products", { token: tokenPemilik, body: { ...baru, nama: "Lain", harga_rp: -1 } })).status, 422);
  const u = await req("PATCH", `/api/v1/admin/products/${r.data.id}`, { token: tokenPemilik, body: { harga_rp: 210000 } });
  assert.equal(u.data.price_rp, 210000);
  assert.equal((await req("GET", "/api/v1/products")).data.length, 23);
  const audit = (await req("GET", "/api/v1/admin/audit-log", { token: tokenPemilik })).data;
  assert.ok(audit.some((a) => a.aksi === "ubah_produk" && a.detail.includes("harga 200000 -> 210000")));
});

test("chat diteruskan ke FastAPI dengan API_TOKEN dari server; masukan tidak valid ditolak", async () => {
  const r = await req("POST", "/api/v1/chat", { body: { message: "ada R32?", history: [], product_id: "P020" } });
  assert.equal(r.status, 200);
  assert.equal(r.data.answer, "halo");
  assert.equal(diterima.headers.filter((h) => h.url === "/chat").at(-1).key, "kunci-uji");
  assert.equal(diterima.chat.at(-1).product_id, "P020");
  assert.equal((await req("POST", "/api/v1/chat", { body: { message: "   " } })).status, 422);
  assert.equal((await req("POST", "/api/v1/chat", { body: { message: "x".repeat(1001) } })).status, 422);
  assert.equal((await req("POST", "/api/v1/chat", { body: { message: "hai", history: [{ role: "system", content: "x" }] } })).status, 422);
});

test("penjelasan produk lewat backend; produk yang tidak ada 404; id aneh tidak merusak query", async () => {
  assert.equal((await req("GET", "/api/v1/products/P020/explain")).status, 200);
  assert.equal((await req("GET", "/api/v1/products/P999/explain")).status, 404);
  assert.equal((await req("GET", "/api/v1/products/' OR 1=1 --/explain")).status, 404);
});

test("pengecekan nama dicatat sebagai riwayat inferensi", async () => {
  assert.equal((await req("POST", "/api/v1/recognize", { body: { text: "Jual Freon R 32 Chemours" } })).status, 200);
  assert.equal((await req("POST", "/api/v1/compare", { body: { text: "Jual Freon R 32 Chemours", top_k: 3 } })).status, 200);
  assert.equal((await req("POST", "/api/v1/recognize", { body: { text: "" } })).status, 422);
  const log = (await req("GET", "/api/v1/admin/inference-log", { token: tokenStaf })).data;
  const nama = log.filter((x) => x.aksi === "recognize" || x.aksi === "compare");
  assert.equal(nama.length, 2);
  assert.equal(nama[1].hasil.jenis, "Freon R32");
  assert.ok(log.some((x) => x.aksi === "chat"), "chat web juga dicatat sebagai riwayat inferensi");
});

test("widget chat disajikan dari backend", async () => {
  const r = await fetch(base + "/api/v1/chatbot-widget.js");
  assert.equal(r.status, 200);
  assert.match(await r.text(), /widget/);
  assert.equal(r.headers.get("cross-origin-resource-policy"), "cross-origin");
});

test("CORS: hanya alamat website yang diizinkan", async () => {
  const ok = await req("GET", "/api/v1/products", { origin: "http://localhost:5173" });
  assert.equal(ok.headers.get("access-control-allow-origin"), "http://localhost:5173");
  const buruk = await req("GET", "/api/v1/products", { origin: "https://jahat.example" });
  assert.equal(buruk.headers.get("access-control-allow-origin"), null);
});

test("menonaktifkan staf: token lamanya langsung tidak berlaku; pemilik tidak bisa dinonaktifkan", async () => {
  assert.equal((await req("PATCH", `/api/v1/admin/users/${idStaf}`, { token: tokenPemilik, body: { aktif: false } })).status, 200);
  assert.equal((await req("GET", "/api/v1/admin/products", { token: tokenStaf })).status, 401);
  assert.equal((await masuk("budi", "SandiStaf123")).status, 401);
  assert.equal((await req("PATCH", "/api/v1/admin/users/1", { token: tokenPemilik, body: { aktif: false } })).status, 422);
  assert.equal((await req("PATCH", `/api/v1/admin/users/${idStaf}`, { token: tokenPemilik, body: { aktif: true, password: "SandiBaru1234" } })).status, 200);
  assert.equal((await masuk("budi", "SandiBaru1234")).status, 200);
});

test("ganti kata sandi sendiri butuh kata sandi lama", async () => {
  assert.equal((await req("POST", "/api/v1/auth/ganti-password", { token: tokenPemilik, body: { lama: "salah", baru: "SandiBaru9999" } })).status, 401);
  assert.equal((await req("POST", "/api/v1/auth/ganti-password", { token: tokenPemilik, body: { lama: "SandiUji12345", baru: "SandiBaru9999" } })).status, 200);
  assert.equal((await masuk("pemilik", "SandiBaru9999")).status, 200);
});


// 1x1 piksel PNG yang valid
const PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==", "base64");
const kirimBiner = async (m, p, { token, isi, tipe }) => {
  const r = await fetch(base + p, { method: m, headers: { "Content-Type": tipe, ...(token ? { Authorization: `Bearer ${token}` } : {}) }, body: isi });
  const t = await r.text(); let data; try { data = JSON.parse(t); } catch { data = t; }
  return { status: r.status, data, headers: r.headers };
};

test("foto produk: pemilik unggah, publik melihat, staf dan file palsu ditolak, hapus kembali ke ilustrasi", async () => {
  const url = "/api/v1/admin/products/P020/image";
  assert.equal((await kirimBiner("PUT", url, { token: tokenStaf, isi: PNG, tipe: "image/png" })).status, 403);
  assert.equal((await kirimBiner("PUT", url, { token: tokenPemilik, isi: Buffer.from("bukan gambar sungguhan, hanya teks"), tipe: "image/png" })).status, 415);
  assert.equal((await kirimBiner("PUT", url, { token: tokenPemilik, isi: Buffer.from("x"), tipe: "text/plain" })).status, 415);
  assert.equal((await kirimBiner("PUT", url, { token: tokenPemilik, isi: Buffer.alloc(1024 * 1024 + 10, 1), tipe: "image/png" })).status, 413);
  assert.equal((await req("GET", "/api/v1/products/P020/image")).status, 404);
  const ok = await kirimBiner("PUT", url, { token: tokenPemilik, isi: PNG, tipe: "image/png" });
  assert.equal(ok.status, 200);
  const pub = (await req("GET", "/api/v1/products")).data.find((x) => x.id === "P020");
  assert.match(pub.image_url, /^\/api\/v1\/products\/P020\/image\?v=1$/);
  const g = await fetch(base + pub.image_url);
  assert.equal(g.status, 200);
  assert.equal(g.headers.get("content-type"), "image/png");
  assert.equal(Buffer.from(await g.arrayBuffer()).length, PNG.length);
  const g2 = await fetch(base + pub.image_url, { headers: { "If-None-Match": g.headers.get("etag") } });
  assert.equal(g2.status, 304);
  const del = await req("DELETE", url, { token: tokenPemilik });
  assert.equal(del.status, 200);
  assert.equal(del.data.image_url, null);
  assert.equal((await req("GET", "/api/v1/products/P020/image")).status, 404);
});

test("dasbor: pengunjung melihat ringkasan umum; yang sudah masuk juga melihat nilai persediaan dan aktivitas", async () => {
  const umum = await req("GET", "/api/v1/dashboard");
  assert.equal(umum.status, 200);
  assert.equal(umum.data.ringkas.normal + umum.data.ringkas.rendah + umum.data.ringkas.habis, umum.data.ringkas.produk);
  assert.equal(umum.data.dalam, undefined, "nilai persediaan tidak boleh tampil untuk pengunjung");
  assert.ok(umum.data.per_jenis.length > 0 && umum.data.pilihan_filter.jenis.length > 0);
  const dalam = await req("GET", "/api/v1/dashboard", { token: tokenStaf });
  assert.ok(dalam.data.dalam.nilai_persediaan_rp >= 0);
  assert.equal(dalam.data.dalam.aktivitas_14_hari.length, 14);
  const saring = await req("GET", "/api/v1/dashboard?kategori=Kabel%20Power");
  assert.ok(saring.data.ringkas.produk > 0 && saring.data.ringkas.produk < umum.data.ringkas.produk);
  assert.ok(saring.data.per_jenis.every((x) => x.kategori === "Kabel Power"));
  assert.equal((await req("GET", "/api/v1/dashboard?status=Bebas")).status, 422);
});

test("impor stok CSV: pratinjau tidak mengubah apa pun, file salah ditolak utuh, file benar diterapkan dan tercatat", async () => {
  const csv0 = await fetch(base + "/api/v1/admin/stock/export", { headers: { Authorization: `Bearer ${tokenStaf}` } });
  assert.equal(csv0.status, 200);
  assert.match(await csv0.text(), /^id_produk,nama,stok,satuan,status\n/);
  const sebelum = (await req("GET", "/api/v1/products")).data.find((x) => x.id === "P024").stock;
  const url = "/api/v1/admin/stock/import";
  const salah = "id_produk,stok\nP024,77\nTIDAKADA,5\nP021,abc\nP022,-3\n";
  const pr = await req("POST", url, { token: tokenStaf, body: { csv: salah } });
  assert.equal(pr.status, 200);
  assert.equal(pr.data.ringkas.galat, 3);
  assert.equal(pr.data.diterapkan, 0);
  const tolak = await req("POST", url, { token: tokenStaf, body: { csv: salah, terapkan: true } });
  assert.equal(tolak.status, 422);
  assert.equal((await req("GET", "/api/v1/products")).data.find((x) => x.id === "P024").stock, sebelum, "satu baris salah membatalkan semuanya");
  assert.equal((await req("POST", url, { token: tokenStaf, body: { csv: "nama,jumlah\nA,1\n" } })).status, 422);
  assert.equal((await req("POST", url, { token: "palsu", body: { csv: "id_produk,stok\nP024,1\n" } })).status, 401);
  const nSync = diterima.sync.length;
  const benar = await req("POST", url, { token: tokenStaf, body: { csv: "id_produk;stok\nP024;42,5\nP021;" + (await req("GET", "/api/v1/products")).data.find((x) => x.id === "P021").stock + "\n", terapkan: true, nama_file: "stok.csv" } });
  assert.equal(benar.status, 200);
  assert.equal(benar.data.diterapkan, 1);
  assert.equal((await req("GET", "/api/v1/products")).data.find((x) => x.id === "P024").stock, 42.5);
  const log = (await req("GET", "/api/v1/admin/stock-log?product_id=P024", { token: tokenStaf })).data[0];
  assert.equal(log.mode, "atur");
  assert.match(log.catatan, /Impor CSV stok\.csv/);
  await tunggu(100);
  assert.ok(diterima.sync.length > nSync, "stok hasil impor harus dikirim ke chatbot");
});

test("dokumentasi API (OpenAPI) tersedia dan memuat endpoint utama", async () => {
  const r = await req("GET", "/api/v1/docs/openapi.json");
  assert.equal(r.status, 200);
  for (const p of ["/products", "/chat", "/admin/products/{id}/stock", "/admin/stock/import", "/dashboard"]) assert.ok(r.data.paths[p], p);
  const html = await fetch(base + "/api/v1/docs/");
  assert.equal(html.status, 200);
  assert.match(await html.text(), /swagger/i);
});

test("telegram: /start disambut, pertanyaan diteruskan ke chatbot dengan riwayat, galat AI tidak membuat bot mati", async () => {
  const { tangani, mulaiTelegram, hentikanTelegram } = require("../src/telegram");
  tg.dikirim.length = 0;
  await tangani({ update_id: 1, message: { chat: { id: 7 }, text: "/start" } });
  assert.match(tg.dikirim[0].text, /Herry Cool/);
  const nChat = diterima.chat.length;
  await tangani({ update_id: 2, message: { chat: { id: 7 }, text: "Freon R32 ecer berapa?" } });
  assert.equal(diterima.chat.length, nChat + 1);
  assert.equal(diterima.chat.at(-1).message, "Freon R32 ecer berapa?");
  assert.equal(tg.dikirim.at(-1).text, "halo");
  assert.equal(tg.dikirim.at(-1).chat_id, 7);
  await tangani({ update_id: 3, message: { chat: { id: 8 }, photo: [{}] } });
  assert.match(tg.dikirim.at(-1).text, /pesan teks/);
  // polling sungguhan: pesan di antrean dibalas tanpa dipanggil langsung
  tg.antrean.push({ update_id: 10, message: { chat: { id: 9 }, text: "/help" } });
  const n = tg.dikirim.length;
  mulaiTelegram();
  for (let i = 0; i < 30 && tg.dikirim.length === n; i++) await tunggu(100);
  hentikanTelegram();
  assert.ok(tg.dikirim.length > n && tg.dikirim.at(-1).chat_id === 9, "bot harus membalas pesan yang diambil lewat polling");
  const log = (await req("GET", "/api/v1/admin/inference-log", { token: tokenStaf })).data;
  assert.ok(log.some((x) => x.aksi === "chat_telegram"), "hasil chat Telegram dicatat sebagai riwayat inferensi");
});

test("sinkron ulang otomatis lewat chat kalau FastAPI kehilangan data (mis. restart di Render)", async () => {
  versiFastapi = "bawaan"; // FastAPI 'restart': kembali ke data awal
  const n = diterima.sync.length;
  const r = await req("POST", "/api/v1/chat", { body: { message: "ada R32?" } });
  assert.equal(r.status, 200);
  assert.equal(diterima.sync.length, n + 1, "data produk harus dikirim ulang sebelum chat diteruskan");
  const m = diterima.sync.length;
  await req("POST", "/api/v1/chat", { body: { message: "ada R22?" } });
  assert.equal(diterima.sync.length, m, "tidak dikirim ulang kalau FastAPI sudah sama");
});

test("percobaan masuk gagal berulang dibatasi (429)", async () => {
  let kode = 0;
  for (let i = 0; i < 12; i++) kode = (await masuk("pemilik", "salah-terus")).status;
  assert.equal(kode, 429);
});
