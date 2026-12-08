// Kanal Telegram (opsional). Aktif hanya bila TELEGRAM_BOT_TOKEN diisi.
// Memakai long polling: tidak perlu alamat publik, cocok untuk uji lokal maupun server.
// Pesan pelanggan diteruskan ke layanan chatbot (FastAPI) lewat backend ini, jadi kunci tetap di server.
const cfg = require("./config");
const { panggil, pastikanSinkron } = require("./sinkron");
const { db, sekarang } = require("./db");

const RIWAYAT_MAKS = 8;           // jumlah pesan terakhir yang dikirim sebagai konteks
const JEDA_PESAN_MS = 1500;       // satu pelanggan maksimal satu pesan per 1,5 detik
const riwayat = new Map();        // chatId -> { pesan: [], terakhir: ms }
const terakhirBalas = new Map();
let berhenti = false;

const SAPAAN = "Halo, saya asisten toko Herry Cool. Tanya soal freon, kabel, atau pipa AC: harga, stok, atau perbedaan jenisnya. Contoh: \"Freon R32 ecer berapa?\"";

const bersihkanTanda = (t) => t.replace(/\*\*/g, "").replace(/\[(\d+(?:,\s*\d+)*)\]/g, "[$1]");

async function tg(metode, isi, { timeoutMs = 40000 } = {}) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const r = await fetch(`${cfg.telegramApi}/bot${cfg.telegramToken}/${metode}`, {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(isi || {}), signal: ctrl.signal,
    });
    const data = await r.json().catch(() => null);
    if (!r.ok || !data?.ok) throw new Error(`Telegram ${metode} gagal (${r.status})`);
    return data.result;
  } finally { clearTimeout(t); }
}

function catat(teks, hasil) {
  try {
    db.prepare("INSERT INTO inference_log(waktu,aksi,teks,hasil) VALUES(?,?,?,?)").run(sekarang(), "chat_telegram", String(teks).slice(0, 300), JSON.stringify(hasil));
  } catch { /* pencatatan tidak boleh menggagalkan balasan */ }
}

async function jawab(chatId, teks) {
  const sesi = riwayat.get(chatId) || { pesan: [], terakhir: 0 };
  if (Date.now() - sesi.terakhir > 30 * 60 * 1000) sesi.pesan = []; // percakapan baru setelah 30 menit sepi
  await pastikanSinkron();
  const r = await panggil("/chat", { method: "POST", body: { message: teks.slice(0, 500), history: sesi.pesan.slice(-RIWAYAT_MAKS) } });
  if (r.status === 422) return "Pesannya terlalu panjang atau kosong. Coba tulis lebih singkat.";
  if (r.status === 429) return "Terlalu banyak pesan dalam waktu singkat. Tunggu sebentar lalu coba lagi.";
  if (r.status !== 200 || !r.data?.answer) return "Asisten sedang tidak bisa menjawab. Coba lagi sebentar, atau hubungi toko langsung.";
  sesi.pesan.push({ role: "user", content: teks }, { role: "assistant", content: r.data.answer });
  sesi.pesan = sesi.pesan.slice(-RIWAYAT_MAKS);
  sesi.terakhir = Date.now();
  riwayat.set(chatId, sesi);
  catat(teks, { status: r.data.status, produk_terkait: (r.data.related_products || []).slice(0, 3).map((p) => p.id || p.name) });
  let balasan = bersihkanTanda(r.data.answer);
  if (r.data.sources?.length) balasan += "\n\nSumber:\n" + r.data.sources.map((s) => `[${s.n}] ${s.label}${s.url ? " - " + s.url : ""}`).join("\n");
  return balasan.slice(0, 3900);
}

async function tangani(update) {
  const m = update.message;
  if (!m || !m.chat) return;
  const id = m.chat.id;
  const teks = (m.text || "").trim();
  const kirim = (t) => tg("sendMessage", { chat_id: id, text: t, disable_web_page_preview: true });
  if (!teks) return kirim("Maaf, saya hanya bisa membaca pesan teks. Tulis pertanyaanmu ya.");
  if (teks === "/start" || teks === "/help") return kirim(SAPAAN);
  const lalu = terakhirBalas.get(id) || 0;
  if (Date.now() - lalu < JEDA_PESAN_MS) return kirim("Pelan-pelan ya, tunggu jawaban sebelumnya dulu.");
  terakhirBalas.set(id, Date.now());
  tg("sendChatAction", { chat_id: id, action: "typing" }).catch(() => {});
  let balasan;
  try { balasan = await jawab(id, teks); } catch { balasan = "Asisten sedang tidak bisa dihubungi. Coba lagi beberapa saat."; }
  return kirim(balasan);
}

async function putar() {
  let offset = 0;
  while (!berhenti) {
    try {
      const daftar = await tg("getUpdates", { offset, timeout: cfg.telegramPollDetik, allowed_updates: ["message"] }, { timeoutMs: (cfg.telegramPollDetik + 15) * 1000 });
      for (const u of daftar) {
        offset = u.update_id + 1;
        try { await tangani(u); } catch (e) { console.warn("[telegram] gagal membalas:", e.message); }
      }
    } catch (e) {
      if (berhenti) break;
      console.warn("[telegram]", e.message, "- mencoba lagi dalam 5 detik");
      await new Promise((r) => setTimeout(r, 5000));
    }
  }
}

function mulaiTelegram() {
  if (!cfg.telegramToken) return false;
  berhenti = false;
  console.log("[telegram] bot aktif (long polling)");
  putar();
  return true;
}
const hentikanTelegram = () => { berhenti = true; };

module.exports = { mulaiTelegram, hentikanTelegram, tangani };
