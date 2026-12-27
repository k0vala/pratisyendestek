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
  function firstDoseSummary(r) {
    var s = plain(r.not || "");
    if (!/\d/.test(s)) {
      var sf = SAFETY[r.d];
      if (sf && sf.adult) s = plain(sf.adult);
    }
    if (!s) return "";
    var m = s.match(/^(.{1,116}?)(?:[.;]\s|$)/);
    var out = m ? m[1] : s;
    if (out.length > 120) out = out.slice(0, 114).replace(/\s+\S*$/, "") + "…";
    return out.replace(/[.;]$/, "").trim();
  }
  function tierOf(r) {
    var t = r && r.tier;
    if (t === "essential" || t === "first" || t === "alt" || t === "addon") return t;
    var role = (r && r.role) || "";
    if (/hayat kurtar|kesin(?: endike| gerekli| kullan)|zorunlu|mutlaka|vazgeçilmez/i.test(role)) return "essential";
    if (/(alternat|yerine|uygun değilse|yetersizse|kullanılamıyorsa)/i.test(role)) return "alt";
    if (/(ilk tercih|ilk basamak|1\. basamak|birinci basamak|tercih edilen|öncelikli)/i.test(role)) return "first";
    if (/(ek tedavi|yardımcı|adjuvan|destek)/i.test(role)) return "addon";
    return "other";
  }
  function tierBadges(r) {
    var t = tierOf(r);
    var out = "";
    if (t === "essential") out += '<span class="rg-tier-badge rg-tier-essential">Kesin gerekli</span>';
    if (t === "first") out += '<span class="rg-tier-badge rg-tier-first">İlk tercih</span>';
    if (t === "alt") out += '<span class="rg-tier-badge rg-tier-alt">' + esc((r.altOf ? r.altOf : "Diğer ilaçlar") + " alternatifi") + "</span>";
    if (t === "addon") out += '<span class="rg-tier-badge rg-tier-addon">Ek/yardımcı</span>';
    if (t !== "alt" && r.altOf) out += '<span class="rg-tier-badge rg-tier-alt">' + esc(r.altOf + " alternatifi") + "</span>";
    return out;
  }
  function drugButton(r, i) {
    var s = SAFETY[r.d] || null;
    var name = s && s.name ? s.name : r.d;
    var role = r.role || "";
    var tier = tierOf(r);
    var dose = firstDoseSummary(r);
    return '<button type="button" class="rg-drug-btn rg-tier-' + esc(tier) + '" data-rg-drug="' + esc(r.d) + '" data-rg-i="' + i + '" title="İlaç ayrıntı kartını aç">' +
      '<span class="rg-drug-btn-top"><span class="rg-drug-btn-name">' + esc(name) + "</span>" +
      tierBadges(r) +
      '<span class="rg-drug-btn-go" aria-hidden="true">Aç →</span></span>' +
      (role ? '<span class="rg-drug-purpose">' + esc(role) + "</span>" : "") +
      (dose ? '<span class="rg-drug-dose"><b>Doz:</b> ' + esc(dose) + "</span>" : "") +
      "</button>";
  }
  function plain(html) {
    return stripHtml(html).replace(/\s+([,.;:!?])/g, "$1").replace(/(\()\s+/g, "$1").replace(/\s+\)/g, ")").replace(/\s+/g, " ").trim();
  }
  function copyText(txt) {
    if (navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(txt).then(function () { return true; }, function () { return legacyCopy(txt); });
    return Promise.resolve(legacyCopy(txt));
  }
  function legacyCopy(txt) {
    try {
      var ta = document.createElement("textarea"); ta.value = txt; ta.style.position = "fixed"; ta.style.opacity = "0";
      document.body.appendChild(ta); ta.select(); var ok = document.execCommand("copy"); ta.remove(); return ok;
    } catch (e) { return false; }
  }
  function buildCopyText(kind, e) {
    var lines = [];
    if (kind === "rx") {
      lines.push("REÇETE TASLAĞI — " + e.name);
      (e.rx || []).forEach(function (r) {
        var s = SAFETY[r.d] || null;
        var name = s && s.name ? s.name : r.d;
        lines.push("- " + name + (r.role ? " (" + r.role + ")" : "") + (r.not ? ": " + plain(r.not) : ""));
      });
      if (e.flags && e.flags.length) {
        lines.push("", "Uyarılar:");
        e.flags.forEach(function (f) { lines.push("- " + f.title + ": " + (f.detail || "")); });
      }
      lines.push("", "Not: Dozlar örnektir; hasta özellikleri (yaş, kilo, gebelik, renal/karaciğer fonksiyonu, alerji, etkileşim) ve güncel kılavuz/kurum protokolüne göre doğrulanmalıdır.");
    } else if (kind === "sevk") {
      lines.push("SEVK / TRANSFER ÖNCESİ KORUYUCU TEDAVİ — " + e.name);
      (e.sevk || []).forEach(function (x) { lines.push("- " + plain(x)); });
      lines.push("", "Not: Sevk kararı ve uygulanacak ilaç/dozlar hasta kliniği, vital bulguları ve alıcı merkezle görüşülerek netleştirilmelidir.");
    } else {
      lines.push("HASTA BİLGİ / TABURCULUK ÖZETİ — " + e.name);
      if (e.ozet) lines.push("", plain(e.ozet));
      if (e.destek && e.destek.length) {
        lines.push("", "Kendine bakım ve ilaç dışı öneriler:");
        e.destek.forEach(function (x) { lines.push("- " + plain(x)); });
      }
      if (e.izlem && e.izlem.length) {
        lines.push("", "İzlem ve taburculuk:");
        e.izlem.forEach(function (x) { lines.push("- " + plain(x)); });
      }
      lines.push("", "Not: Bu metin genel bilgi amaçlıdır; kişisel tanı/tedavi değildir. Şikâyet artarsa veya yeni belirti gelişirse sağlık kuruluşuna başvurun.");
    }
    return lines.join("\n");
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
    if (rxHtml) h += '<section class="rg-sec rg-rx-sec"><h4><span aria-hidden="true">💊</span> Reçete — ilaçlar, dozlar, güvenlik</h4>' +
      '<div class="rg-tier-legend" aria-label="İlaç öncelik renkleri"><span class="rg-lg rg-lg-first">● İlk tercih</span><span class="rg-lg rg-lg-essential">● Kesin gerekli</span><span class="rg-lg rg-lg-alt">● Alternatif (hangi ilacın alternatifi kartta yazılı)</span><span class="rg-lg rg-lg-addon">● Ek/yardımcı</span></div>' +
      '<div class="rg-drug-list">' + rxHtml + '</div><p class="rg-rx-hint">İlaç adına tıkla: doz, kullanım ve güvenlik kartı açılır. İlk tercih/kesin gerekli ilaçlar yeşil, alternatifler amber renkte; her alternatif kartında hangi ilacın alternatifi olduğu yazılıdır.</p></section>';
    if (e.flags && e.flags.length) {
      h += '<div class="rg-flags"><strong>⚠️ Bu reçetede birlikte kullanımda dikkat:</strong><ul>' +
        e.flags.map(function (f) { return '<li class="rg-flag rg-flag-' + esc(f.severity || "mid") + '"><strong>' + esc(f.title) + ":</strong> " + esc(f.detail || "") + "</li>"; }).join("") +
        "</ul></div>";
    }
    if (e.destek && e.destek.length) h += '<section class="rg-sec rg-destek"><h4><span aria-hidden="true">🧊</span> İlaç dışı / destek tedavi</h4>' + listHtml(e.destek) + "</section>";
    if (e.sevk && e.sevk.length) h += '<section class="rg-sec rg-sevk"><h4><span aria-hidden="true">🚑</span> Sevk / transfer öncesi koruyucu tedavi</h4>' + listHtml(e.sevk) + "</section>";
    if (e.izlem && e.izlem.length) h += '<section class="rg-sec rg-izlem"><h4><span aria-hidden="true">📋</span> İzlem / taburculuk</h4>' + listHtml(e.izlem) + "</section>";
    h += '<div class="rg-actions"><button type="button" class="btn-secondary rg-copy" data-copy="rx">📋 Reçeteyi kopyala</button>' +
      '<button type="button" class="btn-secondary rg-copy" data-copy="sevk">🚑 Sevk notunu kopyala</button>' +
      '<button type="button" class="btn-secondary rg-copy" data-copy="discharge">📄 Taburculuk özeti kopyala</button>' +
      '<button type="button" class="btn-secondary rg-copy" data-copy="print">🖨 Yazdır</button></div>';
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
    if (r.role) row("Bu hastalıkta kullanım amacı", tierBadges(r) + " " + esc(r.role), "dp-purpose-row");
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
    var cp = ev.target.closest ? ev.target.closest(".rg-copy") : null;
    if (cp) {
      ev.preventDefault();
      ev.stopPropagation();
      var kind = cp.getAttribute("data-copy");
      if (kind === "print") { window.print(); return; }
      var card = cp.closest(".rg-card");
      var e = card ? ENTRY[card.getAttribute("data-rg-id")] : null;
      if (!e) return;
      var orig = cp.textContent;
      copyText(buildCopyText(kind, e)).then(function (ok) {
        cp.textContent = ok ? "Kopyalandı ✓" : "Kopyalanamadı";
        setTimeout(function () { cp.textContent = orig; }, 1600);
      });
      return;
    }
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
