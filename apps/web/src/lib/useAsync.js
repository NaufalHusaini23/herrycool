import { useCallback, useEffect, useRef, useState } from "react";
import { pesanError } from "../api.js";

/** Jalankan fungsi async saat mount / saat deps berubah. Mengembalikan {data, error, loading, lambat, ulang}.
 *  lambat = true bila lebih dari 6 detik (server gratis bisa tidur dan perlu waktu bangun). */
export function useAsync(fn, deps = []) {
  const [state, setState] = useState({ data: null, error: null, loading: true, lambat: false });
  const idRef = useRef(0);

  const jalan = useCallback(() => {
    const id = ++idRef.current;
    setState({ data: null, error: null, loading: true, lambat: false });
    const t = setTimeout(() => {
      if (id === idRef.current) setState((s) => (s.loading ? { ...s, lambat: true } : s));
    }, 6000);
    fn()
      .then((data) => id === idRef.current && setState({ data, error: null, loading: false, lambat: false }))
      .catch((e) => id === idRef.current && setState({ data: null, error: pesanError(e), loading: false, lambat: false }))
      .finally(() => clearTimeout(t));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  useEffect(() => { jalan(); return () => { idRef.current++; }; }, [jalan]);
  return { ...state, ulang: jalan };
}
