# Kontrak API Chatbot Herry Cool

Dokumen ini untuk tim Full-Stack. Dokumentasi interaktif (bisa dicoba langsung) ada di `/docs` setelah server dijalankan.

**Prinsip:** server **tidak menyimpan percakapan**. Website yang menyimpan riwayat chat dan mengirimkannya lagi di setiap permintaan. API key Gemini hanya ada di server, jangan pernah dipanggil langsung dari browser.

**Alamat saat pengembangan:** `http://127.0.0.1:8000`. Alamat setelah deploy diberikan oleh tim Gen AI (lihat `PANDUAN_DEPLOY.md`).

**Autentikasi:** setelah online, `POST /chat`, `POST /explain`, dan `GET /products` wajib membawa header `X-API-Key: <kunci rahasia>`. Kunci diberikan oleh tim Gen AI dan hanya boleh disimpan di sisi server (back-end), jangan di kode browser. `/health` dan `/greeting` tidak memerlukan kunci.

**Mau mulai membangun tampilan sebelum API key siap?** Jalankan server dengan `MOCK_MODE=1`. Semua endpoint tetap bekerja, tetapi jawabannya palsu dan tidak memanggil Gemini.

## 1. Cek layanan: `GET /health`
```json
{ "status": "ok", "mode": "live", "product_count": 22, "fact_count": 124 }
```
`mode` bernilai `live` atau `mock`.

## 2. Sambutan: `GET /greeting`
Panggil saat jendela chat dibuka pertama kali, lalu tampilkan sebagai pesan bot pertama.
```json
{ "greeting": "Selamat datang di Herry Cool, toko suku cadang AC! ..." }
```

## 3. Kirim pesan: `POST /chat`

**Request**
```json
{
  "message": "stoknya ada?",
  "history": [
    { "role": "user", "content": "ada freon R32 ecer?" },
    { "role": "assistant", "content": "Ada, Freon R32 Ecer 1 ..." }
  ],
  "product_id": null
}
```

| Field | Wajib | Keterangan |
|---|---|---|
| `message` | ya | Pesan terbaru pelanggan. 1 sampai 500 karakter, tidak boleh kosong |
| `history` | tidak | Percakapan sebelumnya, urut dari yang paling lama. Maksimal 20 pesan. `role` hanya `user` atau `assistant` |
| `product_id` | tidak | ID produk yang sedang dibuka pelanggan, agar bot langsung tahu konteksnya. ID yang tidak dikenal diabaikan |

Saran untuk `history`: kirim 10 sampai 12 pesan terakhir saja. Pesan sambutan boleh ikut atau tidak.

**Response 200**
```json
{
  "answer": "GWP R32 sekitar 675 menurut A-Gas [1]. Freon R32 Ecer 1 saat ini Rp195.000 per kg, stok 3,5 kg.",
  "status": "ok",
  "related_products": [
    { "id": "P020", "name": "Freon R32 Ecer 1", "price_rp": 195000, "price_unit": "per kg",
      "stock": 3.5, "stock_unit": "kg", "stock_status": "Normal" }
  ],
  "sources": [
    { "n": 1, "label": "A-Gas Kanada, R32", "url": "https://www.agas.com/ca/products-services/refrigerant-products/r32/", "level": "A" }
  ]
}
```

| Field | Keterangan |
|---|---|
| `answer` | Teks jawaban. Bisa berisi `**tebal**`, daftar berpoin (`* item`), dan penanda sumber `[1]`. Perlu dirender, dan **harus di-escape** sebelum masuk HTML |
| `status` | `ok` = berhasil. `unavailable` = layanan AI sedang gangguan, `answer` berisi pesan untuk pelanggan |
| `related_products` | Produk yang kemungkinan dimaksud, urut dari paling relevan. Bisa dipakai untuk kartu produk. Tampilkan maksimal 2 sampai 3. Sifatnya perkiraan, bukan jaminan |
| `related_products[].price_rp` dan `price_unit` | Harga untuk **satu satuan**, misalnya `195000` dan `per kg`. Tampilkan keduanya, jangan hanya angkanya |
| `related_products[].stock`, `stock_unit`, `stock_status` | Stok bisa **pecahan** (misalnya `9.6` kg). `stock_status` bernilai `Normal`, `Rendah`, atau `Habis` |
| `sources` | Sumber untuk penanda `[n]` di dalam `answer`. Kosong kalau jawaban tidak mengutip fakta. `level` `A` = sumber resmi, `B` = sumber sekunder (sebaiknya diberi tanda). Tautan `url` hanya dibuat link kalau diawali `http://` atau `https://` |

