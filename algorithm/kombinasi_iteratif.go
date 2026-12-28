package algorithm

import "fmt"

// NMAX adalah batas n untuk seluruh program (inti, simulasi, benchmark).
const NMAX int = 25

type TabMahasiswa [NMAX]string
type TabInt [NMAX]int

// Kunjungi dipanggil sekali untuk setiap kombinasi; idx[0..k-1] berisi indeks anggota.
type Kunjungi func(idx *TabInt, k int)

func inputValid(n int, k int) bool {
	return n >= 0 && n <= NMAX && k >= 0 && k <= n
}

// EnumerasiIteratif adalah satu-satunya implementasi iteratif. Dipakai oleh
// simulasi, benchmark, dan pencetakan.
func EnumerasiIteratif(n int, k int, kunjungi Kunjungi) int64 {
	var idx TabInt
	var i, j int
	var jumlah int64
	var selesai bool

	if !inputValid(n, k) {
		return 0
	}
	for i = 0; i < k; i++ {
		idx[i] = i
	}
	for !selesai {
		jumlah++
		kunjungi(&idx, k)

		// Cari indeks paling kanan yang masih bisa dinaikkan
		i = k - 1
		for i >= 0 && idx[i] == i+n-k {
			i--
		}
		if i < 0 {
			selesai = true // juga menangani k = 0
		} else {
			idx[i]++
			for j = i + 1; j < k; j++ {
				idx[j] = idx[j-1] + 1
			}
		}
	}
	return jumlah
}

func cetak(data *TabMahasiswa) Kunjungi {
	return func(idx *TabInt, k int) {
		var i int
		fmt.Print("[")
		for i = 0; i < k; i++ {
			if i > 0 {
				fmt.Print(", ")
			}
			fmt.Print(data[idx[i]])
		}
		fmt.Println("]")
	}
}

// CombinationIterative mencetak seluruh kombinasi lalu mengembalikan totalnya.
func CombinationIterative(data TabMahasiswa, n int, k int) int {
	if !inputValid(n, k) {
		fmt.Println("Input tidak valid: pastikan 0 <= k <= n <= 25")
		return 0
	}
	return int(EnumerasiIteratif(n, k, cetak(&data)))
}
