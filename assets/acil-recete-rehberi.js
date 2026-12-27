/* Acil Hekimliği — acil + poliklinik reçete rehberi: kart içeriği açılınca üretilir, ilaçlar kompakt düğme → kart */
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
  var warmed = false;

  function esc(s) {
    return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }
  function stripHtml(s) {
    return String(s == null ? "" : s).replace(/<[^>]*>/g, " ")
      .replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'");
  }
  function fold(s) {
    return String(s || "").toLocaleLowerCase("tr")
      .replace(/[çğıöşüâîû]/g, function (c) { return ({ "ç": "c", "ğ": "g", "ı": "i", "ö": "o", "ş": "s", "ü": "u", "â": "a", "î": "i", "û": "u" }[c] || c); })
      .replace(/\s+/g, " ").trim();
  }
  function listHtml(arr) {
    if (!arr || !arr.length) return "";
    return '<ul class="rg-list">' + arr.map(function (x) { return "<li>" + x + "</li>"; }).join("") + "</ul>";
  }
  function drugButton(r, i) {
    var s = SAFETY[r.d] || null;
    var name = s && s.name ? s.name : r.d;
    return '<button type="button" class="rg-drug-btn" data-rg-drug="' + esc(r.d) + '" data-rg-i="' + i + '" title="İlaç ayrıntı kartını aç">' +
      '<span class="rg-drug-btn-name">' + esc(name) + "</span>" +
      (r.role ? '<span class="rg-drug-role">' + esc(r.role) + "</span>" : "") +
      '<span class="rg-drug-btn-go" aria-hidden="true">Aç →</span></button>';
  }
  function renderBody(card) {
    if (card._rendered) return;
    var e = ENTRY[card.getAttribute("data-rg-id")];
    var bodyEl = card.querySelector("[data-rg-body]") || card.querySelector(".rg-body");
    if (!e || !bodyEl) return;
    var rxHtml = (e.rx || []).map(drugButton).join("");
    var h = "";
    if (e.ozet) h += '<p class="rg-ozet">' + e.ozet + "</p>";
    if (e.link) h += '<p class="rg-page-link"><a href="' + esc(e.link) + '">Ayrıntılı hastalık sayfası →</a></p>';
    h += '<section class="rg-sec rg-risk"><h4><span aria-hidden="true">🚩</span> Riskli durumlar / önce dışla</h4>' + listHtml(e.risk) + "</section>";
    if (e.order && e.order.length) h += '<section class="rg-sec rg-order"><h4><span aria-hidden="true">🧪</span> Order / tetkik</h4>' + listHtml(e.order) + "</section>";
    if (rxHtml) h += '<section class="rg-sec rg-rx-sec"><h4><span aria-hidden="true">💊</span> Reçete — ilaçlar, dozlar, güvenlik</h4><div class="rg-drug-list">' + rxHtml + '</div><p class="rg-rx-hint">İlaç adına tıkla: doz, kullanım ve güvenlik kartı açılır.</p></section>';
    if (e.destek && e.destek.length) h += '<section class="rg-sec rg-destek"><h4><span aria-hidden="true">🧊</span> İlaç dışı / destek tedavi</h4>' + listHtml(e.destek) + "</section>";
    if (e.sevk && e.sevk.length) h += '<section class="rg-sec rg-sevk"><h4><span aria-hidden="true">🚑</span> Sevk / transfer öncesi koruyucu tedavi</h4>' + listHtml(e.sevk) + "</section>";
    if (e.izlem && e.izlem.length) h += '<section class="rg-sec rg-izlem"><h4><span aria-hidden="true">📋</span> İzlem / taburculuk</h4>' + listHtml(e.izlem) + "</section>";
    if (e.kaynak) h += '<p class="rg-src"><b>Kaynak:</b> ' + esc(e.kaynak) + "</p>";
    bodyEl.innerHTML = h;
    card._rendered = true;
    if (window.ACIL_UI && window.ACIL_UI.bindTriggers) window.ACIL_UI.bindTriggers(bodyEl);
    warmData();
  }
  // Rehberdeki renkli ilaç/terim bağlantıları için dizinleri boşta önden getir (ilk tıklama beklemesin)
  function warmData() {
    if (warmed || !window.ACIL_LAZY) return;
    warmed = true;
    window.ACIL_LAZY.idle(function () {
      if (!window.ACIL_TERMS) window.ACIL_LAZY.terms().catch(function () {});
      if (!window.ACIL_DRUGS) window.ACIL_LAZY.drugs().catch(function () {});
    }, 600);
  }
  function openGuideDrug(btn) {
    var card = btn.closest ? btn.closest(".rg-card") : null;
    var e = card ? ENTRY[card.getAttribute("data-rg-id")] : null;
    var idx = Number(btn.getAttribute("data-rg-i"));
    var r = e && e.rx ? e.rx[idx] : null;
    if (!r) return;
    var s = SAFETY[r.d] || null;
    var name = s && s.name ? s.name : r.d;
    var rows = "";
    function row(label, html, cls) {
      if (html && String(html).trim()) rows += '<div class="dp-row' + (cls ? " " + cls : "") + '"><dt>' + esc(label) + "</dt><dd>" + html + "</dd></div>";
    }
    if (r.not) row("Bu hastada", r.not, "dp-ctx-row");
    if (s) {
      row("Piyasa / hastane adları", s.brands, "dp-brands-row");
      row("Yetişkin doz", s.adult, "dp-adult-row");
      row("Kilo başına doz", s.perKg, "dp-perkg-row");
      row("Çocuk / yaş sınırı uyarıları", s.child, "dp-child-row");
      row("Gebelik / emzirme uyarıları", s.preg, "dp-preg-row");
      row("Kaçın / kontrendikasyon", s.avoid, "dp-avoid-row");
      row("Yan etkiler", s.side, "dp-side-row");
      row("İzlem / etkileşim", s.monitor, "dp-monitor-row");
    }
    if (!rows) return;
    var content = {
      title: name,
      kind: "İlaç",
      tagClass: "",
      badges: r.role ? '<span class="rg-drug-role">' + esc(r.role) + "</span>" : "",
      rows: rows,
      wide: true,
      foot: s && s.src ? "Kaynak: " + s.src : "Piyasa adları ve dozlar örnektir; güncel ruhsat ve hastane formülerini doğrula."
    };
    if (window.ACIL_UI && window.ACIL_UI.openHtmlCard) window.ACIL_UI.openHtmlCard(btn, content, btn);
  }

  // arama dizini (kart içeriği açılmadan da arama çalışsın; renkli HTML etiketleri soyulur)
  var HAY = {};
  (GUIDE.entries || []).forEach(function (e) {
    var parts = [e.name, e.cat || "", e.ozet || ""].concat(e.risk || [], e.order || [], e.destek || [], e.sevk || [], e.izlem || []);
    (e.rx || []).forEach(function (r) {
      var s = SAFETY[r.d];
      parts.push(r.d, r.role || "", r.not || "");
      if (s) parts.push(s.name || "", s.brands || "", (s.aliases || []).join(" "));
    });
    HAY[e.id] = fold(stripHtml(parts.join(" | ")));
  });

  cards.forEach(function (card) {
    card.addEventListener("toggle", function () {
      if (card.open) renderBody(card);
    });
  });
  grid.addEventListener("click", function (ev) {
    var btn = ev.target.closest ? ev.target.closest(".rg-drug-btn") : null;
    if (!btn) return;
    ev.preventDefault();
    ev.stopPropagation();
    openGuideDrug(btn);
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