Jika `status` = `unavailable`, jangan masukkan pertukaran pesan itu ke `history`.

**Kode error**

| Kode | Arti | Tindakan di web |
|---|---|---|
| 401 | Header `X-API-Key` tidak ada atau salah | Periksa konfigurasi kunci di back-end |
| 422 | Isi permintaan tidak valid (pesan kosong atau terlalu panjang, `role` salah) | Cegah di sisi input. Detail ada di `detail` |
| 429 | Terlalu banyak pesan dari satu alamat IP dalam semenit. Karena back-end memanggil API ini, batas berlaku untuk **seluruh pengunjung sekaligus** | Tampilkan isi `detail` ke pelanggan, dan lakukan pembatasan per pengguna di sisi back-end |
| Gagal terhubung | Server mati atau jaringan putus | Tampilkan pesan ramah dan izinkan coba lagi |

## 4. Daftar produk: `GET /products`
Daftar seluruh produk toko (data kasir). Berguna untuk katalog atau pilihan produk. Tiap item berbentuk sama dengan `related_products` di `/chat`, ditambah `brand` dan `packaging`.
```json
[
  { "id": "P020", "name": "Freon R32 Ecer 1", "price_rp": 195000, "price_unit": "per kg",
    "stock": 5.0, "stock_unit": "kg", "stock_status": "Normal", "brand": "Tanpa merek", "packaging": "Ecer" }
]
```

## 5. Penjelasan satu produk: `POST /explain`
Untuk **halaman produk**. Memenuhi fitur "penjelasan produk dengan AI generatif" di Project Plan.

**Request**
```json
{ "product_id": "P020" }
```

**Response 200**
```json
{
  "product": { "id": "P020", "name": "Freon R32 Ecer 1", "price_rp": 195000, "price_unit": "per kg",
               "stock": 5.0, "stock_unit": "kg", "stock_status": "Normal", "brand": "Tanpa merek", "packaging": "Ecer" },
  "explanation": "Freon R32 Ecer 1 adalah refrigeran difluoromethane [1] ... Rp195.000 per kg, stok 5 kg.",
  "explanation_source": "ai",
  "status": "ok",
  "comparison_table": [
    { "scope": "Semua merek", "attribute": "GWP (AR4)", "value": "675", "source": 1, "level": "A" },
    { "scope": "Daikin", "attribute": "Titik didih normal", "value": "-51.6 \u00b0C", "source": 3, "level": "A" }
  ],
  "replacements": [],
  "replacement_message": null,
  "recommendations": [
    { "product": { "id": "P022", "name": "Freon R32 Greencool Tabung", "price_rp": 190000, "price_unit": "per tabung",
                   "stock": 10.0, "stock_unit": "tabung", "stock_status": "Normal", "brand": "Greencool", "packaging": "Tabung" },
      "tag": "Stok lebih banyak",
      "reasons": ["Jenis freon sama (R32), jadi sifat teknisnya sama (lihat tabel fakta).",
                  "Freon R32 Ecer 1 tinggal 5 kg, sedangkan ini masih banyak.", "Stok tersedia: 10 tabung."] }
  ],
  "recommendation_note": "Merek dan kualitas bisa berbeda, dan data kami tidak menilai kualitas antarmerek. ...",
  "sources": [
    { "n": 1, "label": "A-Gas Kanada, R32", "url": "https://...", "level": "A" }
  ]
}
```

