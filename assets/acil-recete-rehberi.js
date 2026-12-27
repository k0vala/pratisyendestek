/* Acil Hekimliği — acil + poliklinik reçete rehberi: kart içeriği açılınca üretilir, arama/sekmeler */
(function () {
  "use strict";
  var grid = document.getElementById("rgGrid");
  if (!grid) return;
  var GUIDE = window.ACIL_GUIDE || { entries: [], safety: {} };
  var SAFETY = GUIDE.safety || {};
  var ENTRY = {};
  (GUIDE.entries || []).forEach(function (e) { ENTRY[e.id] = e; });
  var cards = Array.prototype.slice.call(grid.querySelectorAll(".rg-card"));
  var search = document.getElementById("rgSearch");
  var countEl = document.getElementById("rgCount");
  var emptyEl = document.getElementById("rgEmpty");
  var tabs = Array.prototype.slice.call(document.querySelectorAll(".rg-tab[data-rg-group]"));
  var toggleAll = document.getElementById("rgToggleAll");
  var activeGroup = "all";
  var openAll = false;

  function esc(s) {
    return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }
  function fold(s) {
    return String(s || "").toLocaleLowerCase("tr")
      .replace(/[çğıöşüâîû]/g, function (c) { return ({ "ç": "c", "ğ": "g", "ı": "i", "ö": "o", "ş": "s", "ü": "u", "â": "a", "î": "i", "û": "u" }[c] || c); })
      .replace(/\s+/g, " ").trim();
  }
  function listHtml(arr) {
    if (!arr || !arr.length) return "";
    return '<ul class="rg-list">' + arr.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ul>";
  }
  function drugBlock(r) {
    var s = SAFETY[r.d] || null;
    var drugName = s ? s.name : r.d;
    var rows = [];
    function add(label, val) { if (val && String(val).trim()) rows.push('<div class="rg-dr"><dt>' + esc(label) + "</dt><dd>" + esc(val) + "</dd></div>"); }
    if (s) {
      add("Piyasa / hastane adları", s.brands);
      add("Yetişkin doz", s.adult);
      add("Kilo başına doz", s.perKg);
      add("Çocuk / yaş sınırı", s.child);
      add("Gebelik / trimester", [s.preg, s.preg_extra].filter(Boolean).join(" "));
      add("Kaçın / kontrendikasyon", s.avoid);
      add("Yan etkiler", s.side);
      add("İzlem / etkileşim", s.monitor);
    }
    return '<article class="rg-drug" data-drug="' + esc(r.d) + '">' +
      '<header class="rg-drug-head"><h5>' + esc(drugName) + "</h5>" + (r.role ? '<span class="rg-drug-role">' + esc(r.role) + "</span>" : "") + "</header>" +
      (r.not ? '<p class="rg-drug-note"><b>Bu hastada:</b> ' + esc(r.not) + "</p>" : "") +
      (rows.length ? '<dl class="rg-drug-dl">' + rows.join("") + "</dl>" : "") +
      (s && s.src ? '<p class="rg-drug-src">Kaynak: ' + esc(s.src) + "</p>" : "") +
      "</article>";
  }
  function renderBody(card) {
    if (card._rendered) return;
    var e = ENTRY[card.getAttribute("data-rg-id")];
    var bodyEl = card.querySelector("[data-rg-body]") || card.querySelector(".rg-body");
    if (!e || !bodyEl) return;
    var rxHtml = (e.rx || []).map(drugBlock).join("");
    var h = "";
    if (e.ozet) h += '<p class="rg-ozet">' + esc(e.ozet) + "</p>";
    if (e.link) h += '<p class="rg-page-link"><a href="' + esc(e.link) + '">Ayrıntılı hastalık sayfası →</a></p>';
    h += '<section class="rg-sec rg-risk"><h4><span aria-hidden="true">🚩</span> Riskli durumlar / önce dışla</h4>' + listHtml(e.risk) + "</section>";
    if (e.order && e.order.length) h += '<section class="rg-sec rg-order"><h4><span aria-hidden="true">🧪</span> Order / tetkik</h4>' + listHtml(e.order) + "</section>";
    if (rxHtml) h += '<section class="rg-sec rg-rx-sec"><h4><span aria-hidden="true">💊</span> Reçete — ilaçlar, dozlar, güvenlik</h4><div class="rg-drug-list">' + rxHtml + "</div></section>";
    if (e.destek && e.destek.length) h += '<section class="rg-sec rg-destek"><h4><span aria-hidden="true">🧊</span> İlaç dışı / destek tedavi</h4>' + listHtml(e.destek) + "</section>";
    if (e.sevk && e.sevk.length) h += '<section class="rg-sec rg-sevk"><h4><span aria-hidden="true">🚑</span> Sevk / transfer öncesi koruyucu tedavi</h4>' + listHtml(e.sevk) + "</section>";
    if (e.izlem && e.izlem.length) h += '<section class="rg-sec rg-izlem"><h4><span aria-hidden="true">📋</span> İzlem / taburculuk</h4>' + listHtml(e.izlem) + "</section>";
    if (e.kaynak) h += '<p class="rg-src"><b>Kaynak:</b> ' + esc(e.kaynak) + "</p>";
    bodyEl.innerHTML = h;
    card._rendered = true;
  }
  // arama dizini (kart içeriği açılmadan da arama çalışsın)
  var HAY = {};
  (GUIDE.entries || []).forEach(function (e) {
    var parts = [e.name, e.cat || "", e.ozet || ""].concat(e.risk || [], e.order || [], e.destek || [], e.sevk || [], e.izlem || []);
    (e.rx || []).forEach(function (r) {
      var s = SAFETY[r.d];
      parts.push(r.d, r.role || "", r.not || "");
      if (s) parts.push(s.name || "", s.brands || "", (s.aliases || []).join(" "));
    });
    HAY[e.id] = fold(parts.join(" | "));
  });

  cards.forEach(function (card) {
    card.addEventListener("toggle", function () {
      if (card.open) renderBody(card);
    });
  });

  function matches(card) {
    var g = card.getAttribute("data-groups") || "";
    if (activeGroup !== "all" && (" " + g + " ").indexOf(" " + activeGroup + " ") === -1) return false;
    var q = fold(search && search.value);
    if (!q) return true;
    var hay = HAY[card.getAttribute("data-rg-id")] || "";
    var terms = q.split(" ").filter(Boolean);
    for (var i = 0; i < terms.length; i++) if (hay.indexOf(terms[i]) === -1) return false;
    return true;
  }
  function apply() {
    var shown = 0;
    cards.forEach(function (card) {
      var ok = matches(card);
      card.hidden = !ok;
      if (ok) shown++;
    });
    if (countEl) countEl.textContent = shown + " / " + cards.length + " başlık";
    if (emptyEl) emptyEl.hidden = shown !== 0;
  }
  tabs.forEach(function (tab) {
    tab.addEventListener("click", function () {
      activeGroup = tab.getAttribute("data-rg-group") || "all";
      tabs.forEach(function (t) {
        var on = t === tab;
        t.classList.toggle("active", on);
        t.setAttribute("aria-selected", on ? "true" : "false");
      });
      apply();
    });
  });
  if (search) search.addEventListener("input", apply);
  if (toggleAll) {
    toggleAll.addEventListener("click", function () {
      openAll = !openAll;
      cards.forEach(function (card) {
        if (!card.hidden) card.open = openAll;
        else if (!openAll) card.open = false;
      });
      toggleAll.textContent = openAll ? "Tümünü kapat" : "Tümünü aç";
    });
  }
  function revealCard(card, smooth) {
    if (card.hidden) {
      // filtre/arama kartı gizliyorsa tümüne dön
      activeGroup = "all";
      tabs.forEach(function (t) {
        var on = (t.getAttribute("data-rg-group") || "all") === "all";
        t.classList.toggle("active", on);
        t.setAttribute("aria-selected", on ? "true" : "false");
      });
      if (search) search.value = "";
      apply();
    }
    renderBody(card);
    card.open = true;
    setTimeout(function () { try { card.scrollIntoView({ block: "start", behavior: smooth ? "smooth" : "auto" }); } catch (e) { card.scrollIntoView(); } }, 40);
  }
  function openFromHash() {
    if (!location.hash) return;
    var id = location.hash.slice(1);
    var el = document.getElementById(id);
    if (el && el.classList && el.classList.contains("rg-card")) {
      revealCard(el, true);
    } else if (id === "aciller" || id === "poliklinik") {
      var btn = document.querySelector('.rg-tab[data-rg-group="' + (id === "aciller" ? "acil" : "poliklinik") + '"]');
      if (btn) btn.click();
    }
  }
  window.addEventListener("hashchange", openFromHash);
  apply();
  openFromHash();
})();
