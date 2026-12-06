# Retroview — Sistem Pengambilan Keputusan Pemilihan Film (AHP–TOPSIS)

**Live Website:** <https://retro-view.vercel.app/>

Proyek Kelompok 7: website sistem pendukung keputusan untuk memilih film klasik.
Pengguna menentukan genre, rentang tahun, dan prioritas kriteria; sistem
menyaring kandidat lalu merangkingnya dengan **AHP–TOPSIS** memakai empat
kriteria hasil eksperimen `Eksperimen SPK Kelompok 7.ipynb`.

## Anggota Kelompok 7

| No | Nama |
|---:|---|
| 1 | Ahmad Fawsi Karim |
| 2 | Adam Badillah Anwar |
| 3 | Nur Ilhamsyah. B |

## Teknologi

- **Frontend:** React 19, Vite 8, Tailwind CSS 4, React Router.
- **Perhitungan:** mesin AHP dan TOPSIS berjalan di browser
  (`Sistem/frontend/src/lib/`), sehingga website bisa menjadi situs statis.
- **Backend:** FastAPI + pandas/NumPy. Menyajikan hasil build frontend dan
  menyediakan API JSON legacy (`Sistem/app.py`).
- **Data & model:** pandas, NumPy, Random Forest untuk kriteria C1.

## Struktur repository

```
Kelompok 7/
├── README.md
├── .gitignore
├── Eksperimen SPK Kelompok 7.ipynb   # eksperimen dan ekspor dataset
└── Sistem/
    ├── app.py                  # API JSON + penyaji frontend React
    ├── topsis_core.py          # filter, TOPSIS, entropy (legacy)
    ├── build_dataset.py        # gabung output notebook + metadata genre
    ├── export_static_data.py   # hasilkan movies.json untuk frontend
    ├── jalankan.bat
    ├── requirements.txt
    ├── test_ahp.mjs            # uji AHP, CR, URL, dan ranking personal
    ├── test_topsis.mjs         # uji kecocokan mesin JS dengan Python
    ├── test_e2e_api.mjs        # uji API client-side
    ├── data/
    │   ├── dataset_topsis_temporal.csv   # output apa adanya dari notebook
    │   ├── movies.csv                    # metadata MovieLens
    │   ├── links.csv                     # pemetaan IMDb untuk poster
    │   └── film_topsis.csv               # data yang dibaca API Python
    └── frontend/
        ├── dist/                         # hasil build yang disajikan app.py
        ├── public/data/movies.json       # data yang dibaca mesin JS
        ├── public/logo.png
        ├── src/lib/ahp.js      # matriks, eigenvector, CR, helper duel, URL
        ├── src/lib/topsis.js   # mesin TOPSIS dengan bobot dinamis
        ├── src/pages/Landing.jsx   # ringkasan SPK, kriteria, data, teknologi
        └── src/pages/Prioritas.jsx # wizard duel AHP, ringkasan, peringatan CR
```

## Menjalankan

Kebutuhan: Python 3.12+ (dan Node.js 20+ hanya jika ingin mengubah frontend).

```powershell
cd Sistem
python -m uvicorn app:app --port 8000
```

Buka <http://127.0.0.1:8000>. Di Windows bisa juga klik dua kali
`Sistem/jalankan.bat`.

Frontend yang sudah dibangun ada di `Sistem/frontend/dist`. Kalau mengubah
tampilan, bangun ulang:

```powershell
cd Sistem/frontend
npm install
npm run build
```

Tidak perlu menjalankan notebook lagi. Frontend membaca
`Sistem/frontend/public/data/movies.json`; API Python membaca
`Sistem/data/film_topsis.csv`.

## Alur

1. **Halaman tamu** (`/`) — penjelasan SPK, metode AHP–TOPSIS, empat kriteria,
   jumlah data film, teknologi yang dipakai, dan tombol **Mulai**.
2. **Pilih genre** (`/genre`) — 19 genre, masing-masing dengan jumlah filmnya.
   Minimal satu genre harus dipilih.
3. **Prioritas AHP** (`/prioritas`) — langsung setelah pemilihan genre, pengguna
   menjawab enam **duel kriteria** satu per satu. Setiap layar menampilkan dua
   kartu C1–C4; pengguna memilih salah satu kartu atau **Sama penting**, lalu
   memilih intensitas 2–9. Jawaban langsung tersimpan, otomatis lanjut ke duel
   berikutnya, dan panel bobot di kanan berubah setiap kali jawaban diisi.
   Tombol utama panel berbunyi **Lihat ringkasan** selama pengguna masih
   berada di duel; tombol ini membuka ringkasan tanpa harus mengisi keenam
   duel.
   Ringkasan menampilkan kriteria yang paling diutamakan beserta keenam
   jawaban yang bisa diklik untuk diubah. Dari ringkasan, tombol **Lanjut ke
   preferensi** membawa pengguna ke halaman preferensi. Sistem menyusun matriks
   4×4, menghitung bobot prioritas dengan eigenvector utama, lalu menampilkan
   Consistency Ratio (CR). Bila CR ≥ 0,10, muncul peringatan; tombol lanjut tetap
   dapat ditekan dan menampilkan popup yang meminta pengguna mengatur ulang
   prioritas. Tombol **Kembalikan ke standar rekomendasi sistem** memulihkan
   nilai peneliti kapan saja. Bila URL sudah membawa parameter `ahp` personal,
   halaman langsung terbuka di ringkasan agar jawaban bisa diedit.
