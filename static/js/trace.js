/* =====================================================================
   Klastra — Visualisasi Satu Fokus (v7, Projector-Friendly)
   Semua state animasi berasal 100% dari respons /api/trace (backend Go).
   ===================================================================== */
(function () {
  "use strict";

  var BASE_STEP_MS = 1050;

  var stateTrace = {
    dataTrace: null,
    indeksLangkah: 0,
    sedangBerjalan: false,
    timerId: null,
    kecepatan: 1,
    parameterTerakhir: "",
    poolNodes: [],
    odoNodes: [],
    savedChipsCount: 0,
    treeData: null,
    codePanelMetode: "",
    codeLineNodes: [],
    codeActiveIdx: -1
  };

  var KODE_TRACE = {
    iteratif: [
      "pilih = [0..0]; dipilih = 0; selesai = false",
      "for !selesai {",
      "    kumpulkan indeks pilih[j] == 1 ke idx",
      "    kunjungi(&idx, dipilih) // simpan subset",
      "    i = 0",
      // satu baris_kode (6), ditampilkan dalam beberapa baris visual
      "    for i < n && pilih[i] == 1 {\n        pilih[i] = 0; dipilih--; i++\n    }",
      "    if i < n {",
      "        pilih[i] = 1; dipilih++ // tambah 1 biner",
      "    } else {",
      "        selesai = true",
      "    } // selesai seluruh 2^n subset"
    ],
    rekursif: [
      "func KombinasiRekursif(n, posisi, dipilih, idx) {",
      "    if posisi == n {",
      "        kunjungi(idx, dipilih) // simpan subset",
      "    } else {",
      "        idx[dipilih] = posisi // Cabang 1: Include",
      "        KombinasiRekursif(n, posisi+1, dipilih+1, idx)",
      "        // kembali dari cabang include",
      "        // Cabang 2: Exclude (lewati elemen)",
      "        KombinasiRekursif(n, posisi+1, dipilih, idx)",
      "    }",
      "}",
      "// selesai: seluruh 2^n subset dikunjungi"
    ]
  };

  function el(id) {
    return document.getElementById(id);
  }

  function escapeHtml(teks) {
    return String(teks)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function prefersReducedMotion() {
    return window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }

  function buatInisial(nama) {
    var s = String(nama || "").trim();
    if (!s) return "?";
    var m = s.match(/(\d+)$/);
    if (m && s.toLowerCase().indexOf("student") !== -1) return m[1].slice(-2);
    return s.slice(0, 2).toUpperCase();
  }

  function namaPendek(nama) {
    var s = String(nama || "").trim();
    if (s.toLowerCase().indexOf("student ") === 0) return "S-" + s.slice(8);
    return s;
  }

  function ambilStudentTerpilihDariDataset(maks) {
    var baris = document.querySelectorAll("#datasetTableBody tr.row-selected");
    var hasil = [];
    for (var i = 0; i < baris.length && hasil.length < maks; i++) {
      var sel = baris[i].querySelectorAll("td");
      if (sel && sel.length >= 2) {
        var teks = (sel[1].textContent || "").trim();
        if (teks) hasil.push(teks);
      }
    }
    return hasil;
  }

  /* ---------------- Timer & Speed ---------------- */
  function getDurasiLangkahMs(aksi) {
    var faktor = 1;
    if (aksi === "result" || aksi === "base_case") faktor = 1.45;
    else if (aksi === "backtrack") faktor = 1.25;
    else if (aksi === "stop" || aksi === "init") faktor = 1.15;
    return Math.max(220, Math.round((BASE_STEP_MS * faktor) / stateTrace.kecepatan));
  }

  function hentikanTimer() {
    if (stateTrace.timerId !== null) {
      clearTimeout(stateTrace.timerId);
      stateTrace.timerId = null;
    }
    stateTrace.sedangBerjalan = false;
  }

  function jadwalkanLangkahBerikutnya() {
    if (!stateTrace.sedangBerjalan || !stateTrace.dataTrace) return;
    if (stateTrace.indeksLangkah >= stateTrace.dataTrace.langkah.length - 1) {
      hentikanTimer();
      perbaruiStatusTombol();
      return;
    }
    var langkah = stateTrace.dataTrace.langkah[stateTrace.indeksLangkah];
    stateTrace.timerId = setTimeout(function () {
      if (!stateTrace.sedangBerjalan) return;
      renderLangkah(stateTrace.indeksLangkah + 1);
      jadwalkanLangkahBerikutnya();
    }, getDurasiLangkahMs(langkah ? langkah.aksi : "update"));
  }

  /* ---------------- Status Strip ---------------- */
  function tampilkanPesan(teks, jenis) {
    var kotak = el("traceAlert");
    if (!kotak) return;
    if (!teks) {
      kotak.className = "viz-status-line";
      kotak.innerHTML = "<span>Mengikuti trace asli backend Go (<code>/api/trace</code>).</span>";
      return;
    }
    var cls = "viz-status-line";
    if (jenis === "warning") cls += " is-warning";
    else if (jenis === "danger") cls += " is-danger";
    else if (jenis === "done") cls += " is-done";
    kotak.className = cls;
    kotak.innerHTML = "<span>" + escapeHtml(teks) + "</span>";
  }

  function tampilkanFinishCard(data) {
    var kotak = el("traceAlert");
    if (!kotak || !data) return;
    var labelMetode = data.metode === "rekursif" ? "Rekursif" : "Iteratif";
    var potong = data.terpotong ? " (2000 langkah pertama)" : "";
    kotak.className = "viz-status-line is-done";
    kotak.innerHTML =
      "<span>Selesai (" + labelMetode + "): seluruh " + data.total_kombinasi + " subset berukuran 0 sampai " + data.n + potong + ".</span>" +
      '<button type="button" class="btn btn-sm btn-teal btn-pill py-0 px-2" id="btnTraceReplay" style="font-size:0.72rem;">Ulangi</button>';
    var btnReplay = el("btnTraceReplay");
    if (btnReplay) btnReplay.addEventListener("click", restartDanPutar);
  }

  /* ---------------- Persistent DOM Pools ---------------- */
  function bangunPoolDOM(data) {
    var poolBox = el("traceElementsContainer");
    var odoRow = el("vizOdometerRow");
    var resultsBox = el("traceResultsList");

    stateTrace.poolNodes = [];
    stateTrace.odoNodes = [];
    stateTrace.savedChipsCount = 0;

    if (poolBox) {
      poolBox.innerHTML = "";
      for (var i = 0; i < data.elemen.length; i++) {
        var node = document.createElement("div");
        node.className = "viz-student-node";
        node.dataset.idx = String(i);
        node.innerHTML =
          '<span class="viz-student-pos"></span>' +
          '<span class="viz-student-avatar">' + escapeHtml(buatInisial(data.elemen[i])) + "</span>" +
          '<span class="viz-student-name" title="' + escapeHtml(data.elemen[i]) + '">' + escapeHtml(namaPendek(data.elemen[i])) + "</span>" +
          '<span class="viz-student-idx">idx ' + i + "</span>";
        poolBox.appendChild(node);
        stateTrace.poolNodes.push(node);
      }
    }

    if (odoRow) {
      odoRow.innerHTML = "";
      if (data.metode === "iteratif") {
        for (var p = 0; p < data.n; p++) {
          var card = document.createElement("div");
          card.className = "viz-odo-slot";
          card.dataset.pos = String(p);
          card.innerHTML =
            '<span class="viz-odo-head">bit[' + p + "]</span>" +
            '<span class="viz-odo-number">0</span>' +
            '<span class="viz-odo-bound-text">biner</span>' +
            '<span class="viz-odo-status-chip">belum dipilih</span>' +
            '<span class="viz-odo-pointer-tag d-none"><i class="bi bi-caret-up-fill"></i> i = ' + p + "</span>";
          odoRow.appendChild(card);
          stateTrace.odoNodes.push(card);
        }
      }
    }

    if (resultsBox) {
      resultsBox.innerHTML = '<span class="small text-muted">Belum ada kombinasi tersimpan pada langkah ini.</span>';
    }

    var poolCount = el("vizPoolCount");
    if (poolCount) poolCount.textContent = data.n + " mahasiswa";
  }

  /* ---------------- Timeline Markers ---------------- */
  function bangunTimelineMarkers(data) {
    var container = el("vizTimelineMarkers");
    if (!container || !data || !data.langkah || data.langkah.length <= 1) {
      if (container) container.innerHTML = "";
      return;
    }
    var total = data.langkah.length - 1;
    var html = "";
    for (var i = 0; i < data.langkah.length; i++) {
      var aksi = data.langkah[i].aksi;
      if (aksi === "result" || aksi === "base_case") {
        var pct = (i / total) * 100;
        html +=
          '<span class="viz-marker-dot' +
          (data.metode === "rekursif" ? " is-rek" : "") +
          '" data-step="' + i + '" style="left:' + pct.toFixed(2) + '%"></span>';
      }
    }
    container.innerHTML = html;
  }

  /* ---------------- Iterative Helper: Pointer i ---------------- */
  function ekstrakPosisiPointerIteratif(langkah) {
    if (!langkah) return -1;

    // Trace penghitung biner mengirim indeks bit yang diperiksa langsung
    // melalui posisi_periksa pada langkah update (baris kode 8).
    if (langkah.baris_kode === 8 && langkah.aksi === "update") {
      var posisi = Number(langkah.posisi_periksa);
      return Number.isInteger(posisi) && posisi >= 0 ? posisi : -1;
    }
    return -1;
  }

  /* ---------------- Accurate "Kenapa" Explanation (Zero Wrong Fallback!) ---------------- */
  function buatAlasanLangkah(data, langkah, pointerI) {
    var baris = langkah.baris_kode || 0;
    var aksi = langkah.aksi || "";
    var aktif = langkah.indeks_aktif || [];

    if (data.metode === "rekursif") {
      if (baris === 1 || aksi === "init") return "Memulai pohon biner include/exclude dari posisi = 0 dan dipilih = 0 (tanpa batasan k).";
      if (baris === 3 || aksi === "base_case") return "Base case tercapai (posisi == n): seluruh elemen selesai dicek, subset saat ini langsung dikunjungi dan disimpan.";
      if (baris === 6 || aksi === "call") return "Cabang 1 (Include): elemen saat ini dimasukkan ke idx[dipilih], lalu lanjut ke elemen berikutnya dengan dipilih + 1.";
      if (baris === 9 || aksi === "backtrack") return "Cabang 2 (Exclude): elemen saat ini dilewati, lalu lanjut ke elemen berikutnya dengan jumlah dipilih tetap sama.";
      if (baris === 12 || aksi === "stop") return "Seluruh cabang rekursi selesai dan call stack kosong; seluruh 2^n subset (ukuran 0..n) telah dikunjungi.";
      return "Melanjutkan penelusuran pohon biner include/exclude sesuai state aktif.";
    }

    // ITERATIF (Penghitung Biner)
    if (baris === 1 || aksi === "init") return "Inisialisasi array biner pilih = [0..0] dan dipilih = 0 untuk memulai dari subset kosong [].";
    if (baris === 4 || aksi === "result") return "Mengumpulkan indeks yang bit-nya bernilai 1 ke idx, lalu mengunjungi dan menyimpan subset saat ini (ukuran 0..n).";
    if (baris === 8 || aksi === "update") return "Penghitung biner ditambah 1: bit 1 diubah menjadi 0 dari indeks 0 sampai menemukan bit 0, lalu diset menjadi 1.";
    if (baris === 11 || aksi === "stop") return "Tidak ada bit 0 tersisa; seluruh 2^n subset (dari ukuran 0 sampai n) telah dikunjungi.";
    return "Melanjutkan penghitung biner sesuai status array pilih saat ini.";
  }

  /* ---------------- Recursive Tree Reconstruction From Trace ---------------- */
  function bangunPohonRekursi(data) {
    if (!data || data.metode !== "rekursif") return null;

    var nodes = [];
    var edges = [];
    var stepStates = new Array(data.langkah.length);

    nodes.push({
      id: 0,
      parentId: -1,
      children: [],
      depth: 0,
      label: "komb(0,0)",
      sub: "root",
      createdAt: 0,
      isBaseCase: false,
      baseAt: -1
    });

    var stackIds = [0];
    var activeBacktrackEdge = -1;

    for (var i = 0; i < data.langkah.length; i++) {
      var st = data.langkah[i];
      activeBacktrackEdge = -1;

      if (st.aksi === "call" && st.baris_kode === 6) {
        var pIdx = st.posisi_periksa;
        while (stackIds.length > pIdx + 1) stackIds.pop();
        var parentId = stackIds[stackIds.length - 1];
        var pNama = pIdx >= 0 && pIdx < data.elemen.length ? namaPendek(data.elemen[pIdx]) : "?";
        var newId = nodes.length;
        nodes.push({
          id: newId,
          parentId: parentId,
          children: [],
          depth: stackIds.length,
          label: pNama,
          sub: "include",
          createdAt: i,
          isBaseCase: false,
          baseAt: -1
        });
        nodes[parentId].children.push(newId);
        edges.push({ id: edges.length, from: parentId, to: newId, createdAt: i });
        stackIds.push(newId);
      } else if (st.aksi === "base_case") {
        var leaf = nodes[stackIds[stackIds.length - 1]];
        if (leaf) {
          leaf.isBaseCase = true;
          leaf.baseAt = i;
        }
      } else if (st.aksi === "backtrack" && st.baris_kode === 9) {
        // Langkah backtrack menandai akhir cabang include sekaligus awal
        // cabang exclude pada posisi yang sama.
        var posisiExclude = st.posisi_periksa;
        while (stackIds.length > posisiExclude + 1) {
          var poppedId = stackIds.pop();
          for (var e = 0; e < edges.length; e++) {
            if (edges[e].to === poppedId) {
              activeBacktrackEdge = e;
              break;
            }
          }
        }
        var parentExcludeId = stackIds[stackIds.length - 1];
        var namaExclude = posisiExclude >= 0 && posisiExclude < data.elemen.length ? namaPendek(data.elemen[posisiExclude]) : "?";
        var excludeId = nodes.length;
        nodes.push({
          id: excludeId,
          parentId: parentExcludeId,
          children: [],
          depth: stackIds.length,
          label: namaExclude,
          sub: "exclude",
          createdAt: i,
          isBaseCase: false,
          baseAt: -1
        });
        nodes[parentExcludeId].children.push(excludeId);
        edges.push({ id: edges.length, from: parentExcludeId, to: excludeId, createdAt: i });
        stackIds.push(excludeId);
      }

      stepStates[i] = {
        activeNodeId: stackIds[stackIds.length - 1],
        activePath: stackIds.slice(),
        backtrackEdgeId: activeBacktrackEdge
      };
    }

    var nodeW = 70;
    var nodeH = 34;
    var gapX = 12;
    var gapY = 50;
    var padX = 18;
    var padY = 16;

    function hitungLebar(id) {
      var n = nodes[id];
      if (!n.children.length) {
        n.subtreeW = nodeW;
        return nodeW;
      }
      var sum = 0;
      for (var c = 0; c < n.children.length; c++) {
        sum += hitungLebar(n.children[c]) + (c > 0 ? gapX : 0);
      }
      n.subtreeW = Math.max(nodeW, sum);
      return n.subtreeW;
    }

    function tetapkanPosisi(id, leftX) {
      var n = nodes[id];
      n.x = leftX + n.subtreeW / 2;
      n.y = padY + n.depth * gapY + nodeH / 2;
      if (n.children.length) {
        var totalW = 0;
        for (var c = 0; c < n.children.length; c++) {
          totalW += nodes[n.children[c]].subtreeW + (c > 0 ? gapX : 0);
        }
        var curX = leftX + (n.subtreeW - totalW) / 2;
        for (var c2 = 0; c2 < n.children.length; c2++) {
          var cid = n.children[c2];
          tetapkanPosisi(cid, curX);
          curX += nodes[cid].subtreeW + gapX;
        }
      }
    }

    hitungLebar(0);
    tetapkanPosisi(0, padX);

    var maxDepth = 0;
    for (var d = 0; d < nodes.length; d++) {
      if (nodes[d].depth > maxDepth) maxDepth = nodes[d].depth;
    }

    return {
      nodes: nodes,
      edges: edges,
      stepStates: stepStates,
      nodeW: nodeW,
      nodeH: nodeH,
      svgW: Math.max(460, Math.ceil(nodes[0].subtreeW + padX * 2)),
      svgH: Math.max(190, padY * 2 + (maxDepth + 1) * gapY)
    };
  }

  function renderPohonRekursiSVG(data, stepIndex) {
    var svg = el("vizTreeSvg");
    var viewport = el("vizTreeViewport");
    var tree = stateTrace.treeData;
    if (!svg || !tree) return;

    if (svg.dataset.builtKey !== stateTrace.parameterTerakhir) {
      svg.dataset.builtKey = stateTrace.parameterTerakhir;
      svg.setAttribute("viewBox", "0 0 " + tree.svgW + " " + tree.svgH);
      svg.setAttribute("width", String(tree.svgW));
      svg.setAttribute("height", String(tree.svgH));

      var html = "<g>";
      for (var e = 0; e < tree.edges.length; e++) {
        var edge = tree.edges[e];
        var p = tree.nodes[edge.from];
        var ch = tree.nodes[edge.to];
        var y1 = p.y + tree.nodeH / 2;
        var y2 = ch.y - tree.nodeH / 2;
        var cy = (y1 + y2) / 2;
        html += '<path id="viz-edge-' + edge.id + '" class="viz-tree-edge" d="M ' + p.x + " " + y1 + " C " + p.x + " " + cy + ", " + ch.x + " " + cy + ", " + ch.x + " " + y2 + '"></path>';
      }
      html += "</g><g>";
      for (var i = 0; i < tree.nodes.length; i++) {
        var nd = tree.nodes[i];
        var x0 = nd.x - tree.nodeW / 2;
        var y0 = nd.y - tree.nodeH / 2;
        html +=
          '<g id="viz-node-' + nd.id + '" class="viz-tree-node is-future">' +
          '<rect class="node-halo" x="' + (x0 - 4) + '" y="' + (y0 - 4) + '" width="' + (tree.nodeW + 8) + '" height="' + (tree.nodeH + 8) + '" rx="12"></rect>' +
          '<rect class="node-box" x="' + x0 + '" y="' + y0 + '" width="' + tree.nodeW + '" height="' + tree.nodeH + '" rx="10"></rect>' +
          '<text class="node-label" x="' + nd.x + '" y="' + (nd.y - 1) + '">' + escapeHtml(nd.label) + "</text>" +
          '<text class="node-sub" x="' + nd.x + '" y="' + (nd.y + 11) + '">' + escapeHtml(nd.sub) + "</text>" +
          "</g>";
      }
      html += "</g>";
      svg.innerHTML = html;
      tree.nodeEls = new Array(tree.nodes.length);
      for (var cni = 0; cni < tree.nodes.length; cni++) {
        tree.nodeEls[cni] = el("viz-node-" + tree.nodes[cni].id);
      }
      tree.edgeEls = new Array(tree.edges.length);
      for (var cei = 0; cei < tree.edges.length; cei++) {
        tree.edgeEls[cei] = el("viz-edge-" + tree.edges[cei].id);
      }
    }

    var st = tree.stepStates[stepIndex];
    if (!st) return;
    var pathSet = {};
    for (var k = 0; k < st.activePath.length; k++) pathSet[st.activePath[k]] = true;

    for (var ni = 0; ni < tree.nodes.length; ni++) {
      var node = tree.nodes[ni];
      var gNode = tree.nodeEls ? tree.nodeEls[ni] : el("viz-node-" + node.id);
      if (!gNode) continue;
      var cls = "viz-tree-node";
      if (node.createdAt > stepIndex) {
        cls += " is-future";
      } else if (node.isBaseCase && node.baseAt <= stepIndex) {
        cls += node.id === st.activeNodeId ? " is-base is-active" : " is-base";
      } else if (node.id === st.activeNodeId && data.langkah[stepIndex].aksi === "backtrack") {
        cls += " is-backtrack is-active";
      } else if (node.id === st.activeNodeId) {
        cls += " is-active";
      } else if (pathSet[node.id]) {
        cls += " is-on-path";
      } else {
        cls += " is-done";
      }
      gNode.setAttribute("class", cls);
    }

    for (var ei = 0; ei < tree.edges.length; ei++) {
      var ed = tree.edges[ei];
      var gEdge = tree.edgeEls ? tree.edgeEls[ei] : el("viz-edge-" + ed.id);
      if (!gEdge) continue;
      var eCls = "viz-tree-edge";
      if (ed.createdAt > stepIndex) eCls += " opacity-0";
      else if (ei === st.backtrackEdgeId) eCls += " is-backtrack";
      else if (pathSet[ed.from] && pathSet[ed.to]) {
        var toNode = tree.nodes[ed.to];
        eCls += toNode && toNode.isBaseCase && toNode.baseAt <= stepIndex ? " is-base-case" : " is-active-path";
      } else eCls += " is-visited";
      gEdge.setAttribute("class", eCls);
    }

    var activeNode = tree.nodes[st.activeNodeId];
    if (viewport && activeNode) {
      var padScrollX = tree.nodeW * 0.75 + 16;
      var padScrollY = tree.nodeH * 0.75 + 16;
      var viewLeft = viewport.scrollLeft;
      var viewTop = viewport.scrollTop;
      var viewRight = viewLeft + viewport.clientWidth;
      var viewBottom = viewTop + viewport.clientHeight;
      var diLuar =
        activeNode.x - padScrollX < viewLeft ||
        activeNode.x + padScrollX > viewRight ||
        activeNode.y - padScrollY < viewTop ||
        activeNode.y + padScrollY > viewBottom;
      if (diLuar) {
        var useInstant = prefersReducedMotion() || stateTrace.kecepatan >= 1.5;
        viewport.scrollTo({
          left: Math.max(0, activeNode.x - viewport.clientWidth / 2),
          top: Math.max(0, activeNode.y - viewport.clientHeight / 2),
          behavior: useInstant ? "auto" : "smooth"
        });
      }
    }
  }

  /* ---------------- Code Panel ---------------- */
  function renderPanelKode(metode, barisAktif) {
    var panel = el("traceCodePanel");
    var lbl = el("vizCodeAlgoLabel");
    var modeKode = metode === "rekursif" ? "rekursif" : "iteratif";
    if (lbl) lbl.textContent = modeKode === "rekursif" ? "Rekursif • Pseudocode Ringkas" : "Iteratif • Pseudocode Ringkas";
    if (!panel) return;

    var daftarBaris = KODE_TRACE[modeKode];
    var perluBangun =
      stateTrace.codePanelMetode !== modeKode ||
      stateTrace.codeLineNodes.length !== daftarBaris.length ||
      panel.children.length !== daftarBaris.length;

    if (perluBangun) {
      var frag = document.createDocumentFragment();
      stateTrace.codeLineNodes = [];
      for (var i = 0; i < daftarBaris.length; i++) {
        var row = document.createElement("div");
        row.className = "trace-code-line";
        var ln = document.createElement("span");
        ln.className = "trace-code-ln";
        ln.textContent = String(i + 1);
        var txt = document.createElement("span");
        txt.className = "trace-code-text";
        var potongan = daftarBaris[i].split("\n");
        for (var s = 0; s < potongan.length; s++) {
          var seg = document.createElement("span");
          var isi = potongan[s].replace(/^ +/, "");
          seg.className = "trace-code-seg";
          seg.style.setProperty("--indent", String(potongan[s].length - isi.length));
          seg.textContent = isi;
          txt.appendChild(seg);
        }
        row.appendChild(ln);
        row.appendChild(txt);
        frag.appendChild(row);
        stateTrace.codeLineNodes.push(row);
      }
      panel.innerHTML = "";
      panel.appendChild(frag);
      stateTrace.codePanelMetode = modeKode;
      stateTrace.codeActiveIdx = -1;
    }

    var newIdx = barisAktif > 0 && barisAktif <= stateTrace.codeLineNodes.length ? barisAktif - 1 : -1;
    if (stateTrace.codeActiveIdx !== -1 && stateTrace.codeActiveIdx !== newIdx && stateTrace.codeLineNodes[stateTrace.codeActiveIdx]) {
      var prevLine = stateTrace.codeLineNodes[stateTrace.codeActiveIdx];
      prevLine.classList.remove("is-active", "is-rek");
      prevLine.removeAttribute("data-active-line");
    }

    stateTrace.codeActiveIdx = newIdx;
    if (newIdx !== -1 && stateTrace.codeLineNodes[newIdx]) {
      var activeLine = stateTrace.codeLineNodes[newIdx];
      activeLine.classList.add("is-active");
      activeLine.classList.toggle("is-rek", modeKode === "rekursif");
      activeLine.setAttribute("data-active-line", "1");
    }
  }

  /* ---------------- Render Main Step ---------------- */
  function renderLangkah(indeks) {
    var data = stateTrace.dataTrace;
    if (!data || !data.langkah || data.langkah.length === 0) return;

    if (indeks < 0) indeks = 0;
    if (indeks >= data.langkah.length) indeks = data.langkah.length - 1;
    stateTrace.indeksLangkah = indeks;

    var langkah = data.langkah[indeks];
    var aktif = langkah.indeks_aktif || [];
    var totalLangkah = data.langkah.length;
    var isRek = data.metode === "rekursif";
    var persen = Math.round(((indeks + 1) / totalLangkah) * 100);
    var nomorBaris = langkah.baris_kode || 0;
    var pointerI = !isRek ? ekstrakPosisiPointerIteratif(langkah) : -1;

    var elCounter = el("traceStepCounter");
    var elProgress = el("traceProgressBar");
    var elSlider = el("traceStepSlider");
    var elSavedCount = el("vizSavedCount");
    var elTotalComb = el("traceTotalComb");
    var savedTabBadge = el("vizSavedCountBadge");
    var elSourceBadge = el("traceSourceBadge");

    if (elCounter) elCounter.textContent = (indeks + 1) + " / " + totalLangkah;
    if (elProgress) {
      elProgress.style.width = persen + "%";
      elProgress.className = "viz-timeline-fill" + (isRek ? " is-rek" : "");
      elProgress.setAttribute("aria-valuenow", String(persen));
    }
    if (elSlider) {
      elSlider.max = String(totalLangkah - 1);
      elSlider.value = String(indeks);
      elSlider.disabled = false;
    }

    var markers = document.querySelectorAll("#vizTimelineMarkers .viz-marker-dot");
    for (var m = 0; m < markers.length; m++) {
      var mStep = parseInt(markers[m].getAttribute("data-step"), 10);
      markers[m].classList.toggle("is-passed", mStep <= indeks);
    }

    var savedList = langkah.hasil_sementara || [];
    if (elSavedCount) elSavedCount.textContent = String(savedList.length);
    if (elTotalComb) elTotalComb.textContent = String(data.total_kombinasi);
    if (savedTabBadge) {
      savedTabBadge.textContent = savedList.length + " / " + data.total_kombinasi;
      savedTabBadge.className = "viz-tab-count" + (isRek ? " is-rek" : "");
    }

    if (elSourceBadge) {
      if (data.sumber_elemen === "dataset") {
        elSourceBadge.textContent = "Sumber: Dataset terpilih";
        elSourceBadge.className = "badge rounded-pill badge-iteratif";
      } else {
        elSourceBadge.textContent = "Sumber: Label default (A–H)";
        elSourceBadge.className = "badge rounded-pill bg-light text-dark border";
      }
    }

    // Update Student Cards (satu fokus: warna + nomor posisi + naik halus!)
    for (var i = 0; i < stateTrace.poolNodes.length; i++) {
      var node = stateTrace.poolNodes[i];
      var posIdx = aktif.indexOf(i);
      var isSelected = posIdx !== -1;
      var isChecking = langkah.posisi_periksa === i;

      var cls = "viz-student-node";
      if (isSelected) cls += isRek ? " is-selected-rek" : " is-selected-iter";
      else if (aktif.length > 0 && !isChecking) cls += " is-dimmed";
      if (isChecking) cls += " is-checking";
      node.className = cls;

      var posBadge = node.querySelector(".viz-student-pos");
      if (posBadge) {
        if (isSelected) posBadge.textContent = "pos " + (posIdx + 1);
        else if (isChecking) posBadge.textContent = "cek";
        else posBadge.textContent = "";
      }
    }

    if (!isRek) {
      updateOdometerIteratif(data, langkah, pointerI);
    } else {
      renderPohonRekursiSVG(data, indeks);
      updateCallStackRekursif(data, langkah);
    }

    // One clear explanation sentence + accurate "Kenapa"
    var elJudul = el("traceStepTitle");
    var elDesc = el("traceStepDesc");
    var elBadge = el("traceActionBadge");
    var elLineBadge = el("traceLineBadge");
    var elEduCompact = el("vizEduCompact");

    if (elJudul) elJudul.textContent = langkah.judul;
    if (elDesc) elDesc.textContent = langkah.penjelasan;
    if (elBadge) {
      elBadge.textContent = langkah.aksi.toUpperCase();
      elBadge.className = "badge rounded-pill trace-badge-" + langkah.aksi;
    }
    if (elLineBadge) {
      elLineBadge.textContent = nomorBaris > 0 ? "Baris " + nomorBaris : "Baris -";
    }
    if (elEduCompact) {
      elEduCompact.innerHTML = "<strong>Kenapa:</strong> " + escapeHtml(buatAlasanLangkah(data, langkah, pointerI));
    }

    updateSavedCombinations(data, savedList);
    renderPanelKode(data.metode, nomorBaris);

    if (langkah.aksi === "stop") tampilkanFinishCard(data);
    perbaruiStatusTombol();
  }

  function updateOdometerIteratif(data, langkah, pointerI) {
    var infoEl = el("vizIterPointerInfo");
    if (infoEl) infoEl.textContent = pointerI >= 0 ? "i = " + pointerI : "i: -";

    var aktif = langkah.indeks_aktif || [];
    var baris = langkah.baris_kode || 0;
    var bitTerpilih = {};
    var i;

    for (i = 0; i < aktif.length; i++) bitTerpilih[aktif[i]] = true;

    // Pada langkah update, indeks di bawah pointer telah di-reset menjadi 0
    // dan bit pada posisi_periksa disetel menjadi 1.
    if (langkah.aksi === "update" && pointerI >= 0) {
      for (i = 0; i < pointerI; i++) delete bitTerpilih[i];
      bitTerpilih[pointerI] = true;
    }

    for (var p = 0; p < stateTrace.odoNodes.length; p++) {
      var card = stateTrace.odoNodes[p];
      var val = bitTerpilih[p] ? 1 : 0;
      var isPointer = p === pointerI;
      var isBumped = langkah.aksi === "update" && isPointer;
      var isSwept = langkah.aksi === "update" && pointerI >= 0 && p < pointerI;

      var cls = "viz-odo-slot";
      if (isPointer) cls += " is-pointer";
      if (isBumped) cls += " is-bumped";
      if (isSwept) cls += " is-swept";
      card.className = cls;

      var numEl = card.querySelector(".viz-odo-number");
      var statusEl = card.querySelector(".viz-odo-status-chip");
      var ptrTag = card.querySelector(".viz-odo-pointer-tag");

      if (numEl) numEl.textContent = String(val);
      if (statusEl) {
        if (isBumped) statusEl.textContent = "disetel 1";
        else if (isSwept) statusEl.textContent = "di-reset 0";
        else if (isPointer) statusEl.textContent = "diperiksa";
        else statusEl.textContent = val === 1 ? "dipilih" : "tidak dipilih";
      }
      if (ptrTag) ptrTag.classList.toggle("d-none", !isPointer);
    }

    geserKeBitAktif(stateTrace.odoNodes[pointerI]);
  }

  // Geser baris bit seperlunya (hanya horizontal) agar slot yang ditunjuk i terlihat.
  function geserKeBitAktif(slot) {
    if (!slot || !slot.parentElement) return;
    var baris = slot.parentElement;
    var kotakBaris = baris.getBoundingClientRect();
    var kotakSlot = slot.getBoundingClientRect();
    var jarak = 12;
    var delta = 0;

    if (kotakSlot.left < kotakBaris.left + jarak) delta = kotakSlot.left - kotakBaris.left - jarak;
    else if (kotakSlot.right > kotakBaris.right - jarak) delta = kotakSlot.right - kotakBaris.right + jarak;
    if (delta === 0) return;

    var useInstant = prefersReducedMotion() || stateTrace.kecepatan >= 1.5;
    baris.scrollBy({ left: delta, behavior: useInstant ? "auto" : "smooth" });
  }

  function updateCallStackRekursif(data, langkah) {
    var stack = langkah.stack_panggilan || [];
    var depthBadge = el("vizRekDepthBadge");
    var depthFill = el("vizDepthFill");
    var stackBox = el("traceCallStack");

    if (depthBadge) depthBadge.textContent = "Kedalaman: " + stack.length + " / " + data.n;
    if (depthFill) depthFill.style.width = (data.n > 0 ? Math.min(100, Math.round((stack.length / data.n) * 100)) : 0) + "%";
    if (stackBox) {
      if (stack.length === 0) {
        stackBox.innerHTML = '<span class="text-muted" style="font-size:0.74rem;">kosong</span>';
      } else {
        var html = "";
        for (var s = stack.length - 1; s >= 0; s--) {
          html += '<div class="viz-stack-frame' + (s === stack.length - 1 ? " is-top" : "") + '">' + escapeHtml(stack[s]) + "</div>";
        }
        stackBox.innerHTML = html;
      }
    }
  }

  function updateSavedCombinations(data, savedList) {
    var box = el("traceResultsList");
    if (!box) return;
    if (savedList.length === 0) {
      box.innerHTML = '<span class="small text-muted">Belum ada kombinasi tersimpan pada langkah ini.</span>';
      stateTrace.savedChipsCount = 0;
      return;
    }
    var isRek = data.metode === "rekursif";
    if (stateTrace.savedChipsCount > 0 && savedList.length >= stateTrace.savedChipsCount) {
      var prevNewest = box.querySelector(".is-newest");
      if (prevNewest && savedList.length > stateTrace.savedChipsCount) prevNewest.classList.remove("is-newest");
      for (var j = stateTrace.savedChipsCount; j < savedList.length; j++) {
        var chip = document.createElement("span");
        chip.className = "result-chip-item " + (isRek ? "chip-rek" : "chip-iter") + (j === savedList.length - 1 ? " is-newest" : "");
        chip.textContent = (j + 1) + ". " + savedList[j];
        box.appendChild(chip);
      }
      stateTrace.savedChipsCount = savedList.length;
      box.scrollTop = box.scrollHeight;
      return;
    }
    var html = "";
    for (var i = 0; i < savedList.length; i++) {
      html +=
        '<span class="result-chip-item ' +
        (isRek ? "chip-rek" : "chip-iter") +
        (i === savedList.length - 1 ? " is-newest" : "") +
        '">' + (i + 1) + ". " + escapeHtml(savedList[i]) + "</span>";
    }
    box.innerHTML = html;
    stateTrace.savedChipsCount = savedList.length;
  }

  function perbaruiPreviewModeDanRumus() {
    var inputMetode = el("traceMethod");
    var inputN = el("traceInputN");
    var metode = inputMetode ? inputMetode.value : "iteratif";
    var nVal = inputN ? parseInt(inputN.value, 10) : 5;

    var iterView = el("vizIteratifView");
    var rekView = el("vizRekursifView");
    var formula = el("vizFormulaPreview");
    var isRek = metode === "rekursif";

    if (iterView) iterView.classList.toggle("d-none", isRek);
    if (rekView) rekView.classList.toggle("d-none", !isRek);
    if (formula) {
      formula.textContent =
        !isNaN(nVal) && nVal >= 0 && nVal <= 8
          ? "2^" + nVal + " = " + Math.pow(2, nVal) + " subset"
          : "2^n tidak valid";
    }
  }

  function perbaruiStatusTombol() {
    var btnPlay = el("btnTracePlayPause");
    var playIcon = el("vizPlayIcon");
    var playLabel = el("vizPlayLabel");
    var btnReset = el("btnTraceReset");
    var btnPrev = el("btnTracePrev");
    var btnNext = el("btnTraceNext");

    var punyaData = stateTrace.dataTrace !== null && stateTrace.dataTrace.langkah.length > 0;
    var diAwal = !punyaData || stateTrace.indeksLangkah <= 0;
    var selesai = punyaData && stateTrace.indeksLangkah >= stateTrace.dataTrace.langkah.length - 1;

    if (btnPlay) btnPlay.classList.toggle("is-playing", stateTrace.sedangBerjalan);
    if (playIcon) playIcon.className = stateTrace.sedangBerjalan ? "bi bi-pause-fill" : "bi bi-play-fill";
    if (playLabel) playLabel.textContent = stateTrace.sedangBerjalan ? "Pause" : selesai ? "Replay" : "Play";
    if (btnReset) btnReset.disabled = !punyaData && !stateTrace.sedangBerjalan;
    if (btnPrev) btnPrev.disabled = !punyaData || diAwal;
    if (btnNext) btnNext.disabled = !punyaData || selesai;
  }

  function ambilInputTrace() {
    var inputN = el("traceInputN");
    var inputMetode = el("traceMethod");
    var chkDataset = el("traceUseDataset");
    var nVal = inputN ? parseInt(inputN.value, 10) : 5;
    var pakaiDataset = chkDataset ? chkDataset.checked : true;
    var elemen = [];
    if (pakaiDataset && !isNaN(nVal) && nVal > 0 && nVal <= 8) {
      elemen = ambilStudentTerpilihDariDataset(nVal);
    }
    return {
      n: nVal,
      metode: inputMetode ? inputMetode.value : "iteratif",
      elemen: elemen
    };
  }

  async function muatTraceJikaPerlu() {
    var input = ambilInputTrace();
    if (isNaN(input.n) || input.n < 1 || input.n > 8) {
      tampilkanPesan("Input tidak valid: nilai n untuk visualisasi harus antara 1 sampai 8.", "danger");
      return false;
    }
    var kunciParam = input.n + "-" + input.metode + "-" + input.elemen.join(",");
    if (stateTrace.dataTrace && stateTrace.parameterTerakhir === kunciParam) return true;

    tampilkanPesan("Memuat trace dari backend Go (/api/trace)...", "info");
    try {
      var res = await fetch("/api/trace", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input)
      });
      var json = await res.json();
      if (!res.ok || !json.langkah || json.langkah.length === 0) {
        tampilkanPesan(json.error || "Gagal mengambil trace dari backend Go.", "danger");
        return false;
      }

      stateTrace.dataTrace = json;
      stateTrace.parameterTerakhir = kunciParam;
      stateTrace.indeksLangkah = 0;
      stateTrace.treeData = json.metode === "rekursif" ? bangunPohonRekursi(json) : null;

      perbaruiPreviewModeDanRumus();
      bangunPoolDOM(json);
      bangunTimelineMarkers(json);
      tampilkanPesan("", "info");
      return true;
    } catch (err) {
      console.error("Trace fetch error:", err);
      tampilkanPesan("Tidak bisa menghubungi /api/trace. Pastikan server Go berjalan.", "danger");
      return false;
    }
  }

  async function togglePlayPause() {
    if (stateTrace.sedangBerjalan) {
      hentikanTimer();
      tampilkanPesan("Dijeda — pakai Previous/Next atau geser timeline untuk mengamati langkah ini.", "warning");
      perbaruiStatusTombol();
      return;
    }
    var siap = await muatTraceJikaPerlu();
    if (!siap) {
      perbaruiStatusTombol();
      return;
    }
    if (stateTrace.indeksLangkah >= stateTrace.dataTrace.langkah.length - 1) {
      stateTrace.indeksLangkah = 0;
      stateTrace.savedChipsCount = 0;
    }
    tampilkanPesan("", "info");
    stateTrace.sedangBerjalan = true;
    renderLangkah(stateTrace.indeksLangkah);
    jadwalkanLangkahBerikutnya();
  }

  function restartDanPutar() {
    if (!stateTrace.dataTrace) return;
    hentikanTimer();
    tampilkanPesan("", "info");
    stateTrace.indeksLangkah = 0;
    stateTrace.savedChipsCount = 0;
    stateTrace.sedangBerjalan = true;
    renderLangkah(0);
    jadwalkanLangkahBerikutnya();
  }

  function langkahMundur() {
    if (!stateTrace.dataTrace) return;
    hentikanTimer();
    tampilkanPesan("", "info");
    renderLangkah(stateTrace.indeksLangkah - 1);
  }

  function langkahMaju() {
    if (!stateTrace.dataTrace) return;
    hentikanTimer();
    tampilkanPesan("", "info");
    renderLangkah(stateTrace.indeksLangkah + 1);
  }

  function resetVisualisasi() {
    hentikanTimer();
    stateTrace.dataTrace = null;
    stateTrace.indeksLangkah = 0;
    stateTrace.parameterTerakhir = "";
    stateTrace.poolNodes = [];
    stateTrace.odoNodes = [];
    stateTrace.savedChipsCount = 0;
    stateTrace.treeData = null;

    var elCounter = el("traceStepCounter");
    var elProgress = el("traceProgressBar");
    var elSlider = el("traceStepSlider");
    var elMarkers = el("vizTimelineMarkers");
    var elSaved = el("vizSavedCount");
    var elTotal = el("traceTotalComb");
    var sTabB = el("vizSavedCountBadge");
    var elPool = el("traceElementsContainer");
    var elOdo = el("vizOdometerRow");
    var elResults = el("traceResultsList");
    var elTree = el("vizTreeSvg");
    var elStack = el("traceCallStack");
    var elDepth = el("vizRekDepthBadge");
    var elDepthFill = el("vizDepthFill");
    var elJudul = el("traceStepTitle");
    var elDesc = el("traceStepDesc");
    var elBadge = el("traceActionBadge");
    var elLineBadge = el("traceLineBadge");
    var elEduC = el("vizEduCompact");
    var elSourceBadge = el("traceSourceBadge");
    var elPtr = el("vizIterPointerInfo");
    var elPoolCount = el("vizPoolCount");
    var selectMetode = el("traceMethod");

    if (elCounter) elCounter.textContent = "0 / 0";
    if (elProgress) elProgress.style.width = "0%";
    if (elSlider) { elSlider.value = "0"; elSlider.max = "0"; elSlider.disabled = true; }
    if (elMarkers) elMarkers.innerHTML = "";
    if (elSaved) elSaved.textContent = "0";
    if (elTotal) elTotal.textContent = "0";
    if (sTabB) sTabB.textContent = "0 / 0";
    if (elPoolCount) elPoolCount.textContent = "0";
    if (elPtr) elPtr.textContent = "i: -";
    if (elPool) elPool.innerHTML = '<span class="text-muted">Tekan <strong>Play</strong> untuk memulai visualisasi.</span>';
    if (elOdo) elOdo.innerHTML = '<span class="text-muted">Slot indeks akan tampil saat animasi berjalan.</span>';
    if (elResults) elResults.innerHTML = '<span class="small text-muted">Belum ada kombinasi tersimpan.</span>';
    if (elTree) { elTree.innerHTML = ""; delete elTree.dataset.builtKey; }
    if (elStack) elStack.innerHTML = '<span class="text-muted" style="font-size:0.74rem;">kosong</span>';
    if (elDepth) elDepth.textContent = "Kedalaman: 0 / 0";
    if (elDepthFill) elDepthFill.style.width = "0%";
    if (elJudul) elJudul.textContent = "Siap Memulai";
    if (elDesc) elDesc.textContent = "Pilih algoritma, tentukan nilai n (semua ukuran 0..n), lalu tekan Play.";
    if (elBadge) { elBadge.textContent = "SIAP"; elBadge.className = "badge rounded-pill bg-secondary"; }
    if (elLineBadge) elLineBadge.textContent = "Baris -";
    if (elEduC) elEduC.innerHTML = "<strong>Kenapa:</strong> Menunggu visualisasi dimulai.";
    if (elSourceBadge) {
      elSourceBadge.textContent = "Menunggu trace";
      elSourceBadge.className = "badge rounded-pill bg-light text-dark border";
    }

    perbaruiPreviewModeDanRumus();
    renderPanelKode(selectMetode ? selectMetode.value : "iteratif", 0);
    tampilkanPesan("", "info");
    perbaruiStatusTombol();
  }

  function inisialisasi() {
    var btnPlay = el("btnTracePlayPause");
    if (!btnPlay) return;

    var btnReset = el("btnTraceReset");
    var btnPrev = el("btnTracePrev");
    var btnNext = el("btnTraceNext");
    var slider = el("traceStepSlider");
    var selectMetode = el("traceMethod");
    var inputN = el("traceInputN");
    var speedBtns = document.querySelectorAll("#vizSpeedGroup .viz-speed-btn");

    btnPlay.addEventListener("click", togglePlayPause);
    if (btnReset) btnReset.addEventListener("click", resetVisualisasi);
    if (btnPrev) btnPrev.addEventListener("click", langkahMundur);
    if (btnNext) btnNext.addEventListener("click", langkahMaju);

    if (slider) {
      slider.addEventListener("input", function () {
        if (!stateTrace.dataTrace) return;
        hentikanTimer();
        tampilkanPesan("", "info");
        renderLangkah(parseInt(slider.value, 10));
      });
    }

    for (var s = 0; s < speedBtns.length; s++) {
      speedBtns[s].addEventListener("click", function () {
        stateTrace.kecepatan = parseFloat(this.getAttribute("data-speed")) || 1;
        for (var j = 0; j < speedBtns.length; j++) speedBtns[j].classList.toggle("active", speedBtns[j] === this);
        if (stateTrace.sedangBerjalan) {
          clearTimeout(stateTrace.timerId);
          stateTrace.timerId = null;
          jadwalkanLangkahBerikutnya();
        }
      });
    }

    function onConfigChange() {
      perbaruiPreviewModeDanRumus();
      if (!stateTrace.sedangBerjalan && selectMetode) renderPanelKode(selectMetode.value || "iteratif", 0);
      if (stateTrace.dataTrace) {
        hentikanTimer();
        var inputNow = ambilInputTrace();
        var kunciNow = inputNow.n + "-" + inputNow.metode + "-" + inputNow.elemen.join(",");
        if (kunciNow !== stateTrace.parameterTerakhir) {
          tampilkanPesan("Parameter berubah — tekan Play untuk memuat trace baru.", "warning");
        }
        perbaruiStatusTombol();
      }
    }

    if (selectMetode) selectMetode.addEventListener("change", onConfigChange);
    if (inputN) inputN.addEventListener("input", onConfigChange);

    document.addEventListener("keydown", function (ev) {
      var section = el("section-visualisasi");
      if (!section || !section.classList.contains("active")) return;
      var tag = ev.target && ev.target.tagName ? ev.target.tagName.toLowerCase() : "";
      if (tag === "input" || tag === "select" || tag === "textarea") return;

      if (ev.code === "Space") { ev.preventDefault(); togglePlayPause(); }
      else if (ev.code === "ArrowRight") { ev.preventDefault(); langkahMaju(); }
      else if (ev.code === "ArrowLeft") { ev.preventDefault(); langkahMundur(); }
      else if (ev.key === "r" || ev.key === "R") { if (stateTrace.dataTrace) { ev.preventDefault(); restartDanPutar(); } }
    });

    perbaruiPreviewModeDanRumus();
    renderPanelKode(selectMetode ? selectMetode.value : "iteratif", 0);
    perbaruiStatusTombol();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", inisialisasi);
  } else {
    inisialisasi();
  }
})();