/* =====================================================================
   Klastra — Custom Dropdown Component
   Mengganti popup native <select> agar rounded, pastel & sesuai tema Klastra.
   Tetap menjaga native <select> tersembunyi agar semua event listener aman.
   ===================================================================== */
(function () {
  "use strict";

  var ICON_META = {
    iteratif: { icon: "bi-arrow-repeat", tone: "teal" },
    rekursif: { icon: "bi-diagram-3-fill", tone: "indigo" },
    berurutan: { icon: "bi-list-ol", tone: "teal" },
    acak: { icon: "bi-shuffle", tone: "indigo" }
  };

  var openInstance = null;

  function getMeta(value) {
    return ICON_META[value] || { icon: "bi-circle-fill", tone: "indigo" };
  }

  function setAncestorElevate(wrap, active) {
    var nodes = [];
    var cur = wrap.parentElement;
    while (cur && cur !== document.body) {
      if (
        cur.classList.contains("lab-card") ||
        cur.classList.contains("ds-control-cloud") ||
        cur.classList.contains("viz-toolbar") ||
        cur.classList.contains("viz-toolbar-wrap")
      ) {
        cur.classList.toggle("has-open-dd", active);
      }
      cur = cur.parentElement;
    }
    return nodes;
  }

  function closeOpen() {
    if (!openInstance) return;
    openInstance.wrap.classList.remove("is-open");
    openInstance.trigger.setAttribute("aria-expanded", "false");
    setAncestorElevate(openInstance.wrap, false);
    openInstance = null;
  }

  function enhanceSelect(select) {
    if (!select || select.dataset.klastraEnhanced === "1") return;
    select.dataset.klastraEnhanced = "1";

    var wrap = document.createElement("div");
    wrap.className = "klastra-dd";
    if (select.classList.contains("viz-select-algo")) {
      wrap.classList.add("is-compact");
    }

    var trigger = document.createElement("button");
    trigger.type = "button";
    trigger.className = "klastra-dd-trigger";
    trigger.setAttribute("aria-haspopup", "listbox");
    trigger.setAttribute("aria-expanded", "false");
    var ariaLabel = select.getAttribute("aria-label");
    if (ariaLabel) trigger.setAttribute("aria-label", ariaLabel);

    var menu = document.createElement("div");
    menu.className = "klastra-dd-menu";
    menu.setAttribute("role", "listbox");

    var instance = { select: select, wrap: wrap, trigger: trigger, menu: menu };

    function renderTrigger() {
      var opt = select.options[select.selectedIndex] || select.options[0];
      var val = opt ? opt.value : "";
      var text = opt ? opt.textContent : "";
      var meta = getMeta(val);

      trigger.className = "klastra-dd-trigger tone-" + meta.tone;
      trigger.innerHTML =
        '<span class="klastra-dd-icon tone-' + meta.tone + '" aria-hidden="true">' +
        '<i class="bi ' + meta.icon + '"></i>' +
        "</span>" +
        '<span class="klastra-dd-label"></span>' +
        '<i class="bi bi-chevron-down klastra-dd-chevron" aria-hidden="true"></i>';
      trigger.querySelector(".klastra-dd-label").textContent = text;
    }

    function renderOptions() {
      menu.innerHTML = "";
      for (var i = 0; i < select.options.length; i++) {
        (function (opt) {
          var meta = getMeta(opt.value);
          var isSelected = opt.value === select.value;
          var btn = document.createElement("button");
          btn.type = "button";
          btn.className = "klastra-dd-option tone-" + meta.tone + (isSelected ? " is-selected" : "");
          btn.setAttribute("role", "option");
          btn.setAttribute("aria-selected", String(isSelected));
          btn.innerHTML =
            '<span class="klastra-dd-icon tone-' + meta.tone + '" aria-hidden="true">' +
            '<i class="bi ' + meta.icon + '"></i>' +
            "</span>" +
            '<span class="klastra-dd-opt-text"></span>' +
            '<i class="bi bi-check2 klastra-dd-check" aria-hidden="true"></i>';
          btn.querySelector(".klastra-dd-opt-text").textContent = opt.textContent;

          btn.addEventListener("click", function () {
            if (select.value !== opt.value) {
              select.value = opt.value;
              select.dispatchEvent(new Event("change", { bubbles: true }));
            }
            renderTrigger();
            renderOptions();
            closeOpen();
            trigger.focus();
          });

          menu.appendChild(btn);
        })(select.options[i]);
      }
    }

    trigger.addEventListener("click", function (ev) {
      ev.stopPropagation();
      var willOpen = !wrap.classList.contains("is-open");
      closeOpen();
      if (willOpen) {
        renderOptions();
        wrap.classList.add("is-open");
        trigger.setAttribute("aria-expanded", "true");
        setAncestorElevate(wrap, true);
        openInstance = instance;
      }
    });

    trigger.addEventListener("keydown", function (ev) {
      var opts = select.options;
      if (ev.key === "ArrowDown" || ev.key === "ArrowUp") {
        ev.preventDefault();
        var next = select.selectedIndex + (ev.key === "ArrowDown" ? 1 : -1);
        if (next < 0) next = opts.length - 1;
        if (next >= opts.length) next = 0;
        select.selectedIndex = next;
        select.dispatchEvent(new Event("change", { bubbles: true }));
        renderTrigger();
        renderOptions();
      } else if (ev.key === "Escape") {
        closeOpen();
      }
    });

    select.addEventListener("change", function () {
      renderTrigger();
      renderOptions();
    });

    // Keep native select hidden but accessible for form/JS
    select.classList.add("klastra-dd-native");
    select.tabIndex = -1;
    select.setAttribute("aria-hidden", "true");

    select.parentNode.insertBefore(wrap, select);
    wrap.appendChild(select);
    wrap.appendChild(trigger);
    wrap.appendChild(menu);

    renderTrigger();
    renderOptions();
  }

  function init() {
    var selects = document.querySelectorAll("select.form-select.cute-input");
    for (var i = 0; i < selects.length; i++) {
      enhanceSelect(selects[i]);
    }

    document.addEventListener("click", function (ev) {
      if (openInstance && !openInstance.wrap.contains(ev.target)) {
        closeOpen();
      }
    });

    document.addEventListener("keydown", function (ev) {
      if (ev.key === "Escape") closeOpen();
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
