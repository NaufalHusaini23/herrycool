/** Keadaan sementara: memuat, gagal, kosong. Pesan menjelaskan apa yang terjadi dan apa yang bisa dilakukan. */
export function Memuat({ lambat, baris = 3 }) {
  return (
    <div role="status" aria-live="polite">
      <div className="space-y-3" aria-hidden>
        {Array.from({ length: baris }).map((_, i) => (
          <div key={i} className="kerangka h-16" />
        ))}
      </div>
      <p className="mt-3 text-sm text-baja">
        {lambat
          ? "Server sedang bangun dari mode tidur, biasanya butuh sampai 30 detik. Mohon tunggu."
          : "Memuat data..."}
      </p>
    </div>
  );
}

export function Gagal({ pesan, onUlang }) {
  return (
    <div role="alert" className="rounded-lg border border-habis/30 bg-habis-muda p-4">
      <p className="font-medium text-habis">Data belum bisa dimuat</p>
      <p className="mt-1 text-sm text-tinta">{pesan}</p>
      {onUlang && (
        <button onClick={onUlang} className="mt-3 rounded-md bg-tinta px-4 py-2 text-sm font-medium text-white hover:bg-tinta-2">
          Muat ulang
        </button>
      )}
    </div>
  );
}

export function Kosong({ judul, isi, aksi }) {
  return (
    <div className="rounded-lg border border-dashed border-garis bg-kertas p-8 text-center">
      <p className="font-display text-xl font-semibold">{judul}</p>
      {isi && <p className="mx-auto mt-1 max-w-md text-sm text-baja">{isi}</p>}
      {aksi}
    </div>
  );
}
