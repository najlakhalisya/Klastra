/* =========================================================
   Klastra — Interaksi UI/UX, Navigasi, Modal & API Go
   Catatan: Tidak ada implementasi algoritma di file ini.
   ========================================================= */

const PAGE_TITLES = {
  beranda: "Beranda",
  dataset: "Dataset Mahasiswa",
  simulasi: "Simulasi Kombinasi",
  visualisasi: "Visualisasi Langkah",
  benchmark: "Benchmark & Grafik",
  analisis: "Analisis & Info",
};

const datasetState = {
  sumber: "",
  namaFile: "",
  mode: "berurutan",
  headers: [],
  rows: [],
  rowNumbers: [],
  totalBaris: 0,
  selectedIndices: [],
};

// Map deskriptif: Student ID -> seluruh atribut asli CSV (tidak memengaruhi algoritma)
let memberDetailsMap = {};

function tampilkanToast(pesan, tipe) {
  const wrap = document.getElementById("toastContainer");
  if (!wrap) return;
  const el = document.createElement("div");
  el.className = "klastra-toast" + (tipe ? " " + tipe : "");
  el.textContent = pesan;
  wrap.appendChild(el);
  setTimeout(function () {
    el.style.opacity = "0";
    el.style.transform = "translateY(10px)";
    setTimeout(function () {
      el.remove();
    }, 260);
  }, 2600);
}

function luncurkanKonfeti() {
  const layer = document.getElementById("confettiLayer");
  if (!layer) return;

  const warna = ["#2dd4bf", "#a78bfa", "#f9a8d4", "#fde68a", "#67e8f9"];
  for (let i = 0; i < 22; i++) {
    const piece = document.createElement("span");
    piece.className = "confetti-piece";
    piece.style.left = Math.random() * 100 + "%";
    piece.style.backgroundColor = warna[i % warna.length];
    piece.style.animationDuration = 1.1 + Math.random() * 1.0 + "s";
    piece.style.animationDelay = Math.random() * 0.2 + "s";
    layer.appendChild(piece);
    setTimeout(function () {
      piece.remove();
    }, 2300);
  }
}

function setEkspresiMaskot(emoji, bouncing) {
  const el = document.getElementById("simMascot");
  if (!el) return;
  el.textContent = emoji;
  el.classList.toggle("bounce", Boolean(bouncing));
}

function terapkanTema(mode) {
  const html = document.documentElement;
  const icon = document.getElementById("themeIcon");
  html.setAttribute("data-theme", mode);
  if (icon) {
    icon.className = mode === "dark" ? "bi bi-sun-fill" : "bi bi-moon-stars-fill";
  }
  try {
    localStorage.setItem("klastra-theme", mode);
  } catch (e) {}
  if (typeof lastBenchmarkRows !== "undefined" && lastBenchmarkRows.length > 0) {
    renderBenchmarkChart(lastBenchmarkRows);
  }
}

function toggleTheme() {
  const modeSekarang = document.documentElement.getAttribute("data-theme");
  const modeBaru = modeSekarang === "dark" ? "light" : "dark";
  terapkanTema(modeBaru);
  tampilkanToast(modeBaru === "dark" ? "🌙 Dark mode aktif" : "☀️ Light mode aktif", "is-indigo");
}

function bukaHalaman(targetId) {
  const sections = document.querySelectorAll(".page-section");
  const navButtons = document.querySelectorAll(".nav-item[data-target]");
  const pageTitle = document.getElementById("pageTitle");

  for (let i = 0; i < sections.length; i++) {
    sections[i].classList.toggle("active", sections[i].id === "section-" + targetId);
  }
  for (let i = 0; i < navButtons.length; i++) {
    navButtons[i].classList.toggle("active", navButtons[i].dataset.target === targetId);
  }
  if (pageTitle && PAGE_TITLES[targetId]) {
    pageTitle.textContent = PAGE_TITLES[targetId];
  }

  tutupSidebarMobile();
  aktifkanScrollReveal();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function tutupSidebarMobile() {
  const drawer = document.getElementById("mobileDrawer");
  const overlay = document.getElementById("sidebarOverlay");
  if (drawer) drawer.classList.remove("open");
  if (overlay) overlay.classList.remove("show");
}

function aktifkanScrollReveal() {
  const items = document.querySelectorAll(".page-section.active .reveal");
  if (!("IntersectionObserver" in window)) {
    items.forEach(function (el) {
      el.classList.add("visible");
    });
    return;
  }
  const obs = new IntersectionObserver(
    function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("visible");
          obs.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.08 }
  );
  items.forEach(function (el) {
    obs.observe(el);
  });
}

