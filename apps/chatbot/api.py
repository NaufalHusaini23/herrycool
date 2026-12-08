"""
API Chatbot Herry Cool (FastAPI)

Fungsinya: membungkus chatbot.py supaya bisa dipanggil dari website.
API key Gemini hanya ada di server ini, TIDAK PERNAH dikirim ke browser.

Cara menjalankan (dari folder ini):
    python -m uvicorn api:app --reload

Lalu buka:
    http://127.0.0.1:8000/demo   -> halaman contoh dengan ikon chat
    http://127.0.0.1:8000/docs   -> dokumentasi API otomatis (Swagger)

Mode contoh tanpa Gemini (tidak butuh API key, tidak memakai kuota):
    Windows (CMD)  : set MOCK_MODE=1 && python -m uvicorn api:app --reload
    Mac/Linux      : MOCK_MODE=1 python -m uvicorn api:app --reload
"""

import os
import secrets
import threading
import time
from collections import defaultdict, deque
from contextlib import asynccontextmanager
from pathlib import Path
from typing import Literal, Optional

from dotenv import load_dotenv
from fastapi import Depends, FastAPI, HTTPException, Request, Security
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, RedirectResponse
from fastapi.security import APIKeyHeader
from pydantic import BaseModel, Field, field_validator

import chatbot

BASE_DIR = Path(__file__).parent
load_dotenv(BASE_DIR / ".env")

# Mode contoh: jawaban palsu tanpa memanggil Gemini. Berguna untuk tim Full-Stack
# yang sedang membangun tampilan dan belum punya API key.
MOCK_MODE = os.getenv("MOCK_MODE", "0") == "1"

# Batas permintaan per alamat IP per menit. Melindungi kuota gratis Gemini.
# Catatan: kalau API dipanggil oleh back-end website, semua pelanggan terlihat berasal dari
# SATU alamat IP (milik back-end), jadi angka ini berlaku untuk seluruh pengunjung sekaligus.
# Atur sesuai perkiraan lalu lintas. Nilai 0 = pembatas dimatikan.
BATAS_PER_MENIT = int(os.getenv("RATE_LIMIT_PER_MINUTE", "20"))

# Kunci rahasia. Kalau diisi, setiap permintaan ke /chat wajib membawa header
# "X-API-Key: <kunci>". Wajib diisi saat API sudah online, supaya orang asing tidak
# bisa menghabiskan kuota Gemini Anda. Kosong = tanpa kunci (untuk pengembangan lokal).
API_TOKEN = os.getenv("API_TOKEN", "")

# Halaman /demo hanya untuk pengembangan lokal. Matikan saat online (ENABLE_DEMO=0).
ENABLE_DEMO = os.getenv("ENABLE_DEMO", "1") == "1"

PRODUCTS = chatbot.load_products()
FACTS = chatbot.load_facts()
_client = None
_client_lock = threading.Lock()


def get_client():
    """Buat koneksi Gemini sekali saja, lalu dipakai ulang."""
    global _client
    with _client_lock:
        if _client is None:
            _client = chatbot.make_client()
        return _client


@asynccontextmanager
async def lifespan(app):
    # Gagal cepat dan jelas saat server dinyalakan kalau API key belum diisi.
    if not MOCK_MODE:
        get_client()
    yield


app = FastAPI(
    title="API Chatbot Herry Cool",
    description=(
        "Chatbot product knowledge untuk toko suku cadang AC Herry Cool. "
        "Pelanggan bertanya bebas, bot menjawab berdasarkan katalog toko."
    ),
    version="1.0.0",
    lifespan=lifespan,
)

# CORS: izinkan website memanggil API ini dari browser.
# Saat pengembangan boleh "*". Saat deploy, isi ALLOWED_ORIGINS dengan alamat website
# yang sebenarnya, misalnya: ALLOWED_ORIGINS=https://herrycool.example.com
origins = [o.strip() for o in os.getenv("ALLOWED_ORIGINS", "*").split(",") if o.strip()]
app.add_middleware(CORSMiddleware, allow_origins=origins, allow_methods=["*"], allow_headers=["*"])


