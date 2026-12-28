package benchmark

import (
	"fmt"
	"math"
	"time"

	"tugas-besar-aka/algorithm"
)

// ==========================================================
// KAMUS GLOBAL (Konstanta & Tipe Bentukan)
// ==========================================================

const (
	MAX_N                  int   = 22
	MAX_PERCOBAAN          int   = 20
	MAX_INTERNAL_REPEATS   int   = 5000000
	TARGET_DURASI_BATCH_NS int64 = 5000000 // Target minimal 5 ms per batch agar stabil
)

// SinkBenchmark menyimpan hasil fungsi agar tidak diabaikan/dioptimasi compiler.
var SinkBenchmark int64
var SinkIndeks int64

type HasilBaris struct {
	N               int     `json:"n"`
	K               int     `json:"k"`
	Ulang           int     `json:"ulang"`
	TotalHasil      int64   `json:"total_hasil"`
	IteratifTotalNs int64   `json:"iteratif_total_ns"`
	RekursifTotalNs int64   `json:"rekursif_total_ns"`
	IteratifNs      int64   `json:"iteratif_ns"`
	RekursifNs      int64   `json:"rekursif_ns"`
	IteratifUs      float64 `json:"iteratif_us"`
	RekursifUs      float64 `json:"rekursif_us"`
	SelisihUs       float64 `json:"selisih_us"`
	IteratifLabel   string  `json:"iteratif_label"`
	RekursifLabel   string  `json:"rekursif_label"`
	SelisihLabel    string  `json:"selisih_label"`
	LebihCepat      string  `json:"lebih_cepat"`
}

type ListHasilBenchmark []HasilBaris

type HasilPercobaan struct {
	Percobaan       int     `json:"percobaan"`
	Urutan          string  `json:"urutan"`
	UlangInternal   int     `json:"ulang_internal"`
	TotalHasil      int64   `json:"total_hasil"`
	IteratifTotalNs int64   `json:"iteratif_total_ns"`
	RekursifTotalNs int64   `json:"rekursif_total_ns"`
	IteratifAvgNs   float64 `json:"iteratif_avg_ns"`
	RekursifAvgNs   float64 `json:"rekursif_avg_ns"`
	SelisihNs       float64 `json:"selisih_ns"`
	SelisihPersen   float64 `json:"selisih_persen"`
	IteratifLabel   string  `json:"iteratif_label"`
	RekursifLabel   string  `json:"rekursif_label"`
	SelisihLabel    string  `json:"selisih_label"`
	IterTotalLabel  string  `json:"iter_total_label"`
	RekTotalLabel   string  `json:"rek_total_label"`
	LebihCepat      string  `json:"lebih_cepat"`
	DiBawahResolusi bool    `json:"di_bawah_resolusi"`
	Analisis        string  `json:"analisis"`
}

type StatistikAlgoritma struct {
	MeanNs      float64 `json:"mean_ns"`
	MedianNs    float64 `json:"median_ns"`
	MinNs       float64 `json:"min_ns"`
	MaxNs       float64 `json:"max_ns"`
	StdDevNs    float64 `json:"stddev_ns"`
	MeanLabel   string  `json:"mean_label"`
	MedianLabel string  `json:"median_label"`
	MinLabel    string  `json:"min_label"`
	MaxLabel    string  `json:"max_label"`
	StdDevLabel string  `json:"stddev_label"`
}

type RingkasanAnalisis struct {
	PemenangMedian  string  `json:"pemenang_median"`
	SelisihMedianNs float64 `json:"selisih_median_ns"`
	SelisihLabel    string  `json:"selisih_label"`
	SelisihPersen   float64 `json:"selisih_persen"`
	MenangIteratif  int     `json:"menang_iteratif"`
	MenangRekursif  int     `json:"menang_rekursif"`
	Seri            int     `json:"seri"`
	CukupJelas      bool    `json:"cukup_jelas"`
	AdaKeterbatasan bool    `json:"ada_keterbatasan"`
	TeksKesimpulan  string  `json:"teks_kesimpulan"`
	CatatanTeori    string  `json:"catatan_teori"`
	CatatanMetode   string  `json:"catatan_metode"`
}

