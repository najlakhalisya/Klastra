/* =========================================================
   Klastra — Benchmark Studio & Grafik Perbandingan (Chart.js)
   Data 100% berasal dari hasil benchmark aktual backend Go.
   ========================================================= */

let benchmarkChartInstance = null;
let lastBenchmarkRows = [];
let lastBenchmarkDetail = null;
let benchmarkChartType = "line";
let benchmarkStudioMode = "percobaan";

function formatWaktuJS(ns) {
  if (ns === null || ns === undefined || isNaN(ns)) return "-";
  if (ns <= 0) return "< 1 ns";
  if (ns < 1000) return ns.toFixed(2) + " ns";
  if (ns < 1000000) return (ns / 1000).toFixed(4) + " µs";
  if (ns < 1000000000) return (ns / 1000000).toFixed(4) + " ms";
  return (ns / 1000000000).toFixed(4) + " s";
}

function escapeHtmlBench(teks) {
  return String(teks)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function pilihUnitSkala(nilaiMaxNs) {
  if (nilaiMaxNs >= 1000000000) return { label: "s", pembagi: 1000000000, desimal: 4 };
  if (nilaiMaxNs >= 1000000) return { label: "ms", pembagi: 1000000, desimal: 4 };
  if (nilaiMaxNs >= 1000) return { label: "µs", pembagi: 1000, desimal: 4 };
  return { label: "ns", pembagi: 1, desimal: 2 };
}

function renderBenchmarkChart(rows) {
  const canvas = document.getElementById("benchmarkChart");
  if (!canvas || typeof Chart === "undefined") return;

  lastBenchmarkRows = rows || [];
  if (lastBenchmarkDetail && benchmarkStudioMode === "percobaan") {
    renderDetailChart(lastBenchmarkDetail);
    return;
  }

  const ctx = canvas.getContext("2d");
  const isDark = document.documentElement.getAttribute("data-theme") === "dark";
  const textColor = isDark ? "#cbd5e1" : "#334155";
  const gridColor = isDark ? "rgba(148,163,184,0.16)" : "rgba(148,163,184,0.2)";

  let maxNs = 0;
  for (let i = 0; i < lastBenchmarkRows.length; i++) {
    const r = lastBenchmarkRows[i];
    const itNs = (r.iteratif_us || 0) * 1000;
    const rkNs = (r.rekursif_us || 0) * 1000;
    if (itNs > maxNs) maxNs = itNs;
    if (rkNs > maxNs) maxNs = rkNs;
  }
  const unit = pilihUnitSkala(maxNs);

  const gradIter = ctx.createLinearGradient(0, 0, 0, 320);
  gradIter.addColorStop(0, "rgba(13, 148, 136, 0.34)");
  gradIter.addColorStop(1, "rgba(13, 148, 136, 0.02)");

  const gradRek = ctx.createLinearGradient(0, 0, 0, 320);
  gradRek.addColorStop(0, "rgba(99, 102, 241, 0.32)");
  gradRek.addColorStop(1, "rgba(99, 102, 241, 0.02)");

  if (benchmarkChartInstance) benchmarkChartInstance.destroy();

  benchmarkChartInstance = new Chart(ctx, {
    type: benchmarkChartType,
    data: {
      labels: lastBenchmarkRows.map(function (r) { return "n = " + r.n; }),
      datasets: [
        {
          label: "Iteratif (" + unit.label + ")",
          data: lastBenchmarkRows.map(function (r) { return ((r.iteratif_us || 0) * 1000) / unit.pembagi; }),
          borderColor: "#0d9488",
          backgroundColor: benchmarkChartType === "bar" ? "rgba(13, 148, 136, 0.72)" : gradIter,
          borderRadius: 8,
          borderWidth: 3,
          pointRadius: 5,
          pointHoverRadius: 7.5,
          pointBackgroundColor: "#0d9488",
          pointBorderColor: "#ffffff",
          pointBorderWidth: 2,
          tension: 0.32,
          fill: benchmarkChartType === "line",
        },
        {
          label: "Rekursif (" + unit.label + ")",
          data: lastBenchmarkRows.map(function (r) { return ((r.rekursif_us || 0) * 1000) / unit.pembagi; }),
          borderColor: "#6366f1",
          backgroundColor: benchmarkChartType === "bar" ? "rgba(99, 102, 241, 0.72)" : gradRek,
          borderRadius: 8,
          borderWidth: 3,
          pointRadius: 5,
          pointHoverRadius: 7.5,
          pointBackgroundColor: "#6366f1",
          pointBorderColor: "#ffffff",
          pointBorderWidth: 2,
          tension: 0.32,
          fill: benchmarkChartType === "line",
        },
      ],
    },
    options: buatOpsiChart(textColor, gridColor, "Ukuran Input (n)", "Rata-rata Waktu (" + unit.label + ")", unit),
  });
}

function renderDetailChart(detail) {
  const canvas = document.getElementById("benchmarkChart");
  if (!canvas || typeof Chart === "undefined" || !detail || !detail.trials) return;

  const ctx = canvas.getContext("2d");
  const isDark = document.documentElement.getAttribute("data-theme") === "dark";
  const textColor = isDark ? "#cbd5e1" : "#334155";
  const gridColor = isDark ? "rgba(148,163,184,0.16)" : "rgba(148,163,184,0.2)";

  const trials = detail.trials;
  let maxNs = 0;
  for (let i = 0; i < trials.length; i++) {
    if (trials[i].iteratif_avg_ns > maxNs) maxNs = trials[i].iteratif_avg_ns;
    if (trials[i].rekursif_avg_ns > maxNs) maxNs = trials[i].rekursif_avg_ns;
  }
  const unit = pilihUnitSkala(maxNs);

  const gradIter = ctx.createLinearGradient(0, 0, 0, 320);
  gradIter.addColorStop(0, "rgba(13, 148, 136, 0.32)");
  gradIter.addColorStop(1, "rgba(13, 148, 136, 0.02)");

  const gradRek = ctx.createLinearGradient(0, 0, 0, 320);
  gradRek.addColorStop(0, "rgba(99, 102, 241, 0.3)");
  gradRek.addColorStop(1, "rgba(99, 102, 241, 0.02)");

  if (benchmarkChartInstance) benchmarkChartInstance.destroy();

  benchmarkChartInstance = new Chart(ctx, {
    type: benchmarkChartType,
    data: {
      labels: trials.map(function (t) { return "Percobaan " + t.percobaan; }),
      datasets: [
        {
          label: "Iteratif (" + unit.label + ")",
          data: trials.map(function (t) { return t.iteratif_avg_ns / unit.pembagi; }),
          borderColor: "#0d9488",
          backgroundColor: benchmarkChartType === "bar" ? "rgba(13, 148, 136, 0.78)" : gradIter,
          borderRadius: 10,
          borderWidth: 3,
          pointRadius: 5.5,
          pointHoverRadius: 8,
          pointBackgroundColor: "#0d9488",
          pointBorderColor: "#ffffff",
          pointBorderWidth: 2,
          tension: 0.28,
          fill: benchmarkChartType === "line",
        },
        {
          label: "Rekursif (" + unit.label + ")",
          data: trials.map(function (t) { return t.rekursif_avg_ns / unit.pembagi; }),
          borderColor: "#6366f1",
          backgroundColor: benchmarkChartType === "bar" ? "rgba(99, 102, 241, 0.78)" : gradRek,
          borderRadius: 10,
          borderWidth: 3,
          pointRadius: 5.5,
          pointHoverRadius: 8,
          pointBackgroundColor: "#6366f1",
          pointBorderColor: "#ffffff",
          pointBorderWidth: 2,
          tension: 0.28,
          fill: benchmarkChartType === "line",
        },
      ],
    },
    options: buatOpsiChart(
      textColor,
      gridColor,
      "Percobaan ke-i (C(" + detail.n + ", " + detail.k + "))",
      "Rata-rata per Eksekusi (" + unit.label + ")",
      unit
    ),
  });
}

function buatOpsiChart(textColor, gridColor, xLabel, yLabel, unit) {
  const isDark = document.documentElement.getAttribute("data-theme") === "dark";
  return {
    responsive: true,
    maintainAspectRatio: false,
    animation: { duration: 650, easing: "easeOutQuart" },
    interaction: { mode: "index", intersect: false },
    plugins: {
      legend: {
        position: "top",
        labels: {
          color: textColor,
          usePointStyle: true,
          pointStyle: "circle",
          padding: 16,
          font: { family: "Plus Jakarta Sans", size: 12.5, weight: "700" },
        },
      },
      tooltip: {
        backgroundColor: isDark ? "rgba(15, 23, 42, 0.94)" : "rgba(30, 27, 75, 0.92)",
        titleFont: { family: "Fredoka", size: 13, weight: "600" },
        bodyFont: { family: "JetBrains Mono", size: 12 },
        padding: 12,
        cornerRadius: 14,
        callbacks: {
          label: function (ctx) {
            return " " + ctx.dataset.label + ": " + ctx.parsed.y.toFixed(unit.desimal) + " " + unit.label;
          },
        },
      },
    },
    scales: {
      x: {
        ticks: { color: textColor, font: { family: "Plus Jakarta Sans", weight: "600" } },
        title: { display: true, text: xLabel, color: textColor, font: { family: "Fredoka", size: 13, weight: "600" } },
        grid: { display: false },
      },
      y: {
        beginAtZero: true,
        ticks: { color: textColor, font: { family: "JetBrains Mono", size: 11 } },
        title: { display: true, text: yLabel, color: textColor, font: { family: "Fredoka", size: 13, weight: "600" } },
        grid: { color: gridColor },
      },
    },
  };
}

function suntikStyleBenchmarkStudio() {
  if (document.getElementById("klastra-bench-studio-style")) return;
  const style = document.createElement("style");
  style.id = "klastra-bench-studio-style";
  style.textContent =
    ".bench-cloud{padding:1.2rem 1.35rem;border-radius:26px;background:rgba(255,253,249,0.82);border:1px solid rgba(167,139,250,0.22);box-shadow:0 10px 26px rgba(99,102,241,0.08);margin-bottom:1.15rem;}" +
    "[data-theme='dark'] .bench-cloud{background:rgba(30,41,66,0.75);}" +
    ".bench-mode-tabs{display:inline-flex;gap:0.35rem;padding:0.25rem;border-radius:999px;background:var(--surface-soft,#f4efe8);margin-bottom:1rem;}" +
    ".bench-mode-tab{border:none;background:transparent;color:var(--text-muted);font-size:0.8rem;font-weight:700;padding:0.42rem 0.95rem;border-radius:999px;cursor:pointer;transition:all 0.2s ease;}" +
    ".bench-mode-tab.is-active{background:linear-gradient(135deg,#0d9488,#6366f1);color:#fff;box-shadow:0 5px 14px rgba(99,102,241,0.26);}" +
    ".bench-preset-btn{border:1px solid rgba(139,92,246,0.22);background:var(--surface-solid);color:var(--indigo-dark);font-size:0.72rem;font-weight:700;padding:0.18rem 0.56rem;border-radius:999px;cursor:pointer;}" +
    ".bench-preset-btn:hover,.bench-preset-btn.is-active{background:var(--indigo-soft);border-color:var(--indigo-light);}" +
    ".bench-cards-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:0.85rem;margin-bottom:1.25rem;}" +
    ".bench-stat-card{padding:1rem 1.1rem;border-radius:22px;background:var(--surface-solid);border:1px solid var(--border-pastel);box-shadow:0 6px 18px rgba(99,102,241,0.06);}" +
    ".bench-stat-card.is-iter{background:linear-gradient(135deg,var(--teal-tint),var(--surface-solid));}" +
    ".bench-stat-card.is-rek{background:linear-gradient(135deg,var(--indigo-tint),var(--surface-solid));}" +
    ".bench-stat-lbl{font-size:0.72rem;font-weight:700;color:var(--text-muted);text-transform:uppercase;letter-spacing:0.03em;}" +
    ".bench-stat-val{font-family:'JetBrains Mono',monospace;font-size:1.15rem;font-weight:700;margin-top:0.2rem;}" +
    ".bench-stat-sub{font-size:0.72rem;color:var(--text-muted);margin-top:0.2rem;}" +
    ".bench-chart-head{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:0.5rem;margin-bottom:0.65rem;}" +
    ".bench-insight-box{padding:1.15rem 1.3rem;border-radius:24px;background:linear-gradient(135deg,var(--teal-tint) 0%,var(--indigo-tint) 58%,var(--peach-soft) 100%);border:1.5px solid var(--border-pastel);box-shadow:0 8px 22px rgba(99,102,241,0.08);}" +
    ".bench-method-note{padding:0.85rem 1.05rem;border-radius:18px;background:var(--surface-soft);font-size:0.79rem;color:var(--text-muted);line-height:1.5;}" +
    ".bench-trial-item{padding:0.78rem 1rem;border-radius:16px;background:var(--surface-solid);border:1px solid var(--border-subtle);font-size:0.82rem;color:var(--text-main);line-height:1.5;}" +
    ".bench-chart-toggle{display:inline-flex;gap:0.25rem;background:var(--surface-soft);padding:0.2rem;border-radius:999px;}" +
    ".bench-chart-toggle button{border:none;background:transparent;font-size:0.74rem;font-weight:700;padding:0.26rem 0.72rem;border-radius:999px;color:var(--text-muted);cursor:pointer;}" +
    ".bench-chart-toggle button.is-active{background:var(--surface-solid);color:var(--indigo-dark);box-shadow:0 2px 6px rgba(31,37,56,0.08);}" +
    "@media (max-width:991.98px){.bench-cards-grid{grid-template-columns:repeat(2,minmax(0,1fr));}}" +
    "@media (max-width:575.98px){.bench-cards-grid{grid-template-columns:1fr;}}";
  document.head.appendChild(style);
}

function bangunBenchmarkStudio() {
  const sec = document.getElementById("section-benchmark");
  if (!sec || document.getElementById("benchStudioControls")) return;
  suntikStyleBenchmarkStudio();

  const card = sec.querySelector(".lab-card");
  if (!card) return;

  const oldRow = card.querySelector(".row.g-3.align-items-end");
  const alertEl = document.getElementById("benchAlert");
  const chartWrap = card.querySelector(".chart-wrapper");
  const tableShell = card.querySelector(".table-shell");

  const controls = document.createElement("div");
  controls.id = "benchStudioControls";
  controls.className = "bench-cloud";
  controls.innerHTML =
    '<div class="d-flex flex-wrap justify-content-between align-items-center gap-2">' +
      '<div class="bench-mode-tabs">' +
        '<button type="button" class="bench-mode-tab is-active" data-bmode="percobaan">🎯 Uji Percobaan Detail</button>' +
        '<button type="button" class="bench-mode-tab" data-bmode="rentang">📈 Uji Rentang n</button>' +
      '</div>' +
      '<span class="small text-muted fw-semibold" id="benchMetaHint">Default: 7 percobaan independen • pengulangan otomatis (≥ 5 ms)</span>' +
    '</div>' +

    '<div id="benchPanelPercobaan" class="row g-3 align-items-end">' +
      '<div class="col-6 col-md-2">' +
        '<label for="benchDetailN" class="form-label small fw-semibold">Nilai n</label>' +
        '<input type="number" id="benchDetailN" class="form-control cute-input" value="14" min="1" max="22" />' +
      '</div>' +
      '<div class="col-6 col-md-2">' +
        '<label for="benchDetailK" class="form-label small fw-semibold">Nilai k</label>' +
        '<input type="number" id="benchDetailK" class="form-control cute-input" value="4" min="0" max="10" />' +
      '</div>' +
      '<div class="col-6 col-md-3">' +
        '<div class="d-flex justify-content-between align-items-center mb-1">' +
          '<label for="benchTrials" class="form-label small fw-semibold mb-0">Jumlah Percobaan</label>' +
          '<span class="d-inline-flex gap-1">' +
            '<button type="button" class="bench-preset-btn" data-trials="5">5</button>' +
            '<button type="button" class="bench-preset-btn is-active" data-trials="7">7</button>' +
            '<button type="button" class="bench-preset-btn" data-trials="10">10</button>' +
          '</span>' +
        '</div>' +
        '<input type="number" id="benchTrials" class="form-control cute-input" value="7" min="1" max="20" />' +
      '</div>' +
      '<div class="col-6 col-md-2">' +
        '<label for="benchInternalRepeat" class="form-label small fw-semibold">Ulang Internal</label>' +
        '<input type="number" id="benchInternalRepeat" class="form-control cute-input" value="0" min="0" max="5000000" title="0 = kalibrasi otomatis oleh Go" />' +
      '</div>' +
      '<div class="col-12 col-md-3">' +
        '<button type="button" class="btn btn-indigo btn-cta btn-pill btn-shine w-100" id="btnRunBenchmarkStudio">' +
          '<i class="bi bi-speedometer2 me-1"></i> Jalankan Benchmark' +
        '</button>' +
      '</div>' +
    '</div>' +

    '<div id="benchPanelRentang" class="d-none"></div>';

  if (oldRow) {
    const panelRentang = controls.querySelector("#benchPanelRentang");
    panelRentang.appendChild(oldRow);
    const oldUlang = document.getElementById("benchUlang");
    if (oldUlang) {
      oldUlang.value = "0";
      oldUlang.min = "0";
      oldUlang.max = "5000000";
      oldUlang.title = "0 = kalibrasi otomatis oleh Go";
    }
    const oldK = document.getElementById("benchK");
    if (oldK) oldK.min = "0";
    card.insertBefore(controls, alertEl || chartWrap);
  } else {
    card.insertBefore(controls, alertEl || chartWrap);
  }

  // Comparison Cards placeholder
  const cardsBox = document.createElement("div");
  cardsBox.id = "benchSummaryCards";
  cardsBox.className = "bench-cards-grid d-none";
  card.insertBefore(cardsBox, chartWrap);

  // Chart Header toggle
  if (chartWrap) {
    const cHead = document.createElement("div");
    cHead.className = "bench-chart-head";
    cHead.innerHTML =
      '<div class="small fw-bold text-muted" id="benchChartSubtitle">Grafik Perbandingan Running Time</div>' +
      '<div class="bench-chart-toggle">' +
        '<button type="button" class="is-active" data-ctype="line">Line</button>' +
        '<button type="button" data-ctype="bar">Bar</button>' +
      '</div>';
    card.insertBefore(cHead, chartWrap);
  }

  // Area Statistik, Analisis per Percobaan, Kesimpulan, Metodologi
  const detailArea = document.createElement("div");
  detailArea.id = "benchDetailArea";
  detailArea.className = "mt-4 d-none";
  detailArea.innerHTML =
    '<div class="mb-4" id="benchStatsTableWrap"></div>' +
    '<div class="mb-4" id="benchConclusionWrap"></div>' +
    '<div class="mb-4" id="benchTrialsAnalysisWrap"></div>' +
    '<div class="bench-method-note" id="benchMethodNote"></div>';

  if (tableShell && tableShell.nextSibling) {
    card.insertBefore(detailArea, tableShell.nextSibling);
  } else {
    card.appendChild(detailArea);
  }

  // Event mode tabs
  controls.querySelectorAll(".bench-mode-tab").forEach(function (btn) {
    btn.addEventListener("click", function () {
      benchmarkStudioMode = this.dataset.bmode;
      controls.querySelectorAll(".bench-mode-tab").forEach(function (b) { b.classList.remove("is-active"); });
      this.classList.add("is-active");
      const pPerc = document.getElementById("benchPanelPercobaan");
      const pRent = document.getElementById("benchPanelRentang");
      const hint = document.getElementById("benchMetaHint");
      if (benchmarkStudioMode === "percobaan") {
        pPerc.classList.remove("d-none");
        pRent.classList.add("d-none");
        hint.textContent = "Default: 7 percobaan independen • pengulangan otomatis (≥ 5 ms)";
      } else {
        pPerc.classList.add("d-none");
        pRent.classList.remove("d-none");
        hint.textContent = "Uji pertumbuhan waktu pada rentang nilai n (0 = kalibrasi otomatis)";
      }
    });
  });

  // Preset trials
  controls.querySelectorAll(".bench-preset-btn").forEach(function (btn) {
    btn.addEventListener("click", function () {
      controls.querySelectorAll(".bench-preset-btn").forEach(function (b) { b.classList.remove("is-active"); });
      this.classList.add("is-active");
      document.getElementById("benchTrials").value = this.dataset.trials;
    });
  });

  // Chart type toggle
  card.querySelectorAll(".bench-chart-toggle button").forEach(function (btn) {
    btn.addEventListener("click", function () {
      benchmarkChartType = this.dataset.ctype;
      card.querySelectorAll(".bench-chart-toggle button").forEach(function (b) { b.classList.remove("is-active"); });
      this.classList.add("is-active");
      if (benchmarkStudioMode === "percobaan" && lastBenchmarkDetail) {
        renderDetailChart(lastBenchmarkDetail);
      } else if (lastBenchmarkRows.length > 0) {
        renderBenchmarkChart(lastBenchmarkRows);
      }
    });
  });

  // Run Studio Button
  const btnStudio = document.getElementById("btnRunBenchmarkStudio");
  if (btnStudio) btnStudio.addEventListener("click", jalankanBenchmarkDetail);

  // Intercept legacy button untuk menampilkan label adaptif pada mode rentang
  const btnLegacy = document.getElementById("btnRunBenchmark");
  if (btnLegacy) {
    btnLegacy.addEventListener("click", function (ev) {
      ev.preventDefault();
      ev.stopImmediatePropagation();
      jalankanBenchmarkRentangAdaptif();
    }, true);
  }
}

function setBenchAlert(teks, jenis) {
  const el = document.getElementById("benchAlert");
  if (!el) return;
  if (!teks) {
    el.style.display = "none";
    el.innerHTML = "";
    return;
  }
  el.style.display = "block";
  el.className = "alert alert-" + (jenis || "danger") + " rounded-4 mb-3";
  el.textContent = teks;
}

async function jalankanBenchmarkDetail() {
  setBenchAlert("", "info");
  const n = Number(document.getElementById("benchDetailN").value);
  const k = Number(document.getElementById("benchDetailK").value);
  const trials = Number(document.getElementById("benchTrials").value);
  const ulang = Number(document.getElementById("benchInternalRepeat").value);

  const btn = document.getElementById("btnRunBenchmarkStudio");
  const loader = document.getElementById("benchLoadingBar");
  btn.disabled = true;
  if (loader) loader.style.display = "block";

  try {
    const resp = await fetch("/api/benchmark", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        mode: "percobaan",
        n: n,
        k: k,
        jumlah_percobaan: trials,
        ulang_internal: ulang,
      }),
    });
    const data = await resp.json();
    if (!resp.ok || data.error || !data.detail) {
      setBenchAlert(data.error || "Gagal menjalankan benchmark.", "danger");
      return;
    }

    lastBenchmarkDetail = data.detail;
    tampilkanHasilDetail(data.detail);
  } catch (err) {
    setBenchAlert("Gagal menghubungi server Go. Pastikan go run main.go sudah aktif.", "danger");
  } finally {
    btn.disabled = false;
    if (loader) loader.style.display = "none";
  }
}