function formatIdSiswa(indexLokal) {
  const nomorAsli =
    datasetState.rowNumbers && datasetState.rowNumbers[indexLokal]
      ? datasetState.rowNumbers[indexLokal]
      : indexLokal + 1;
  return "Student " + String(nomorAsli).padStart(3, "0");
}

function formatKapitalisasi(teks) {
  const bersih = String(teks || "-").trim();
  if (!bersih || bersih === "-") return "-";
  return bersih.charAt(0).toUpperCase() + bersih.slice(1);
}

async function muatDatasetDariGo(modeOpsional, jumlahOpsional) {
  const badgeTop = document.getElementById("activeDatasetBadge");
  const modeSelect = document.getElementById("datasetModeSelect");
  const countInput = document.getElementById("datasetCountInput");

  const mode = modeOpsional || (modeSelect ? modeSelect.value : "berurutan");
  const rawJumlah =
    jumlahOpsional !== undefined ? jumlahOpsional : countInput ? Number(countInput.value) : 10;
  const jumlah = Number.isInteger(rawJumlah) && rawJumlah >= 1 ? rawJumlah : 10;

  if (countInput) countInput.value = jumlah;

  try {
    const url =
      "/api/dataset?mode=" + encodeURIComponent(mode) + "&jumlah=" + encodeURIComponent(jumlah);
    const response = await fetch(url);
    const data = await response.json();

    if (!response.ok || data.error) {
      tampilkanToast(data.error || "Gagal memuat dataset dari server Go.", "is-error");
      return;
    }

    datasetState.sumber = data.sumber || "DATA DEMO";
    datasetState.namaFile = data.nama_file || "-";
    datasetState.mode = data.mode || mode;
    datasetState.headers = data.headers || [];
    datasetState.rows = data.rows || [];
    datasetState.rowNumbers = data.row_numbers || [];
    datasetState.totalBaris = data.total_baris || 0;

    // Pilih seluruh baris yang baru dimuat sesuai angka Jumlah Data dari pengguna
    datasetState.selectedIndices = [];
    for (let i = 0; i < datasetState.rows.length; i++) {
      datasetState.selectedIndices.push(i);
    }

    renderDatasetUI();
  } catch (err) {
    if (badgeTop) {
      badgeTop.innerHTML =
        '<i class="bi bi-exclamation-triangle"></i> <span>Gagal memuat API Go</span>';
    }
    tampilkanToast("Gagal memuat dataset dari server Go.", "is-error");
  }
}

