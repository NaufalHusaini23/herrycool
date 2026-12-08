"""RAG untuk chatbot Herry Cool (Side Quest): pencarian fakta bersumber berdasarkan MAKNA, bukan hanya kata.

Tiga komponen RAG:
  1. Model embedding : Gemini Embedding API (model pendukung siap pakai, boleh di Side Quest).
  2. Vector database : FAISS (IndexFlatIP, kemiripan kosinus). Kalau FAISS tidak terpasang, otomatis
                       pakai numpy (hasil sama; korpus hanya ±124 fakta).
  3. Model generation: Gemini (sudah ada di chatbot.py). Fakta hasil pencarian dimasukkan ke prompt.

Indeks dibuat SEKALI di laptop (butuh API key) lewat `python rag.py bangun`, lalu berkas di folder `rag/`
ikut diunggah ke GitHub. Saat server jalan, hanya pertanyaan pelanggan yang di-embed (1 panggilan kecil).
Kalau indeks belum ada, embedding gagal, atau kuota habis, chatbot otomatis kembali ke pencarian kata kunci
(tidak pernah membuat chatbot gagal menjawab).

Perintah:
    python rag.py bangun            # buat rag/indeks.faiss + rag/dokumen.json (butuh API key di .env)
    python rag.py cari "gwp r32"    # lihat fakta teratas untuk sebuah pertanyaan
"""
import json
import math
import os
import sys
import threading
from pathlib import Path

import numpy as np

BASE_DIR = Path(__file__).parent
DIR_RAG = BASE_DIR / "rag"
BERKAS_INDEKS = DIR_RAG / "indeks.faiss"
BERKAS_VEKTOR = DIR_RAG / "vektor.npy"     # cadangan untuk jalur numpy
BERKAS_DOK = DIR_RAG / "dokumen.json"
MODEL_EMBED = os.getenv("EMBED_MODEL", "gemini-embedding-001")
DIMENSI = int(os.getenv("EMBED_DIM", "768"))
MIN_SKOR = float(os.getenv("RAG_MIN_SKOR", "0.70"))   # ambang kemiripan kosinus; hasil kalibrasi notebook 05_evaluasi_rag: 0,70
MAKS_RAG = int(os.getenv("RAG_MAKS_FAKTA", "6"))

_kunci = threading.Lock()
_cache = {}


def teks_dokumen(f):
    """Teks satu fakta yang di-embed: jenis, merek, atribut, nilai (tanpa kode sumber)."""
    asal = "semua merek" if f["merek"] == "Semua merek" else f"merek {f['merek']}"
    return f"{f['jenis']} ({asal}): {f['atribut']} = {f['nilai']}"


def _normalisasi(m):
    m = np.asarray(m, dtype="float32")
    n = np.linalg.norm(m, axis=1, keepdims=True)
    n[n == 0] = 1.0
    return m / n


def _tunggu_dari_error(e, bawaan=60.0):
    """Ambil lama tunggu dari pesan 429 Gemini ('Please retry in 54.8s' / 'retryDelay': '54s')."""
    import re
    m = re.search(r"retry in ([\d.]+)s", str(e)) or re.search(r"retryDelay'?\W+(\d+)s", str(e))
    return float(m.group(1)) + 3 if m else bawaan


def embed(client, teks, tugas, per_menit=80):
    """Panggil Gemini Embedding. tugas: RETRIEVAL_DOCUMENT atau RETRIEVAL_QUERY.
    Kuota gratis: 100 teks per menit (tiap teks dihitung satu permintaan), jadi dikirim bertahap
    (maks `per_menit` teks per menit) dan menunggu otomatis bila kena 429.
    Mengembalikan array (n, DIMENSI) ternormalisasi."""
    import time

    from google.genai import types

    hasil, terkirim, mulai = [], 0, time.time()
    ukuran = 20
    for i in range(0, len(teks), ukuran):
        potong = teks[i:i + ukuran]
        # jaga laju: jangan melebihi per_menit teks dalam satu menit
        if terkirim + len(potong) > per_menit:
            sisa = 61 - (time.time() - mulai)
            if sisa > 0:
                print(f"  menunggu {sisa:.0f} detik agar tidak melewati batas kuota ...", flush=True)
                time.sleep(sisa)
            terkirim, mulai = 0, time.time()
        for percobaan in range(5):
            try:
                r = client.models.embed_content(
                    model=MODEL_EMBED, contents=potong,
                    config=types.EmbedContentConfig(task_type=tugas, output_dimensionality=DIMENSI))
                break
            except Exception as e:
                if "429" in str(e) and percobaan < 4 and len(teks) > 1:
                    jeda = _tunggu_dari_error(e)
                    print(f"  kena batas kuota, menunggu {jeda:.0f} detik lalu mencoba lagi ...", flush=True)
                    time.sleep(jeda)
                    terkirim, mulai = 0, time.time()
                else:
                    raise
        terkirim += len(potong)
        hasil += [e.values for e in r.embeddings]
        print(f"  {min(i + ukuran, len(teks))}/{len(teks)} teks selesai", flush=True) if len(teks) > 1 else None
    return _normalisasi(hasil)