| Field | Keterangan |
|---|---|
| `explanation` | Penjelasan singkat 3 sampai 5 kalimat. Fakta ditandai `[n]` yang menunjuk ke `sources` |
| `explanation_source` | `ai` = ditulis Gemini. `fallback` = teks sederhana dari data kasir, **tanpa AI** |
| `status` | `ok` atau `unavailable` (layanan AI gangguan) |
| `comparison_table` | Tabel fakta bersumber untuk jenis produk itu. `scope` = `Semua merek` (sifat jenis zat atau standar) atau nama merek atau nama dagang. **Dibuat tanpa AI, jadi selalu ada** |
| `replacements` | Pengganti yang **stoknya ada**. Hanya terisi kalau produk ini stoknya habis |
| `replacement_message` | Terisi `"Belum ada pengganti yang tersedia."` kalau stok habis dan tidak ada pengganti. Selain itu `null` |
| `recommendations` | Produk lain yang disarankan **beserta alasannya** (`reasons`, kalimat biasa untuk pelanggan) dan label singkat `tag`. Dibuat dari aturan dan data, **tanpa AI**, jadi selalu ada. Stok habis: pengganti dari aturan tim DS yang stoknya ada (kalau tidak ada, produk sejenis yang stoknya ada). Stok ada: produk sejenis (kabel dan pipa juga harus sama ukuran) yang stoknya ada, urut: `Lebih murah` (hanya bila satuan harga sama) > `Stok lebih banyak` (hanya bila produk ini "Rendah") > `Merek lain` > `Pilihan kemasan lain`. Maksimal 3 (4 untuk pengganti). Bisa kosong. Harga beda satuan (per kg vs per can) **tidak** dibandingkan karena isi kemasan tidak tercatat |
| `recommendation_note` | Catatan yang sebaiknya ditampilkan di dekat rekomendasi: kualitas antarmerek tidak dinilai, isi kemasan tidak tercatat |
| `sources` | Daftar sumber, nomornya dipakai bersama oleh `explanation` dan `comparison_table[].source` |

**Saat layanan AI gagal** (`status` = `unavailable`): `explanation_source` = `fallback`, `explanation` berisi pesan "Penjelasan otomatis sedang tidak tersedia saat ini" diikuti teks sederhana (nama, harga, stok, pengganti). **`comparison_table`, `replacements`, `recommendations`, dan `sources` tetap lengkap**, jadi halaman produk tetap berguna. Sesuai skenario uji di Project Plan.

**Cache:** penjelasan AI yang berhasil disimpan di memori server selama 1 jam per produk (bisa diubah dengan `EXPLAIN_CACHE_SECONDS`), sehingga membuka halaman produk yang sama berulang kali tidak memakai kuota Gemini. Hasil gagal tidak disimpan.

**Kode error:** 404 (`product_id` tidak ada), 401, 422, dan 429 seperti pada `/chat`.

**Batasan data yang perlu dipahami tim web:**
- Data **tidak memuat penilaian kualitas** antarmerek, jadi penjelasan tidak menyebut produk "terbaik" atau "lebih unggul".
- Fakta berskala `Semua merek` adalah sifat jenisnya, bukan keunggulan merek toko. Sebaiknya tabel menampilkan kolom `scope` agar tidak menyesatkan.
- Ukuran isi can, kaleng, dan tabung tidak tercatat. Jangan menampilkannya sebagai fakta.
- Sumber bertanda `level` `B` adalah sumber sekunder, sebaiknya diberi tanda.

## 6. Kenali jenis produk: `POST /recognize` (Model 1)
Header `X-API-Key` sama seperti endpoint lain.

Permintaan: `{"text": "Jual Freon R 32 Chemours"}` (1–300 karakter).

Respons:
```json
{"text": "...", "product_type": "Freon R32", "confidence": 0.994, "in_scope": true,
 "low_confidence": false, "top": [{"label": "Freon R32", "probability": 0.994}, ...]}
```
`product_type` salah satu dari: Freon R11, R22, R32, R134a, R404a, Kabel NYM, Pipa AC tembaga, Di luar cakupan. `low_confidence` true bila keyakinan < 0,5 (sebaiknya dicek manusia). Teks kosong → 422.

