package algorithm

const NMAX int = 25

type TabInt [NMAX]int
type Kunjungi func(idx *TabInt, dipilih int)

func KombinasiIteratif(n int, kunjungi Kunjungi) int64 {
	var pilih, idx TabInt
	var jumlah int64
	var i, j, dipilih, pos int
	var selesai bool

	jumlah = 0
	dipilih = 0
	selesai = false

	if n >= 0 && n <= NMAX {
		//awal: semua elemen belum dipilih (0 semua = subset kosong)
		for i = 0; i < n; i++ {
			pilih[i] = 0
		}

		//telusuri seluruh 2^n subset menggunakan penghitung biner
		for !selesai {
			//kunjungi subset saat ini (termasuk subset kosong dan penuh)
			pos = 0
			for j = 0; j < n; j++ {
				if pilih[j] == 1 {
					idx[pos] = j
					pos = pos + 1
				}
			}
			jumlah = jumlah + 1
			kunjungi(&idx, dipilih)

			//tambah 1 dalam biner: ubah 1 jadi 0 sampai ketemu 0
			i = 0
			for i < n && pilih[i] == 1 {
				pilih[i] = 0
				dipilih = dipilih - 1
				i = i + 1
			}
			if i < n {
				pilih[i] = 1
				dipilih = dipilih + 1
			} else {
				selesai = true
			}
		}
	}

	return jumlah
}