# ---------------------------------------------------------------------------
# Bentuk data (kontrak API)
# ---------------------------------------------------------------------------
class Pesan(BaseModel):
    role: Literal["user", "assistant"] = Field(description="Siapa yang menulis pesan ini")
    content: str = Field(max_length=2000, description="Isi pesan")


class ChatRequest(BaseModel):
    message: str = Field(min_length=1, max_length=500, description="Pesan terbaru dari pelanggan")
    history: list[Pesan] = Field(
        default_factory=list,
        max_length=20,
        description="Percakapan sebelumnya, urut dari yang paling lama. Disimpan oleh website, bukan server.",
    )
    product_id: Optional[str] = Field(
        default=None,
        description="Opsional: ID produk yang sedang dibuka pelanggan. ID yang tidak dikenal diabaikan.",
    )

    @field_validator("message")
    @classmethod
    def tidak_kosong(cls, v):
        if not v.strip():
            raise ValueError("message tidak boleh kosong")
        return v.strip()

    model_config = {
        "json_schema_extra": {
            "examples": [
                {
                    "message": "stoknya ada?",
                    "history": [
                        {"role": "assistant", "content": "Selamat datang di Herry Cool! ..."},
                        {"role": "user", "content": "ada kompresor 1,5 PK?"},
                        {"role": "assistant", "content": "Ada, FrostTech FT-150 ..."},
                    ],
                    "product_id": None,
                }
            ]
        }
    }


class ProdukTerkait(BaseModel):
    id: str
    name: str
    price_rp: int = Field(description="Harga dalam rupiah, untuk SATU satuan (lihat price_unit)")
    price_unit: str = Field(description="Satuan harga, misalnya 'per kg', 'per can', 'per meter'")
    stock: float = Field(description="Jumlah stok, bisa pecahan (misalnya 9.6). Satuannya sama dengan stock_unit")
    stock_unit: str = Field(description="Satuan stok, misalnya 'kg', 'can', 'meter'")
    stock_status: str = Field(description="Normal, Rendah, atau Habis")
    brand: str = Field(default="", description="Merek (bisa 'Tanpa merek' untuk produk ecer)")
    packaging: str = Field(default="", description="Kemasan, misalnya Ecer, Can, Kaleng, Tabung")
    product_type: str = Field(default="", description="Jenis produk, misalnya 'Freon R32', 'Kabel NYM'. Untuk ikon dan pengelompokan")


class Sumber(BaseModel):
    n: int = Field(description="Nomor sumber, sama dengan penanda [n] di dalam answer")
    label: str = Field(description="Nama sumber")
    url: str = Field(description="Tautan sumber (bisa kosong)")
    level: Literal["A", "B"] = Field(description="A = sumber resmi, B = sumber sekunder")


class ChatResponse(BaseModel):
    answer: str = Field(
        description="Jawaban bot (boleh berisi **tebal** dan daftar berpoin). Fakta bersumber ditandai [1], [2], ..."
    )
    status: Literal["ok", "unavailable"] = Field(
        description="ok = berhasil. unavailable = layanan AI sedang gangguan (answer berisi pesan untuk pelanggan)"
    )
    related_products: list[ProdukTerkait] = Field(
        description="Produk yang kemungkinan dimaksud, bisa ditampilkan sebagai kartu produk"
    )
    sources: list[Sumber] = Field(
        default_factory=list,
        description="Sumber untuk penanda [n] di dalam answer. Kosong kalau jawaban tidak mengutip fakta",
    )


class ExplainRequest(BaseModel):
    product_id: str = Field(min_length=1, max_length=40, description="ID produk, misalnya P020")


class BarisTabel(BaseModel):
    scope: str = Field(description="'Semua merek' (sifat jenis produk) atau nama merek/nama dagang")
    attribute: str = Field(description="Nama atribut, misalnya GWP atau Nomor CAS")
    value: str = Field(description="Nilai beserta satuannya")
    source: int = Field(description="Nomor sumber, sama dengan nomor di daftar sources")
    level: Literal["A", "B"] = Field(description="A = sumber resmi, B = sumber sekunder")


class Rekomendasi(BaseModel):
    product: ProdukTerkait
    tag: str = Field(description="Label singkat jenis rekomendasi, mis. 'Lebih murah', 'Pengganti dari toko'")
    reasons: list[str] = Field(description="Alasan produk ini disarankan, kalimat biasa untuk pelanggan")


