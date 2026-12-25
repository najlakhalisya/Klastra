(function () {
  var stateTrace = {
    dataTrace: null,
    indeksLangkah: 0,
    sedangBerjalan: false,
    timerId: null,
    durasiLangkahMs: 850,
    parameterTerakhir: ""
  };

  var KODE_TRACE = {
    iteratif: [
      "for i = 0; i < k; i++ { idx[i] = i }",
      "selesai = false",
      "for !selesai {",
      "    simpanKombinasi(data, idx)",
      "    i = k - 1",
      "    for i >= 0 && idx[i] == i+n-k { i-- }",
      "    if i < 0 {",
      "        selesai = true",
      "    } else {",
      "        idx[i]++",
      "        for j = i + 1; j < k; j++ { idx[j] = idx[j-1] + 1 }",
      "    }",
      "}"
    ],
    rekursif: [
      "func kombinasi(start, posisi int) {",
      "    if posisi == k {",
      "        simpanKombinasi(terpilih)",
      "    } else {",
      "        batas = n - (k - posisi)",
      "        for i = start; i <= batas; i++ {",
      "            terpilih[posisi] = data[i]",
      "            kombinasi(i+1, posisi+1)",
      "            // kembali (backtrack)",
      "        }",
      "    }",
      "}"
    ]
  };

  function ambilElemen(id) {
    return document.getElementById(id);
  }

  function escapeHtml(teks) {
    return String(teks)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function ambilStudentTerpilihDariDataset(maks) {
    var baris = document.querySelectorAll("#datasetTableBody tr.row-selected");
    var hasil = [];
    for (var i = 0; i < baris.length && hasil.length < maks; i++) {
      var sel = baris[i].querySelectorAll("td");
      if (sel && sel.length >= 2) {
        var teks = (sel[1].textContent || "").trim();
        if (teks) {
          hasil.push(teks);
        }
      }
    }
    return hasil;
  }

  function pastikanStyleTambahan() {
    var styleLama = ambilElemen("klastra-trace-extra-style");
    if (styleLama) {
      styleLama.remove();
    }
    var style = document.createElement("style");
    style.id = "klastra-trace-extra-style";
    style.textContent =
      /* Soft Control Cloud (serasi dengan halaman Dataset) */
      ".trace-cloud-bar{display:flex;flex-direction:column;gap:0.95rem;padding:1.15rem 1.3rem;margin-bottom:1.15rem;border-radius:26px;background:rgba(255,253,249,0.82);box-shadow:0 10px 26px rgba(99,102,241,0.08),inset 0 1px 0 rgba(255,255,255,0.75);border:1px solid rgba(167,139,250,0.2);backdrop-filter:blur(8px);}" +
      "[data-theme='dark'] .trace-cloud-bar{background:rgba(30,41,66,0.75);border-color:rgba(167,139,250,0.22);box-shadow:0 12px 28px rgba(0,0,0,0.26);}" +
      ".trace-inputs-row{display:grid;grid-template-columns:minmax(265px,2.2fr) minmax(88px,0.7fr) minmax(88px,0.7fr) minmax(132px,1fr);gap:0.85rem;align-items:end;}" +
      ".trace-inputs-row .form-label{font-size:0.73rem;font-weight:700;color:var(--text-muted);margin-bottom:0.32rem;padding-left:0.2rem;}" +
      ".trace-inputs-row .cute-input{height:44px;border-radius:15px;font-size:0.88rem;font-weight:600;border:1.5px solid rgba(139,92,246,0.18);box-shadow:0 3px 10px rgba(99,102,241,0.04);}" +
      ".trace-actions-row{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:0.75rem 1rem;padding-top:0.2rem;}" +
      ".trace-switch-wrap{display:inline-flex;align-items:center;gap:0.55rem;padding:0.42rem 0.85rem;border-radius:999px;background:var(--indigo-tint,#f5f2ff);color:var(--text-main);font-size:0.78rem;font-weight:600;cursor:pointer;}" +
      ".trace-switch-wrap .form-check-input{margin:0;cursor:pointer;}" +
      ".trace-btns-cluster{display:flex;align-items:center;flex-wrap:wrap;gap:0.48rem;}" +
      ".trace-btns-cluster .btn{height:39px;padding:0 1rem;display:inline-flex;align-items:center;justify-content:center;gap:0.35rem;font-size:0.82rem;font-weight:700;white-space:nowrap;border-radius:999px !important;}" +
      ".trace-btn-divider{width:1px;height:24px;background:var(--border-subtle,rgba(31,37,56,0.12));margin:0 0.15rem;}" +
      ".trace-btns-cluster #btnTraceReset{width:39px;padding:0;background:var(--peach-soft,#fef1dc);color:#b45309;border:none;}" +
      ".trace-btns-cluster #btnTraceReset:hover:not(:disabled){background:#fde6c4;color:#9a3412;transform:translateY(-2px);}" +

      /* Soft Status Pill (menggantikan alert kuning/biru kaku) */
      ".trace-soft-status{display:flex;align-items:center;gap:0.6rem;padding:0.72rem 1.05rem;border-radius:18px;font-size:0.83rem;font-weight:600;border:none;box-shadow:0 4px 14px rgba(31,37,56,0.05);}" +
      ".trace-soft-status.is-info{background:linear-gradient(135deg,var(--sky-soft,#e0f2fe),var(--indigo-tint,#f5f2ff));color:var(--text-main);}" +
      ".trace-soft-status.is-warning{background:linear-gradient(135deg,var(--peach-soft,#fef1dc),#fff8eb);color:#92400e;}" +
      ".trace-soft-status.is-danger{background:linear-gradient(135deg,var(--pink-soft,#fde8f3),#fff1f2);color:#9f1239;}" +
      "[data-theme='dark'] .trace-soft-status.is-warning{background:rgba(245,158,11,0.18);color:#fde68a;}" +
      "[data-theme='dark'] .trace-soft-status.is-danger{background:rgba(244,63,94,0.18);color:#fda4af;}" +

      /* Playful Finish Celebration Card */
      ".trace-finish-card{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:0.75rem;padding:0.95rem 1.25rem;border-radius:22px;background:linear-gradient(135deg,var(--teal-tint,#effcf9) 0%,var(--indigo-tint,#f5f2ff) 56%,var(--peach-soft,#fef1dc) 100%);border:1.5px solid var(--border-pastel,rgba(167,139,250,0.3));box-shadow:0 10px 24px rgba(99,102,241,0.1);color:var(--text-main);animation:tracePopCelebrate 0.38s cubic-bezier(0.34,1.56,0.64,1);}" +
      ".trace-finish-left{display:flex;align-items:center;gap:0.72rem;}" +
      ".trace-finish-emoji{font-size:1.6rem;line-height:1;animation:traceBounceEmoji 0.8s ease-in-out infinite alternate;}" +
      ".trace-finish-title{font-family:'Fredoka','Plus Jakarta Sans',sans-serif;font-weight:700;font-size:0.98rem;line-height:1.2;}" +
      ".trace-finish-sub{font-size:0.81rem;color:var(--text-muted);margin-top:0.12rem;}" +

      /* Progress & Slider bersih */
      ".trace-progress{height:9px !important;border-radius:999px;background:rgba(99,102,241,0.1);}" +
      "#traceStepSlider{height:18px;margin-top:0.15rem;}" +

      /* Explanation Card + Line Preview */
      ".trace-desc-box{border-radius:22px !important;padding:1.05rem 1.2rem !important;box-shadow:0 6px 18px rgba(99,102,241,0.06);}" +
      ".trace-line-badge{display:inline-flex;align-items:center;padding:0.2rem 0.66rem;border-radius:999px;font-family:'JetBrains Mono',monospace;font-size:0.71rem;font-weight:700;background:var(--indigo-soft,#ebe6ff);color:var(--indigo-dark,#4f46e5);}" +
      ".trace-line-preview{margin-top:0.6rem;padding:0.5rem 0.82rem;border-radius:12px;background:var(--code-bg,#1e2436);color:#99f6e4;font-family:'JetBrains Mono',monospace;font-size:0.76rem;overflow-x:auto;white-space:pre;}" +
      ".trace-line-preview.is-rek{color:#ddd6fe;}" +

      /* Code Panel */
      ".trace-code-panel{background:var(--code-bg,#1e2436);color:var(--code-text,#e2e8f0);border-radius:16px;padding:0.75rem 0;font-family:'JetBrains Mono',monospace;font-size:0.78rem;line-height:1.62;overflow-x:auto;}" +
      ".trace-code-line{display:flex;gap:0.75rem;padding:0.14rem 1rem;border-left:3px solid transparent;white-space:pre;transition:background-color 0.2s ease,border-color 0.2s ease;}" +
      ".trace-code-line.is-active{background:rgba(45,212,191,0.18);border-left-color:#2dd4bf;color:#ffffff;font-weight:700;}" +
      ".trace-code-line.is-active.is-rek{background:rgba(167,139,250,0.24);border-left-color:#a78bfa;}" +
      ".trace-code-ln{color:rgba(226,232,240,0.45);min-width:1.4rem;text-align:right;user-select:none;}" +

      "@keyframes tracePopCelebrate{from{opacity:0;transform:translateY(8px) scale(0.96);}to{opacity:1;transform:translateY(0) scale(1);}}" +
      "@keyframes traceBounceEmoji{from{transform:translateY(0) rotate(-4deg);}to{transform:translateY(-4px) rotate(6deg);}}" +

      "@media (max-width:991.98px){" +
      ".trace-inputs-row{grid-template-columns:1fr 1fr;}" +
      ".trace-inputs-row > div:first-child{grid-column:1 / -1;}" +
      "}" +
      "@media (max-width:575.98px){" +
      ".trace-cloud-bar{padding:1rem;border-radius:20px;}" +
      ".trace-inputs-row{grid-template-columns:1fr 1fr;}" +
      ".trace-btn-divider{display:none;}" +
      ".trace-btns-cluster{width:100%;}" +
      "}";
    document.head.appendChild(style);
  }

  function bangunControlCloudRapi() {
    var alertBox = ambilElemen("traceAlert");
    if (!alertBox || ambilElemen("traceCloudBar")) {
      return;
    }

    var elMethod = ambilElemen("traceMethod");
    var elN = ambilElemen("traceInputN");
    var elK = ambilElemen("traceInputK");
    var elSpeed = ambilElemen("traceSpeedSelect");
    var btnStart = ambilElemen("btnTraceStart");
    var btnPause = ambilElemen("btnTracePause");
    var btnResume = ambilElemen("btnTraceResume");
    var btnReset = ambilElemen("btnTraceReset");

    if (!elMethod || !elN || !elK || !elSpeed || !btnStart) {
      return;
    }

    var oldRow = elMethod.closest(".row");
    var cloud = document.createElement("div");
    cloud.id = "traceCloudBar";
    cloud.className = "trace-cloud-bar";

    var inputsRow = document.createElement("div");
    inputsRow.className = "trace-inputs-row";

    function bungkusField(labelText, forId, inputEl) {
      var wrap = document.createElement("div");
      var lbl = document.createElement("label");
      lbl.className = "form-label d-block";
      lbl.setAttribute("for", forId);
      lbl.textContent = labelText;
      wrap.appendChild(lbl);
      wrap.appendChild(inputEl);
      return wrap;
    }

    inputsRow.appendChild(bungkusField("Pilih Algoritma", "traceMethod", elMethod));
    inputsRow.appendChild(bungkusField("Jumlah (n)", "traceInputN", elN));
    inputsRow.appendChild(bungkusField("Anggota (k)", "traceInputK", elK));
    inputsRow.appendChild(bungkusField("Kecepatan", "traceSpeedSelect", elSpeed));

    var actionsRow = document.createElement("div");
    actionsRow.className = "trace-actions-row";

    var switchWrap = document.createElement("label");
    switchWrap.className = "trace-switch-wrap form-check form-switch mb-0";
    switchWrap.innerHTML =
      '<input class="form-check-input" type="checkbox" id="traceUseDataset" checked />' +
      '<span>Pakai Student ID dari Dataset</span>';

    var cluster = document.createElement("div");
    cluster.className = "trace-btns-cluster";

    btnStart.classList.remove("flex-grow-1");
    cluster.appendChild(btnStart);
    if (btnPause) cluster.appendChild(btnPause);
    if (btnResume) cluster.appendChild(btnResume);
    if (btnReset) cluster.appendChild(btnReset);

    var divider = document.createElement("span");
    divider.className = "trace-btn-divider";
    cluster.appendChild(divider);

    var btnPrev = document.createElement("button");
    btnPrev.type = "button";
    btnPrev.id = "btnTracePrev";
    btnPrev.className = "btn btn-soft-neutral btn-pill";
    btnPrev.disabled = true;
    btnPrev.innerHTML = '<i class="bi bi-arrow-left"></i> Prev';

    var btnNext = document.createElement("button");
    btnNext.type = "button";
    btnNext.id = "btnTraceNext";
    btnNext.className = "btn btn-outline-teal btn-pill";
    btnNext.disabled = true;
    btnNext.innerHTML = 'Next <i class="bi bi-arrow-right"></i>';

    cluster.appendChild(btnPrev);
    cluster.appendChild(btnNext);

    actionsRow.appendChild(switchWrap);
    actionsRow.appendChild(cluster);

    cloud.appendChild(inputsRow);
    cloud.appendChild(actionsRow);

    if (oldRow && oldRow.parentNode) {
      oldRow.parentNode.replaceChild(cloud, oldRow);
    } else {
      alertBox.parentNode.insertBefore(cloud, alertBox);
    }
  }

  function siapkanKontrolTambahan() {
    pastikanStyleTambahan();
    bangunControlCloudRapi();

    var slider = ambilElemen("traceStepSlider");
    var elBadgeAksi = ambilElemen("traceActionBadge");
    if (elBadgeAksi && !ambilElemen("traceLineBadge")) {
      var lineBadge = document.createElement("span");
      lineBadge.id = "traceLineBadge";
      lineBadge.className = "trace-line-badge d-none";
      elBadgeAksi.parentNode.insertBefore(lineBadge, elBadgeAksi.nextSibling);
    }

    var elDesc = ambilElemen("traceStepDesc");
    if (elDesc && !ambilElemen("traceLinePreview")) {
      var linePreview = document.createElement("div");
      linePreview.id = "traceLinePreview";
      linePreview.className = "trace-line-preview d-none";
      elDesc.parentNode.insertBefore(linePreview, elDesc.nextSibling);
    }

    var callStackWrap = ambilElemen("traceCallStackWrapper");
    if (callStackWrap && !ambilElemen("traceCodeWrapper")) {
      var codeWrap = document.createElement("div");
      codeWrap.id = "traceCodeWrapper";
      codeWrap.className = "info-tile mt-3";
      codeWrap.innerHTML =
        '<div class="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-2">' +
        '<span class="small fw-bold text-muted">Panel Kode Aktif (Go)</span>' +
        '<span id="traceSourceBadge" class="badge rounded-pill bg-light text-dark border">Menunggu trace</span>' +
        '</div>' +
        '<div id="traceCodePanel" class="trace-code-panel"></div>';
      callStackWrap.parentNode.insertBefore(codeWrap, callStackWrap.nextSibling);
    } else if (slider && !ambilElemen("traceCodeWrapper")) {
      var fallbackWrap = document.createElement("div");
      fallbackWrap.id = "traceCodeWrapper";
      fallbackWrap.className = "info-tile mt-3";
      fallbackWrap.innerHTML =
        '<div class="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-2">' +
        '<span class="small fw-bold text-muted">Panel Kode Aktif (Go)</span>' +
        '<span id="traceSourceBadge" class="badge rounded-pill bg-light text-dark border">Menunggu trace</span>' +
        '</div>' +
        '<div id="traceCodePanel" class="trace-code-panel"></div>';
      slider.parentNode.appendChild(fallbackWrap);
    }
  }

  function renderPanelKode(metode, barisAktif) {
    var panel = ambilElemen("traceCodePanel");
    if (!panel) {
      return;
    }
    var daftarBaris = KODE_TRACE[metode] || KODE_TRACE.iteratif;
    var html = "";
    for (var i = 0; i < daftarBaris.length; i++) {
      var nomor = i + 1;
      var aktif = nomor === barisAktif;
      var kelas = "trace-code-line";
      if (aktif) {
        kelas += metode === "rekursif" ? " is-active is-rek" : " is-active";
      }
      html +=
        '<div class="' + kelas + '">' +
        '<span class="trace-code-ln">' + nomor + '</span>' +
        '<span>' + escapeHtml(daftarBaris[i]) + '</span>' +
        '</div>';
    }
    panel.innerHTML = html;
  }

  function tampilkanPesanTrace(teks, jenis) {
    var kotakPesan = ambilElemen("traceAlert");
    if (!kotakPesan) {
      return;
    }
    if (!teks) {
      kotakPesan.className = "d-none";
      kotakPesan.innerHTML = "";
      return;
    }
    var ikon = "✨";
    var varian = "is-info";
    if (jenis === "warning") {
      ikon = "⏸️";
      varian = "is-warning";
    } else if (jenis === "danger") {
      ikon = "⚠️";
      varian = "is-danger";
    }
    kotakPesan.className = "trace-soft-status " + varian + " mb-3";
    kotakPesan.innerHTML = '<span aria-hidden="true">' + ikon + '</span><span>' + escapeHtml(teks) + '</span>';
  }

  function tampilkanNotifSelesaiPlayful(data) {
    var kotakPesan = ambilElemen("traceAlert");
    if (!kotakPesan || !data) {
      return;
    }
    var infoPotong = data.terpotong
      ? " (ditampilkan 350 langkah pertama biar browser tetap ringan ya)."
      : " — semua baris selesai ditelusuri!";
    var labelMetode = data.metode === "rekursif" ? "Rekursif" : "Iteratif";

    kotakPesan.className = "trace-finish-card mb-3";
    kotakPesan.innerHTML =
      '<div class="trace-finish-left">' +
      '<span class="trace-finish-emoji" aria-hidden="true">🎉</span>' +
      '<div>' +
      '<div class="trace-finish-title">Yeay! Visualisasi ' + labelMetode + ' tuntas!</div>' +
      '<div class="trace-finish-sub">Ketemu <strong>' + data.total_kombinasi + ' kombinasi</strong> dari C(' + data.n + ',' + data.k + ')' + infoPotong + '</div>' +
      '</div>' +
      '</div>' +
      '<button type="button" class="btn btn-sm btn-teal btn-pill" id="btnTraceReplay">' +
      '<i class="bi bi-arrow-repeat"></i> Ulangi' +
      '</button>';

    var btnReplay = ambilElemen("btnTraceReplay");
    if (btnReplay) {
      btnReplay.addEventListener("click", function () {
        hentikanTimerTrace();
        stateTrace.indeksLangkah = 0;
        tampilkanPesanTrace("", "info");
        stateTrace.sedangBerjalan = true;
        renderLangkahTrace(0);
        jadwalkanLangkahBerikutnya();
      });
    }
  }

  function hentikanTimerTrace() {
    if (stateTrace.timerId !== null) {
      clearTimeout(stateTrace.timerId);
      stateTrace.timerId = null;
    }
    stateTrace.sedangBerjalan = false;
  }

  function perbaruiStatusTombol() {
    var tombolMulai = ambilElemen("btnTraceStart");
    var tombolPause = ambilElemen("btnTracePause");
    var tombolLanjut = ambilElemen("btnTraceResume");
    var tombolReset = ambilElemen("btnTraceReset");
    var tombolPrev = ambilElemen("btnTracePrev");
    var tombolNext = ambilElemen("btnTraceNext");

    var punyaData = stateTrace.dataTrace !== null && stateTrace.dataTrace.langkah.length > 0;
    var diAwal = !punyaData || stateTrace.indeksLangkah <= 0;
    var sudahSelesai = punyaData && stateTrace.indeksLangkah >= stateTrace.dataTrace.langkah.length - 1;

    if (tombolMulai) {
      tombolMulai.disabled = stateTrace.sedangBerjalan;
    }
    if (tombolPause) {
      tombolPause.disabled = !stateTrace.sedangBerjalan;
    }
    if (tombolLanjut) {
      tombolLanjut.disabled = stateTrace.sedangBerjalan || !punyaData || sudahSelesai;
    }
    if (tombolReset) {
      tombolReset.disabled = !punyaData && !stateTrace.sedangBerjalan;
    }
    if (tombolPrev) {
      tombolPrev.disabled = !punyaData || diAwal;
    }
    if (tombolNext) {
      tombolNext.disabled = !punyaData || sudahSelesai;
    }
  }

  function renderLangkahTrace(indeks) {
    var data = stateTrace.dataTrace;
    if (!data || !data.langkah || data.langkah.length === 0) {
      return;
    }

    if (indeks < 0) {
      indeks = 0;
    }
    if (indeks >= data.langkah.length) {
      indeks = data.langkah.length - 1;
    }
    stateTrace.indeksLangkah = indeks;

    var langkah = data.langkah[indeks];
    var totalLangkah = data.langkah.length;
    var persen = Math.round(((indeks + 1) / totalLangkah) * 100);
    var daftarBaris = KODE_TRACE[data.metode] || KODE_TRACE.iteratif;
    var nomorBaris = langkah.baris_kode || 0;

    var elCounter = ambilElemen("traceStepCounter");
    var elProgress = ambilElemen("traceProgressBar");
    var elSlider = ambilElemen("traceStepSlider");
    var elJudul = ambilElemen("traceStepTitle");
    var elPenjelasan = ambilElemen("traceStepDesc");
    var elBadgeAksi = ambilElemen("traceActionBadge");
    var elLineBadge = ambilElemen("traceLineBadge");
    var elLinePreview = ambilElemen("traceLinePreview");
    var elElemenBox = ambilElemen("traceElementsContainer");
    var elHasilBox = ambilElemen("traceResultsList");
    var elStackBox = ambilElemen("traceCallStack");
    var elStackWrap = ambilElemen("traceCallStackWrapper");
    var elTotalKombinasi = ambilElemen("traceTotalComb");
    var elSourceBadge = ambilElemen("traceSourceBadge");

    if (elCounter) {
      elCounter.textContent = "Langkah " + (indeks + 1) + " / " + totalLangkah;
    }
    if (elProgress) {
      elProgress.style.width = persen + "%";
      elProgress.setAttribute("aria-valuenow", String(persen));
    }
    if (elSlider) {
      elSlider.max = String(totalLangkah - 1);
      elSlider.value = String(indeks);
      elSlider.disabled = false;
    }
    if (elJudul) {
      elJudul.textContent = langkah.judul;
    }
    if (elPenjelasan) {
      elPenjelasan.textContent = langkah.penjelasan;
    }
    if (elTotalKombinasi) {
      elTotalKombinasi.textContent = String(data.total_kombinasi);
    }
    if (elBadgeAksi) {
      elBadgeAksi.textContent = langkah.aksi.toUpperCase();
      elBadgeAksi.className = "badge rounded-pill trace-badge-" + langkah.aksi;
    }
    if (elLineBadge) {
      if (nomorBaris > 0) {
        elLineBadge.textContent = "Baris " + nomorBaris;
        elLineBadge.classList.remove("d-none");
      } else {
        elLineBadge.classList.add("d-none");
      }
    }
    if (elLinePreview) {
      if (nomorBaris >= 1 && nomorBaris <= daftarBaris.length) {
        elLinePreview.textContent = nomorBaris + " | " + daftarBaris[nomorBaris - 1].trim();
        elLinePreview.className = "trace-line-preview" + (data.metode === "rekursif" ? " is-rek" : "");
      } else {
        elLinePreview.className = "trace-line-preview d-none";
      }
    }
    if (elSourceBadge) {
      if (data.sumber_elemen === "dataset") {
        elSourceBadge.textContent = "Sumber: Dataset terpilih";
        elSourceBadge.className = "badge rounded-pill badge-iteratif";
      } else {
        elSourceBadge.textContent = "Sumber: Label default (A, B, C...)";
        elSourceBadge.className = "badge rounded-pill bg-light text-dark border";
      }
    }

    if (elElemenBox) {
      elElemenBox.innerHTML = "";
      var indeksAktif = langkah.indeks_aktif || [];
      for (var i = 0; i < data.elemen.length; i++) {
        var kotak = document.createElement("div");
        var aktif = indeksAktif.indexOf(i) !== -1;
        var diperiksa = langkah.posisi_periksa === i;
        var kelas = "trace-element-chip";
        if (aktif) {
          kelas += data.metode === "rekursif" ? " is-selected-rek" : " is-selected-iter";
        }
        if (diperiksa) {
          kelas += " is-checking";
        }
        kotak.className = kelas;
        kotak.innerHTML = "<strong>" + escapeHtml(data.elemen[i]) + "</strong><span>idx " + i + "</span>";
        elElemenBox.appendChild(kotak);
      }
    }

    if (elHasilBox) {
      elHasilBox.innerHTML = "";
      var daftarHasil = langkah.hasil_sementara || [];
      if (daftarHasil.length === 0) {
        elHasilBox.innerHTML = '<span class="text-muted small">Belum ada kombinasi yang disimpan pada langkah ini.</span>';
      } else {
        for (var j = 0; j < daftarHasil.length; j++) {
          var chip = document.createElement("span");
          chip.className = "result-chip-item " + (data.metode === "rekursif" ? "chip-rek" : "chip-iter");
          chip.textContent = (j + 1) + ". " + daftarHasil[j];
          elHasilBox.appendChild(chip);
        }
      }
    }

    if (elStackWrap && elStackBox) {
      if (data.metode === "rekursif") {
        elStackWrap.classList.remove("d-none");
        elStackBox.innerHTML = "";
        var stack = langkah.stack_panggilan || [];
        if (stack.length === 0) {
          elStackBox.innerHTML = '<span class="text-muted small">Call stack kosong.</span>';
        } else {
          for (var s = stack.length - 1; s >= 0; s--) {
            var frame = document.createElement("div");
            frame.className = "trace-stack-frame";
            frame.textContent = stack[s];
            elStackBox.appendChild(frame);
          }
        }
      } else {
        elStackWrap.classList.add("d-none");
      }
    }

    renderPanelKode(data.metode, nomorBaris);

    if (langkah.aksi === "stop") {
      tampilkanNotifSelesaiPlayful(data);
    }

    perbaruiStatusTombol();
  }

  function jadwalkanLangkahBerikutnya() {
    if (!stateTrace.sedangBerjalan || !stateTrace.dataTrace) {
      return;
    }
    if (stateTrace.indeksLangkah >= stateTrace.dataTrace.langkah.length - 1) {
      hentikanTimerTrace();
      perbaruiStatusTombol();
      return;
    }
    stateTrace.timerId = setTimeout(function () {
      if (!stateTrace.sedangBerjalan) {
        return;
      }
      renderLangkahTrace(stateTrace.indeksLangkah + 1);
      jadwalkanLangkahBerikutnya();
    }, stateTrace.durasiLangkahMs);
  }

  function ambilInputTrace() {
    var inputN = ambilElemen("traceInputN");
    var inputK = ambilElemen("traceInputK");
    var inputMetode = ambilElemen("traceMethod");
    var checkboxDataset = ambilElemen("traceUseDataset");
    var nVal = inputN ? parseInt(inputN.value, 10) : 4;
    var kVal = inputK ? parseInt(inputK.value, 10) : 2;
    var pakaiDataset = checkboxDataset ? checkboxDataset.checked : true;
    var elemen = [];

    if (pakaiDataset && !isNaN(nVal) && nVal > 0 && nVal <= 8) {
      elemen = ambilStudentTerpilihDariDataset(nVal);
    }

    return {
      n: nVal,
      k: kVal,
      metode: inputMetode ? inputMetode.value : "iteratif",
      elemen: elemen
    };
  }

  async function jalankanMulaiTrace() {
    var input = ambilInputTrace();

    if (isNaN(input.n) || input.n < 1 || input.n > 8) {
      tampilkanPesanTrace("Input tidak valid: nilai n untuk visualisasi harus antara 1 sampai 8.", "danger");
      return;
    }
    if (isNaN(input.k) || input.k < 0 || input.k > input.n) {
      tampilkanPesanTrace("Input tidak valid: pastikan 0 <= k <= n.", "danger");
      return;
    }

    var kunciParam = input.n + "-" + input.k + "-" + input.metode + "-" + input.elemen.join(",");
    hentikanTimerTrace();

    if (!stateTrace.dataTrace || stateTrace.parameterTerakhir !== kunciParam) {
      tampilkanPesanTrace("Menyiapkan langkah line-by-line dari backend Go...", "info");
      try {
        var respons = await fetch("/api/trace", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(input)
        });

        var hasilJson = await respons.json();
        if (!respons.ok) {
          tampilkanPesanTrace(hasilJson.error || "Gagal mengambil trace dari backend Go.", "danger");
          perbaruiStatusTombol();
          return;
        }
        if (!hasilJson.langkah || hasilJson.langkah.length === 0) {
          tampilkanPesanTrace("Data langkah dari backend Go kosong. Periksa handler/trace.go.", "danger");
          perbaruiStatusTombol();
          return;
        }

        stateTrace.dataTrace = hasilJson;
        stateTrace.parameterTerakhir = kunciParam;
        stateTrace.indeksLangkah = 0;
        tampilkanPesanTrace("", "info");
      } catch (err) {
        tampilkanPesanTrace(
          "Tidak bisa menghubungi /api/trace. Pastikan server Go (go run main.go) sudah dijalankan ulang.",
          "danger"
        );
        console.error("Trace fetch error:", err);
        perbaruiStatusTombol();
        return;
      }
    } else if (stateTrace.indeksLangkah >= stateTrace.dataTrace.langkah.length - 1) {
      stateTrace.indeksLangkah = 0;
      tampilkanPesanTrace("", "info");
    }

    stateTrace.sedangBerjalan = true;
    renderLangkahTrace(stateTrace.indeksLangkah);
    jadwalkanLangkahBerikutnya();
  }

  function jedaTrace() {
    hentikanTimerTrace();
    tampilkanPesanTrace("Dijeda sebentar — pakai Prev / Next buat intip tiap baris atau tekan Lanjut.", "warning");
    perbaruiStatusTombol();
  }

  function lanjutkanTrace() {
    if (!stateTrace.dataTrace) {
      return;
    }
    if (stateTrace.indeksLangkah >= stateTrace.dataTrace.langkah.length - 1) {
      return;
    }
    tampilkanPesanTrace("", "info");
    stateTrace.sedangBerjalan = true;
    perbaruiStatusTombol();
    jadwalkanLangkahBerikutnya();
  }

  function langkahMundur() {
    if (!stateTrace.dataTrace) {
      return;
    }
    hentikanTimerTrace();
    tampilkanPesanTrace("", "info");
    renderLangkahTrace(stateTrace.indeksLangkah - 1);
  }

  function langkahMaju() {
    if (!stateTrace.dataTrace) {
      return;
    }
    hentikanTimerTrace();
    tampilkanPesanTrace("", "info");
    renderLangkahTrace(stateTrace.indeksLangkah + 1);
  }

  function resetTrace() {
    hentikanTimerTrace();
    stateTrace.indeksLangkah = 0;
    stateTrace.dataTrace = null;
    stateTrace.parameterTerakhir = "";

    var elCounter = ambilElemen("traceStepCounter");
    var elProgress = ambilElemen("traceProgressBar");
    var elSlider = ambilElemen("traceStepSlider");
    var elJudul = ambilElemen("traceStepTitle");
    var elPenjelasan = ambilElemen("traceStepDesc");
    var elBadgeAksi = ambilElemen("traceActionBadge");
    var elLineBadge = ambilElemen("traceLineBadge");
    var elLinePreview = ambilElemen("traceLinePreview");
    var elElemenBox = ambilElemen("traceElementsContainer");
    var elHasilBox = ambilElemen("traceResultsList");
    var elStackBox = ambilElemen("traceCallStack");
    var elStackWrap = ambilElemen("traceCallStackWrapper");
    var elTotalKombinasi = ambilElemen("traceTotalComb");
    var elSourceBadge = ambilElemen("traceSourceBadge");
    var selectMetode = ambilElemen("traceMethod");

    if (elCounter) elCounter.textContent = "Langkah 0 / 0";
    if (elProgress) elProgress.style.width = "0%";
    if (elSlider) {
      elSlider.value = "0";
      elSlider.max = "0";
      elSlider.disabled = true;
    }
    if (elJudul) elJudul.textContent = "Siap Memulai Visualisasi";
    if (elPenjelasan) elPenjelasan.textContent = "Pilih metode, masukkan nilai n dan k, lalu tekan Mulai.";
    if (elBadgeAksi) {
      elBadgeAksi.textContent = "SIAP";
      elBadgeAksi.className = "badge rounded-pill bg-secondary";
    }
    if (elLineBadge) elLineBadge.classList.add("d-none");
    if (elLinePreview) elLinePreview.className = "trace-line-preview d-none";
    if (elElemenBox) elElemenBox.innerHTML = '<span class="small text-muted">-</span>';
    if (elHasilBox) elHasilBox.innerHTML = '<span class="small text-muted">-</span>';
    if (elStackBox) elStackBox.innerHTML = "";
    if (elStackWrap) elStackWrap.classList.add("d-none");
    if (elTotalKombinasi) elTotalKombinasi.textContent = "0";
    if (elSourceBadge) {
      elSourceBadge.textContent = "Menunggu trace";
      elSourceBadge.className = "badge rounded-pill bg-light text-dark border";
    }

    renderPanelKode(selectMetode ? selectMetode.value : "iteratif", 0);
    tampilkanPesanTrace("", "info");
    perbaruiStatusTombol();
  }

  function inisialisasiTraceUI() {
    var tombolMulai = ambilElemen("btnTraceStart");
    if (!tombolMulai) {
      return;
    }

    siapkanKontrolTambahan();

    var tombolPause = ambilElemen("btnTracePause");
    var tombolLanjut = ambilElemen("btnTraceResume");
    var tombolReset = ambilElemen("btnTraceReset");
    var tombolPrev = ambilElemen("btnTracePrev");
    var tombolNext = ambilElemen("btnTraceNext");
    var sliderLangkah = ambilElemen("traceStepSlider");
    var selectKecepatan = ambilElemen("traceSpeedSelect");
    var selectMetode = ambilElemen("traceMethod");

    tombolMulai.addEventListener("click", jalankanMulaiTrace);
    if (tombolPause) tombolPause.addEventListener("click", jedaTrace);
    if (tombolLanjut) tombolLanjut.addEventListener("click", lanjutkanTrace);
    if (tombolReset) tombolReset.addEventListener("click", resetTrace);
    if (tombolPrev) tombolPrev.addEventListener("click", langkahMundur);
    if (tombolNext) tombolNext.addEventListener("click", langkahMaju);

    if (sliderLangkah) {
      sliderLangkah.addEventListener("input", function () {
        if (!stateTrace.dataTrace) return;
        hentikanTimerTrace();
        tampilkanPesanTrace("", "info");
        renderLangkahTrace(parseInt(sliderLangkah.value, 10));
      });
    }

    if (selectKecepatan) {
      stateTrace.durasiLangkahMs = parseInt(selectKecepatan.value, 10) || 850;
      selectKecepatan.addEventListener("change", function () {
        stateTrace.durasiLangkahMs = parseInt(selectKecepatan.value, 10) || 850;
      });
    }

    if (selectMetode) {
      renderPanelKode(selectMetode.value || "iteratif", 0);
      selectMetode.addEventListener("change", function () {
        if (!stateTrace.dataTrace) {
          renderPanelKode(selectMetode.value || "iteratif", 0);
        }
      });
    }

    perbaruiStatusTombol();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", inisialisasiTraceUI);
  } else {
    inisialisasiTraceUI();
  }
})();