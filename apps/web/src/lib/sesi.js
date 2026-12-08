// Token masuk disimpan di sessionStorage: hilang saat tab ditutup (lebih aman di komputer bersama toko).
let cadangan = null;
export const ambilToken = () => {
  try { return sessionStorage.getItem("hc_token"); } catch { return cadangan; }
};
export const simpanToken = (t) => {
  try { sessionStorage.setItem("hc_token", t); } catch { cadangan = t; }
};
export const hapusToken = () => {
  try { sessionStorage.removeItem("hc_token"); } catch { cadangan = null; }
};
