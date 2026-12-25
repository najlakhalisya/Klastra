package algorithm

import "testing"

// ==========================================================
// KAMUS GLOBAL (Tipe Bentukan untuk Pengujian)
// ==========================================================

type ListCombo []string

// faktorial menghitung n! secara manual untuk acuan rumus C(n,k).
func faktorial(n int) int {
	var hasil, i int

	hasil = 1
	for i = 2; i <= n; i++ {
		hasil = hasil * i
	}
	return hasil
}

// rumusKombinasi menghitung C(n,k) = n! / (k! * (n-k)!).
func rumusKombinasi(n int, k int) int {
	if n < 0 || n > NMAX || k < 0 || k > n {
		return 0
	}
	return faktorial(n) / (faktorial(k) * faktorial(n-k))
}

// bentukKunci menyusun satu kombinasi menjadi string terurut seperti "A,B"
// supaya urutan berbeda (mis. "B,A") tetap terdeteksi sebagai duplikat.
func bentukKunci(arr TabMahasiswa, k int) string {
	var i, j int
	var temp string
	var kunci string
	var salin TabMahasiswa

	for i = 0; i < k; i++ {
		salin[i] = arr[i]
	}

	// Urutkan manual (bubble sort sederhana) agar [B,A] sama dengan [A,B]
	for i = 0; i < k-1; i++ {
		for j = i + 1; j < k; j++ {
			if salin[i] > salin[j] {
				temp = salin[i]
				salin[i] = salin[j]
				salin[j] = temp
			}
		}
	}

	kunci = ""
	for i = 0; i < k; i++ {
		if i > 0 {
			kunci = kunci + ","
		}
		kunci = kunci + salin[i]
	}
	return kunci
}

// kumpulIteratif menjalankan logika CombinationIterative untuk validasi isi & duplikat.
func kumpulIteratif(data TabMahasiswa, n int, k int) ListCombo {
	var idx TabInt
	var terpilih TabMahasiswa
	var daftar ListCombo
	var i, j int

	daftar = ListCombo{}
	if n < 0 || n > NMAX || k < 0 || k > n {
		return daftar
	}
	if k == 0 {
		daftar = append(daftar, "")
		return daftar
	}

	for i = 0; i < k; i++ {
		idx[i] = i
	}

	for {
		for i = 0; i < k; i++ {
			terpilih[i] = data[idx[i]]
		}
		daftar = append(daftar, bentukKunci(terpilih, k))

		i = k - 1
		for i >= 0 && idx[i] == i+n-k {
			i--
		}
		if i < 0 {
			break
		}

		idx[i]++
		for j = i + 1; j < k; j++ {
			idx[j] = idx[j-1] + 1
		}
	}
	return daftar
}

func kumpulRekursifHelper(data TabMahasiswa, n int, k int, start int, posisi int, terpilih *TabMahasiswa, daftar *ListCombo) {
	var i, batas int

	if posisi == k {
		*daftar = append(*daftar, bentukKunci(*terpilih, k))
		return
	}

	batas = n - (k - posisi)
	for i = start; i <= batas; i++ {
		(*terpilih)[posisi] = data[i]
		kumpulRekursifHelper(data, n, k, i+1, posisi+1, terpilih, daftar)
	}
}

// kumpulRekursif menjalankan logika CombinationRecursive untuk validasi isi & duplikat.
func kumpulRekursif(data TabMahasiswa, n int, k int) ListCombo {
	var terpilih TabMahasiswa
	var daftar ListCombo

	daftar = ListCombo{}
	if n < 0 || n > NMAX || k < 0 || k > n {
		return daftar
	}
	if k == 0 {
		daftar = append(daftar, "")
		return daftar
	}

	kumpulRekursifHelper(data, n, k, 0, 0, &terpilih, &daftar)
	return daftar
}

// adaDuplikat memeriksa apakah ada 2 elemen sama di dalam ListCombo.
func adaDuplikat(daftar ListCombo) bool {
	var i, j int

	for i = 0; i < len(daftar); i++ {
		for j = i + 1; j < len(daftar); j++ {
			if daftar[i] == daftar[j] {
				return true
			}
		}
	}
	return false
}

// isiSama memeriksa apakah dua ListCombo berisi seluruh kombinasi yang persis sama.
func isiSama(a ListCombo, b ListCombo) bool {
	var i, j int
	var ketemu bool

	if len(a) != len(b) {
		return false
	}
	for i = 0; i < len(a); i++ {
		ketemu = false
		for j = 0; j < len(b); j++ {
			if a[i] == b[j] {
				ketemu = true
				break
			}
		}
		if !ketemu {
			return false
		}
	}
	return true
}

// ==========================================================
// UNIT TEST UTAMA: 11 KASUS + RUMUS + ANTI-DUPLIKAT
// ==========================================================

func TestValidasiKombinasiLengkap(t *testing.T) {
	var data TabMahasiswa
	var nList TabInt
	var kList TabInt
	var totalKasus, i int
	var n, k, target int
	var cntIter, cntRek int
	var hasilIter, hasilRek ListCombo

	data[0] = "A"
	data[1] = "B"
	data[2] = "C"
	data[3] = "D"
	data[4] = "E"

	// Daftar kasus uji wajib + kasus batas
	totalKasus = 11
	nList[0] = 3
	kList[0] = 2 // C(3,2) = 3
	nList[1] = 4
	kList[1] = 2 // C(4,2) = 6
	nList[2] = 5
	kList[2] = 3 // C(5,3) = 10
	nList[3] = 4
	kList[3] = 4 // C(4,4) = 1
	nList[4] = 3
	kList[4] = 1 // C(3,1) = 3
	nList[5] = 3
	kList[5] = 0 // C(3,0) = 1
	nList[6] = 0
	kList[6] = 0 // C(0,0) = 1
	nList[7] = 3
	kList[7] = 5 // Tidak valid (k > n) -> 0
	nList[8] = 4
	kList[8] = -1 // Tidak valid (k negatif) -> 0
	nList[9] = -1
	kList[9] = 0 // Tidak valid (n negatif) -> 0
	nList[10] = 21
	kList[10] = 2 // Tidak valid (n > NMAX) -> 0

	for i = 0; i < totalKasus; i++ {
		n = nList[i]
		k = kList[i]
		target = rumusKombinasi(n, k)

		// 1. Cek jumlah dari fungsi inti
		cntIter = CombinationIterative(data, n, k)
		cntRek = CombinationRecursive(data, n, k)
		if cntIter != target || cntRek != target {
			t.Errorf("C(%d,%d) jumlah tidak sesuai rumus: iter=%d, rek=%d, rumus=%d", n, k, cntIter, cntRek, target)
		}

		// 2. Cek duplikasi & kesamaan isi kombinasi
		hasilIter = kumpulIteratif(data, n, k)
		hasilRek = kumpulRekursif(data, n, k)

		if adaDuplikat(hasilIter) {
			t.Errorf("C(%d,%d) Iteratif memiliki kombinasi duplikat!", n, k)
		}
		if adaDuplikat(hasilRek) {
			t.Errorf("C(%d,%d) Rekursif memiliki kombinasi duplikat!", n, k)
		}
		if !isiSama(hasilIter, hasilRek) {
			t.Errorf("C(%d,%d) isi hasil Iteratif berbeda dengan Rekursif!", n, k)
		}
	}
}