class ExplainResponse(BaseModel):
    product: ProdukTerkait
    explanation: str = Field(
        description="Penjelasan singkat. Kalau explanation_source = ai, fakta ditandai [n] sesuai daftar sources"
    )
    explanation_source: Literal["ai", "fallback"] = Field(
        description="ai = ditulis Gemini. fallback = teks sederhana dari data kasir, tanpa AI"
    )
    status: Literal["ok", "unavailable"] = Field(
        description="ok = penjelasan AI berhasil. unavailable = layanan AI gangguan (tabel tetap lengkap)"
    )
    comparison_table: list[BarisTabel] = Field(
        description="Tabel fakta bersumber untuk jenis produk ini. TIDAK memakai AI, jadi selalu tersedia"
    )
    replacements: list[ProdukTerkait] = Field(
        description="Pengganti yang stoknya ada. Hanya terisi kalau produk ini stoknya habis"
    )
    replacement_message: Optional[str] = Field(
        default=None, description="Terisi 'Belum ada pengganti yang tersedia.' kalau stok habis dan tidak ada pengganti"
    )
    recommendations: list[Rekomendasi] = Field(
        description="Produk lain yang disarankan beserta alasannya. Stok habis: pengganti. Stok ada: yang lebih murah, "
        "stok lebih banyak, merek atau kemasan lain. Berdasarkan aturan dan data, tanpa AI. Bisa kosong"
    )
    recommendation_note: str = Field(
        description="Catatan yang sebaiknya ditampilkan di dekat rekomendasi (kualitas merek tidak dinilai, isi kemasan tidak tercatat)"
    )
    sources: list[Sumber]


class SambutanResponse(BaseModel):
    greeting: str


# ---------------------------------------------------------------------------
# Pemeriksaan kunci rahasia
# ---------------------------------------------------------------------------
_header_kunci = APIKeyHeader(name="X-API-Key", auto_error=False, description="Kunci rahasia (API_TOKEN)")


def cek_kunci(kunci: Optional[str] = Security(_header_kunci)):
    """Tolak permintaan tanpa kunci yang benar, kalau API_TOKEN diaktifkan."""
    if not API_TOKEN:
        return
    # compare_digest membandingkan dengan waktu konstan (lebih aman dari == biasa).
    if not kunci or not secrets.compare_digest(kunci.encode(), API_TOKEN.encode()):
        raise HTTPException(status_code=401, detail="Kunci API tidak valid atau tidak disertakan.")


# ---------------------------------------------------------------------------
# Pembatas laju sederhana (di memori, per alamat IP)
# ---------------------------------------------------------------------------
_log_permintaan = defaultdict(deque)
_kunci_laju = threading.Lock()


def batasi_laju(request: Request):
    if BATAS_PER_MENIT <= 0:
        return
    ip = request.client.host if request.client else "tidak-diketahui"
    sekarang = time.time()
    with _kunci_laju:
        antrean = _log_permintaan[ip]
        while antrean and sekarang - antrean[0] > 60:
            antrean.popleft()
        if len(antrean) >= BATAS_PER_MENIT:
            raise HTTPException(
                status_code=429,
                detail="Terlalu banyak pesan dalam waktu singkat. Silakan tunggu sebentar lalu coba lagi.",
            )
        antrean.append(sekarang)


# ---------------------------------------------------------------------------
# Fungsi bantu
# ---------------------------------------------------------------------------
def pasangan_riwayat(history):
    """
    Ubah daftar pesan [{role, content}] menjadi pasangan (pertanyaan, jawaban)
    seperti yang dipakai chatbot.py. Pesan yang tidak berpasangan (misalnya
    sambutan di awal) dilewati.
    """
    pasangan, tanya = [], None
    for m in history:
        if m.role == "user":
            tanya = m.content
        elif tanya is not None:
            pasangan.append((tanya, m.content))
            tanya = None
    return pasangan


CATATAN_REKOMENDASI = (
    "Merek dan kualitas bisa berbeda, dan data kami tidak menilai kualitas antarmerek. "
    "Isi kemasan (can, kaleng, tabung) tidak tercatat, jadi tanyakan ke toko sebelum membeli."
)


