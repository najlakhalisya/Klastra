/* =========================================================
   Klastra — Halaman Analisis Kompleksitas (Ringkas & Playful)
   Fokus: Rumus Vertikal, Iteratif vs Rekursif, Topik & Doodle
   ========================================================= */

(function () {
  "use strict";

  function pecahan(atas, bawah) {
    return (
      '<span class="anl-frac">' +
        '<span class="anl-frac-num">' + atas + '</span>' +
        '<span class="anl-frac-den">' + bawah + '</span>' +
      '</span>'
    );
  }

  function avatarNajla() {
    return (
      '<svg viewBox="0 0 120 120" role="img" aria-label="Doodle avatar Najla Khalisya berkerudung dan berkacamata">' +
        '<defs>' +
          '<linearGradient id="najlaKerudung" x1="0" y1="0" x2="1" y2="1">' +
            '<stop offset="0%" stop-color="#c4b5fd"/>' +
            '<stop offset="100%" stop-color="#99f6e4"/>' +
          '</linearGradient>' +
        '</defs>' +
        '<circle cx="19" cy="24" r="3" fill="#a78bfa" opacity="0.75"/>' +
        '<path d="M97 18 l2.4 4.8 4.8 2.4 -4.8 2.4 -2.4 4.8 -2.4 -4.8 -4.8 -2.4 4.8 -2.4z" fill="#2dd4bf" opacity="0.88"/>' +
        '<path d="M22 96 C22 76, 98 76, 98 96 L100 112 L20 112 Z" fill="url(#najlaKerudung)" stroke="#334155" stroke-width="2.6" stroke-linejoin="round"/>' +
        '<path d="M25 56 C25 26, 95 26, 95 56 C95 82, 85 95, 60 95 C35 95, 25 82, 25 56 Z" fill="url(#najlaKerudung)" stroke="#334155" stroke-width="2.6" stroke-linejoin="round"/>' +
        '<path d="M36 58 C36 41, 84 41, 84 58 C84 74, 74 84, 60 84 C46 84, 36 74, 36 58 Z" fill="#ffe7d6" stroke="#334155" stroke-width="2.4"/>' +
        '<path d="M36 52 C43 43, 77 43, 84 52" fill="none" stroke="#334155" stroke-width="2.3" stroke-linecap="round"/>' +
        '<circle cx="49" cy="60" r="8.2" fill="rgba(255,255,255,0.48)" stroke="#334155" stroke-width="2.4"/>' +
        '<circle cx="71" cy="60" r="8.2" fill="rgba(255,255,255,0.48)" stroke="#334155" stroke-width="2.4"/>' +
        '<line x1="57.2" y1="60" x2="62.8" y2="60" stroke="#334155" stroke-width="2.3"/>' +
        '<circle cx="49" cy="60" r="2.2" fill="#1e293b"/>' +
        '<circle cx="71" cy="60" r="2.2" fill="#1e293b"/>' +
        '<ellipse cx="42.5" cy="69" rx="4.2" ry="2.4" fill="#fda4af" opacity="0.72"/>' +
        '<ellipse cx="77.5" cy="69" rx="4.2" ry="2.4" fill="#fda4af" opacity="0.72"/>' +
        '<path d="M53.5 72 Q60 77.5 66.5 72" fill="none" stroke="#334155" stroke-width="2.3" stroke-linecap="round"/>' +
        '<path d="M38 92 C48 100, 72 100, 82 92" fill="none" stroke="#334155" stroke-width="2.2" stroke-linecap="round"/>' +
      '</svg>'
    );
  }

  function avatarAndra() {
    return (
      '<svg viewBox="0 0 120 120" role="img" aria-label="Doodle avatar M. Andra Putra W. berambut merah">' +
        '<defs>' +
          '<linearGradient id="andraRambut" x1="0" y1="0" x2="1" y2="1">' +
            '<stop offset="0%" stop-color="#f87171"/>' +
            '<stop offset="100%" stop-color="#fb923c"/>' +
          '</linearGradient>' +
          '<linearGradient id="andraBaju" x1="0" y1="0" x2="1" y2="1">' +
            '<stop offset="0%" stop-color="#7dd3fc"/>' +
            '<stop offset="100%" stop-color="#6ee7b7"/>' +
          '</linearGradient>' +
        '</defs>' +
        '<path d="M22 22 l2 4 4 2 -4 2 -2 4 -2 -4 -4 -2 4 -2z" fill="#38bdf8" opacity="0.88"/>' +
        '<circle cx="99" cy="27" r="3.2" fill="#fb923c" opacity="0.78"/>' +
        '<path d="M22 100 C24 82, 96 82, 98 100 L100 112 L20 112 Z" fill="url(#andraBaju)" stroke="#334155" stroke-width="2.6" stroke-linejoin="round"/>' +
        '<path d="M46 87 L60 98 L74 87" fill="#fffcf7" stroke="#334155" stroke-width="2.2" stroke-linejoin="round"/>' +
        '<rect x="52" y="79" width="16" height="12" rx="5" fill="#ffe1c9" stroke="#334155" stroke-width="2.2"/>' +
        '<circle cx="34" cy="60" r="6" fill="#ffe1c9" stroke="#334155" stroke-width="2.3"/>' +
        '<circle cx="86" cy="60" r="6" fill="#ffe1c9" stroke="#334155" stroke-width="2.3"/>' +
        '<path d="M35 55 C35 37, 85 37, 85 55 C85 73, 75 84, 60 84 C45 84, 35 73, 35 55 Z" fill="#ffe1c9" stroke="#334155" stroke-width="2.5"/>' +
        '<path d="M31 53 C28 31, 46 21, 61 23 C78 21, 93 33, 89 53 C84 44, 77 40, 71 45 C65 37, 54 38, 49 46 C43 40, 36 45, 31 53 Z" fill="url(#andraRambut)" stroke="#334155" stroke-width="2.5" stroke-linejoin="round"/>' +
        '<path d="M52 24 C56 17, 65 18, 68 25" fill="url(#andraRambut)" stroke="#334155" stroke-width="2.3" stroke-linecap="round"/>' +
        '<path d="M44 53 Q49 50 54 53" fill="none" stroke="#334155" stroke-width="2" stroke-linecap="round"/>' +
        '<path d="M66 53 Q71 50 76 53" fill="none" stroke="#334155" stroke-width="2" stroke-linecap="round"/>' +
        '<circle cx="49" cy="60" r="2.5" fill="#1e293b"/>' +
        '<circle cx="71" cy="60" r="2.5" fill="#1e293b"/>' +
        '<ellipse cx="42" cy="68" rx="4" ry="2.2" fill="#fda4af" opacity="0.62"/>' +
        '<ellipse cx="78" cy="68" rx="4" ry="2.2" fill="#fda4af" opacity="0.62"/>' +
        '<path d="M52 70 Q61 78 69 69" fill="none" stroke="#334155" stroke-width="2.4" stroke-linecap="round"/>' +
      '</svg>'
    );
  }

  function buatHtml() {
    return (
      '<div class="anl-compact">' +
        '<div class="anl-head">' +
          '<div>' +
            '<span class="anl-kicker"><i class="bi bi-cpu-fill"></i> Ringkasan Kompleksitas</span>' +
            '<h2 class="anl-title">Analisis Kompleksitas Klastra</h2>' +
            '<p class="anl-sub">Perbandingan ringkas kombinasi iteratif dan rekursif sesuai implementasi Go.</p>' +
          '</div>' +
        '</div>' +

        '<div class="anl-grid-2">' +
          '<article class="anl-card iter">' +
            '<div class="anl-card-head">' +
              '<span class="anl-badge mint">✦ Kombinasi Iteratif</span>' +
              '<h3 class="anl-card-title">Analisis Kompleksitas</h3>' +
            '</div>' +

            '<div class="anl-formula-grid">' +
              '<div class="anl-formula-box">' +
                '<span class="anl-formula-lbl">Kompleksitas Waktu</span>' +
                '<div class="anl-math">' +
                  '<span class="anl-math-row">Traversal = O(2ⁿ)</span>' +
                  '<span class="anl-math-row anl-math-sub">Mengunjungi seluruh 2ⁿ subset</span>' +
                  '<span class="anl-tech-note">Implementasi Go: + pembentukan idx, total &Theta;(n · 2ⁿ)</span>' +
                '</div>' +
              '</div>' +
              '<div class="anl-formula-box">' +
                '<span class="anl-formula-lbl">Kompleksitas Ruang</span>' +
                '<div class="anl-math">' +
                  '<span class="anl-math-row">S<sub>bantu</sub> = O(n)</span>' +
                  '<span class="anl-math-row anl-math-sub">array pilih &amp; idx (stack O(1))</span>' +
                '</div>' +
              '</div>' +
            '</div>' +

            '<ul class="anl-list">' +
              '<li><span class="anl-dot pro">+</span><span><strong>Kelebihan:</strong> Tanpa overhead <em>call stack</em> dan aman dari <em>stack overflow</em>.</span></li>' +
              '<li><span class="anl-dot con">−</span><span><strong>Kekurangan:</strong> Pembaruan indeks dari kanan perlu dibaca lebih teliti.</span></li>' +
            '</ul>' +

            '<button type="button" class="anl-toggle-btn" data-toggle-target="anlMoreIter" aria-expanded="false">' +
              '<span>Lihat Penjelasan</span>' +
              '<span class="anl-toggle-icon">▾</span>' +
            '</button>' +
            '<div id="anlMoreIter" class="anl-more">' +
              'Pada <code>kombinasi_iteratif.go</code>, penghitung biner <code>pilih[0..n-1]</code> menelusuri tepat <strong>2ⁿ</strong> subset ' +
              '(ukuran 0 sampai n). Perubahan bit penghitung saja membutuhkan <strong>&Theta;(2ⁿ)</strong> (&lt; 2 · 2ⁿ perubahan bit), tetapi setiap subset memindai ' +
              '<code>n</code> elemen untuk membentuk ulang array <code>idx</code> sehingga total traversal + pembentukan <code>idx</code> adalah <strong>&Theta;(n · 2ⁿ)</strong>.' +
            '</div>' +
          '</article>' +

          '<article class="anl-card rec">' +
            '<div class="anl-card-head">' +
              '<span class="anl-badge lav">◆ Kombinasi Rekursif</span>' +
              '<h3 class="anl-card-title">Analisis Kompleksitas</h3>' +
            '</div>' +

            '<div class="anl-formula-grid">' +
              '<div class="anl-formula-box">' +
                '<span class="anl-formula-lbl">Kompleksitas Waktu</span>' +
                '<div class="anl-math">' +
                  '<span class="anl-math-row">Traversal = O(2ⁿ)</span>' +
                  '<span class="anl-math-row anl-math-sub">Mengunjungi seluruh 2ⁿ subset</span>' +
                  '<span class="anl-tech-note">Bila callback membaca anggota, total dapat mencapai &Theta;(n · 2ⁿ)</span>' +
                '</div>' +
              '</div>' +
              '<div class="anl-formula-box">' +
                '<span class="anl-formula-lbl">Kompleksitas Ruang</span>' +
                '<div class="anl-math">' +
                  '<span class="anl-math-row">S<sub>bantu</sub> = O(n)</span>' +
                  '<span class="anl-math-row anl-math-sub">call stack kedalaman n + idx</span>' +
                '</div>' +
              '</div>' +
            '</div>' +

            '<ul class="anl-list">' +
              '<li><span class="anl-dot pro">+</span><span><strong>Kelebihan:</strong> Intuitif dan mudah digambarkan sebagai pohon keputusan.</span></li>' +
              '<li><span class="anl-dot con">−</span><span><strong>Kekurangan:</strong> Membawa beban pemanggilan fungsi berulang dan memori stack.</span></li>' +
            '</ul>' +

            '<button type="button" class="anl-toggle-btn" data-toggle-target="anlMoreRec" aria-expanded="false">' +
              '<span>Lihat Penjelasan</span>' +
              '<span class="anl-toggle-icon">▾</span>' +
            '</button>' +
            '<div id="anlMoreRec" class="anl-more">' +
              'Pada <code>kombinasi_rekursif.go</code>, setiap elemen memiliki 2 cabang: <strong>include</strong> dan <strong>exclude</strong> tanpa pruning. ' +
              'Total simpul adalah 2<sup>n+1</sup> &minus; 1 dengan tepat <strong>2ⁿ</strong> daun; traversal dengan callback <code>O(1)</code> membutuhkan <strong>&Theta;(2ⁿ)</strong>. ' +
              'Jika callback membaca/menyalin seluruh anggota, total kerja callback dapat mencapai &Sigma; m · C(n, m) = n · 2<sup>n&minus;1</sup> = <strong>&Theta;(n · 2ⁿ)</strong>.' +
            '</div>' +
          '</article>' +
        '</div>' +

        '<section class="anl-topic-card">' +
          '<div class="anl-topic-top">' +
            '<div class="anl-topic-text">' +
              '<div class="anl-topic-chips">' +
                '<span class="anl-badge sky">Klastra</span>' +
                '<span class="anl-badge lav">Kelas IF-49-12</span>' +
                '<span class="anl-badge pink">Topik #186</span>' +
              '</div>' +
              '<h3 class="anl-card-title mt-1">Catatan Topik &amp; Identitas Kelompok</h3>' +
              '<p>' +
                'Proyek <strong>Klastra</strong> menelusuri seluruh kombinasi ukuran <strong>0 sampai n</strong> (<em>power set</em>). ' +
                'Berdasarkan Teorema Binomial, &Sigma; C(n, k) untuk k = 0..n = <strong>2ⁿ</strong> subset. ' +
                '<strong>Traversal = O(2ⁿ)</strong> untuk kedua algoritma. ' +
                'Catatan implementasi Go: iteratif membentuk ulang <code>idx</code> tiap subset (total <code>&Theta;(n · 2ⁿ)</code>); rekursif dapat mencapai <code>&Theta;(n · 2ⁿ)</code> bila callback membaca seluruh anggota.' +
              '</p>' +
            '</div>' +
            '<div class="anl-topic-math" aria-label="Rumus kompleksitas aktual">' +
              '<div class="anl-math">' +
                '<span class="anl-math-row anl-vs-actual">Traversal = O(2ⁿ)</span>' +
                '<span class="anl-math-row anl-math-sub">&Sigma; C(n, k) = 2ⁿ (k = 0..n)</span>' +
                '<span class="anl-math-row anl-math-sub">dengan baca anggota: &Theta;(n · 2ⁿ)</span>' +
              '</div>' +
            '</div>' +
          '</div>' +

          '<div class="anl-team">' +
            '<article class="anl-member najla">' +
              '<div class="anl-avatar">' + avatarNajla() + '</div>' +
              '<div class="anl-member-meta">' +
                '<span class="anl-member-tag">Anggota 1</span>' +
                '<h4 class="anl-member-name">Najla Khalisya</h4>' +
                '<p class="anl-member-nim">103012500327</p>' +
              '</div>' +
            '</article>' +

            '<article class="anl-member andra">' +
              '<div class="anl-avatar">' + avatarAndra() + '</div>' +
              '<div class="anl-member-meta">' +
                '<span class="anl-member-tag">Anggota 2</span>' +
                '<h4 class="anl-member-name">M. Andra Putra W.</h4>' +
                '<p class="anl-member-nim">103012500242</p>' +
              '</div>' +
            '</article>' +
          '</div>' +
        '</section>' +
      '</div>'
    );
  }

  function pasangToggle() {
    document.querySelectorAll("#section-analisis .anl-toggle-btn").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var targetId = btn.getAttribute("data-toggle-target");
        var panel = document.getElementById(targetId);
        if (!panel) {
          return;
        }
        var sedangBuka = panel.classList.toggle("open");
        btn.setAttribute("aria-expanded", sedangBuka ? "true" : "false");
        btn.querySelector("span").textContent = sedangBuka ? "Tutup Penjelasan" : "Lihat Penjelasan";
      });
    });
  }

  function inisialisasi() {
    var section = document.getElementById("section-analisis");
    if (!section) {
      return;
    }
    section.innerHTML = buatHtml();
    pasangToggle();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", inisialisasi);
  } else {
    inisialisasi();
  }
})();