type HasilDetailBenchmark struct {
	N               int                `json:"n"`
	K               int                `json:"k"`
	TotalHasil      int64              `json:"total_hasil"`
	JumlahPercobaan int                `json:"jumlah_percobaan"`
	UlangInternal   int                `json:"ulang_internal"`
	ModeKalibrasi   string             `json:"mode_kalibrasi"`
	ValiditasHasil  bool               `json:"validitas_hasil"`
	Trials          []HasilPercobaan   `json:"trials"`
	StatIteratif    StatistikAlgoritma `json:"stat_iteratif"`
	StatRekursif    StatistikAlgoritma `json:"stat_rekursif"`
	Kesimpulan      RingkasanAnalisis  `json:"kesimpulan"`
}

// ==========================================================
// HELPER FORMAT WAKTU ADAPTIF (ns / µs / ms / s)
// ==========================================================

func FormatWaktuAdaptif(ns float64) string {
	if ns <= 0 {
		return "0.00 ns"
	}
	if ns < 1000.0 {
		return fmt.Sprintf("%.2f ns", ns)
	}
	if ns < 1000000.0 {
		return fmt.Sprintf("%.4f µs", ns/1000.0)
	}
	if ns < 1000000000.0 {
		return fmt.Sprintf("%.4f ms", ns/1000000.0)
	}
	return fmt.Sprintf("%.4f s", ns/1000000000.0)
}

// ==========================================================
// ENUMERASI MURNI (tanpa cetak terminal & tanpa alokasi slice)
// ==========================================================

// susunKelompok membaca seluruh 'dipilih' anggota tiap subset (tanpa alokasi
// dan tanpa cetak), sehingga biaya pembacaan output aktual ikut terukur.
func susunKelompok(idx *algorithm.TabInt, dipilih int) {
	var i int
	var s int64
	for i = 0; i < dipilih; i++ {
		s += int64(idx[i])
	}
	SinkIndeks += s
}

func hitungKombinasiIteratif(n int) int64 {
	return algorithm.KombinasiIteratif(n, susunKelompok)
}

func hitungKombinasiRekursif(n int) int64 {
	var idx algorithm.TabInt
	return algorithm.KombinasiRekursif(n, 0, 0, &idx, susunKelompok)
}

func hitungStatistik(data []float64) StatistikAlgoritma {
	var st StatistikAlgoritma
	var n, i, j int
	var jumlah, variansi, diff, temp float64
	var salin []float64

	n = len(data)
	if n == 0 {
		return st
	}

	salin = make([]float64, n)
	jumlah = 0
	for i = 0; i < n; i++ {
		salin[i] = data[i]
		jumlah = jumlah + data[i]
	}

	// Urutkan sederhana untuk min, median, max
	for i = 0; i < n-1; i++ {
		for j = i + 1; j < n; j++ {
			if salin[i] > salin[j] {
				temp = salin[i]
				salin[i] = salin[j]
				salin[j] = temp
			}
		}
	}

	st.MeanNs = jumlah / float64(n)
	st.MinNs = salin[0]
	st.MaxNs = salin[n-1]
	if n%2 == 1 {
		st.MedianNs = salin[n/2]
	} else {
		st.MedianNs = (salin[n/2-1] + salin[n/2]) / 2.0
	}

	if n > 1 {
		variansi = 0
		for i = 0; i < n; i++ {
			diff = data[i] - st.MeanNs
			variansi = variansi + (diff * diff)
		}
		st.StdDevNs = math.Sqrt(variansi / float64(n-1))
	} else {
		st.StdDevNs = 0
	}

	st.MeanLabel = FormatWaktuAdaptif(st.MeanNs)
	st.MedianLabel = FormatWaktuAdaptif(st.MedianNs)
	st.MinLabel = FormatWaktuAdaptif(st.MinNs)
	st.MaxLabel = FormatWaktuAdaptif(st.MaxNs)
	st.StdDevLabel = FormatWaktuAdaptif(st.StdDevNs)

	return st
}

// ==========================================================
// KALIBRASI ULANG INTERNAL OTOMATIS (Target >= 5 ms)
// ==========================================================