def ke_produk_terkait(produk):
    return [
        ProdukTerkait(
            id=p["id"],
            name=p["nama"],
            price_rp=p["harga_rp"],
            price_unit=p["satuan_harga"],
            stock=p["stok"],
            stock_unit=chatbot.satuan_stok(p),
            stock_status=p["status_stok"],
            brand=p["merek"],
            packaging=p["kemasan"],
            product_type=p.get("jenis", ""),
        )
        for p in produk
    ]


# ---------------------------------------------------------------------------
# Endpoint
# ---------------------------------------------------------------------------
@app.get("/", include_in_schema=False)
def beranda():
    return RedirectResponse("/demo" if ENABLE_DEMO else "/docs")


@app.get("/demo", include_in_schema=False)
def demo():
    if not ENABLE_DEMO:
        raise HTTPException(status_code=404, detail="Halaman demo dimatikan.")
    return FileResponse(BASE_DIR / "demo.html")


@app.get("/demo-produk", include_in_schema=False)
def demo_produk():
    if not ENABLE_DEMO:
        raise HTTPException(status_code=404, detail="Halaman demo dimatikan.")
    return FileResponse(BASE_DIR / "demo-produk.html")


@app.get("/chatbot-widget.js", include_in_schema=False)
def widget():
    # File widget aman dibuka siapa saja (tidak berisi rahasia), jadi tidak ikut dimatikan ENABLE_DEMO.
    return FileResponse(BASE_DIR / "chatbot-widget.js", media_type="application/javascript")


@app.get("/health", summary="Cek apakah layanan hidup")
def health():
    return {"status": "ok", "mode": "mock" if MOCK_MODE else "live", "product_count": len(PRODUCTS), "fact_count": len(FACTS)}


@app.get("/greeting", response_model=SambutanResponse, summary="Teks sambutan saat jendela chat dibuka")
def greeting():
    return {"greeting": chatbot.SAMBUTAN}


@app.get(
    "/products",
    response_model=list[ProdukTerkait],
    summary="Daftar seluruh produk toko (data kasir, dengan satuan harga dan stok)",
    dependencies=[Depends(cek_kunci)],
)
def products():
    return ke_produk_terkait(PRODUCTS)


# ---------------------------------------------------------------------------
# Model AI buatan sendiri (scikit-learn): /recognize dan /compare
# Dimuat malas (saat pertama dipakai) supaya server tetap cepat menyala dan hemat RAM.
# ---------------------------------------------------------------------------
import json as _json

import joblib

DIR_MODEL = BASE_DIR / "model"
_model_lock = threading.Lock()
_model_cache = {}


def muat_model(nama):
    """Muat model dari disk sekali, lalu dipakai ulang. Error ramah kalau file model belum ada."""
    with _model_lock:
        if nama not in _model_cache:
            berkas = {"m1": "model1_pengenal.joblib", "m2": "model2_pembanding.joblib", "intent": "model_intent.joblib"}[nama]
            jalur = DIR_MODEL / berkas
            if not jalur.exists():
                raise HTTPException(status_code=503, detail=f"File model {berkas} belum ada di folder model/.")
            _model_cache[nama] = joblib.load(jalur)
            if nama == "m2":
                _model_cache["katalog_pemb"] = _json.loads((DIR_MODEL / "katalog_pembanding.json").read_text(encoding="utf-8"))
        return _model_cache[nama]


class RecognizeRequest(BaseModel):
    text: str = Field(..., min_length=1, max_length=300, description="Teks nama produk, mis. 'Jual Freon R 32 Chemours'")


class KelasSkor(BaseModel):
    label: str
    probability: float


class RecognizeResponse(BaseModel):
    text: str
    product_type: str = Field(..., description="Jenis produk hasil tebakan model (8 kelas, termasuk 'Di luar cakupan')")
    confidence: float
    in_scope: bool = Field(..., description="False bila model menilai teks bukan salah satu 7 jenis produk yang dikenali")
    low_confidence: bool = Field(..., description="True bila keyakinan di bawah 0,5: sebaiknya dicek manusia")
    top: list[KelasSkor]


class CompareRequest(BaseModel):
    text: str = Field(..., min_length=1, max_length=300, description="Teks nama produk toko")
    top_k: int = Field(5, ge=1, le=10)