def simpan_indeks(vektor, fakta):
    """Simpan vektor ke FAISS (kalau ada) dan ke .npy, plus daftar dokumen."""
    DIR_RAG.mkdir(exist_ok=True)
    np.save(BERKAS_VEKTOR, vektor)
    try:
        import faiss
        idx = faiss.IndexFlatIP(vektor.shape[1])  # inner product pada vektor ternormalisasi = kosinus
        idx.add(vektor)
        faiss.write_index(idx, str(BERKAS_INDEKS))
    except ImportError:
        print("FAISS belum terpasang: hanya vektor .npy yang disimpan (jalur numpy dipakai).")
    BERKAS_DOK.write_text(json.dumps(
        {"model": MODEL_EMBED, "dimensi": int(vektor.shape[1]),
         "dokumen": [{"id": f["id"], "teks": teks_dokumen(f)} for f in fakta]}, ensure_ascii=False, indent=1), encoding="utf-8")


def bangun(client):
    fakta = json.loads((BASE_DIR / "facts.json").read_text(encoding="utf-8"))
    vektor = embed(client, [teks_dokumen(f) for f in fakta], "RETRIEVAL_DOCUMENT")
    simpan_indeks(vektor, fakta)
    print(f"Indeks dibuat: {len(fakta)} fakta, dimensi {vektor.shape[1]}, model {MODEL_EMBED} -> folder rag/")


def _muat():
    """Muat indeks sekali. Mengembalikan None bila belum dibangun."""
    with _kunci:
        if "indeks" in _cache:
            return _cache["indeks"]
        if not BERKAS_DOK.exists() or not (BERKAS_VEKTOR.exists() or BERKAS_INDEKS.exists()):
            _cache["indeks"] = None
            return None
        dok = json.loads(BERKAS_DOK.read_text(encoding="utf-8"))["dokumen"]
        idx = None
        try:
            import faiss
            if BERKAS_INDEKS.exists():
                idx = faiss.read_index(str(BERKAS_INDEKS))
        except ImportError:
            idx = None
        vek = np.load(BERKAS_VEKTOR) if idx is None and BERKAS_VEKTOR.exists() else None
        if idx is None and vek is None:
            _cache["indeks"] = None
            return None
        _cache["indeks"] = {"idx": idx, "vek": vek, "dok": dok}
        return _cache["indeks"]


def tersedia():
    return _muat() is not None


def cari_vektor(q, k):
    """Cari k tetangga terdekat untuk satu vektor pertanyaan. Mengembalikan [(id_fakta, skor), ...]."""
    d = _muat()
    if d is None:
        return []
    q = _normalisasi(np.asarray(q, dtype="float32").reshape(1, -1))
    if d["idx"] is not None:
        skor, pos = d["idx"].search(q, k)
        pasangan = zip(pos[0], skor[0])
    else:
        s = (d["vek"] @ q[0])
        pos = np.argsort(-s)[:k]
        pasangan = ((i, s[i]) for i in pos)
    return [(d["dok"][int(i)]["id"], float(s)) for i, s in pasangan if i >= 0]


def cari_fakta(client, pertanyaan, facts, k=None, min_skor=None):
    """Fakta (dict dari facts.json) yang paling mirip maknanya dengan pertanyaan, di atas ambang.
    Mengembalikan [] bila indeks belum ada atau embedding gagal (pemanggil memakai pencarian kata kunci)."""
    if not tersedia() or client is None:
        return []
    k = k or MAKS_RAG
    ambang = MIN_SKOR if min_skor is None else min_skor
    try:
        q = embed(client, [pertanyaan], "RETRIEVAL_QUERY")[0]
    except Exception as e:  # kuota, jaringan, model: jangan sampai chatbot gagal
        print(f"[rag] embedding gagal, memakai pencarian kata kunci: {type(e).__name__}")
        return []
    by_id = {f["id"]: f for f in facts}
    return [by_id[i] for i, s in cari_vektor(q, k) if s >= ambang and i in by_id]


if __name__ == "__main__":
    if len(sys.argv) < 2 or sys.argv[1] not in ("bangun", "cari"):
        raise SystemExit(__doc__)
    import chatbot
    klien = chatbot.make_client()
    if sys.argv[1] == "bangun":
        bangun(klien)
    else:
        fakta = json.loads((BASE_DIR / "facts.json").read_text(encoding="utf-8"))
        q = " ".join(sys.argv[2:])
        d = _muat()
        if d is None:
            raise SystemExit("Indeks belum ada. Jalankan: python rag.py bangun")
        v = embed(klien, [q], "RETRIEVAL_QUERY")[0]
        by_id = {f["id"]: f for f in fakta}
        for i, s in cari_vektor(v, 8):
            f = by_id[i]
            print(f"{s:.3f}  [{i}] {teks_dokumen(f)}")