async function jalankanBenchmarkRentangAdaptif() {
  setBenchAlert("", "info");
  const nAwal = Number(document.getElementById("benchNAwal").value);
  const nAkhir = Number(document.getElementById("benchNAkhir").value);
  const k = Number(document.getElementById("benchK").value);
  const ulang = Number(document.getElementById("benchUlang").value);

  const btn = document.getElementById("btnRunBenchmark");
  const loader = document.getElementById("benchLoadingBar");
  btn.disabled = true;
  if (loader) loader.style.display = "block";

  try {
    const resp = await fetch("/api/benchmark", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ mode: "rentang", n_awal: nAwal, n_akhir: nAkhir, k: k, ulang_internal: ulang }),
    });
    const data = await resp.json();
    if (!resp.ok || data.error) {
      setBenchAlert(data.error || "Gagal menjalankan benchmark rentang.", "danger");
      return;
    }

    const rows = data.results || [];
    lastBenchmarkRows = rows;
    document.getElementById("benchSummaryCards").classList.add("d-none");
    document.getElementById("benchDetailArea").classList.add("d-none");
    document.getElementById("benchChartSubtitle").textContent = "Grafik Pertumbuhan Running Time (Mode Rentang n)";

    const thead = document.querySelector("#section-benchmark table thead tr");
    if (thead) {
      thead.innerHTML =
        "<th>n</th><th>k</th><th>C(n,k)</th><th>Ulang Internal</th><th>Iteratif (avg)</th><th>Rekursif (avg)</th><th>Selisih</th><th>Lebih Cepat</th>";
    }

    const tbody = document.getElementById("benchTableBody");
    tbody.innerHTML = "";
    for (let i = 0; i < rows.length; i++) {
      const r = rows[i];
      let badge = '<span class="badge-seri">🤝 Seri</span>';
      if (r.lebih_cepat === "Iteratif") badge = '<span class="badge-iteratif">🏆 Iteratif</span>';
      if (r.lebih_cepat === "Rekursif") badge = '<span class="badge-rekursif">⚡ Rekursif</span>';
      const tr = document.createElement("tr");
      tr.innerHTML =
        '<td class="mono fw-semibold">' + r.n + "</td>" +
        '<td class="mono">' + r.k + "</td>" +
        '<td class="mono">' + r.total_hasil.toLocaleString("id-ID") + "</td>" +
        '<td class="mono">' + (r.ulang || 0).toLocaleString("id-ID") + "×</td>" +
        '<td class="mono text-teal fw-semibold">' + escapeHtmlBench(r.iteratif_label || formatWaktuJS(r.iteratif_us * 1000)) + "</td>" +
        '<td class="mono text-indigo fw-semibold">' + escapeHtmlBench(r.rekursif_label || formatWaktuJS(r.rekursif_us * 1000)) + "</td>" +
        '<td class="mono">' + escapeHtmlBench(r.selisih_label || formatWaktuJS(r.selisih_us * 1000)) + "</td>" +
        "<td>" + badge + "</td>";
      tbody.appendChild(tr);
    }

    renderBenchmarkChart(rows);
  } catch (err) {
    setBenchAlert("Gagal menghubungi server Go. Pastikan go run main.go aktif.", "danger");
  } finally {
    btn.disabled = false;
    if (loader) loader.style.display = "none";
  }
}