## 7. Produk pembanding: `POST /compare` (Model 2)
Permintaan: `{"text": "Jual Freon R32 Chemours Can", "top_k": 5}` (`top_k` 1–10).

Respons: `results[]` berisi `id, name, product_type, brand, packaging, score (0–2), estimated_relevance (sama_persis | jenis_sama | beda_jenis), source`. Setiap item juga punya `reasons[]` (alasan mirip, kalimat biasa: jenis, merek, kemasan, ukuran). Seluruh pembanding berasal dari **data sintetis** (`source: "data_sintetis"`) dan respons membawa `note`; tampilkan sebagai contoh/perkiraan, bukan fakta pasar.


## 7b. Sinkron stok dari backend (internal, tidak untuk browser)
Dipakai backend Express supaya chatbot memakai stok terbaru. Wajib header `X-Sync-Token` (nilai `SYNC_TOKEN`; bila kosong, endpoint ditolak).
- `GET /internal/products/version` → `{"version": n}`
- `PUT /internal/products` → body `{"version": n, "products": [...]}`; mengganti daftar produk di memori dan mengosongkan cache penjelasan.
Setiap produk di `/explain` kini membawa `product_type` (jenis, mis. "Freon R32"). Browser tidak pernah memegang `API_TOKEN` atau `SYNC_TOKEN`; semua lewat backend Express.

## 8. Maksud pesan: `POST /predict-intent` (Side Quest)
Permintaan: `{"text": "Ada freon R32 ga?"}` (1–500 karakter).

Respons:
```json
{"text": "...", "intent": "tanya_produk", "confidence": 0.98, "low_confidence": false,
 "top": [{"label": "tanya_produk", "probability": 0.98}, ...],
 "suggested_action": "Jawab dari data katalog dan stok (POST /chat)."}
```
`intent`: `tanya_produk`, `tanya_teknis`, `pemesanan`, `keluhan`, `sapaan`, `di_luar_topik`. `suggested_action` hanya saran untuk back-end (mis. `keluhan` diteruskan ke pemilik usaha, `pemesanan` diarahkan menghubungi toko). Model dilatih dari data buatan tim yang kecil; pakai `low_confidence` untuk menolak keputusan otomatis.

## Waktu respons
Jawaban biasanya 2 sampai 10 detik, dan bisa lebih lama saat layanan Gemini padat. Tampilkan indikator "sedang mengetik", **kunci tombol kirim selama menunggu**, dan beri batas tunggu sekitar 60 detik di sisi web.

**Server tidur:** API di layanan hosting gratis bisa tertidur saat sepi, dan permintaan pertama sesudahnya bisa memakan sekitar 1 menit. Beri batas tunggu lebih panjang (sekitar 90 detik) untuk permintaan pertama, atau panggil `GET /health` lebih dulu untuk membangunkan server (misalnya saat halaman chat dibuka).

## Contoh pemanggilan (JavaScript)
```js
// Dijalankan di BACK-END, bukan di browser, karena membawa kunci rahasia.
const res = await fetch(API_URL + "/chat", {
  method: "POST",
  headers: { "Content-Type": "application/json", "X-API-Key": process.env.CHATBOT_API_KEY },
  body: JSON.stringify({ message, history })
});
const data = await res.json();
if (data.status === "ok") history.push(
  { role: "user", content: message },
  { role: "assistant", content: data.answer }
);
```
## Memasang widget chat (opsional, siap pakai)

Kalau tim web tidak ingin membuat tampilan chat sendiri, tersedia **`chatbot-widget.js`**: satu file JavaScript tanpa library lain yang menampilkan ikon pesan di pojok kanan bawah, jendela chat, sambutan otomatis, indikator mengetik, dan kartu produk. Tampilannya diisolasi dengan Shadow DOM, jadi **CSS website tidak merusak widget dan CSS widget tidak merusak website**. Sudah diuji di halaman yang CSS-nya sengaja dibuat merusak.