function renderDatasetUI() {
  const badgeSumber = document.getElementById("datasetSourceBadge");
  const badgeTop = document.getElementById("activeDatasetBadge");
  const fileEl = document.getElementById("datasetFileName");
  const sourceInfoEl = document.getElementById("datasetSourceInfo");
  const modeLabelEl = document.getElementById("datasetModeLabel");
  const rowEl = document.getElementById("datasetRowCount");
  const colEl = document.getElementById("datasetColCount");
  const selEl = document.getElementById("datasetSelectedCount");
  const colList = document.getElementById("datasetColumnsList");
  const thead = document.getElementById("datasetTableHead");
  const tbody = document.getElementById("datasetTableBody");
  const note = document.getElementById("datasetNote");

  const isDemo = datasetState.sumber === "DATA DEMO";
  const labelMode = datasetState.mode === "acak" ? "Acak (Fisher-Yates)" : "Berurutan";

  if (badgeSumber) {
    badgeSumber.textContent = (isDemo ? "🧪 " : "📁 ") + datasetState.sumber;
    badgeSumber.className = isDemo ? "badge-demo" : "badge-iteratif";
  }
  if (badgeTop) {
    badgeTop.innerHTML =
      (isDemo ? "🧪 " : "📊 ") +
      "<span>" + datasetState.sumber + " • " + datasetState.totalBaris + " baris</span>";
  }

  if (fileEl) fileEl.textContent = datasetState.namaFile;
  if (sourceInfoEl) {
    sourceInfoEl.textContent = isDemo
      ? "Data fallback internal (CSV tidak ditemukan)"
      : "Sumber: static/data/" + datasetState.namaFile;
  }
  if (modeLabelEl) modeLabelEl.textContent = labelMode;
  if (rowEl) rowEl.textContent = datasetState.totalBaris;
  if (colEl) colEl.textContent = datasetState.headers.length;
  if (selEl) selEl.textContent = datasetState.selectedIndices.length;

  if (colList) {
    colList.innerHTML = "";
    for (let i = 0; i < datasetState.headers.length; i++) {
      const chip = document.createElement("span");
      chip.className = "col-chip mono";
      chip.textContent = "✦ " + datasetState.headers[i];
      colList.appendChild(chip);
    }
  }

  if (thead) {
    thead.innerHTML = "";
    const tr = document.createElement("tr");

    const thPilih = document.createElement("th");
    thPilih.textContent = "Pilih";
    tr.appendChild(thPilih);

    const thId = document.createElement("th");
    thId.textContent = "Student ID";
    tr.appendChild(thId);

    for (let i = 0; i < datasetState.headers.length; i++) {
      const th = document.createElement("th");
      th.textContent = datasetState.headers[i];
      tr.appendChild(th);
    }
    thead.appendChild(tr);
  }

  if (tbody) {
    tbody.innerHTML = "";
    for (let r = 0; r < datasetState.rows.length; r++) {
      const tr = document.createElement("tr");
      const aktif = datasetState.selectedIndices.indexOf(r) !== -1;
      if (aktif) tr.classList.add("row-selected");

      const tdCb = document.createElement("td");
      const cb = document.createElement("input");
      cb.type = "checkbox";
      cb.className = "form-check-input";
      cb.checked = aktif;
      cb.dataset.index = r;
      cb.addEventListener("change", function () {
        const idx = Number(this.dataset.index);
        if (this.checked) {
          if (datasetState.selectedIndices.indexOf(idx) === -1) {
            datasetState.selectedIndices.push(idx);
          }
        } else {
          datasetState.selectedIndices = datasetState.selectedIndices.filter(function (v) {
            return v !== idx;
          });
        }
        renderDatasetUI();
      });
      tdCb.appendChild(cb);
      tr.appendChild(tdCb);

      const tdId = document.createElement("td");
      tdId.className = "mono text-muted fw-semibold text-nowrap";
      tdId.textContent = formatIdSiswa(r);
      tr.appendChild(tdId);

      for (let c = 0; c < datasetState.headers.length; c++) {
        const td = document.createElement("td");
        td.textContent =
          datasetState.rows[r][c] !== undefined ? datasetState.rows[r][c] : "-";
        tr.appendChild(td);
      }
      tbody.appendChild(tr);
    }
  }

  if (note) {
    note.textContent =
      "Menampilkan " +
      datasetState.rows.length +
      " dari " +
      datasetState.totalBaris +
      " baris (" +
      labelMode +
      ").";
  }

  const simN = document.getElementById("simN");
  if (simN && datasetState.selectedIndices.length > 0) {
    simN.value = Math.min(datasetState.selectedIndices.length, 12);
  }
}

