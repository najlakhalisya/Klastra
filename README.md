# Klastra — Analisis Kombinasi Pembentukan Kelompok (Iteratif vs Rekursif)

Aplikasi web interaktif untuk **Tugas Besar Analisis dan Kompleksitas Algoritma (AKA)** — Kelas **IF-49-12**, Topik **#186**.  
Website ini membandingkan implementasi **pembentukan kombinasi kelompok $C(n, k)$** secara **iteratif** dan **rekursif (backtracking)** menggunakan backend **Go** dan data siswa asli.

## Anggota Kelompok
- **Najla Khalisya** (`10312500327`)
- **M. Andra Putra W.** (`103012500242`)

## Fitur Utama
1. **Dataset (`StudentsPerformance.csv`)** — Memuat 1.000 data siswa (8 atribut) dengan pilihan mode sampel berurutan atau acak (*Fisher-Yates*).
2. **Simulasi Pembentukan Kelompok** — Menghasilkan daftar kombinasi $C(n, k)$ dari Student ID terpilih, lengkap dengan kartu ringkas anggota dan modal detail 8 atribut CSV.
3. **Visualisasi Trace Langkah Algoritma** — Trace *line-by-line* langsung dari backend Go (`/api/trace`) untuk iteratif maupun rekursif dengan kontrol `Mulai`, `Pause`, `Lanjut`, `Reset`, `← Prev`, `Next →`, dan panel kode aktif.
4. **Benchmark Multi-Percobaan (Akademik)** — Pengukuran nyata di Go menggunakan `time.Now()` dengan:
   - Pemisahan **jumlah percobaan independen** (default 7) dan **pengulangan internal** (otomatis ≥ 5 ms atau manual).
   - **Warm-up**, **kalibrasi otomatis**, **urutan bergantian** (iteratif ↔ rekursif), dan pencegahan *dead-code elimination* (`SinkBenchmark`).
   - Statistik lengkap: **mean**, **median**, **min**, **max**, dan **standar deviasi**, disertai grafik garis/batang dan analisis tiap percobaan.
5. **Analisis Kompleksitas** — Membandingkan hasil empiris dengan kompleksitas teoritis $O(k \cdot C(n, k))$.

## Struktur Proyek
```text
Tugas Besar AKA/
├── main.go                          # Entry point server HTTP Go (port 8080)
├── go.mod                           # Modul: tugas-besar-aka (Go 1.22)
├── algorithm/
│   ├── kombinasi_iteratif.go        # Algoritma kombinasi iteratif (tanpa break)
│   ├── kombinasi_rekursif.go        # Algoritma kombinasi rekursif (backtracking)
│   └── kombinasi_test.go            # 11 kasus unit test Go
├── benchmark/
│   └── benchmark.go                 # Mesin benchmark multi-percobaan & statistik
├── dataset/
│   └── dataset.go                   # Pemuat CSV (mode urut & acak)
├── handler/
│   ├── api.go                       # Handler /api/dataset, /api/simulate, /api/benchmark
│   └── trace.go                     # Handler /api/trace (step-by-step)
├── templates/
│   └── index.html                   # Halaman utama aplikasi
└── static/
    ├── css/style.css                # Stylesheet & tema Klastra
    ├── data/StudentsPerformance.csv # Dataset 1.000 baris (8 kolom)
    └── js/
        ├── app.js                   # Dataset & Simulator
        ├── trace.js                 # Visualisasi Trace
        └── chart.js                 # Benchmark Studio & Chart.js
```

## Endpoint API
| Endpoint | Keterangan |
| --- | --- |
| `GET /` | Halaman utama `templates/index.html` |
| `GET /api/dataset` | Mengambil sampel dataset (urut / acak) |
| `POST /api/simulate` | Menjalankan simulasi kombinasi iteratif / rekursif |
| `POST /api/trace` | Menghasilkan langkah trace *line-by-line* |
| `POST /api/benchmark` | Menjalankan benchmark multi-percobaan atau rentang `n` |

## Batas Aman Sistem
- **Algoritma inti (`NMAX`)**: `20`
- **Simulator (`/api/simulate`)**: maks `n = 12`, tampilan maks `500` kombinasi
- **Trace (`/api/trace`)**: maks `n = 8`, maks `350` langkah
- **Benchmark (`/api/benchmark`)**: maks `n = 25`, maks `20` percobaan, maks `5.000.000` pengulangan internal, dengan pengunci konkurensi (`sync.Mutex`) agar tidak terjadi benchmark bersamaan

## Cara Menjalankan
Pastikan **Go 1.22+** sudah terpasang, lalu jalankan di dalam folder proyek:

```bash
# Menjalankan unit test algoritma
go test -v ./algorithm

# Menjalankan server web
go run main.go
```

Buka browser dan akses **`http://localhost:8080`**.

## Catatan Metodologi & Keterbatasan Benchmark
- Waktu yang diukur **murni eksekusi fungsi enumerasi kombinasi di Go** (tanpa waktu request HTTP atau rendering frontend).
- Pada sistem operasi dengan resolusi timer kasar (misalnya Windows), input yang sangat kecil atau pengulangan internal terlalu sedikit dapat terbaca `0.00 ns`; gunakan **Ulang Internal = `0`** (kalibrasi otomatis) agar batch minimal ≥ 5 ms.
- Hasil benchmark bergantung pada spesifikasi perangkat, cache CPU, penjadwalan OS, dan *garbage collection*, sehingga tidak identik dengan notasi Big-O yang mengukur laju pertumbuhan komputasi.