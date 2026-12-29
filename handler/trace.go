package handler

import (
	"encoding/json"
	"net/http"
	"strconv"
	"strings"
)

const (
	BatasMaxElemenTrace  = 8
	BatasMaxLangkahTrace = 2000
)

// Kamus Global Tipe Data
type DaftarString []string
type DaftarInt []int
type DaftarLangkahTrace []LangkahTrace

type PermintaanTrace struct {
	JumlahElemen  int          `json:"n"`
	UkuranPilihan int          `json:"k"` // dipertahankan untuk kompatibilitas JSON frontend
	Metode        string       `json:"metode"`
	Elemen        DaftarString `json:"elemen"`
}

type LangkahTrace struct {
	NomorLangkah   int          `json:"nomor"`
	JenisAksi      string       `json:"aksi"`
	JudulLangkah   string       `json:"judul"`
	Penjelasan     string       `json:"penjelasan"`
	IndeksAktif    DaftarInt    `json:"indeks_aktif"`
	PosisiPeriksa  int          `json:"posisi_periksa"`
	BarisKode      int          `json:"baris_kode"`
	StackPanggilan DaftarString `json:"stack_panggilan"`
	HasilSementara DaftarString `json:"hasil_sementara"`
}

type ResponsTrace struct {
	Metode         string             `json:"metode"`
	JumlahElemen   int                `json:"n"`
	UkuranPilihan  int                `json:"k"`
	TotalKombinasi int                `json:"total_kombinasi"`
	TotalLangkah   int                `json:"total_langkah"`
	DataTerpotong  bool               `json:"terpotong"`
	SumberElemen   string             `json:"sumber_elemen"`
	DaftarElemen   DaftarString       `json:"elemen"`
	DaftarLangkah  DaftarLangkahTrace `json:"langkah"`
}

type StatusTrace struct {
	DaftarElemen   DaftarString
	DaftarLangkah  DaftarLangkahTrace
	HasilSementara DaftarString
	StackAktif     DaftarString
	DataTerpotong  bool
	NomorBerikut   int
}

func salinDaftarInt(sumber DaftarInt, panjang int) DaftarInt {
	var hasil DaftarInt
	var i int

	hasil = make(DaftarInt, panjang)
	for i = 0; i < panjang; i++ {
		hasil[i] = sumber[i]
	}
	return hasil
}

func salinDaftarString(sumber DaftarString) DaftarString {
	var hasil DaftarString
	var i int

	hasil = make(DaftarString, len(sumber))
	for i = 0; i < len(sumber); i++ {
		hasil[i] = sumber[i]
	}
	return hasil
}

func buatLabelKombinasi(daftarElemen DaftarString, indeksTerpilih DaftarInt, panjang int) string {
	var teks string
	var i int

	teks = "["
	for i = 0; i < panjang; i++ {
		if i > 0 {
			teks = teks + ", "
		}
		teks = teks + daftarElemen[indeksTerpilih[i]]
	}
	teks = teks + "]"
	return teks
}

func formatBitPilih(pilih DaftarInt, n int) string {
	var teks string
	var i int

	teks = "["
	for i = 0; i < n; i++ {
		if i > 0 {
			teks = teks + ", "
		}
		teks = teks + strconv.Itoa(pilih[i])
	}
	teks = teks + "]"
	return teks
}

func buatDaftarElemenDefault(jumlahElemen int) DaftarString {
	var hasil DaftarString
	var i int
	var huruf byte

	hasil = make(DaftarString, jumlahElemen)
	for i = 0; i < jumlahElemen; i++ {
		huruf = byte('A' + i)
		hasil[i] = string(huruf)
	}
	return hasil
}

func siapkanDaftarElemen(jumlahElemen int, kustom DaftarString) (DaftarString, string) {
	var hasil DaftarString
	var bersih DaftarString
	var i int
	var item string
	var huruf byte

	bersih = make(DaftarString, 0)
	for i = 0; i < len(kustom) && len(bersih) < jumlahElemen; i++ {
		item = strings.TrimSpace(kustom[i])
		if item != "" {
			bersih = append(bersih, item)
		}
	}

	if len(bersih) == 0 {
		return buatDaftarElemenDefault(jumlahElemen), "default"
	}

	hasil = make(DaftarString, jumlahElemen)
	for i = 0; i < jumlahElemen; i++ {
		if i < len(bersih) {
			hasil[i] = bersih[i]
		} else {
			huruf = byte('A' + i)
			hasil[i] = string(huruf)
		}
	}

	return hasil, "dataset"
}

func catatLangkah(
	status *StatusTrace,
	jenisAksi string,
	judulLangkah string,
	penjelasan string,
	indeksAktif DaftarInt,
	posisiPeriksa int,
	barisKode int,
) {
	var langkah LangkahTrace

	if len(status.DaftarLangkah) >= BatasMaxLangkahTrace {
		status.DataTerpotong = true
	} else {
		status.NomorBerikut = status.NomorBerikut + 1
		langkah = LangkahTrace{
			NomorLangkah:   status.NomorBerikut,
			JenisAksi:      jenisAksi,
			JudulLangkah:   judulLangkah,
			Penjelasan:     penjelasan,
			IndeksAktif:    indeksAktif,
			PosisiPeriksa:  posisiPeriksa,
			BarisKode:      barisKode,
			StackPanggilan: salinDaftarString(status.StackAktif),
			HasilSementara: salinDaftarString(status.HasilSementara),
		}
		status.DaftarLangkah = append(status.DaftarLangkah, langkah)
	}
}