// Mengembalikan hanya daftar Student ID untuk algoritma kombinasi
// sekaligus menyimpan seluruh atribut asli CSV ke memberDetailsMap (deskriptif).
function siapkanAnggotaSimulasi(n) {
  const ids = [];
  memberDetailsMap = {};
  const dariTerpilih = Math.min(n, datasetState.selectedIndices.length);

  for (let i = 0; i < dariTerpilih; i++) {
    const idx = datasetState.selectedIndices[i];
    const row = datasetState.rows[idx] || [];
    const studentId = formatIdSiswa(idx);
    const nomorBarisAsli =
      datasetState.rowNumbers && datasetState.rowNumbers[idx]
        ? datasetState.rowNumbers[idx]
        : idx + 1;

    ids.push(studentId);
    memberDetailsMap[studentId] = {
      id: studentId,
      rowNumber: nomorBarisAsli,
      headers: datasetState.headers.slice(),
      row: row.slice(),
      gender: row.length >= 1 ? formatKapitalisasi(row[0]) : "-",
      race: row.length >= 2 ? formatKapitalisasi(row[1]) : "-",
      mathScore: row.length >= 6 ? String(row[5]) : "-",
    };
  }

  return ids;
}

// Helper kompatibel jika trace.js memanggil ambilLabelMahasiswa
function ambilLabelMahasiswa(n) {
  return siapkanAnggotaSimulasi(n);
}

function bukaModalDetailSiswa(studentId) {
  const detail = memberDetailsMap[studentId];
  const modalEl = document.getElementById("studentDetailModal");
  const titleEl = document.getElementById("studentDetailTitle");
  const subtitleEl = document.getElementById("studentDetailSubtitle");
  const bodyEl = document.getElementById("studentDetailBody");
  if (!detail || !modalEl || !bodyEl) return;

  if (titleEl) titleEl.textContent = detail.id;
  if (subtitleEl) {
    subtitleEl.textContent =
      detail.id +
      " adalah identitas tampilan sintetis untuk baris data asli #" +
      detail.rowNumber +
      " pada " +
      (datasetState.namaFile || "dataset") +
      ". Seluruh atribut di bawah berasal langsung dari CSV.";
  }

  bodyEl.innerHTML = "";
  const totalKolom = Math.max(detail.headers.length, detail.row.length);
  for (let i = 0; i < totalKolom; i++) {
    const headerNama = String(detail.headers[i] || "Kolom " + (i + 1));
    const isScore = headerNama.toLowerCase().indexOf("score") !== -1;

    const item = document.createElement("div");
    item.className = "sd-item" + (isScore ? " is-score" : "");

    const lbl = document.createElement("span");
    lbl.className = "sd-label";
    lbl.textContent = headerNama;

    const val = document.createElement("span");
    val.className = "sd-value" + (isScore ? " mono" : "");
    val.textContent =
      detail.row[i] !== undefined ? formatKapitalisasi(detail.row[i]) : "-";

    item.appendChild(lbl);
    item.appendChild(val);
    bodyEl.appendChild(item);
  }

  if (typeof bootstrap !== "undefined") {
    const modal = bootstrap.Modal.getOrCreateInstance(modalEl);
    modal.show();
  }
}

function tampilkanAlert(id, teks, tipe) {
  const el = document.getElementById(id);
  if (!el) return;
  el.className = "alert alert-" + tipe + " py-2 px-3 small mb-0 rounded-4";
  el.textContent = teks;
  el.style.display = "block";
}

function sembunyikanAlert(id) {
  const el = document.getElementById(id);
  if (el) el.style.display = "none";
}

function formatDurasiSimulasi(durationUs, durationNs) {
  if (typeof durationNs === "number" && durationNs <= 0) {
    return "0.00 ns";
  }
  if (typeof durationNs === "number" && durationNs < 1000) {
    return durationNs.toFixed(2) + " ns";
  }
  if (typeof durationUs === "number" && durationUs >= 1000000) {
    return (durationUs / 1000000).toFixed(2) + " s";
  }
  if (typeof durationUs === "number" && durationUs >= 1000) {
    return (durationUs / 1000).toFixed(2) + " ms";
  }
  if (typeof durationUs === "number") {
    return durationUs.toFixed(2) + " µs";
  }
  return "0.00 ns";
}