func kalibrasiUlangInternal(n int) int {
	var ulang, langkah, t int
	var start time.Time
	var durIter, durRek, durMax int64
	var faktor int64
	var selesai bool

	ulang = 1
	langkah = 0
	selesai = false

	for !selesai && langkah < 10 {
		start = time.Now()
		for t = 0; t < ulang; t++ {
			SinkBenchmark = hitungKombinasiIteratif(n)
		}
		durIter = time.Since(start).Nanoseconds()

		start = time.Now()
		for t = 0; t < ulang; t++ {
			SinkBenchmark = hitungKombinasiRekursif(n)
		}
		durRek = time.Since(start).Nanoseconds()

		durMax = durIter
		if durRek > durMax {
			durMax = durRek
		}

		if durMax >= TARGET_DURASI_BATCH_NS || ulang >= MAX_INTERNAL_REPEATS {
			selesai = true
		} else {
			if durMax <= 0 {
				faktor = 10
			} else {
				faktor = (TARGET_DURASI_BATCH_NS + durMax - 1) / durMax
				if faktor < 2 {
					faktor = 2
				}
				if faktor > 10 {
					faktor = 10
				}
			}
			ulang = ulang * int(faktor)
			if ulang > MAX_INTERNAL_REPEATS {
				ulang = MAX_INTERNAL_REPEATS
			}
		}
		langkah = langkah + 1
	}

	return ulang
}

func buatAnalisisPercobaan(p HasilPercobaan) string {
	var pesan string

	if p.DiBawahResolusi {
		pesan = fmt.Sprintf(
			"Percobaan %d (%s): Total durasi batch masih sangat kecil (< 100 µs), sehingga rata-rata Iteratif (%s) dan Rekursif (%s) berpotensi terpengaruh resolusi timer OS.",
			p.Percobaan, p.Urutan, p.IteratifLabel, p.RekursifLabel,
		)
	} else if p.LebihCepat == "Seri" {
		pesan = fmt.Sprintf(
			"Percobaan %d (%s): Iteratif (%s) dan Rekursif (%s) mencatat waktu yang hampir sama. Perbedaan sangat kecil dan dapat dipengaruhi aktivitas CPU/cache.",
			p.Percobaan, p.Urutan, p.IteratifLabel, p.RekursifLabel,
		)
	} else if p.SelisihPersen < 5.0 {
		pesan = fmt.Sprintf(
			"Percobaan %d (%s): Iteratif membutuhkan rata-rata %s sedangkan Rekursif %s. %s lebih rendah sebesar %.2f%%, namun selisih tipis ini masih perlu dibandingkan dengan percobaan lainnya karena bisa dipengaruhi cache dan penjadwalan CPU.",
			p.Percobaan, p.Urutan, p.IteratifLabel, p.RekursifLabel, p.LebihCepat, p.SelisihPersen,
		)
	} else {
		pesan = fmt.Sprintf(
			"Percobaan %d (%s): Iteratif membutuhkan rata-rata %s sedangkan Rekursif %s. Pada percobaan ini, %s memiliki waktu lebih rendah sebesar %.2f%% (selisih %s). Hasil tetap perlu dilihat secara keseluruhan dari semua percobaan.",
			p.Percobaan, p.Urutan, p.IteratifLabel, p.RekursifLabel, p.LebihCepat, p.SelisihPersen, p.SelisihLabel,
		)
	}

	return pesan
}

// ==========================================================
// BENCHMARK UTAMA: MULTI-PERCOBAAN INDEPENDEN
// ==========================================================