// jalankanTraceIteratif menggambarkan proses penghitung biner pada
// algorithm.KombinasiIteratif (menelusuri seluruh 2^n subset ukuran 0..n).
func jalankanTraceIteratif(status *StatusTrace, jumlahElemen int) {
	var pilih, idx DaftarInt
	var i, j, dipilih, pos int
	var selesai bool
	var labelSubset string

	pilih = make(DaftarInt, jumlahElemen)
	idx = make(DaftarInt, jumlahElemen)
	dipilih = 0
	selesai = false

	catatLangkah(
		status,
		"init",
		"Inisialisasi pilih = "+formatBitPilih(pilih, jumlahElemen),
		"Semua elemen dimulai dari 0 (belum dipilih) untuk merepresentasikan subset kosong [].",
		make(DaftarInt, 0),
		-1,
		1,
	)

	for !selesai && !status.DataTerpotong {
		pos = 0
		for j = 0; j < jumlahElemen; j++ {
			if pilih[j] == 1 {
				idx[pos] = j
				pos = pos + 1
			}
		}

		labelSubset = buatLabelKombinasi(status.DaftarElemen, idx, dipilih)
		status.HasilSementara = append(status.HasilSementara, labelSubset)
		catatLangkah(
			status,
			"result",
			"Kunjungi "+labelSubset+" (dipilih="+strconv.Itoa(dipilih)+")",
			"Berdasarkan status biner pilih = "+formatBitPilih(pilih, jumlahElemen)+", subset "+labelSubset+" dikumpulkan ke idx dan disimpan (ukuran 0..n).",
			salinDaftarInt(idx, dipilih),
			-1,
			4,
		)

		i = 0
		for i < jumlahElemen && pilih[i] == 1 {
			pilih[i] = 0
			dipilih = dipilih - 1
			i = i + 1
		}

		if i < jumlahElemen {
			pilih[i] = 1
			dipilih = dipilih + 1
			pos = 0
			for j = 0; j < jumlahElemen; j++ {
				if pilih[j] == 1 {
					idx[pos] = j
					pos = pos + 1
				}
			}
			catatLangkah(
				status,
				"update",
				"Tambah 1 Biner → "+formatBitPilih(pilih, jumlahElemen),
				"Mengubah bit 1 menjadi 0 sampai indeks "+strconv.Itoa(i)+", lalu menyetel pilih["+strconv.Itoa(i)+"] = 1 (dipilih="+strconv.Itoa(dipilih)+").",
				salinDaftarInt(idx, pos),
				i,
				8,
			)
		} else {
			selesai = true
			catatLangkah(
				status,
				"stop",
				"Penghitung Biner Selesai",
				"Seluruh 2^"+strconv.Itoa(jumlahElemen)+" subset (dari ukuran 0 sampai "+strconv.Itoa(jumlahElemen)+") telah dikunjungi.",
				make(DaftarInt, 0),
				-1,
				11,
			)
		}
	}
}

// jalankanHelperRekursif menggambarkan percabangan biner include/exclude pada
// algorithm.KombinasiRekursif tanpa batasan ukuran k.
func jalankanHelperRekursif(
	status *StatusTrace,
	jumlahElemen int,
	posisi int,
	dipilih int,
	indeksTerpilih DaftarInt,
) {
	var labelSubset string
	var labelFrame string

	if !status.DataTerpotong {
		if posisi == jumlahElemen {
			labelSubset = buatLabelKombinasi(status.DaftarElemen, indeksTerpilih, dipilih)
			status.HasilSementara = append(status.HasilSementara, labelSubset)
			catatLangkah(
				status,
				"base_case",
				"Base Case: Simpan "+labelSubset+" (dipilih="+strconv.Itoa(dipilih)+")",
				"Semua "+strconv.Itoa(jumlahElemen)+" elemen selesai diperiksa (posisi == n). Subset "+labelSubset+" dikunjungi dan disimpan.",
				salinDaftarInt(indeksTerpilih, dipilih),
				-1,
				3,
			)
		} else {
			// Cabang 1 (Include)
			indeksTerpilih[dipilih] = posisi
			labelFrame = "include " + status.DaftarElemen[posisi] + " (pos=" + strconv.Itoa(posisi) + ")"
			status.StackAktif = append(status.StackAktif, labelFrame)
			catatLangkah(
				status,
				"call",
				"Include "+status.DaftarElemen[posisi],
				"Cabang 1: memasukkan "+status.DaftarElemen[posisi]+" (indeks "+strconv.Itoa(posisi)+") ke idx["+strconv.Itoa(dipilih)+"], lalu lanjut posisi="+strconv.Itoa(posisi+1)+", dipilih="+strconv.Itoa(dipilih+1)+".",
				salinDaftarInt(indeksTerpilih, dipilih+1),
				posisi,
				6,
			)
			jalankanHelperRekursif(status, jumlahElemen, posisi+1, dipilih+1, indeksTerpilih)
			status.StackAktif = status.StackAktif[:len(status.StackAktif)-1]

			if !status.DataTerpotong {
				// Cabang 2 (Exclude)
				labelFrame = "exclude " + status.DaftarElemen[posisi] + " (pos=" + strconv.Itoa(posisi) + ")"
				status.StackAktif = append(status.StackAktif, labelFrame)
				catatLangkah(
					status,
					"backtrack",
					"Exclude "+status.DaftarElemen[posisi],
					"Cabang 2: melewati "+status.DaftarElemen[posisi]+" (indeks "+strconv.Itoa(posisi)+"), lalu lanjut posisi="+strconv.Itoa(posisi+1)+", dipilih="+strconv.Itoa(dipilih)+".",
					salinDaftarInt(indeksTerpilih, dipilih),
					posisi,
					9,
				)
				jalankanHelperRekursif(status, jumlahElemen, posisi+1, dipilih, indeksTerpilih)
				status.StackAktif = status.StackAktif[:len(status.StackAktif)-1]
			}
		}
	}
}

