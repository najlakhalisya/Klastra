package dataset

import (
	"encoding/csv"
	"io"
	"math/rand"
	"os"
	"strings"
	"time"
)

// ==========================================================
// KAMUS GLOBAL (Tipe Bentukan)
// ==========================================================

type ListString []string
type MatriksString []ListString
type ListInt []int

type InfoDataset struct {
	Sumber     string        `json:"sumber"`
	NamaFile   string        `json:"nama_file"`
	Mode       string        `json:"mode"`
	Headers    ListString    `json:"headers"`
	Rows       MatriksString `json:"rows"`
	RowNumbers ListInt       `json:"row_numbers"`
	TotalBaris int           `json:"total_baris"`
}

// BacaCSV membaca file CSV lokal menggunakan encoding/csv lalu mengambil sejumlah
// baris secara berurutan atau acak (Fisher-Yates) sambil menyimpan nomor baris asli.
func BacaCSV(pathFile string, labelSumber string, namaFile string, mode string, jumlah int) (InfoDataset, error) {
	var file *os.File
	var reader *csv.Reader
	var baris ListString
	var semuaBaris MatriksString
	var info InfoDataset
	var indeks ListInt
	var err error
	var i, j, temp, totalData, batas int
	var rng *rand.Rand

	file, err = os.Open(pathFile)
	if err != nil {
		return InfoDataset{}, err
	}
	defer file.Close()

	reader = csv.NewReader(file)
	semuaBaris = MatriksString{}

	for {
		baris, err = reader.Read()
		if err == io.EOF {
			break
		}
		if err != nil {
			return InfoDataset{}, err
		}
		semuaBaris = append(semuaBaris, baris)
	}

	info.Sumber = labelSumber
	info.NamaFile = namaFile
	info.Mode = mode
	info.Headers = ListString{}
	info.Rows = MatriksString{}
	info.RowNumbers = ListInt{}
	info.TotalBaris = 0

	if len(semuaBaris) == 0 {
		return info, nil
	}

	info.Headers = semuaBaris[0]
	totalData = len(semuaBaris) - 1
	info.TotalBaris = totalData

	if totalData == 0 {
		return info, nil
	}

	indeks = make(ListInt, totalData)
	for i = 0; i < totalData; i++ {
		indeks[i] = i + 1 // indeks ke semuaBaris (1-based = nomor baris data asli CSV)
	}

	if mode == "acak" {
		rng = rand.New(rand.NewSource(time.Now().UnixNano()))
		for i = totalData - 1; i > 0; i-- {
			j = rng.Intn(i + 1)
			temp = indeks[i]
			indeks[i] = indeks[j]
			indeks[j] = temp
		}
	}

	batas = jumlah
	if batas <= 0 || batas > totalData {
		batas = totalData
	}

	for i = 0; i < batas; i++ {
		info.Rows = append(info.Rows, semuaBaris[indeks[i]])
		info.RowNumbers = append(info.RowNumbers, indeks[i])
	}

	return info, nil
}

// buatDatasetFallback menyediakan data demo netral jika file CSV tidak tersedia.
func buatDatasetFallback(mode string, jumlah int) InfoDataset {
	var info InfoDataset
	var semua BarisDemo
	var indeks ListInt
	var i, j, temp, totalData, batas int
	var rng *rand.Rand

	type BarisList = ListString
	semua = BarisDemo{
		BarisList{"S001", "Student 001", "Data contoh"},
		BarisList{"S002", "Student 002", "Data contoh"},
		BarisList{"S003", "Student 003", "Data contoh"},
		BarisList{"S004", "Student 004", "Data contoh"},
		BarisList{"S005", "Student 005", "Data contoh"},
		BarisList{"S006", "Student 006", "Data contoh"},
		BarisList{"S007", "Student 007", "Data contoh"},
		BarisList{"S008", "Student 008", "Data contoh"},
	}

	totalData = len(semua)
	indeks = make(ListInt, totalData)
	for i = 0; i < totalData; i++ {
		indeks[i] = i
	}

	if mode == "acak" {
		rng = rand.New(rand.NewSource(time.Now().UnixNano()))
		for i = totalData - 1; i > 0; i-- {
			j = rng.Intn(i + 1)
			temp = indeks[i]
			indeks[i] = indeks[j]
			indeks[j] = temp
		}
	}

	batas = jumlah
	if batas <= 0 || batas > totalData {
		batas = totalData
	}

	info.Sumber = "DATA DEMO"
	info.NamaFile = "Data Demo Bawaan (memori)"
	info.Mode = mode
	info.Headers = ListString{"kode_demo", "label_demo", "catatan"}
	info.Rows = MatriksString{}
	info.RowNumbers = ListInt{}
	info.TotalBaris = totalData

	for i = 0; i < batas; i++ {
		info.Rows = append(info.Rows, semua[indeks[i]])
		info.RowNumbers = append(info.RowNumbers, indeks[i]+1)
	}

	return info
}

type BarisDemo []ListString

// MuatDatasetDenganMode mencoba membaca StudentsPerformance.csv terlebih dahulu,
// lalu sample.csv, dan terakhir fallback netral di memori jika keduanya kosong/tidak ada.
func MuatDatasetDenganMode(mode string, jumlah int) InfoDataset {
	var info InfoDataset
	var modeBersih string
	var err error

	modeBersih = strings.ToLower(strings.TrimSpace(mode))
	if modeBersih != "acak" {
		modeBersih = "berurutan"
	}

	info, err = BacaCSV("static/data/StudentsPerformance.csv", "CSV KAGGLE", "StudentsPerformance.csv", modeBersih, jumlah)
	if err == nil && info.TotalBaris > 0 {
		return info
	}

	info, err = BacaCSV("static/data/sample.csv", "DATA DEMO", "sample.csv", modeBersih, jumlah)
	if err == nil && info.TotalBaris > 0 {
		return info
	}

	return buatDatasetFallback(modeBersih, jumlah)
}

// MuatDatasetAktif dipertahankan agar pemanggilan lama tetap kompatibel.
func MuatDatasetAktif(maxPreview int) InfoDataset {
	return MuatDatasetDenganMode("berurutan", maxPreview)
}