class PembandingItem(BaseModel):
    id: str
    name: str
    product_type: str
    brand: str
    packaging: str
    score: float = Field(..., description="Skor kemiripan 0-2 (makin besar makin relevan)")
    estimated_relevance: Literal["sama_persis", "jenis_sama", "beda_jenis"]
    reasons: list[str] = Field(default_factory=list, description="Alasan produk ini dianggap mirip (atau tidak), kalimat biasa")
    source: Literal["data_sintetis"] = "data_sintetis"


class CompareResponse(BaseModel):
    text: str
    results: list[PembandingItem]
    note: str


@app.post(
    "/recognize",
    response_model=RecognizeResponse,
    summary="Model 1: kenali jenis produk dari teks nama (TF-IDF + MLP, dibangun sendiri)",
    dependencies=[Depends(cek_kunci)],
)
def recognize(req: RecognizeRequest, request: Request):
    batasi_laju(request)
    m = muat_model("m1")
    model = m["model"]
    pr = model.predict_proba([req.text])[0]
    kelas = list(model.classes_)
    urut = sorted(range(len(kelas)), key=lambda i: -pr[i])
    teratas = urut[0]
    return RecognizeResponse(
        text=req.text,
        product_type=kelas[teratas],
        confidence=round(float(pr[teratas]), 3),
        in_scope=kelas[teratas] != "Di luar cakupan",
        low_confidence=bool(pr[teratas] < 0.5),
        top=[KelasSkor(label=kelas[i], probability=round(float(pr[i]), 3)) for i in urut[:3]],
    )


class IntentRequest(BaseModel):
    text: str = Field(..., min_length=1, max_length=500, description="Pesan pelanggan, mis. 'ada freon r32 ga?'")


class IntentResponse(BaseModel):
    text: str
    intent: Literal["tanya_produk", "tanya_teknis", "pemesanan", "keluhan", "sapaan", "di_luar_topik"]
    confidence: float
    low_confidence: bool = Field(..., description="True bila keyakinan < 0,5")
    top: list[KelasSkor]
    suggested_action: str = Field(..., description="Saran penanganan untuk back-end (bukan perintah)")


AKSI_INTENT = {
    "tanya_produk": "Jawab dari data katalog dan stok (POST /chat).",
    "tanya_teknis": "Jawab dari fakta bersumber (POST /chat atau /explain).",
    "pemesanan": "Chatbot belum memproses pesanan: arahkan pelanggan menghubungi toko.",
    "keluhan": "Teruskan ke pemilik usaha dan beri tahu pelanggan bahwa keluhannya dicatat.",
    "sapaan": "Balas dengan sambutan (GET /greeting).",
    "di_luar_topik": "Tolak dengan sopan dan arahkan kembali ke topik toko.",
}


@app.post(
    "/predict-intent",
    response_model=IntentResponse,
    summary="Klasifikasi maksud pesan pelanggan (6 intent) untuk mengarahkan alur",
    dependencies=[Depends(cek_kunci)],
)
def predict_intent(req: IntentRequest, request: Request):
    batasi_laju(request)
    model = muat_model("intent")["model"]
    pr = model.predict_proba([req.text])[0]
    kelas = list(model.classes_)
    urut = sorted(range(len(kelas)), key=lambda i: -pr[i])
    t = urut[0]
    return IntentResponse(
        text=req.text, intent=kelas[t], confidence=round(float(pr[t]), 3), low_confidence=bool(pr[t] < 0.5),
        top=[KelasSkor(label=kelas[i], probability=round(float(pr[i]), 3)) for i in urut[:3]],
        suggested_action=AKSI_INTENT[kelas[t]],
    )


_KEMASAN_KATA = {"ecer": "Ecer", "can": "Can", "kaleng": "Kaleng", "tabung": "Tabung"}
_POLA_UKURAN = __import__("re").compile(r"\d+\s*x\s*[\d.,]+|\d+/\d+\s*\+\s*\d+/\d+", __import__("re").I)


