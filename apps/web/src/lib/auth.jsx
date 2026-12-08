import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { login as apiLogin, me as apiMe } from "../api.js";
import { ambilToken, hapusToken, simpanToken } from "./sesi.js";

const Ctx = createContext(null);
export const useAuth = () => useContext(Ctx);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [siap, setSiap] = useState(!ambilToken());
  const [sesiHabis, setSesiHabis] = useState(false);

  useEffect(() => {
    if (ambilToken()) apiMe().then((r) => setUser(r.user)).catch(() => hapusToken()).finally(() => setSiap(true));
    const habis = () => { setUser(null); setSesiHabis(true); };
    window.addEventListener("sesi-habis", habis);
    return () => window.removeEventListener("sesi-habis", habis);
  }, []);

  const masuk = useCallback(async (username, password) => {
    const r = await apiLogin(username, password);
    simpanToken(r.token);
    setUser(r.user);
    setSesiHabis(false);
    return r.user;
  }, []);
  const keluar = useCallback(() => { hapusToken(); setUser(null); }, []);

  const nilai = useMemo(() => ({ user, siap, masuk, keluar, sesiHabis, adalahPemilik: user?.role === "owner" }), [user, siap, masuk, keluar, sesiHabis]);
  return <Ctx.Provider value={nilai}>{children}</Ctx.Provider>;
}
