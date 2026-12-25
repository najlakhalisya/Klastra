package algorithm

import "fmt"

// ==========================================================
// KAMUS GLOBAL (Konstanta & Tipe Bentukan)
// ==========================================================

const NMAX int = 20

type TabMahasiswa [NMAX]string
type TabInt [NMAX]int

// CombinationIterative mencetak seluruh kombinasi k anggota
// dari n mahasiswa secara iteratif, lalu mengembalikan totalnya.
func CombinationIterative(data TabMahasiswa, n int, k int) int {
	var idx TabInt
	var i, j, jumlah int
	var selesai bool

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

	// 1. Inisialisasi indeks awal: [0, 1, ..., k-1]
	for i = 0; i < k; i++ {
		idx[i] = i
	}

	// 2. Perulangan utama menggunakan flag selesai (tanpa break)
	selesai = false
	for !selesai {
		jumlah++

		// Cetak satu kombinasi sesuai indeks aktif
		fmt.Print("[")
		for i = 0; i < k; i++ {
			fmt.Print(data[idx[i]])
			if i < k-1 {
				fmt.Print(", ")
			}
		}
		fmt.Println("]")

		// Cari indeks paling kanan yang masih bisa dinaikkan
		i = k - 1
		for i >= 0 && idx[i] == i+n-k {
			i--
		}

		// Jika semua indeks sudah maksimal, ubah flag selesai
		if i < 0 {
			selesai = true
		} else {
			// Naikkan idx[i], lalu rapikan indeks di sebelah kanannya
			idx[i]++
			for j = i + 1; j < k; j++ {
				idx[j] = idx[j-1] + 1
			}
		}
	}

	return jumlah
}
