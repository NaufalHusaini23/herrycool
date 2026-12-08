"""Fungsi bersama Model 1 & 2 (dipisah supaya model tersimpan bisa dimuat oleh api.py)."""
import re

import numpy as np
from scipy import sparse
from sklearn.feature_extraction.text import TfidfVectorizer

KATA_PROMOSI = r"\b(jual|murah|promo|ready|stok|stock|termurah|grosir|ecer|original|ori|bergaransi|garansi|terlaris|diskon|sale|baru|new)\b"


def bersihkan(teks: str) -> str:
    """Huruf kecil, samakan penulisan kode freon, buang kata promosi & tanda baca."""
    t = str(teks).lower()
    t = re.sub(r"\bhfc[\s\-]*134\s*a?\b", " r134a ", t)
    t = re.sub(r"\br[\s\-]*(\d{2,3})\s*([a-z])?\b", lambda m: f" r{m.group(1)}{m.group(2) or ''} ", t)
    t = re.sub(KATA_PROMOSI, " ", t)
    t = re.sub(r"[^a-z0-9\.\s]", " ", t)
    t = re.sub(r"\s+", " ", t).strip()
    return t




PROMO = r"\b(jual|murah|promo|ready|stok|stock|termurah|grosir|ecer|original|ori|merk|merek)\b"


def bersihkan_m2(t):
    t = str(t).lower()
    t = re.sub(r"\bhfc[\s\-]*134\s*a?\b", " r134a ", t)
    t = re.sub(r"\br[\s\-]*(\d{2,3})\s*([a-z])?\b", lambda m: f" r{m.group(1)}{m.group(2) or ''} ", t)
    t = re.sub(r"[^a-z0-9\.\s]", " ", t)
    return re.sub(r"\s+", " ", t).strip()


def bersihkan_toko(t):  # teks toko: buang kata promosi (kemasan "ecer" tetap penting untuk pembanding)
    t = bersihkan_m2(t)
    return re.sub(r"\b(jual|murah|promo|ready|stok|stock|termurah|grosir|original|ori|merk|merek)\b", " ", t)


class Vek:
    def __init__(self):
        self.ch = TfidfVectorizer(preprocessor=bersihkan_m2, analyzer="char_wb", ngram_range=(2, 4), sublinear_tf=True)
        self.wd = TfidfVectorizer(preprocessor=bersihkan_m2, analyzer="word", token_pattern=r"[a-z0-9\.]+", sublinear_tf=True)

    def fit(self, teks):
        self.ch.fit(teks); self.wd.fit(teks); return self

    def kedua(self, teks):
        return self.ch.transform(teks), self.wd.transform(teks)


def fitur_pasangan(v, ti, pj, tk, pk):
    """tk/pk: (char, word) hasil transform. ti/pj: indeks baris."""
    ct, wt = tk[0][ti], tk[1][ti]
    cp, wp = pk[0][pj], pk[1][pj]
    cos_c = np.asarray(ct.multiply(cp).sum(1)).ravel()
    cos_w = np.asarray(wt.multiply(wp).sum(1)).ravel()
    irisan = wt.multiply(wp)
    return sparse.hstack([irisan, sparse.csr_matrix(np.c_[cos_c, cos_w])]).tocsr(), cos_c




def bersihkan_intent(teks):
    """Praproses ringan untuk intent: huruf kecil, rapikan tanda baca. Kata seperti 'jual/stok/ready' TIDAK dibuang
    karena justru menandai maksud pertanyaan."""
    t = str(teks).lower()
    t = re.sub(r"\bhfc[\s\-]*134\s*a?\b", " r134a ", t)
    t = re.sub(r"\br[\s\-]*(\d{2,3})\s*([a-z])?\b", lambda m: f" r{m.group(1)}{m.group(2) or ''} ", t)
    t = re.sub(r"[^a-z0-9\.\s]", " ", t)
    return re.sub(r"\s+", " ", t).strip()