def alasan_pembanding(teks, jenis_teks, k, skor):
    """Alasan dalam kalimat biasa mengapa produk pembanding k mirip dengan teks yang diketik.
    Dibuat dari perbandingan sederhana (jenis, merek, kemasan, ukuran), bukan dari isi model."""
    import re

    q = teks.lower()
    alasan = []
    if jenis_teks and jenis_teks != "Di luar cakupan":
        if k["jenis_produk"] == jenis_teks:
            alasan.append(f"Jenisnya sama: {k['jenis_produk']}.")
        else:
            alasan.append(f"Jenisnya berbeda: ini {k['jenis_produk']}, sedangkan teks Anda terbaca sebagai {jenis_teks}.")
    else:
        alasan.append(f"Jenisnya {k['jenis_produk']}.")
    merek_kata = [t for t in re.split(r"\W+", k["merek"].lower()) if len(t) > 2]
    if merek_kata and any(t in q for t in merek_kata):
        alasan.append(f"Merek {k['merek']} juga Anda sebut di teks.")
    elif merek_kata:
        alasan.append(f"Merek {k['merek']}. Teks Anda tidak menyebut merek ini.")
    if k["kemasan"] != "Tidak berlaku":
        disebut = {v for kata, v in _KEMASAN_KATA.items() if re.search(rf"\b{kata}\b", q)}
        if k["kemasan"] in disebut:
            alasan.append(f"Kemasannya sama ({k['kemasan']}).")
        elif disebut:
            alasan.append(f"Kemasannya {k['kemasan']}, sedangkan Anda menyebut {', '.join(sorted(disebut)).lower()}.")
        else:
            alasan.append(f"Kemasannya {k['kemasan']}. Teks Anda tidak menyebut kemasan.")
    else:
        m = _POLA_UKURAN.search(teks)
        ukuran_k = str(k.get("varian", "")).replace(" ", "").lower()
        if m and ukuran_k:
            if m.group(0).replace(" ", "").lower() == ukuran_k:
                alasan.append(f"Ukurannya sama ({k['varian']}).")
            else:
                alasan.append(f"Ukurannya {k['varian']}, sedangkan teks Anda menyebut {m.group(0)}.")
    alasan.append(f"Skor kemiripan model: {skor:.2f} dari 2.")
    return alasan


@app.post(
    "/compare",
    response_model=CompareResponse,
    summary="Model 2: cari produk pembanding paling relevan untuk sebuah produk toko (cara teks saja)",
    dependencies=[Depends(cek_kunci)],
)
def compare(req: CompareRequest, request: Request):
    batasi_laju(request)
    import numpy as np
    from modul_model import fitur_pasangan

    m = muat_model("m2")
    kat = _model_cache["katalog_pemb"]
    v, clf = m["vek"], m["clf"]
    nama = [k["nama_standar"] for k in kat]
    a = v.kedua(__import__("pandas").Series([req.text] * len(nama)))
    b = v.kedua(__import__("pandas").Series(nama))
    idx = np.arange(len(nama))
    X, _ = fitur_pasangan(v, idx, idx, a, b)
    pr = clf.predict_proba(X)
    kls = list(clf.classes_)
    skor = sum(pr[:, kls.index(c)] * c for c in kls)
    urut = np.argsort(-skor, kind="stable")[: req.top_k]

    def label(s):
        return "sama_persis" if s >= 1.5 else "jenis_sama" if s >= 0.6 else "beda_jenis"

    m1 = muat_model("m1")["model"]
    jenis_teks = str(m1.predict([req.text])[0])
    return CompareResponse(
        text=req.text,
        results=[PembandingItem(id=kat[i]["id_produk"], name=kat[i]["nama_standar"], product_type=kat[i]["jenis_produk"],
                                brand=kat[i]["merek"], packaging=kat[i]["kemasan"], score=round(float(skor[i]), 3),
                                estimated_relevance=label(float(skor[i])),
                                reasons=alasan_pembanding(req.text, jenis_teks, kat[i], float(skor[i]))) for i in urut],
        note="Produk pembanding berasal dari data sintetis tim (bukan produk nyata di pasar); jangan disajikan sebagai fakta.",
    )


