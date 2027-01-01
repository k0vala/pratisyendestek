/* Reçete ve tedavi rehberi: kart içeriği açılınca üretilir, ilaçlar kompakt düğme → kart */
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
  function phaseLabel(phase) {
    if (phase === "serum") return "Serum / acil";
    if (phase === "both") return "Serum + taburcu";
    return "Taburcu reçetesi";
  }
  function drugButton(r, i) {
    var s = SAFETY[r.d] || null;
    var name = s && s.name ? s.name : r.d;
    var role = r.role || "";
    var tier = tierOf(r);
    var phase = r.phase || "recete";
    var dose = firstDoseSummary(r);
    return '<button type="button" class="rg-drug-btn rg-tier-' + esc(tier) + '" data-rg-drug="' + esc(r.d) + '" data-rg-i="' + i + '" data-phase="' + esc(phase) + '" title="İlaç ayrıntı kartını aç">' +
      '<span class="rg-drug-btn-top"><span class="rg-drug-btn-name">' + esc(name) + "</span>" +
      tierBadges(r) +
      '<span class="rg-phase-pill rg-phase-pill-' + esc(phase) + '">' + esc(phaseLabel(phase)) + "</span>" +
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
  function fallbackDil(e) {
    var risk = (e.risk || []).slice(0, 2).map(plain);
    var destek = (e.destek || []).slice(0, 3).map(plain);
    var izlem = (e.izlem || []).slice(0, 3).map(plain);
    var sevk = (e.sevk || []).slice(0, 3).map(plain);
    return {
      sevkHasta: "Sizi " + e.name + " nedeniyle daha ileri değerlendirme ve tedavi için başka bir sağlık kuruluşuna gönderiyoruz. Yolda kendinizi daha kötü hissederseniz sağlık ekibine hemen haber verin. " + (sevk.join(" ") || "Gönderilmeden önce gerekli ilk müdahale yapıldı."),
      sevkDoktor: "Tanı/şüphe: " + e.name + ". " + plain(e.ozet || "") + " Sevk öncesi: " + (sevk.join(" ") || "Stabilizasyon sağlandı."),
      taburcuHasta: "Sizi " + e.name + " nedeniyle değerlendirdik. " + plain(e.ozet || "") + " Eve giderken size verilen ilaçları doktorun anlattığı gibi kullanın. " + (destek.concat(izlem).slice(0, 2).join(" ")) + " Nefes darlığı, göğüs ağrısı, bayılma, ateşin yükselmesi veya şikâyetlerinizin artması durumunda hemen acile başvurun.",
      taburcuDoktor: "Tanı: " + e.name + ". " + plain(e.ozet || "") + " Reçete: " + (e.rx || []).map(function (r) { return r.d; }).join(", ") + ". İzlem: " + izlem.join(" ")
    };
  }
  function buildCopyText(kind, e) {
    var dil = e.dil || fallbackDil(e);
    var lines = [];
    if (kind === "rx") {
      var takeRx = (e.rx || []).filter(function (r) { var p = r.phase || "recete"; return p === "recete" || p === "both"; });
      if (!takeRx.length) takeRx = e.rx || [];
      lines.push("TABURCU REÇETESİ TASLAĞI — " + e.name);
      takeRx.forEach(function (r) {
        var s = SAFETY[r.d] || null;
        var name = s && s.name ? s.name : r.d;
        lines.push("- " + name + (r.role ? " (" + r.role + ")" : "") + (r.not ? ": " + plain(r.not) : ""));
      });
      if (e.flags && e.flags.length) {
        lines.push("", "Uyarılar:");
        e.flags.forEach(function (f) { lines.push("- " + f.title + ": " + (f.detail || "")); });
      }
      if (e.semptom && e.semptom.length) {
        lines.push("", "Semptoma göre yan tedavi (şikâyet varsa ekle):");
        e.semptom.forEach(function (s) {
          lines.push("- " + plain(s.semptom) + ": " + plain(s.oneriler) +
            (s.yanEtki ? " | Yan etki/kaçın: " + plain(s.yanEtki) : "") +
            (s.denge ? " | Denge: " + plain(s.denge) : ""));
        });
      }
      lines.push("", "Not: Dozlar örnektir; hasta özellikleri (yaş, kilo, gebelik, renal/karaciğer fonksiyonu, alerji, etkileşim) ve güncel kılavuz/kurum protokolüne göre doğrulanmalıdır.");
    } else if (kind === "sevk-hasta") {
      lines.push("SEVK NOTU — HASTAYA ANLATIM (SADE DİL) — " + e.name, "", String(dil.sevkHasta || "").trim());
    } else if (kind === "sevk-doktor" || kind === "sevk") {
      lines.push("SEVK NOTU — HEKİMDEN HEKİME — " + e.name, "", String(dil.sevkDoktor || "").trim());
    } else if (kind === "discharge-hasta") {
      lines.push("TABURCULUK ÖZETİ — HASTAYA ANLATIM (SADE DİL) — " + e.name, "", String(dil.taburcuHasta || "").trim());
    } else if (kind === "discharge-doktor") {
      lines.push("TABURCULUK ÖZETİ — HEKİMDEN HEKİME — " + e.name, "", String(dil.taburcuDoktor || "").trim());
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
    var rxItems = e.rx || [];
    var serumHtml = rxItems.map(function (r, i) { return { r: r, i: i }; })
      .filter(function (x) { var p = x.r.phase || "recete"; return p === "serum" || p === "both"; })
      .map(function (x) { return drugButton(x.r, x.i); }).join("");
    var receteHtml = rxItems.map(function (r, i) { return { r: r, i: i }; })
      .filter(function (x) { var p = x.r.phase || "recete"; return p === "recete" || p === "both"; })
      .map(function (x) { return drugButton(x.r, x.i); }).join("");
    var h = "";
    if (e.ozet) h += '<p class="rg-ozet">' + e.ozet + "</p>";
    if (e.link) h += '<p class="rg-page-link"><a href="' + esc(e.link) + '">Ayrıntılı hastalık sayfası →</a></p>';
    h += '<section class="rg-sec rg-risk"><h4><span aria-hidden="true">🚩</span> Riskli durumlar / önce dışla</h4>' + listHtml(e.risk) + "</section>";
    h += '<div class="rg-tier-legend" aria-label="İlaç öncelik renkleri"><span class="rg-lg rg-lg-first">● İlk tercih</span><span class="rg-lg rg-lg-essential">● Kesin gerekli</span><span class="rg-lg rg-lg-alt">● Alternatif (hangi ilacın alternatifi kartta yazılı)</span><span class="rg-lg rg-lg-addon">● Ek/yardımcı</span></div>';
    var nowInner = "";
    if (e.order && e.order.length) nowInner += '<div class="rg-subsec"><h5>🧪 Order / tetkikler</h5>' + listHtml(e.order) + "</div>";
    if (serumHtml) nowInner += '<div class="rg-subsec"><h5>💉 Serum / acil ilaç uygulaması</h5><div class="rg-drug-list">' + serumHtml + "</div></div>";
    if (e.destek && e.destek.length) nowInner += '<div class="rg-subsec"><h5>🧊 Destek ve bakım</h5>' + listHtml(e.destek) + "</div>";
    h += '<div class="rg-phase-flow">';
    if (nowInner) h += '<section class="rg-sec rg-phase-sec rg-now-sec"><h4><span aria-hidden="true">🩺</span> Şimdi / acil: order ve serum uygulaması <small>anlık rahatlama</small></h4>' + nowInner + "</section>";
    if (receteHtml) h += '<section class="rg-sec rg-phase-sec rg-take-sec"><h4><span aria-hidden="true">🏠</span> Taburcu reçetesi <small>ileride rahatlama ve tedavi</small></h4><div class="rg-drug-list">' + receteHtml + "</div></section>";
    h += "</div>";
    if (e.semptom && e.semptom.length) {
      h += '<section class="rg-sec rg-sem"><h4><span aria-hidden="true">🧩</span> Semptoma göre yan tedavi <small>şikâyet varsa ekle</small></h4>' +
        '<div class="rg-sem-list">' +
        e.semptom.map(function (s) {
          return '<div class="rg-sem-item"><h5>' + (s.semptom || "") + "</h5>" +
            '<div class="rg-sem-row rg-sem-do"><b>Öneri:</b> ' + (s.oneriler || "") + "</div>" +
            (s.yanEtki ? '<div class="rg-sem-row rg-sem-side"><b>Yan etki / kaçın:</b> ' + s.yanEtki + "</div>" : "") +
            (s.denge ? '<div class="rg-sem-row rg-sem-bal"><b>Denge:</b> ' + s.denge + "</div>" : "") +
            "</div>";
        }).join("") +
        "</div></section>";
    }
    if (e.flags && e.flags.length) {
      h += '<div class="rg-flags"><strong>⚠️ Bu reçetede birlikte kullanımda dikkat:</strong><ul>' +
        e.flags.map(function (f) { return '<li class="rg-flag rg-flag-' + esc(f.severity || "mid") + '"><strong>' + esc(f.title) + ":</strong> " + esc(f.detail || "") + "</li>"; }).join("") +
        "</ul></div>";
    }
    if (e.sevk && e.sevk.length) h += '<section class="rg-sec rg-sevk"><h4><span aria-hidden="true">🚑</span> Sevk / transfer öncesi koruyucu tedavi</h4>' + listHtml(e.sevk) + "</section>";
    if (e.izlem && e.izlem.length) h += '<section class="rg-sec rg-izlem"><h4><span aria-hidden="true">📋</span> İzlem / taburculuk</h4>' + listHtml(e.izlem) + "</section>";
    h += '<div class="rg-actions rg-actions-main"><button type="button" class="btn-secondary rg-copy" data-copy="rx">🧾 Taburcu reçetesini kopyala</button>' +
      '<button type="button" class="btn-secondary rg-copy" data-copy="print">🖨 Yazdır</button></div>' +
      '<div class="rg-dil-copy">' +
        '<div class="rg-dil-group"><span class="rg-dil-label">🚑 Sevk notu:</span>' +
          '<button type="button" class="btn-secondary rg-copy" data-copy="sevk-hasta" title="Doktorun hastaya sözel anlatımı; düşük okuryazarlığa uygun sade dil">Hastaya anlat (sade dil)</button>' +
          '<button type="button" class="btn-secondary rg-copy" data-copy="sevk-doktor" title="Doktordan doktora klinik sevk notu">Hekime not</button></div>' +
        '<div class="rg-dil-group"><span class="rg-dil-label">🏠 Taburculuk özeti:</span>' +
          '<button type="button" class="btn-secondary rg-copy" data-copy="discharge-hasta" title="Doktorun hastaya sözel anlatımı; düşük okuryazarlığa uygun sade dil">Hastaya anlat (sade dil)</button>' +
          '<button type="button" class="btn-secondary rg-copy" data-copy="discharge-doktor" title="Doktordan doktora klinik taburculuk özeti">Hekime not</button></div>' +
      '</div>';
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
    row("Kullanım dönemi", esc(phaseLabel(r.phase || "recete")), "dp-phase-row");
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
      parts.push(r.d, r.role || "", r.not || "", phaseLabel(r.phase || "recete"));
      if (s) parts.push(s.name || "", s.brands || "", (s.aliases || []).join(" "), s.adult || "");
    });
    if (e.dil) parts.push(e.dil.sevkHasta || "", e.dil.sevkDoktor || "", e.dil.taburcuHasta || "", e.dil.taburcuDoktor || "");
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
    }
  }
  window.addEventListener("hashchange", openFromHash);
  apply();
  openFromHash();
})();
