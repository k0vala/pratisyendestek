/* Acil Hekimliği — kategorili ve öncelikli terim kartları dizini */
(function () {
  "use strict";
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var PAGE = 120;

  function esc(s) {
    return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }
  function fold(s) {
    var u = window.ACIL_SEARCH_UTIL;
    if (u && u.fold) return u.fold(s);
    return String(s || "").toLocaleLowerCase("tr")
      .replace(/ç/g, "c").replace(/ğ/g, "g").replace(/ı/g, "i").replace(/ö/g, "o").replace(/ş/g, "s").replace(/ü/g, "u");
  }
  var PRIO_LABEL = { 1: "Kritik", 2: "Öncelikli", 3: "Genel" };
  var PRIO_ICON = { 1: "🚩", 2: "⭐", 3: "•" };

  function init() {
    var grid = $("#termGrid");
    if (!grid) return;
    if (!window.ACIL_TERMS && window.ACIL_LAZY) {
      grid.innerHTML = '<div class="term-empty">Terim kartları yükleniyor…</div>';
      window.ACIL_LAZY.terms().then(initWithData, function () {
        grid.innerHTML = '<div class="term-empty">Terim kartları yüklenemedi. Bağlantını kontrol edip sayfayı yenile.</div>';
      });
      return;
    }
    initWithData();
  }

  function initWithData() {
    var grid = $("#termGrid");
    if (!grid) return;
    var TERMS = window.ACIL_TERMS || {};
    var items = Object.keys(TERMS).map(function (key) {
      var t = TERMS[key] || {};
      return {
        key: key,
        name: t.name || key,
        kind: t.kind || "Terim",
        abbr: t.abbr || "",
        def: String(t.definition || "").replace(/\s+/g, " ").trim(),
        category: t.category || "genel",
        catName: t.catName || "Genel Acil Yaklaşım",
        catIcon: t.catIcon || "🚑",
        catColor: t.catColor || "#334155",
        priority: t.priority || 3,
        useCount: t.useCount || 0,
        hay: fold([key, t.name, t.kind, t.abbr, t.definition, t.values, t.catName, t.category].join(" "))
      };
    });
    var catMap = {};
    items.forEach(function (it) {
      var c = catMap[it.category] || (catMap[it.category] = { slug: it.category, name: it.catName, icon: it.catIcon, color: it.catColor, count: 0 });
      c.count++;
    });
    var cats = Object.keys(catMap).map(function (k) { return catMap[k]; }).sort(function (a, b) { return b.count - a.count || a.name.localeCompare(b.name, "tr"); });

    var state = { q: "", prio: "", cat: "", shown: PAGE };
    var input = $("#termSearch");
    var countEl = $("#termCount");
    var prioWrap = $("#termPrioChips");
    var catWrap = $("#termCatChips");
    var moreBtn = $("#termMore");

    prioWrap.innerHTML = '<button type="button" class="chip active" data-prio="">Tümü</button>' +
      [1, 2, 3].map(function (p) {
        var n = items.filter(function (x) { return x.priority === p; }).length;
        return '<button type="button" class="chip" data-prio="' + p + '">' + PRIO_ICON[p] + " " + PRIO_LABEL[p] + ' <small>' + n + "</small></button>";
      }).join("");
    catWrap.innerHTML = '<button type="button" class="chip active" data-cat="">Tüm kategoriler</button>' +
      cats.map(function (c) {
        return '<button type="button" class="chip term-cat-chip" data-cat="' + esc(c.slug) + '" style="--cc:' + esc(c.color) + '"><span class="tcc-dot"></span>' + esc(c.icon) + " " + esc(c.name) + ' <small>' + c.count + "</small></button>";
      }).join("");

    function filtered() {
      var q = fold(state.q).trim();
      var words = q ? q.split(/\s+/).filter(Boolean) : [];
      return items.filter(function (it) {
        if (state.prio && it.priority !== Number(state.prio)) return false;
        if (state.cat && it.category !== state.cat) return false;
        for (var i = 0; i < words.length; i++) if (it.hay.indexOf(words[i]) === -1) return false;
        return true;
      }).sort(function (a, b) {
        return a.priority - b.priority || b.useCount - a.useCount || a.name.localeCompare(b.name, "tr");
      });
    }

    function cardHtml(it) {
      return '<button type="button" class="term-card prio-' + it.priority + '" data-term-key="' + esc(it.key) + '" style="--cc:' + esc(it.catColor) + '">' +
        '<span class="tc-top"><span class="tc-cat">' + esc(it.catIcon) + " " + esc(it.catName) + '</span><span class="tc-badges">' +
        '<span class="tc-prio prio-' + it.priority + '">' + PRIO_ICON[it.priority] + " " + PRIO_LABEL[it.priority] + '</span><span class="tc-kind">' + esc(it.kind) + "</span></span></span>" +
        '<span class="tc-name">' + esc(it.name) + "</span>" +
        (it.abbr ? '<span class="tc-abbr">' + esc(it.abbr) + "</span>" : "") +
        (it.def ? '<span class="tc-def">' + esc(it.def.length > 170 ? it.def.slice(0, 170) + "…" : it.def) + "</span>" : "") +
        "</button>";
    }

    function render() {
      var list = filtered();
      countEl.textContent = list.length + " / " + items.length + " kart" + (list.length > state.shown ? " • " + state.shown + " gösteriliyor" : "");
      if (!list.length) {
        grid.innerHTML = '<div class="term-empty">Aramanıza uyan terim kartı bulunamadı. Farklı bir kelime veya kısaltma deneyin; kategorileri "Tüm kategoriler" yapabilirsiniz.</div>';
        moreBtn.hidden = true;
        return;
      }
      grid.innerHTML = list.slice(0, state.shown).map(cardHtml).join("");
      moreBtn.hidden = list.length <= state.shown;
      moreBtn.textContent = "Daha fazla göster (" + Math.max(0, list.length - state.shown) + " kart daha)";
    }

    prioWrap.addEventListener("click", function (e) {
      var b = e.target.closest("[data-prio]"); if (!b) return;
      state.prio = b.getAttribute("data-prio"); state.shown = PAGE;
      $$(".chip", prioWrap).forEach(function (x) { x.classList.toggle("active", x === b); });
      render();
    });
    catWrap.addEventListener("click", function (e) {
      var b = e.target.closest("[data-cat]"); if (!b) return;
      state.cat = b.getAttribute("data-cat"); state.shown = PAGE;
      $$(".chip", catWrap).forEach(function (x) { x.classList.toggle("active", x === b); });
      render();
    });
    grid.addEventListener("click", function (e) {
      var b = e.target.closest("[data-term-key]");
      if (!b) return;
      e.preventDefault();
      e.stopPropagation();
      if (window.ACIL_UI) window.ACIL_UI.openTermKey(b.getAttribute("data-term-key"), b);
    });
    var timer = null;
    if (input) input.addEventListener("input", function () {
      clearTimeout(timer);
      timer = setTimeout(function () { state.q = input.value || ""; state.shown = PAGE; render(); }, 90);
    });
    moreBtn.addEventListener("click", function () { state.shown += PAGE; render(); });
    render();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
