/* Acil Hekimliği — ilaç etkileşim ve alerji kontrolü */
(function () {
  "use strict";
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var root = $("#ixResult");
  if (!root) return;
  var DATA = window.ACIL_INTERACTIONS || { classes: {}, rules: [], allergies: [] };
  var searchEl = $("#ixDrugSearch");
  var suggestEl = $("#ixSuggest");
  var selectedEl = $("#ixSelected");
  var allergyEl = $("#ixAllergyList");
  var DRUGS = {};
  var LIST = [];
  var selected = [];
  var allergies = {};
  var richLoaded = {};
  var richWaiting = {};
  var listReady = false;
  var hintEl = $(".ix-hint");

  function esc(s) {
    return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }
  function fold(s) {
    return String(s || "").toLocaleLowerCase("tr")
      .replace(/[çğıöşüâîû]/g, function (c) { return ({ "ç": "c", "ğ": "g", "ı": "i", "ö": "o", "ş": "s", "ü": "u", "â": "a", "î": "i", "û": "u" }[c] || c); })
      .replace(/\s+/g, " ").trim();
  }
  function stripHtml(s) {
    return String(s || "").replace(/<[^>]*>/g, " ").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/\s+/g, " ").trim();
  }
  function drugName(id) {
    var d = DRUGS[id];
    return d && d.name ? d.name : id;
  }
  function ruleRefs(when, out) {
    if (!when) return;
    if (when.pair) { out.add(when.pair[0]); out.add(when.pair[1]); return; }
    if (when.class) {
      var cls = (DATA.classes || {})[when.class];
      if (cls && cls.members) cls.members.forEach(function (id) { out.add(id); });
      return;
    }
    if (when.allOf) when.allOf.forEach(function (w) { ruleRefs(w, out); });
    if (when.anyOf) when.anyOf.forEach(function (w) { ruleRefs(w, out); });
  }
  function whenMatch(when, selSet) {
    if (!when) return false;
    if (when.pair) return selSet[when.pair[0]] && selSet[when.pair[1]];
    if (when.class) {
      var cls = (DATA.classes || {})[when.class];
      if (!cls || !cls.members) return false;
      var n = cls.members.filter(function (id) { return selSet[id]; }).length;
      return n >= (when.min || 1);
    }
    if (when.allOf) return when.allOf.every(function (w) { return whenMatch(w, selSet); });
    if (when.anyOf) return when.anyOf.some(function (w) { return whenMatch(w, selSet); });
    return false;
  }
  function ensureRich(id) {
    if (richLoaded[id] || richWaiting[id] || !window.ACIL_LAZY || !window.ACIL_LAZY.drugChunk) return;
    richWaiting[id] = true;
    window.ACIL_LAZY.drugChunk(id).then(function () {
      richWaiting[id] = false; richLoaded[id] = true;
      if (!root._busy) renderResult();
    }, function () { richWaiting[id] = false; });
  }
  function addDrug(id) {
    if (!id || selected.indexOf(id) !== -1) return;
    selected.push(id);
    ensureRich(id);
    if (searchEl) { searchEl.value = ""; suggestEl.innerHTML = ""; searchEl.focus(); }
    renderSelected();
    renderResult();
  }
  function removeDrug(id) {
    selected = selected.filter(function (x) { return x !== id; });
    renderSelected();
    renderResult();
  }
  function renderSuggestions() {
    if (!suggestEl) return;
    var q = fold(searchEl && searchEl.value);
    if (!q) { suggestEl.innerHTML = ""; return; }
    var tokens = q.split(" ").filter(Boolean);
    var hits = [];
    for (var i = 0; i < LIST.length; i++) {
      var it = LIST[i];
      if (selected.indexOf(it.key) !== -1) continue;
      if (!tokens.every(function (t) { return it.hay.indexOf(t) !== -1; })) continue;
      var sc = 10;
      if (it.keyFold === q || it.nameFold === q) sc = 100;
      else if (it.nameFold.indexOf(q) === 0 || it.keyFold.indexOf(q) === 0) sc = 70;
      else if (it.nameFold.indexOf(q) !== -1) sc = 45;
      hits.push({ it: it, sc: sc });
    }
    hits.sort(function (a, b) { return b.sc - a.sc || a.it.name.localeCompare(b.it.name, "tr"); });
    hits = hits.slice(0, 14).map(function (x) { return x.it; });
    if (!hits.length) {
      suggestEl.innerHTML = '<div class="ix-no">Eşleşen ilaç bulunamadı. Etken madde adıyla dene (ör. varfarin, ibuprofen).</div>';
      return;
    }
    suggestEl.innerHTML = hits.map(function (it) {
      return '<button type="button" class="ix-sug" role="option" data-add="' + esc(it.key) + '"><strong>' + esc(it.name) + '</strong>' +
        (it.brands ? '<span>' + esc(it.brands).slice(0, 90) + "</span>" : "") + "</button>";
    }).join("");
  }
  function renderSelected() {
    if (hintEl) hintEl.style.display = selected.length ? "none" : "";
    if (!selectedEl) return;
    if (!selected.length) { selectedEl.innerHTML = '<span class="ix-empty">Henüz ilaç seçilmedi.</span>'; return; }
    selectedEl.innerHTML = selected.map(function (id) {
      return '<span class="ix-chip"><strong>' + esc(drugName(id)) + '</strong><button type="button" class="ix-chip-x" data-remove="' + esc(id) + '" aria-label="' + esc(drugName(id)) + ' ilacını kaldır" title="Kaldır">×</button></span>';
    }).join("");
  }
  function renderAllergies() {
    if (!allergyEl) return;
    allergyEl.innerHTML = (DATA.allergies || []).map(function (a) {
      return '<label class="ix-check"><input type="checkbox" data-allergy="' + esc(a.id) + '"><span>' + esc(a.label) + "</span></label>";
    }).join("");
  }
  function renderResult() {
    if (!listReady) { root.innerHTML = '<div class="triage-empty">İlaç listesi yükleniyor…</div>'; return; }
    if (!selected.length) {
      root.innerHTML = '<div class="triage-empty">Henüz ilaç seçilmedi. Yukarıdan ilaç ekleyince etkileşim ve alerji değerlendirmesi burada oluşur.</div>';
      return;
    }
    var selSet = {}; selected.forEach(function (id) { selSet[id] = true; });
    var warnList = [];
    (DATA.rules || []).forEach(function (r) {
      if (!whenMatch(r.when, selSet)) return;
      var refs = new Set(); ruleRefs(r.when, refs);
      var matched = selected.filter(function (id) { return refs.has(id); });
      warnList.push({ severity: r.severity || "mid", title: r.title, detail: r.detail, matched: matched });
    });
    var ordered = warnList.slice().sort(function (a, b) { var o = { high: 0, mid: 1, low: 2 }; return o[a.severity] - o[b.severity]; });
    var allergyHits = [];
    (DATA.allergies || []).forEach(function (a) {
      if (!allergies[a.id]) return;
      var hit = selected.filter(function (id) { return (a.members || []).indexOf(id) !== -1; });
      if (hit.length) allergyHits.push({ label: a.label, note: a.note, members: hit });
    });

    var html = "";
    html += '<div class="ix-summary ' + (ordered.some(function (w) { return w.severity === "high"; }) || allergyHits.length ? "has-high" : ordered.length ? "has-mid" : "is-ok") + '">' +
      '<strong>' + selected.length + ' ilaç değerlendirildi.</strong> ' +
      (ordered.length ? ordered.length + " etkileşim uyarısı" : "Seçilen ilaçlar arasında kayıtlı kuralda etkileşim saptanmadı") +
      (allergyHits.length ? ' · <strong class="ix-allergy-count">' + allergyHits.length + " alerji uyarısı</strong>" : "") +
      (ordered.length === 0 && !allergyHits.length && selected.length < 2 ? ' <span class="ix-muted">(Etkileşim için en az iki ilaç seçilir.)</span>' : "") +
      "</div>";

    if (allergyHits.length) {
      html += '<section class="ix-sec ix-allergy-hits"><h2>🚫 Alerji / aşırı duyarlılık uyarıları</h2>';
      allergyHits.forEach(function (h) {
        html += '<article class="ix-warn high"><h3>' + esc(h.label) + "</h3>" +
          '<p class="ix-matched"><strong>Seçilen ilaçlar:</strong> ' + h.members.map(function (id) { return esc(drugName(id)); }).join(", ") + "</p>" +
          '<p>' + esc(h.note) + "</p></article>";
      });
      html += "</section>";
    }

    html += '<section class="ix-sec"><h2>⚠️ Etkileşim / birlikte kullanım uyarıları</h2>';
    if (!ordered.length) {
      html += '<p class="ix-muted">' + (selected.length < 2 ? "Etkileşim değerlendirmesi için en az iki ilaç ekle. " : "") + "Bu kombinasyon için kural veritabanında uyarı yok; bu, etkileşim olmadığı anlamına gelmez — SmPC ve eczacı kontrolü gerekir.</p>";
    } else {
      ordered.forEach(function (w) {
        html += '<article class="ix-warn ' + esc(w.severity) + '"><h3>' + (w.severity === "high" ? "🔴 " : "🟡 ") + esc(w.title) + "</h3>" +
          '<p class="ix-matched"><strong>İlgili ilaçlar:</strong> ' + w.matched.map(function (id) { return esc(drugName(id)); }).join(", ") + "</p>" +
          "<p>" + esc(w.detail) + "</p></article>";
      });
    }
    html += "</section>";

    html += '<section class="ix-sec"><h2>💊 Seçilen ilaçlar ve güvenlik notları</h2><div class="ix-drug-cards">';
    selected.forEach(function (id) {
      var d = DRUGS[id] || {};
      var rich = (window.ACIL_DRUG_RICH && window.ACIL_DRUG_RICH[fold(id)]) || {};
      var avoid = stripHtml(rich.avoid || "");
      var monitor = stripHtml(rich.monitor || "");
      html += '<article class="ix-drug-card"><h3>' + esc(d.name || id) + "</h3>" +
        (d.brands ? '<p class="ix-brands">' + esc(d.brands) + "</p>" : "") +
        (d.note ? '<p class="ix-note">' + esc(stripHtml(d.note)) + "</p>" : "") +
        (avoid ? '<p class="ix-avoid"><strong>Kaçın / kontrendikasyon:</strong> ' + esc(avoid) + "</p>" : "") +
        (monitor ? '<p class="ix-monitor"><strong>İzlem / etkileşim:</strong> ' + esc(monitor) + "</p>" : "") +
        "</article>";
    });
    html += "</div></section>";
    root.innerHTML = html;
  }
  function boot() {
    if (!window.ACIL_LAZY) { root.innerHTML = '<div class="triage-empty">Veri yükleyici bulunamadı.</div>'; return; }
    root._busy = true;
    window.ACIL_LAZY.drugs().then(function (drugs) {
      DRUGS = drugs || {};
      LIST = Object.keys(DRUGS).map(function (key) {
        var d = DRUGS[key] || {};
        return { key: key, name: d.name || key, brands: d.brands || "", hay: fold([key, d.name, d.brands, (d.aliases || []).join(" ")].join(" ")), keyFold: fold(key), nameFold: fold(d.name || key) };
      }).sort(function (a, b) { return a.name.localeCompare(b.name, "tr"); });
      listReady = true;
      root._busy = false;
      renderResult();
    }, function () { root._busy = false; root.innerHTML = '<div class="triage-empty">İlaç listesi yüklenemedi; bağlantını kontrol edip sayfayı yenile.</div>'; });
    renderAllergies();
    renderSelected();
  }
  if (searchEl) {
    searchEl.addEventListener("input", renderSuggestions);
    searchEl.addEventListener("focus", renderSuggestions);
    searchEl.addEventListener("keydown", function (e) {
      if (e.key === "Escape") { suggestEl.innerHTML = ""; return; }
      if (e.key === "Enter") {
        e.preventDefault();
        var first = suggestEl && suggestEl.querySelector("[data-add]");
        if (first) addDrug(first.getAttribute("data-add"));
      }
    });
  }
  if (suggestEl) suggestEl.addEventListener("click", function (e) {
    var b = e.target.closest ? e.target.closest("[data-add]") : null;
    if (b) addDrug(b.getAttribute("data-add"));
  });
  if (selectedEl) selectedEl.addEventListener("click", function (e) {
    var b = e.target.closest ? e.target.closest("[data-remove]") : null;
    if (b) removeDrug(b.getAttribute("data-remove"));
  });
  if (allergyEl) allergyEl.addEventListener("change", function (e) {
    var cb = e.target;
    if (!cb || !cb.matches || !cb.matches("[data-allergy]")) return;
    allergies[cb.getAttribute("data-allergy")] = cb.checked;
    renderResult();
  });
  boot();
})();
