package algorithm

import (
	"fmt"
	"strconv"
	"strings"
	"testing"
)

func kunciSubset(idx *TabInt, dipilih int) string {
	var bagian []string
	var i int

	bagian = make([]string, dipilih)
	for i = 0; i < dipilih; i++ {
		bagian[i] = strconv.Itoa(idx[i])
	}
	return "[" + strings.Join(bagian, ",") + "]"
}

func periksaDanKumpulkan(t *testing.T, label string, n int, jalankan func(Kunjungi) int64) (map[string]bool, int64) {
	var hasil map[string]bool
	var jumlah, dipanggil int64

	t.Helper()
	hasil = make(map[string]bool)
	dipanggil = 0

	jumlah = jalankan(func(idx *TabInt, dipilih int) {
		var i int
		var kunci string

		dipanggil = dipanggil + 1
		if dipilih < 0 || dipilih > n {
			t.Errorf("%s (n=%d): nilai dipilih tidak valid = %d", label, n, dipilih)
		}
		for i = 0; i < dipilih; i++ {
			if idx[i] < 0 || idx[i] >= n {
				t.Errorf("%s (n=%d): indeks di luar rentang = %d", label, n, idx[i])
			}
			if i > 0 && idx[i] <= idx[i-1] {
				t.Errorf("%s (n=%d): urutan indeks tidak menaik ketat pada dipilih=%d", label, n, dipilih)
			}
		}
		kunci = kunciSubset(idx, dipilih)
		if hasil[kunci] {
			t.Errorf("%s (n=%d): subset duplikat ditemukan: %s", label, n, kunci)
		}
		hasil[kunci] = true
	})

	if jumlah != dipanggil {
		t.Errorf("%s (n=%d): return jumlah=%d tidak sama dengan jumlah callback=%d", label, n, jumlah, dipanggil)
	}

	return hasil, jumlah
}

func TestKasusWajibDanKesamaanHimpunan(t *testing.T) {
	var daftarN []int
	var n int
	var harap int64

	daftarN = []int{0, 1, 2, 3, 4, 5, 8, 10}

	for _, n = range daftarN {
		harap = int64(1) << uint(n)
		t.Run(fmt.Sprintf("n%d", n), func(t *testing.T) {
			var idxRek TabInt
			var setIter, setRek map[string]bool
			var jmlIter, jmlRek int64
			var k string

			setIter, jmlIter = periksaDanKumpulkan(t, "Iteratif", n, func(cb Kunjungi) int64 {
				return KombinasiIteratif(n, cb)
			})
			setRek, jmlRek = periksaDanKumpulkan(t, "Rekursif", n, func(cb Kunjungi) int64 {
				return KombinasiRekursif(n, 0, 0, &idxRek, cb)
			})

			if jmlIter != harap || jmlRek != harap {
				t.Fatalf("n=%d: jumlah salah (iter=%d, rek=%d, harap=%d)", n, jmlIter, jmlRek, harap)
			}
			if int64(len(setIter)) != harap || int64(len(setRek)) != harap {
				t.Fatalf("n=%d: jumlah subset unik salah (iter=%d, rek=%d, harap=%d)", n, len(setIter), len(setRek), harap)
			}
			for k = range setIter {
				if !setRek[k] {
					t.Fatalf("n=%d: subset %s ada di iteratif tetapi hilang di rekursif", n, k)
				}
			}
			if !setIter["[]"] || !setRek["[]"] {
				t.Fatalf("n=%d: subset kosong [] tidak ditemukan", n)
			}
		})
	}
}

func TestInputTidakValid(t *testing.T) {
	var idxRek TabInt
	var jmlIter, jmlRek int64

	jmlIter = KombinasiIteratif(-1, func(idx *TabInt, dipilih int) {})
	jmlRek = KombinasiRekursif(-1, 0, 0, &idxRek, func(idx *TabInt, dipilih int) {})
	if jmlIter != 0 || jmlRek != 0 {
		t.Fatalf("n=-1 harus mengembalikan 0, didapat iter=%d rek=%d", jmlIter, jmlRek)
	}

	jmlIter = KombinasiIteratif(NMAX+1, func(idx *TabInt, dipilih int) {})
	jmlRek = KombinasiRekursif(NMAX+1, 0, 0, &idxRek, func(idx *TabInt, dipilih int) {})
	if jmlIter != 0 || jmlRek != 0 {
		t.Fatalf("n=NMAX+1 harus mengembalikan 0, didapat iter=%d rek=%d", jmlIter, jmlRek)
	}
}

func TestNMaxTidakOutOfBounds(t *testing.T) {
	var idxRek TabInt
	var jmlIter, jmlRek, cbIter, cbRek, harap int64

	harap = int64(1) << uint(NMAX)
	cbIter = 0
	cbRek = 0

	jmlIter = KombinasiIteratif(NMAX, func(idx *TabInt, dipilih int) {
		cbIter = cbIter + 1
	})
	jmlRek = KombinasiRekursif(NMAX, 0, 0, &idxRek, func(idx *TabInt, dipilih int) {
		cbRek = cbRek + 1
	})

	if jmlIter != harap || cbIter != harap {
		t.Fatalf("Iteratif n=%d: jml=%d cb=%d harap=%d", NMAX, jmlIter, cbIter, harap)
	}
	if jmlRek != harap || cbRek != harap {
		t.Fatalf("Rekursif n=%d: jml=%d cb=%d harap=%d", NMAX, jmlRek, cbRek, harap)
	}
}
