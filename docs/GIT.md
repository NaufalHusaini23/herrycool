# Git dan GitHub (monorepo)

Satu repo, tiga aplikasi dan satu folder data science. Pakai repo **Private** sampai pemilik toko memberi izin tertulis untuk mempublikasikan data.

```
git init
git add .
git status        # periksa: tidak ada .env, node_modules, *.db
git commit -m "Herry Cool monorepo"
git branch -M main
git remote add origin https://github.com/USERNAME/NAMA-REPO.git
git push -u origin main
```

## Cara kerja tim (disarankan, supaya riwayat commit menunjukkan kontribusi tiap anggota)
- Branch per fitur: `fitur/dasbor`, `fitur/rag`, `data/analisis`. Jangan commit langsung ke `main`.
- Pesan commit jelas: `web: tambah unggah foto produk`, `ds: perbaiki cleaning stok`.
- Buka Pull Request, minta satu anggota lain meninjau, lalu merge. CI (`.github/workflows/ci.yml`) menjalankan tes backend dan build web otomatis.
- Setiap anggota commit dengan akun GitHub masing-masing.

## Jangan pernah di-commit
`.env`, kunci API, token, `*.db`. `.gitignore` sudah menutupnya. Bila kunci terlanjur ter-commit, hapus/ganti kuncinya di penyedia, bukan hanya menghapus file.