function buatKartuAnggotaMini(studentId) {
  const info = memberDetailsMap[studentId];
  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "member-pill-btn";
  btn.title = "Klik untuk melihat seluruh 8 atribut CSV " + studentId;
  btn.addEventListener("click", function () {
    bukaModalDetailSiswa(studentId);
  });

  // Avatar dot pastel berdasarkan gender (deskriptif saja)
  const avatar = document.createElement("span");
  const genderLower = info ? String(info.gender).toLowerCase() : "";
  if (genderLower === "female") {
    avatar.className = "member-avatar-dot is-female";
    avatar.innerHTML = '<i class="bi bi-person-fill"></i>';
  } else if (genderLower === "male") {
    avatar.className = "member-avatar-dot is-male";
    avatar.innerHTML = '<i class="bi bi-person-fill"></i>';
  } else {
    avatar.className = "member-avatar-dot is-other";
    avatar.innerHTML = '<i class="bi bi-person-fill"></i>';
  }
  btn.appendChild(avatar);

  const body = document.createElement("span");
  body.className = "member-card-body";

  const idEl = document.createElement("span");
  idEl.className = "member-pill-id";
  idEl.textContent = studentId;
  body.appendChild(idEl);

  if (info) {
    const subEl = document.createElement("span");
    subEl.className = "member-pill-sub";
    subEl.textContent = info.gender + " · Math " + info.mathScore;
    body.appendChild(subEl);
  }
  btn.appendChild(body);

  const arrow = document.createElement("i");
  arrow.className = "bi bi-chevron-right member-pill-arrow";
  arrow.setAttribute("aria-hidden", "true");
  btn.appendChild(arrow);

  return btn;
}