func HandleTrace(penulis http.ResponseWriter, permintaan *http.Request) {
	var bodyPermintaan PermintaanTrace
	var err error
	var status StatusTrace
	var indeksTerpilih DaftarInt
	var respons ResponsTrace
	var metodeBersih string
	var daftarElemen DaftarString
	var sumberElemen string
	var totalSubset int

	penulis.Header().Set("Content-Type", "application/json")

	if permintaan.Method != http.MethodPost {
		penulis.WriteHeader(http.StatusMethodNotAllowed)
		json.NewEncoder(penulis).Encode(map[string]string{
			"error": "Gunakan metode POST untuk endpoint /api/trace.",
		})
	} else {
		err = json.NewDecoder(permintaan.Body).Decode(&bodyPermintaan)
		if err != nil {
			penulis.WriteHeader(http.StatusBadRequest)
			json.NewEncoder(penulis).Encode(map[string]string{
				"error": "Format JSON permintaan tidak valid.",
			})
		} else if bodyPermintaan.JumlahElemen < 0 || bodyPermintaan.JumlahElemen > BatasMaxElemenTrace {
			penulis.WriteHeader(http.StatusBadRequest)
			json.NewEncoder(penulis).Encode(map[string]string{
				"error": "Untuk visualisasi, nilai n harus di antara 0 sampai 8.",
			})
		} else {
			metodeBersih = strings.ToLower(strings.TrimSpace(bodyPermintaan.Metode))
			if metodeBersih != "iteratif" && metodeBersih != "rekursif" {
				penulis.WriteHeader(http.StatusBadRequest)
				json.NewEncoder(penulis).Encode(map[string]string{
					"error": "Parameter metode harus 'iteratif' atau 'rekursif'.",
				})
				return
			}

			daftarElemen, sumberElemen = siapkanDaftarElemen(bodyPermintaan.JumlahElemen, bodyPermintaan.Elemen)

			status = StatusTrace{
				DaftarElemen:   daftarElemen,
				DaftarLangkah:  make(DaftarLangkahTrace, 0),
				HasilSementara: make(DaftarString, 0),
				StackAktif:     make(DaftarString, 0),
				DataTerpotong:  false,
				NomorBerikut:   0,
			}

			if metodeBersih == "iteratif" {
				jalankanTraceIteratif(&status, bodyPermintaan.JumlahElemen)
			} else {
				catatLangkah(
					&status,
					"init",
					"Mulai KombinasiRekursif(posisi=0, dipilih=0)",
					"Memulai penelusuran pohon biner include/exclude dari elemen pertama.",
					make(DaftarInt, 0),
					-1,
					1,
				)
				indeksTerpilih = make(DaftarInt, bodyPermintaan.JumlahElemen)
				jalankanHelperRekursif(&status, bodyPermintaan.JumlahElemen, 0, 0, indeksTerpilih)
				catatLangkah(
					&status,
					"stop",
					"Semua Cabang Selesai",
					"Call stack kosong dan seluruh 2^"+strconv.Itoa(bodyPermintaan.JumlahElemen)+" subset (ukuran 0..n) telah dikunjungi.",
					make(DaftarInt, 0),
					-1,
					12,
				)
			}

			totalSubset = 1 << uint(bodyPermintaan.JumlahElemen)
			respons = ResponsTrace{
				Metode:         metodeBersih,
				JumlahElemen:   bodyPermintaan.JumlahElemen,
				UkuranPilihan:  bodyPermintaan.UkuranPilihan,
				TotalKombinasi: totalSubset,
				TotalLangkah:   len(status.DaftarLangkah),
				DataTerpotong:  status.DataTerpotong,
				SumberElemen:   sumberElemen,
				DaftarElemen:   status.DaftarElemen,
				DaftarLangkah:  status.DaftarLangkah,
			}

			json.NewEncoder(penulis).Encode(respons)
		}
	}
}
