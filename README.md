# Klastra — Analisis Kombinasi Pembentukan Kelompok (Iteratif vs Rekursif)

Aplikasi web interaktif untuk **Tugas Besar Analisis dan Kompleksitas Algoritma (AKA)** — Kelas **IF-49-12**, Topik **#186** (`Generate Permutasi/Kombinasi`).
Website ini membandingkan implementasi **pembentukan kombinasi kelompok $C(n, k)$** secara **iteratif** dan **rekursif (backtracking)** menggunakan backend **Go** dan dataset **StudentsPerformance.csv**.

## Anggota Kelompok
- **Najla Khalisya** (`103012500327`) — **[NIM BELUM TERVERIFIKASI — konfirmasi dengan KTM / sheet tugas resmi]**
- **M. Andra Putra W.** (`103012500242`) — **[NIM BELUM TERVERIFIKASI — konfirmasi dengan KTM / sheet tugas resmi]**

## Interpretasi Kasus (`n` dan `k`)
- **`n`** = jumlah mahasiswa kandidat yang tersedia dari dataset.
- **`k`** = jumlah mahasiswa yang dipilih ke dalam satu kelompok.
- Urutan anggota tidak memengaruhi hasil (`[A, B]` sama dengan `[B, A]`), sehingga digunakan **kombinasi** $C(n, k)$.
- *Catatan:* Apabila instruksi resmi dosen pada sheet #186 mengartikan rentang 5–8 sebagai ukuran kelompok (`k`) dan bukan jumlah kandidat (`n`), silakan konfirmasi langsung kepada dosen sebelum mengubah skenario pengujian.

## Fitur Utama
1. **Beranda** — Ringkasan kasus Topik #186, arti `n` dan `k`, contoh kasus `n=5..8`, dan navigasi cepat.
2. **Dataset (`StudentsPerformance.csv`)** — Memuat 1.000 data siswa (8 atribut) dengan mode sampel **Berurutan** atau **Acak** (*Fisher-Yates*).
3. **Simulasi Pembentukan Kelompok** — Menghasilkan daftar kombinasi $C(n, k)$ dari Student ID terpilih menggunakan inti `algorithm.EnumerasiIteratif` / `algorithm.EnumerasiRekursif`, lengkap dengan kartu anggota dan modal detail 8 atribut CSV.
4. **Visualisasi Trace Langkah Algoritma** — Trace *line-by-line* langsung dari backend Go (`POST /api/trace`) dengan tampilan berdampingan (kiri: **Mahasiswa** + **Indeks / Pohon Rekursi**; kanan: **Penjelasan** + **Ilustrasi Algoritma** berupa *pseudocode ringkas* yang mengikuti `baris_kode`; bawah: **Hasil**). Kontrol pemutar: **Play/Pause**, **Previous**, **Next**, **Restart**, kecepatan **`0.5x` / `1x` / `1.5x` / `2x`**, serta *timeline slider*.
5. **Benchmark Multi-Percobaan** — Pengukuran nyata di Go menggunakan `time.Now()` dengan *warm-up*, kalibrasi otomatis (target batch ≥ 5 ms), urutan bergantian (iteratif ↔ rekursif), dan `SinkBenchmark` untuk mencegah *dead-code elimination*. Statistik meliputi **mean**, **median**, **min**, **max**, dan **standar deviasi**. Mode rentang melaporkan median dari **5 percobaan**.
6. **Analisis Kompleksitas** — Penurunan matematis iteratif ($\Theta(k \cdot C(n, k))$ untuk $k \ge 1$) dan rekursif (jumlah simpul pohon $C(n + 1, k) \le (k + 1) \cdot C(n, k) \Rightarrow O(k \cdot C(n, k))$), pemisahan **ruang bantu** $O(k)$ vs **ruang hasil** $O(k \cdot C(n, k))$, serta arti notasi $O$, $\Theta$, dan $\Omega$.