async function jalankanSimulasi() {
  sembunyikanAlert("simAlert");
  const approach = document.getElementById("algoSelect").value;
  const rawN = document.getElementById("simN").value.trim();
  const rawK = document.getElementById("simK").value.trim();
  const n = Number(rawN);
  const k = Number(rawK);
  const container = document.getElementById("simResultsContainer");
  const totalBanner = document.getElementById("simTotalBanner");

  if (rawN === "" || !Number.isInteger(n) || n < 0 || n > 12) {
    tampilkanAlert(
      "simAlert",
      "Jumlah mahasiswa (n) harus bilangan bulat antara 0 sampai 12.",
      "danger"
    );
    tampilkanToast("Input n tidak valid (bilangan bulat 0–12).", "is-error");
    return;
  }
  if (rawK === "" || !Number.isInteger(k) || k < 0 || k > n) {
    tampilkanAlert(
      "simAlert",
      "Nilai k harus bilangan bulat antara 0 sampai n.",
      "danger"
    );
    tampilkanToast("Input k tidak valid (0 ≤ k ≤ n).", "is-error");
    return;
  }

  const items = siapkanAnggotaSimulasi(n);
  if (items.length < n) {
    tampilkanAlert(
      "simAlert",
      "Data terpilih di halaman Dataset baru " +
        items.length +
        " baris. Pilih minimal " +
        n +
        " baris terlebih dahulu.",
      "warning"
    );
    tampilkanToast("Jumlah baris dataset terpilih belum cukup.", "is-error");
    return;
  }

  setEkspresiMaskot("🤔", true);
  container.innerHTML =
    '<div class="cute-loader w-100"><div class="loader-dots"><span></span><span></span><span></span></div>' +
    '<span class="small fw-semibold">Sedang menyusun kombinasi di Go...</span></div>';

  try {
    const response = await fetch("/api/simulate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        approach: approach,
        items: items,
        k: k,
      }),
    });
    const data = await response.json();

    if (!response.ok || data.error) {
      setEkspresiMaskot("😅", false);
      tampilkanAlert(
        "simAlert",
        data.error || "Terjadi kesalahan saat simulasi.",
        "danger"
      );
      return;
    }

    const isRek = data.approach === "rekursif";
    const badge = document.getElementById("simBadge");
    if (badge) {
      badge.textContent = isRek ? "🌳 Rekursif" : "🔁 Iteratif";
      badge.className = isRek ? "badge-rekursif" : "badge-iteratif";
    }

    if (totalBanner) {
      totalBanner.textContent =
        data.count.toLocaleString("id-ID") +
        " kombinasi ditemukan" +
        (data.truncated
          ? " · tampil " + data.shown + " pertama"
          : "");
    }

    document.getElementById("simMetricNK").textContent =
      "(" + data.n + ", " + data.k + ")";
    document.getElementById("simMetricCount").textContent =
      data.count.toLocaleString("id-ID");
    document.getElementById("simMetricTime").textContent = formatDurasiSimulasi(
      data.duration_us,
      data.duration_ns
    );
    document.getElementById("simMetricAlgo").textContent = isRek
      ? "Rekursif"
      : "Iteratif";

    container.innerHTML = "";
    for (let i = 0; i < data.results.length; i++) {
      const group = data.results[i] || [];

      const card = document.createElement("div");
      card.className = "combo-card" + (isRek ? " is-rek" : "");
      card.style.animationDelay = Math.min(i * 18, 420) + "ms";

      const head = document.createElement("div");
      head.className = "combo-card-head";

      const num = document.createElement("span");
      num.className = "combo-group-badge" + (isRek ? " is-rek" : "");
      num.textContent = "GROUP #" + (i + 1);
      head.appendChild(num);

      const countTag = document.createElement("span");
      countTag.className = "combo-group-count";
      countTag.textContent = group.length + " anggota";
      head.appendChild(countTag);

      card.appendChild(head);

      const membersWrap = document.createElement("div");
      membersWrap.className = "combo-members";

      if (group.length === 0) {
        const emptyTag = document.createElement("span");
        emptyTag.className = "small text-muted mono";
        emptyTag.textContent = "[] (kelompok kosong)";
        membersWrap.appendChild(emptyTag);
      } else {
        for (let m = 0; m < group.length; m++) {
          membersWrap.appendChild(buatKartuAnggotaMini(group[m]));
        }
      }

      card.appendChild(membersWrap);
      container.appendChild(card);
    }

    setEkspresiMaskot("🥳", false);
    luncurkanKonfeti();
    tampilkanToast(
      "✨ Simulasi selesai: " +
        data.count.toLocaleString("id-ID") +
        " kombinasi ditemukan!"
    );

    if (data.truncated) {
      tampilkanAlert(
        "simAlert",
        "Total kombinasi sebenarnya adalah " +
          data.count.toLocaleString("id-ID") +
          ". Menampilkan " +
          data.shown +
          " kelompok pertama agar browser tetap ringan.",
        "warning"
      );
    }
  } catch (err) {
    setEkspresiMaskot("😵", false);
    tampilkanAlert(
      "simAlert",
      "Gagal menghubungi server Go. Pastikan go run main.go aktif.",
      "danger"
    );
    tampilkanToast("Gagal menghubungi server Go.", "is-error");
  }
}

function resetSimulasi() {
  sembunyikanAlert("simAlert");
  setEkspresiMaskot("😊", false);
  const totalBanner = document.getElementById("simTotalBanner");
  if (totalBanner) totalBanner.textContent = "Belum ada simulasi dijalankan";

  document.getElementById("simMetricNK").textContent = "-";
  document.getElementById("simMetricCount").textContent = "-";
  document.getElementById("simMetricTime").textContent = "-";
  document.getElementById("simMetricAlgo").textContent = "-";

  const badge = document.getElementById("simBadge");
  if (badge) {
    badge.textContent = "Belum Dijalankan";
    badge.className = "badge-iteratif";
  }

  document.getElementById("simResultsContainer").innerHTML =
    '<div class="empty-state w-100"><div class="empty-emoji">💎</div>' +
    '<p class="small text-muted mb-1">Klik <strong>Jalankan Simulasi</strong> untuk menampilkan kombinasi kelompok dari backend Go.</p>' +
    '<span class="empty-microcopy">Total kombinasi dihitung sesuai rumus C(n, k).</span></div>';
  tampilkanToast("🔄 Hasil simulasi berhasil direset.");
}

