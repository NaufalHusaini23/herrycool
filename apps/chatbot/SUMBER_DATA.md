# Sumber Data Chatbot Herry Cool

Berkas ini dibuat otomatis oleh `notebooks/00_siapkan_data.ipynb` dari data yang dipakai chatbot, jadi tidak ada sumber yang terlewat.
Kalau data diperbarui, jalankan ulang skrip itu.

## 1. Data produk, harga, dan stok

- **Sumber:** Laporan produk POS Herry Cool, laporan-produk-2026-10-25.xlsx
- **Dipakai:** 22 produk (nama, merek, kemasan, harga, dan stok), serta aturan produk pengganti saat stok habis dari tim Data Science.
- Ukuran isi can, kaleng, dan tabung adalah asumsi tim Data Science, sehingga **tidak dipakai** sebagai fakta.
- Stok adalah potret pada saat data diambil dan akan berubah.

## 2. Fakta terverifikasi

Total 124 fakta dari 33 sumber. Tingkat sumber: **A** = sumber resmi (pabrikan, lembar data keselamatan, standar, pemerintah), **B** = sumber sekunder.

| Sumber | Tingkat | Jumlah fakta | Jenis produk | Diakses | Tautan |
|---|---|---|---|---|---|
| A-Gas Afrika Selatan, R134a | A | 3 | Freon R134a | 2026-11-26 | <https://www.agas.com/za/products-and-services/refrigerants/r134a/> |
| A-Gas Afrika Selatan, R22 | A | 2 | Freon R22 | 2026-11-26 | <https://www.agas.com/za/products-and-services/refrigerants/r22/> |
| A-Gas Afrika Selatan, R404A | A | 1 | Freon R404a | 2026-11-26 | <https://www.agas.com/za/products-and-services/refrigerants/r404a> |
| A-Gas Australia, R32 | A | 1 | Freon R32 | 2026-11-26 | <https://www.agas.com/au/products-and-services/refrigerants/r32/> |
| A-Gas Inggris, R32 | A | 1 | Freon R32 | 2026-11-26 | <https://www.agas.com/uk/products-and-services/refrigerants/r32> |
| A-Gas Kanada, R32 | A | 5 | Freon R32 | 2026-11-26 | <https://www.agas.com/ca/products-services/refrigerant-products/r32/> |
| A-Gas Kanada, R404A | A | 1 | Freon R404a | 2026-11-26 | <https://www.agas.com/ca/products-services/refrigerant-products/r404a/> |
| A-Gas, lembar data keselamatan R32 | A | 1 | Freon R32 | 2026-11-26 | <https://www.agas.com/media/fzymrbal/r32-en-sds-2026.pdf> |
| Arkema, Forane 404A | A | 6 | Freon R404a | 2026-11-26 | <https://www.Arkema.com/files/live/sites/fluorogases_forane/files/downloads/literature/forane-404a.pdf> |
| BITZER, R11 dan refrigeran alternatif | A | 7 | Freon R11 | 2026-11-26 | <https://bitzer.de/shared_media/html/a-540/en-GB/369851403369927947.html> |
| BITZER, kelompok keselamatan refrigeran | A | 2 | Freon R134a, Freon R22 | 2026-11-26 | <https://www.bitzer.de/shared_media/html/FAQs/en-GB/798738571798719115.html> |
| BITZER, tabel refrigeran | A | 4 | Freon R134a, Freon R22 | 2026-11-26 | <https://bitzer.de/shared_media/html/a-540/en-GB/369852939369928459.html> |
| BITZER, tabel refrigeran | A | 8 | Freon R134a, Freon R22 | 2026-11-26 | <https://www.bitzer.de/shared_media/html/a-500-501/en-GB/701803147701835275.html> |
| BITZER, tabel refrigeran | A | 1 | Freon R32 | 2026-11-26 | <https://bitzer.de/shared_media/html/a-540/en-GB/369887755369931531.html> |
| BITZER, tabel refrigeran R404A | A | 3 | Freon R404a | 2026-11-26 | <https://bitzer.de/shared_media/html/a-540/en-GB/369886219369931019.html> |
| Cambridge-Lee (Mueller Industries), listing produk distributor | A | 3 | Pipa AC tembaga | 2026-11-27 | <https://gtsanders.com/Product/CPREFC> |
| Daikin, informasi produk R32 | A | 3 | Freon R32 | 2026-11-26, 2026-11-27 | <https://www.Daikinchem.de/sites/default/files/pdf/Refrigerants/Daikin_R32_Product_Information_EN.pdf> |
| Engineering ToolBox, ASTM B280 | A | 4 | Pipa AC tembaga | 2026-11-26 | <https://engineeringtoolbox.com/copper-tube-astm-280-d_1084.html> |
| Honeywell, Genetron product guide (salinan di rsd.net) | A | 7 | Freon R134a, Freon R22, Freon R404a | 2026-11-27 | <https://www.rsd.net/fx/pdf/suite/honeywell_genetron/Genetron_All_Products_Spec_Sheet.pdf> |
| Iowa DNR, daftar nama dagang refrigeran | A | 13 | Freon R134a, Freon R32 | 2026-11-27 | <https://www.iowadnr.gov/media/2354/download> |
| Kembla Selandia Baru, tabung refrigerasi tembaga | A | 5 | Pipa AC tembaga | 2026-11-26 | <https://kembla.co.nz/?p=1821> |
| Mueller Industries, Streamline ACR (salinan distributor Sid Harvey) | A | 3 | Pipa AC tembaga | 2026-11-27 | <https://www.sidharvey.com/documents/STREAMLINEACR.pdf> |
| NIST Chemistry WebBook, chlorodifluoromethane | A | 9 | Freon R22 | 2026-11-27 | <https://webbook.nist.gov/cgi/cbook.cgi?ID=C75456> |
| NIST Chemistry WebBook, trichlorofluoromethane | A | 9 | Freon R11 | 2026-11-27 | <https://webbook.nist.gov/cgi/cbook.cgi?ID=C75694> |
| NOAA CAMEO Chemicals | A | 1 | Freon R404a | 2026-11-26 | <https://cameochemicals.noaa.gov/chemical/26023> |
| Permenperin No. 56 Tahun 2024 | A | 1 | Kabel NYM | 2026-11-26 | <https://peraturan.go.id/filespengundangan/permenperin-no-56-tahun-2024.pdf> |
| US Federal Register, 9 Mei 2024 | A | 5 | Freon R404a | 2026-11-27 | <https://govinfo.gov/content/pkg/FR-2024-05-09/pdf/2024-10067.pdf> |
| Wilson Cables, kategori kabel gedung | A | 3 | Kabel NYM | 2026-11-27 | <https://wilsoncables.com/en/category/building-cables> |
| Kabelindo, katalog kabel tegangan rendah | B | 3 | Kabel NYM | 2026-11-26 | <https://www.scribd.com/document/358972328/Power-LV> |
| PT KMI Wire and Cable, datasheet NYM | B | 5 | Kabel NYM | 2026-11-26 | <https://www.scribd.com/document/369568666/NYM-SNI-IEC> |
| PT KMI Wire and Cable, datasheet NYM | B | 1 | Kabel NYM | 2026-11-26 | <https://www.scribd.com/document/617375201/NYM-KMI> |
| Sertifikat Kembla (ASTM B280-13) | B | 2 | Pipa AC tembaga | 2026-11-26 | <https://www.scribd.com/document/465088599/Kembla-Certificate> |
| Skripsi UGM yang memuat spesifikasi kabel JEMBO NYM | B | 1 | Kabel NYM | 2026-11-27 | <https://etd.repository.ugm.ac.id/home/detail_pencarian_downloadfiles/551038> |

## 3. Data yang sengaja tidak dipakai

- Kolom rincian katalog toko (spesifikasi teknis, material, pemakaian umum, kelebihan, kekurangan, cocok untuk, skor, kelas harga): **sintetis**, tidak boleh tampil sebagai fakta (aturan tim Data Science).
- Seluruh baris merek pembanding pada katalog pembanding: sintetis, bukan SKU nyata.
- Baris fakta bertingkat C (listing marketplace atau klaim penjual): tidak dipakai.
- Data pelatihan Model 1 dan Model 2: dipakai untuk melatih model, bukan untuk chatbot.

## 4. Data pribadi

Chatbot tidak menyimpan percakapan pengguna di server dan tidak memakai data pribadi. Data harga beli, pemasok, dan identitas pelanggan tidak termasuk dalam data yang dipakai.
