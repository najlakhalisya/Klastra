package algorithm

func KombinasiRekursif(n int, posisi int, dipilih int, idx *TabInt, kunjungi Kunjungi) int64 {
	var jumlah, komb1, komb2 int64

	jumlah = 0

	if n >= 0 && n <= NMAX {
		if posisi == n {
			//basis: semua elemen sudah dicek, kunjungi subset yang terbentuk
			jumlah = 1
			kunjungi(idx, dipilih)
		} else {
			//cabang 1 (include): elemen ke-posisi dimasukkan
			idx[dipilih] = posisi
			komb1 = KombinasiRekursif(n, posisi+1, dipilih+1, idx, kunjungi)

			//cabang 2 (exclude): elemen ke-posisi dilewati
			komb2 = KombinasiRekursif(n, posisi+1, dipilih, idx, kunjungi)

			jumlah = komb1 + komb2
		}
	}

	return jumlah
}