async function jalankanBenchmark() {
  sembunyikanAlert("benchAlert");
  const nAwal = Number(document.getElementById("benchNAwal").value);
  const nAkhir = Number(document.getElementById("benchNAkhir").value);
  const k = Number(document.getElementById("benchK").value);
  const ulang = Number(document.getElementById("benchUlang").value);

  const btn = document.getElementById("btnRunBenchmark");
  const loader = document.getElementById("benchLoadingBar");
  btn.disabled = true;
  if (loader) loader.style.display = "block";

  try {
    const response = await fetch("/api/benchmark", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ n_awal: nAwal, n_akhir: nAkhir, k: k, ulang: ulang }),
    });
    const data = await response.json();

    if (!response.ok || data.error) {
      tampilkanAlert(
        "benchAlert",
        data.error || "Gagal menjalankan benchmark.",
        "danger"
      );
      tampilkanToast("Benchmark gagal dijalankan.", "is-error");
      return;
    }

    const rows = data.results || [];
    const tbody = document.getElementById("benchTableBody");
    tbody.innerHTML = "";

    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];
      const tr = document.createElement("tr");

      let badgeHtml = '<span class="badge-seri">🤝 Seri</span>';
      if (row.lebih_cepat === "Iteratif")
        badgeHtml = '<span class="badge-iteratif">🏆 Iteratif</span>';
      if (row.lebih_cepat === "Rekursif")
        badgeHtml = '<span class="badge-rekursif">⚡ Rekursif</span>';

      tr.innerHTML =
        '<td class="mono fw-semibold">' +
        row.n +
        "</td>" +
        '<td class="mono">' +
        row.k +
        "</td>" +
        '<td class="mono">' +
        row.total_hasil.toLocaleString("id-ID") +
        "</td>" +
        '<td class="mono text-teal fw-semibold">' +
        row.iteratif_us.toFixed(2) +
        "</td>" +
        '<td class="mono text-indigo fw-semibold">' +
        row.rekursif_us.toFixed(2) +
        "</td>" +
        '<td class="mono">' +
        row.selisih_us.toFixed(2) +
        "</td>" +
        "<td>" +
        badgeHtml +
        "</td>";
      tbody.appendChild(tr);
    }

    renderBenchmarkChart(rows);
    luncurkanKonfeti();
    tampilkanToast(
      "📊 Benchmark selesai! Grafik berhasil diperbarui.",
      "is-indigo"
    );
  } catch (err) {
    tampilkanAlert(
      "benchAlert",
      "Gagal menghubungi server Go. Pastikan go run main.go aktif.",
      "danger"
    );
  } finally {
    btn.disabled = false;
    if (loader) loader.style.display = "none";
  }
}

