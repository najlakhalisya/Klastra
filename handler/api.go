package handler

import (
	"encoding/json"
	"math"
	"net/http"
	"strconv"
	"strings"
	"sync"
	"time"
	"tugas-besar-aka/algorithm"
	"tugas-besar-aka/benchmark"
	"tugas-besar-aka/dataset"
)

// ==========================================================
// KAMUS GLOBAL (Konstanta & Tipe Bentukan)
// ==========================================================

const MAX_SIM_N int = 12
const MAX_HASIL_TAMPIL int = 500
const MAX_BENCH_ULANG int = 5000000

var benchMutex sync.Mutex

// MAX_KERJA membatasi total operasi (n * 2^n * ulang * percobaan) per algoritma
// dalam satu request agar server tidak macet.
const MAX_KERJA float64 = 2e9

func bebanKerja(nAwal int, nAkhir int, ulang int, percobaan int) float64 {
	var n int
	var ulangEfektif int
	var total float64
	var subset float64

	ulangEfektif = ulang
	if ulangEfektif <= 0 {
		ulangEfektif = 1
	}

	total = 0
	for n = nAwal; n <= nAkhir; n++ {
		subset = math.Pow(2, float64(n))
		total = total + float64(n)*subset*float64(ulangEfektif)*float64(percobaan)
	}
	return total
}

const pesanBeban string = "Beban kerja melewati batas aman MAX_KERJA (2e9 operasi). Kecilkan nilai n, jumlah percobaan, atau ulang internal."

type TabIntAPI [MAX_SIM_N]int
type TabStringAPI [MAX_SIM_N]string
type ListStringAPI []string
type MatriksStringAPI []ListStringAPI

type SimulateRequest struct {
	Approach string        `json:"approach"` // "iteratif" atau "rekursif"
	Items    ListStringAPI `json:"items"`
	K        int           `json:"k"` // dipertahankan untuk kompatibilitas JSON frontend
}

type SimulateResponse struct {
	Approach   string           `json:"approach"`
	N          int              `json:"n"`
	K          int              `json:"k"`
	Count      int64            `json:"count"`
	Shown      int              `json:"shown"`
	DurationNs int64            `json:"duration_ns"`
	DurationUs float64          `json:"duration_us"`
	Truncated  bool             `json:"truncated"`
	Results    MatriksStringAPI `json:"results"`
	Error      string           `json:"error,omitempty"`
}

type BenchmarkRequest struct {
	Mode            string `json:"mode"`             // "percobaan" atau "rentang"
	N               int    `json:"n"`                // untuk mode percobaan
	NAwal           int    `json:"n_awal"`           // untuk mode rentang
	NAkhir          int    `json:"n_akhir"`          // untuk mode rentang
	K               int    `json:"k"`                // dipertahankan untuk kompatibilitas JSON frontend
	JumlahPercobaan int    `json:"jumlah_percobaan"` // default 7 (1..20)
	UlangInternal   int    `json:"ulang_internal"`   // 0 = otomatis kalibrasi
	Ulang           int    `json:"ulang"`            // alias lama untuk mode rentang
}

type BenchmarkResponse struct {
	Mode    string                          `json:"mode,omitempty"`
	Detail  *benchmark.HasilDetailBenchmark `json:"detail,omitempty"`
	Results benchmark.ListHasilBenchmark    `json:"results,omitempty"`
	Error   string                          `json:"error,omitempty"`
}

// ==========================================================
// HELPER JSON SEDERHANA
// ==========================================================

func kirimJSON(w http.ResponseWriter, status int, payload interface{}) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(status)
	_ = json.NewEncoder(w).Encode(payload)
}

// ==========================================================
// HANDLER DATASET: GET /api/dataset?mode=...&jumlah=...
// ==========================================================

