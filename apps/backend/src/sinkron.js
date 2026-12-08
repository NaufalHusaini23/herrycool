const cfg = require("./config");
const { versi, semuaProduk, bentukSinkron } = require("./db");

const state = { terakhirCek: 0, versiTerkirim: null, sedangSinkron: null, galat: null, fastapiOk: null };
const JEDA_CEK_MS = parseInt(process.env.SINKRON_JEDA_MS, 10) >= 0 ? parseInt(process.env.SINKRON_JEDA_MS, 10) : 15000;

/** Panggil FastAPI dari server ini. API_TOKEN dan SYNC_TOKEN hanya ada di sini, tidak pernah ke browser. */
async function panggil(path, { method = "GET", body, sync = false, timeoutMs = 90000 } = {}) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), timeoutMs);
  const headers = {};
  if (body !== undefined) headers["Content-Type"] = "application/json";
  if (cfg.apiToken) headers["X-API-Key"] = cfg.apiToken;
  if (sync) headers["X-Sync-Token"] = cfg.syncToken;
  try {
    const r = await fetch(cfg.fastapiUrl + path, { method, headers, body: body !== undefined ? JSON.stringify(body) : undefined, signal: ctrl.signal });
    const teks = await r.text();
    let data = null;
    try { data = teks ? JSON.parse(teks) : null; } catch { /* bukan JSON */ }
    state.fastapiOk = true;
    return { status: r.status, data, teks };
  } catch (e) {
    state.fastapiOk = false;
    const err = new Error(e.name === "AbortError" ? "Layanan AI terlalu lama merespons." : "Layanan AI sedang tidak dapat dihubungi.");
    err.status = 502;
    throw err;
  } finally {
    clearTimeout(t);
  }
}

async function dorong() {
  const v = versi();
  const r = await panggil("/internal/products", {
    method: "PUT", sync: true, body: { version: v, products: semuaProduk().map(bentukSinkron) },
  });
  if (r.status !== 200) throw new Error(`FastAPI menolak sinkronisasi (${r.status}): ${r.data?.detail || r.teks}`);
  state.versiTerkirim = v;
  state.galat = null;
  return v;
}

/** Pastikan FastAPI memakai data produk terbaru. Dipanggil sebelum chat/penjelasan. Tidak melempar galat. */
async function pastikanSinkron({ paksa = false } = {}) {
  if (!cfg.syncToken) return { aktif: false };
  const sekarang = Date.now();
  if (!paksa && state.versiTerkirim === versi() && sekarang - state.terakhirCek < JEDA_CEK_MS) return { aktif: true, ok: true };
  if (state.sedangSinkron) { await state.sedangSinkron.catch(() => {}); return { aktif: true, ok: !state.galat }; }
  state.sedangSinkron = (async () => {
    try {
      const r = await panggil("/internal/products/version", { sync: true, timeoutMs: 70000 });
      if (r.status !== 200) throw new Error(`FastAPI menjawab ${r.status}: ${r.data?.detail || ""}`);
      if (r.data?.versi !== versi()) await dorong();
      else state.versiTerkirim = versi();
      state.terakhirCek = Date.now();
      state.galat = null;
    } catch (e) {
      state.galat = e.message;
      console.warn("[sinkron] gagal:", e.message);
    } finally {
      state.sedangSinkron = null;
    }
  })();
  await state.sedangSinkron;
  return { aktif: true, ok: !state.galat };
}

/** Dipanggil setelah stok/produk berubah: kirim di latar belakang agar respons pemilik tetap cepat. */
function sinkronkanLatar() {
  if (!cfg.syncToken) return;
  pastikanSinkron({ paksa: true }).catch(() => {});
}

const status = () => ({
  aktif: !!cfg.syncToken,
  fastapi_terjangkau: state.fastapiOk,
  versi_database: versi(),
  versi_terkirim: state.versiTerkirim,
  sinkron: !!cfg.syncToken && state.versiTerkirim === versi(),
  galat: state.galat,
});

module.exports = { panggil, pastikanSinkron, sinkronkanLatar, status };