**Cara pasang**, satu baris sebelum `</body>`:
```html
<script src="/chatbot-widget.js" data-api-base="/api/chatbot" defer></script>
```
File `chatbot-widget.js` bisa disalin ke folder aset website, atau diambil dari alamat API (`GET /chatbot-widget.js`).

**Aturan keamanan yang penting:** widget berjalan di browser, jadi **tidak boleh membawa kunci rahasia**. Widget memanggil `POST {data-api-base}/chat` ke **back-end website**, dan back-end yang meneruskannya ke API chatbot sambil menambahkan header `X-API-Key`. Jadi back-end perlu menyediakan satu jalur penerus (proxy), misalnya `POST /api/chatbot/chat`, yang isi permintaan dan jawabannya **persis sama dengan kontrak di atas**. Contoh penerus (Node.js, Express):
```js
app.post("/api/chatbot/chat", async (req, res) => {
  const r = await fetch(process.env.CHATBOT_API_URL + "/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-API-Key": process.env.CHATBOT_API_KEY },
    body: JSON.stringify(req.body),
  });
  res.status(r.status).json(await r.json());
});
```
Di sini juga tempat yang tepat untuk membatasi pesan per pengguna dan menambah timeout yang cukup panjang (lihat "Server tidur").

**Pengaturan lewat atribut `data-*` pada tag script:**

| Atribut | Fungsi | Bawaan |
|---|---|---|
| `data-api-base` | Alamat dasar API. Kosong = server yang sama dengan halaman | kosong |
| `data-chat-path` | Jalur kirim pesan | `/chat` |
| `data-title` | Judul di kepala jendela | Herry Cool |
| `data-subtitle` | Subjudul | Asisten virtual |
| `data-greeting` | Teks sambutan (tampil langsung, tidak menunggu server) | sambutan toko |
| `data-placeholder` | Teks petunjuk di kolom ketik | Tulis pertanyaan Anda |
| `data-color` | Warna utama, misalnya `#0b6e80` | `#0b6e80` |
| `data-product-id` | ID produk pada halaman ini, ikut dikirim sebagai `product_id` | tidak ada |
| `data-warmup-url` | Alamat yang dipanggil saat jendela pertama dibuka untuk membangunkan server yang tidur, misalnya `.../health` | tidak ada |
| `data-timeout` | Batas tunggu jawaban (detik) | 90 |

**Kendali lewat JavaScript:** `HerryCoolChat.open()`, `HerryCoolChat.close()`, dan `HerryCoolChat.setProductId("P020")` (berguna kalau halaman produk berganti tanpa memuat ulang).

**Perilaku bawaan:** riwayat percakapan hanya disimpan di memori halaman (hilang saat halaman dimuat ulang). Setelah 10 detik tanpa jawaban, widget menampilkan pesan bahwa server sedang disiapkan. Pesan gangguan (`status: unavailable`) tidak dimasukkan ke riwayat. Jawaban dirender dengan aman (HTML apa pun di dalamnya ditampilkan sebagai teks).

`demo.html` adalah halaman kosong yang hanya memuat widget, untuk menguji tampilan di komputer sendiri (`/demo`). Halaman itu memanggil API langsung tanpa kunci, jadi hanya untuk pengembangan lokal.

## Hal yang perlu disepakati
1. **Sumber data produk dan stok.** Saat ini katalog dan stok dibaca dari `products.json`, yang dibuat dari paket data tim Data Science (22 produk, snapshot dari POS). Stok akan basi seiring waktu. Apakah nanti harga dan stok diambil langsung dari database toko, atau diperbarui berkala dari file POS?
2. **Format `product_id`.** Harus sama dengan ID di data kita (misalnya `P020`), atau diberi pemetaan.
3. **Alamat website** untuk pengaturan CORS (`ALLOWED_ORIGINS`) saat deploy.
4. **Tempat deploy** API ini, dan siapa yang memegang `.env` berisi API key (jangan masuk repo).
5. **Streaming jawaban** (teks muncul sambil diketik) belum ada. Bisa ditambahkan kalau tim web membutuhkannya.
