import axios from "axios";
import { ambilToken, hapusToken } from "./lib/sesi.js";

// Website hanya berbicara dengan BACKEND Express. Backend yang memanggil API AI (FastAPI) dan
// menyimpan semua kunci rahasia, jadi tidak ada kunci apa pun di kode browser ini.
export const BASE = (import.meta.env.VITE_API_BASE || "http://127.0.0.1:4000").replace(/\/+$/, "");

const http = axios.create({ baseURL: BASE + "/api/v1", timeout: 90000 });

http.interceptors.request.use((cfg) => {
  const t = ambilToken();
  if (t) cfg.headers.Authorization = `Bearer ${t}`;
  return cfg;
});
http.interceptors.response.use(
  (r) => r,
  (err) => {
    if (err?.response?.status === 401 && ambilToken()) {
      hapusToken();
      window.dispatchEvent(new Event("sesi-habis"));
    }
    return Promise.reject(err);
  }
);

/** Ubah error axios menjadi pesan yang jelas untuk pengguna. Pesan dari backend (detail) dipakai bila ada. */
export function pesanError(err) {
  if (err?.response) {
    const s = err.response.status;
    const d = err.response.data?.detail;
    if (typeof d === "string" && d && s !== 500) return d;
    if (s === 404) return "Data yang diminta tidak ditemukan.";
    if (s === 429) return "Terlalu banyak permintaan dalam waktu singkat. Tunggu sebentar lalu coba lagi.";
    if (s >= 500) return "Layanan sedang bermasalah. Coba lagi beberapa saat.";
    return "Permintaan gagal. Coba lagi.";
  }
  if (err?.code === "ECONNABORTED") return "Layanan terlalu lama menjawab. Coba lagi.";
  return "Tidak bisa terhubung ke server. Periksa koneksi internet, lalu coba lagi.";
}

const d = (p) => p.then((r) => r.data);

// publik
export const getProducts = () => d(http.get("/products"));
export const getExplain = (id) => d(http.get(`/products/${encodeURIComponent(id)}/explain`));
export const recognize = (text) => d(http.post("/recognize", { text }));
export const compare = (text, top_k = 5) => d(http.post("/compare", { text, top_k }));

// akun
export const login = (username, password) => d(http.post("/auth/login", { username, password }));
export const me = () => d(http.get("/auth/me"));
export const gantiPassword = (lama, baru) => d(http.post("/auth/ganti-password", { lama, baru }));

// admin
export const adminProducts = () => d(http.get("/admin/products"));
export const adminStatus = () => d(http.get("/admin/status"));
export const ubahStok = (id, mode, jumlah, catatan) => d(http.post(`/admin/products/${encodeURIComponent(id)}/stock`, { mode, jumlah, catatan }));
export const tambahProduk = (b) => d(http.post("/admin/products", b));
export const ubahProduk = (id, b) => d(http.patch(`/admin/products/${encodeURIComponent(id)}`, b));
export const stockLog = (limit = 100) => d(http.get("/admin/stock-log", { params: { limit } }));
export const inferenceLog = (limit = 100) => d(http.get("/admin/inference-log", { params: { limit } }));
export const auditLog = (limit = 100) => d(http.get("/admin/audit-log", { params: { limit } }));
export const daftarUser = () => d(http.get("/admin/users"));
export const buatUser = (b) => d(http.post("/admin/users", b));
export const ubahUser = (id, b) => d(http.patch(`/admin/users/${id}`, b));

// dasbor, impor/ekspor stok, foto produk
export const getDashboard = (filter = {}) => d(http.get("/dashboard", { params: Object.fromEntries(Object.entries(filter).filter(([, v]) => v)) }));
export const pratinjauCsv = (csv, nama_file) => d(http.post("/admin/stock/import", { csv, terapkan: false, nama_file }));
export const terapkanCsv = (csv, nama_file) => d(http.post("/admin/stock/import", { csv, terapkan: true, nama_file }));
export const unduhStokCsv = async () => {
  const r = await http.get("/admin/stock/export", { responseType: "blob" });
  const u = URL.createObjectURL(r.data);
  const a = document.createElement("a"); a.href = u; a.download = "stok-herrycool.csv"; a.click();
  setTimeout(() => URL.revokeObjectURL(u), 1000);
};
export const unggahFoto = (id, file) => d(http.put(`/admin/products/${encodeURIComponent(id)}/image`, file, { headers: { "Content-Type": file.type } }));
export const hapusFoto = (id) => d(http.delete(`/admin/products/${encodeURIComponent(id)}/image`));