func HandleDataset(w http.ResponseWriter, r *http.Request) {
	var mode string
	var jumlahStr string
	var jumlah int
	var err error
	var info dataset.InfoDataset

	if r.Method != http.MethodGet {
		kirimJSON(w, http.StatusMethodNotAllowed, SimulateResponse{Error: "Gunakan method GET"})
		return
	}

	mode = strings.ToLower(strings.TrimSpace(r.URL.Query().Get("mode")))
	if mode == "" {
		mode = "berurutan"
	}
	if mode != "berurutan" && mode != "acak" {
		kirimJSON(w, http.StatusBadRequest, SimulateResponse{Error: "Parameter mode harus 'berurutan' atau 'acak'"})
		return
	}

	jumlah = 10
	jumlahStr = strings.TrimSpace(r.URL.Query().Get("jumlah"))
	if jumlahStr != "" {
		jumlah, err = strconv.Atoi(jumlahStr)
		if err != nil || jumlah < 1 {
			kirimJSON(w, http.StatusBadRequest, SimulateResponse{Error: "Parameter jumlah harus bilangan bulat >= 1"})
			return
		}
	}

	info = dataset.MuatDatasetDenganMode(mode, jumlah)
	kirimJSON(w, http.StatusOK, info)
}

// ==========================================================
// KOMBINASI UNTUK SIMULASI WEB (Menyalin idx[0:dipilih] ke slice baru)
// ==========================================================

func simulasi(approach string, items TabStringAPI, n int) (MatriksStringAPI, int64, bool) {
	var hasil MatriksStringAPI = MatriksStringAPI{}
	var idxRek algorithm.TabInt
	var count int64
	var truncated bool
	var cb algorithm.Kunjungi

	cb = func(idx *algorithm.TabInt, dipilih int) {
		var i int
		var kelompok ListStringAPI
		if len(hasil) >= MAX_HASIL_TAMPIL {
			truncated = true
			return
		}
		kelompok = make(ListStringAPI, dipilih)
		for i = 0; i < dipilih; i++ {
			kelompok[i] = items[idx[i]]
		}
		hasil = append(hasil, kelompok)
	}

	if approach == "rekursif" {
		count = algorithm.KombinasiRekursif(n, 0, 0, &idxRek, cb)
	} else {
		count = algorithm.KombinasiIteratif(n, cb)
	}
	return hasil, count, truncated
}

func HandleSimulate(w http.ResponseWriter, r *http.Request) {
	var req SimulateRequest
	var resp SimulateResponse
	var items TabStringAPI
	var approach string
	var n, i int
	var start time.Time
	var durasiNs int64
	var err error

	if r.Method != http.MethodPost {
		kirimJSON(w, http.StatusMethodNotAllowed, SimulateResponse{Error: "Gunakan method POST"})
		return
	}

	err = json.NewDecoder(r.Body).Decode(&req)
	if err != nil {
		kirimJSON(w, http.StatusBadRequest, SimulateResponse{Error: "Format JSON tidak valid"})
		return
	}

	approach = strings.ToLower(strings.TrimSpace(req.Approach))
	if approach == "" {
		approach = "iteratif"
	}
	if approach != "iteratif" && approach != "rekursif" {
		kirimJSON(w, http.StatusBadRequest, SimulateResponse{Error: "Approach harus 'iteratif' atau 'rekursif'"})
		return
	}

	n = len(req.Items)
	if n < 0 || n > MAX_SIM_N {
		kirimJSON(w, http.StatusBadRequest, SimulateResponse{Error: "Jumlah mahasiswa simulasi harus antara 0 sampai 12"})
		return
	}

	for i = 0; i < n; i++ {
		items[i] = req.Items[i]
	}

	resp.Approach = approach
	resp.N = n
	resp.K = req.K

	start = time.Now()
	resp.Results, resp.Count, resp.Truncated = simulasi(approach, items, n)
	durasiNs = time.Since(start).Nanoseconds()
	resp.DurationNs = durasiNs
	resp.DurationUs = float64(durasiNs) / 1000.0
	resp.Shown = len(resp.Results)

	kirimJSON(w, http.StatusOK, resp)
}

// ==========================================================
// HANDLER BENCHMARK: POST /api/benchmark
// ==========================================================