## Struktur Proyek
```text
Klastra_Final/
├── main.go                          # Entry point server HTTP Go (port 8080)
├── go.mod                           # Modul: tugas-besar-aka (mendeklarasikan Go 1.22)
├── README.md                        # Dokumentasi utama proyek
├── algorithm/
│   ├── kombinasi_iteratif.go        # Inti iteratif (EnumerasiIteratif, NMAX = 25)
│   └── kombinasi_rekursif.go        # Inti rekursif (EnumerasiRekursif, rekursifHelper)
├── benchmark/
│   └── benchmark.go                 # Mesin benchmark multi-percobaan & rentang
├── dataset/
│   └── dataset.go                   # Pemuat CSV (mode berurutan & acak)
├── handler/
│   ├── api.go                       # Handler /api/dataset, /api/simulate, /api/benchmark
│   └── trace.go                     # Handler /api/trace (step-by-step)
├── templates/
│   └── index.html                   # Halaman utama aplikasi
├── static/
│   ├── css/
│   │   ├── style.css                # Stylesheet & tema Klastra + dropdown kustom
│   │   ├── visualisasi.css          # Motion design & tata letak Visualisasi v8/v9
│   │   └── analisis.css             # Gaya halaman Analisis
│   ├── data/
│   │   └── StudentsPerformance.csv  # Dataset 1.000 baris (8 kolom)
│   └── js/
│       ├── app.js                   # Navigasi, Dataset & Simulator
│       ├── trace.js                 # Engine Visualisasi Trace
│       ├── chart.js                 # Benchmark Studio & Chart.js
│       ├── dropdown.js              # Dropdown kustom bertema Klastra
│       └── analisis.js              # Logika pendukung halaman Analisis
```

## Endpoint API
| Endpoint | Keterangan |
| --- | --- |
| `GET /` | Halaman utama `templates/index.html` |
| `GET /api/dataset` | Mengambil sampel dataset (berurutan / acak) |
| `POST /api/simulate` | Menjalankan simulasi kombinasi (`approach`, `items`, `k`) |
| `POST /api/trace` | Menghasilkan langkah trace *line-by-line* (`n`, `k`, `metode`, `elemen`) |
| `POST /api/benchmark` | Menjalankan benchmark mode `percobaan` atau `rentang` |

## Batas Aman Sistem (Sesuai Kode Sumber Aktual)
- **Algoritma inti (`NMAX`)**: **`25`** (`algorithm/kombinasi_iteratif.go`)
- **Simulator (`/api/simulate`)**: maks `MAX_SIM_N = 12`, tampilan maks `MAX_HASIL_TAMPIL = 500` kombinasi (`handler/api.go`)
- **Trace (`/api/trace`)**: maks `BatasMaxElemenTrace = 8`, maks `BatasMaxLangkahTrace = 2000` langkah (`handler/trace.go`)
- **Benchmark (`/api/benchmark`)**: maks `MAX_N = 25`, maks `MAX_PERCOBAAN = 20`, maks `MAX_INTERNAL_REPEATS = 5.000.000`, `PERCOBAAN_RENTANG = 5`, batas beban `MAX_KERJA = 2e9` kombinasi per algoritma (`benchmark/benchmark.go`, `handler/api.go`)

## Persyaratan Versi Go & Cara Menjalankan
- `go.mod` mendeklarasikan **`go 1.22`**.

```bash

# Menjalankan server web
go run main.go
```

Buka browser dan akses **`http://localhost:8080`**.

## Ringkasan Analisis Kompleksitas
- **Waktu Iteratif:** $\Theta(k \cdot C(n, k))$ untuk $k \ge 1$ ($\Theta(1)$ untuk $k = 0$).
- **Waktu Rekursif:** Jumlah simpul pohon terpangkas tepat $C(n + 1, k) = \sum_{d=0}^{k} C(n - k + d, d) \le (k + 1) \cdot C(n, k)$, dengan kerja $O(k)$ di setiap daun $\Rightarrow O(k \cdot C(n, k))$.
- **Ruang Bantu:** $O(k)$ secara algoritmik (array indeks aktif + *call stack* sedalam $k$ pada versi rekursif; di Go aktual memakai array statis `TabInt [25]int`).
- **Ruang Hasil:** $O(k \cdot C(n, k))$ jika seluruh kombinasi disimpan; $O(1)$ ekstra jika hanya dihitung via callback `kunjungi`.
- **Catatan Label Topik:** `O(n!)` adalah label umum topik #186; untuk kombinasi, analisis ketatnya adalah $O(k \cdot C(n, k))$.

