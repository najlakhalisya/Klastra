package algorithm

import "fmt"

func rekursifHelper(n int, k int, start int, posisi int, idx *TabInt, jumlah *int64, kunjungi Kunjungi) {
	var i int

	if posisi == k {
		// Base case: seluruh k posisi sudah terisi
		*jumlah = *jumlah + 1
		kunjungi(idx, k)
	} else {
		// Recursive case: batas atas memastikan sisa anggota masih cukup
		for i = start; i <= n-(k-posisi); i++ {
			idx[posisi] = i
			rekursifHelper(n, k, i+1, posisi+1, idx, jumlah, kunjungi)
		}
	}
}

// EnumerasiRekursif adalah satu-satunya implementasi rekursif (backtracking).
func EnumerasiRekursif(n int, k int, kunjungi Kunjungi) int64 {
	var idx TabInt
	var jumlah int64

	if !inputValid(n, k) {
		return 0
	}
	rekursifHelper(n, k, 0, 0, &idx, &jumlah, kunjungi)
	return jumlah
}

// CombinationRecursive mencetak seluruh kombinasi lalu mengembalikan totalnya.
func CombinationRecursive(data TabMahasiswa, n int, k int) int {
	if !inputValid(n, k) {
		fmt.Println("Input tidak valid: pastikan 0 <= k <= n <= 25")
		return 0
	}
	return int(EnumerasiRekursif(n, k, cetak(&data)))
}