func JalankanPercobaan(n int, k int, jumlahPercobaan int, ulangManual int) HasilDetailBenchmark {
	var hasil HasilDetailBenchmark
	var ulang, p, t int
	var start time.Time
	var totalIterNs, totalRekNs int64
	var jumlahIter, jumlahRek int64
	var avgIter, avgRek, selisihNs, lebihLambat float64
	var arrIter, arrRek []float64
	var trial HasilPercobaan
	var menangIter, menangRek, seri int
	var adaResolusiKecil bool
	var batasNoise, diffMedian float64

	if jumlahPercobaan < 1 {
		jumlahPercobaan = 7
	}
	if jumlahPercobaan > MAX_PERCOBAAN {
		jumlahPercobaan = MAX_PERCOBAAN
	}

	// Warm-up untuk kedua algoritma agar cache CPU lebih stabil
	SinkBenchmark = hitungKombinasiIteratif(n)
	SinkBenchmark = hitungKombinasiRekursif(n)

	if ulangManual > 0 {
		ulang = ulangManual
		if ulang > MAX_INTERNAL_REPEATS {
			ulang = MAX_INTERNAL_REPEATS
		}
		hasil.ModeKalibrasi = "Manual"
	} else {
		ulang = kalibrasiUlangInternal(n)
		hasil.ModeKalibrasi = "Otomatis (Kalibrasi ≥ 5 ms)"
	}

	hasil.N = n
	hasil.K = k
	hasil.JumlahPercobaan = jumlahPercobaan
	hasil.UlangInternal = ulang
	hasil.ValiditasHasil = true
	hasil.Trials = make([]HasilPercobaan, 0, jumlahPercobaan)

	arrIter = make([]float64, 0, jumlahPercobaan)
	arrRek = make([]float64, 0, jumlahPercobaan)
	menangIter = 0
	menangRek = 0
	seri = 0
	adaResolusiKecil = false

	for p = 1; p <= jumlahPercobaan; p++ {
		trial = HasilPercobaan{
			Percobaan:     p,
			UlangInternal: ulang,
		}

		// Variasikan urutan pengukuran tiap percobaan untuk mengurangi bias urutan
		if p%2 == 1 {
			trial.Urutan = "Iteratif → Rekursif"
			start = time.Now()
			for t = 0; t < ulang; t++ {
				jumlahIter = hitungKombinasiIteratif(n)
			}
			totalIterNs = time.Since(start).Nanoseconds()
			SinkBenchmark = jumlahIter

			start = time.Now()
			for t = 0; t < ulang; t++ {
				jumlahRek = hitungKombinasiRekursif(n)
			}
			totalRekNs = time.Since(start).Nanoseconds()
			SinkBenchmark = jumlahRek
		} else {
			trial.Urutan = "Rekursif → Iteratif"
			start = time.Now()
			for t = 0; t < ulang; t++ {
				jumlahRek = hitungKombinasiRekursif(n)
			}
			totalRekNs = time.Since(start).Nanoseconds()
			SinkBenchmark = jumlahRek

			start = time.Now()
			for t = 0; t < ulang; t++ {
				jumlahIter = hitungKombinasiIteratif(n)
			}
			totalIterNs = time.Since(start).Nanoseconds()
			SinkBenchmark = jumlahIter
		}

		if jumlahIter != jumlahRek {
			hasil.ValiditasHasil = false
			trial.TotalHasil = -1
		} else {
			trial.TotalHasil = jumlahIter
			hasil.TotalHasil = jumlahIter
		}

		avgIter = float64(totalIterNs) / float64(ulang)
		avgRek = float64(totalRekNs) / float64(ulang)
		arrIter = append(arrIter, avgIter)
		arrRek = append(arrRek, avgRek)

		trial.IteratifTotalNs = totalIterNs
		trial.RekursifTotalNs = totalRekNs
		trial.IteratifAvgNs = avgIter
		trial.RekursifAvgNs = avgRek
		trial.IteratifLabel = FormatWaktuAdaptif(avgIter)
		trial.RekursifLabel = FormatWaktuAdaptif(avgRek)
		trial.IterTotalLabel = FormatWaktuAdaptif(float64(totalIterNs))
		trial.RekTotalLabel = FormatWaktuAdaptif(float64(totalRekNs))
		trial.DiBawahResolusi = totalIterNs < 100000 || totalRekNs < 100000
		if trial.DiBawahResolusi {
			adaResolusiKecil = true
		}

		if avgIter < avgRek {
			selisihNs = avgRek - avgIter
			lebihLambat = avgRek
			trial.LebihCepat = "Iteratif"
			menangIter++
		} else if avgRek < avgIter {
			selisihNs = avgIter - avgRek
			lebihLambat = avgIter
			trial.LebihCepat = "Rekursif"
			menangRek++
		} else {
			selisihNs = 0
			lebihLambat = 0
			trial.LebihCepat = "Seri"
			seri++
		}

		trial.SelisihNs = selisihNs
		trial.SelisihLabel = FormatWaktuAdaptif(selisihNs)
		if lebihLambat > 0 {
			trial.SelisihPersen = (selisihNs / lebihLambat) * 100.0
		} else {
			trial.SelisihPersen = 0
		}

		trial.Analisis = buatAnalisisPercobaan(trial)
		hasil.Trials = append(hasil.Trials, trial)
	}

	hasil.StatIteratif = hitungStatistik(arrIter)
	hasil.StatRekursif = hitungStatistik(arrRek)

	// Susun kesimpulan otomatis berbasis MEDIAN (tahan terhadap outlier)
	diffMedian = math.Abs(hasil.StatIteratif.MedianNs - hasil.StatRekursif.MedianNs)
	hasil.Kesimpulan.SelisihMedianNs = diffMedian
	hasil.Kesimpulan.SelisihLabel = FormatWaktuAdaptif(diffMedian)
	hasil.Kesimpulan.MenangIteratif = menangIter
	hasil.Kesimpulan.MenangRekursif = menangRek
	hasil.Kesimpulan.Seri = seri
	hasil.Kesimpulan.AdaKeterbatasan = adaResolusiKecil

	if hasil.StatIteratif.MedianNs < hasil.StatRekursif.MedianNs {
		hasil.Kesimpulan.PemenangMedian = "Iteratif"
		if hasil.StatRekursif.MedianNs > 0 {
			hasil.Kesimpulan.SelisihPersen = (diffMedian / hasil.StatRekursif.MedianNs) * 100.0
		}
	} else if hasil.StatRekursif.MedianNs < hasil.StatIteratif.MedianNs {
		hasil.Kesimpulan.PemenangMedian = "Rekursif"
		if hasil.StatIteratif.MedianNs > 0 {
			hasil.Kesimpulan.SelisihPersen = (diffMedian / hasil.StatIteratif.MedianNs) * 100.0
		}
	} else {
		hasil.Kesimpulan.PemenangMedian = "Seri"
		hasil.Kesimpulan.SelisihPersen = 0
	}

	// Bandingkan selisih median dengan variasi (gabungan stddev)
	batasNoise = math.Max(hasil.StatIteratif.StdDevNs, hasil.StatRekursif.StdDevNs)
	hasil.Kesimpulan.CukupJelas = hasil.Kesimpulan.PemenangMedian != "Seri" &&
		diffMedian > batasNoise &&
		!adaResolusiKecil &&
		((hasil.Kesimpulan.PemenangMedian == "Iteratif" && menangIter >= (jumlahPercobaan*2+2)/3) ||
			(hasil.Kesimpulan.PemenangMedian == "Rekursif" && menangRek >= (jumlahPercobaan*2+2)/3))

	if hasil.Kesimpulan.PemenangMedian == "Seri" {
		hasil.Kesimpulan.TeksKesimpulan = fmt.Sprintf(
			"Dari %d percobaan (%d pengulangan internal/percobaan), median Iteratif (%s) dan Rekursif (%s) sama. Belum ada perbedaan waktu eksekusi yang dapat disimpulkan pada input n=%d (2^%d subset).",
			jumlahPercobaan, ulang, hasil.StatIteratif.MedianLabel, hasil.StatRekursif.MedianLabel, n, n,
		)
	} else if hasil.Kesimpulan.CukupJelas {
		hasil.Kesimpulan.TeksKesimpulan = fmt.Sprintf(
			"Berdasarkan %d percobaan independen (%d pengulangan internal/percobaan), %s memiliki median waktu eksekusi lebih rendah (Iteratif %s vs Rekursif %s), selisih %s (%.2f%%). %s unggul pada %d/%d percobaan dan perbedaan ini lebih besar dari variasi pengukuran (stddev maks. %s).",
			jumlahPercobaan, ulang,
			hasil.Kesimpulan.PemenangMedian,
			hasil.StatIteratif.MedianLabel, hasil.StatRekursif.MedianLabel,
			hasil.Kesimpulan.SelisihLabel, hasil.Kesimpulan.SelisihPersen,
			hasil.Kesimpulan.PemenangMedian,
			maxInt(menangIter, menangRek), jumlahPercobaan,
			FormatWaktuAdaptif(batasNoise),
		)
	} else {
		hasil.Kesimpulan.TeksKesimpulan = fmt.Sprintf(
			"Dari %d percobaan (%d pengulangan internal/percobaan), %s mencatat median lebih rendah sebesar %s (%.2f%%; menang Iteratif %d×, Rekursif %d×, Seri %d×). Namun, perbedaan ini masih berada dalam rentang variasi sistem (stddev maks. %s) atau batas resolusi timer sehingga belum dapat disimpulkan secara kuat sebagai pemenang mutlak.",
			jumlahPercobaan, ulang,
			hasil.Kesimpulan.PemenangMedian,
			hasil.Kesimpulan.SelisihLabel, hasil.Kesimpulan.SelisihPersen,
			menangIter, menangRek, seri,
			FormatWaktuAdaptif(batasNoise),
		)
	}

	hasil.Kesimpulan.CatatanTeori = "Iteratif: perubahan bit penghitung saja membutuhkan Theta(2^n), tetapi traversal dan pembentukan ulang array idx memindai n elemen pada setiap subset sehingga totalnya Theta(n · 2^n). Rekursif: traversal pohon include/exclude dengan callback O(1) membutuhkan Theta(2^n), dan bila callback membaca seluruh anggota subset total kerja callback dapat mencapai Theta(n · 2^n). Pada benchmark ini, callback membaca seluruh anggota tiap subset sehingga perbedaan waktu dipengaruhi baik oleh pemindaian ulang idx pada iteratif maupun struktur pemanggilan rekursif."
	hasil.Kesimpulan.CatatanMetode = "Pengukuran dilakukan 100% di backend Go menggunakan time.Now()/time.Since() pada mode enumerasi seluruh 2^n subset yang membaca 'dipilih' anggota tiap subset (tanpa alokasi slice seluruh hasil, tanpa cetak terminal, tanpa waktu HTTP, dan tanpa rendering frontend). Warm-up dilakukan sekali sebelum pengukuran, memakai urutan pengujian bergantian antarpercobaan, dan dapat dipengaruhi aktivitas CPU, cache, penjadwalan OS, serta garbage collection."

	return hasil
}