# ---------------------------------------------------------------------------
# Sinkronisasi produk dari backend web (stok yang diubah pemilik toko)
# ---------------------------------------------------------------------------
# Backend Express menyimpan stok di database lalu mengirim daftar produk terbaru ke sini.
# Dilindungi SYNC_TOKEN khusus (BUKAN API_TOKEN). Kalau SYNC_TOKEN kosong, fitur ini mati.
_cache_penjelasan = {}
_kunci_cache = threading.Lock()
SYNC_TOKEN = os.getenv("SYNC_TOKEN", "")
_versi_produk = {"versi": "bawaan", "jumlah": len(PRODUCTS)}
_header_sync = APIKeyHeader(name="X-Sync-Token", auto_error=False, description="SYNC_TOKEN")


def cek_sync(token: Optional[str] = Security(_header_sync)):
    if not SYNC_TOKEN:
        raise HTTPException(status_code=503, detail="Sinkronisasi produk dinonaktifkan (SYNC_TOKEN belum diisi).")
    if not token or not secrets.compare_digest(token.encode(), SYNC_TOKEN.encode()):
        raise HTTPException(status_code=401, detail="Token sinkronisasi tidak valid.")


class ProdukSinkron(BaseModel):
    id: str = Field(..., min_length=1, max_length=20)
    nama: str = Field(..., min_length=1, max_length=120)
    jenis: str = Field(..., max_length=60)
    kategori: str = Field(..., max_length=40)
    kemasan: str = Field(..., max_length=30)
    merek: str = Field(..., max_length=60)
    harga_rp: int = Field(..., ge=0)
    satuan_harga: str = Field(..., max_length=20)
    stok: float = Field(..., ge=0)
    status_stok: Literal["Normal", "Rendah", "Habis"]
    pengganti: list[str] = Field(default_factory=list)
    sumber: str = Field("", max_length=200)
    ukuran: Optional[str] = Field(None, max_length=120)


class SinkronRequest(BaseModel):
    version: str = Field(..., min_length=1, max_length=64)
    products: list[ProdukSinkron] = Field(..., min_length=1, max_length=500)


@app.get("/internal/products/version", include_in_schema=False, dependencies=[Depends(cek_sync)])
def versi_produk():
    return _versi_produk


@app.put("/internal/products", include_in_schema=False, dependencies=[Depends(cek_sync)])
def sinkron_produk(req: SinkronRequest):
    """Ganti daftar produk di memori dengan yang dikirim backend, lalu kosongkan cache penjelasan."""
    baru = [p.model_dump() for p in req.products]
    PRODUCTS[:] = baru
    with _kunci_cache:
        _cache_penjelasan.clear()
    _versi_produk.update(versi=req.version, jumlah=len(baru))
    return _versi_produk


# Cache penjelasan AI di memori: produk yang sama tidak perlu memanggil Gemini lagi
# (menghemat kuota gratis). Hanya jawaban AI yang berhasil disimpan.
CACHE_DETIK = int(os.getenv("EXPLAIN_CACHE_SECONDS", "3600"))


