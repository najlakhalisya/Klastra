/* =========================================================
   Klastra — Benchmark Studio & Grafik Perbandingan (Chart.js)
   Data 100% berasal dari hasil benchmark aktual backend Go.
   ========================================================= */

let benchmarkChartInstance = null;
let lastBenchmarkRows = [];
let lastBenchmarkDetail = null;
let benchmarkChartType = "line";
let benchmarkChartScale = "linear";
let benchmarkChartMeta = { type: "", scale: "", mode: "" };
let benchmarkStudioMode = "percobaan";
let isBenchmarkRunning = false;

function prefersReducedMotionBench() {
  return window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function setBenchmarkButtonsDisabled(disabled) {
  isBenchmarkRunning = disabled;
  const b1 = document.getElementById("btnRunBenchmarkStudio");
  const b2 = document.getElementById("btnRunBenchmark");
  if (b1) b1.disabled = disabled;
  if (b2) b2.disabled = disabled;
}

function perbaruiPreviewBenchmark() {
  const hint = document.getElementById("benchMetaHint");
  const preview = document.getElementById("benchSubsetPreview");
  if (!preview) return;

  if (benchmarkStudioMode === "percobaan") {
    const nVal = Number(document.getElementById("benchDetailN")?.value);
    if (!Number.isInteger(nVal) || nVal < 1 || nVal > 22) {
      preview.className = "small text-danger mt-2";
      preview.textContent = "Nilai n harus bilangan bulat antara 1 sampai 22.";
      return;
    }
    const total = Math.pow(2, nVal);
    if (nVal >= 19) {
      preview.className = "small text-warning fw-semibold mt-2";
      preview.textContent =
        "Pratinjau: n = " + nVal + " menghasilkan " + total.toLocaleString("id-ID") +
        " subset per eksekusi. Proses bisa memakan waktu lebih lama — disarankan n = 12–18 untuk uji cepat.";
    } else {
      preview.className = "small text-muted mt-2";
      preview.textContent =
        "Pratinjau: n = " + nVal + " → 2^" + nVal + " = " + total.toLocaleString("id-ID") + " subset per eksekusi.";
    }
    if (hint) hint.textContent = "Default: 7 percobaan independen • pengulangan otomatis (≥ 5 ms)";
  } else {
    const nAwal = Number(document.getElementById("benchNAwal")?.value);
    const nAkhir = Number(document.getElementById("benchNAkhir")?.value);
    if (!Number.isInteger(nAwal) || !Number.isInteger(nAkhir) || nAwal < 1 || nAkhir > 22 || nAwal > nAkhir) {
      preview.className = "small text-danger mt-2";
      preview.textContent = "Rentang n tidak valid: pastikan bilangan bulat 1–22 dan n awal ≤ n akhir.";
      return;
    }
    const totalAkhir = Math.pow(2, nAkhir);
    if (nAkhir >= 19) {
      preview.className = "small text-warning fw-semibold mt-2";
      preview.textContent =
        "Pratinjau: rentang n = " + nAwal + "–" + nAkhir + " (puncak 2^" + nAkhir + " = " +
        totalAkhir.toLocaleString("id-ID") + " subset). Disarankan n akhir ≤ 18 untuk uji cepat.";
    } else {
      preview.className = "small text-muted mt-2";
      preview.textContent =
        "Pratinjau: rentang n = " + nAwal + "–" + nAkhir + " (puncak 2^" + nAkhir + " = " +
        totalAkhir.toLocaleString("id-ID") + " subset).";
    }
    if (hint) hint.textContent = "Uji pertumbuhan waktu pada rentang nilai n (0 = kalibrasi otomatis)";
  }
}

function formatWaktuJS(ns) {
  if (ns === null || ns === undefined || isNaN(ns)) return "-";
  if (ns <= 0) return "0.00 ns";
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

function petakanNilaiSkala(nilaiUnit, isLog) {
  if (isLog && nilaiUnit <= 0) return null;
  return nilaiUnit;
}

function updateChartNoteZero(adaNolLog) {
  const note = document.getElementById("benchLogZeroNote");
  if (!note) return;
  if (adaNolLog) {
    note.classList.remove("d-none");
    note.textContent = "Catatan skala Log10: titik dengan waktu 0 ns tidak digambar pada sumbu logaritmik (gunakan skala Linear atau Pengulangan = 0 untuk kalibrasi otomatis).";
  } else {
    note.classList.add("d-none");
    note.textContent = "";
  }
}

// Jika Chart.js gagal dimuat, ganti area kosong dengan penjelasan.
function pastikanChartTersedia() {
  const canvas = document.getElementById("benchmarkChart");
  if (!canvas) return false;
  if (typeof Chart !== "undefined") return true;

  canvas.style.display = "none";
  if (!document.getElementById("benchChartFallback")) {
    const pesan = document.createElement("div");
    pesan.id = "benchChartFallback";
    pesan.setAttribute("role", "alert");
    pesan.style.cssText = "height:100%;display:flex;align-items:center;justify-content:center;text-align:center;color:var(--text-muted);font-size:0.86rem;font-weight:600;";
    pesan.textContent = "Grafik tidak dapat dimuat karena Chart.js gagal diunduh. Periksa koneksi internet lalu muat ulang halaman. Benchmark dan tabel hasil tetap dapat digunakan.";
    canvas.parentElement.appendChild(pesan);
  }
  return false;
}

function renderBenchmarkChart(rows) {
  const canvas = document.getElementById("benchmarkChart");
  if (!pastikanChartTersedia()) return;

  lastBenchmarkRows = rows || [];
  if (lastBenchmarkDetail && benchmarkStudioMode === "percobaan") {
    renderDetailChart(lastBenchmarkDetail);
    return;
  }

  const ctx = canvas.getContext("2d");
  const isDark = document.documentElement.getAttribute("data-theme") === "dark";
  const textColor = isDark ? "#cbd5e1" : "#334155";
  const gridColor = isDark ? "rgba(148,163,184,0.16)" : "rgba(148,163,184,0.2)";
  const isLog = benchmarkChartScale === "logarithmic";

  let maxNs = 0;
  let adaNolLog = false;
  for (let i = 0; i < lastBenchmarkRows.length; i++) {
    const r = lastBenchmarkRows[i];
    const itNs = (r.iteratif_us || 0) * 1000;
    const rkNs = (r.rekursif_us || 0) * 1000;
    if (itNs > maxNs) maxNs = itNs;
    if (rkNs > maxNs) maxNs = rkNs;
    if (isLog && (itNs <= 0 || rkNs <= 0)) adaNolLog = true;
  }
  const unit = pilihUnitSkala(maxNs);
  updateChartNoteZero(adaNolLog);

  const iterRawNs = lastBenchmarkRows.map(function (r) { return (r.iteratif_us || 0) * 1000; });
  const rekRawNs = lastBenchmarkRows.map(function (r) { return (r.rekursif_us || 0) * 1000; });
  const labels = lastBenchmarkRows.map(function (r) { return "n = " + r.n; });
  const iterData = iterRawNs.map(function (ns) { return petakanNilaiSkala(ns / unit.pembagi, isLog); });
  const rekData = rekRawNs.map(function (ns) { return petakanNilaiSkala(ns / unit.pembagi, isLog); });
  const yLabel = (isLog ? "Rata-rata Waktu — Log10 (" : "Rata-rata Waktu (") + unit.label + ")";
  const options = buatOpsiChart(textColor, gridColor, "Ukuran Input (n)", yLabel, unit, [iterRawNs, rekRawNs]);

  const bisaUpdate =
    benchmarkChartInstance &&
    benchmarkChartMeta.type === benchmarkChartType &&
    benchmarkChartMeta.scale === benchmarkChartScale &&
    benchmarkChartMeta.mode === "rentang";

  if (bisaUpdate) {
    benchmarkChartInstance.data.labels = labels;
    benchmarkChartInstance.data.datasets[0].label = "Iteratif";
    benchmarkChartInstance.data.datasets[0].data = iterData;
    benchmarkChartInstance.data.datasets[1].label = "Rekursif";
    benchmarkChartInstance.data.datasets[1].data = rekData;
    benchmarkChartInstance.options = options;
    benchmarkChartInstance.update(prefersReducedMotionBench() ? "none" : undefined);
    return;
  }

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
      labels: labels,
      datasets: [
        {
          label: "Iteratif",
          data: iterData,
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
          spanGaps: true,
        },
        {
          label: "Rekursif",
          data: rekData,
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
          spanGaps: true,
        },
      ],
    },
    options: options,
  });
  benchmarkChartMeta = { type: benchmarkChartType, scale: benchmarkChartScale, mode: "rentang" };
}

