package algorithm

import "fmt"

// kombinasiRekursifHelper adalah prosedur rekursif yang memilih
// satu anggota untuk setiap 'posisi' (0 sampai k-1) mulai dari indeks 'start'.
// Menggunakan if / else sederhana tanpa return kosong.
func kombinasiRekursifHelper(data TabMahasiswa, n int, k int, start int, posisi int, terpilih *TabMahasiswa, jumlah *int) {
	var i, batas int

	if posisi == k {
		// Base case: semua k posisi anggota sudah terisi
		*jumlah = *jumlah + 1
		fmt.Print("[")
		for i = 0; i < k; i++ {
			fmt.Print((*terpilih)[i])
			if i < k-1 {
				fmt.Print(", ")
			}
		}
		fmt.Println("]")
	} else {
		// Batas akhir indeks agar sisa mahasiswa masih cukup untuk mengisi sisa posisi
		batas = n - (k - posisi)

		// Recursive case: pilih kandidat untuk posisi saat ini lalu lanjut ke posisi berikutnya
		for i = start; i <= batas; i++ {
			(*terpilih)[posisi] = data[i]
			kombinasiRekursifHelper(data, n, k, i+1, posisi+1, terpilih, jumlah)
		}
	}
}

// CombinationRecursive mencetak seluruh kombinasi k anggota
// dari n mahasiswa secara rekursif, lalu mengembalikan totalnya.
func CombinationRecursive(data TabMahasiswa, n int, k int) int {
	var terpilih TabMahasiswa
	var jumlah int

	jumlah = 0

	// Validasi input dasar
	if n < 0 || n > NMAX || k < 0 || k > n {
		fmt.Println("Input tidak valid: pastikan 0 <= k <= n <= 20")
		return 0
	}

	// Kasus batas: memilih 0 anggota -> 1 kombinasi kosong
	if k == 0 {
		fmt.Println("[]")
		return 1
	}

	// Mulai rekursi dari indeks awal 0 dan posisi pengisian 0
	kombinasiRekursifHelper(data, n, k, 0, 0, &terpilih, &jumlah)
	return jumlah
}
