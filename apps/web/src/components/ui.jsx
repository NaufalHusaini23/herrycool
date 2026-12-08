import * as RDialog from "@radix-ui/react-dialog";

export const kelasInput = "w-full rounded-md border border-garis bg-white px-3 py-2.5 text-base placeholder:text-baja/70 focus:border-biru";
export const kelasTombol = "inline-flex items-center justify-center gap-2 rounded-md px-4 py-2.5 text-sm font-semibold transition-colors disabled:opacity-60";
export const tombolUtama = `${kelasTombol} bg-biru text-white hover:bg-biru-tua`;
export const tombolBiasa = `${kelasTombol} border border-garis bg-white text-tinta hover:border-biru hover:text-biru-tua`;
export const tombolBahaya = `${kelasTombol} bg-habis text-white hover:bg-black`;

/** Kolom formulir: label, isian, petunjuk, dan pesan salah. */
export function Kolom({ label, id, petunjuk, galat, children }) {
  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-sm font-semibold">{label}</label>
      {children}
      {petunjuk && <p className="mt-1 text-sm text-baja">{petunjuk}</p>}
      {galat && <p role="alert" className="mt-1 text-sm font-medium text-habis">{galat}</p>}
    </div>
  );
}

/** Jendela dialog (Radix UI): fokus terkunci di dalam, Esc menutup, label dibaca pembaca layar. */
export function Dialog({ buka, onTutup, judul, children }) {
  return (
    <RDialog.Root open={buka} onOpenChange={(o) => { if (!o) onTutup(); }}>
      <RDialog.Portal>
        <RDialog.Overlay className="fixed inset-0 z-50 bg-tinta/55" />
        <RDialog.Content aria-describedby={undefined} className="fixed left-1/2 top-1/2 z-50 max-h-[92vh] w-[calc(100vw-1.5rem)] max-w-lg -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-xl bg-white shadow-2xl">
          <div className="p-5 sm:p-6">
            <div className="mb-4 flex items-start justify-between gap-3">
              <RDialog.Title className="text-xl font-bold">{judul}</RDialog.Title>
              <RDialog.Close aria-label="Tutup" className="-mr-2 -mt-1 rounded-md p-2 text-baja hover:bg-latar">✕</RDialog.Close>
            </div>
            {children}
          </div>
        </RDialog.Content>
      </RDialog.Portal>
    </RDialog.Root>
  );
}