function renderDetailChart(detail) {
  const canvas = document.getElementById("benchmarkChart");
  if (!pastikanChartTersedia() || !detail || !detail.trials) return;

  const ctx = canvas.getContext("2d");
  const isDark = document.documentElement.getAttribute("data-theme") === "dark";
  const textColor = isDark ? "#cbd5e1" : "#334155";
  const gridColor = isDark ? "rgba(148,163,184,0.16)" : "rgba(148,163,184,0.2)";
  const isLog = benchmarkChartScale === "logarithmic";

  const trials = detail.trials;
  let maxNs = 0;
  let adaNolLog = false;
  for (let i = 0; i < trials.length; i++) {
    if (trials[i].iteratif_avg_ns > maxNs) maxNs = trials[i].iteratif_avg_ns;
    if (trials[i].rekursif_avg_ns > maxNs) maxNs = trials[i].rekursif_avg_ns;
    if (isLog && (trials[i].iteratif_avg_ns <= 0 || trials[i].rekursif_avg_ns <= 0)) adaNolLog = true;
  }
  const unit = pilihUnitSkala(maxNs);
  updateChartNoteZero(adaNolLog);

  const iterRawNs = trials.map(function (t) { return t.iteratif_avg_ns || 0; });
  const rekRawNs = trials.map(function (t) { return t.rekursif_avg_ns || 0; });
  const labels = trials.map(function (t) { return "Percobaan " + t.percobaan; });
  const iterData = iterRawNs.map(function (ns) { return petakanNilaiSkala(ns / unit.pembagi, isLog); });
  const rekData = rekRawNs.map(function (ns) { return petakanNilaiSkala(ns / unit.pembagi, isLog); });
  const xLabel = "Percobaan ke-i (n = " + detail.n + ", 2^" + detail.n + " = " + detail.total_hasil.toLocaleString("id-ID") + " subset)";
  const yLabel = (isLog ? "Rata-rata per Eksekusi — Log10 (" : "Rata-rata per Eksekusi (") + unit.label + ")";
  const options = buatOpsiChart(textColor, gridColor, xLabel, yLabel, unit, [iterRawNs, rekRawNs]);

  const bisaUpdate =
    benchmarkChartInstance &&
    benchmarkChartMeta.type === benchmarkChartType &&
    benchmarkChartMeta.scale === benchmarkChartScale &&
    benchmarkChartMeta.mode === "percobaan";

  if (bisaUpdate) {
    benchmarkChartInstance.data.labels = labels;
    benchmarkChartInstance.data.datasets[0].label = "Iteratif";
    benchmarkChartInstance.data.datasets[0].data = iterData;
    benchmarkChartInstance.data.datasets[1].label = "Rekursif";
    benchmarkChartInstance.data.datasets[1].data = rekData;
    benchmarkChartInstance.options = options;
    benchmarkChartInstance.update(prefersReducedMotionBench() ? "none" : undefined);
    return;
  }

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
      labels: labels,
      datasets: [
        {
          label: "Iteratif",
          data: iterData,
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
          spanGaps: true,
        },
        {
          label: "Rekursif",
          data: rekData,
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
          spanGaps: true,
        },
      ],
    },
    options: options,
  });
  benchmarkChartMeta = { type: benchmarkChartType, scale: benchmarkChartScale, mode: "percobaan" };
}