@app.post(
    "/explain",
    response_model=ExplainResponse,
    summary="Penjelasan singkat satu produk, lengkap dengan tabel fakta bersumber",
    dependencies=[Depends(cek_kunci)],
)
def explain(req: ExplainRequest, request: Request):
    """
    Untuk halaman produk. Tabel fakta (comparison_table) dan pengganti saat stok habis dibuat
    dari data dan TIDAK memakai AI, jadi selalu tampil walau Gemini gagal. Hanya kalimat
    penjelasannya yang ditulis Gemini, dan kalau gagal diganti teks sederhana dari data kasir.
    """
    batasi_laju(request)

    by_id = {p["id"]: p for p in PRODUCTS}
    produk = by_id.get(req.product_id)
    if produk is None:
        raise HTTPException(status_code=404, detail="Produk tidak ditemukan.")

    prompt, fakta_jenis = chatbot.susun_penjelasan(produk, PRODUCTS, FACTS)
    tabel, sumber = chatbot.tabel_perbandingan(fakta_jenis)

    # Pengganti saat stok habis (dari aturan tim DS, hanya yang stoknya ada)
    pengganti, pesan_pengganti = [], None
    if produk["stok"] <= 0:
        pengganti = chatbot.pengganti_tersedia(produk, by_id)
        if not pengganti:
            pesan_pengganti = "Belum ada pengganti yang tersedia."

    rekom = [
        Rekomendasi(product=ke_produk_terkait([r["produk"]])[0], tag=r["tag"], reasons=r["alasan"])
        for r in chatbot.rekomendasi(produk, PRODUCTS, by_id)
    ]

    def bungkus(teks, asal, status):
        return ExplainResponse(
            product=ke_produk_terkait([produk])[0],
            explanation=teks,
            explanation_source=asal,
            status=status,
            comparison_table=tabel,
            replacements=ke_produk_terkait(pengganti),
            replacement_message=pesan_pengganti,
            recommendations=rekom,
            recommendation_note=CATATAN_REKOMENDASI,
            sources=sumber,
        )

    teks_cadangan = chatbot.penjelasan_cadangan(produk, by_id)

    if MOCK_MODE:
        return bungkus("[MODE CONTOH, Gemini tidak dipanggil] " + teks_cadangan, "fallback", "ok")

    # 1) cache
    if CACHE_DETIK > 0:
        with _kunci_cache:
            tersimpan = _cache_penjelasan.get(req.product_id)
        if tersimpan and time.time() - tersimpan[0] < CACHE_DETIK:
            return bungkus(tersimpan[1], "ai", "ok")

    # 2) Gemini
    potongan = []
    jawaban = chatbot.ask_gemini(
        get_client(), prompt, potongan.append, instruksi=chatbot.INSTRUKSI_PENJELASAN
    )
    terpotong = any(chatbot.PENANDA_TERPOTONG in t for t in potongan)
    if jawaban is None or terpotong:
        # Gagal atau terputus di tengah kalimat: tampilkan pesan dan teks sederhana. Tabel tetap utuh.
        pesan = "Penjelasan otomatis sedang tidak tersedia saat ini. " + teks_cadangan
        return bungkus(pesan, "fallback", "unavailable")

    teks = chatbot.ganti_kode_dengan_nomor(jawaban, fakta_jenis, sumber)
    if CACHE_DETIK > 0:
        with _kunci_cache:
            _cache_penjelasan[req.product_id] = (time.time(), teks)
    return bungkus(teks, "ai", "ok")


@app.post(
    "/chat",
    response_model=ChatResponse,
    summary="Kirim pesan pelanggan, terima jawaban bot",
    dependencies=[Depends(cek_kunci)],
)
def chat(req: ChatRequest, request: Request):
    # Dibuat "def" biasa (bukan async) supaya FastAPI menjalankannya di thread terpisah.
    # Pemanggilan Gemini bisa memakan beberapa detik dan tidak boleh memblokir pengguna lain.
    batasi_laju(request)

    riwayat = pasangan_riwayat(req.history)
    prompt, produk, fakta_dipakai = chatbot.susun_konteks(
        PRODUCTS, FACTS, riwayat, req.message, req.product_id, client=None if MOCK_MODE else get_client()
    )
    terkait = ke_produk_terkait(produk)

    if MOCK_MODE:
        nama = terkait[0].name if terkait else "(tidak ada produk yang cocok)"
        return ChatResponse(
            answer=f"[MODE CONTOH, Gemini tidak dipanggil] Produk yang paling cocok: {nama}.",
            status="ok",
            related_products=terkait,
        )

    potongan = []
    jawaban = chatbot.ask_gemini(get_client(), prompt, potongan.append)

    if jawaban is None:
        return ChatResponse(answer=chatbot.PESAN_GAGAL, status="unavailable", related_products=[])

    # Ganti kode [F033] dari Gemini menjadi nomor [1], dan siapkan daftar sumbernya.
    # Kode yang tidak ada di data (karangan model) dibuang.
    jawaban, sumber = chatbot.proses_sumber(jawaban, fakta_dipakai)

    # chatbot.py menandai jawaban yang putus di tengah lewat on_chunk. Di API, beri tahu
    # pelanggan dengan jelas (teks tanda itu sendiri tidak ikut dikirim).
    if any(chatbot.PENANDA_TERPOTONG in t for t in potongan):
        jawaban += "\n\n(Jawaban terpotong karena gangguan koneksi. Silakan kirim ulang pertanyaan Anda.)"

    return ChatResponse(answer=jawaban, status="ok", related_products=terkait, sources=sumber)
