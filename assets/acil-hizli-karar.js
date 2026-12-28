/* Acil Hekimliği — "Şimdi ne yapmalıyım?" hızlı karar kartı (yerel, veri dışarı gitmez) */
(function () {
  "use strict";
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var resultEl = $("#qdResult");
  if (!resultEl) return;
  var ageEl = $("#qdAge"), sexEl = $("#qdSex"), pregEl = $("#qdPreg"), textEl = $("#qdText");
  var runBtn = $("#qdRun"), clearBtn = $("#qdClear"), copyBtn = $("#qdCopy"), printBtn = $("#qdPrint"), statusEl = $("#qdStatus");
  var loading = false, lastSummary = "", lastTone = "", lastText = "";
  function esc(s) {
    return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }
  function clip(s, n) {
    s = String(s || "").replace(/\s+/g, " ").trim();
    if (s.length <= n) return s;
    var cut = s.slice(0, n);
    var lastDot = Math.max(cut.lastIndexOf(". "), cut.lastIndexOf("; "));
    if (lastDot > n * 0.5) return cut.slice(0, lastDot + 1);
    return cut.replace(/\s+\S*$/, "") + "…";
  }
  function loadScripts() {
    if (window.ACIL_TRIAGE && window.ACIL_DATA) return Promise.resolve();
    var l = window.ACIL_LAZY;
    if (!l) return Promise.reject(new Error("yardımcı yükleyici yok"));
    var chain = Promise.resolve();
    if (!window.ACIL_DATA) chain = chain.then(function () { return l.load("assets/acil-search.js"); });
    if (!window.ACIL_TRIAGE_RULES) chain = chain.then(function () { return l.load("assets/acil-triage-rules.js"); }).catch(function () {});
    if (!window.ACIL_TRIAGE_CASES) chain = chain.then(function () { return l.load("assets/acil-triage-cases.js"); }).catch(function () {});
    if (!window.ACIL_TRIAGE) chain = chain.then(function () { return l.load("assets/acil-triyaj.js"); });
    return chain;
  }
  function buildInput() {
    var parts = [];
    var age = parseFloat(String(ageEl.value || "").replace(",", "."));
    if (isFinite(age) && age >= 0) {
      if (age < 1) parts.push(Math.round(age * 12) + " aylık");
      else parts.push(Math.round(age * 10) / 10 + " yaş");
    }
    if (sexEl.value) parts.push(sexEl.value);
    if (pregEl.value) parts.push(pregEl.value);
    var core = (textEl.value || "").trim();
    var prefix = parts.join(" ");
    return { prefix: prefix, core: core, full: (prefix ? prefix + ". " : "") + core };
  }
  function toneLabel(tone) {
    return tone === "danger" ? "KIRMIZI — acil değerlendirme / resüsitasyon hazırlığı"
      : tone === "warn" ? "SARI — yakın değerlendirme, kırmızı bayrakları araştır"
      : tone === "ok" ? "YEŞİL / düşük öncelik — hekim değerlendirmesi yine de gerekli"
      : "Ön bilgi yetersiz — daha fazla klinik bilgi gir";
  }
  function listFromText(s, max, n) {
    var parts = String(s || "").split(/(?:\s*[-•]\s+|(?<=[.!?])\s+)/).map(function (x) { return x.replace(/\s+/g, " ").trim(); }).filter(function (x) { return x.length > 8; });
    var out = [];
    for (var i = 0; i < parts.length && out.length < max; i++) out.push(clip(parts[i], n || 240));
    return out;
  }
  function render(res) {
    var tone = res.tone || "info";
    var flags = (res.flags && res.flags.flags) || [];
    var warnings = (res.flags && res.flags.warnings) || [];
    var top = (res.results || []).slice(0, 3);
    var html = "";
    html += '<div class="triage-summary qd-summary tone-' + esc(tone) + '">' +
      '<div class="triage-summary-head"><span class="triage-badge">Hızlı karar</span><strong>' + esc(toneLabel(tone)) + '</strong></div>' +
      '<p class="triage-disclaimer">Bu kart tanı aracı değil; yazdığın bilgilerden çıkarılan ön değerlendirme ve hatırlatmadır. Kesin karar hekim muayenesi, vital bulgular, EKG/lab/görüntüleme ve kurum protokolüyle verilir.</p>' +
      '</div>';

    // 1) Kırmızı bayraklar
    html += '<section class="qd-sec qd-redflags' + (flags.length || warnings.length ? " has-flag" : "") + '"><h2>🚩 Kırmızı bayraklar ve uyarılar</h2>';
    if (flags.length || warnings.length) {
      html += '<ul class="qd-flag-list">';
      flags.forEach(function (f) { html += '<li class="qd-flag danger"><strong>' + esc(f.title) + ':</strong> ' + esc(f.detail || "") + '</li>'; });
      warnings.forEach(function (f) { html += '<li class="qd-flag warn"><strong>' + esc(f.title) + ':</strong> ' + esc(f.detail || "") + '</li>'; });
      html += '</ul>';
    } else {
      html += '<p class="qd-muted">Belirgin kırmızı bayrak saptanmadı; klinik değerlendirme her zaman esastır.</p>';
    }
    html += '</section>';

    // 2) İlk 5 dakika
    html += '<section class="qd-sec qd-first5"><h2>⏱️ İlk 5 dakika — ABCDE ve ilk bakış</h2><ol class="qd-check">' +
      '<li><strong>Hava yolu (A):</strong> Konuşma, stridor, tükürük yutamama; gerekiyorsa çağrı, aspiratör ve entübasyon/ RSI hazırlığı.</li>' +
      '<li><strong>Solunum (B):</strong> Solunum sayısı, SpO₂, oskültasyon; hedefe göre O₂ / NIMV, tansiyon pnömotoraksında hemen dekompresyon.</li>' +
      '<li><strong>Dolaşım (C):</strong> Nabız, TA, kapiller dolum, EKG ve monitör; 2 geniş IV yol, kan grubu/çapraz, gerekiyorsa sıvı/kan.</li>' +
      '<li><strong>Nöroloji (D):</strong> GKS/pupil, kan glukozu, nöbet varsa benzodiazepin, fokal defisit varsa inme penceresi.</li>' +
      '<li><strong>Maruziyet (E):</strong> Ateş, döküntü, travma, ilaç/ alkol/ toksin, gebelik; özellikle alerji, gebe ve antikoagülan kullanımını sor.</li>' +
      '<li><strong>Hazırlık:</strong> Kapiller glukoz, 12 derivasyon EKG, pulse oksimetre, en az bir çalışır aspiratör, monitör ve defibrilatör yanında.</li>' +
      '</ol></section>';

    // 3) Ön tanılar
    html += '<section class="qd-sec qd-top"><h2>🎯 Olası ön tanılar (en olası ilk ' + top.length + ')</h2>';
    if (!top.length) {
      html += '<p class="qd-muted">Yazdığın bilgilerden eşleşen ön tanı bulunamadı. Belirtileri daha açık yaz veya <a href="arama.html">tüm acillerde ara</a>.</p>';
    } else {
      html += '<ol class="qd-dx-list">';
      top.forEach(function (item, i) {
        var d = item.rec.d;
        var fields = d.fields || {};
        var lab = listFromText(fields.lab || "", 3, 200);
        var ted = listFromText(fields.tedavi || "", 3, 210);
        var red = d.redflag ? clip(String(d.redflag).replace(/\*\*/g, ""), 200) : "";
        html += '<li class="qd-dx"><div class="qd-dx-head"><span class="qd-rank">' + (i + 1) + '</span>' +
          '<a class="qd-dx-name" href="' + esc(d.href || "") + '"' + (d.href && /^h-/.test(d.href) ? ' target="_blank" rel="noopener"' : '') + '>' + esc(d.name) + '</a>' +
          '<span class="qd-score">' + item.score + '% uyum</span>' +
          '<span class="urgent ' + (d.urgent === "kirmizi" ? "urgent-red" : d.urgent === "yesil" ? "urgent-green" : "urgent-yellow") + '">' + (d.urgent === "kirmizi" ? "KIRMIZI" : d.urgent === "yesil" ? "YEŞİL" : "SARI") + '</span></div>';
        if (item.matched && item.matched.length) {
          html += '<div class="qd-match">Eşleşen: ' + item.matched.map(function (t) { return '<span class="t-chip">' + esc(String(t).replace(/^zz/, "")) + '</span>'; }).join("") + '</div>';
        }
        if (red) html += '<div class="qd-redflag-line"><strong>Kırmızı bayrak:</strong> ' + esc(red) + '</div>';
        if (lab.length) html += '<div class="qd-block"><strong>İlk tetkikler:</strong><ul>' + lab.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join("") + '</ul></div>';
        if (ted.length) html += '<div class="qd-block"><strong>Acil tedavi özeti:</strong><ul>' + ted.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join("") + '</ul></div>';
        if (d.href && /^h-/.test(d.href)) {
          html += '<div class="qd-links"><a href="' + esc(d.href) + '">Hastalık sayfasını aç →</a> · <a href="' + esc(d.href) + '#f-sevk-oncesi">Sevk/transfer öncesi koruyucu tedavi →</a> · <a href="' + esc(d.href) + '#f-hastane">Yatış / YB planı →</a></div>';
        } else if (d.href) {
          html += '<div class="qd-links"><a href="' + esc(d.href) + '">Ayrıntı →</a></div>';
        }
        html += '</li>';
      });
      html += '</ol>';
    }
    html += '</section>';

    // 4) Sevk hatırlatması
    var danger = tone === "danger" || flags.some(function (f) { return f.level === "danger"; });
    html += '<section class="qd-sec qd-sevk"><h2>🚑 Sevk / yatış hatırlatması</h2>' +
      '<p>' + (danger
        ? 'Kırmızı bayrak veya instabilite var: önce ABCDE stabilizasyonu, gerekli ilaç/ sıvı ve monitorizasyonu uygula; uygun merkeze (YB/ inme merkezi/ kateter laboratuvarı/ travma merkezi) gecikmeden sevk planla. Uzun ambulans nakli öncesi ilgili hastalık sayfasındaki <strong>“Sevk / transfer öncesi koruyucu tedavi”</strong> kutusunu mutlaka uygula.'
        : 'Kırmızı bayrak saptanmadıysa bile hastanın kliniği, vital bulguları ve tetkik sonuçlarına göre taburcu/ gözlem/ sevk kararı ver. Ön tanı sayfasındaki sevk öncesi koruyucu tedavi kutusu ve yatış kriterlerini kontrol et.') +
      '</p></section>';

    html += '<p class="qd-footnote">Bu değerlendirme belirti uyumu, görülme sıklığı ve süre uyumuna dayanır; kesin tanı/ tedavi değildir. Daha ayrıntılı akış için <a href="triyaj.html">triyaj sihirbazı</a> ve <a href="recete-rehberi.html">reçete rehberi</a> kullanılabilir.</p>';

    resultEl.innerHTML = html;
    lastSummary = buildSummary(res, top, flags, warnings, tone);
    lastTone = tone;
    var copyEl = $("#qdCopy"); if (copyEl) copyEl.classList.remove("is-done");
  }
  function buildSummary(res, top, flags, warnings, tone) {
    var lines = ["HIZLI KARAR KARTI — " + new Date().toLocaleString("tr-TR")];
    lines.push("Değerlendirme: " + toneLabel(tone));
    if (lastText) lines.push("Hasta bilgisi: " + lastText);
    lines.push("", "Kırmızı bayraklar/ uyarılar:");
    if (!flags.length && !warnings.length) lines.push("- Belirgin kırmızı bayrak saptanmadı.");
    flags.forEach(function (f) { lines.push("- " + f.title + ": " + (f.detail || "")); });
    warnings.forEach(function (f) { lines.push("- " + f.title + ": " + (f.detail || "")); });
    lines.push("", "İlk 5 dakika: ABCDE; O2/ monitor; 2 geniş IV yol; kapiller glukoz; 12 derivasyon EKG; alerji/ gebelik/ antikoagülan sorgusu.");
    if (top.length) {
      lines.push("", "Olası ön tanılar:");
      top.forEach(function (x, i) {
        var d = x.rec.d;
        lines.push((i + 1) + ". " + d.name + " (" + x.score + "% uyum)");
        var lab = listFromText((d.fields || {}).lab || "", 2, 180);
        var ted = listFromText((d.fields || {}).tedavi || "", 2, 180);
        if (lab.length) lines.push("   Tetkik: " + lab.join(" "));
        if (ted.length) lines.push("   Tedavi: " + ted.join(" "));
        if (d.href) lines.push("   " + d.href + (d.href.indexOf("h-") === 0 ? " (+ #f-sevk-oncesi)" : ""));
      });
    }
    lines.push("", "Not: Bu ön değerlendirme tanı koydurmaz; hekim değerlendirmesi ve kurum protokolü esastır.");
    return lines.join("\n");
  }
  function showLoading(msg) { if (statusEl) statusEl.textContent = msg || ""; }
  function run() {
    if (loading) return;
    var inp = buildInput();
    if (!inp.core && !inp.prefix) {
      resultEl.innerHTML = '<div class="triage-empty">Önce hasta bilgisini yaz veya örneklerden birini seç.</div>';
      return;
    }
    if (!inp.core) { textEl.focus(); return; }
    loading = true; showLoading("Veriler yükleniyor…");
    runBtn.disabled = true;
    loadScripts().then(function () {
      loading = false; runBtn.disabled = false; showLoading("");
      try {
        lastText = inp.full;
        var res = window.ACIL_TRIAGE.analyze(inp.full);
        render(res);
        resultEl.scrollIntoView({ behavior: "smooth", block: "start" });
      } catch (e) {
        resultEl.innerHTML = '<div class="triage-empty">Değerlendirme sırasında hata oluştu: ' + esc(e && e.message || e) + '</div>';
      }
    }, function () {
      loading = false; runBtn.disabled = false; showLoading("");
      resultEl.innerHTML = '<div class="triage-empty">Değerlendirme verileri yüklenemedi. İnternet bağlantını kontrol edip tekrar dene.</div>';
    });
  }
  function copyText(txt) {
    if (navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(txt).then(function () { return true; }, function () { return legacyCopy(txt); });
    return Promise.resolve(legacyCopy(txt));
  }
  function legacyCopy(txt) {
    try { var ta = document.createElement("textarea"); ta.value = txt; ta.style.position = "fixed"; ta.style.opacity = "0"; document.body.appendChild(ta); ta.select(); var ok = document.execCommand("copy"); ta.remove(); return ok; } catch (e) { return false; }
  }
  if (runBtn) runBtn.addEventListener("click", run);
  if (clearBtn) clearBtn.addEventListener("click", function () {
    textEl.value = ""; if (ageEl) ageEl.value = ""; if (sexEl) sexEl.value = ""; if (pregEl) pregEl.value = "";
    resultEl.innerHTML = '<div class="triage-empty">Hasta bilgisini yazıp “Şimdi ne yapmalıyım?” düğmesine bas.</div>';
    lastSummary = ""; lastText = "";
  });
  if (copyBtn) copyBtn.addEventListener("click", function () {
    if (!lastSummary) { copyBtn.textContent = "Önce değerlendir"; setTimeout(function () { copyBtn.textContent = "Özeti kopyala"; }, 1400); return; }
    copyText(lastSummary).then(function (ok) { copyBtn.textContent = ok ? "Kopyalandı ✓" : "Kopyalanamadı"; setTimeout(function () { copyBtn.textContent = "Özeti kopyala"; }, 1500); });
  });
  if (printBtn) printBtn.addEventListener("click", function () { window.print(); });
  $$(".qd-examples .triage-example").forEach(function (btn) {
    btn.addEventListener("click", function () {
      textEl.value = btn.getAttribute("data-text") || btn.textContent;
      run();
    });
  });
  textEl.addEventListener("keydown", function (e) {
    if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) { e.preventDefault(); run(); }
  });
})();
