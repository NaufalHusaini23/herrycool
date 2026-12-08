import { useEffect, useMemo, useState } from "react";
import { adminProducts, tambahProduk, ubahProduk, unggahFoto, hapusFoto, recognize, pesanError } from "../../api.js";
import { useAsync } from "../../lib/useAsync.js";
import { useToast } from "../../lib/toast.jsx";
import { isiOtomatis } from "../../lib/isiOtomatis.js";
import { fmtAngka, fmtRupiah } from "../../lib/format.js";
import FotoProduk from "../../components/FotoProduk.jsx";
import { Memuat, Gagal } from "../../components/Keadaan.jsx";
import { Dialog, Kolom, kelasInput, tombolUtama, tombolBiasa } from "../../components/ui.jsx";

const SATUAN = ["per kg", "per can", "per kaleng", "per tabung", "per meter", "per pcs"];
const angka = (s) => parseFloat(String(s).replace(",", "."));

export default function KelolaProduk() {
  const { data, error, loading, lambat, ulang } = useAsync(adminProducts, []);
  const [daftar, setDaftar] = useState(null);
  const [form, setForm] = useState(null); // null | "baru" | produk
  const [foto, setFoto] = useState(null);
  const toast = useToast();
  useEffect(() => { if (data) setDaftar(data); }, [data]);

  function selesai(p, baru) {
    setDaftar((d) => (baru ? [...d, p] : d.map((x) => (x.id === p.id ? p : x))));
    setForm(null);
    toast(baru ? `Produk ${p.name} ditambahkan.` : `Produk ${p.name} diperbarui.`);
  }

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold">Produk dan harga</h2>
          <p className="mt-1 text-sm text-baja">Tambah produk baru dan ubah harga. Perubahan harga tercatat di riwayat aktivitas. Untuk mengubah stok, pakai menu Stok.</p>
        </div>
        <button onClick={() => setForm("baru")} className={tombolUtama}>+ Tambah produk baru</button>
      </div>
      <div className="mt-4">
        {loading && <Memuat lambat={lambat} />}
        {error && <Gagal pesan={error} onUlang={ulang} />}
        {daftar && (
          <ul className="divide-y divide-garis overflow-hidden rounded-md border border-garis bg-white">
            {daftar.map((p) => (
              <li key={p.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 p-3 sm:p-4">
                <FotoProduk produk={p} ukuran={52} className="shrink-0 rounded-lg" />
                <div className="min-w-0 flex-1 basis-48">
                  <p className="font-semibold leading-snug">{p.name}</p>
                  <p className="text-sm text-baja">{p.id} · {p.brand}</p>
                </div>
                <p className="font-bold">{fmtRupiah(p.price_rp)} <span className="text-sm font-normal text-baja">{p.price_unit}</span></p>
                <button onClick={() => setFoto(p)} className={tombolBiasa}>Foto</button>
                <button onClick={() => setForm(p)} className={tombolBiasa}>Ubah</button>
              </li>
            ))}
          </ul>
        )}
      </div>
      <Dialog buka={!!foto} onTutup={() => setFoto(null)} judul={foto ? `Foto: ${foto.name}` : ""}>
        {foto && <FormFoto produk={daftar.find((x) => x.id === foto.id) || foto} onUbah={(p) => { setDaftar((d) => d.map((x) => (x.id === p.id ? p : x))); setFoto(p); }} onTutup={() => setFoto(null)} />}
      </Dialog>
      <Dialog buka={!!form} onTutup={() => setForm(null)} judul={form === "baru" ? "Tambah produk baru" : form ? `Ubah: ${form.name}` : ""}>
        {form && <FormProduk awal={form === "baru" ? null : form} semua={daftar || []} onSelesai={selesai} onBatal={() => setForm(null)} />}
      </Dialog>
    </div>
  );
}