func HandleBenchmark(w http.ResponseWriter, r *http.Request) {
	var req BenchmarkRequest
	var resp BenchmarkResponse
	var detail benchmark.HasilDetailBenchmark
	var mode string
	var ulang int
	var err error

	if r.Method != http.MethodPost {
		kirimJSON(w, http.StatusMethodNotAllowed, BenchmarkResponse{Error: "Gunakan method POST"})
		return
	}

	if !benchMutex.TryLock() {
		kirimJSON(w, http.StatusTooManyRequests, BenchmarkResponse{Error: "Benchmark lain sedang berjalan. Tunggu sampai selesai agar hasil pengukuran tetap akurat."})
		return
	}
	defer benchMutex.Unlock()

	err = json.NewDecoder(r.Body).Decode(&req)
	if err != nil {
		kirimJSON(w, http.StatusBadRequest, BenchmarkResponse{Error: "Format JSON tidak valid"})
		return
	}

	mode = strings.ToLower(strings.TrimSpace(req.Mode))
	if mode == "" {
		if req.JumlahPercobaan > 0 || req.N > 0 {
			mode = "percobaan"
		} else {
			mode = "rentang"
		}
	}

	if mode == "percobaan" {
		if req.N < 0 || req.N > benchmark.MAX_N {
			kirimJSON(w, http.StatusBadRequest, BenchmarkResponse{Error: "Nilai n harus antara 0 sampai 22"})
			return
		}
		if req.JumlahPercobaan == 0 {
			req.JumlahPercobaan = 7
		}
		if req.JumlahPercobaan < 1 || req.JumlahPercobaan > benchmark.MAX_PERCOBAAN {
			kirimJSON(w, http.StatusBadRequest, BenchmarkResponse{Error: "Jumlah percobaan harus antara 1 sampai 20"})
			return
		}
		if req.UlangInternal < 0 || req.UlangInternal > MAX_BENCH_ULANG {
			kirimJSON(w, http.StatusBadRequest, BenchmarkResponse{Error: "Pengulangan internal harus 0 (otomatis) atau antara 1 sampai 5000000"})
			return
		}

		if bebanKerja(req.N, req.N, req.UlangInternal, req.JumlahPercobaan) > MAX_KERJA {
			kirimJSON(w, http.StatusBadRequest, BenchmarkResponse{Error: pesanBeban})
			return
		}

		detail = benchmark.JalankanPercobaan(req.N, req.K, req.JumlahPercobaan, req.UlangInternal)
		resp.Mode = "percobaan"
		resp.Detail = &detail
		kirimJSON(w, http.StatusOK, resp)
		return
	}

	// Mode rentang (backward compatible)
	if req.NAwal < 0 || req.NAwal > benchmark.MAX_N {
		kirimJSON(w, http.StatusBadRequest, BenchmarkResponse{Error: "Nilai n awal harus antara 0 sampai 22"})
		return
	}
	if req.NAkhir < req.NAwal || req.NAkhir > benchmark.MAX_N {
		kirimJSON(w, http.StatusBadRequest, BenchmarkResponse{Error: "Pastikan n awal <= n akhir <= 22"})
		return
	}

	ulang = req.Ulang
	if ulang == 0 {
		ulang = req.UlangInternal
	}
	if ulang < 0 || ulang > MAX_BENCH_ULANG {
		kirimJSON(w, http.StatusBadRequest, BenchmarkResponse{Error: "Jumlah pengulangan (ulang) harus 0 (otomatis) atau antara 1 sampai 5000000"})
		return
	}

	if bebanKerja(req.NAwal, req.NAkhir, ulang, benchmark.PERCOBAAN_RENTANG) > MAX_KERJA {
		kirimJSON(w, http.StatusBadRequest, BenchmarkResponse{Error: pesanBeban})
		return
	}

	resp.Mode = "rentang"
	resp.Results = benchmark.JalankanRentang(req.NAwal, req.NAkhir, req.K, ulang)
	kirimJSON(w, http.StatusOK, resp)
}
