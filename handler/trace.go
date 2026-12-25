package handler

import (
	"encoding/json"
	"net/http"
	"strconv"
	"strings"
)

const (
	BatasMaxElemenTrace  = 8
	BatasMaxLangkahTrace = 350
)

// Kamus Global Tipe Data
type DaftarString []string
type DaftarInt []int
type DaftarLangkahTrace []LangkahTrace

type PermintaanTrace struct {
	JumlahElemen  int          `json:"n"`
	UkuranPilihan int          `json:"k"`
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

func formatDaftarInt(sumber DaftarInt, panjang int) string {
	var teks string
	var i int

	teks = "["
	for i = 0; i < panjang; i++ {
		if i > 0 {
			teks = teks + ", "
		}
		teks = teks + strconv.Itoa(sumber[i])
	}
	teks = teks + "]"
	return teks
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

func hitungTotalKombinasiMatematis(jumlahElemen int, ukuranPilihan int) int {
	var hasil int
	var i int
	var r int

	if ukuranPilihan < 0 || ukuranPilihan > jumlahElemen {
		return 0
	}
	r = ukuranPilihan
	if jumlahElemen-ukuranPilihan < r {
		r = jumlahElemen - ukuranPilihan
	}
	hasil = 1
	for i = 1; i <= r; i++ {
		hasil = hasil * (jumlahElemen - r + i) / i
	}
	return hasil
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

func jalankanTraceIteratif(status *StatusTrace, jumlahElemen int, ukuranPilihan int) {
	var indeksSaatIni DaftarInt
	var posisiUbah int
	var i, j int
	var batasPosisi int
	var labelKombinasi string
	var labelIdx string
	var jumlahGeser int
	var selesai bool

	if ukuranPilihan == 0 {
		catatLangkah(
			status,
			"init",
			"Siapkan Kombinasi Kosong",
			"Nilai k = 0, jadi tidak ada indeks yang perlu diisi dan hanya ada satu himpunan kosong [].",
			make(DaftarInt, 0),
			-1,
			1,
		)
		status.HasilSementara = append(status.HasilSementara, "[]")
		catatLangkah(
			status,
			"result",
			"Simpan Hasil []",
			"Menyimpan himpunan kosong [] sebagai satu-satunya kombinasi valid.",
			make(DaftarInt, 0),
			-1,
			4,
		)
		catatLangkah(
			status,
			"stop",
			"Yeay, Iterasi Selesai!",
			"Semua kombinasi untuk k = 0 sudah lengkap.",
			make(DaftarInt, 0),
			-1,
			8,
		)
	} else {
		indeksSaatIni = make(DaftarInt, ukuranPilihan)
		for i = 0; i < ukuranPilihan; i++ {
			indeksSaatIni[i] = i
		}
		labelIdx = formatDaftarInt(indeksSaatIni, ukuranPilihan)
		catatLangkah(
			status,
			"init",
			"Isi Indeks Awal "+labelIdx,
			"Perulangan for mengisi idx[0..k-1] secara berurutan menjadi "+labelIdx+".",
			salinDaftarInt(indeksSaatIni, ukuranPilihan),
			0,
			1,
		)

		selesai = false
		catatLangkah(
			status,
			"init",
			"Set selesai = false",
			"Menyiapkan penanda selesai = false supaya perulangan utama terus berjalan sampai semua kombinasi habis.",
			salinDaftarInt(indeksSaatIni, ukuranPilihan),
			-1,
			2,
		)

		for !selesai && !status.DataTerpotong {
			labelIdx = formatDaftarInt(indeksSaatIni, ukuranPilihan)
			catatLangkah(
				status,
				"update",
				"Masuk Loop (!selesai)",
				"Karena selesai masih false, kita masuk ke putaran baru dengan idx = "+labelIdx+".",
				salinDaftarInt(indeksSaatIni, ukuranPilihan),
				-1,
				3,
			)

			labelKombinasi = buatLabelKombinasi(status.DaftarElemen, indeksSaatIni, ukuranPilihan)
			status.HasilSementara = append(status.HasilSementara, labelKombinasi)
			catatLangkah(
				status,
				"result",
				"Simpan "+labelKombinasi,
				"Mengambil elemen sesuai idx = "+labelIdx+", lalu menyimpan "+labelKombinasi+" ke daftar hasil.",
				salinDaftarInt(indeksSaatIni, ukuranPilihan),
				-1,
				4,
			)

			posisiUbah = ukuranPilihan - 1
			catatLangkah(
				status,
				"update",
				"Mulai Cek dari Kanan",
				"Menetapkan i = k - 1 = "+strconv.Itoa(posisiUbah)+" untuk mencari indeks yang masih bisa dinaikkan.",
				salinDaftarInt(indeksSaatIni, ukuranPilihan),
				indeksSaatIni[posisiUbah],
				5,
			)

			jumlahGeser = 0
			for posisiUbah >= 0 && indeksSaatIni[posisiUbah] == posisiUbah+jumlahElemen-ukuranPilihan {
				batasPosisi = posisiUbah + jumlahElemen - ukuranPilihan
				catatLangkah(
					status,
					"update",
					"Posisi i = "+strconv.Itoa(posisiUbah)+" Sudah Mentok",
					"idx["+strconv.Itoa(posisiUbah)+"] = "+strconv.Itoa(indeksSaatIni[posisiUbah])+" sama dengan batas maks ("+strconv.Itoa(batasPosisi)+"), jadi i digeser ke kiri (i--).",
					salinDaftarInt(indeksSaatIni, ukuranPilihan),
					indeksSaatIni[posisiUbah],
					6,
				)
				posisiUbah = posisiUbah - 1
				jumlahGeser = jumlahGeser + 1
			}

			if posisiUbah >= 0 && jumlahGeser == 0 {
				batasPosisi = posisiUbah + jumlahElemen - ukuranPilihan
				catatLangkah(
					status,
					"update",
					"Posisi i = "+strconv.Itoa(posisiUbah)+" Bisa Dinaikkan",
					"idx["+strconv.Itoa(posisiUbah)+"] = "+strconv.Itoa(indeksSaatIni[posisiUbah])+" masih kurang dari batas maks ("+strconv.Itoa(batasPosisi)+"), jadi langsung berhenti di i = "+strconv.Itoa(posisiUbah)+".",
					salinDaftarInt(indeksSaatIni, ukuranPilihan),
					indeksSaatIni[posisiUbah],
					6,
				)
			}

			if posisiUbah < 0 {
				catatLangkah(
					status,
					"update",
					"Cek i < 0 (Benar)",
					"Nilai i = -1 (< 0), artinya semua indeks sudah mencapai batas maksimum.",
					salinDaftarInt(indeksSaatIni, ukuranPilihan),
					-1,
					7,
				)
				selesai = true
				catatLangkah(
					status,
					"stop",
					"Set selesai = true",
					"Penanda selesai diubah jadi true sehingga perulangan utama berhenti dengan rapi (tanpa break).",
					salinDaftarInt(indeksSaatIni, ukuranPilihan),
					-1,
					8,
				)
			} else {
				catatLangkah(
					status,
					"update",
					"Masuk Blok else (i >= 0)",
					"Karena i = "+strconv.Itoa(posisiUbah)+" tidak kurang dari 0, kita masuk ke blok else untuk menaikkan indeks.",
					salinDaftarInt(indeksSaatIni, ukuranPilihan),
					indeksSaatIni[posisiUbah],
					9,
				)

				indeksSaatIni[posisiUbah] = indeksSaatIni[posisiUbah] + 1
				catatLangkah(
					status,
					"update",
					"Naikkan idx["+strconv.Itoa(posisiUbah)+"] → "+strconv.Itoa(indeksSaatIni[posisiUbah]),
					"Menambah 1 ke idx["+strconv.Itoa(posisiUbah)+"] sehingga menunjuk ke "+status.DaftarElemen[indeksSaatIni[posisiUbah]]+" (idx "+strconv.Itoa(indeksSaatIni[posisiUbah])+").",
					salinDaftarInt(indeksSaatIni, ukuranPilihan),
					indeksSaatIni[posisiUbah],
					10,
				)

				if posisiUbah+1 < ukuranPilihan {
					for j = posisiUbah + 1; j < ukuranPilihan; j++ {
						indeksSaatIni[j] = indeksSaatIni[j-1] + 1
					}
					labelIdx = formatDaftarInt(indeksSaatIni, ukuranPilihan)
					catatLangkah(
						status,
						"update",
						"Rapikan Indeks Kanan → "+labelIdx,
						"Mengatur ulang indeks di sebelah kanan posisi "+strconv.Itoa(posisiUbah)+" agar rapat berurutan: idx = "+labelIdx+".",
						salinDaftarInt(indeksSaatIni, ukuranPilihan),
						indeksSaatIni[posisiUbah+1],
						11,
					)
				} else {
					catatLangkah(
						status,
						"update",
						"Indeks Kanan Sudah Rapi",
						"Tidak ada indeks di sebelah kanan i = "+strconv.Itoa(posisiUbah)+", jadi perulangan j tidak berjalan.",
						salinDaftarInt(indeksSaatIni, ukuranPilihan),
						indeksSaatIni[posisiUbah],
						11,
					)
				}
			}
		}
	}
}

func jalankanHelperRekursif(
	status *StatusTrace,
	jumlahElemen int,
	ukuranPilihan int,
	indeksMulai int,
	posisi int,
	indeksTerpilih DaftarInt,
) {
	var batasIndeks int
	var i int
	var labelKombinasi string
	var labelFrame string

	if !status.DataTerpotong {
		if posisi == ukuranPilihan {
			catatLangkah(
				status,
				"update",
				"Cek posisi == k (Benar)",
				"Mengecek posisi == k: "+strconv.Itoa(posisi)+" == "+strconv.Itoa(ukuranPilihan)+" benar, jadi masuk ke blok if.",
				salinDaftarInt(indeksTerpilih, ukuranPilihan),
				-1,
				2,
			)

			labelKombinasi = buatLabelKombinasi(status.DaftarElemen, indeksTerpilih, ukuranPilihan)
			status.HasilSementara = append(status.HasilSementara, labelKombinasi)
			catatLangkah(
				status,
				"base_case",
				"Base Case: Simpan "+labelKombinasi,
				"Semua "+strconv.Itoa(ukuranPilihan)+" slot sudah terisi! Kombinasi "+labelKombinasi+" disimpan, lalu prosedur selesai otomatis dan kembali ke pemanggil sebelumnya.",
				salinDaftarInt(indeksTerpilih, ukuranPilihan),
				-1,
				3,
			)
		} else {
			catatLangkah(
				status,
				"update",
				"Cek posisi == k (Belum) → else",
				"Karena posisi ("+strconv.Itoa(posisi)+") belum sama dengan k ("+strconv.Itoa(ukuranPilihan)+"), kita masuk ke blok else.",
				salinDaftarInt(indeksTerpilih, posisi),
				-1,
				4,
			)

			batasIndeks = jumlahElemen - (ukuranPilihan - posisi)
			catatLangkah(
				status,
				"update",
				"Hitung Batas = "+strconv.Itoa(batasIndeks),
				"batas = n - (k - posisi) = "+strconv.Itoa(jumlahElemen)+" - ("+strconv.Itoa(ukuranPilihan)+" - "+strconv.Itoa(posisi)+") = "+strconv.Itoa(batasIndeks)+".",
				salinDaftarInt(indeksTerpilih, posisi),
				-1,
				5,
			)

			for i = indeksMulai; i <= batasIndeks && !status.DataTerpotong; i++ {
				catatLangkah(
					status,
					"update",
					"Loop Kandidat i = "+strconv.Itoa(i),
					"Mencoba kandidat indeks i = "+strconv.Itoa(i)+" ("+status.DaftarElemen[i]+") dari rentang "+strconv.Itoa(indeksMulai)+" sampai "+strconv.Itoa(batasIndeks)+".",
					salinDaftarInt(indeksTerpilih, posisi),
					i,
					6,
				)

				indeksTerpilih[posisi] = i
				labelFrame = "posisi=" + strconv.Itoa(posisi) + ", pilih=" + status.DaftarElemen[i] + " (idx " + strconv.Itoa(i) + ")"
				status.StackAktif = append(status.StackAktif, labelFrame)

				catatLangkah(
					status,
					"call",
					"Isi posisi "+strconv.Itoa(posisi)+" = "+status.DaftarElemen[i],
					"Menyimpan "+status.DaftarElemen[i]+" (idx "+strconv.Itoa(i)+") ke terpilih["+strconv.Itoa(posisi)+"].",
					salinDaftarInt(indeksTerpilih, posisi+1),
					i,
					7,
				)

				catatLangkah(
					status,
					"call",
					"Panggil kombinasi("+strconv.Itoa(i+1)+", "+strconv.Itoa(posisi+1)+")",
					"Memanggil ulang prosedur dengan start = "+strconv.Itoa(i+1)+" dan posisi = "+strconv.Itoa(posisi+1)+".",
					salinDaftarInt(indeksTerpilih, posisi+1),
					i,
					8,
				)

				jalankanHelperRekursif(status, jumlahElemen, ukuranPilihan, i+1, posisi+1, indeksTerpilih)

				status.StackAktif = status.StackAktif[:len(status.StackAktif)-1]
				if !status.DataTerpotong {
					catatLangkah(
						status,
						"backtrack",
						"Kembali dari "+status.DaftarElemen[i],
						"Blok cabang "+status.DaftarElemen[i]+" selesai, kembali ke posisi "+strconv.Itoa(posisi)+" untuk lanjut ke kandidat berikutnya.",
						salinDaftarInt(indeksTerpilih, posisi),
						i,
						9,
					)
				}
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
		} else if bodyPermintaan.JumlahElemen < 1 || bodyPermintaan.JumlahElemen > BatasMaxElemenTrace {
			penulis.WriteHeader(http.StatusBadRequest)
			json.NewEncoder(penulis).Encode(map[string]string{
				"error": "Untuk visualisasi, nilai n harus di antara 1 sampai 8.",
			})
		} else if bodyPermintaan.UkuranPilihan < 0 || bodyPermintaan.UkuranPilihan > bodyPermintaan.JumlahElemen {
			penulis.WriteHeader(http.StatusBadRequest)
			json.NewEncoder(penulis).Encode(map[string]string{
				"error": "Nilai k tidak valid. Pastikan 0 <= k <= n.",
			})
		} else {
			metodeBersih = bodyPermintaan.Metode
			if metodeBersih != "iteratif" && metodeBersih != "rekursif" {
				metodeBersih = "iteratif"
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
				jalankanTraceIteratif(&status, bodyPermintaan.JumlahElemen, bodyPermintaan.UkuranPilihan)
			} else {
				catatLangkah(
					&status,
					"init",
					"Masuk kombinasi(0, 0)",
					"Memulai panggilan pertama prosedur rekursif dari start = 0 dan posisi = 0.",
					make(DaftarInt, 0),
					-1,
					1,
				)
				indeksTerpilih = make(DaftarInt, bodyPermintaan.UkuranPilihan)
				jalankanHelperRekursif(&status, bodyPermintaan.JumlahElemen, bodyPermintaan.UkuranPilihan, 0, 0, indeksTerpilih)
				catatLangkah(
					&status,
					"stop",
					"Yeay, Semua Cabang Selesai!",
					"Call stack sudah kosong kembali dan seluruh kombinasi telah lengkap ditemukan.",
					make(DaftarInt, 0),
					-1,
					12,
				)
			}

			respons = ResponsTrace{
				Metode:         metodeBersih,
				JumlahElemen:   bodyPermintaan.JumlahElemen,
				UkuranPilihan:  bodyPermintaan.UkuranPilihan,
				TotalKombinasi: hitungTotalKombinasiMatematis(bodyPermintaan.JumlahElemen, bodyPermintaan.UkuranPilihan),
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