function FormProduk({ awal, semua, onSelesai, onBatal }) {
  const baru = !awal;
  const [v, setV] = useState({
    nama: awal?.name ?? "", jenis: "", kategori: "", kemasan: "", merek: awal?.brand ?? "Tanpa merek",
    harga: awal?.price_rp ?? "", satuan: "per kg", stok: "0", batas: awal?.low_threshold ?? "",
    pengganti: awal?.replacements ?? [],
  });
  const [galat, setGalat] = useState("");
  const [proses, setProses] = useState(false);
  const [otoProses, setOtoProses] = useState(false);
  const [info, setInfo] = useState(null); // {jenis: "ok"|"ragu"|"luar", pesan}
  const set = (k) => (e) => setV((s) => ({ ...s, [k]: e.target.value }));
  const opsi = (k) => useMemo(() => Array.from(new Set(semua.map(k))), []); // eslint-disable-line react-hooks/rules-of-hooks
  const jenisAda = opsi((p) => p.product_type), kategoriAda = opsi((p) => p.category), kemasanAda = opsi((p) => p.packaging);

  async function isiDariNama() {
    setGalat(""); setInfo(null);
    if (v.nama.trim().length < 3) return setGalat("Ketik nama produk dulu (minimal 3 huruf).");
    setOtoProses(true);
    try {
      const r = await recognize(v.nama.trim());
      if (!r.in_scope) {
        setInfo({ jenis: "luar", pesan: "Model tidak mengenali nama ini sebagai salah satu jenis toko (freon, kabel NYM, pipa AC). Isi jenis dan kategori sendiri." });
      } else {
        const h = isiOtomatis(v.nama, r.product_type, semua);
        setV((s) => ({ ...s, jenis: h.jenis ?? s.jenis, kategori: h.kategori ?? s.kategori, kemasan: h.kemasan ?? s.kemasan, merek: h.merek ?? s.merek, satuan: h.satuan ?? s.satuan }));
        setInfo(r.low_confidence
          ? { jenis: "ragu", pesan: `Model kurang yakin (${Math.round(r.confidence * 100)}%). Periksa isian di bawah dengan teliti.` }
          : { jenis: "ok", pesan: `Terisi otomatis (keyakinan model ${Math.round(r.confidence * 100)}%). Periksa dulu, lalu koreksi bila perlu.` });
      }
    } catch (err) { setGalat(pesanError(err)); }
    setOtoProses(false);
  }

  async function simpan(e) {
    e.preventDefault();
    setGalat("");
    const harga = Math.round(angka(v.harga));
    if (!Number.isFinite(harga) || harga < 0) return setGalat("Harga harus berupa angka (rupiah).");
    const batas = String(v.batas).trim() === "" ? null : angka(v.batas);
    if (batas !== null && !(batas >= 0)) return setGalat("Batas tinggal sedikit harus berupa angka, atau kosongkan.");
    setProses(true);
    try {
      if (baru) {
        const stok = angka(v.stok);
        if (!(stok >= 0)) throw Object.assign(new Error(), { response: { status: 422, data: { detail: "Stok awal harus berupa angka." } } });
        onSelesai(await tambahProduk({ nama: v.nama, jenis: v.jenis, kategori: v.kategori, kemasan: v.kemasan, merek: v.merek || "Tanpa merek", harga_rp: harga, satuan_harga: v.satuan, stok, batas_rendah: batas, pengganti: v.pengganti }), true);
      } else {
        onSelesai(await ubahProduk(awal.id, { nama: v.nama, merek: v.merek, harga_rp: harga, batas_rendah: batas, pengganti: v.pengganti }), false);
      }
    } catch (err) { setGalat(pesanError(err)); setProses(false); }
  }
  const lain = semua.filter((p) => p.id !== awal?.id);
  const alihPengganti = (id) => setV((s) => ({ ...s, pengganti: s.pengganti.includes(id) ? s.pengganti.filter((x) => x !== id) : [...s.pengganti, id].slice(0, 10) }));

  return (
    <form onSubmit={simpan} className="space-y-4">
      <Kolom label="Nama produk" id="nm"><input id="nm" value={v.nama} onChange={set("nama")} required minLength={3} className={kelasInput} placeholder="Contoh: Freon R32 Ecer 2" /></Kolom>
      {baru && (
        <>
          <div>
            <button type="button" onClick={isiDariNama} disabled={otoProses} className={tombolBiasa}>{otoProses ? "Mengenali..." : "Isi otomatis dari nama"}</button>
            {info && <p role="status" className={"mt-2 rounded px-3 py-2 text-sm " + (info.jenis === "ok" ? "bg-aman-muda text-aman" : "bg-rendah-muda text-rendah")}>{info.pesan}</p>}
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Kolom label="Jenis" id="jn" petunjuk="Pilih yang ada, atau ketik jenis baru."><input id="jn" list="dl-jenis" value={v.jenis} onChange={set("jenis")} required className={kelasInput} placeholder="Freon R32" /></Kolom>
            <Kolom label="Kategori" id="kt"><input id="kt" list="dl-kat" value={v.kategori} onChange={set("kategori")} required className={kelasInput} placeholder="Freon" /></Kolom>
            <Kolom label="Kemasan" id="km"><input id="km" list="dl-kem" value={v.kemasan} onChange={set("kemasan")} required className={kelasInput} placeholder="Ecer" /></Kolom>
            <Kolom label="Satuan harga" id="st">
              <select id="st" value={v.satuan} onChange={set("satuan")} className={kelasInput}>{SATUAN.map((s) => <option key={s}>{s}</option>)}</select>
            </Kolom>
          </div>
          <datalist id="dl-jenis">{jenisAda.map((x) => <option key={x} value={x} />)}</datalist>
          <datalist id="dl-kat">{kategoriAda.map((x) => <option key={x} value={x} />)}</datalist>
          <datalist id="dl-kem">{kemasanAda.map((x) => <option key={x} value={x} />)}</datalist>
        </>
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        <Kolom label="Merek" id="mr"><input id="mr" value={v.merek} onChange={set("merek")} required className={kelasInput} /></Kolom>
        <Kolom label={`Harga (Rp${baru ? "" : ` ${awal.price_unit}`})`} id="hg"><input id="hg" inputMode="numeric" value={v.harga} onChange={set("harga")} required className={kelasInput} placeholder="195000" /></Kolom>
        {baru && <Kolom label="Stok awal" id="sa"><input id="sa" inputMode="decimal" value={v.stok} onChange={set("stok")} className={kelasInput} /></Kolom>}
        <Kolom label="Dianggap 'tinggal sedikit' jika stok ≤" id="bt" petunjuk="Boleh dikosongkan. Contoh: isi 3 agar stok 3 atau kurang muncul sebagai tinggal sedikit.">
          <input id="bt" inputMode="decimal" value={v.batas ?? ""} onChange={set("batas")} className={kelasInput} />
        </Kolom>
      </div>
      <details className="rounded-md border border-garis">
        <summary className="cursor-pointer px-3 py-2.5 text-sm font-semibold">Produk pengganti saat habis ({v.pengganti.length} dipilih)</summary>
        <div className="max-h-48 space-y-1 overflow-y-auto border-t border-garis p-3">
          {lain.map((p) => (
            <label key={p.id} className="flex items-center gap-2 text-sm"><input type="checkbox" checked={v.pengganti.includes(p.id)} onChange={() => alihPengganti(p.id)} />{p.name}</label>
          ))}
        </div>
      </details>
      {galat && <p role="alert" className="rounded bg-habis-muda p-3 text-sm font-medium text-habis">{galat}</p>}
      <div className="flex justify-end gap-2">
        <button type="button" onClick={onBatal} className={tombolBiasa}>Batal</button>
        <button type="submit" disabled={proses} className={tombolUtama}>{proses ? "Menyimpan..." : baru ? "Tambah produk" : "Simpan perubahan"}</button>
      </div>
    </form>
  );
}

/** Perkecil foto di browser (maks 900 px, JPEG) supaya muat batas 1 MB dan cepat dimuat di ponsel pelanggan. */
async function perkecil(file) {
  const bmp = await createImageBitmap(file);
  const skala = Math.min(1, 900 / Math.max(bmp.width, bmp.height));
  const c = document.createElement("canvas");
  c.width = Math.round(bmp.width * skala); c.height = Math.round(bmp.height * skala);
  const g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); g.drawImage(bmp, 0, 0, c.width, c.height);
  return new Promise((ok, gagal) => c.toBlob((b) => (b ? ok(b) : gagal(new Error("gagal"))), "image/jpeg", 0.85));
}

function FormFoto({ produk, onUbah, onTutup }) {
  const toast = useToast();
  const [proses, setProses] = useState(false);
  const [galat, setGalat] = useState("");
  async function pilih(e) {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (!f) return;
    setGalat("");
    if (!/^image\/(jpeg|png|webp)$/.test(f.type)) return setGalat("Pilih file gambar JPG, PNG, atau WebP.");
    setProses(true);
    try {
      const blob = await perkecil(f);
      const p = await unggahFoto(produk.id, blob);
      onUbah(p); toast("Foto produk disimpan.");
    } catch (err) { setGalat(err?.response ? pesanError(err) : "Foto tidak bisa dibaca. Coba file gambar lain."); }
    setProses(false);
  }
  async function hapus() {
    setProses(true); setGalat("");
    try { onUbah(await hapusFoto(produk.id)); toast("Foto dihapus. Kembali memakai ilustrasi."); } catch (err) { setGalat(pesanError(err)); }
    setProses(false);
  }
  return (
    <div className="space-y-4">
      <FotoProduk produk={produk} className="mx-auto w-48 rounded-xl" />
      <p className="text-sm text-baja">{produk.image_url ? "Foto sekarang ditampilkan di katalog dan halaman produk." : "Belum ada foto. Katalog memakai ilustrasi sesuai jenis barang. Unggah foto barang asli agar pelanggan mudah mengenalinya."}</p>
      <label className={tombolUtama + " w-full cursor-pointer " + (proses ? "opacity-60" : "")}>
        {proses ? "Memproses..." : produk.image_url ? "Ganti foto" : "Pilih foto dari galeri atau kamera"}
        <input type="file" accept="image/jpeg,image/png,image/webp" onChange={pilih} disabled={proses} className="sr-only" />
      </label>
      {galat && <p role="alert" className="rounded bg-habis-muda p-3 text-sm font-medium text-habis">{galat}</p>}
      <div className="flex justify-end gap-2">
        {produk.image_url && <button onClick={hapus} disabled={proses} className={tombolBiasa}>Hapus foto</button>}
        <button onClick={onTutup} className={tombolBiasa}>Selesai</button>
      </div>
    </div>
  );
}
