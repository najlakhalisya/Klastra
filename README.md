# 🧩 Klastra

**Aplikasi web untuk melihat dan membandingkan dua cara membentuk semua kombinasi kelompok: Iteratif dan Rekursif.**

Tugas Besar Analisis Kompleksitas Algoritma (AKA) · Kelas IF-49-12 · Topik #186 (*Generate Permutasi/Kombinasi*)

| Anggota | NIM |
| :--- | :--- |
| Najla Khalisya | 103012500327 |
| M. Andra Putra W. | 103012500242 |

---

## 💡 Idenya

Dari `n` mahasiswa, ada berapa kelompok yang bisa dibentuk?

Setiap mahasiswa hanya punya dua pilihan: **dipilih** atau **tidak**. Jadi jumlah semua kelompok (ukuran 0 sampai n) adalah:

```
C(n,0) + C(n,1) + ... + C(n,n) = 2ⁿ
```

Contoh untuk 3 mahasiswa (A, B, C), hasilnya 2³ = 8 kelompok:

```
[]  [A]  [B]  [C]  [A,B]  [A,C]  [B,C]  [A,B,C]
```

---

## 🚀 Cara Menjalankan

Butuh **Go 1.22** atau lebih baru.

```bash
go run main.go
```

Lalu buka **http://localhost:8080**.

> Jalankan perintah dari folder proyek. Tampilan memuat Bootstrap, Chart.js, ikon, dan font dari internet, jadi pastikan koneksi aktif.

---

## 🖥️ Isi Website

| Halaman | Fungsinya |
| :--- | :--- |
| **Beranda** | Pengenalan Klastra dan konsep 2ⁿ |
| **Dataset** | Memilih data mahasiswa (berurutan atau acak) |
| **Simulasi** | Membuat semua kombinasi dari anggota terpilih |
| **Visualisasi** | Melihat algoritma berjalan langkah demi langkah |
| **Benchmark** | Mengukur dan membandingkan waktu eksekusi |
| **Analisis** | Ringkasan kompleksitas kedua algoritma |

**Dataset:** *Students Performance in Exams* (Kaggle), 1.000 baris dan 8 kolom.

---

## ⚙️ Dua Algoritma

### 🔁 Iteratif (penghitung biner)

Setiap mahasiswa diwakili satu bit: `1` dipilih, `0` tidak. Bit ditambah satu terus-menerus sampai semua pola muncul.

```
000 → 100 → 010 → 110 → 001 → 101 → 011 → 111
```

(bit paling kiri = mahasiswa pertama)

### 🌳 Rekursif (include / exclude)

Untuk setiap mahasiswa, program bercabang dua: **masukkan**, lalu **lewati**. Di ujung cabang, satu kelompok sudah terbentuk.

---

## 📊 Kompleksitas

| | Iteratif | Rekursif |
| :--- | :---: | :---: |
| Jumlah subset dikunjungi | 2ⁿ | 2ⁿ |
| Waktu (kunjungan O(1)) | Θ(n · 2ⁿ) | Θ(2ⁿ) |
| Ruang bantu | O(n) | O(n) |
| Total waktu jika callback tidak membaca anggota | Θ(n · 2ⁿ) | Θ(2ⁿ) |
| Total waktu jika callback membaca anggota | Θ(n · 2ⁿ) | Θ(n · 2ⁿ) |

**Kenapa berbeda?**
- Iteratif selalu memeriksa `n` bit untuk menyusun anggota di setiap subset.
- Rekursif menyusun anggota sambil bercabang, sehingga biaya tambahan baru muncul saat anggotanya dibaca.

Pada **Benchmark**, anggota setiap subset dibaca, jadi keduanya Θ(n · 2ⁿ).

---

## 🚧 Batas Sistem

| Bagian | Batas |
| :--- | :--- |
| Simulasi | n ≤ 12, maksimal 500 kartu ditampilkan |
| Visualisasi | n ≤ 8, maksimal 2.000 langkah |
| Benchmark | n ≤ 22, dengan batas total beban kerja |
| Algoritma inti | n ≤ 25 |

---

## 📁 Struktur Folder

```
├── main.go        # server dan daftar route
├── algorithm/     # algoritma inti + pengujiannya
├── handler/       # API
├── benchmark/     # pengukuran waktu
├── dataset/       # pembaca CSV
├── templates/     # halaman HTML
└── static/        # CSS, JavaScript, dan data CSV
```

| API | Kegunaan |
| :--- | :--- |
| `GET /api/dataset` | Mengambil sampel data |
| `POST /api/simulate` | Membuat semua kombinasi |
| `POST /api/trace` | Mengambil langkah visualisasi |
| `POST /api/benchmark` | Menjalankan benchmark |

---

## ✅ Pengujian Algoritma

```bash
go test -v ./algorithm
```

Memeriksa bahwa Iteratif dan Rekursif menghasilkan kumpulan subset yang sama, serta aman untuk input tidak valid dan nilai batas.
