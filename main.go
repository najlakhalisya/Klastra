package main

import (
	"fmt"
	"net/http"
	"tugas-besar-aka/handler"
)

func handleHome(w http.ResponseWriter, r *http.Request) {
	if r.URL.Path != "/" {
		http.NotFound(w, r)
		return
	}
	http.ServeFile(w, r, "templates/index.html")
}

func main() {
	var fs http.Handler
	var err error

	// Menyajikan file CSS, JS, dan CSV di folder static/
	fs = http.FileServer(http.Dir("static"))
	http.Handle("/static/", http.StripPrefix("/static/", fs))

	// Halaman utama website
	http.HandleFunc("/", handleHome)

	// Endpoint API JSON (harus didaftarkan SEBELUM ListenAndServe!)
	http.HandleFunc("/api/dataset", handler.HandleDataset)
	http.HandleFunc("/api/simulate", handler.HandleSimulate)
	http.HandleFunc("/api/benchmark", handler.HandleBenchmark)
	http.HandleFunc("/api/trace", handler.HandleTrace)

	fmt.Println("Server Klastra berjalan di http://localhost:8080")
	err = http.ListenAndServe(":8080", nil)
	if err != nil {
		fmt.Println("Gagal menjalankan server:", err)
	}
}
