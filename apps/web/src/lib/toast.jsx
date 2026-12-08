import { createContext, useCallback, useContext, useRef, useState } from "react";

const Ctx = createContext(() => {});
export const useToast = () => useContext(Ctx);

export function ToastProvider({ children }) {
  const [pesan, setPesan] = useState(null);
  const t = useRef(null);
  const tampil = useCallback((teks, jenis = "ok") => {
    clearTimeout(t.current);
    setPesan({ teks, jenis });
    t.current = setTimeout(() => setPesan(null), 5000);
  }, []);
  return (
    <Ctx.Provider value={tampil}>
      {children}
      <div aria-live="polite" role="status" className="pointer-events-none fixed inset-x-0 bottom-20 z-50 flex justify-center px-4 sm:bottom-6">
        {pesan && (
          <p className={"pointer-events-auto max-w-md rounded-md px-4 py-3 text-sm font-medium shadow-lg " + (pesan.jenis === "gagal" ? "bg-habis text-white" : "bg-tinta text-white")}>
            {pesan.teks}
          </p>
        )}
      </div>
    </Ctx.Provider>
  );
}