function tampilkanHasilDetail(detail) {
  const stI = detail.stat_iteratif;
  const stR = detail.stat_rekursif;
  const ks = detail.kesimpulan;

  // 1. Comparison Cards
  const cardsBox = document.getElementById("benchSummaryCards");
  cardsBox.classList.remove("d-none");
  cardsBox.innerHTML =
    '<div class="bench-stat-card is-iter">' +
      '<div class="bench-stat-lbl">Mean Iteratif</div>' +
      '<div class="bench-stat-val text-teal">' + escapeHtmlBench(stI.mean_label) + '</div>' +
      '<div class="bench-stat-sub">Min ' + escapeHtmlBench(stI.min_label) + ' • Max ' + escapeHtmlBench(stI.max_label) + '</div>' +
    '</div>' +
    '<div class="bench-stat-card is-rek">' +
      '<div class="bench-stat-lbl">Mean Rekursif</div>' +
      '<div class="bench-stat-val text-indigo">' + escapeHtmlBench(stR.mean_label) + '</div>' +
      '<div class="bench-stat-sub">Min ' + escapeHtmlBench(stR.min_label) + ' • Max ' + escapeHtmlBench(stR.max_label) + '</div>' +
    '</div>' +
    '<div class="bench-stat-card is-iter">' +
      '<div class="bench-stat-lbl">Median Iteratif</div>' +
      '<div class="bench-stat-val text-teal">' + escapeHtmlBench(stI.median_label) + '</div>' +
      '<div class="bench-stat-sub">Std Dev ' + escapeHtmlBench(stI.stddev_label) + '</div>' +
    '</div>' +
    '<div class="bench-stat-card is-rek">' +
      '<div class="bench-stat-lbl">Median Rekursif</div>' +
      '<div class="bench-stat-val text-indigo">' + escapeHtmlBench(stR.median_label) + '</div>' +
      '<div class="bench-stat-sub">Std Dev ' + escapeHtmlBench(stR.stddev_label) + '</div>' +
    '</div>';

  // 2. Subtitle & Chart
  document.getElementById("benchChartSubtitle").textContent =
    "C(" + detail.n + ", " + detail.k + ") = " + detail.total_hasil.toLocaleString("id-ID") +
    " • " + detail.jumlah_percobaan + " percobaan • " +
    detail.ulang_internal.toLocaleString("id-ID") + "× pengulangan internal (" + detail.mode_kalibrasi + ")";
  renderDetailChart(detail);

  // 3. Tabel Detail Percobaan
  const thead = document.querySelector("#section-benchmark table thead tr");
  if (thead) {
    thead.innerHTML =
      "<th>Percobaan</th><th>Urutan Uji</th><th>Ulang Internal</th><th>Iteratif (avg)</th><th>Rekursif (avg)</th><th>Selisih</th><th>Total Batch</th><th>Lebih Cepat</th>";
  }
  const tbody = document.getElementById("benchTableBody");
  tbody.innerHTML = "";
  for (let i = 0; i < detail.trials.length; i++) {
    const t = detail.trials[i];
    let badge = '<span class="badge-seri">🤝 Seri</span>';
    if (t.lebih_cepat === "Iteratif") badge = '<span class="badge-iteratif">🏆 Iteratif</span>';
    if (t.lebih_cepat === "Rekursif") badge = '<span class="badge-rekursif">⚡ Rekursif</span>';
    const tr = document.createElement("tr");
    tr.innerHTML =
      '<td class="mono fw-bold">#' + t.percobaan + '</td>' +
      '<td class="small">' + escapeHtmlBench(t.urutan) + '</td>' +
      '<td class="mono">' + t.ulang_internal.toLocaleString("id-ID") + '×</td>' +
      '<td class="mono text-teal fw-semibold">' + escapeHtmlBench(t.iteratif_label) + '</td>' +
      '<td class="mono text-indigo fw-semibold">' + escapeHtmlBench(t.rekursif_label) + '</td>' +
      '<td class="mono">' + escapeHtmlBench(t.selisih_label) + ' <span class="text-muted small">(' + t.selisih_persen.toFixed(1) + '%)</span></td>' +
      '<td class="small mono text-muted">I: ' + escapeHtmlBench(t.iter_total_label) + '<br>R: ' + escapeHtmlBench(t.rek_total_label) + '</td>' +
      '<td>' + badge + '</td>';
    tbody.appendChild(tr);
  }

  // 4. Area Statistik, Kesimpulan, Analisis per Percobaan, Metodologi
  const detailArea = document.getElementById("benchDetailArea");
  detailArea.classList.remove("d-none");

  document.getElementById("benchStatsTableWrap").innerHTML =
    '<h4 class="h6 fw-bold mb-2">📊 Statistik Keseluruhan (' + detail.jumlah_percobaan + ' Percobaan)</h4>' +
    '<div class="table-responsive table-shell">' +
      '<table class="table align-middle mb-0 lab-table">' +
        '<thead><tr><th>Metrik Statistik</th><th>Iteratif</th><th>Rekursif</th></tr></thead>' +
        '<tbody>' +
          '<tr><td><strong>Rata-rata (Mean)</strong></td><td class="mono text-teal">' + escapeHtmlBench(stI.mean_label) + '</td><td class="mono text-indigo">' + escapeHtmlBench(stR.mean_label) + '</td></tr>' +
          '<tr><td><strong>Median (Acuan Utama)</strong></td><td class="mono text-teal fw-bold">' + escapeHtmlBench(stI.median_label) + '</td><td class="mono text-indigo fw-bold">' + escapeHtmlBench(stR.median_label) + '</td></tr>' +
          '<tr><td><strong>Tercepat (Min)</strong></td><td class="mono">' + escapeHtmlBench(stI.min_label) + '</td><td class="mono">' + escapeHtmlBench(stR.min_label) + '</td></tr>' +
          '<tr><td><strong>Terlambat (Max)</strong></td><td class="mono">' + escapeHtmlBench(stI.max_label) + '</td><td class="mono">' + escapeHtmlBench(stR.max_label) + '</td></tr>' +
          '<tr><td><strong>Simpangan Baku (Std Dev)</strong></td><td class="mono">' + escapeHtmlBench(stI.stddev_label) + '</td><td class="mono">' + escapeHtmlBench(stR.stddev_label) + '</td></tr>' +
        '</tbody>' +
      '</table>' +
    '</div>';

  document.getElementById("benchConclusionWrap").innerHTML =
    '<div class="bench-insight-box">' +
      '<div class="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-2">' +
        '<h4 class="h6 fw-bold mb-0">✨ Kesimpulan Otomatis Benchmark</h4>' +
        '<span class="badge rounded-pill ' + (ks.pemenang_median === "Iteratif" ? "badge-iteratif" : ks.pemenang_median === "Rekursif" ? "badge-rekursif" : "badge-seri") + '">' +
          'Median lebih rendah: ' + escapeHtmlBench(ks.pemenang_median) +
        '</span>' +
      '</div>' +
      '<p class="small mb-2">' + escapeHtmlBench(ks.teks_kesimpulan) + '</p>' +
      '<p class="small text-muted mb-0"><strong>Hubungan dengan Big-O:</strong> ' + escapeHtmlBench(ks.catatan_teori) + '</p>' +
    '</div>';

  let trialHtml = '<h4 class="h6 fw-bold mb-2">🔍 Analisis Setiap Percobaan</h4><div class="d-flex flex-column gap-2">';
  for (let i = 0; i < detail.trials.length; i++) {
    trialHtml += '<div class="bench-trial-item">' + escapeHtmlBench(detail.trials[i].analisis) + '</div>';
  }
  trialHtml += '</div>';
  document.getElementById("benchTrialsAnalysisWrap").innerHTML = trialHtml;

  document.getElementById("benchMethodNote").innerHTML =
    '<strong>Metodologi &amp; Keterbatasan Pengukuran:</strong> ' + escapeHtmlBench(ks.catatan_metode) +
    (detail.validitas_hasil
      ? ' Validitas hasil kombinasi: <strong>Iteratif &amp; Rekursif sama (' + detail.total_hasil.toLocaleString("id-ID") + ')</strong>.'
      : ' <span class="text-danger fw-bold">Peringatan: jumlah kombinasi Iteratif dan Rekursif tidak cocok!</span>');
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", bangunBenchmarkStudio);
} else {
  bangunBenchmarkStudio();
}