func maxInt(a int, b int) int {
	if a > b {
		return a
	}
	return b
}

// ==========================================================
// MODE RENTANG (tetap tersedia untuk perbandingan pertumbuhan n)
// ==========================================================

// PERCOBAAN_RENTANG adalah jumlah percobaan per n pada mode rentang.
const PERCOBAAN_RENTANG int = 5

// UkurKombinasi memakai mesin yang sama dengan mode percobaan (warm-up, urutan
// bergantian) dan melaporkan MEDIAN.
func UkurKombinasi(n int, k int, ulang int) HasilBaris {
	var d HasilDetailBenchmark
	var h HasilBaris
	var a, b, selisih float64

	d = JalankanPercobaan(n, k, PERCOBAAN_RENTANG, ulang)
	a = d.StatIteratif.MedianNs
	b = d.StatRekursif.MedianNs
	selisih = math.Abs(a - b)

	h = HasilBaris{N: n, K: k, Ulang: d.UlangInternal, TotalHasil: d.TotalHasil}
	if !d.ValiditasHasil {
		h.TotalHasil = -1
	}
	h.IteratifNs, h.RekursifNs = int64(a+0.5), int64(b+0.5)
	h.IteratifTotalNs = int64(a * float64(d.UlangInternal))
	h.RekursifTotalNs = int64(b * float64(d.UlangInternal))
	h.IteratifUs, h.RekursifUs, h.SelisihUs = a/1000, b/1000, selisih/1000
	h.IteratifLabel, h.RekursifLabel = FormatWaktuAdaptif(a), FormatWaktuAdaptif(b)
	h.SelisihLabel = FormatWaktuAdaptif(selisih)
	h.LebihCepat = d.Kesimpulan.PemenangMedian
	return h
}

func JalankanRentang(nAwal int, nAkhir int, k int, ulang int) ListHasilBenchmark {
	var daftar ListHasilBenchmark
	var n int

	daftar = ListHasilBenchmark{}

	if nAwal < 0 {
		nAwal = 0
	}
	if nAkhir > MAX_N {
		nAkhir = MAX_N
	}

	for n = nAwal; n <= nAkhir; n++ {
		daftar = append(daftar, UkurKombinasi(n, k, ulang))
	}

	return daftar
}