function buatOpsiChart(textColor, gridColor, xLabel, yLabel, unit, rawNsMatrix) {
  const isDark = document.documentElement.getAttribute("data-theme") === "dark";
  const isLog = benchmarkChartScale === "logarithmic";
  const reduced = prefersReducedMotionBench();

  const yScale = {
    type: isLog ? "logarithmic" : "linear",
    ticks: {
      color: textColor,
      font: { family: "JetBrains Mono", size: 11 },
    },
    title: { display: true, text: yLabel, color: textColor, font: { family: "Fredoka", size: 13, weight: "600" } },
    grid: { color: gridColor },
  };
  if (!isLog) {
    yScale.beginAtZero = true;
  } else {
    yScale.ticks.callback = function (value) {
      const n = Number(value);
      if (!isFinite(n) || n <= 0) return "";
      const log10 = Math.log10(n);
      if (Math.abs(log10 - Math.round(log10)) < 1e-6) {
        return n >= 1 ? n.toLocaleString("id-ID") : n.toPrecision(2);
      }
      return "";
    };
  }

  return {
    responsive: true,
    maintainAspectRatio: false,
    animation: reduced ? false : { duration: 480, easing: "easeOutQuart" },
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
            const rawNs =
              rawNsMatrix &&
              rawNsMatrix[ctx.datasetIndex] &&
              typeof rawNsMatrix[ctx.datasetIndex][ctx.dataIndex] === "number"
                ? rawNsMatrix[ctx.datasetIndex][ctx.dataIndex]
                : (ctx.parsed.y || 0) * unit.pembagi;
            if (isLog && rawNs <= 0) {
              return " " + ctx.dataset.label + ": 0.00 ns (tidak digambar di Log10)";
            }
            return " " + ctx.dataset.label + ": " + formatWaktuJS(rawNs);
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
      y: yScale,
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
    ".bench-stat-card{padding:1rem 1.1rem;border-radius:22px;background:var(--surface-solid);border:1px solid var(--border-pastel);box-shadow:0 6px 18px rgba(99,102,241,0.06);transition:transform 0.18s ease;}" +
    ".bench-stat-card:hover{transform:translateY(-2px);}" +
    ".bench-stat-card.is-iter{background:linear-gradient(135deg,var(--teal-tint),var(--surface-solid));}" +
    ".bench-stat-card.is-rek{background:linear-gradient(135deg,var(--indigo-tint),var(--surface-solid));}" +
    ".bench-stat-lbl{font-size:0.72rem;font-weight:700;color:var(--text-muted);text-transform:uppercase;letter-spacing:0.03em;}" +
    ".bench-stat-val{font-family:'JetBrains Mono',monospace;font-size:1.15rem;font-weight:700;margin-top:0.2rem;}" +
    ".bench-stat-sub{font-size:0.72rem;color:var(--text-muted);margin-top:0.2rem;}" +
    ".bench-chart-head{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:0.5rem;margin-bottom:0.65rem;}" +
    ".bench-insight-box{padding:1.15rem 1.3rem;border-radius:24px;background:linear-gradient(135deg,var(--teal-tint) 0%,var(--indigo-tint) 58%,var(--peach-soft) 100%);border:1.5px solid var(--border-pastel);box-shadow:0 8px 22px rgba(99,102,241,0.08);}" +
    ".bench-method-note{padding:0.8rem 1rem;border-radius:16px;background:rgba(255,255,255,0.72);border:1px dashed rgba(148,163,184,0.45);font-size:0.79rem;color:var(--text-muted);line-height:1.55;}" +
    "[data-theme='dark'] .bench-method-note{background:rgba(30,41,59,0.52);border-color:rgba(148,163,184,0.3);}" +
    ".bench-chart-toggle{display:inline-flex;gap:0.25rem;background:var(--surface-soft);padding:0.2rem;border-radius:999px;}" +
    ".bench-chart-toggle button{border:none;background:transparent;font-size:0.74rem;font-weight:700;padding:0.26rem 0.72rem;border-radius:999px;color:var(--text-muted);cursor:pointer;}" +
    ".bench-chart-toggle button.is-active{background:var(--surface-solid);color:var(--indigo-dark);box-shadow:0 2px 6px rgba(31,37,56,0.08);}" +
    /* Playful Kesimpulan Cepat (Rentang & Detail) */
    ".ks-card{padding:1.15rem 1.25rem;border-radius:24px;background:linear-gradient(135deg,#f0fdfa 0%,#eef2ff 54%,#fffbeb 100%);border:1.5px solid rgba(99,102,241,0.16);box-shadow:0 10px 26px rgba(99,102,241,0.08);}" +
    "[data-theme='dark'] .ks-card{background:linear-gradient(135deg,rgba(13,148,136,0.16) 0%,rgba(99,102,241,0.16) 54%,rgba(245,158,11,0.11) 100%);border-color:rgba(148,163,184,0.22);}" +
    ".ks-head{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:0.6rem;margin-bottom:0.9rem;}" +
    ".ks-title{display:flex;flex-wrap:wrap;align-items:center;gap:0.5rem;font-family:'Fredoka',sans-serif;font-weight:600;font-size:1.02rem;color:#0f172a;}" +
    "[data-theme='dark'] .ks-title{color:#f8fafc;}" +
    ".ks-range-pill{font-family:'Plus Jakarta Sans',sans-serif;font-size:0.74rem;font-weight:700;padding:0.24rem 0.65rem;border-radius:999px;background:rgba(255,255,255,0.85);color:#475569;border:1px solid rgba(148,163,184,0.28);}" +
    "[data-theme='dark'] .ks-range-pill{background:rgba(30,41,59,0.78);color:#cbd5e1;border-color:rgba(148,163,184,0.25);}" +
    ".ks-winner{font-size:0.76rem;font-weight:800;padding:0.32rem 0.8rem;border-radius:999px;letter-spacing:0.01em;}" +
    ".ks-winner.is-iter{background:#ccfbf1;color:#0f766e;}" +
    ".ks-winner.is-rek{background:#e0e7ff;color:#4338ca;}" +
    ".ks-winner.is-seri{background:#fef3c7;color:#b45309;}" +
    "[data-theme='dark'] .ks-winner.is-iter{background:rgba(20,184,166,0.22);color:#5eead4;}" +
    "[data-theme='dark'] .ks-winner.is-rek{background:rgba(99,102,241,0.26);color:#a5b4fc;}" +
    "[data-theme='dark'] .ks-winner.is-seri{background:rgba(245,158,11,0.22);color:#fcd34d;}" +
    ".ks-scores{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:0.65rem;margin-bottom:0.65rem;}" +
    ".ks-scores.is-duo{grid-template-columns:repeat(2,minmax(0,1fr));margin-bottom:0.75rem;}" +
    ".ks-stat{padding:0.7rem 0.9rem;border-radius:16px;background:rgba(255,255,255,0.86);border:1.5px solid rgba(148,163,184,0.18);display:flex;align-items:center;justify-content:space-between;gap:0.5rem;transition:transform 0.18s ease;}" +
    ".ks-stat:hover{transform:translateY(-2px);}" +
    ".ks-stat.is-crown-iter{border-color:#2dd4bf;box-shadow:0 6px 16px rgba(13,148,136,0.12);}" +
    ".ks-stat.is-crown-rek{border-color:#a5b4fc;box-shadow:0 6px 16px rgba(99,102,241,0.14);}" +
    "[data-theme='dark'] .ks-stat{background:rgba(15,23,42,0.56);border-color:rgba(148,163,184,0.2);}" +
    ".ks-stat-label{font-size:0.8rem;font-weight:700;color:#475569;display:flex;align-items:center;gap:0.35rem;}" +
    "[data-theme='dark'] .ks-stat-label{color:#cbd5e1;}" +
    ".ks-stat-val{font-family:'JetBrains Mono',monospace;font-size:1.02rem;font-weight:800;white-space:nowrap;}" +
    ".ks-stat.is-iter .ks-stat-val{color:#0d9488;}" +
    ".ks-stat.is-rek .ks-stat-val{color:#6366f1;}" +
    ".ks-stat.is-seri .ks-stat-val{color:#d97706;}" +
    "[data-theme='dark'] .ks-stat.is-iter .ks-stat-val{color:#2dd4bf;}" +
    "[data-theme='dark'] .ks-stat.is-rek .ks-stat-val{color:#a78bfa;}" +
    "[data-theme='dark'] .ks-stat.is-seri .ks-stat-val{color:#fbbf24;}" +
    ".ks-bar{height:9px;border-radius:999px;overflow:hidden;display:flex;background:rgba(148,163,184,0.22);margin-bottom:0.85rem;}" +
    ".ks-bar-iter{background:linear-gradient(90deg,#14b8a6,#2dd4bf);transition:width 0.35s ease;}" +
    ".ks-bar-rek{background:linear-gradient(90deg,#6366f1,#a78bfa);transition:width 0.35s ease;}" +
    ".ks-bar-seri{background:linear-gradient(90deg,#f59e0b,#fbbf24);transition:width 0.35s ease;}" +
    ".ks-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:0.65rem;}" +
    ".ks-mini{padding:0.8rem 0.95rem;border-radius:16px;background:rgba(255,255,255,0.8);border:1px solid rgba(148,163,184,0.18);font-size:0.83rem;line-height:1.5;color:#334155;}" +
    "[data-theme='dark'] .ks-mini{background:rgba(15,23,42,0.5);border-color:rgba(148,163,184,0.2);color:#e2e8f0;}" +
    ".ks-mini-title{font-weight:800;font-size:0.79rem;margin-bottom:0.3rem;color:#0f172a;display:flex;align-items:center;gap:0.35rem;}" +
    "[data-theme='dark'] .ks-mini-title{color:#f8fafc;}" +
    ".ks-bigo{display:inline-block;font-family:'JetBrains Mono',monospace;font-size:0.76rem;font-weight:700;padding:0.06rem 0.45rem;border-radius:8px;background:#e0e7ff;color:#4338ca;}" +
    "[data-theme='dark'] .ks-bigo{background:rgba(99,102,241,0.25);color:#c7d2fe;}" +
    ".ks-tip{margin-top:0.75rem;padding:0.6rem 0.85rem;border-radius:14px;background:rgba(255,255,255,0.72);border:1px dashed rgba(148,163,184,0.45);font-size:0.78rem;color:#475569;display:flex;flex-wrap:wrap;align-items:center;gap:0.45rem;}" +
    "[data-theme='dark'] .ks-tip{background:rgba(30,41,59,0.52);border-color:rgba(148,163,184,0.3);color:#cbd5e1;}" +
    ".ks-zero-badge{font-weight:700;padding:0.16rem 0.58rem;border-radius:999px;background:#fef3c7;color:#92400e;}" +
    "[data-theme='dark'] .ks-zero-badge{background:rgba(245,158,11,0.22);color:#fcd34d;}" +
    ".ks-valid-badge{display:inline-flex;align-items:center;gap:0.3rem;font-size:0.73rem;font-weight:800;padding:0.2rem 0.62rem;border-radius:999px;margin-right:0.45rem;}" +
    ".ks-valid-badge.is-ok{background:#ccfbf1;color:#0f766e;}" +
    ".ks-valid-badge.is-err{background:#fee2e2;color:#b91c1c;}" +
    "[data-theme='dark'] .ks-valid-badge.is-ok{background:rgba(20,184,166,0.22);color:#5eead4;}" +
    "[data-theme='dark'] .ks-valid-badge.is-err{background:rgba(239,68,68,0.22);color:#fca5a5;}" +
    /* Playful Trial Cards Grid (Detail) */
    ".ks-trials-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:0.65rem;}" +
    ".ks-trial-card{padding:0.82rem 0.95rem;border-radius:18px;background:var(--surface-solid);border:1px solid rgba(148,163,184,0.2);box-shadow:0 5px 14px rgba(15,23,42,0.04);display:flex;flex-direction:column;gap:0.42rem;}" +
    ".ks-trial-card.is-iter{border-left:4px solid #14b8a6;}" +
    ".ks-trial-card.is-rek{border-left:4px solid #6366f1;}" +
    ".ks-trial-card.is-seri{border-left:4px solid #f59e0b;}" +
    ".ks-trial-top{display:flex;align-items:center;justify-content:space-between;gap:0.5rem;flex-wrap:wrap;}" +
    ".ks-trial-num{font-family:'Fredoka',sans-serif;font-weight:600;font-size:0.88rem;color:var(--text-main);display:flex;align-items:center;gap:0.4rem;}" +
    ".ks-trial-times{display:flex;flex-wrap:wrap;align-items:center;gap:0.4rem;font-family:'JetBrains Mono',monospace;font-size:0.75rem;}" +
    ".ks-pill-iter{padding:0.14rem 0.48rem;border-radius:8px;background:#f0fdfa;color:#0f766e;font-weight:700;}" +
    ".ks-pill-rek{padding:0.14rem 0.48rem;border-radius:8px;background:#eef2ff;color:#4338ca;font-weight:700;}" +
    "[data-theme='dark'] .ks-pill-iter{background:rgba(20,184,166,0.18);color:#5eead4;}" +
    "[data-theme='dark'] .ks-pill-rek{background:rgba(99,102,241,0.2);color:#c7d2fe;}" +
    ".ks-trial-diff{font-size:0.74rem;color:var(--text-muted);font-weight:600;}" +
    ".ks-trial-note{font-size:0.78rem;color:var(--text-muted);line-height:1.45;}" +
    ".ks-sec-head{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:0.5rem;margin-bottom:0.65rem;}" +
    ".ks-sec-title{font-family:'Fredoka',sans-serif;font-weight:600;font-size:0.98rem;color:var(--text-main);margin:0;}" +
    ".ks-star-tag{font-size:0.68rem;font-weight:800;padding:0.12rem 0.46rem;border-radius:999px;background:#fef3c7;color:#92400e;margin-left:0.35rem;vertical-align:middle;}" +
    "[data-theme='dark'] .ks-star-tag{background:rgba(245,158,11,0.22);color:#fcd34d;}" +
    "@media (max-width:991.98px){.bench-cards-grid{grid-template-columns:repeat(2,minmax(0,1fr));}}" +
    "@media (max-width:720px){.ks-scores,.ks-scores.is-duo,.ks-grid,.ks-trials-grid{grid-template-columns:1fr;}}" +
    "@media (max-width:575.98px){.bench-cards-grid{grid-template-columns:1fr;}}";
  document.head.appendChild(style);
}

function bangunBenchmarkStudio() {
  const sec = document.getElementById("section-benchmark");
  if (!sec || document.getElementById("benchStudioControls")) return;
  suntikStyleBenchmarkStudio();
  pastikanChartTersedia();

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
        '<label class="form-label small fw-semibold">Ukuran</label>' +
        '<div class="form-control cute-input mono d-flex align-items-center justify-content-center text-muted" style="user-select:none;">0..n (2ⁿ)</div>' +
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

    '<div id="benchPanelRentang" class="d-none"></div>' +    '<div id="benchSubsetPreview" class="small text-muted mt-2" aria-live="polite"></div>';

  if (oldRow) {
    const panelRentang = controls.querySelector("#benchPanelRentang");
    panelRentang.appendChild(oldRow);
    const oldUlang = oldRow.querySelector("#benchUlang");
    if (oldUlang) {
      oldUlang.value = "0";
      oldUlang.min = "0";
      oldUlang.max = "5000000";
      oldUlang.title = "0 = kalibrasi otomatis oleh Go";
    }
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
      '<div class="d-inline-flex align-items-center gap-2 flex-wrap">' +
        '<div class="bench-chart-toggle" data-group="scale" role="group" aria-label="Skala sumbu Y">' +
          '<button type="button" class="is-active" data-cscale="linear">Linear</button>' +
          '<button type="button" data-cscale="logarithmic">Log10</button>' +
        '</div>' +
        '<div class="bench-chart-toggle" data-group="type" role="group" aria-label="Jenis grafik">' +
          '<button type="button" class="is-active" data-ctype="line">Line</button>' +
          '<button type="button" data-ctype="bar">Bar</button>' +
        '</div>' +
      '</div>';
    card.insertBefore(cHead, chartWrap);
    const logZeroNote = document.createElement("div");
    logZeroNote.id = "benchLogZeroNote";
    logZeroNote.className = "small text-warning fw-semibold mb-2 d-none";
    card.insertBefore(logZeroNote, chartWrap);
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
      perbaruiPreviewBenchmark();
    });
  });

  ["benchDetailN", "benchNAwal", "benchNAkhir"].forEach(function (id) {
    const inp = document.getElementById(id);
    if (inp) inp.addEventListener("input", perbaruiPreviewBenchmark);
  });
  perbaruiPreviewBenchmark();

  // Preset trials
  controls.querySelectorAll(".bench-preset-btn").forEach(function (btn) {
    btn.addEventListener("click", function () {
      controls.querySelectorAll(".bench-preset-btn").forEach(function (b) { b.classList.remove("is-active"); });
      this.classList.add("is-active");
      document.getElementById("benchTrials").value = this.dataset.trials;
    });
  });

  // Chart type toggle
  card.querySelectorAll('.bench-chart-toggle[data-group="type"] button').forEach(function (btn) {
    btn.addEventListener("click", function () {
      benchmarkChartType = this.dataset.ctype;
      card.querySelectorAll('.bench-chart-toggle[data-group="type"] button').forEach(function (b) { b.classList.remove("is-active"); });
      this.classList.add("is-active");
      if (benchmarkStudioMode === "percobaan" && lastBenchmarkDetail) {
        renderDetailChart(lastBenchmarkDetail);
      } else if (lastBenchmarkRows.length > 0) {
        renderBenchmarkChart(lastBenchmarkRows);
      }
    });
  });

  // Chart scale toggle (Linear / Log10)
  card.querySelectorAll('.bench-chart-toggle[data-group="scale"] button').forEach(function (btn) {
    btn.addEventListener("click", function () {
      benchmarkChartScale = this.dataset.cscale;
      card.querySelectorAll('.bench-chart-toggle[data-group="scale"] button').forEach(function (b) { b.classList.remove("is-active"); });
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

function tampilkanKesimpulanRentang(rows) {
  const detailArea = document.getElementById("benchDetailArea");
  const statsWrap = document.getElementById("benchStatsTableWrap");
  const conclWrap = document.getElementById("benchConclusionWrap");
  const trialsWrap = document.getElementById("benchTrialsAnalysisWrap");
  const methodNote = document.getElementById("benchMethodNote");

  if (!detailArea || !conclWrap || !rows || rows.length === 0) return;

  let menangIter = 0;
  let menangRek = 0;
  let seri = 0;
  let jumlahNol = 0;

  for (let i = 0; i < rows.length; i++) {
    const r = rows[i];
    if (r.lebih_cepat === "Iteratif") menangIter++;
    else if (r.lebih_cepat === "Rekursif") menangRek++;
    else seri++;

    if ((r.iteratif_us || 0) <= 0 && (r.rekursif_us || 0) <= 0) {
      jumlahNol++;
    }
  }

  const total = rows.length;
  const awal = rows[0];
  const akhir = rows[total - 1];
  const itAkhirNs = (akhir.iteratif_us || 0) * 1000;
  const rkAkhirNs = (akhir.rekursif_us || 0) * 1000;

  let kelasMenang = "is-seri";
  let teksMenang = "🤝 Skor Imbang";
  if (menangIter > menangRek) {
    kelasMenang = "is-iter";
    teksMenang = "🏆 Iteratif unggul " + menangIter + "/" + total + " titik";
  } else if (menangRek > menangIter) {
    kelasMenang = "is-rek";
    teksMenang = "🏆 Rekursif unggul " + menangRek + "/" + total + " titik";
  }

  let ringkasanAkhir = "";
  if (itAkhirNs <= 0 && rkAkhirNs <= 0) {
    ringkasanAkhir =
      'Kedua algoritma masih terbaca <strong>0.00 ns</strong>.<br>' +
      '<span style="opacity:0.86">→ Coba isi Pengulangan = 0 biar lebih presisi</span>';
  } else {
    const selisihAkhir = formatWaktuJS(Math.abs(rkAkhirNs - itAkhirNs));
    const pemenangAkhir =
      itAkhirNs < rkAkhirNs
        ? "Iteratif lebih cepat " + selisihAkhir
        : rkAkhirNs < itAkhirNs
          ? "Rekursif lebih cepat " + selisihAkhir
          : "Sama cepat (seri)";
    ringkasanAkhir =
      'Iteratif <strong class="mono">' + escapeHtmlBench(formatWaktuJS(itAkhirNs)) + '</strong> vs ' +
      'Rekursif <strong class="mono">' + escapeHtmlBench(formatWaktuJS(rkAkhirNs)) + '</strong><br>' +
      '<span style="opacity:0.9">→ ' + escapeHtmlBench(pemenangAkhir) + '</span>';
  }

  const persenIter = (menangIter / total) * 100;
  const persenRek = (menangRek / total) * 100;
  const persenSeri = (seri / total) * 100;

  const badgeNol =
    jumlahNol > 0
      ? '<span class="ks-zero-badge">⚡ ' + jumlahNol + ' titik 0.00 ns</span>'
      : "";

  detailArea.classList.remove("d-none");
  if (statsWrap) statsWrap.innerHTML = "";
  if (trialsWrap) trialsWrap.innerHTML = "";
  if (methodNote) {
    methodNote.innerHTML = "";
    methodNote.style.display = "none";
  }

  conclWrap.innerHTML =
    '<div class="ks-card">' +
      '<div class="ks-head">' +
        '<div class="ks-title">' +
          '<span>✨ Kesimpulan Cepat</span>' +
          '<span class="ks-range-pill">n = ' + escapeHtmlBench(awal.n) + '–' + escapeHtmlBench(akhir.n) + ' (semua ukuran 0..n)</span>' +
        '</div>' +
        '<span class="ks-winner ' + kelasMenang + '">' + escapeHtmlBench(teksMenang) + '</span>' +
      '</div>' +

      '<div class="ks-scores">' +
        '<div class="ks-stat is-iter">' +
          '<span class="ks-stat-label">🔁 Iteratif</span>' +
          '<span class="ks-stat-val">' + menangIter + ' <small style="font-size:0.7rem;font-weight:700;opacity:0.75">titik</small></span>' +
        '</div>' +
        '<div class="ks-stat is-rek">' +
          '<span class="ks-stat-label">🌿 Rekursif</span>' +
          '<span class="ks-stat-val">' + menangRek + ' <small style="font-size:0.7rem;font-weight:700;opacity:0.75">titik</small></span>' +
        '</div>' +
        '<div class="ks-stat is-seri">' +
          '<span class="ks-stat-label">⚖️ Seri</span>' +
          '<span class="ks-stat-val">' + seri + ' <small style="font-size:0.7rem;font-weight:700;opacity:0.75">titik</small></span>' +
        '</div>' +
      '</div>' +

      '<div class="ks-bar" aria-hidden="true">' +
        '<div class="ks-bar-iter" style="width:' + persenIter.toFixed(2) + '%"></div>' +
        '<div class="ks-bar-rek" style="width:' + persenRek.toFixed(2) + '%"></div>' +
        '<div class="ks-bar-seri" style="width:' + persenSeri.toFixed(2) + '%"></div>' +
      '</div>' +

      '<div class="ks-grid">' +
        '<div class="ks-mini">' +
          '<div class="ks-mini-title">🚀 Titik Terbesar (n = ' + escapeHtmlBench(akhir.n) + ', 2^' + escapeHtmlBench(akhir.n) + ' subset)</div>' +
          ringkasanAkhir +
        '</div>' +
        '<div class="ks-mini">' +
          '<div class="ks-mini-title">🧠 Kenapa Waktunya Berbeda?</div>' +
          'Pada kode aktual, iteratif memindai <code>n</code> elemen untuk membentuk ulang <code>idx</code> di setiap subset (<span class="ks-bigo">&Theta;(n · 2ⁿ)</span>; perubahan bit saja <span class="ks-bigo">&Theta;(2ⁿ)</span>), ' +
          'sedangkan rekursif memakai percabangan <em>include/exclude</em> (<span class="ks-bigo">&Theta;(2ⁿ)</span> dengan callback O(1); hingga <span class="ks-bigo">&Theta;(n · 2ⁿ)</span> bila callback membaca seluruh anggota). ' +
          'Karena itu selisih waktu antara keduanya dapat membesar seiring kenaikan <code>n</code>.' +
        '</div>' +
      '</div>' +

      '<div class="ks-tip">' +
        badgeNol +
        '<span>💡 <strong>Tips Akurasi:</strong> Set <strong>Pengulangan = 0</strong> (kalibrasi otomatis) atau cek tab <strong>Uji Percobaan Detail</strong> untuk mean, median, &amp; simpangan baku.</span>' +
      '</div>' +
    '</div>';
}

async function jalankanBenchmarkDetail() {
  if (isBenchmarkRunning) return;
  setBenchAlert("", "info");
  const n = Number(document.getElementById("benchDetailN").value);
  const trials = Number(document.getElementById("benchTrials").value);
  const ulang = Number(document.getElementById("benchInternalRepeat").value);

  if (!Number.isInteger(n) || n < 1 || n > 22) {
    setBenchAlert("Nilai n harus bilangan bulat antara 1 sampai 22.", "danger");
    return;
  }
  if (!Number.isInteger(trials) || trials < 1 || trials > 20) {
    setBenchAlert("Jumlah percobaan harus bilangan bulat antara 1 sampai 20.", "danger");
    return;
  }
  if (!Number.isInteger(ulang) || ulang < 0 || ulang > 5000000) {
    setBenchAlert("Ulang internal harus bilangan bulat antara 0 sampai 5.000.000.", "danger");
    return;
  }

  const loader = document.getElementById("benchLoadingBar");
  setBenchmarkButtonsDisabled(true);
  if (loader) loader.style.display = "block";

  try {
    const resp = await fetch("/api/benchmark", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        mode: "percobaan",
        n: n,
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
    setBenchmarkButtonsDisabled(false);
    if (loader) loader.style.display = "none";
  }
}

async function jalankanBenchmarkRentangAdaptif() {
  if (isBenchmarkRunning) return;
  setBenchAlert("", "info");
  const nAwal = Number(document.getElementById("benchNAwal").value);
  const nAkhir = Number(document.getElementById("benchNAkhir").value);
  const ulang = Number(document.getElementById("benchUlang").value);

  if (!Number.isInteger(nAwal) || !Number.isInteger(nAkhir) || nAwal < 1 || nAkhir > 22) {
    setBenchAlert("Rentang n harus bilangan bulat antara 1 sampai 22.", "danger");
    return;
  }
  if (nAwal > nAkhir) {
    setBenchAlert("Nilai n awal tidak boleh lebih besar dari n akhir.", "danger");
    return;
  }
  if (!Number.isInteger(ulang) || ulang < 0 || ulang > 5000000) {
    setBenchAlert("Ulang internal harus bilangan bulat antara 0 sampai 5.000.000.", "danger");
    return;
  }

  const loader = document.getElementById("benchLoadingBar");
  setBenchmarkButtonsDisabled(true);
  if (loader) loader.style.display = "block";

  try {
    const resp = await fetch("/api/benchmark", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ mode: "rentang", n_awal: nAwal, n_akhir: nAkhir, ulang_internal: ulang }),
    });
    const data = await resp.json();
    if (!resp.ok || data.error) {
      setBenchAlert(data.error || "Gagal menjalankan benchmark rentang.", "danger");
      return;
    }

    const rows = data.results || [];
    lastBenchmarkRows = rows;
    document.getElementById("benchSummaryCards").classList.add("d-none");
    document.getElementById("benchChartSubtitle").textContent = "Grafik Pertumbuhan Running Time (Mode Rentang n)";

    const thead = document.querySelector("#section-benchmark table thead tr");
    if (thead) {
      thead.innerHTML =
        "<th>n</th><th>Ukuran</th><th>Total Subset (2ⁿ)</th><th>Ulang Internal</th><th>Iteratif (avg)</th><th>Rekursif (avg)</th><th>Selisih</th><th>Lebih Cepat</th>";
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
        '<td class="mono">0..' + r.n + "</td>" +
        '<td class="mono">' + r.total_hasil.toLocaleString("id-ID") + "</td>" +
        '<td class="mono">' + (r.ulang || 0).toLocaleString("id-ID") + "×</td>" +
        '<td class="mono text-teal fw-semibold">' + escapeHtmlBench(r.iteratif_label || formatWaktuJS(r.iteratif_us * 1000)) + "</td>" +
        '<td class="mono text-indigo fw-semibold">' + escapeHtmlBench(r.rekursif_label || formatWaktuJS(r.rekursif_us * 1000)) + "</td>" +
        '<td class="mono">' + escapeHtmlBench(r.selisih_label || formatWaktuJS(r.selisih_us * 1000)) + "</td>" +
        "<td>" + badge + "</td>";
      tbody.appendChild(tr);
    }

    renderBenchmarkChart(rows);
    tampilkanKesimpulanRentang(rows);
  } catch (err) {
    setBenchAlert("Gagal menghubungi server Go. Pastikan go run main.go aktif.", "danger");
  } finally {
    setBenchmarkButtonsDisabled(false);
    if (loader) loader.style.display = "none";
  }
}

function tampilkanHasilDetail(detail) {
  const stI = detail.stat_iteratif;
  const stR = detail.stat_rekursif;
  const ks = detail.kesimpulan;

  // Hitung skor menang tiap percobaan untuk badge & bar
  let winIter = 0;
  let winRek = 0;
  let winSeri = 0;
  for (let i = 0; i < detail.trials.length; i++) {
    if (detail.trials[i].lebih_cepat === "Iteratif") winIter++;
    else if (detail.trials[i].lebih_cepat === "Rekursif") winRek++;
    else winSeri++;
  }
  const totalTrials = detail.trials.length || 1;

  // 1. Comparison Cards
  const cardsBox = document.getElementById("benchSummaryCards");
  cardsBox.classList.remove("d-none");
  cardsBox.innerHTML =
    '<div class="bench-stat-card is-iter">' +
      '<div class="bench-stat-lbl">🔁 Mean Iteratif</div>' +
      '<div class="bench-stat-val text-teal">' + escapeHtmlBench(stI.mean_label) + '</div>' +
      '<div class="bench-stat-sub">Min ' + escapeHtmlBench(stI.min_label) + ' • Max ' + escapeHtmlBench(stI.max_label) + '</div>' +
    '</div>' +
    '<div class="bench-stat-card is-rek">' +
      '<div class="bench-stat-lbl">🌿 Mean Rekursif</div>' +
      '<div class="bench-stat-val text-indigo">' + escapeHtmlBench(stR.mean_label) + '</div>' +
      '<div class="bench-stat-sub">Min ' + escapeHtmlBench(stR.min_label) + ' • Max ' + escapeHtmlBench(stR.max_label) + '</div>' +
    '</div>' +
    '<div class="bench-stat-card is-iter">' +
      '<div class="bench-stat-lbl">⭐ Median Iteratif</div>' +
      '<div class="bench-stat-val text-teal">' + escapeHtmlBench(stI.median_label) + '</div>' +
      '<div class="bench-stat-sub">Std Dev ' + escapeHtmlBench(stI.stddev_label) + '</div>' +
    '</div>' +
    '<div class="bench-stat-card is-rek">' +
      '<div class="bench-stat-lbl">⭐ Median Rekursif</div>' +
      '<div class="bench-stat-val text-indigo">' + escapeHtmlBench(stR.median_label) + '</div>' +
      '<div class="bench-stat-sub">Std Dev ' + escapeHtmlBench(stR.stddev_label) + '</div>' +
    '</div>';

  // 2. Subtitle & Chart
  document.getElementById("benchChartSubtitle").textContent =
    "n = " + detail.n + " → 2^" + detail.n + " = " + detail.total_hasil.toLocaleString("id-ID") + " subset" +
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
    '<div class="ks-sec-head">' +
      '<h4 class="ks-sec-title">📊 Statistik Keseluruhan</h4>' +
      '<span class="ks-range-pill">' + detail.jumlah_percobaan + ' percobaan • ' + escapeHtmlBench(detail.mode_kalibrasi) + '</span>' +
    '</div>' +
    '<div class="table-responsive table-shell">' +
      '<table class="table align-middle mb-0 lab-table">' +
        '<thead><tr><th>Metrik Statistik</th><th>🔁 Iteratif</th><th>🌿 Rekursif</th></tr></thead>' +
        '<tbody>' +
          '<tr><td><strong>Rata-rata (Mean)</strong></td><td class="mono text-teal">' + escapeHtmlBench(stI.mean_label) + '</td><td class="mono text-indigo">' + escapeHtmlBench(stR.mean_label) + '</td></tr>' +
          '<tr><td><strong>Median</strong><span class="ks-star-tag">Acuan Utama</span></td><td class="mono text-teal fw-bold">' + escapeHtmlBench(stI.median_label) + '</td><td class="mono text-indigo fw-bold">' + escapeHtmlBench(stR.median_label) + '</td></tr>' +
          '<tr><td><strong>Tercepat (Min)</strong></td><td class="mono">' + escapeHtmlBench(stI.min_label) + '</td><td class="mono">' + escapeHtmlBench(stR.min_label) + '</td></tr>' +
          '<tr><td><strong>Terlambat (Max)</strong></td><td class="mono">' + escapeHtmlBench(stI.max_label) + '</td><td class="mono">' + escapeHtmlBench(stR.max_label) + '</td></tr>' +
          '<tr><td><strong>Simpangan Baku (Std Dev)</strong></td><td class="mono">' + escapeHtmlBench(stI.stddev_label) + '</td><td class="mono">' + escapeHtmlBench(stR.stddev_label) + '</td></tr>' +
        '</tbody>' +
      '</table>' +
    '</div>';

  const isIterWin = ks.pemenang_median === "Iteratif";
  const isRekWin = ks.pemenang_median === "Rekursif";
  const kelasWinner = isIterWin ? "is-iter" : isRekWin ? "is-rek" : "is-seri";
  const teksWinner = isIterWin
    ? "🏆 Median Iteratif lebih cepat"
    : isRekWin
      ? "🏆 Median Rekursif lebih cepat"
      : "🤝 Median Seri";

  document.getElementById("benchConclusionWrap").innerHTML =
    '<div class="ks-card">' +
      '<div class="ks-head">' +
        '<div class="ks-title">' +
          '<span>✨ Kesimpulan Cepat</span>' +
          '<span class="ks-range-pill">n = ' + escapeHtmlBench(detail.n) + ' → 2^' + escapeHtmlBench(detail.n) + ' = ' + detail.total_hasil.toLocaleString("id-ID") + ' subset</span>' +
        '</div>' +
        '<span class="ks-winner ' + kelasWinner + '">' + teksWinner + '</span>' +
      '</div>' +

      '<div class="ks-scores is-duo">' +
        '<div class="ks-stat is-iter ' + (isIterWin ? "is-crown-iter" : "") + '">' +
          '<span class="ks-stat-label">' + (isIterWin ? "🏆 " : "🔁 ") + 'Median Iteratif</span>' +
          '<span class="ks-stat-val">' + escapeHtmlBench(stI.median_label) + '</span>' +
        '</div>' +
        '<div class="ks-stat is-rek ' + (isRekWin ? "is-crown-rek" : "") + '">' +
          '<span class="ks-stat-label">' + (isRekWin ? "🏆 " : "🌿 ") + 'Median Rekursif</span>' +
          '<span class="ks-stat-val">' + escapeHtmlBench(stR.median_label) + '</span>' +
        '</div>' +
      '</div>' +

      '<div class="ks-bar" aria-hidden="true">' +
        '<div class="ks-bar-iter" style="width:' + ((winIter / totalTrials) * 100).toFixed(2) + '%"></div>' +
        '<div class="ks-bar-rek" style="width:' + ((winRek / totalTrials) * 100).toFixed(2) + '%"></div>' +
        '<div class="ks-bar-seri" style="width:' + ((winSeri / totalTrials) * 100).toFixed(2) + '%"></div>' +
      '</div>' +

      '<div class="ks-grid">' +
        '<div class="ks-mini">' +
          '<div class="ks-mini-title">📌 Inti Hasil (' + winIter + 'I • ' + winRek + 'R • ' + winSeri + 'S)</div>' +
          escapeHtmlBench(ks.teks_kesimpulan) +
        '</div>' +
        '<div class="ks-mini">' +
          '<div class="ks-mini-title">🧠 Hubungan Big-O</div>' +
          escapeHtmlBench(ks.catatan_teori) +
        '</div>' +
      '</div>' +
    '</div>';

  let trialHtml =
    '<div class="ks-sec-head">' +
      '<h4 class="ks-sec-title">🔍 Analisis Setiap Percobaan</h4>' +
      '<span class="ks-range-pill">' + winIter + ' Iteratif • ' + winRek + ' Rekursif • ' + winSeri + ' Seri</span>' +
    '</div>' +
    '<div class="ks-trials-grid">';

  for (let i = 0; i < detail.trials.length; i++) {
    const t = detail.trials[i];
    const tClass = t.lebih_cepat === "Iteratif" ? "is-iter" : t.lebih_cepat === "Rekursif" ? "is-rek" : "is-seri";
    const tBadge =
      t.lebih_cepat === "Iteratif"
        ? '<span class="badge-iteratif">🏆 Iteratif</span>'
        : t.lebih_cepat === "Rekursif"
          ? '<span class="badge-rekursif">⚡ Rekursif</span>'
          : '<span class="badge-seri">🤝 Seri</span>';

    trialHtml +=
      '<div class="ks-trial-card ' + tClass + '">' +
        '<div class="ks-trial-top">' +
          '<div class="ks-trial-num"><span>Percobaan #' + t.percobaan + '</span><span class="ks-range-pill" style="font-size:0.66rem;padding:0.12rem 0.45rem">' + escapeHtmlBench(t.urutan) + '</span></div>' +
          tBadge +
        '</div>' +
        '<div class="ks-trial-times">' +
          '<span class="ks-pill-iter">I: ' + escapeHtmlBench(t.iteratif_label) + '</span>' +
          '<span class="ks-pill-rek">R: ' + escapeHtmlBench(t.rekursif_label) + '</span>' +
          '<span class="ks-trial-diff">Δ ' + escapeHtmlBench(t.selisih_label) + ' (' + t.selisih_persen.toFixed(1) + '%)</span>' +
        '</div>' +
        '<div class="ks-trial-note">' + escapeHtmlBench(t.analisis) + '</div>' +
      '</div>';
  }
  trialHtml += '</div>';
  document.getElementById("benchTrialsAnalysisWrap").innerHTML = trialHtml;

  const methodNote = document.getElementById("benchMethodNote");
  methodNote.style.display = "";
  methodNote.innerHTML =
    (detail.validitas_hasil
      ? '<span class="ks-valid-badge is-ok">✅ Validitas Cocok (' + detail.total_hasil.toLocaleString("id-ID") + ')</span>'
      : '<span class="ks-valid-badge is-err">⚠️ Jumlah Kombinasi Tidak Cocok</span>') +
    '<strong>Metodologi:</strong> ' + escapeHtmlBench(ks.catatan_metode);
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", bangunBenchmarkStudio);
} else {
  bangunBenchmarkStudio();
}