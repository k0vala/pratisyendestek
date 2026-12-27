/* Acil Hekimliği — komut paleti (Ctrl+K), klavye kısayolları, yardım ve çevrimdışı/PWA */
(function () {
  "use strict";
  var util = window.ACIL_SEARCH_UTIL || {
    fold: function (s) { return String(s || "").toLocaleLowerCase("tr"); },
    normalizeText: function (s) { return String(s || "").toLocaleLowerCase("tr"); },
    normalizeQuery: function (s) { return String(s || "").toLocaleLowerCase("tr"); }
  };
  function esc(s) {
    return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function isTyping(el) {
    if (!el) return false;
    var tag = (el.tagName || "").toLowerCase();
    return tag === "input" || tag === "textarea" || tag === "select" || el.isContentEditable;
  }

  var TOOLS = [
    { type: "tool", icon: "🧮", title: "Klinik Hesaplamalar", sub: "GKS, qSOFA, CURB-65, NEWS2, CHA₂DS₂-VASc, HAS-BLED, Wells, Alvarado, LRINEC, MELD-Na, QTc, Parkland…", href: "hesaplamalar.html", k: "hesaplama hesapla skor hesaplayici klinik panel calculator" },
    { type: "tool", icon: "💉", title: "Acil Doz Hesaplama", sub: "Kilo girerek mg/kg doz, maksimum doz ve hacim hesabı; kaynaklı ilaç kartları", href: "doz-hesaplama.html", k: "doz ilac hesap mg kg hacim adr stop dozaj" },
    { type: "tool", icon: "🩺", title: "Semptom Triyaj Sihirbazı", sub: "Hasta bilgisini tek kutuya yaz; vital bulguları çıkar, kırmızı bayrakları ve olası ön tanıları sırala", href: "triyaj.html", k: "triyaj sihirbaz semptom tani on tani acil degerlendirme" },
    { type: "tool", icon: "📖", title: "Terim Kartları Dizini", sub: "Kategori ve önceliğe göre 1.365 terim, kısaltma, bulgu, EKG ve işlem kartı", href: "terimler.html", k: "terim kisaltma kartlar dizin sozluk kategori oncelik" },
    { type: "tool", icon: "📚", title: "Tüm aciller / genel arama", sub: "230 hastalık, ilaç, terim, kısaltma ve ters arama", href: "arama.html", k: "arama search tum aciller hastaliklar" },
    { type: "tool", icon: "📊", title: "Sıklığa göre tüm aciller", sub: "En sık görülen acillerden nadirlere sıralı liste", href: "siklik.html", k: "siklik frekans liste aciller" },
    { type: "tool", icon: "🧭", title: "Kısayollar ve kullanım yardımı", sub: "Ctrl+K, /, ?, 1-0, [ ] ve daha fazlası", action: "help", k: "kisayol shortcut yardim help klavye" },
    { type: "tool", icon: "📴", title: "Çevrimdışı kullanım / uygulamayı yükle", sub: "Service worker, önbellek ve PWA kurulum durumu", action: "offline", k: "cevrimdisi offline indir pwa kur uygulama" },
    { type: "tool", icon: "🌙", title: "Tema değiştir (açık / koyu)", sub: "Ekran parlaklığına göre tema", action: "theme", k: "tema dark light koyu acik gece" },
    { type: "tool", icon: "🔠", title: "Büyük yazı / buton modu", sub: "Acil kullanım için yazı ve dokunma alanlarını büyüt", action: "bigmode", k: "buyuk yazi punto font modu erisilebilirlik" },
    { type: "tool", icon: "🔆", title: "Ekranı açık tut (Wake Lock)", sub: "Cihaz ekranı kendiliğinden kapanmasın", action: "wakelock", k: "ekran acik tut wake lock uyanik" }
  ];

  var ITEMS = null;
  var DATA_WAIT = null;
  // Terim/ilaç dizini istek üzerine yüklenir (acil-lazy.js); palet açılınca arka planda getir, gelince sonuçları tazele.
  function ensurePaletteData() {
    var l = window.ACIL_LAZY;
    if (!l) return;
    var need = [];
    if (!window.ACIL_TERMS && l.terms) need.push(l.terms());
    if (!window.ACIL_DRUGS && l.drugs) need.push(l.drugs());
    if (!need.length || DATA_WAIT) return;
    DATA_WAIT = Promise.all(need).then(function () {
      DATA_WAIT = null;
      ITEMS = null;
      if (palette && !palette.hidden) renderPalette();
    }, function () { DATA_WAIT = null; });
  }
  function buildItems() {
    if (ITEMS) return ITEMS;
    ITEMS = [];
    var idx = window.ACIL_INDEX || {};
    (idx.diseases || []).forEach(function (d) {
      ITEMS.push({
        type: "disease", icon: d.icon || "🏥", title: d.name, sub: (d.catName || d.cat || "") + (d.aka ? " • " + d.aka : ""),
        href: d.href, urgent: d.urgent,
        sFold: util.fold(d.name + " " + (d.aka || "") + " " + (d.keywords || "") + " " + (d.catName || "")),
        sNorm: util.normalizeText(d.name + " " + (d.aka || "") + " " + (d.keywords || "") + " " + (d.catName || ""))
      });
    });
    (idx.tools || []).forEach(function (t) { if (!TOOLS.some(function (x) { return x.title === t.title; })) TOOLS.push(t); });
    TOOLS.forEach(function (t) {
      ITEMS.push({
        type: t.type || "tool", icon: t.icon || "🛠️", title: t.title, sub: t.sub || "", href: t.href || "", action: t.action || "",
        sFold: util.fold((t.title || "") + " " + (t.sub || "") + " " + (t.k || "") + " " + (t.keywords || "")),
        sNorm: util.normalizeText((t.title || "") + " " + (t.sub || "") + " " + (t.k || ""))
      });
    });
    if (window.ACIL_CALC && window.ACIL_CALC.list) {
      window.ACIL_CALC.list.forEach(function (c) {
        ITEMS.push({
          type: "calc", icon: "🧮", title: c.title, sub: "Hesaplayıcı • " + c.category, href: "hesaplamalar.html#calc-" + c.id,
          sFold: util.fold(c.title + " " + c.category + " " + c.desc + " " + (c.terms || []).join(" ")),
          sNorm: util.normalizeText(c.title + " " + c.category + " " + c.desc)
        });
      });
    }
    if (window.ACIL_DOSES && window.ACIL_DOSES.drugs) {
      window.ACIL_DOSES.drugs.forEach(function (d) {
        ITEMS.push({
          type: "dose", icon: "💉", title: d.name, sub: "Doz hesaplama • " + d.group, href: "doz-hesaplama.html#dose-" + d.id,
          sFold: util.fold(d.name + " " + (d.aliases || []).join(" ") + " " + d.group),
          sNorm: util.fold(d.name + " " + (d.aliases || []).join(" ") + " " + d.group)
        });
      });
    }
    if (window.ACIL_TERMS) {
      Object.keys(window.ACIL_TERMS).forEach(function (k) {
        var v = window.ACIL_TERMS[k] || {};
        ITEMS.push({
          type: "term", icon: "📖", title: v.name || k,
          sub: (v.catName ? v.catName + " • " : "") + (v.kind || "Terim") + (v.abbr ? " • " + v.abbr : "") + (v.definition ? " — " + String(v.definition).slice(0, 100) : ""),
          key: k, priority: v.priority || 3,
          sFold: util.fold(k + " " + (v.name || "") + " " + (v.abbr || "") + " " + (v.definition || "") + " " + (v.catName || "") + " " + (v.kind || "")), sNorm: ""
        });
      });
    }
    if (window.ACIL_DRUGS) {
      Object.keys(window.ACIL_DRUGS).forEach(function (k) {
        var v = window.ACIL_DRUGS[k] || {};
        ITEMS.push({
          type: "drug", icon: "💊", title: v.name || k, sub: "İlaç kartı" + (v.brands ? " • " + String(v.brands).slice(0, 110) : ""),
          key: k, sFold: util.fold(k + " " + (v.name || "") + " " + (v.brands || "") + " " + (v.routes || "")), sNorm: ""
        });
      });
    }
    return ITEMS;
  }

  function paletteMatch(query) {
    ensurePaletteData();
    var all = buildItems();
    var fq = util.fold(query || "").trim();
    if (!fq) {
      var defaults = TOOLS.map(function (t) { return { item: { type: t.type || "tool", icon: t.icon || "🛠️", title: t.title, sub: t.sub, href: t.href, action: t.action }, score: 100 }; });
      if (window.ACIL_CALC && window.ACIL_CALC.list) window.ACIL_CALC.list.slice(0, 7).forEach(function (c, i) {
        defaults.push({ item: { type: "calc", icon: "🧮", title: c.title, sub: "Hesaplayıcı • " + c.category, href: "hesaplamalar.html#calc-" + c.id }, score: 90 - i });
      });
      return defaults.slice(0, 16);
    }
    var qNorm = util.normalizeQuery(query).trim();
    var rawTokens = fq.split(/\s+/).filter(Boolean);
    var out = [];
    for (var i = 0; i < all.length; i++) {
      var it = all[i];
      var score = 0;
      var titleFold = util.fold(it.title);
      if (titleFold === fq) score += 120;
      else if (titleFold.indexOf(fq) === 0) score += 80;
      else if (titleFold.indexOf(fq) !== -1) score += 50;
      if (it.sFold.indexOf(fq) !== -1) score += 25;
      var normHay = it.sNorm || "";
      if (qNorm && normHay && normHay.indexOf(qNorm) !== -1) score += 35;
      if (rawTokens.length > 1) {
        var hit = 0;
        rawTokens.forEach(function (t) { if (it.sFold.indexOf(t) !== -1) hit++; });
        if (hit === rawTokens.length) score += 30;
        else if (hit > 0) score += hit * 5;
        if (qNorm) {
          var qt = qNorm.split(/\s+/).filter(Boolean);
          if (qt.length > 1 && qt.every(function (t) { return normHay.indexOf(t) !== -1; })) score += 35;
        }
      } else if (it.sFold.indexOf(fq) !== -1) score += 8;
      if (it.type === "disease" && it.urgent === "kirmizi") score += 2;
      if (it.type === "term" && it.priority) score += (4 - it.priority) * 2;
      if (it.type === "tool") score += 3;
      if (score > 0) out.push({ item: it, score: score });
    }
    out.sort(function (a, b) { return b.score - a.score || a.item.title.localeCompare(b.item.title, "tr"); });
    return out.slice(0, 18);
  }

  var palette = null, palInput = null, palList = null, palActive = 0, palResults = [], lastFocus = null;

  function createPalette() {
    if (palette) return;
    var wrap = document.createElement("div");
    wrap.className = "palette-backdrop";
    wrap.id = "cmdBackdrop";
    wrap.hidden = true;
    wrap.innerHTML =
      '<div class="palette" role="dialog" aria-modal="true" aria-label="Komut paleti">' +
        '<div class="pal-head"><span class="pal-ico" aria-hidden="true">⌘</span><input id="cmdInput" type="search" autocomplete="off" spellcheck="false" placeholder="Hastalık, belirti, ilaç, terim, hesaplayıcı ara…"><kbd>Esc</kbd></div>' +
        '<div class="pal-list" id="cmdList" role="listbox"></div>' +
        '<div class="pal-foot"><span>↑ ↓ gezin · Enter aç · Esc kapat</span><button type="button" id="cmdHelpLink">Kısayolları göster (?)</button></div>' +
      "</div>";
    document.body.appendChild(wrap);
    palette = wrap;
    palInput = $("#cmdInput", wrap);
    palList = $("#cmdList", wrap);
    palInput.addEventListener("input", function () { palActive = 0; renderPalette(); });
    palInput.addEventListener("keydown", function (e) {
      if (e.key === "ArrowDown") { e.preventDefault(); palActive = Math.min(palResults.length - 1, palActive + 1); renderPalette(); }
      else if (e.key === "ArrowUp") { e.preventDefault(); palActive = Math.max(0, palActive - 1); renderPalette(); }
      else if (e.key === "Enter") { e.preventDefault(); activateItem(palResults[palActive] && palResults[palActive].item); }
      else if (e.key === "Escape") { e.preventDefault(); closePalette(); }
    });
    palList.addEventListener("click", function (e) {
      var row = e.target.closest ? e.target.closest("[data-i]") : null;
      if (row) activateItem(palResults[Number(row.getAttribute("data-i"))] && palResults[Number(row.getAttribute("data-i"))].item);
    });
    palList.addEventListener("mousemove", function (e) {
      var row = e.target.closest ? e.target.closest("[data-i]") : null;
      if (row) { var i = Number(row.getAttribute("data-i")); if (i !== palActive) { palActive = i; renderPalette(); } }
    });
    wrap.addEventListener("mousedown", function (e) { if (e.target === wrap) closePalette(); });
    var hl = $("#cmdHelpLink", wrap); if (hl) hl.addEventListener("click", function () { closePalette(); openHelp(); });
  }

  function typeLabel(t) {
    return t === "disease" ? "Hastalık" : t === "tool" ? "Araç" : t === "calc" ? "Hesaplayıcı" : t === "dose" ? "Doz" : t === "drug" ? "İlaç" : t === "term" ? "Terim" : "Sayfa";
  }
  function renderPalette() {
    if (!palList) return;
    var q = palInput.value || "";
    palResults = paletteMatch(q);
    if (!palResults.length) {
      palList.innerHTML = '<div class="pal-empty">“' + esc(q) + '” için komut bulunamadı. Farklı bir kelime dene veya <a href="arama.html?q=' + encodeURIComponent(q) + '">genel aramada ara</a>.</div>';
      return;
    }
    palList.innerHTML = palResults.map(function (r, i) {
      var it = r.item;
      var active = i === palActive ? " active" : "";
      return '<button type="button" class="pal-item' + active + '" data-i="' + i + '" role="option" aria-selected="' + (i === palActive) + '">' +
        '<span class="pal-ic">' + esc(it.icon || "•") + "</span>" +
        '<span class="pal-txt"><strong>' + esc(it.title) + "</strong>" + (it.sub ? "<small>" + esc(it.sub) + "</small>" : "") + "</span>" +
        '<span class="pal-type">' + esc(typeLabel(it.type)) + "</span></button>";
    }).join("");
    var act = palList.querySelector(".pal-item.active");
    if (act && act.scrollIntoView) act.scrollIntoView({ block: "nearest" });
  }

  function activateItem(it) {
    if (!it) return;
    if (it.action === "help") { closePalette(); openHelp(); return; }
    if (it.action === "offline") { closePalette(); openOffline(); return; }
    if (it.action === "theme") { closePalette(); var tb = $("#themeToggle"); if (tb) tb.click(); return; }
    if (it.action === "bigmode") { closePalette(); toggleBigMode(); return; }
    if (it.action === "wakelock") { closePalette(); toggleWakeLock(); return; }
    if (it.type === "term" || it.type === "drug") {
      closePalette();
      if (window.ACIL_UI) {
        var anchorBtn = $("#cmdBtn") || $(".brand");
        // aynı tıklama olayının belge dışı-tıklama dinleyicisi tarafından kartı hemen kapatmaması için bir sonraki tura bırak
        setTimeout(function () {
          if (it.type === "term") window.ACIL_UI.openTermKey(it.key, anchorBtn);
          else window.ACIL_UI.openDrugKey(it.key, anchorBtn);
        }, 30);
      }
      return;
    }
    if (it.href) { closePalette(); window.location.href = it.href; return; }
    closePalette();
  }

  function openPalette() {
    createPalette();
    ensurePaletteData();
    lastFocus = document.activeElement;
    palette.hidden = false;
    document.body.classList.add("modal-open");
    palInput.value = "";
    palActive = 0;
    renderPalette();
    setTimeout(function () { palInput.focus(); }, 20);
  }
  function closePalette() {
    if (!palette || palette.hidden) return;
    palette.hidden = true;
    document.body.classList.remove("modal-open");
    if (lastFocus && lastFocus.focus) { try { lastFocus.focus(); } catch (e) {} }
  }
  function togglePalette() { if (palette && !palette.hidden) closePalette(); else openPalette(); }

  // ------------------------------------------------------------------ yardım / kısayol ve çevrimdışı modalları
  function modalShell(id, title) {
    var wrap = document.createElement("div");
    wrap.className = "modal-backdrop";
    wrap.id = id;
    wrap.hidden = true;
    wrap.innerHTML = '<div class="modal-box" role="dialog" aria-modal="true" aria-label="' + esc(title) + '"><div class="modal-head"><h2>' + esc(title) + '</h2><button type="button" class="modal-close" aria-label="Kapat">×</button></div><div class="modal-body"></div></div>';
    document.body.appendChild(wrap);
    wrap.addEventListener("mousedown", function (e) { if (e.target === wrap) closeModal(wrap); });
    wrap.querySelector(".modal-close").addEventListener("click", function () { closeModal(wrap); });
    return wrap;
  }
  function openModal(wrap) {
    closeOtherModals(wrap);
    wrap.hidden = false;
    document.body.classList.add("modal-open");
    var btn = wrap.querySelector(".modal-close"); if (btn) setTimeout(function () { btn.focus(); }, 20);
  }
  function closeModal(wrap) {
    if (!wrap) return;
    wrap.hidden = true;
    if (!$$(".modal-backdrop:not([hidden]), .palette-backdrop:not([hidden])").length) document.body.classList.remove("modal-open");
  }
  function closeOtherModals(except) {
    $$(".modal-backdrop:not([hidden])").forEach(function (m) { if (m !== except) m.hidden = true; });
    if (palette && !palette.hidden) palette.hidden = true;
  }
  function openHelp() { if (!helpModal) createHelp(); openModal(helpModal); }
  function closeHelp() { if (helpModal) closeModal(helpModal); }

  var helpModal = null;
  function createHelp() {
    helpModal = modalShell("helpModal", "Klavye kısayolları ve hızlı kullanım");
    var rows = [
      ["Ctrl + K / ⌘ + K", "Komut paletini aç / kapat"],
      ["/", "Arama sayfasında arama kutusuna odaklan; diğer sayfalarda komut paletini aç"],
      ["?", "Bu kısayol yardım penceresini aç"],
      ["1 … 9, 0", "Hastalık sayfasında sırasıyla 1.–10. başlığa atla"],
      ["[  /  ]", "Önceki / sonraki hastalığa geç"],
      ["Esc", "Açık komut paletini, yardım penceresini veya sabitlenmemiş bilgi kartlarını kapat"],
      ["↑ ↓ / Enter", "Komut paletinde sonuçlar arasında gezin ve seç"],
      ["Ctrl + Enter", "Triyaj sihirbazında metni hemen değerlendir"],
      ["Ctrl + fare tekerleği", "Açık bilgi kartını yakınlaştır / uzaklaştır"],
      ["Kart başlığı sürükleme", "Bilgi kartını taşı; sağ alt köşeden boyutlandır; 📌 ile sabitle; × ile kapat"]
    ];
    helpModal.querySelector(".modal-body").innerHTML =
      '<table class="help-table"><tbody>' + rows.map(function (r) { return "<tr><td><kbd>" + esc(r[0]) + "</kbd></td><td>" + esc(r[1]) + "</td></tr>"; }).join("") + "</tbody></table>" +
      '<div class="modal-tip"><strong>İpucu:</strong> Bir hastalık sayfasında terim, ilaç, doz, EKG veya işlem adına tıkla; açılan kartı taşıyabilir, boyutlandırabilir, yakınlaştırabilir ve sabitleyebilirsin. Kısaltmaların açılımı için yalnızca üzerine gel yeterlidir.</div>' +
      '<div class="modal-actions"><button type="button" class="btn-primary" id="helpOpenPalette">Komut paletini aç (Ctrl+K)</button></div>';
    var b = helpModal.querySelector("#helpOpenPalette"); if (b) b.addEventListener("click", function () { closeHelp(); openPalette(); });
  }

  // ------------------------------------------------------------------ büyük yazı modu, ekranı açık tut, favoriler/son kullanılanlar
  function readList(key) { try { var v = JSON.parse(localStorage.getItem(key) || "[]"); return Array.isArray(v) ? v : []; } catch (e) { return []; } }
  function writeList(key, v) { try { localStorage.setItem(key, JSON.stringify(v)); } catch (e) {} }
  function isBigMode() { return document.documentElement.classList.contains("acil-big"); }
  function applyBigMode(on) {
    document.documentElement.classList.toggle("acil-big", !!on);
    document.documentElement.classList.remove("acil-big-pre");
    try { localStorage.setItem("acil-big", on ? "1" : "0"); } catch (e) {}
    var b = $("#bigToggle");
    if (b) { b.setAttribute("aria-pressed", on ? "true" : "false"); b.classList.toggle("is-active", !!on); b.title = on ? "Büyük yazı modu açık — kapat" : "Büyük yazı / buton modu"; }
  }
  function toggleBigMode() { applyBigMode(!isBigMode()); showToast(isBigMode() ? "Büyük yazı / buton modu açıldı." : "Normal yazı boyutuna dönüldü."); }
  var wakeLock = null, wakeWanted = false, toastTimer = null;
  function showToast(msg) {
    var t = $("#acilToast");
    if (!t) { t = document.createElement("div"); t.id = "acilToast"; t.className = "acil-toast"; t.setAttribute("role", "status"); t.setAttribute("aria-live", "polite"); document.body.appendChild(t); }
    t.textContent = msg; t.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.remove("show"); }, 3000);
  }
  function acquireWake() {
    if (!(navigator.wakeLock && navigator.wakeLock.request)) { showToast("Bu tarayıcı ekranı açık tutmayı (Wake Lock) desteklemiyor."); wakeWanted = false; return; }
    navigator.wakeLock.request("screen").then(function (sentinel) {
      wakeLock = sentinel; wakeWanted = true;
      sentinel.addEventListener("release", function () { if (wakeLock === sentinel) wakeLock = null; });
      showToast("Ekran açık tutuluyor (sekme görünür kaldığı sürece).");
    }).catch(function () { wakeWanted = false; showToast("Ekranı açık tutma başlatılamadı (tarayıcı izni veya sekme görünürlüğü)."); });
  }
  function releaseWake() { wakeWanted = false; if (wakeLock) { try { wakeLock.release(); } catch (e) {} wakeLock = null; } }
  function toggleWakeLock() {
    if (wakeLock || wakeWanted) { releaseWake(); showToast("Ekranı açık tutma kapatıldı."); }
    else acquireWake();
  }
  function renderHomeLists() {
    var favWrap = $("#homeFavList"), recWrap = $("#homeRecentList");
    if (favWrap) {
      var favs = readList("acil-favs").filter(function (x) { return x && x.id && x.name && x.href; });
      var sec = $("#homeFavSec");
      if (favs.length) {
        favWrap.innerHTML = favs.map(function (x) {
          return '<span class="fav-chip"><a class="pop-chip" href="' + esc(x.href) + '">★ ' + esc(x.name) + '</a><button type="button" class="fav-chip-x" data-fav-remove="' + esc(x.id) + '" aria-label="Favoriden çıkar" title="Favoriden çıkar">×</button></span>';
        }).join("");
        if (sec) sec.hidden = false;
      } else { favWrap.innerHTML = ""; if (sec) sec.hidden = true; }
    }
    if (recWrap) {
      var rec = readList("acil-recent").filter(function (x) { return x && x.id && x.name && x.href; });
      var sec2 = $("#homeRecentSec");
      if (rec.length) {
        recWrap.innerHTML = rec.map(function (x) { return '<a class="pop-chip" href="' + esc(x.href) + '">🕘 ' + esc(x.name) + "</a>"; }).join("");
        if (sec2) sec2.hidden = false;
      } else { recWrap.innerHTML = ""; if (sec2) sec2.hidden = true; }
    }
  }
  function initFavorites() {
    var favBtn = $("#favToggle");
    if (favBtn) {
      var item = { id: favBtn.getAttribute("data-fav-id"), name: favBtn.getAttribute("data-fav-name"), href: favBtn.getAttribute("data-fav-href") };
      if (item.id && item.name && item.href) {
        (function () {
          function syncFav() {
            var favs = readList("acil-favs");
            var on = favs.some(function (x) { return x && x.id === item.id; });
            favBtn.textContent = on ? "★ Favoride" : "☆ Favori";
            favBtn.classList.toggle("is-fav", on);
            favBtn.setAttribute("aria-pressed", on ? "true" : "false");
          }
          favBtn.addEventListener("click", function () {
            var favs = readList("acil-favs").filter(function (x) { return x && x.id; });
            var idx = favs.findIndex(function (x) { return x.id === item.id; });
            if (idx >= 0) favs.splice(idx, 1); else favs.unshift(item);
            writeList("acil-favs", favs.slice(0, 50)); syncFav();
            showToast(idx >= 0 ? "Favorilerden çıkarıldı." : "Favorilere eklendi.");
          });
          syncFav();
          var rec = readList("acil-recent").filter(function (x) { return x && x.id && x.id !== item.id; });
          rec.unshift(item); writeList("acil-recent", rec.slice(0, 10));
        })();
      }
    }
    var favWrap = $("#homeFavList");
    if (favWrap) favWrap.addEventListener("click", function (e) {
      var b = e.target.closest ? e.target.closest("[data-fav-remove]") : null;
      if (!b) return;
      var id = b.getAttribute("data-fav-remove");
      writeList("acil-favs", readList("acil-favs").filter(function (x) { return x && x.id !== id; }));
      renderHomeLists();
    });
    renderHomeLists();
  }

  var offlineModal = null, deferredPrompt = null, swStatus = "service worker henüz kaydedilmedi.", swInfo = null;
  function openOffline() { if (!offlineModal) createOffline(); renderOffline(); openModal(offlineModal); }
  function createOffline() {
    offlineModal = modalShell("offlineModal", "Çevrimdışı kullanım ve uygulama kurulumu");
    offlineModal.querySelector(".modal-body").innerHTML = '<div id="offlineBody"></div>';
  }
  function renderOffline() {
    if (!offlineModal) return;
    var body = offlineModal.querySelector("#offlineBody");
    var online = navigator.onLine !== false;
    var installBtn = deferredPrompt ? '<button type="button" class="btn-primary" id="offlineInstall">Uygulamayı yükle</button>' : "";
    var updMeta = document.querySelector('meta[name="acil-updated"]');
    var upd = (swInfo && swInfo.updated) || (updMeta && updMeta.getAttribute("content")) || "";
    var prog = "";
    if (swInfo && swInfo.total) {
      var done = Math.min(swInfo.total, swInfo.done || 0);
      var stateTxt = swInfo.running ? "indiriliyor…" : (swInfo.finished || done >= swInfo.total ? "tamamlandı ✓" : "bekliyor");
      prog = '<div class="offline-progress"><p class="offline-progress-line"><strong>Çevrimdışı paket:</strong> ' + done + " / " + swInfo.total + " sayfa hazır (" + stateTxt + ")</p>" +
        '<progress max="' + swInfo.total + '" value="' + done + '" aria-label="Çevrimdışı önbellek ilerlemesi"></progress>' +
        '<div class="modal-actions offline-actions"><button type="button" class="btn-secondary" id="offlineSeed"' + (swInfo.running ? " disabled" : "") + '>Tüm sayfaları şimdi indir</button></div></div>';
    }
    body.innerHTML =
      '<p class="offline-state ' + (online ? "is-online" : "is-offline") + '"><strong>Durum:</strong> ' + (online ? "Çevrimiçi" : "Çevrimdışı — önbellekteki sayfalar kullanılıyor") + "</p>" +
      '<p class="offline-updated"><strong>Son güncelleme:</strong> ' + esc(upd || "—") + "</p>" +
      '<p><strong>Çevrimdışı kullanım nasıl çalışır?</strong> Site ilk kez bir http(s) adresinden açıldığında çekirdek sayfalar ve varlıklar hemen önbelleğe alınır; kalan hastalık/kategori sayfaları arka planda sırayla indirilir. Terim/ilaç kart verileri ve reçete rehberi içeriği kullanıldıkça önbelleğe eklenir. Sonrasında internet olmasa bile aynı adres üzerinden açılır. (Dosyayı doğrudan <code>file://</code> ile açtığınızda da sayfalar yerel olarak çalışır; otomatik PWA önbelleği yalnızca http/https üzerinde devreye girer.)</p>' +
      prog +
      '<ul class="offline-list"><li>Telefona/tablete kurmak için tarayıcı menüsünden <strong>“Uygulamayı yükle”</strong> veya <strong>“Ana ekrana ekle”</strong> seçeneğini kullan.</li><li>Güncelleme yayımlandığında sayfayı bir kez çevrimiçi açman yeterli; service worker yeni sürümü arka planda önbelleğe alır. “Tüm sayfaları şimdi indir” ile kalan sayfaları hemen tamamlayabilirsin.</li><li>Hasta bilgisi veya fotoğraflar hiçbir sunucuya gönderilmez; triyaj sihirbazındaki fotoğraflar yalnızca o oturumda cihazda tutulur.</li></ul>' +
      '<p class="offline-meta"><strong>Service worker:</strong> ' + esc(swStatus) + "</p>" +
      '<div class="modal-actions">' + installBtn + '<button type="button" class="btn-secondary" id="offlineClose">Kapat</button></div>';
    var b = body.querySelector("#offlineClose"); if (b) b.addEventListener("click", function () { closeModal(offlineModal); });
    var seedBtn = body.querySelector("#offlineSeed");
    if (seedBtn) seedBtn.addEventListener("click", function () {
      try {
        var ctrl = navigator.serviceWorker && navigator.serviceWorker.controller;
        var regP = navigator.serviceWorker.ready;
        (ctrl ? Promise.resolve(ctrl) : regP.then(function (r) { return r.active; })).then(function (w) {
          if (w) { w.postMessage({ type: "acil-seed-all" }); swStatus = "tüm sayfalar indiriliyor…"; renderOffline(); }
        });
      } catch (e) {}
    });
    var install = body.querySelector("#offlineInstall");
    if (install) install.addEventListener("click", function () {
      if (!deferredPrompt) return;
      deferredPrompt.prompt();
      deferredPrompt.userChoice.then(function () { deferredPrompt = null; renderOffline(); });
    });
  }

  // ------------------------------------------------------------------ init
  function initUi() {
    initFavorites();
    applyBigMode(localStorage.getItem("acil-big") === "1");
    var bigBtn = $("#bigToggle");
    if (bigBtn) bigBtn.addEventListener("click", toggleBigMode);
    document.addEventListener("visibilitychange", function () {
      if (document.visibilityState === "visible" && wakeWanted && !wakeLock) acquireWake();
    });
    // Footer/ana sayfa butonları
    $$("#shortcutHelpLink, [data-open-shortcuts]").forEach(function (el) {
      el.addEventListener("click", function (e) { e.preventDefault(); openHelp(); });
    });
    $$("#offlineInfoBtn, [data-open-offline]").forEach(function (el) {
      el.addEventListener("click", function (e) { e.preventDefault(); openOffline(); });
    });
    var cmdBtn = $("#cmdBtn");
    if (cmdBtn) cmdBtn.addEventListener("click", function () { togglePalette(); });

    // Service worker + PWA
    if ("serviceWorker" in navigator && /^https?:$/.test(location.protocol)) {
      swStatus = "kaydediliyor…";
      navigator.serviceWorker.addEventListener("message", function (ev) {
        var d = ev.data || {};
        if (d.type === "acil-sw-progress" || d.type === "acil-sw-done") {
          if (d.info) swInfo = d.info;
          if (swInfo) {
            swStatus = swInfo.finished ? "etkin — çevrimdışı paket hazır (" + swInfo.total + " sayfa)." : (swInfo.running ? "etkin — arka planda indiriliyor (" + swInfo.done + "/" + swInfo.total + ")…" : "etkin — çevrimdışı için hazırlanıyor…");
          }
          if (offlineModal && !offlineModal.hidden) renderOffline();
        }
      });
      window.addEventListener("load", function () {
        navigator.serviceWorker.register("sw.js").then(function (reg) {
          swStatus = "etkin — çevrimdışı paket hazırlanıyor…";
          if (offlineModal && !offlineModal.hidden) renderOffline();
          navigator.serviceWorker.ready.then(function (r) {
            if (r.active) r.active.postMessage({ type: "acil-sw-status" });
          }).catch(function () {});
        }).catch(function (err) {
          swStatus = "kayıt başarısız: " + (err && err.message ? err.message : "bilinmeyen hata");
          if (offlineModal && !offlineModal.hidden) renderOffline();
        });
      });
    } else {
      swStatus = location.protocol === "file:" ? "file:// modunda açıldı — otomatik service worker yok, sayfalar yerel dosyalardan çevrimdışı çalışır." : "tarayıcı service worker desteklemiyor / güvenli bağlam yok.";
    }
    window.addEventListener("beforeinstallprompt", function (e) { e.preventDefault(); deferredPrompt = e; if (offlineModal && !offlineModal.hidden) renderOffline(); });
    window.addEventListener("appinstalled", function () { deferredPrompt = null; swStatus = "uygulama yüklendi; çevrimdışı önbellek etkin."; if (offlineModal && !offlineModal.hidden) renderOffline(); });
    window.addEventListener("online", function () { if (offlineModal && !offlineModal.hidden) renderOffline(); });
    window.addEventListener("offline", function () { if (offlineModal && !offlineModal.hidden) renderOffline(); });

    // Klavye kısayolları
    document.addEventListener("keydown", function (e) {
      // Ctrl/Cmd+K her yerde
      if ((e.ctrlKey || e.metaKey) && !e.altKey && String(e.key || "").toLowerCase() === "k") {
        e.preventDefault();
        togglePalette();
        return;
      }
      if (e.key === "Escape") {
        if (palette && !palette.hidden) { closePalette(); return; }
        if (helpModal && !helpModal.hidden) { closeHelp(); return; }
        if (offlineModal && !offlineModal.hidden) { closeModal(offlineModal); return; }
        return;
      }
      if (isTyping(e.target) || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === "/" ) {
        var si = document.getElementById("searchInput");
        if (si) { e.preventDefault(); si.focus(); si.select && si.select(); }
        else { e.preventDefault(); openPalette(); }
        return;
      }
      if (e.key === "?") { e.preventDefault(); openHelp(); return; }
      if (e.key === "[") {
        var prev = $(".pager a.prev");
        if (prev) { e.preventDefault(); window.location.href = prev.getAttribute("href"); }
        return;
      }
      if (e.key === "]") {
        var next = $(".pager a.next");
        if (next) { e.preventDefault(); window.location.href = next.getAttribute("href"); }
        return;
      }
      if (/^[0-9]$/.test(e.key)) {
        var secs = $$(".disease-page .fsec");
        if (secs.length) {
          var num = Number(e.key);
          var idx = num === 0 ? 9 : num - 1;
          if (secs[idx]) { e.preventDefault(); secs[idx].scrollIntoView({ behavior: "smooth", block: "start" }); try { history.replaceState(null, "", "#" + secs[idx].id); } catch (err) {} }
        }
      }
    });
  }

  function openHashDetails() {
    var raw = String(location.hash || "").replace(/^#/, "");
    if (!raw) return;
    var id = raw;
    try { id = decodeURIComponent(raw); } catch (e) {}
    var target = document.getElementById(id);
    if (!target) return;
    var opened = false;
    if (target.tagName === "DETAILS" && !target.open) { target.open = true; opened = true; }
    var inner = target.querySelector ? target.querySelector("details") : null;
    if (inner && !inner.open) { inner.open = true; opened = true; }
    var el = target;
    while (el) {
      if (el.tagName === "DETAILS" && !el.open) { el.open = true; opened = true; }
      el = el.parentElement;
    }
    if (opened) {
      try { target.scrollIntoView({ block: "start" }); } catch (e) {}
    }
  }
  window.addEventListener("hashchange", openHashDetails);
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function () { setTimeout(openHashDetails, 30); });
  else setTimeout(openHashDetails, 30);

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", initUi);
  else initUi();

  window.ACIL_UI_PALETTE = { open: openPalette, close: closePalette, openHelp: openHelp, openOffline: openOffline };
})();