document.addEventListener("DOMContentLoaded", function () {
  try {
    const savedTheme = localStorage.getItem("klastra-theme");
    if (savedTheme === "dark" || savedTheme === "light") {
      terapkanTema(savedTheme);
    }
  } catch (e) {}

  const navButtons = document.querySelectorAll(".nav-item[data-target]");
  for (let i = 0; i < navButtons.length; i++) {
    navButtons[i].addEventListener("click", function () {
      bukaHalaman(this.dataset.target);
    });
  }

  const gotoButtons = document.querySelectorAll("[data-goto]");
  for (let i = 0; i < gotoButtons.length; i++) {
    gotoButtons[i].addEventListener("click", function () {
      bukaHalaman(this.dataset.goto);
    });
  }

  const mobileBtn = document.getElementById("mobileMenuBtn");
  const overlay = document.getElementById("sidebarOverlay");
  const drawer = document.getElementById("mobileDrawer");
  if (mobileBtn && drawer) {
    mobileBtn.addEventListener("click", function () {
      drawer.classList.toggle("open");
      if (overlay) overlay.classList.toggle("show");
    });
  }
  if (overlay) overlay.addEventListener("click", tutupSidebarMobile);

  const btnTheme = document.getElementById("btnThemeToggle");
  if (btnTheme) btnTheme.addEventListener("click", toggleTheme);

  const btnRefresh = document.getElementById("btnRefreshDataset");
  if (btnRefresh) {
    btnRefresh.addEventListener("click", function () {
      muatDatasetDariGo();
      tampilkanToast("🔄 Dataset dimuat ulang dari Go.");
    });
  }

  const btnApply = document.getElementById("btnApplyDataset");
  if (btnApply) {
    btnApply.addEventListener("click", function () {
      const mode = document.getElementById("datasetModeSelect")?.value || "berurutan";
      const rawJumlah = document.getElementById("datasetCountInput")?.value.trim() || "";
      const jumlah = Number(rawJumlah);
      if (rawJumlah === "" || !Number.isInteger(jumlah) || jumlah < 1) {
        tampilkanToast("Jumlah data harus bilangan bulat >= 1.", "is-error");
        return;
      }
      muatDatasetDariGo(mode, jumlah);
      tampilkanToast(
        jumlah > 12
          ? "✨ " + jumlah + " data dimuat & dipilih (simulasi maks. n = 12)."
          : "✨ " + jumlah + " data dimuat & dipilih (" + mode + ")."
      );
    });
  }

  const btnSelectAll = document.getElementById("btnSelectAllRows");
  if (btnSelectAll) {
    btnSelectAll.addEventListener("click", function () {
      datasetState.selectedIndices = [];
      for (let i = 0; i < datasetState.rows.length; i++) {
        datasetState.selectedIndices.push(i);
      }
      renderDatasetUI();
      tampilkanToast(
        "✨ Semua " + datasetState.rows.length + " baris dipilih.",
        "is-indigo"
      );
    });
  }

  const btnResetSel = document.getElementById("btnResetSelection");
  if (btnResetSel) {
    btnResetSel.addEventListener("click", function () {
      datasetState.selectedIndices = [];
      renderDatasetUI();
      tampilkanToast("🔄 Pilihan baris direset.");
    });
  }

  const btnRunSim = document.getElementById("btnRunSimulate");
  if (btnRunSim) {
    btnRunSim.addEventListener("click", jalankanSimulasi);
  }

  const confirmModalEl = document.getElementById("confirmResetModal");
  const btnResetSim = document.getElementById("btnResetSimulate");
  const btnConfirmReset = document.getElementById("btnConfirmResetSim");
  if (btnResetSim && confirmModalEl && typeof bootstrap !== "undefined") {
    const confirmModal = new bootstrap.Modal(confirmModalEl);
    btnResetSim.addEventListener("click", function () {
      confirmModal.show();
    });
    if (btnConfirmReset) {
      btnConfirmReset.addEventListener("click", function () {
        confirmModal.hide();
        resetSimulasi();
      });
    }
  } else if (btnResetSim) {
    btnResetSim.addEventListener("click", resetSimulasi);
  }

  const btnBench = document.getElementById("btnRunBenchmark");
  if (btnBench) btnBench.addEventListener("click", jalankanBenchmark);

  const welcomeEl = document.getElementById("welcomeModal");
  const btnHideWelcome = document.getElementById("btnWelcomeSkip");
  if (welcomeEl && typeof bootstrap !== "undefined") {
    try {
      const seen = localStorage.getItem("klastra-welcome-seen");
      if (!seen) {
        const welcomeModal = new bootstrap.Modal(welcomeEl);
        setTimeout(function () {
          welcomeModal.show();
        }, 350);
      }
      if (btnHideWelcome) {
        btnHideWelcome.addEventListener("click", function () {
          localStorage.setItem("klastra-welcome-seen", "1");
        });
      }
    } catch (e) {}
  }

  aktifkanScrollReveal();
  muatDatasetDariGo();
});