4. **Preferensi** (`/preferensi`) — cara pencocokan genre:
   - *cukup salah satu* (`any`): film lolos bila punya minimal satu genre terpilih;
   - *harus semua* (`all`): film lolos hanya bila punya semua genre terpilih;
   - *hanya genre terpilih* (`exact`): tidak boleh ada genre tambahan.

   Sekalian tentukan rentang tahun rilis (opsional). Halaman ini menampilkan
   jumlah kandidat nyata untuk masing-masing cara pencocokan.
5. **Hasil** (`/hasil`) — ranking TOPSIS dengan bobot prioritas pengguna, podium
   tiga teratas, tabel lengkap, dan tautan ke rincian perhitungan tiap film
   (`/film/{movie_id}`).

## Bobot kriteria

Standar rekomendasi sistem berasal dari penilaian berpasangan peneliti
(C1 3× C2, C1 2× C3, C1 5× C4, C2 ½× C3, C2 2× C4, C3 3× C4):

| Kriteria | Nama | Bobot standar |
|---|---|---:|
| C1 | Kualitas prediktif | 48,29% |
| C2 | Konsistensi penilaian | 15,70% |
| C3 | Apresiasi historis | 27,20% |
| C4 | Keterlibatan tag | 8,82% |

Matriks perbandingan standar sistem tersebut menghasilkan CR ≈ 0,005, sehingga
penilaiannya masuk kategori konsisten.

Pengguna dapat mengubah enam perbandingan berpasangan itu lewat alur duel:
pilih kartu kriteria yang lebih penting, lalu pilih intensitas Saaty 2–9
(2 = antara sama dan sedikit lebih penting, 5 = lebih penting, 9 = mutlak
lebih penting), atau pilih **Sama penting** untuk rasio 1. Arah sebaliknya
memakai kebalikan otomatis. Penilaian dianggap layak bila **CR < 0,10**. Bila
tidak, muncul peringatan konsistensi dan tombol lanjut tetap bisa ditekan untuk
menampilkan popup pengaturan ulang prioritas.

Nilai C1–C4 setiap film **tidak berubah** saat bobot diubah. Alternatif film
terkunci; hanya pengaruh masing-masing kriteria pada skor TOPSIS yang berubah,
sehingga urutan film dapat berbeda antar pengguna. Parameter prioritas disimpan
di URL sebagai `ahp=3,2,5,0.5,2,3`; tanpa parameter itu, sistem memakai bobot
awal peneliti.

Semua kriteria bersifat benefit (makin besar makin baik). Nilai akhir tiap film
adalah `CC = D− / (D+ + D−)`; CC lebih besar berarti peringkat lebih tinggi.

## Asal data

`Sistem/data/dataset_topsis_temporal.csv` diekspor oleh cell terakhir
`Eksperimen SPK Kelompok 7.ipynb`. Kalau notebook dijalankan ulang dengan
parameter berbeda, salin hasil ekspornya ke `Sistem/data/`, lalu:

```powershell
cd Sistem
python build_dataset.py
python export_static_data.py
```

Data mentah MovieLens (`ratings.csv`, `tags.csv`, `movies.csv`, `links.csv`)
tidak ikut di-commit karena ukurannya sangat besar dan sudah diabaikan
`.gitignore`. Website tidak membutuhkannya; cukup file turunan di `Sistem/data/`
dan `Sistem/frontend/public/data/movies.json`. Untuk menjalankan ulang notebook,
unduh MovieLens *ml-32m* dan letakkan CSV-nya di root repository.

## Pengujian

```powershell
cd Sistem
node test_topsis.mjs
node test_ahp.mjs
node test_e2e_api.mjs
```

## Batas cakupan

- 3.662 film: rilis 1902–1999, minimal 20 rating historis, minimal 10 rating
  setelah 1 Januari 2015.
- 612 film tidak punya tag sebelum cutoff sehingga C4 = 0.
- Genre diambil dari `movies.csv`; 19 genre terpakai, `(no genres listed)` tidak.
- Dataset tidak memuat sutradara, negara, durasi, poster, atau sinopsis, jadi
  halaman tidak menampilkan kolom tersebut.
- Ranking bersifat relatif terhadap kandidat yang lolos filter. Nilai CC film
  yang sama bisa berbeda bila himpunan kandidatnya berbeda.
